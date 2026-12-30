#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Offline automated QA suite for DeepRead Studio 1200x630 chapter OG cards.

Run:
    python tests/chapter_art.py

Generates all 32 cards into an isolated temporary directory (never touches docs/
or raw_books/) and verifies:
  1. Exact 32 filenames under assets/og/ (vol1-ep01..24, vol2-ep01..08)
  2. JPEG format, exact 1200x630 RGB dimensions, and compact file sizes
  3. Safe-zone bounds, zero overlap, zero title truncation, zero site UI chrome
  4. 100% live title + verbatim fact/quote provenance against examples/
  5. Pixel-level visual differentiation between Book 1 and Book 2 themes
  6. Thumbnail-scale (300x158) headline legibility & luminance contrast
  7. CLI flags (--flat, --book, --only, --check-only) + ultra-long title stress test
"""
from __future__ import annotations

import json
from pathlib import Path
import re
import statistics
import subprocess
import sys
import tempfile

from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[1]
TOOLS_DIR = REPO_ROOT / "tools"
EXAMPLES_DIR = REPO_ROOT / "examples"
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

import chapter_art  # noqa: E402

EXPECTED_SLUGS = (
    [f"vol1-ep{i:02d}" for i in range(1, 25)]
    + [f"vol2-ep{i:02d}" for i in range(1, 9)]
)


def _norm(text: str) -> str:
    return re.sub(r"\s+", "", text).replace(",", "").replace("，", "")


def _pixels(img: Image.Image) -> list:
    fn = getattr(img, "get_flattened_data", img.getdata)
    return list(fn())


def _mean_rgb(img: Image.Image, box: tuple[int, int, int, int]) -> tuple[float, float, float]:
    crop = img.crop(box)
    pixels = _pixels(crop)
    n = len(pixels)
    return (
        sum(p[0] for p in pixels) / n,
        sum(p[1] for p in pixels) / n,
        sum(p[2] for p in pixels) / n,
    )


def _verify_source_provenance() -> None:
    specs = chapter_art.load_chapter_specs("all")
    assert [s.slug for s in specs] == EXPECTED_SLUGS, f"Unexpected slug list: {[s.slug for s in specs]}"

    # Book 1 live titles & verbatim facts/quotes against examples/tokeru-daio-paper/episodes/*.md
    b2_data = json.loads((EXAMPLES_DIR / "mizuhara-homeplate" / "book2_data.json").read_text(encoding="utf-8"))
    b2_by_n = {int(c["n"]): c for c in b2_data["chapters"]}

    for spec in specs:
        assert spec.source_path and spec.source_path.is_file(), f"Missing source for {spec.slug}"
        if spec.book_id == "vol1":
            raw = spec.source_path.read_text(encoding="utf-8")
            h1 = next(ln[2:].strip() for ln in raw.splitlines() if ln.startswith("# "))
            expected_title = re.sub(r"^第\s*\d+\s*集\s*[｜|：:\-—]?\s*", "", h1).strip()
            assert spec.title == expected_title, f"{spec.slug}: title drift {spec.title!r} != {expected_title!r}"
            corpus = _norm(raw)
        else:
            ch = b2_by_n[spec.ep_num]
            assert spec.title == ch["title"].strip(), f"{spec.slug}: title drift"
            corpus = _norm(json.dumps(ch, ensure_ascii=False))
            if spec.quote:
                assert spec.quote in ch["quote"], (
                    f"{spec.slug}: quote must be verbatim substring of book2_data.json quote"
                )

        for fact in spec.facts:
            assert _norm(fact) in corpus, f"{spec.slug}: unverified fact token {fact!r}"
        if spec.quote:
            core = spec.quote.strip("“”「」")
            assert _norm(core) in corpus, f"{spec.slug}: unverified quote {spec.quote!r}"

        # Ensure all visual paths stay strictly inside public examples/
        for asset in (spec.scene_path, spec.cover_path, spec.proof_path):
            if asset is not None:
                resolved = asset.resolve()
                assert resolved.is_relative_to(EXAMPLES_DIR.resolve()), (
                    f"{spec.slug}: non-public asset path {resolved}"
                )
                assert resolved.is_file(), f"{spec.slug}: missing asset {resolved}"


def _verify_full_generation_and_pixels(tmp_dir: Path) -> None:
    report_path = tmp_dir / "report.json"
    cmd = [
        sys.executable,
        str(TOOLS_DIR / "chapter_art.py"),
        "--out-dir",
        str(tmp_dir),
        "--report",
        str(report_path),
    ]
    proc = subprocess.run(cmd, cwd=REPO_ROOT, capture_output=True, text=True, check=False)
    assert proc.returncode == 0, f"CLI failed:\nSTDOUT:\n{proc.stdout}\nSTDERR:\n{proc.stderr}"
    assert report_path.is_file(), "Missing JSON report"

    og_dir = tmp_dir / "assets" / "og"
    actual_files = sorted(p.name for p in og_dir.glob("*"))
    expected_files = sorted(f"{slug}.jpg" for slug in EXPECTED_SLUGS)
    assert actual_files == expected_files, f"File mismatch: {actual_files} != {expected_files}"

    report = json.loads(report_path.read_text(encoding="utf-8"))
    assert report["count"] == 32, f"Expected 32 cards, got {report['count']}"
    assert report["avg_kb"] <= 150.0, f"Average card size too large: {report['avg_kb']} KB"

    vol1_canvas_rgbs = []
    vol2_canvas_rgbs = []

    for card in report["cards"]:
        slug = card["slug"]
        out_path = Path(card["output"])
        assert out_path.is_file(), f"Missing output file for {slug}"
        size_kb = out_path.stat().st_size / 1024.0
        assert 30.0 <= size_kb <= 180.0, f"{slug}: unexpected file size {size_kb:.1f} KB"

        # Verify image metadata & dimensions
        with Image.open(out_path) as im:
            assert im.format == "JPEG", f"{slug}: expected JPEG, got {im.format}"
            assert im.size == (1200, 630), f"{slug}: wrong size {im.size}"
            assert im.mode == "RGB", f"{slug}: wrong mode {im.mode}"

            # Verify Book 1 vs Book 2 distinct visual palette & architectural markers
            bg_rgb = _mean_rgb(im, (70, 420, 320, 490))
            if card["book_id"] == "vol1":
                vol1_canvas_rgbs.append(bg_rgb)
                spine_rgb = _mean_rgb(im, (0, 20, 7, 170))
                assert spine_rgb[0] > 170 and spine_rgb[0] - spine_rgb[2] > 90, (
                    f"{slug}: expected crimson Book 1 spine, got {spine_rgb}"
                )
            else:
                vol2_canvas_rgbs.append(bg_rgb)
                top_bar_rgb = _mean_rgb(im, (40, 0, 380, 7))
                assert top_bar_rgb[2] > 180 and top_bar_rgb[2] - top_bar_rgb[0] > 80, (
                    f"{slug}: expected stadium cobalt Book 2 top bar, got {top_bar_rgb}"
                )

            # Verify thumbnail-scale (300x158) headline legibility contrast
            thumb = im.resize((300, 158), Image.Resampling.LANCZOS).convert("L")
            tbox = next(b for b in card["boxes"] if b["name"] == "title_primary")
            tx1 = max(0, int(tbox["x1"] / 4) - 2)
            ty1 = max(0, int(tbox["y1"] / 4) - 2)
            tx2 = min(300, int(tbox["x2"] / 4) + 2)
            ty2 = min(158, int(tbox["y2"] / 4) + 2)
            luma = _pixels(thumb.crop((tx1, ty1, tx2, ty2)))
            contrast_span = max(luma) - statistics.median(luma)
            assert contrast_span >= 145, (
                f"{slug}: weak thumbnail title contrast span={contrast_span:.1f}"
            )

        # Verify layout boxes: safe zones + zero overlap + zero title truncation
        boxes = card["boxes"]
        text_boxes = [b for b in boxes if b["name"] not in ("hardcover", "proof_exhibit")]
        for b in text_boxes:
            assert b["x1"] >= 55 and b["x2"] <= 752, f"{slug}: horizontal safe-zone breach {b}"
            assert b["y1"] >= 39 and b["y2"] <= 592, f"{slug}: vertical safe-zone breach {b}"
        for i in range(len(boxes)):
            for j in range(i + 1, len(boxes)):
                a, b = boxes[i], boxes[j]
                ix = min(a["x2"], b["x2"]) - max(a["x1"], b["x1"])
                iy = min(a["y2"], b["y2"]) - max(a["y1"], b["y1"])
                assert not (ix > 1.0 and iy > 1.0), f"{slug}: overlap {a['name']} vs {b['name']}"

        title_texts = " ".join(card["texts"])
        assert "…" not in card["title"] and "..." not in card["title"], f"{slug}: truncated title"
        for bad in chapter_art.FORBIDDEN_UI_TOKENS:
            assert bad not in title_texts, f"{slug}: forbidden UI string {bad!r}"

    # Verify global Book 1 (warm obsidian) vs Book 2 (cool midnight navy) palette separation
    v1_r = sum(c[0] for c in vol1_canvas_rgbs) / len(vol1_canvas_rgbs)
    v1_b = sum(c[2] for c in vol1_canvas_rgbs) / len(vol1_canvas_rgbs)
    v2_r = sum(c[0] for c in vol2_canvas_rgbs) / len(vol2_canvas_rgbs)
    v2_b = sum(c[2] for c in vol2_canvas_rgbs) / len(vol2_canvas_rgbs)
    assert v1_r > v1_b, f"Book 1 base should be warm (R>B), got R={v1_r:.1f}, B={v1_b:.1f}"
    assert v2_b > v2_r + 12, f"Book 2 base should be cool navy (B>R+12), got R={v2_r:.1f}, B={v2_b:.1f}"


def _verify_cli_modes_and_long_title_stress(tmp_dir: Path) -> None:
    # 1. --flat + --only
    flat_dir = tmp_dir / "flat_subset"
    proc = subprocess.run(
        [
            sys.executable,
            str(TOOLS_DIR / "chapter_art.py"),
            "--out-dir",
            str(flat_dir),
            "--flat",
            "--only",
            "vol1-ep01,vol1-ep20,vol2-ep07",
        ],
        cwd=REPO_ROOT,
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, f"--flat --only failed: {proc.stderr}"
    assert sorted(p.name for p in flat_dir.glob("*.jpg")) == [
        "vol1-ep01.jpg",
        "vol1-ep20.jpg",
        "vol2-ep07.jpg",
    ]

    # 2. --book vol2 + --check-only (writes zero files)
    dry_dir = tmp_dir / "dry_run"
    proc = subprocess.run(
        [
            sys.executable,
            str(TOOLS_DIR / "chapter_art.py"),
            "--out-dir",
            str(dry_dir),
            "--book",
            "vol2",
            "--check-only",
        ],
        cwd=REPO_ROOT,
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, f"--check-only failed: {proc.stderr}"
    assert not dry_dir.exists(), "--check-only must not create output directory"

    # 3. Synthetic ultra-long title resilience (in-memory only)
    fonts = chapter_art.FontBank()
    specs = chapter_art.load_chapter_specs("all")
    s1 = specs[19]  # vol1-ep20
    stress_v1 = chapter_art.ChapterSpec(
        **{
            **s1.__dict__,
            "title": "超长标题压力测试①：澳门贵宾厅与华尔街百亿爆仓档案——多币种账本、跨境审计与神经科学全景解剖实录",
            "quote": "“即便在超长标题和原句同时出现的情况下，卡片也必须严格守住安全区且绝不重叠。”",
        }
    )
    img1, boxes1, _ = chapter_art.render_chapter(stress_v1, fonts)
    assert img1.size == (1200, 630) and len(boxes1) >= 5

    s2 = specs[30]  # vol2-ep07
    stress_v2 = chapter_art.ChapterSpec(
        **{
            **s2.__dict__,
            "title": "十八个月，四十八个月，五十七个月：联邦量刑指南二十五级的三方角力",
        }
    )
    img2, boxes2, _ = chapter_art.render_chapter(stress_v2, fonts)
    assert img2.size == (1200, 630) and len(boxes2) >= 5


def main() -> int:
    _verify_source_provenance()
    with tempfile.TemporaryDirectory(prefix="deepread_og_test_") as tmp:
        tmp_dir = Path(tmp)
        _verify_full_generation_and_pixels(tmp_dir)
        _verify_cli_modes_and_long_title_stress(tmp_dir)
    print("chapter_art tests PASSED (32/32 cards, provenance, geometry, palette, thumbnails, CLI, stress).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
