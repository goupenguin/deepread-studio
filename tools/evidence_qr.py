"""Generate compact QR bitmap cache for Book 2 courtroom proofs & Jay Min dossier cards.

Run with Python and `qrcode` installed whenever Book 2 proof anchors or
dossier card targets change:
    python tools/evidence_qr.py

Format matches tools/share_qr.py:
    base64(bytes([module_count]) + packed_bits_row_major_msb_first)
Zero third-party QR API requests at runtime; works offline and in static subdirectories.
"""
from __future__ import annotations

from base64 import b64encode
import json
from pathlib import Path
import re
import qrcode

BASE = "https://goupenguin.github.io/deepread-studio/"

# Exact 1:1 mapping of the 12 Jay Min baseball dossier cards (tools/desk-locker.js)
# to their canonical Book 2 episode & paragraph anchors in docs/mizuhara/ep01-ep07.html.
DOSSIER_TARGETS: list[tuple[str, str, str]] = [
    ("01", "mizuhara/ep02.html", "c2p007"),
    ("02", "mizuhara/ep04.html", "c4p004"),
    ("03", "mizuhara/ep04.html", "c4p018"),
    ("04", "mizuhara/ep01.html", "c1p021"),
    ("05", "mizuhara/ep03.html", "c3p054"),
    ("06", "mizuhara/ep03.html", "c3p037"),
    ("07", "mizuhara/ep02.html", "c2p044"),
    ("08", "mizuhara/ep02.html", "c2p043"),
    ("09", "mizuhara/ep05.html", "c5p011"),
    ("10", "mizuhara/ep06.html", "c6p002"),
    ("11", "mizuhara/ep01.html", "c1p009"),
    ("12", "mizuhara/ep07.html", "c7p040"),
]


def bitmap(url: str) -> str:
    code = qrcode.QRCode(border=0, error_correction=qrcode.constants.ERROR_CORRECT_M)
    code.add_data(url)
    code.make(fit=True)
    matrix = code.get_matrix()
    bits = "".join("1" if cell else "0" for row in matrix for cell in row)
    bits += "0" * (-len(bits) % 8)
    data = bytes([len(matrix)]) + int(bits, 2).to_bytes(len(bits) // 8, "big")
    return b64encode(data).decode("ascii")


def collect_proof_urls(docs_dir: Path) -> list[str]:
    urls: list[str] = []
    book2_dir = docs_dir / "mizuhara"
    for ep in sorted(book2_dir.glob("ep*.html")):
        text = ep.read_text(encoding="utf-8")
        for m in re.finditer(
            r'<details\s+class="archive"\s+id="([^"]+)">(.*?)</details>', text, re.S
        ):
            arch_id = m.group(1)
            block = m.group(2)
            slips = re.findall(r'<div\s+class="slip">', block)
            for idx in range(len(slips)):
                urls.append(f"{BASE}mizuhara/{ep.name}#{arch_id}--{idx}")
    return urls


def collect_dossier_urls(docs_dir: Path) -> list[str]:
    urls: list[str] = []
    for _no, rel_path, anchor in DOSSIER_TARGETS:
        html_path = docs_dir / rel_path
        if html_path.is_file():
            content = html_path.read_text(encoding="utf-8")
            if f'id="{anchor}"' not in content:
                raise ValueError(f"Anchor #{anchor} not found in {html_path}")
        urls.append(f"{BASE}{rel_path}#{anchor}")
    return urls


def main() -> None:
    tools_dir = Path(__file__).resolve().parent
    docs_dir = tools_dir.parent / "docs"
    urls = collect_proof_urls(docs_dir) + collect_dossier_urls(docs_dir)
    # Deduplicate while preserving deterministic order
    seen: set[str] = set()
    ordered: list[str] = []
    for u in urls:
        if u not in seen:
            seen.add(u)
            ordered.append(u)
    codes = {u: bitmap(u) for u in ordered}
    out = tools_dir / "evidence-qr.json"
    out.write_text(json.dumps(codes, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
    print(f"Wrote {len(codes)} QR bitmaps to {out}")


if __name__ == "__main__":
    main()
