"""Headless Playwright verification for Book 2 Evidence Share Cards (Item 17).

Run from repo root:
    python tests/evidence_share.py

Design guarantees:
- Reads generated pages and resources from docs/ with all external requests intercepted.
- Aborts ALL external / analytics / font / third-party requests.
- Decodes exported 1080x1350 PNG QR codes directly from raw PNG pixels using a
  spec-compliant pure-Python ISO/IEC 18004 decoder (no external binary deps).
- Tests BOTH root mount and nested static subdirectory mount, BOTH inlined
  tools/evidence-qr.json and pure-JS offline QR fallback, desktop & mobile viewports,
  all 3 surfaces (courtroom proofs, study desk dual showcase, album expanded cards),
  in-site deep-link landing, overflow, mobile tap targets, blank-image guard, and close paths.
"""
from __future__ import annotations

import io
import json
from pathlib import Path
import re
import tempfile
from urllib.parse import unquote, urlsplit

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
DOCS = (ROOT / "docs").resolve()
TOOLS = (ROOT / "tools").resolve()


VIRTUAL_HOST = "study.test"
CANONICAL_PREFIX = "https://goupenguin.github.io/deepread-studio/"

# Pre-existing external hosts triggered by public pages on load (always aborted).
IGNORED_BG_HOSTS = {
    "fonts.googleapis.com",
    "fonts.gstatic.com",
    "deepread-stats.freshfeed.workers.dev",
    "busuanzi.ibruce.info",
}

EXPECTED_DOSSIER_URLS = {
    "01": CANONICAL_PREFIX + "mizuhara/ep02.html#c2p007",
    "02": CANONICAL_PREFIX + "mizuhara/ep04.html#c4p004",
    "03": CANONICAL_PREFIX + "mizuhara/ep04.html#c4p018",
    "04": CANONICAL_PREFIX + "mizuhara/ep01.html#c1p021",
    "05": CANONICAL_PREFIX + "mizuhara/ep03.html#c3p054",
    "06": CANONICAL_PREFIX + "mizuhara/ep03.html#c3p037",
    "07": CANONICAL_PREFIX + "mizuhara/ep02.html#c2p044",
    "08": CANONICAL_PREFIX + "mizuhara/ep02.html#c2p043",
    "09": CANONICAL_PREFIX + "mizuhara/ep05.html#c5p011",
    "10": CANONICAL_PREFIX + "mizuhara/ep06.html#c6p002",
    "11": CANONICAL_PREFIX + "mizuhara/ep01.html#c1p009",
    "12": CANONICAL_PREFIX + "mizuhara/ep07.html#c7p040",
}


# =============================================================================
# PURE-PYTHON ISO/IEC 18004 PIXEL-LEVEL QR DECODER (Versions 1..10, ECC-M)
# =============================================================================
_GF_EXP = [0] * 512
_GF_LOG = [0] * 256
_x = 1
for _i in range(255):
    _GF_EXP[_i] = _x
    _GF_LOG[_x] = _i
    _x <<= 1
    if _x & 0x100:
        _x ^= 0x11D
for _i in range(255, 512):
    _GF_EXP[_i] = _GF_EXP[_i - 255]

# Version -> (ec_per_block, [(count, data_codewords), ...], align_centers) for ECC-M
_QR_SPECS_M = {
    1: (10, [(1, 16)], []),
    2: (16, [(1, 28)], [6, 18]),
    3: (26, [(1, 44)], [6, 22]),
    4: (18, [(2, 32)], [6, 26]),
    5: (24, [(2, 43)], [6, 30]),
    6: (16, [(4, 27)], [6, 34]),
    7: (18, [(4, 31)], [6, 22, 38]),
    8: (22, [(2, 38), (2, 39)], [6, 24, 42]),
    9: (22, [(3, 36), (2, 37)], [6, 26, 46]),
    10: (26, [(4, 43), (1, 44)], [6, 28, 50]),
}


def _gf_mul(a: int, b: int) -> int:
    return 0 if (a == 0 or b == 0) else _GF_EXP[_GF_LOG[a] + _GF_LOG[b]]


def _rs_verify(block: list[int], ec_len: int) -> bool:
    for i in range(ec_len):
        alpha_i = _GF_EXP[i]
        acc = 0
        for cw in block:
            acc = _gf_mul(acc, alpha_i) ^ cw
        if acc != 0:
            return False
    return True


def _bch_format_m(mask: int) -> int:
    d = (mask & 7) << 10
    r = d
    for i in range(14, 9, -1):
        if (r >> i) & 1:
            r ^= 0x537 << (i - 10)
    return ((d | r) ^ 0x5412) & 0x7FFF


_VALID_FORMATS_M = {_bch_format_m(m): m for m in range(8)}


