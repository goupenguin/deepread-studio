#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
ingest_book.py — DeepRead Studio v3.0 Universal E-book Chapter Slicer.

Zero mandatory third-party dependencies:
  - EPUB: Python stdlib (zipfile + xml.etree.ElementTree + html.parser)
  - TXT : Direct text reader with multi-encoding fallback & regex splitting
  - PDF : Optional pypdf / PyPDF2 / PyMuPDF (fitz); prints clear install guide if missing

Copyright Guardrail:
  Always write sliced output to a .gitignore-covered directory (such as `raw_books/`
  or a system temporary directory). NEVER commit raw books or full chapter dumps to Git.

Usage:
  python tools/ingest_book.py <input_path> --out <output_dir> [--split-regex ...]
"""

from __future__ import annotations

import argparse
import html
import json
import posixpath
import re
import sys
import tempfile
import urllib.parse
import xml.etree.ElementTree as ET
import zipfile
from collections import Counter
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")

DEFAULT_CHAPTER_REGEX = (
    r"(?m)^[ \t　]*("
    r"(?:第[一二三四五六七八九十百零〇0-9０-９]+[章話回部節編篇](?:[ \t　:：\-—].*)?)"
    r"|(?:序章|終章|终章|前言|后记|後記|プロローグ|エピローグ|はじめに|おわりに)(?:[ \t　:：\-—].*)?"
    r"|(?:(?:Chapter|CHAPTER|Part|PART)\s+[0-9IVXLC]+(?:[ \t:：\-—].*)?)"
    r"|(?:(?:Prologue|Epilogue|Introduction|Preface|Afterword)(?:[ \t:：\-—].*)?)"
    r"|(?:#{1,2}\s+.+)"
    r")[ \t　]*$"
)

AMOUNT_PATTERN = re.compile(
    r"(?:"
    r"(?:US\$|\$|€|£|¥|￥)\s?\d+(?:,\d{3})*(?:\.\d+)?(?:\s?(?:billion|million|B|M|K|億|亿|万|萬))?"
    r"|\d+(?:,\d{3})*(?:\.\d+)?\s?(?:億|亿|万|萬|千)?\s?(?:円|日元|美元|ドル|元|人民币|人民幣|ポンド|ユーロ)"
    r")",
    re.IGNORECASE,
)

YEAR_PATTERN = re.compile(r"(?<!\d)((?:18|19|20)\d{2})(?!\d)")

SUBHEADING_LINE_PATTERNS = [
    re.compile(r"^[ \t　]*#{2,4}\s+(.+?)[ \t　]*$"),
    re.compile(r"^[ \t　]*[■◆●▪▶【](.{2,45})[】]?[ \t　]*$"),
    re.compile(r"^[ \t　]*(?:[一二三四五六七八九十]+[、.]|[0-9]{1,2}[.、）)])\s*(.{2,42})[ \t　]*$"),
]

BLOCK_TAGS = {
    "p", "div", "br", "li", "tr", "h1", "h2", "h3", "h4", "h5", "h6",
    "blockquote", "section", "article", "header", "footer", "dt", "dd",
}
HEADING_TAGS = {"h1", "h2", "h3", "h4"}
SKIP_TAGS = {"script", "style", "noscript", "svg"}


class CleanHTMLTextExtractor(HTMLParser):
    """Extract clean plain text and heading hierarchy from XHTML/HTML chapter files."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self._skip_depth = 0
        self._in_title = False
        self._heading_tag: str | None = None
        self._heading_buf: list[str] = []
        self._title_buf: list[str] = []
        self._chunks: list[str] = []
        self.headings: list[tuple[str, str]] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        t = tag.lower()
        if t in SKIP_TAGS:
            self._skip_depth += 1
            return
        if self._skip_depth > 0:
            return
        if t == "title":
            self._in_title = True
        if t in HEADING_TAGS:
            self._heading_tag = t
            self._heading_buf = []
        if t in BLOCK_TAGS:
            self._chunks.append("\n")

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t in SKIP_TAGS:
            self._skip_depth = max(0, self._skip_depth - 1)
            return
        if self._skip_depth > 0:
            return
        if t == "title":
            self._in_title = False
        if self._heading_tag == t:
            heading_text = _normalize_inline("".join(self._heading_buf))
            if heading_text:
                self.headings.append((t, heading_text[:80]))
            self._heading_tag = None
            self._heading_buf = []
        if t in BLOCK_TAGS:
            self._chunks.append("\n")

    def handle_data(self, data: str) -> None:
        if self._skip_depth > 0:
            return
        if self._in_title:
            self._title_buf.append(data)
            return
        if self._heading_tag is not None:
            self._heading_buf.append(data)
        self._chunks.append(data)

    @property
    def doc_title(self) -> str:
        return _normalize_inline("".join(self._title_buf))

    def get_text(self) -> str:
        raw = html.unescape("".join(self._chunks))
        lines = [line.strip() for line in raw.replace("\r\n", "\n").replace("\r", "\n").split("\n")]
        cleaned: list[str] = []
        blank_run = 0
        for line in lines:
            if not line:
                blank_run += 1
                if blank_run <= 1 and cleaned:
                    cleaned.append("")
            else:
                blank_run = 0
                cleaned.append(line)
        return "\n".join(cleaned).strip()


