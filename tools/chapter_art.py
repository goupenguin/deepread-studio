#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Generate 1200x630 chapter social preview (OG) cards for DeepRead Studio.

Renders all 32 published chapters across both books using only already-public
covers, scene plates, courtroom exhibits, chapter numbers, live chapter titles,
and source-verified numbers/quotes (zero new body copy, zero site UI chrome).

Output naming (under <out-dir>/assets/og/ by default, or <out-dir>/ with --flat):
  - vol1-ep01.jpg ~ vol1-ep24.jpg  (Book 1: 《百亿深渊》, obsidian & brass visual grammar)
  - vol2-ep01.jpg ~ vol2-ep08.jpg  (Book 2: 《本垒失守》, stadium navy & federal exhibit grammar)

Examples:
  python tools/chapter_art.py --out-dir raw_books/qa-og
  python tools/chapter_art.py --out-dir docs
  python tools/chapter_art.py --out-dir raw_books/qa-og --only vol1-ep01,vol1-ep20,vol2-ep01
"""
from __future__ import annotations

import argparse
from dataclasses import dataclass, field
import io
import json
import os
from pathlib import Path
import re
import sys
from typing import Any

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageFont, ImageOps

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

REPO_ROOT = Path(__file__).resolve().parent.parent
EXAMPLES_DIR = REPO_ROOT / "examples"
ASSETS_CONFIG_DIR = Path(__file__).resolve().parent / "chapter-art"
MANIFEST_PATH = ASSETS_CONFIG_DIR / "chapters.json"

CANVAS_W = 1200
CANVAS_H = 630
SUPERSAMPLE = 2

# Safe-zone geometry (logical 1200x630 coordinates)
SAFE_LEFT = 56
SAFE_TOP = 40
SAFE_BOTTOM = 590
TEXT_LEFT = 68
TEXT_RIGHT = 748
TEXT_MAX_W = TEXT_RIGHT - TEXT_LEFT
STAGE_LEFT = 776
STAGE_RIGHT = 1152

# CJK kinsoku punctuation sets
NO_LINE_START = set("，。、：；！？）》」』”’·—…,.!?;:)]}%")
NO_LINE_END = set("（《「『“‘([")

# ASCII/numeric token pattern so Latin words, decimals, dates, and number+unit never split
TOKEN_RE = re.compile(
    r"[0-9]+(?:[.,·\-–—/%:][0-9]+)*\s*(?:亿日元|万日元|万港币|万美元|万新币|万元|亿元|个月|小时|公里|公斤|天|页|年|月|日|亿|万|倍|次|家|块|道|秒|种|坪|番|级|岁)?"
    r"|[A-Za-z][A-Za-z0-9]*(?:[.\-–—/'][A-Za-z0-9]+)*"
    r"|\s+"
    r"|."
)

PREFERRED_BREAK_AFTER = set("，、：；！？×—")

# Forbidden site UI chrome strings that must never appear in OG text layers
FORBIDDEN_UI_TOKENS = (
    "全站搜索",
    "Ctrl+K",
    "阅读进度",
    "我的书签",
    "返回私人书房",
    "护眼",
    "分享这一章",
    "分享到朋友圈",
    "全文 100% AI",
)


@dataclass
class LayoutBox:
    name: str
    x1: float
    y1: float
    x2: float
    y2: float

    def to_dict(self) -> dict[str, Any]:
        return {
            "name": self.name,
            "x1": round(self.x1, 1),
            "y1": round(self.y1, 1),
            "x2": round(self.x2, 1),
            "y2": round(self.y2, 1),
        }


@dataclass
class ChapterSpec:
    slug: str
    book_id: str  # "vol1" or "vol2"
    ep_num: int
    chapter_code: str  # "EP 01" or "CH 01"
    chapter_cn: str  # "第 01 集" or "第一章"
    series_label: str
    book_short: str
    volume_label: str
    title: str
    scene_path: Path
    cover_path: Path
    anchor: tuple[float, float] = (0.55, 0.48)
    crop_box: tuple[float, float, float, float] | None = None
    proof_path: Path | None = None
    proof_tag: str = ""
    quote: str = ""
    facts: list[str] = field(default_factory=list)
    source_path: Path | None = None


class FontBank:
    """Resolve local system fonts cleanly without external downloads."""

    SERIF_CANDIDATES = (
        r"C:\Windows\Fonts\NotoSerifSC-VF.ttf",
        r"C:\Windows\Fonts\simsun.ttc",
        r"C:\Windows\Fonts\cambriab.ttf",
        "/System/Library/Fonts/Supplemental/Songti.ttc",
        "/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc",
        "/usr/share/fonts/truetype/noto/NotoSerifSC-VF.ttf",
    )
    SANS_BOLD_CANDIDATES = (
        r"C:\Windows\Fonts\NotoSansSC-VF.ttf",
        r"C:\Windows\Fonts\msyhbd.ttc",
        r"C:\Windows\Fonts\simhei.ttf",
        "/System/Library/Fonts/PingFang.ttc",
        "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc",
        "/usr/share/fonts/truetype/noto/NotoSansSC-VF.ttf",
    )
    SANS_REG_CANDIDATES = (
        r"C:\Windows\Fonts\NotoSansSC-VF.ttf",
        r"C:\Windows\Fonts\msyh.ttc",
        r"C:\Windows\Fonts\Deng.ttf",
        "/System/Library/Fonts/PingFang.ttc",
        "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
        "/usr/share/fonts/truetype/noto/NotoSansSC-VF.ttf",
    )
    LATIN_SERIF_BOLD_CANDIDATES = (
        r"C:\Windows\Fonts\georgiab.ttf",
        r"C:\Windows\Fonts\NotoSerifSC-VF.ttf",
        "/System/Library/Fonts/Supplemental/Georgia Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",
    )

    def __init__(self) -> None:
        self.serif_path = self._pick(self.SERIF_CANDIDATES)
        self.sans_bold_path = self._pick(self.SANS_BOLD_CANDIDATES)
        self.sans_reg_path = self._pick(self.SANS_REG_CANDIDATES)
        self.latin_bold_path = self._pick(self.LATIN_SERIF_BOLD_CANDIDATES)
        self._cache: dict[tuple[str, int, int], ImageFont.FreeTypeFont] = {}

    @staticmethod
    def _pick(candidates: tuple[str, ...]) -> Path:
        local_win = Path(os.environ.get("LOCALAPPDATA", "")) / "Microsoft" / "Windows" / "Fonts"
        for raw in candidates:
            p = Path(raw)
            if p.is_file():
                return p
            alt = local_win / p.name
            if alt.is_file():
                return alt
        raise FileNotFoundError(
            "No compatible local CJK font found. Checked: " + ", ".join(candidates)
        )

    def get(self, family: str, size_px: int, weight: int = 400) -> ImageFont.FreeTypeFont:
        scaled = max(8, int(round(size_px * SUPERSAMPLE)))
        key = (family, scaled, weight)
        if key in self._cache:
            return self._cache[key]

        if family == "serif":
            path = self.serif_path
        elif family == "sans":
            path = self.sans_bold_path if weight >= 600 else self.sans_reg_path
        elif family == "latin_serif":
            path = self.latin_bold_path
        else:
            path = self.sans_reg_path

        font = ImageFont.truetype(str(path), scaled)
        try:
            axes = font.get_variation_axes()
            if axes:
                wmin = int(axes[0].get("minimum", 200))
                wmax = int(axes[0].get("maximum", 900))
                clamped = max(wmin, min(wmax, int(weight)))
                font.set_variation_by_axes([clamped])
        except Exception:
            pass

        self._cache[key] = font
        return font

    def summary(self) -> dict[str, str]:
        return {
            "serif": self.serif_path.name,
            "sans_bold": self.sans_bold_path.name,
            "sans_regular": self.sans_reg_path.name,
            "latin_serif": self.latin_bold_path.name,
        }


def _extract_episode_number(path: Path, fallback: int) -> int:
    m = re.search(r"ep(\d+)", path.stem, re.IGNORECASE)
    return int(m.group(1)) if m else fallback


def _clean_book1_title(raw_title: str, ep_num: int) -> str:
    t = re.sub(r"^第\s*\d+\s*集\s*[｜|：:\-—]?\s*", "", raw_title.strip()).strip()
    return t or f"第 {ep_num:02d} 集"


def load_manifest() -> dict[str, Any]:
    return json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))


def load_chapter_specs(book_filter: str = "all") -> list[ChapterSpec]:
    """Load live titles/metadata from examples/ and pair with visual config."""
    manifest = load_manifest()
    books_cfg = manifest["books"]
    chapters_cfg = manifest["chapters"]
    specs: list[ChapterSpec] = []

    if book_filter in ("all", "vol1"):
        b1 = books_cfg["vol1"]
        b1_dir = EXAMPLES_DIR / b1["book_dir"]
        book1_meta = json.loads((b1_dir / "book.json").read_text(encoding="utf-8"))
        volumes = book1_meta.get("volumes", [])
        ep_files = sorted(
            (b1_dir / "episodes").glob("ep*.md"),
            key=lambda p: (_extract_episode_number(p, 999), p.name),
        )
        for idx, md_path in enumerate(ep_files, 1):
            ep_num = _extract_episode_number(md_path, idx)
            slug = f"vol1-ep{ep_num:02d}"
            raw_md = md_path.read_text(encoding="utf-8")
            h1 = next(
                (ln[2:].strip() for ln in raw_md.splitlines() if ln.startswith("# ")),
                md_path.stem,
            )
            title = _clean_book1_title(h1, ep_num)
            vol_label = ""
            for v in volumes:
                if v["ep_start"] <= ep_num <= v["ep_end"]:
                    vol_label = v["short_title"]
                    break
            cfg = chapters_cfg[slug]
            crop = tuple(cfg["crop_box"]) if "crop_box" in cfg else None
            specs.append(
                ChapterSpec(
                    slug=slug,
                    book_id="vol1",
                    ep_num=ep_num,
                    chapter_code=f"EP {ep_num:02d}",
                    chapter_cn=f"第 {ep_num:02d} 集",
                    series_label=b1["series_label"],
                    book_short=b1["book_short"],
                    volume_label=vol_label,
                    title=title,
                    scene_path=EXAMPLES_DIR / cfg["scene"],
                    cover_path=EXAMPLES_DIR / b1["cover_asset"],
                    anchor=(float(cfg["anchor"][0]), float(cfg["anchor"][1])),
                    crop_box=crop,
                    quote=cfg.get("quote", ""),
                    facts=list(cfg.get("facts", [])),
                    source_path=md_path,
                )
            )

    if book_filter in ("all", "vol2"):
        b2 = books_cfg["vol2"]
        b2_dir = EXAMPLES_DIR / b2["book_dir"]
        b2_data_path = b2_dir / "book2_data.json"
        b2_data = json.loads(b2_data_path.read_text(encoding="utf-8"))
        b2_vols = b2.get("volumes", [])
        for ch in sorted(b2_data["chapters"], key=lambda item: int(item["n"])):
            ep_num = int(ch["n"])
            slug = f"vol2-ep{ep_num:02d}"
            vol_label = ""
            for v in b2_vols:
                if v["ep_start"] <= ep_num <= v["ep_end"]:
                    vol_label = v["short_title"]
                    break
            cfg = chapters_cfg[slug]
            proof_rel = cfg.get("proof", "")
            specs.append(
                ChapterSpec(
                    slug=slug,
                    book_id="vol2",
                    ep_num=ep_num,
                    chapter_code=f"CH {ep_num:02d}",
                    chapter_cn=ch["number"],
                    series_label=b2["series_label"],
                    book_short=b2["book_short"],
                    volume_label=vol_label,
                    title=ch["title"].strip(),
                    scene_path=EXAMPLES_DIR / cfg["scene"],
                    cover_path=EXAMPLES_DIR / b2["cover_asset"],
                    anchor=(float(cfg["anchor"][0]), float(cfg["anchor"][1])),
                    proof_path=(EXAMPLES_DIR / proof_rel) if proof_rel else None,
                    proof_tag=cfg.get("proof_tag", ""),
                    quote=cfg.get("quote", ""),
                    facts=list(cfg.get("facts", [])),
                    source_path=b2_data_path,
                )
            )

    return specs


def _text_width(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont) -> float:
    if not text:
        return 0.0
    box = draw.textbbox((0, 0), text, font=font)
    return (box[2] - box[0]) / SUPERSAMPLE


def _tokenize_editorial(text: str) -> list[str]:
    raw_tokens = TOKEN_RE.findall(text.strip())
    merged: list[str] = []
    for tok in raw_tokens:
        if not tok:
            continue
        if tok.isspace():
            if merged and not merged[-1].endswith(" "):
                merged[-1] += " "
            continue
        if tok in NO_LINE_START and merged:
            merged[-1] += tok
        elif merged and merged[-1].rstrip() and merged[-1].rstrip()[-1] in NO_LINE_END:
            merged[-1] += tok
        else:
            merged.append(tok)
    return merged


def wrap_editorial_text(
    draw: ImageDraw.ImageDraw,
    text: str,
    font: ImageFont.FreeTypeFont,
    max_width: float,
    balance_two_lines: bool = False,
) -> list[str]:
    """Wrap CJK + Latin editorial copy without splitting English/number tokens or breaking clauses awkwardly."""
    tokens = _tokenize_editorial(text)
    if not tokens:
        return []

    def _greedy(limit: float, prefer_clause_break: bool = True) -> list[str]:
        lines: list[str] = []
        current_tokens: list[str] = []
        for tok in tokens:
            if not current_tokens:
                current_tokens = [tok.lstrip()]
                continue
            candidate_str = "".join(current_tokens) + tok
            if _text_width(draw, candidate_str.rstrip(), font) <= limit:
                current_tokens.append(tok)
                continue

            # Look back for a clean clause boundary inside the last ~45% of the line
            split_idx = None
            if prefer_clause_break and len(current_tokens) >= 3:
                full_w = _text_width(draw, "".join(current_tokens).rstrip(), font)
                for k in range(len(current_tokens) - 1, 0, -1):
                    prev_s = current_tokens[k - 1].rstrip()
                    next_s = current_tokens[k].lstrip()
                    is_clause_end = bool(prev_s) and prev_s[-1] in PREFERRED_BREAK_AFTER
                    is_quote_open = bool(next_s) and next_s[0] in "“「《（"
                    if is_clause_end or is_quote_open:
                        prefix_w = _text_width(draw, "".join(current_tokens[:k]).rstrip(), font)
                        if prefix_w >= max(limit * 0.44, full_w * 0.48):
                            split_idx = k
                            break

            if split_idx is not None:
                lines.append("".join(current_tokens[:split_idx]).rstrip())
                carry = [t for t in current_tokens[split_idx:]]
                carry[0] = carry[0].lstrip()
                carry.append(tok)
                current_tokens = carry
            else:
                lines.append("".join(current_tokens).rstrip())
                current_tokens = [tok.lstrip()]

        if current_tokens:
            tail = "".join(current_tokens).rstrip()
            if tail:
                lines.append(tail)
        return lines

    lines = _greedy(max_width, prefer_clause_break=True)

    # Avoid an awkward tiny orphan on the second line when balancing 2-line titles
    if balance_two_lines and len(lines) == 2 and len(lines[1]) <= 3:
        total_w = _text_width(draw, text.strip(), font)
        target = max(max_width * 0.54, total_w * 0.58)
        alt = _greedy(min(max_width, target), prefer_clause_break=True)
        if len(alt) == 2 and len(alt[1]) > len(lines[1]):
            lines = alt

    return lines


def split_book1_title(title: str) -> tuple[str, str]:
    """Split Book 1 chapter title into (primary, secondary) preserving 100% of text."""
    t = title.strip()
    # Special case: "跨案对照①：井川意高 × 水原一平——两代日语赌徒..."
    if "——" in t and "：" in t:
        before_dash, after_dash = t.split("——", 1)
        if len(before_dash) <= 24:
            return before_dash.strip(), after_dash.strip()

    if "：" in t:
        head, tail = t.split("：", 1)
        if head.strip() and tail.strip():
            return head.strip(), tail.strip()

    if "？" in t:
        idx = t.index("？")
        head = t[: idx + 1].strip()
        tail = t[idx + 1 :].strip()
        if head and tail:
            return head, tail

    return t, ""


def _prepare_scene_plate(
    scene_path: Path,
    target_w: int,
    target_h: int,
    anchor: tuple[float, float],
    crop_box: tuple[float, float, float, float] | None = None,
    warm_tint: tuple[int, int, int, int] | None = None,
    brightness: float = 0.86,
    contrast: float = 1.06,
    saturation: float = 0.94,
) -> Image.Image:
    with Image.open(scene_path) as im:
        img = im.convert("RGB")
        if crop_box is not None:
            w, h = img.size
            x1, y1, x2, y2 = crop_box
            img = img.crop((int(w * x1), int(h * y1), int(w * x2), int(h * y2)))
        fitted = ImageOps.fit(
            img,
            (target_w, target_h),
            method=Image.Resampling.LANCZOS,
            centering=anchor,
        )
    if brightness != 1.0:
        fitted = ImageEnhance.Brightness(fitted).enhance(brightness)
    if contrast != 1.0:
        fitted = ImageEnhance.Contrast(fitted).enhance(contrast)
    if saturation != 1.0:
        fitted = ImageEnhance.Color(fitted).enhance(saturation)

    rgba = fitted.convert("RGBA")
    if warm_tint is not None:
        overlay = Image.new("RGBA", rgba.size, warm_tint)
        rgba = Image.alpha_composite(rgba, overlay)
    return rgba


def _horizontal_scrim_mask(
    width: int,
    height: int,
    solid_until_x: int,
    fade_end_x: int,
    min_alpha: int = 32,
) -> Image.Image:
    """Create a smooth horizontal alpha gradient from opaque left to subtle right."""
    strip = Image.new("L", (width, 1), 0)
    px = strip.load()
    span = max(1, fade_end_x - solid_until_x)
    for x in range(width):
        if x <= solid_until_x:
            val = 255
        elif x >= fade_end_x:
            val = min_alpha
        else:
            t = (x - solid_until_x) / span
            # Smoothstep ease for zero banding
            smooth = t * t * (3.0 - 2.0 * t)
            val = int(round(255 * (1.0 - smooth) + min_alpha * smooth))
        px[x, 0] = max(0, min(255, val))
    return strip.resize((width, height), Image.Resampling.BILINEAR)


def _vertical_edge_vignette(width: int, height: int, base_rgb: tuple[int, int, int]) -> Image.Image:
    strip = Image.new("L", (1, height), 0)
    px = strip.load()
    top_band = int(height * 0.22)
    bot_band = int(height * 0.26)
    for y in range(height):
        alpha = 0
        if y < top_band:
            t = 1.0 - y / max(1, top_band)
            alpha = int(110 * t * t)
        elif y > height - bot_band:
            t = (y - (height - bot_band)) / max(1, bot_band)
            alpha = int(145 * t * t)
        px[0, y] = alpha
    mask = strip.resize((width, height), Image.Resampling.BILINEAR)
    layer = Image.new("RGBA", (width, height), (*base_rgb, 255))
    layer.putalpha(mask)
    return layer


def _paste_hardcover(
    canvas: Image.Image,
    cover_path: Path,
    box_x: float,
    box_y: float,
    target_h: float,
    halo_rgb: tuple[int, int, int],
    halo_alpha: int = 58,
) -> LayoutBox:
    """Composite the 3D hardcover book asset cleanly with realistic studio shadow."""
    with Image.open(cover_path) as raw:
        book = raw.convert("RGBA")
        # Trim empty transparent borders for exact layout measurement
        bbox = book.getbbox()
        if bbox:
            book = book.crop(bbox)
        scale = (target_h * SUPERSAMPLE) / book.height
        new_w = max(1, int(round(book.width * scale)))
        new_h = max(1, int(round(target_h * SUPERSAMPLE)))
        book = book.resize((new_w, new_h), Image.Resampling.LANCZOS)

    px = int(round(box_x * SUPERSAMPLE))
    py = int(round(box_y * SUPERSAMPLE))

    # Subtle ambient halo behind the hardcover so dark book edges separate cleanly
    halo = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    hdraw = ImageDraw.Draw(halo)
    pad = int(42 * SUPERSAMPLE)
    hdraw.ellipse(
        (px - pad, py - pad // 2, px + new_w + pad, py + new_h + pad // 2),
        fill=(*halo_rgb, halo_alpha),
    )
    halo = halo.filter(ImageFilter.GaussianBlur(radius=38 * SUPERSAMPLE))
    canvas.alpha_composite(halo)

    # Multi-layer drop shadow from the book's own alpha silhouette
    shadow_alpha = book.getchannel("A")
    shadow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    sil = Image.new("RGBA", book.size, (0, 0, 0, 195))
    sil.putalpha(shadow_alpha.point(lambda a: int(a * 0.72)))
    shadow.paste(sil, (px + int(10 * SUPERSAMPLE), py + int(18 * SUPERSAMPLE)))
    shadow = shadow.filter(ImageFilter.GaussianBlur(radius=16 * SUPERSAMPLE))
    canvas.alpha_composite(shadow)

    canvas.alpha_composite(book, (px, py))
    return LayoutBox(
        name="hardcover",
        x1=box_x,
        y1=box_y,
        x2=box_x + new_w / SUPERSAMPLE,
        y2=box_y + new_h / SUPERSAMPLE,
    )


def _paste_proof_card(
    canvas: Image.Image,
    proof_path: Path,
    proof_tag: str,
    fonts: FontBank,
    x: float,
    y: float,
    w: float,
    h: float,
) -> LayoutBox:
    """Render an archival Federal Courtroom Exhibit card on the upper-right stage."""
    sx, sy = int(round(x * SUPERSAMPLE)), int(round(y * SUPERSAMPLE))
    sw, sh = int(round(w * SUPERSAMPLE)), int(round(h * SUPERSAMPLE))
    radius = int(10 * SUPERSAMPLE)

    # Soft card shadow
    shadow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    sdraw = ImageDraw.Draw(shadow)
    sdraw.rounded_rectangle(
        (sx + 6 * SUPERSAMPLE, sy + 12 * SUPERSAMPLE, sx + sw + 6 * SUPERSAMPLE, sy + sh + 12 * SUPERSAMPLE),
        radius=radius,
        fill=(2, 6, 14, 175),
    )
    shadow = shadow.filter(ImageFilter.GaussianBlur(radius=12 * SUPERSAMPLE))
    canvas.alpha_composite(shadow)

    # Card base (dark slate dossier header + archival warm paper viewport)
    card = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
    cdraw = ImageDraw.Draw(card)
    cdraw.rounded_rectangle((0, 0, sw - 1, sh - 1), radius=radius, fill=(17, 29, 49, 242), outline=(88, 145, 218, 140), width=SUPERSAMPLE)

    # Top crimson docket seal bar
    bar_h = int(4 * SUPERSAMPLE)
    cdraw.rectangle((0, 0, sw, bar_h), fill=(220, 72, 62, 255))

    # Header tag
    header_h = int(34 * SUPERSAMPLE)
    tag_font = fonts.get("sans", 12, 700)
    cdraw.ellipse((int(14 * SUPERSAMPLE), int(14 * SUPERSAMPLE), int(21 * SUPERSAMPLE), int(21 * SUPERSAMPLE)), fill=(220, 72, 62, 255))
    cdraw.text((int(28 * SUPERSAMPLE), int(10 * SUPERSAMPLE)), proof_tag or "联邦公开卷宗原件 · EXHIBIT", font=tag_font, fill=(214, 228, 246, 240))

    # Archival exhibit image strip
    pad_x = int(12 * SUPERSAMPLE)
    pad_b = int(12 * SUPERSAMPLE)
    vp_w = sw - pad_x * 2
    vp_h = sh - header_h - pad_b
    with Image.open(proof_path) as raw_proof:
        pimg = raw_proof.convert("RGB")
        # Gently trim excessive pure-white horizontal margins while preserving readability
        inv = ImageOps.invert(pimg.convert("L"))
        nz = inv.point(lambda p: 255 if p > 18 else 0).getbbox()
        if nz:
            mx = int(pimg.width * 0.025)
            my = int(pimg.height * 0.06)
            pimg = pimg.crop((
                max(0, nz[0] - mx),
                max(0, nz[1] - my),
                min(pimg.width, nz[2] + mx),
                min(pimg.height, nz[3] + my),
            ))
        # Fit preserving 100% of full readable width inside a warm archival paper matte
        paper = Image.new("RGB", (vp_w, vp_h), (246, 242, 232))
        ratio = min(vp_w / pimg.width, vp_h / pimg.height)
        fit_w = max(1, int(round(pimg.width * ratio)))
        fit_h = max(1, int(round(pimg.height * ratio)))
        resized = pimg.resize((fit_w, fit_h), Image.Resampling.LANCZOS)
        # Slight contrast boost & warm archival paper tint
        resized = ImageEnhance.Contrast(resized).enhance(1.18)
        tint = Image.new("RGB", resized.size, (246, 242, 232))
        resized = ImageChops.multiply(resized, tint)
        ox = (vp_w - fit_w) // 2
        oy = (vp_h - fit_h) // 2
        paper.paste(resized, (ox, oy))

    paper_rgba = paper.convert("RGBA")
    card.paste(paper_rgba, (pad_x, header_h))
    cdraw.rectangle((pad_x, header_h, pad_x + vp_w - 1, header_h + vp_h - 1), outline=(185, 176, 158, 180), width=SUPERSAMPLE)

    # Apply rounded corner clip to entire card cleanly
    mask = Image.new("L", (sw, sh), 0)
    mdraw = ImageDraw.Draw(mask)
    mdraw.rounded_rectangle((0, 0, sw - 1, sh - 1), radius=radius, fill=255)
    card_alpha = ImageChops.multiply(card.getchannel("A"), mask)
    card.putalpha(card_alpha)

    canvas.alpha_composite(card, (sx, sy))
    return LayoutBox(name="proof_exhibit", x1=x, y1=y, x2=x + w, y2=y + h)


def _draw_text_lines(
    draw: ImageDraw.ImageDraw,
    lines: list[str],
    x: float,
    y: float,
    font: ImageFont.FreeTypeFont,
    fill: tuple[int, int, int, int],
    line_height: float,
    name: str,
) -> tuple[float, LayoutBox]:
    """Draw multi-line text and return (next_y, exact LayoutBox in logical coords)."""
    min_x, min_y = float("inf"), float("inf")
    max_x, max_y = 0.0, 0.0
    cur_y = y
    for line in lines:
        sx, sy = x * SUPERSAMPLE, cur_y * SUPERSAMPLE
        draw.text((sx, sy), line, font=font, fill=fill)
        b = draw.textbbox((sx, sy), line, font=font)
        min_x = min(min_x, b[0] / SUPERSAMPLE)
        min_y = min(min_y, b[1] / SUPERSAMPLE)
        max_x = max(max_x, b[2] / SUPERSAMPLE)
        max_y = max(max_y, b[3] / SUPERSAMPLE)
        cur_y += line_height
    if min_x == float("inf"):
        return y, LayoutBox(name, x, y, x, y)
    return cur_y, LayoutBox(name, min_x, min_y, max_x, max_y)


def _draw_fact_pills(
    canvas: Image.Image,
    facts: list[str],
    x: float,
    y: float,
    max_right: float,
    fonts: FontBank,
    fill_rgba: tuple[int, int, int, int],
    border_rgba: tuple[int, int, int, int],
    text_rgba: tuple[int, int, int, int],
    accent_rgba: tuple[int, int, int, int],
) -> LayoutBox:
    """Draw verified factual chips on a composited RGBA overlay for true translucency."""
    if not facts:
        return LayoutBox("facts", x, y, x, y)

    overlay = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    chosen_size = 17
    chosen_pad_x = 14
    gap = 10
    for sz, px in ((18, 15), (17, 14), (16, 12), (15, 11), (14, 10)):
        fnt = fonts.get("sans", sz, 600)
        total = 0.0
        for idx, item in enumerate(facts):
            w = _text_width(draw, item, fnt) + px * 2 + 10
            total += w + (gap if idx > 0 else 0)
        if x + total <= max_right:
            chosen_size, chosen_pad_x = sz, px
            break

    fnt = fonts.get("sans", chosen_size, 600)
    pill_h = chosen_size + 18
    cur_x = x
    max_x = x
    for item in facts:
        tw = _text_width(draw, item, fnt)
        pw = tw + chosen_pad_x * 2 + 10
        if cur_x + pw > max_right + 1:
            break
        sx1 = int(round(cur_x * SUPERSAMPLE))
        sy1 = int(round(y * SUPERSAMPLE))
        sx2 = int(round((cur_x + pw) * SUPERSAMPLE))
        sy2 = int(round((y + pill_h) * SUPERSAMPLE))
        draw.rounded_rectangle(
            (sx1, sy1, sx2, sy2),
            radius=int(6 * SUPERSAMPLE),
            fill=fill_rgba,
            outline=border_rgba,
            width=int(1.25 * SUPERSAMPLE),
        )
        # Small accent dot inside each pill
        dot_r = 2.6 * SUPERSAMPLE
        dot_cx = sx1 + (chosen_pad_x - 1) * SUPERSAMPLE
        dot_cy = (sy1 + sy2) / 2
        draw.ellipse(
            (dot_cx - dot_r, dot_cy - dot_r, dot_cx + dot_r, dot_cy + dot_r),
            fill=accent_rgba,
        )
        tb = draw.textbbox((0, 0), item, font=fnt)
        th = tb[3] - tb[1]
        tx = sx1 + (chosen_pad_x + 8) * SUPERSAMPLE
        ty = sy1 + (sy2 - sy1 - th) / 2 - tb[1]
        draw.text((tx, ty), item, font=fnt, fill=text_rgba)
        cur_x += pw + gap
        max_x = cur_x - gap

    canvas.alpha_composite(overlay)
    return LayoutBox("facts", x, y, max_x, y + pill_h)


def _check_layout_invariants(slug: str, boxes: list[LayoutBox], rendered_texts: list[str]) -> None:
    """Enforce safe zone, zero overlap, and zero forbidden UI chrome."""
    for txt in rendered_texts:
        for bad in FORBIDDEN_UI_TOKENS:
            if bad in txt:
                raise ValueError(f"{slug}: forbidden UI chrome text detected: {bad!r}")

    text_boxes = [b for b in boxes if b.name not in ("hardcover", "proof_exhibit") and b.x2 > b.x1]
    stage_boxes = [b for b in boxes if b.name in ("hardcover", "proof_exhibit") and b.x2 > b.x1]

    for b in text_boxes:
        if b.x1 < SAFE_LEFT - 1 or b.x2 > TEXT_RIGHT + 4:
            raise ValueError(f"{slug}: text box {b.name!r} breached horizontal safe zone: {b}")
        if b.y1 < SAFE_TOP - 1 or b.y2 > SAFE_BOTTOM + 2:
            raise ValueError(f"{slug}: text box {b.name!r} breached vertical safe zone: {b}")

    all_content = text_boxes + stage_boxes
    for i in range(len(all_content)):
        a = all_content[i]
        for j in range(i + 1, len(all_content)):
            b = all_content[j]
            inter_x = min(a.x2, b.x2) - max(a.x1, b.x1)
            inter_y = min(a.y2, b.y2) - max(a.y1, b.y1)
            if inter_x > 1.0 and inter_y > 1.0:
                raise ValueError(f"{slug}: layout overlap between {a.name!r} ({a}) and {b.name!r} ({b})")


def render_book1_card(spec: ChapterSpec, fonts: FontBank) -> tuple[Image.Image, list[LayoutBox], list[str]]:
    """Book 1 (《百亿深渊》): Warm Obsidian × Antique Brass × Molten Vermilion."""
    W, H = CANVAS_W * SUPERSAMPLE, CANVAS_H * SUPERSAMPLE
    base_rgb = (16, 13, 11)
    canvas = Image.new("RGBA", (W, H), (*base_rgb, 255))

    # Right atmospheric scene plate (placed across x: 380..1200, smoothly feathered)
    plate_x = int(380 * SUPERSAMPLE)
    plate_w = W - plate_x
    scene = _prepare_scene_plate(
        spec.scene_path,
        plate_w,
        H,
        anchor=spec.anchor,
        crop_box=spec.crop_box,
        warm_tint=(28, 16, 10, 34),
        brightness=0.89,
        contrast=1.08,
        saturation=0.95,
    )
    canvas.paste(scene, (plate_x, 0))

    # Smooth horizontal scrim ensuring deep obsidian contrast behind all text
    scrim_mask = _horizontal_scrim_mask(
        W,
        H,
        solid_until_x=int(515 * SUPERSAMPLE),
        fade_end_x=int(905 * SUPERSAMPLE),
        min_alpha=32,
    )
    scrim_layer = Image.new("RGBA", (W, H), (*base_rgb, 255))
    scrim_layer.putalpha(scrim_mask)
    canvas = Image.alpha_composite(canvas, scrim_layer)
    canvas = Image.alpha_composite(canvas, _vertical_edge_vignette(W, H, base_rgb))

    draw = ImageDraw.Draw(canvas, "RGBA")

    # Book 1 Architectural Signature: Left vertical Vermilion + Brass spine bar
    spine_w = int(8 * SUPERSAMPLE)
    draw.rectangle((0, 0, spine_w, int(196 * SUPERSAMPLE)), fill=(214, 66, 52, 255))
    draw.rectangle((0, int(196 * SUPERSAMPLE), spine_w, H), fill=(204, 162, 92, 255))

    # Subtle antique brass editorial border frame
    m_x = int(32 * SUPERSAMPLE)
    m_y = int(24 * SUPERSAMPLE)
    draw.rectangle(
        (m_x, m_y, W - m_x, H - m_y),
        outline=(209, 169, 96, 60),
        width=SUPERSAMPLE,
    )

    boxes: list[LayoutBox] = []
    rendered_texts: list[str] = []

    # Right foreground: grounded 3D hardcover book
    cover_box = _paste_hardcover(
        canvas,
        spec.cover_path,
        box_x=932,
        box_y=218,
        target_h=344,
        halo_rgb=(214, 130, 62),
        halo_alpha=56,
    )
    boxes.append(cover_box)
    draw = ImageDraw.Draw(canvas, "RGBA")

    # 1. Eyebrow masthead (y = 50)
    eye_y = 50.0
    sq = 11.0
    draw.rectangle(
        (
            int(TEXT_LEFT * SUPERSAMPLE),
            int((eye_y + 5) * SUPERSAMPLE),
            int((TEXT_LEFT + sq) * SUPERSAMPLE),
            int((eye_y + 5 + sq) * SUPERSAMPLE),
        ),
        fill=(218, 68, 54, 255),
    )
    f_series = fonts.get("sans", 16, 700)
    f_book = fonts.get("serif", 18, 700)
    f_vol = fonts.get("sans", 15, 500)

    cur_x = TEXT_LEFT + sq + 10
    draw.text((cur_x * SUPERSAMPLE, (eye_y + 1) * SUPERSAMPLE), spec.series_label, font=f_series, fill=(216, 176, 102, 255))
    cur_x += _text_width(draw, spec.series_label, f_series) + 12

    draw.line(
        ((cur_x * SUPERSAMPLE, (eye_y + 3) * SUPERSAMPLE), (cur_x * SUPERSAMPLE, (eye_y + 20) * SUPERSAMPLE)),
        fill=(209, 169, 96, 130),
        width=SUPERSAMPLE,
    )
    cur_x += 12

    draw.text((cur_x * SUPERSAMPLE, (eye_y - 1) * SUPERSAMPLE), spec.book_short, font=f_book, fill=(247, 240, 227, 255))
    cur_x += _text_width(draw, spec.book_short, f_book) + 14

    if spec.volume_label:
        vol_txt = f"·  {spec.volume_label}"
        if cur_x + _text_width(draw, vol_txt, f_vol) <= TEXT_RIGHT:
            draw.text((cur_x * SUPERSAMPLE, (eye_y + 2) * SUPERSAMPLE), vol_txt, font=f_vol, fill=(188, 174, 152, 235))
            cur_x += _text_width(draw, vol_txt, f_vol)
            rendered_texts.append(spec.volume_label)

    boxes.append(LayoutBox("masthead", TEXT_LEFT, eye_y, cur_x, eye_y + 24))
    rendered_texts.extend([spec.series_label, spec.book_short])

    # 2. Chapter index strip (y = 94)
    ep_y = 92.0
    f_ep_num = fonts.get("latin_serif", 42, 700)
    f_ep_cn = fonts.get("sans", 20, 600)
    draw.text((TEXT_LEFT * SUPERSAMPLE, ep_y * SUPERSAMPLE), spec.chapter_code, font=f_ep_num, fill=(224, 184, 108, 255))
    ep_b = draw.textbbox((TEXT_LEFT * SUPERSAMPLE, ep_y * SUPERSAMPLE), spec.chapter_code, font=f_ep_num)
    ep_x2 = ep_b[2] / SUPERSAMPLE
    div_x = ep_x2 + 16
    draw.line(
        ((div_x * SUPERSAMPLE, (ep_y + 10) * SUPERSAMPLE), (div_x * SUPERSAMPLE, (ep_y + 42) * SUPERSAMPLE)),
        fill=(214, 66, 52, 220),
        width=2 * SUPERSAMPLE,
    )
    cn_x = div_x + 15
    draw.text((cn_x * SUPERSAMPLE, (ep_y + 14) * SUPERSAMPLE), spec.chapter_cn, font=f_ep_cn, fill=(238, 227, 208, 245))
    cn_b = draw.textbbox((cn_x * SUPERSAMPLE, (ep_y + 14) * SUPERSAMPLE), spec.chapter_cn, font=f_ep_cn)
    boxes.append(
        LayoutBox(
            "chapter_index",
            TEXT_LEFT,
            min(ep_b[1], cn_b[1]) / SUPERSAMPLE,
            cn_b[2] / SUPERSAMPLE,
            max(ep_b[3], cn_b[3]) / SUPERSAMPLE,
        )
    )
    rendered_texts.extend([spec.chapter_code, spec.chapter_cn])

    # Crisp crimson accent divider below chapter index
    rule_y = 158.0
    draw.rectangle(
        (
            int(TEXT_LEFT * SUPERSAMPLE),
            int(rule_y * SUPERSAMPLE),
            int((TEXT_LEFT + 54) * SUPERSAMPLE),
            int((rule_y + 3) * SUPERSAMPLE),
        ),
        fill=(218, 68, 54, 255),
    )

    # 3. Adaptive Two-Tier Title Block (guaranteed zero truncation & safe-zone fit)
    primary, secondary = split_book1_title(spec.title)
    title_top = 176.0
    quote_reserve = 56.0 if spec.quote else 0.0
    facts_y_min = 524.0
    title_budget_bottom = facts_y_min - quote_reserve - 26.0
    title_budget_h = title_budget_bottom - title_top

    chosen_layout = None
    size_candidates = [
        (48, 28, 1.24, 1.40),
        (44, 26, 1.24, 1.38),
        (40, 25, 1.24, 1.36),
        (36, 23, 1.24, 1.35),
        (33, 21, 1.22, 1.32),
        (30, 19, 1.20, 1.30),
    ]
    for p_sz, s_sz, p_lh_r, s_lh_r in size_candidates:
        fp = fonts.get("serif", p_sz, 800)
        fs = fonts.get("serif", s_sz, 500)
        p_lines = wrap_editorial_text(draw, primary, fp, TEXT_MAX_W, balance_two_lines=True)
        s_lines = wrap_editorial_text(draw, secondary, fs, TEXT_MAX_W, balance_two_lines=True) if secondary else []
        p_lh = p_sz * p_lh_r
        s_lh = s_sz * s_lh_r
        gap_ps = 16.0 if s_lines else 0.0
        total_h = len(p_lines) * p_lh + gap_ps + len(s_lines) * s_lh
        if total_h <= title_budget_h and len(p_lines) <= 3 and len(s_lines) <= 3:
            chosen_layout = (fp, fs, p_lines, s_lines, p_lh, s_lh, gap_ps)
            break

    if chosen_layout is None:
        p_sz, s_sz, p_lh_r, s_lh_r = size_candidates[-1]
        fp = fonts.get("serif", p_sz, 800)
        fs = fonts.get("serif", s_sz, 500)
        p_lines = wrap_editorial_text(draw, primary, fp, TEXT_MAX_W)
        s_lines = wrap_editorial_text(draw, secondary, fs, TEXT_MAX_W) if secondary else []
        chosen_layout = (fp, fs, p_lines, s_lines, p_sz * p_lh_r, s_sz * s_lh_r, 12.0 if s_lines else 0.0)

    fp, fs, p_lines, s_lines, p_lh, s_lh, gap_ps = chosen_layout
    after_p_y, p_box = _draw_text_lines(
        draw, p_lines, TEXT_LEFT, title_top, fp, (250, 244, 232, 255), p_lh, "title_primary"
    )
    boxes.append(p_box)
    rendered_texts.append(primary)

    cur_bottom = p_box.y2
    if s_lines:
        s_start_y = max(after_p_y + gap_ps - (p_lh * 0.16), p_box.y2 + 16.0)
        _, s_box = _draw_text_lines(
            draw, s_lines, TEXT_LEFT, s_start_y, fs, (226, 214, 194, 242), s_lh, "title_secondary"
        )
        boxes.append(s_box)
        rendered_texts.append(secondary)
        cur_bottom = s_box.y2

    # 4. Optional short verbatim quote (only when the chapter has an iconic short quote)
    facts_y = 524.0
    if spec.quote:
        q_font = fonts.get("serif", 20, 600)
        q_lines = wrap_editorial_text(draw, spec.quote, q_font, TEXT_MAX_W - 22)
        if len(q_lines) > 2:
            q_font = fonts.get("serif", 18, 600)
            q_lines = wrap_editorial_text(draw, spec.quote, q_font, TEXT_MAX_W - 22)
        q_lh = 27.0
        q_h = len(q_lines) * q_lh
        q_y = max(cur_bottom + 24.0, facts_y - q_h - 24.0)
        if q_y + q_h > facts_y - 16.0:
            q_y = max(cur_bottom + 14.0, facts_y - q_h - 16.0)
        # Left gold vertical bar for verbatim quote
        draw.rectangle(
            (
                int(TEXT_LEFT * SUPERSAMPLE),
                int((q_y + 2) * SUPERSAMPLE),
                int((TEXT_LEFT + 3.5) * SUPERSAMPLE),
                int((q_y + q_h - 4) * SUPERSAMPLE),
            ),
            fill=(216, 176, 102, 235),
        )
        _, q_box = _draw_text_lines(
            draw, q_lines, TEXT_LEFT + 16, q_y, q_font, (240, 224, 192, 245), q_lh, "quote"
        )
        boxes.append(q_box)
        rendered_texts.append(spec.quote)

    # 5. Verified Fact Pills at bottom safe row
    fact_box = _draw_fact_pills(
        canvas,
        spec.facts,
        TEXT_LEFT,
        facts_y,
        TEXT_RIGHT,
        fonts,
        fill_rgba=(209, 169, 96, 38),
        border_rgba=(209, 169, 96, 165),
        text_rgba=(246, 234, 210, 255),
        accent_rgba=(220, 74, 58, 255),
    )
    boxes.append(fact_box)
    rendered_texts.extend(spec.facts)

    _check_layout_invariants(spec.slug, boxes, rendered_texts)
    final = canvas.convert("RGB").resize((CANVAS_W, CANVAS_H), Image.Resampling.LANCZOS)
    return final, boxes, rendered_texts


def render_book2_card(spec: ChapterSpec, fonts: FontBank) -> tuple[Image.Image, list[LayoutBox], list[str]]:
    """Book 2 (《本垒失守》): Midnight Stadium Navy × Floodlight Cobalt × Federal Exhibit."""
    W, H = CANVAS_W * SUPERSAMPLE, CANVAS_H * SUPERSAMPLE
    base_rgb = (8, 18, 33)
    canvas = Image.new("RGBA", (W, H), (*base_rgb, 255))

    # Right atmospheric stadium/brain backdrop smoothly blended into midnight navy
    plate_x = int(380 * SUPERSAMPLE)
    plate_w = W - plate_x
    scene = _prepare_scene_plate(
        spec.scene_path,
        plate_w,
        H,
        anchor=spec.anchor,
        warm_tint=(10, 28, 56, 54),
        brightness=0.86,
        contrast=1.10,
        saturation=0.90,
    )
    canvas.paste(scene, (plate_x, 0))

    scrim_mask = _horizontal_scrim_mask(
        W,
        H,
        solid_until_x=int(515 * SUPERSAMPLE),
        fade_end_x=int(895 * SUPERSAMPLE),
        min_alpha=44,
    )
    scrim_layer = Image.new("RGBA", (W, H), (*base_rgb, 255))
    scrim_layer.putalpha(scrim_mask)
    canvas = Image.alpha_composite(canvas, scrim_layer)
    canvas = Image.alpha_composite(canvas, _vertical_edge_vignette(W, H, base_rgb))

    # Subtle baseball-diamond / courtroom grid watermark in deep left background
    motif = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    mdraw = ImageDraw.Draw(motif)
    cx, cy, r = int(680 * SUPERSAMPLE), int(330 * SUPERSAMPLE), int(250 * SUPERSAMPLE)
    mdraw.polygon(
        [(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)],
        outline=(92, 156, 232, 22),
        width=2 * SUPERSAMPLE,
    )
    mdraw.polygon(
        [(cx, cy - int(r * 0.72)), (cx + int(r * 0.72), cy), (cx, cy + int(r * 0.72)), (cx - int(r * 0.72), cy)],
        outline=(92, 156, 232, 14),
        width=SUPERSAMPLE,
    )
    canvas = Image.alpha_composite(canvas, motif)

    draw = ImageDraw.Draw(canvas, "RGBA")

    # Book 2 Architectural Signature: Top horizontal Cobalt + Federal Crimson docket bar
    bar_h = int(8 * SUPERSAMPLE)
    draw.rectangle((0, 0, int(440 * SUPERSAMPLE), bar_h), fill=(78, 146, 229, 255))
    draw.rectangle((int(440 * SUPERSAMPLE), 0, int(520 * SUPERSAMPLE), bar_h), fill=(220, 72, 62, 255))
    draw.rectangle((int(520 * SUPERSAMPLE), 0, W, bar_h), fill=(36, 66, 108, 255))

    # Subtle steel-blue editorial perimeter rule
    m_x = int(32 * SUPERSAMPLE)
    m_y = int(26 * SUPERSAMPLE)
    draw.rectangle(
        (m_x, m_y, W - m_x, H - m_y),
        outline=(104, 162, 232, 58),
        width=SUPERSAMPLE,
    )

    boxes: list[LayoutBox] = []
    rendered_texts: list[str] = []

    # Right Stage: Upper Federal Exhibit Card + Lower 3D Book 2 Hardcover (strictly separated)
    if spec.proof_path and spec.proof_path.is_file():
        proof_box = _paste_proof_card(
            canvas,
            spec.proof_path,
            spec.proof_tag,
            fonts,
            x=786,
            y=52,
            w=358,
            h=178,
        )
        boxes.append(proof_box)
        cover_y = 258
        cover_h = 312
    else:
        cover_y = 186
        cover_h = 360

    cover_box = _paste_hardcover(
        canvas,
        spec.cover_path,
        box_x=946,
        box_y=cover_y,
        target_h=cover_h,
        halo_rgb=(78, 146, 229),
        halo_alpha=64,
    )
    boxes.append(cover_box)
    draw = ImageDraw.Draw(canvas, "RGBA")

    # 1. Eyebrow masthead (y = 52)
    eye_y = 52.0
    dcx = (TEXT_LEFT + 6) * SUPERSAMPLE
    dcy = (eye_y + 11) * SUPERSAMPLE
    dr = 6.5 * SUPERSAMPLE
    draw.polygon(
        [(dcx, dcy - dr), (dcx + dr, dcy), (dcx, dcy + dr), (dcx - dr, dcy)],
        fill=(84, 152, 235, 255),
    )

    f_series = fonts.get("sans", 16, 700)
    f_book = fonts.get("serif", 18, 700)
    f_vol = fonts.get("sans", 15, 500)

    cur_x = TEXT_LEFT + 22
    draw.text((cur_x * SUPERSAMPLE, (eye_y + 1) * SUPERSAMPLE), spec.series_label, font=f_series, fill=(124, 182, 245, 255))
    cur_x += _text_width(draw, spec.series_label, f_series) + 12

    draw.line(
        ((cur_x * SUPERSAMPLE, (eye_y + 3) * SUPERSAMPLE), (cur_x * SUPERSAMPLE, (eye_y + 20) * SUPERSAMPLE)),
        fill=(104, 162, 232, 130),
        width=SUPERSAMPLE,
    )
    cur_x += 12

    draw.text((cur_x * SUPERSAMPLE, (eye_y - 1) * SUPERSAMPLE), spec.book_short, font=f_book, fill=(244, 247, 252, 255))
    cur_x += _text_width(draw, spec.book_short, f_book) + 14

    if spec.volume_label:
        vol_txt = f"·  {spec.volume_label}"
        if cur_x + _text_width(draw, vol_txt, f_vol) <= TEXT_RIGHT:
            draw.text((cur_x * SUPERSAMPLE, (eye_y + 2) * SUPERSAMPLE), vol_txt, font=f_vol, fill=(158, 179, 204, 235))
            cur_x += _text_width(draw, vol_txt, f_vol)
            rendered_texts.append(spec.volume_label)

    boxes.append(LayoutBox("masthead", TEXT_LEFT, eye_y, cur_x, eye_y + 24))
    rendered_texts.extend([spec.series_label, spec.book_short])

    # 2. Federal Case Chapter Badge (y = 98, alpha-composited translucent badge)
    badge_y = 98.0
    f_code = fonts.get("sans", 22, 700)
    f_cn = fonts.get("serif", 24, 700)
    code_w = _text_width(draw, spec.chapter_code, f_code) + 28
    badge_h = 40.0
    badge_overlay = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    bdraw = ImageDraw.Draw(badge_overlay)
    bdraw.rounded_rectangle(
        (
            int(TEXT_LEFT * SUPERSAMPLE),
            int(badge_y * SUPERSAMPLE),
            int((TEXT_LEFT + code_w) * SUPERSAMPLE),
            int((badge_y + badge_h) * SUPERSAMPLE),
        ),
        radius=int(6 * SUPERSAMPLE),
        fill=(78, 146, 229, 46),
        outline=(98, 162, 238, 200),
        width=int(1.5 * SUPERSAMPLE),
    )
    cb = bdraw.textbbox((0, 0), spec.chapter_code, font=f_code)
    bdraw.text(
        (
            (TEXT_LEFT + 14) * SUPERSAMPLE,
            badge_y * SUPERSAMPLE + (badge_h * SUPERSAMPLE - (cb[3] - cb[1])) / 2 - cb[1],
        ),
        spec.chapter_code,
        font=f_code,
        fill=(152, 202, 255, 255),
    )
    canvas.alpha_composite(badge_overlay)
    draw = ImageDraw.Draw(canvas, "RGBA")

    cn_x = TEXT_LEFT + code_w + 16
    cnb = draw.textbbox((0, 0), spec.chapter_cn, font=f_cn)
    cn_ty = badge_y * SUPERSAMPLE + (badge_h * SUPERSAMPLE - (cnb[3] - cnb[1])) / 2 - cnb[1]
    draw.text((cn_x * SUPERSAMPLE, cn_ty), spec.chapter_cn, font=f_cn, fill=(236, 242, 250, 255))
    cn_w = _text_width(draw, spec.chapter_cn, f_cn)
    boxes.append(LayoutBox("chapter_index", TEXT_LEFT, badge_y, cn_x + cn_w, badge_y + badge_h))
    rendered_texts.extend([spec.chapter_code, spec.chapter_cn])

    # 3. Monumental Book 2 Serif Headline (7..16 chars typically, resilient to much longer!)
    title_top = 166.0
    title_max_h = 152.0
    chosen_title = None
    for t_sz, lh_r in ((64, 1.22), (56, 1.22), (50, 1.22), (44, 1.24), (38, 1.24), (34, 1.22)):
        ft = fonts.get("serif", t_sz, 800)
        lines = wrap_editorial_text(draw, spec.title, ft, TEXT_MAX_W, balance_two_lines=True)
        lh = t_sz * lh_r
        if len(lines) * lh <= title_max_h and len(lines) <= 3:
            chosen_title = (ft, lines, lh)
            break
    if chosen_title is None:
        ft = fonts.get("serif", 32, 800)
        lines = wrap_editorial_text(draw, spec.title, ft, TEXT_MAX_W)
        chosen_title = (ft, lines, 39.0)

    ft, t_lines, t_lh = chosen_title
    _, title_box = _draw_text_lines(
        draw, t_lines, TEXT_LEFT, title_top, ft, (248, 251, 255, 255), t_lh, "title_primary"
    )
    boxes.append(title_box)
    rendered_texts.append(spec.title)

    # 4. Verbatim Chapter Pull-Quote from book2_data.json
    facts_y = 524.0
    if spec.quote:
        q_top_min = title_box.y2 + 28.0
        q_budget_h = facts_y - q_top_min - 24.0
        chosen_q = None
        for q_sz, q_lh in ((22, 34.0), (21, 32.0), (20, 31.0), (18, 28.0), (17, 25.0)):
            fq = fonts.get("serif", q_sz, 500)
            qlines = wrap_editorial_text(draw, spec.quote, fq, TEXT_MAX_W - 24)
            # Avoid a 1-3 character widow line when a slightly smaller size fits cleanly
            has_widow = len(qlines) >= 2 and len(qlines[-1]) <= 3 and q_sz > 18
            if len(qlines) * q_lh <= q_budget_h and len(qlines) <= 4 and not has_widow:
                chosen_q = (fq, qlines, q_lh)
                break
        if chosen_q is None:
            fq = fonts.get("serif", 18, 500)
            qlines = wrap_editorial_text(draw, spec.quote, fq, TEXT_MAX_W - 24)
            chosen_q = (fq, qlines, 28.0)

        fq, qlines, q_lh = chosen_q
        q_h = len(qlines) * q_lh
        q_y = q_top_min + max(0.0, (q_budget_h - q_h) * 0.25)
        draw.rectangle(
            (
                int(TEXT_LEFT * SUPERSAMPLE),
                int((q_y + 4) * SUPERSAMPLE),
                int((TEXT_LEFT + 4) * SUPERSAMPLE),
                int((q_y + q_h - 6) * SUPERSAMPLE),
            ),
            fill=(220, 72, 62, 245),
        )
        _, q_box = _draw_text_lines(
            draw, qlines, TEXT_LEFT + 18, q_y, fq, (206, 220, 238, 245), q_lh, "quote"
        )
        boxes.append(q_box)
        rendered_texts.append(spec.quote)

    # 5. Verified Docket Fact Chips at bottom safe row
    fact_box = _draw_fact_pills(
        canvas,
        spec.facts,
        TEXT_LEFT,
        facts_y,
        TEXT_RIGHT,
        fonts,
        fill_rgba=(78, 146, 229, 44),
        border_rgba=(98, 162, 238, 175),
        text_rgba=(232, 242, 253, 255),
        accent_rgba=(220, 72, 62, 255),
    )
    boxes.append(fact_box)
    rendered_texts.extend(spec.facts)

    _check_layout_invariants(spec.slug, boxes, rendered_texts)
    final = canvas.convert("RGB").resize((CANVAS_W, CANVAS_H), Image.Resampling.LANCZOS)
    return final, boxes, rendered_texts


def render_chapter(spec: ChapterSpec, fonts: FontBank) -> tuple[Image.Image, list[LayoutBox], list[str]]:
    if spec.book_id == "vol1":
        return render_book1_card(spec, fonts)
    if spec.book_id == "vol2":
        return render_book2_card(spec, fonts)
    raise ValueError(f"Unsupported book_id: {spec.book_id!r}")


def encode_jpeg_within_budget(
    img: Image.Image,
    quality: int = 84,
    max_kb: int = 180,
) -> tuple[bytes, int, int]:
    """Encode crisp progressive JPEG, stepping quality/subsampling only if exceeding max_kb."""
    attempts = [
        (quality, 0),
        (max(74, quality - 6), 0),
        (quality, 2),
        (max(72, quality - 8), 2),
        (68, 2),
    ]
    best_bytes = b""
    used_q = quality
    used_sub = 0
    for q, sub in attempts:
        buf = io.BytesIO()
        img.save(buf, format="JPEG", quality=q, optimize=True, progressive=True, subsampling=sub)
        data = buf.getvalue()
        best_bytes, used_q, used_sub = data, q, sub
        if len(data) <= max_kb * 1024:
            break
    return best_bytes, used_q, used_sub


def generate_cards(
    *,
    out_dir: Path,
    flat: bool = False,
    book: str = "all",
    only: set[str] | None = None,
    quality: int = 84,
    max_kb: int = 180,
    check_only: bool = False,
) -> dict[str, Any]:
    fonts = FontBank()
    specs = load_chapter_specs(book_filter=book)
    if only:
        specs = [s for s in specs if s.slug in only]
        missing = sorted(only - {s.slug for s in specs})
        if missing:
            raise ValueError("Unknown chapter slug(s): " + ", ".join(missing))

    target_dir = out_dir if flat else (out_dir / "assets" / "og")
    if not check_only:
        target_dir.mkdir(parents=True, exist_ok=True)

    results: list[dict[str, Any]] = []
    total_bytes = 0

    for spec in specs:
        if not spec.scene_path.is_file():
            raise FileNotFoundError(f"Missing scene asset for {spec.slug}: {spec.scene_path}")
        if not spec.cover_path.is_file():
            raise FileNotFoundError(f"Missing cover asset for {spec.slug}: {spec.cover_path}")
        if spec.proof_path and not spec.proof_path.is_file():
            raise FileNotFoundError(f"Missing proof asset for {spec.slug}: {spec.proof_path}")

        img, boxes, texts = render_chapter(spec, fonts)
        data, used_q, used_sub = encode_jpeg_within_budget(img, quality=quality, max_kb=max_kb)
        out_path = target_dir / f"{spec.slug}.jpg"
        if not check_only:
            out_path.write_bytes(data)

        total_bytes += len(data)
        results.append(
            {
                "slug": spec.slug,
                "book_id": spec.book_id,
                "ep_num": spec.ep_num,
                "title": spec.title,
                "output": str(out_path),
                "relative_output": f"{'assets/og/' if not flat else ''}{spec.slug}.jpg",
                "width": img.width,
                "height": img.height,
                "bytes": len(data),
                "kb": round(len(data) / 1024, 1),
                "jpeg_quality": used_q,
                "jpeg_subsampling": "4:4:4" if used_sub == 0 else "4:2:0",
                "boxes": [b.to_dict() for b in boxes],
                "texts": texts,
            }
        )

    return {
        "count": len(results),
        "total_bytes": total_bytes,
        "total_kb": round(total_bytes / 1024, 1),
        "avg_kb": round((total_bytes / 1024) / max(1, len(results)), 1),
        "fonts": fonts.summary(),
        "cards": results,
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Generate 1200x630 chapter OG social preview images for DeepRead Studio."
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        required=True,
        help="Output root directory. Writes to <out-dir>/assets/og/vol1-ep01.jpg ... unless --flat is set.",
    )
    parser.add_argument(
        "--flat",
        action="store_true",
        help="Write vol1-ep01.jpg ... directly into --out-dir without creating assets/og/.",
    )
    parser.add_argument(
        "--book",
        choices=("all", "vol1", "vol2"),
        default="all",
        help="Which book(s) to render (default: all).",
    )
    parser.add_argument(
        "--only",
        default="",
        help="Comma-separated chapter slugs to render (e.g. vol1-ep01,vol1-ep20,vol2-ep03).",
    )
    parser.add_argument(
        "--quality",
        type=int,
        default=84,
        help="Base JPEG quality (default: 84).",
    )
    parser.add_argument(
        "--max-kb",
        type=int,
        default=180,
        help="Soft file size ceiling per image in KB (default: 180).",
    )
    parser.add_argument(
        "--report",
        type=Path,
        default=None,
        help="Optional path to write JSON layout & size report.",
    )
    parser.add_argument(
        "--check-only",
        action="store_true",
        help="Render and validate all layout invariants in memory without writing image files.",
    )
    args = parser.parse_args(argv)

    only_set = {s.strip() for s in args.only.split(",") if s.strip()} or None
    summary = generate_cards(
        out_dir=args.out_dir,
        flat=args.flat,
        book=args.book,
        only=only_set,
        quality=args.quality,
        max_kb=args.max_kb,
        check_only=args.check_only,
    )

    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    sizes = [c["kb"] for c in summary["cards"]]
    print(
        f"Rendered {summary['count']} chapter OG cards "
        f"(total {summary['total_kb']} KB, avg {summary['avg_kb']} KB, "
        f"min {min(sizes) if sizes else 0} KB, max {max(sizes) if sizes else 0} KB)."
    )
    print(f"Fonts: {summary['fonts']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