def _mask_bit(mask: int, r: int, c: int) -> int:
    if mask == 0:
        return int((r + c) % 2 == 0)
    if mask == 1:
        return int(r % 2 == 0)
    if mask == 2:
        return int(c % 3 == 0)
    if mask == 3:
        return int((r + c) % 3 == 0)
    if mask == 4:
        return int(((r // 2) + (c // 3)) % 2 == 0)
    if mask == 5:
        return int(((r * c) % 2) + ((r * c) % 3) == 0)
    if mask == 6:
        return int((((r * c) % 2) + ((r * c) % 3)) % 2 == 0)
    if mask == 7:
        return int((((r + c) % 2) + ((r * c) % 3)) % 2 == 0)
    raise ValueError(f"bad mask {mask}")


def _build_func_mask(ver: int, size: int) -> list[list[bool]]:
    func = [[False] * size for _ in range(size)]
    align = _QR_SPECS_M[ver][2]

    def mark_finder(tr: int, tc: int) -> None:
        for dr in range(-1, 8):
            for dc in range(-1, 8):
                r, c = tr + dr, tc + dc
                if 0 <= r < size and 0 <= c < size:
                    func[r][c] = True

    mark_finder(0, 0)
    mark_finder(0, size - 7)
    mark_finder(size - 7, 0)

    for ar in align:
        for ac in align:
            if func[ar][ac]:
                continue
            for dr in range(-2, 3):
                for dc in range(-2, 3):
                    func[ar + dr][ac + dc] = True

    for i in range(8, size - 8):
        func[6][i] = True
        func[i][6] = True

    for i in range(9):
        func[8][i] = True
        func[i][8] = True
    for i in range(size - 8, size):
        func[8][i] = True
        func[i][8] = True

    if ver >= 7:
        for i in range(18):
            a = i // 3
            b = size - 11 + (i % 3)
            func[a][b] = True
            func[b][a] = True

    return func


def decode_qr_from_png_bytes(png_bytes: bytes) -> str:
    """Locate, sample, validate, and decode the bottom-right QR code from a 1080x1350 PNG."""
    im = Image.open(io.BytesIO(png_bytes)).convert("RGB")
    w, h = im.size
    assert (w, h) == (1080, 1350), f"Expected 1080x1350 2x 4:5 PNG, got {w}x{h}"

    # Verify overall card is non-blank (meaningful pixel variance)
    thumb = im.resize((54, 67))
    pixels = list(thumb.get_flattened_data() if hasattr(thumb, "get_flattened_data") else thumb.getdata())
    unique_cols = len(set(pixels))
    assert unique_cols >= 25, f"Exported PNG looks blank/flat ({unique_cols} unique colors)"

    # Inspect the bottom-right QR box region (x=800..1000, y=1094..1294)
    box_x0, box_y0, box_x1, box_y1 = 800, 1094, 1000, 1294
    crop = im.crop((box_x0, box_y0, box_x1, box_y1)).convert("L")
    cw, ch = crop.size
    pix = crop.load()

    # Find exact dark bounding box inside the white quiet zone
    dark_xs: list[int] = []
    dark_ys: list[int] = []
    for y in range(ch):
        for x in range(cw):
            if pix[x, y] < 96:
                dark_xs.append(x)
                dark_ys.append(y)
    assert dark_xs and dark_ys, "No dark QR modules found in bottom-right QR region"

    x0, x1 = min(dark_xs), max(dark_xs)
    y0, y1 = min(dark_ys), max(dark_ys)
    span_x = x1 - x0 + 1
    span_y = y1 - y0 + 1
    assert abs(span_x - span_y) <= 2, f"QR bounding box is not square: {span_x}x{span_y}"

    # Measure quiet zone around dark QR area (must be pure white, >= 8px)
    assert x0 >= 8 and y0 >= 8 and (cw - 1 - x1) >= 8 and (ch - 1 - y1) >= 8, (
        f"QR quiet zone too tight: margins L={x0} T={y0} R={cw-1-x1} B={ch-1-y1}"
    )
    for margin_pt in [(x0 - 4, y0 - 4), (x1 + 4, y0 - 4), (x0 - 4, y1 + 4), (x1 + 4, y1 + 4)]:
        assert pix[margin_pt[0], margin_pt[1]] > 230, f"Quiet zone contaminated at {margin_pt}"

    # Measure 7-module height of the top-left finder pattern's left vertical bar
    finder_h = 0
    while y0 + finder_h <= y1 and pix[x0, y0 + finder_h] < 96:
        finder_h += 1
    assert finder_h >= 14 and finder_h % 7 == 0, f"Unexpected 7-module finder height: {finder_h}px"
    est_mod = finder_h // 7
    assert 2 <= est_mod <= 10, f"Unexpected QR module size: {est_mod}px"

    # Cross-check top bar thickness (1 module) at horizontal center of the finder
    top_bar = 0
    while y0 + top_bar <= y1 and pix[x0 + finder_h // 2, y0 + top_bar] < 96:
        top_bar += 1
    assert top_bar == est_mod, f"Finder top bar {top_bar}px != module {est_mod}px"

    size = round(span_x / est_mod)
    assert 21 <= size <= 57 and (size - 17) % 4 == 0, (
        f"Invalid QR dimension {size} (span={span_x}, mod={est_mod})"
    )
    ver = (size - 17) // 4
    assert ver in _QR_SPECS_M, f"Unsupported QR version {ver}"
    pitch = span_x / size

    # Sample every module center
    mat = [[0] * size for _ in range(size)]
    for r in range(size):
        sy = int(round(y0 + (r + 0.5) * pitch))
        for c in range(size):
            sx = int(round(x0 + (c + 0.5) * pitch))
            val = pix[sx, sy]
            assert val < 60 or val > 200, f"Ambiguous gray module at ({r},{c}): {val}"
            mat[r][c] = 1 if val < 128 else 0

    # Verify all 3 finder patterns (7x7)
    for tr, tc in [(0, 0), (0, size - 7), (size - 7, 0)]:
        for dr in range(7):
            for dc in range(7):
                want = int(
                    dr in (0, 6) or dc in (0, 6) or (2 <= dr <= 4 and 2 <= dc <= 4)
                )
                assert mat[tr + dr][tc + dc] == want, (
                    f"Finder pattern mismatch at ({tr},{tc})+({dr},{dc})"
                )

    # Read and verify both format info copies
    fmt1 = 0
    for c in (0, 1, 2, 3, 4, 5, 7, 8):
        fmt1 = (fmt1 << 1) | mat[8][c]
    for r in (7, 5, 4, 3, 2, 1, 0):
        fmt1 = (fmt1 << 1) | mat[r][8]

    fmt2 = 0
    for r in range(size - 1, size - 8, -1):
        fmt2 = (fmt2 << 1) | mat[r][8]
    for c in range(size - 8, size):
        fmt2 = (fmt2 << 1) | mat[8][c]

    assert fmt1 == fmt2, f"QR format copies disagree: {fmt1:#x} vs {fmt2:#x}"
    assert fmt1 in _VALID_FORMATS_M, f"QR format bits {fmt1:#x} not valid ECC-M format"
    mask = _VALID_FORMATS_M[fmt1]

    # Unmask data modules and read zig-zag codewords
    func = _build_func_mask(ver, size)
    bits: list[int] = []
    upward = True
    right = size - 1
    while right >= 1:
        if right == 6:
            right = 5
        for step in range(size):
            r = (size - 1 - step) if upward else step
            for dx in (0, 1):
                c = right - dx
                if func[r][c]:
                    continue
                bits.append(mat[r][c] ^ _mask_bit(mask, r, c))
        upward = not upward
        right -= 2

    ec_len, groups, _ = _QR_SPECS_M[ver]
    block_data_lens: list[int] = []
    for cnt, dc in groups:
        block_data_lens.extend([dc] * cnt)
    total_cw = sum(dc + ec_len for dc in block_data_lens)
    assert len(bits) >= total_cw * 8, "Not enough QR data bits"

    codewords = [
        int("".join(str(b) for b in bits[i * 8 : (i + 1) * 8]), 2)
        for i in range(total_cw)
    ]

    # De-interleave data and EC blocks
    num_blocks = len(block_data_lens)
    data_blocks: list[list[int]] = [[] for _ in range(num_blocks)]
    ec_blocks: list[list[int]] = [[] for _ in range(num_blocks)]
    pos = 0
    max_dc = max(block_data_lens)
    for i in range(max_dc):
        for b in range(num_blocks):
            if i < block_data_lens[b]:
                data_blocks[b].append(codewords[pos])
                pos += 1
    for i in range(ec_len):
        for b in range(num_blocks):
            ec_blocks[b].append(codewords[pos])
            pos += 1

    # Verify zero Reed-Solomon error syndromes on EVERY block
    full_data: list[int] = []
    for b in range(num_blocks):
        assert _rs_verify(data_blocks[b] + ec_blocks[b], ec_len), (
            f"Reed-Solomon syndrome error in QR block {b}"
        )
        full_data.extend(data_blocks[b])

    # Decode Byte mode (0100) bitstream
    dbits = "".join(f"{cw:08b}" for cw in full_data)
    mode = int(dbits[0:4], 2)
    assert mode == 0b0100, f"Expected QR byte mode (4), got {mode}"
    count_bits = 16 if ver >= 10 else 8
    byte_len = int(dbits[4 : 4 + count_bits], 2)
    payload_start = 4 + count_bits
    raw_bytes = bytes(
        int(dbits[payload_start + i * 8 : payload_start + (i + 1) * 8], 2)
        for i in range(byte_len)
    )
    return raw_bytes.decode("utf-8")


# =============================================================================
# HEADLESS PLAYWRIGHT TEST HARNESS (VIRTUAL HOST + SUBDIRECTORY + INJECTION)
# =============================================================================
class EvidenceHarness:
    def __init__(
        self,
        browser,
        width: int,
        height: int,
        prefix: str = "/",
        inline_qr: bool = True,
        break_proof_file: str | None = None,
    ):
        self.width = width
        self.height = height
        self.prefix = prefix if prefix.endswith("/") else prefix + "/"
        self.base = f"https://{VIRTUAL_HOST}{self.prefix}"
        self.inline_qr = inline_qr
        self.break_proof_file = break_proof_file

        self.errors: list[str] = []
        self.missing_assets: list[str] = []
        self.blocked_external: list[str] = []
        self.unexpected_external: list[str] = []

        self.context = browser.new_context(
            viewport={"width": width, "height": height},
            device_scale_factor=2 if width <= 430 else 1,
            accept_downloads=True,
        )
        self.page = self.context.new_page()
        self.page.set_default_timeout(7000)
        self.page.on("pageerror", self._on_pageerror)
        self.page.route("**/*", self._serve)

    def _on_pageerror(self, err) -> None:
        msg = str(err)
        # Pre-existing docs/index.html declares `@view-transition { navigation:auto }` while
        # mizuhara/ep*.html does not; Chromium reports this benign abort on cross-doc navigation.
        if "ViewTransition opt-in disabled" in msg:
            return
        self.errors.append(msg)

    def _serve(self, route):
        url = urlsplit(route.request.url)
        if url.netloc != VIRTUAL_HOST:
            self.blocked_external.append(route.request.url)
            if url.netloc.lower() not in IGNORED_BG_HOSTS:
                self.unexpected_external.append(route.request.url)
            return route.abort()

        raw_path = unquote(url.path)
        if not raw_path.startswith(self.prefix):
            self.missing_assets.append(raw_path)
            return route.fulfill(status=404, body="")

        rel = raw_path[len(self.prefix) :].lstrip("/") or "index.html"

        if rel == "evidence-qr.json" and not self.inline_qr:
            return route.fulfill(status=404, body="")

        if self.break_proof_file and rel.endswith(self.break_proof_file):
            return route.fulfill(status=404, body="")

        path = (DOCS / rel).resolve()
        if path.is_file() and path.is_relative_to(DOCS):
            return route.fulfill(path=path)

        self.missing_assets.append(raw_path)
        return route.fulfill(status=404, body="")

    def assert_clean(self, label: str) -> None:
        assert not self.errors, f"pageerror in {label}: {self.errors}"
        assert not self.missing_assets, f"missing local assets in {label}: {self.missing_assets}"
        assert not self.unexpected_external, (
            f"unexpected external request in {label}: {self.unexpected_external}"
        )

    def close(self) -> None:
        self.context.close()


def assert_no_overflow(page, label: str, selectors: tuple[str, ...] = ()) -> None:
    metrics = page.evaluate(
        """sels => {
          const iw = window.innerWidth;
          const docSw = document.documentElement.scrollWidth;
          const bodySw = document.body.scrollWidth;
          const boxes = {};
          for (const sel of sels) {
            const el = document.querySelector(sel);
            if (!el) continue;
            const st = getComputedStyle(el);
            if (st.display === 'none' || st.visibility === 'hidden') continue;
            const r = el.getBoundingClientRect();
            boxes[sel] = {
              left: Math.round(r.left * 10) / 10,
              right: Math.round(r.right * 10) / 10,
              top: Math.round(r.top * 10) / 10,
              bottom: Math.round(r.bottom * 10) / 10,
              width: Math.round(r.width * 10) / 10,
              height: Math.round(r.height * 10) / 10,
            };
          }
          return { iw, ih: window.innerHeight, docSw, bodySw, boxes };
        }""",
        list(selectors),
    )
    iw = metrics["iw"]
    assert metrics["docSw"] <= iw + 1 and metrics["bodySw"] <= iw + 1, (
        f"horizontal overflow at {label}: {metrics}"
    )
    for sel, box in metrics["boxes"].items():
        assert box["width"] > 0 and box["height"] > 0, f"{sel} empty box at {label}: {box}"
        assert box["left"] >= -1 and box["right"] <= iw + 1, (
            f"{sel} overflows viewport ({iw}px) at {label}: {box}"
        )


def assert_tap_target_accessible(page, selector: str, label: str) -> None:
    info = page.evaluate(
        """sel => {
          const el = document.querySelector(sel);
          if (!el) return { ok: false, reason: 'missing' };
          el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
          const r = el.getBoundingClientRect();
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          const hit = document.elementFromPoint(cx, cy);
          const hitInside = Boolean(hit && (hit === el || el.contains(hit)));
          return {
            ok: r.width >= 44 && r.height >= 44 && hitInside,
            width: Math.round(r.width * 10) / 10,
            height: Math.round(r.height * 10) / 10,
            hitInside,
            hitTag: hit ? (hit.tagName + '#' + hit.id + '.' + hit.className) : null,
          };
        }""",
        selector,
    )
    assert info["ok"], f"Tap target check failed for {selector} ({label}): {info}"


def wait_modal_ready(page) -> None:
    page.wait_for_function(
        """() => {
          const m = document.getElementById('evidenceShareModal');
          const btn = document.getElementById('evShareDownload');
          const load = document.getElementById('evShareLoading');
          return Boolean(m && m.open && btn && !btn.disabled && (!load || load.hidden));
        }""",
        timeout=6000,
    )


def download_modal_png(page, tmp_dir: Path) -> tuple[str, bytes]:
    wait_modal_ready(page)
    with page.expect_download() as dl_info:
        page.locator("#evShareDownload").click()
    dl = dl_info.value
    out_path = tmp_dir / dl.suggested_filename
    dl.save_as(str(out_path))
    return dl.suggested_filename, out_path.read_bytes()


def test_courtroom_proofs_desktop_and_mobile(browser, tmp_dir: Path) -> None:
    # 1. Multi-slip selection accuracy + lightbox + skins + close paths on desktop & mobile
    for w, h in [(1440, 900), (390, 844), (320, 660)]:
        tag = f"proofs-{w}x{h}"
        env = EvidenceHarness(browser, w, h)
        try:
            p = env.page
            p.goto(env.base + "mizuhara/ep01.html")
            p.wait_for_selector("#proof-spoken")

            # Open the archive <details>
            p.locator("#proof-spoken > summary").click()
            p.wait_for_selector("#proof-spoken[open] .ev-slip-save-btn")
            assert p.locator("#proof-spoken .ev-slip-save-btn").count() == 2

            assert_tap_target_accessible(p, "[data-ev-save-proof='proof-spoken--0']", f"{tag}-s0")
            assert_tap_target_accessible(p, "[data-ev-save-proof='proof-spoken--1']", f"{tag}-s1")
            assert_no_overflow(p, f"{tag}-open-archive")

            # Save Slip 0 (PDF p.9)
            p.locator("[data-ev-save-proof='proof-spoken--0']").click()
            wait_modal_ready(p)
            assert_no_overflow(p, f"{tag}-modal-s0", ("#evidenceShareModal", "#evShareCanvas"))
            assert_tap_target_accessible(p, "#evShareClose", f"{tag}-close-btn")
            assert_tap_target_accessible(p, "#evShareDownload", f"{tag}-dl-btn")

            name0, png0 = download_modal_png(p, tmp_dir)
            assert name0 == "benlei-proof-spoken-0.png", name0
            qr0 = decode_qr_from_png_bytes(png0)
            assert qr0 == CANONICAL_PREFIX + "mizuhara/ep01.html#proof-spoken--0", qr0

            # Toggle ivory/dark skin and verify canvas redraws cleanly & QR still decodes
            other_skin = "ivory" if p.locator("[data-ev-skin='dark']").get_attribute("aria-pressed") == "true" else "dark"
            p.locator(f"[data-ev-skin='{other_skin}']").click()
            _, png0_alt = download_modal_png(p, tmp_dir)
            assert png0_alt != png0, f"Skin switch did not redraw PNG ({tag})"
            assert decode_qr_from_png_bytes(png0_alt) == qr0

            # Close via X button
            p.locator("#evShareClose").click()
            p.wait_for_function("!document.getElementById('evidenceShareModal').open")

            # Save Slip 1 (PDF p.10) — confirms selecting slip 1 saves slip 1, NOT slip 0!
            p.locator("[data-ev-save-proof='proof-spoken--1']").click()
            name1, png1 = download_modal_png(p, tmp_dir)
            assert name1 == "benlei-proof-spoken-1.png", name1
            assert png1 != png0, f"Slip 1 PNG unexpectedly matched Slip 0 PNG ({tag})"
            qr1 = decode_qr_from_png_bytes(png1)
            assert qr1 == CANONICAL_PREFIX + "mizuhara/ep01.html#proof-spoken--1", qr1

            # Close via Escape key
            p.keyboard.press("Escape")
            p.wait_for_function("!document.getElementById('evidenceShareModal').open")

            # Test Lightbox entry on Slip 1
            p.locator("#proof-spoken .slip").nth(1).locator(".figure-trigger").click()
            p.wait_for_selector("#lightbox.open #evLightboxSave:not([hidden])")
            p.locator("#evLightboxSave").click()
            _, png_lb = download_modal_png(p, tmp_dir)
            assert decode_qr_from_png_bytes(png_lb) == qr1
            # Close via backdrop click
            p.mouse.click(4, 4)
            p.wait_for_function("!document.getElementById('evidenceShareModal').open")
            p.locator("#lightboxClose").click()

            env.assert_clean(tag)
        finally:
            env.close()

    # 2. Verify EVERY remaining Book 2 proof slip across ep02..ep08 (all 13 slips total!)
    env = EvidenceHarness(browser, 1440, 900)
    try:
        p = env.page
        checks = [
            ("ep02.html", "proof-wire", 2),
            ("ep03.html", "proof-last", 2),
            ("ep04.html", "proof-return", 1),
            ("ep05.html", "proof-signal", 1),
            ("ep06.html", "proof-paycheck", 2),
            ("ep07.html", "proof-term", 2),
            ("ep08.html", "proof-extend", 1),
        ]
        for ep, arch_id, expected_count in checks:
            p.goto(env.base + f"mizuhara/{ep}")
            p.locator(f"#{arch_id} > summary").click()
            p.wait_for_selector(f"#{arch_id}[open] .ev-slip-save-btn")
            assert p.locator(f"#{arch_id} .ev-slip-save-btn").count() == expected_count
            for idx in range(expected_count):
                p.locator(f"[data-ev-save-proof='{arch_id}--{idx}']").click()
                _, png_bytes = download_modal_png(p, tmp_dir)
                decoded = decode_qr_from_png_bytes(png_bytes)
                want = f"{CANONICAL_PREFIX}mizuhara/{ep}#{arch_id}--{idx}"
                assert decoded == want, f"{ep} slip {idx}: got {decoded!r}, want {want!r}"
                p.locator("#evShareClose").click()
                p.wait_for_function("!document.getElementById('evidenceShareModal').open")
        env.assert_clean("all-13-proofs")
    finally:
        env.close()
    print("PASS Surface A: all 13 courtroom proof slips (ep01-ep08), desktop + mobile 390/320, lightbox, skins, close paths, pixel QR decode")


def open_locker_scene(page, base: str, unlock_all_cards: bool = False) -> None:
    def init_script(unlock: bool) -> str:
        s = "localStorage.setItem('dr-study-scene', 'locker');"
        if unlock:
            s += "localStorage.setItem('dr-locker-dossier-v1', JSON.stringify([0,1,2,3,4,5,6,7,8,9,10,11]));"
        return s

    page.add_init_script(init_script(unlock_all_cards))
    page.goto(base + "index.html")
    page.wait_for_selector("#lockerCards")
    page.wait_for_selector("#squeezeTable", state="attached")
    # Ensure body scene is locker
    scene = page.evaluate("document.body.getAttribute('data-scene')")
    assert scene == "locker", f"Expected locker scene, got {scene}"


def test_study_desk_and_album_dossier_cards(browser, tmp_dir: Path) -> None:
    for w, h in [(1440, 900), (390, 844)]:
        tag = f"desk-album-{w}x{h}"
        env = EvidenceHarness(browser, w, h)
        try:
            p = env.page
            open_locker_scene(p, env.base, unlock_all_cards=True)

            # Open the Jay Min 12-card pack on 书房桌面
            p.locator("#lockerCards").click()
            p.wait_for_selector("#squeezeTable[open]")
            # Reveal the 2 cards on 书房桌面
            p.locator("#squeezeTable .again").click()
            p.wait_for_selector("#evPairBar:not([hidden]) .ev-pair-save-btn")

            btns = p.locator("#evPairBar .ev-pair-save-btn")
            assert btns.count() == 2, f"Expected 2 desk save buttons, got {btns.count()}"
            no_a = btns.nth(0).get_attribute("data-ev-save-dossier")
            no_b = btns.nth(1).get_attribute("data-ev-save-dossier")
            assert no_a in EXPECTED_DOSSIER_URLS and no_b in EXPECTED_DOSSIER_URLS
            assert no_a != no_b, f"Two dealt cards should differ: {no_a} vs {no_b}"

            assert_tap_target_accessible(p, f"#evPairBar [data-ev-save-dossier='{no_a}']", f"{tag}-desk-a")
            assert_tap_target_accessible(p, f"#evPairBar [data-ev-save-dossier='{no_b}']", f"{tag}-desk-b")
            assert_no_overflow(p, f"{tag}-desk-pair")

            # Save Card A from 书房桌面
            btns.nth(0).click()
            wait_modal_ready(p)
            assert_no_overflow(p, f"{tag}-desk-modal-a", ("#evidenceShareModal", "#evShareCanvas"))
            name_a, png_a = download_modal_png(p, tmp_dir)
            assert name_a == f"benlei-dossier-{no_a}.png", name_a
            qr_a = decode_qr_from_png_bytes(png_a)
            assert qr_a == EXPECTED_DOSSIER_URLS[no_a], f"got {qr_a}, want {EXPECTED_DOSSIER_URLS[no_a]}"

            # Escape closes ONLY #evidenceShareModal, leaving #squeezeTable open!
            p.keyboard.press("Escape")
            p.wait_for_function("!document.getElementById('evidenceShareModal').open")
            assert p.evaluate("document.getElementById('squeezeTable').open"), (
                f"Escape closed #squeezeTable behind modal ({tag})"
            )

            # Save Card B from 书房桌面 — confirms picking B saves B!
            btns.nth(1).click()
            name_b, png_b = download_modal_png(p, tmp_dir)
            assert name_b == f"benlei-dossier-{no_b}.png", name_b
            assert png_b != png_a, f"Card B PNG matched Card A PNG ({tag})"
            qr_b = decode_qr_from_png_bytes(png_b)
            assert qr_b == EXPECTED_DOSSIER_URLS[no_b], f"got {qr_b}, want {EXPECTED_DOSSIER_URLS[no_b]}"
            p.locator("#evShareClose").click()
            p.wait_for_function("!document.getElementById('evidenceShareModal').open")

            # Expand Card A directly from 书房桌面 -> verify #evNavSaveBtn works without closing .enlarged!
            p.locator("#squeezeTable .pair .covered").nth(0).click()
            p.wait_for_selector("#squeezeTable .enlarged:not([hidden])")
            p.wait_for_selector("#evNavSaveBtn:not([hidden])")
            assert_tap_target_accessible(p, "#evNavSaveBtn", f"{tag}-desk-enlarged-save")
            p.locator("#evNavSaveBtn").click()
            _, png_enlarged_desk = download_modal_png(p, tmp_dir)
            assert decode_qr_from_png_bytes(png_enlarged_desk) == EXPECTED_DOSSIER_URLS[no_a]
            p.locator("#evShareClose").click()
            p.wait_for_function("!document.getElementById('evidenceShareModal').open")
            assert p.evaluate("!document.querySelector('#squeezeTable .enlarged').hidden"), (
                f"Clicking save closed .enlarged ({tag})"
            )
            # Return from desk-enlarged to desk pair
            p.locator("#squeezeTable .putaway").click()
            p.wait_for_selector("#squeezeTable .collect:not([hidden])")

            # Surface C: Open 卡册 (.folio) and expand two distinct cards (#02 & #11)
            p.locator("#squeezeTable .collect").click()
            p.wait_for_selector("#squeezeTable .folio:not([hidden])")

            # Click Card #02 (index 1 in 12-card grid)
            p.locator("#squeezeTable .plates button").nth(1).click()
            p.wait_for_selector("#squeezeTable .enlarged:not([hidden])")
            p.wait_for_selector("#evNavSaveBtn:not([hidden])")
            assert p.locator("#evNavSaveBtn").get_attribute("data-ev-save-dossier") == "02"
            p.locator("#evNavSaveBtn").click()
            name_02, png_02 = download_modal_png(p, tmp_dir)
            assert name_02 == "benlei-dossier-02.png", name_02
            assert decode_qr_from_png_bytes(png_02) == EXPECTED_DOSSIER_URLS["02"]
            p.locator("#evShareClose").click()
            p.wait_for_function("!document.getElementById('evidenceShareModal').open")

            # Return to album, click Card #11 (index 10)
            p.locator("#squeezeTable .putaway").click()
            p.wait_for_selector("#squeezeTable .folio:not([hidden])")
            p.locator("#squeezeTable .plates button").nth(10).click()
            p.wait_for_selector("#squeezeTable .enlarged:not([hidden])")
            assert p.locator("#evNavSaveBtn").get_attribute("data-ev-save-dossier") == "11"
            p.locator("#evNavSaveBtn").click()
            name_11, png_11 = download_modal_png(p, tmp_dir)
            assert name_11 == "benlei-dossier-11.png", name_11
            assert png_11 != png_02
            assert decode_qr_from_png_bytes(png_11) == EXPECTED_DOSSIER_URLS["11"]
            p.locator("#evShareClose").click()
            p.wait_for_function("!document.getElementById('evidenceShareModal').open")

            env.assert_clean(tag)
        finally:
            env.close()

    # Verify Book 1 casino deck does NOT display baseball dossier save buttons
    env = EvidenceHarness(browser, 1440, 900)
    try:
        p = env.page
        p.add_init_script("localStorage.setItem('dr-study-scene', 'tokyo');")
        p.goto(env.base + "index.html")
        p.wait_for_selector("#deskCards")
        p.locator("#deskCards").click()
        p.wait_for_selector("#squeezeTable[open]")
        p.locator("#squeezeTable .again").click()
        p.wait_for_selector("#squeezeTable .pair:not([hidden])")
        assert p.locator("#evPairBar").is_hidden()
        p.locator("#squeezeTable .pair .covered").nth(0).click()
        p.wait_for_selector("#squeezeTable .enlarged:not([hidden])")
        assert p.locator("#evNavSaveBtn").is_hidden()
        env.assert_clean("book1-casino-isolation")
    finally:
        env.close()
    print("PASS Surfaces B & C: Study Desk dual cards, Desk enlarged, Album expanded cards (#02 & #11), Escape preservation, Book 1 isolation")


def test_subdirectory_offline_qr_fallback_and_landing(browser, tmp_dir: Path) -> None:
    """Verify nested static subdirectory (/mirror/sub/deepread-studio/), pure-JS offline QR
    fallback (without evidence-qr.json), and end-to-end QR -> in-site deep-link landing."""
    sub_prefix = "/mirror/sub/deepread-studio/"

    for w, h in [(1440, 900), (390, 844)]:
        tag = f"subdir-offline-landing-{w}x{h}"
        # inline_qr=False forces pure-JS offline QR encoder (evidence-qr.json returns 404)
        env = EvidenceHarness(browser, w, h, prefix=sub_prefix, inline_qr=False)
        try:
            p = env.page

            # 1. Export proof slip #1 in subdirectory using pure-JS offline QR
            p.goto(env.base + "mizuhara/ep01.html")
            p.locator("#proof-spoken > summary").click()
            p.locator("[data-ev-save-proof='proof-spoken--1']").click()
            _, png_proof = download_modal_png(p, tmp_dir)
            decoded_proof_url = decode_qr_from_png_bytes(png_proof)
            assert decoded_proof_url == CANONICAL_PREFIX + "mizuhara/ep01.html#proof-spoken--1", decoded_proof_url
            p.locator("#evShareClose").click()

            # 2. Navigate to decoded proof URL on the nested static subdirectory host
            rel_proof = decoded_proof_url[len(CANONICAL_PREFIX) :]
            p.goto(env.base + rel_proof)
            p.wait_for_function("document.getElementById('proof-spoken')?.open === true")
            landing_proof = p.evaluate(
                """() => {
                  const d = document.getElementById('proof-spoken');
                  const slip = d.querySelectorAll('.slip')[1];
                  const r = slip.getBoundingClientRect();
                  return {
                    open: d.open,
                    highlighted: slip.classList.contains('ev-landing-target'),
                    top: Math.round(r.top),
                    bottom: Math.round(r.bottom),
                    ih: window.innerHeight,
                  };
                }"""
            )
            assert landing_proof["open"] and landing_proof["highlighted"], landing_proof
            assert 20 <= landing_proof["top"] < landing_proof["ih"] - 40, (
                f"Proof slip 1 not landed cleanly in viewport ({tag}): {landing_proof}"
            )

            # 3. Export dossier card #02 from Study Desk in nested subdirectory using pure-JS QR,
            #    then click #evShareJump to verify relative subdirectory navigation + paragraph landing!
            open_locker_scene(p, env.base, unlock_all_cards=True)
            p.locator("#lockerCards").click()
            p.wait_for_selector("#squeezeTable[open]")
            p.locator("#squeezeTable .again").click()
            p.locator("#squeezeTable .collect").click()
            p.wait_for_selector("#squeezeTable .folio:not([hidden])")
            p.locator("#squeezeTable .plates button").nth(1).click()  # Card #02
            p.locator("#evNavSaveBtn").click()
            _, png_card02 = download_modal_png(p, tmp_dir)
            decoded_card_url = decode_qr_from_png_bytes(png_card02)
            assert decoded_card_url == EXPECTED_DOSSIER_URLS["02"], decoded_card_url

            jump_href = p.locator("#evShareJump").get_attribute("href")
            assert jump_href == "./mizuhara/ep04.html#c4p004", f"Bad relative href: {jump_href}"

            # Click the in-site jump button and verify it lands inside the nested subdirectory!
            with p.expect_navigation():
                p.locator("#evShareJump").click()
            assert p.url == env.base + "mizuhara/ep04.html#c4p004", f"Unexpected landed URL: {p.url}"
            p.wait_for_selector("#c4p004.ev-landing-target")
            landing_p = p.evaluate(
                """() => {
                  const el = document.getElementById('c4p004');
                  const r = el.getBoundingClientRect();
                  return {
                    highlighted: el.classList.contains('ev-landing-target'),
                    top: Math.round(r.top),
                    ih: window.innerHeight,
                  };
                }"""
            )
            assert landing_p["highlighted"] and 20 <= landing_p["top"] < landing_p["ih"] - 40, (
                f"Paragraph #c4p004 not landed cleanly ({tag}): {landing_p}"
            )
            env.assert_clean(tag)
        finally:
            env.close()
    print("PASS Static subdirectory (/mirror/sub/deepread-studio/), pure-JS offline QR fallback, and end-to-end deep-link landing")


def test_blank_image_guard(browser) -> None:
    env = EvidenceHarness(browser, 390, 844, break_proof_file="line-spoken-0.png")
    try:
        p = env.page
        p.goto(env.base + "mizuhara/ep01.html")
        p.locator("#proof-spoken > summary").click()
        p.locator("[data-ev-save-proof='proof-spoken--0']").click()
        p.wait_for_function(
            """() => {
              const s = document.getElementById('evShareStatus');
              return Boolean(s && s.classList.contains('is-error') && s.textContent.includes('空白图'));
            }""",
            timeout=5000,
        )
        assert p.locator("#evShareDownload").is_disabled(), "Download must stay disabled on broken image"
        p.locator("#evShareClose").click()
        p.wait_for_function("!document.getElementById('evidenceShareModal').open")
        assert not env.errors
        assert not env.unexpected_external
    finally:
        env.close()
    print("PASS Blank-image guard blocks export and stays closable on broken proof image")


def main() -> None:
    with tempfile.TemporaryDirectory(prefix="evidence-share-test-") as td:
        tmp_dir = Path(td)
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True, args=["--enable-unsafe-swiftshader"])
            try:
                test_courtroom_proofs_desktop_and_mobile(browser, tmp_dir)
                test_study_desk_and_album_dossier_cards(browser, tmp_dir)
                test_subdirectory_offline_qr_fallback_and_landing(browser, tmp_dir)
                test_blank_image_guard(browser)
            finally:
                browser.close()
    print("ALL EVIDENCE SHARE TESTS PASSED")


if __name__ == "__main__":
    main()