def _normalize_inline(text: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(text)).strip()


def _read_text_with_fallback(path: Path) -> str:
    raw_bytes = path.read_bytes()
    for enc in ("utf-8-sig", "utf-8", "gb18030", "cp932", "shift_jis", "utf-16", "latin-1"):
        try:
            return raw_bytes.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw_bytes.decode("utf-8", errors="replace")


def _split_plain_text(text: str, split_regex: str) -> list[dict]:
    normalized = text.replace("\r\n", "\n").replace("\r", "\n").strip()
    if not normalized:
        return []

    pattern = re.compile(split_regex)
    matches = list(pattern.finditer(normalized))

    chapters: list[dict] = []
    if not matches:
        first_line = next((ln.strip() for ln in normalized.splitlines() if ln.strip()), "Full Text")
        chapters.append({
            "title": first_line.lstrip("# ").strip()[:80],
            "text": normalized,
            "subheadings": _extract_text_subheadings(normalized, skip_title=first_line),
        })
        return chapters

    # Optional front matter before first chapter heading
    lead = normalized[: matches[0].start()].strip()
    if len(lead) >= 30:
        lead_title = next((ln.strip() for ln in lead.splitlines() if ln.strip()), "Front Matter")
        chapters.append({
            "title": lead_title.lstrip("# ").strip()[:80],
            "text": lead,
            "subheadings": _extract_text_subheadings(lead, skip_title=lead_title),
        })

    for idx, match in enumerate(matches):
        start = match.start()
        end = matches[idx + 1].start() if idx + 1 < len(matches) else len(normalized)
        body = normalized[start:end].strip()
        heading_line = match.group(0).strip().lstrip("# ").strip()
        chapters.append({
            "title": heading_line[:80] if heading_line else f"Chapter {idx + 1}",
            "text": body,
            "subheadings": _extract_text_subheadings(body, skip_title=heading_line),
        })
    return chapters


def _extract_text_subheadings(text: str, skip_title: str = "") -> list[str]:
    seen: set[str] = set()
    skip_norm = _normalize_inline(skip_title.lstrip("# "))
    found: list[str] = []
    for line in text.splitlines():
        s = line.strip()
        if not s or len(s) > 65:
            continue
        for pat in SUBHEADING_LINE_PATTERNS:
            m = pat.match(s)
            if m:
                candidate = _normalize_inline(m.group(1) if m.lastindex else s)[:80]
                if candidate and candidate != skip_norm and candidate not in seen:
                    seen.add(candidate)
                    found.append(candidate)
                break
        if len(found) >= 40:
            break
    return found


def _local_name(tag: str) -> str:
    return tag.rsplit("}", 1)[-1] if "}" in tag else tag


def parse_epub(epub_path: Path, custom_split_regex: str | None = None) -> list[dict]:
    """Parse EPUB spine chapters using stdlib zipfile + ElementTree + HTMLParser."""
    chapters: list[dict] = []
    with zipfile.ZipFile(epub_path, "r") as zf:
        names = set(zf.namelist())
        spine_paths: list[str] = []

        if "META-INF/container.xml" in names:
            try:
                container_root = ET.fromstring(zf.read("META-INF/container.xml"))
                opf_path = None
                for elem in container_root.iter():
                    if _local_name(elem.tag) == "rootfile" and elem.attrib.get("full-path"):
                        opf_path = elem.attrib["full-path"]
                        break
                if opf_path and opf_path in names:
                    opf_dir = posixpath.dirname(opf_path)
                    opf_root = ET.fromstring(zf.read(opf_path))
                    manifest_map: dict[str, tuple[str, str]] = {}
                    spine_ids: list[str] = []
                    for elem in opf_root.iter():
                        lname = _local_name(elem.tag)
                        if lname == "item":
                            item_id = elem.attrib.get("id")
                            href = elem.attrib.get("href")
                            mtype = elem.attrib.get("media-type", "")
                            if item_id and href:
                                manifest_map[item_id] = (href, mtype)
                        elif lname == "itemref":
                            idref = elem.attrib.get("idref")
                            if idref:
                                spine_ids.append(idref)
                    for idref in spine_ids:
                        if idref not in manifest_map:
                            continue
                        href, mtype = manifest_map[idref]
                        if mtype and "html" not in mtype and "xml" not in mtype:
                            continue
                        clean_href = urllib.parse.unquote(href.split("#", 1)[0])
                        resolved = posixpath.normpath(posixpath.join(opf_dir, clean_href)) if opf_dir else clean_href
                        resolved = resolved.lstrip("/")
                        if resolved in names:
                            spine_paths.append(resolved)
            except ET.ParseError:
                spine_paths = []

        if not spine_paths:
            spine_paths = sorted(
                n for n in names
                if n.lower().endswith((".xhtml", ".html", ".htm")) and not n.startswith("__MACOSX")
            )

        for idx, member in enumerate(spine_paths):
            raw_bytes = zf.read(member)
            try:
                html_str = raw_bytes.decode("utf-8")
            except UnicodeDecodeError:
                html_str = raw_bytes.decode("utf-8", errors="replace")

            extractor = CleanHTMLTextExtractor()
            extractor.feed(html_str)
            extractor.close()
            text = extractor.get_text()
            if len(re.sub(r"\s+", "", text)) < 15 and not extractor.headings:
                continue

            title = ""
            subheadings: list[str] = []
            seen: set[str] = set()
            for tag, htext in extractor.headings:
                if not title and tag in ("h1", "h2"):
                    title = htext
                    seen.add(htext)
                    continue
                if htext not in seen:
                    seen.add(htext)
                    subheadings.append(htext)

            if not title:
                title = extractor.doc_title or next(
                    (ln.strip()[:80] for ln in text.splitlines() if ln.strip()),
                    f"Section {idx + 1}",
                )

            if not subheadings:
                subheadings = _extract_text_subheadings(text, skip_title=title)

            chapters.append({
                "title": title[:80],
                "text": text,
                "subheadings": subheadings[:40],
            })

    # If custom split regex requested, or EPUB packed entire book into 1 huge HTML document
    if chapters and (custom_split_regex or (len(chapters) == 1 and len(chapters[0]["text"]) > 15000)):
        regex_to_use = custom_split_regex or DEFAULT_CHAPTER_REGEX
        combined = "\n\n".join(ch["text"] for ch in chapters)
        resplit = _split_plain_text(combined, regex_to_use)
        if len(resplit) > 1:
            return resplit

    return chapters


def parse_pdf(pdf_path: Path, split_regex: str) -> list[dict]:
    """Extract text from PDF using optional pypdf / PyPDF2 / PyMuPDF (fitz)."""
    pages: list[str] = []
    backend = None

    try:
        import pypdf  # type: ignore

        reader = pypdf.PdfReader(str(pdf_path))
        pages = [(p.extract_text() or "").strip() for p in reader.pages]
        backend = "pypdf"
    except ImportError:
        try:
            import PyPDF2  # type: ignore

            reader = PyPDF2.PdfReader(str(pdf_path))
            pages = [(p.extract_text() or "").strip() for p in reader.pages]
            backend = "PyPDF2"
        except ImportError:
            try:
                import fitz  # type: ignore

                doc = fitz.open(str(pdf_path))
                pages = [page.get_text("text").strip() for page in doc]
                doc.close()
                backend = "pymupdf"
            except ImportError:
                print(
                    "[ERROR] PDF support requires an optional PDF library, and none was found.\n"
                    "Please install one of the following (recommended: pypdf) and re-run:\n"
                    "  pip install pypdf\n"
                    "  # or for higher speed / complex Japanese/Chinese layouts:\n"
                    "  pip install pymupdf",
                    file=sys.stderr,
                )
                sys.exit(2)

    print(f"[INFO] Extracted {len(pages)} PDF pages via `{backend}`.")
    full_text = "\n\n".join(p for p in pages if p)
    chapters = _split_plain_text(full_text, split_regex)
    if len(chapters) == 1 and len(pages) > 30:
        # Fallback: group every 25 pages so large PDFs remain manageable
        chapters = []
        step = 25
        for start in range(0, len(pages), step):
            chunk_pages = [p for p in pages[start : start + step] if p]
            if not chunk_pages:
                continue
            chunk_text = "\n\n".join(chunk_pages)
            end_page = min(start + step, len(pages))
            title = f"Pages {start + 1}-{end_page}"
            chapters.append({
                "title": title,
                "text": chunk_text,
                "subheadings": _extract_text_subheadings(chunk_text, skip_title=title),
            })
    return chapters


def analyze_chapter_stats(text: str) -> tuple[list[dict], list[dict]]:
    amounts = Counter(
        re.sub(r"\s+", "", m.group(0)) for m in AMOUNT_PATTERN.finditer(text)
    )
    years = Counter(m.group(1) for m in YEAR_PATTERN.finditer(text))
    top_amounts = [{"value": val, "count": cnt} for val, cnt in amounts.most_common(12)]
    top_years = [{"year": yr, "count": cnt} for yr, cnt in years.most_common(12)]
    return top_amounts, top_years


def warn_if_tracked_output(out_dir: Path) -> None:
    resolved = out_dir.resolve()
    parts_lower = {p.lower() for p in resolved.parts}
    safe_markers = {"raw_books", "epub_chapters", "scratch", "tmp", "temp"}
    temp_root = Path(tempfile.gettempdir()).resolve()
    is_in_temp = str(resolved).lower().startswith(str(temp_root).lower())

    print(
        "[COPYRIGHT GUARDRAIL] Sliced book chapters must stay in a .gitignore-covered folder "
        "(e.g., `raw_books/<slug>` or system temp). NEVER commit raw chapters to Git."
    )
    if not is_in_temp and not (parts_lower & safe_markers):
        # Check if inside any git repository
        for parent in [resolved, *resolved.parents]:
            if (parent / ".git").exists():
                print(
                    f"[WARNING] Output directory `{out_dir}` is inside a Git repository and not under "
                    "`raw_books/` or `epub_chapters/`. Make sure it is excluded in `.gitignore`!",
                    file=sys.stderr,
                )
                break


def main() -> None:
    parser = argparse.ArgumentParser(
        description=(
            "DeepRead Studio Universal E-book Chapter Slicer (EPUB / PDF / TXT). "
            "Outputs ch00.txt, ch01.txt, ... and metadata-only manifest.json."
        )
    )
    parser.add_argument("input_path", help="Path to source book (.epub, .pdf, or .txt)")
    parser.add_argument(
        "--out",
        required=True,
        help="Output directory (recommended: `.gitignore`-covered `raw_books/<slug>` or temp dir)",
    )
    parser.add_argument(
        "--split-regex",
        default=None,
        help="Custom multiline regex for splitting chapters (default handles CN/JP/EN chapter headings)",
    )
    args = parser.parse_args()

    src = Path(args.input_path)
    if not src.exists() or not src.is_file():
        print(f"[ERROR] Input file not found: {src}", file=sys.stderr)
        sys.exit(1)

    ext = src.suffix.lower()
    if ext not in {".epub", ".pdf", ".txt", ".md"}:
        print(f"[ERROR] Unsupported file format `{ext}`. Supported: .epub, .pdf, .txt", file=sys.stderr)
        sys.exit(1)

    out_dir = Path(args.out)
    warn_if_tracked_output(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    split_regex = args.split_regex or DEFAULT_CHAPTER_REGEX
    if ext == ".epub":
        chapters = parse_epub(src, custom_split_regex=args.split_regex)
    elif ext == ".pdf":
        chapters = parse_pdf(src, split_regex=split_regex)
    else:
        raw_text = _read_text_with_fallback(src)
        chapters = _split_plain_text(raw_text, split_regex=split_regex)

    if not chapters:
        print("[ERROR] No readable text content was extracted from the input file.", file=sys.stderr)
        sys.exit(1)

    manifest_chapters: list[dict] = []
    global_amounts: Counter[str] = Counter()
    global_years: Counter[str] = Counter()
    total_chars = 0

    for idx, ch in enumerate(chapters):
        filename = f"ch{idx:02d}.txt"
        text = ch["text"].strip()
        (out_dir / filename).write_text(text + "\n", encoding="utf-8")

        char_count = len(re.sub(r"\s+", "", text))
        total_chars += char_count
        top_amounts, top_years = analyze_chapter_stats(text)
        for item in top_amounts:
            global_amounts[item["value"]] += item["count"]
        for item in top_years:
            global_years[item["year"]] += item["count"]

        manifest_chapters.append({
            "chapter_index": idx,
            "filename": filename,
            "title": ch["title"],
            "char_count": char_count,
            "subheading_count": len(ch["subheadings"]),
            "subheadings": ch["subheadings"],
            "top_amounts": top_amounts,
            "top_years": top_years,
        })

    manifest = {
        "schema_version": "3.0",
        "source_filename": src.name,
        "source_format": ext.lstrip("."),
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "copyright_notice": (
            "Metadata index only (chapter titles, subheadings, character counts, and entity frequencies). "
            "Do NOT commit raw chapter text files or copyrighted excerpts to Git."
        ),
        "chapter_count": len(manifest_chapters),
        "total_chars": total_chars,
        "top_amounts_overall": [{"value": v, "count": c} for v, c in global_amounts.most_common(20)],
        "top_years_overall": [{"year": y, "count": c} for y, c in global_years.most_common(20)],
        "chapters": manifest_chapters,
    }

    manifest_path = out_dir / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(f"[OK] Sliced `{src.name}` into {len(manifest_chapters)} chapters ({total_chars:,} chars).")
    print(f"[OK] Metadata manifest written to: {manifest_path}")


if __name__ == "__main__":
    main()
