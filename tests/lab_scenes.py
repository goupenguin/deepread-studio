"""Headless Playwright verification for tools/lab-scenes.js + tools/lab-scenes.css.

Loads the actual generated chapter documents,
blocks all third-party & analytics requests, and verifies all 12 Book 1 labs
across desktop, mobile, 4 themes, and prefers-reduced-motion.
"""
from __future__ import annotations

import os
import re
from pathlib import Path
from urllib.parse import unquote, urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
TOOLS = ROOT / "tools"
BASE = "https://study.test/"

LAB_EPS = [
    "ep01", "ep02", "ep05", "ep06", "ep07", "ep08",
    "ep12", "ep14", "ep16", "ep18", "ep20", "ep24",
]


def make_router(blocked_urls: list[str], missing_urls: list[str]):
    def serve(route):
        url = urlsplit(route.request.url)
        # Strictly block all external / third-party / analytics requests
        if url.netloc != "study.test":
            blocked_urls.append(route.request.url)
            return route.abort()

        rel = unquote(url.path).lstrip("/")
        path = DOCS / rel
        if path.is_file() and path.resolve().is_relative_to(DOCS):
            return route.fulfill(path=path)

        missing_urls.append(url.path)
        return route.fulfill(status=404, body="")

    return serve


def canvas_hash(page, ep: str) -> str:
    return page.evaluate(
        """ep => {
          const c = document.querySelector(`[data-lab-scene="${ep}"] canvas`);
          if (!c || !c.width || !c.height) return '';
          const ctx = c.getContext('2d');
          const d = ctx.getImageData(0, 0, c.width, c.height).data;
          let nonZero = 0, h = 2166136261;
          for (let i = 0; i < d.length; i += 16) {
            const a = d[i + 3];
            if (a > 0) nonZero++;
            h ^= d[i] ^ (d[i + 1] << 8) ^ (d[i + 2] << 16) ^ (a << 24);
            h = Math.imul(h, 16777619) >>> 0;
          }
          return nonZero + ':' + h.toString(16);
        }""",
        ep,
    )


def wait_settled(page):
    page.wait_for_function("window.DeepReadLabScenes && window.DeepReadLabScenes.activeAnimations() === 0")


def open_ep(browser, ep: str, blocked: list[str], missing: list[str], errors: list[str], **opts):
    page = browser.new_page(**opts)
    page.set_default_timeout(6000)
    page.route("**/*", make_router(blocked, missing))
    page.on("pageerror", lambda err: errors.append(f"{ep}:pageerror:{err}"))
    page.on(
        "console",
        lambda msg: errors.append(f"{ep}:console:{msg.text}")
        if msg.type == "error" and "ERR_FAILED" not in msg.text
        else None,
    )
    # Strip any data-stats-api attribute before scripts boot just in case
    page.add_init_script(
        """document.addEventListener('DOMContentLoaded', () => {
          if (document.body) document.body.removeAttribute('data-stats-api');
        }, true);"""
    )
    page.goto(BASE + f"{ep}.html", wait_until="domcontentloaded")
    if ep in LAB_EPS:
        page.wait_for_function("Boolean(window.DeepReadLabScenes)")
    return page


def verify_interaction(page, ep: str):
    """Exercise each lab's real controls and verify formula + visual synchronization."""
    stage = page.locator(f'.ls-stage[data-lab-scene="{ep}"]')
    stage.scroll_into_view_if_needed()
    wait_settled(page)

    before_hash = canvas_hash(page, ep)
    non_zero = int(before_hash.split(":")[0])
    assert non_zero > 50, f"{ep}: blank canvas before interaction ({before_hash})"

    if ep == "ep01":
        page.locator('#sandbox-ep01 [data-p="20,85"]').click()
        wait_settled(page)
        assert "3 亿日元" in page.inner_text("#ep01Now")
        st = page.evaluate("DeepReadLabScenes.inspect('ep01').state")
        assert abs(st["remain"] - 3.0) < 0.01 and abs(st["lost"] - 17.0) < 0.01, st
    elif ep == "ep02":
        page.locator('#sandbox-ep02 [data-run="100"]').click()
        wait_settled(page)
        assert "100 把" in page.inner_text("#ep02Hands")
        st = page.evaluate("DeepReadLabScenes.inspect('ep02').state")
        assert st["hands"] == 100 and abs(st["expLossOku"] - 0.106) < 0.002, st
    elif ep == "ep05":
        page.locator('#sandbox-ep05 [data-q="0"][data-o="0"]').click()
        page.locator('#sandbox-ep05 [data-q="1"][data-o="2"]').click()
        page.locator('#sandbox-ep05 [data-q="2"][data-o="0"]').click()
        wait_settled(page)
        assert "4/6 分" in page.inner_text("#sandbox-ep05")
        info = page.evaluate("DeepReadLabScenes.inspect('ep05')")
        st, rd = info["state"], info["rendered"]
        assert st["answered"] == 3 and st["total"] == 4, info
        assert abs(rd["answered"] - 3) < 0.01 and abs(rd["total"] - 4) < 0.01, info
    elif ep == "ep06":
        page.eval_on_selector(
            "#ep06Streak",
            "el => { el.value = '20'; el.dispatchEvent(new Event('input', {bubbles:true})); }",
        )
        wait_settled(page)
        st = page.evaluate("DeepReadLabScenes.inspect('ep06').state")
        assert st["st"] == 20 and st["gap"] > 20, st
    elif ep == "ep07":
        page.locator('#ep07Filters [data-f="s4"]').click()
        wait_settled(page)
        st = page.evaluate("DeepReadLabScenes.inspect('ep07').state")
        assert st["selIdx"] == 3 and abs(st["sum"] - 106.8) < 0.05, st
        page.eval_on_selector(
            "#ep07Time",
            "el => { el.value = '6'; el.dispatchEvent(new Event('input', {bubbles:true})); }",
        )
        wait_settled(page)
        st2 = page.evaluate("DeepReadLabScenes.inspect('ep07').state")
        assert st2["mIdx"] == 6 and st2["sum"] == 20 and st2["a3"] == 0, st2
    elif ep == "ep08":
        page.locator('#sandbox-ep08 [data-preset="5"]').click()
        wait_settled(page)
        assert "0.5 个月" in page.inner_text("#ep08Months")
        st = page.evaluate("DeepReadLabScenes.inspect('ep08').state")
        assert st["count"] == 5 and abs(st["hideMonths"] - 0.5) < 0.01, st
    elif ep == "ep12":
        page.eval_on_selector(
            "#ep12Rnd",
            "el => { el.value = '40'; el.dispatchEvent(new Event('input', {bubbles:true})); }",
        )
        wait_settled(page)
        st = page.evaluate("DeepReadLabScenes.inspect('ep12').state")
        assert st["rounds"] == 40, st
    elif ep == "ep14":
        page.locator('#sandbox-ep14 [data-day="4"]').click()
        wait_settled(page)
        assert "9 亿日元" in page.inner_text("#ep14DayLbl")
        st = page.evaluate("DeepReadLabScenes.inspect('ep14').state")
        assert st["day"] == 4 and abs(st["bal"] - 9.0) < 0.01, st
    elif ep == "ep16":
        page.locator('#sandbox-ep16 [data-cb="300,1443,0"]').click()
        wait_settled(page)
        assert "21.2%" in page.inner_text("#ep16Stake") or "21.20%" in page.inner_text("#ep16Stake")
        st = page.evaluate("DeepReadLabScenes.inspect('ep16').state")
        assert st["convPct"] == 0 and st["afterPct"] > 20.0, st
    elif ep == "ep18":
        page.eval_on_selector(
            "#ep18Hr",
            "el => { el.value = '44'; el.dispatchEvent(new Event('input', {bubbles:true})); }",
        )
        wait_settled(page)
        st = page.evaluate("DeepReadLabScenes.inspect('ep18').state")
        assert st["hr"] == 44 and st["brake"] < 30 and st["gas"] > 60, st
    elif ep == "ep20":
        page.locator('#sandbox-ep20 [data-case="hwang"]').click()
        wait_settled(page)
        st = page.evaluate("DeepReadLabScenes.inspect('ep20').state")
        assert st["activeIdx"] == 3 and st["matrix"] == 0, st
        page.locator("#ep20MatrixBtn").click()
        wait_settled(page)
        st2 = page.evaluate("DeepReadLabScenes.inspect('ep20').state")
        assert st2["matrix"] == 1, st2
    elif ep == "ep24":
        page.locator("#ep24All").click()
        wait_settled(page)
        assert "100 / 100 分" in page.inner_text("#ep24Score")
        st = page.evaluate("DeepReadLabScenes.inspect('ep24').state")
        assert st["done"] == 6 and st["score"] == 100, st

    after_hash = canvas_hash(page, ep)
    assert after_hash != before_hash, f"{ep}: canvas did not update after interaction"
    # Verify zero idle rAF remains running after settling
    page.wait_for_timeout(120)
    assert page.evaluate("DeepReadLabScenes.activeAnimations()") == 0, f"{ep}: idle rAF still active"


def verify_canvas_clicks(browser, blocked, missing, errors):
    """Verify clicking interactive canvas elements drives the real underlying controls."""
    # ep08: click gate 1 on canvas toggles checkbox d1
    p = open_ep(browser, "ep08", blocked, missing, errors, viewport={"width": 1280, "height": 860})
    stage = p.locator('.ls-stage[data-lab-scene="ep08"]')
    stage.scroll_into_view_if_needed()
    wait_settled(p)
    box = stage.bounding_box()
    # Gate 0 is around x = pad + (0.85/5.7)*(w - 2*pad)
    gx = box["x"] + 20 + (0.85 / 5.7) * (box["width"] - 40)
    gy = box["y"] + box["height"] * 0.45
    p.mouse.click(gx, gy)
    wait_settled(p)
    assert p.locator('#sandbox-ep08 input[type="checkbox"]').nth(0).is_checked(), "ep08 canvas gate click failed"
    assert p.evaluate("""() => Object.keys(JSON.parse(localStorage.getItem("mag-diary-v1")).labs)""") == ["sandbox-ep08"]
    p.close()

    # A hit on the calendar changes a slider with a synthetic input event.
    # Only the actual hit, not the non-interactive drawing, belongs in the diary.
    p = open_ep(browser, "ep14", blocked, missing, errors, viewport={"width": 1280, "height": 860})
    stage = p.locator('.ls-stage[data-lab-scene="ep14"] canvas')
    stage.scroll_into_view_if_needed()
    wait_settled(p)
    box = stage.bounding_box()
    logs = """() => Object.keys(JSON.parse(localStorage.getItem("mag-diary-v1")).labs)"""
    p.mouse.click(box["x"] + 4, box["y"] + 4)
    assert p.evaluate(logs) == []
    day = p.locator("#ep14Day").input_value()
    p.mouse.click(box["x"] + box["width"] * 0.55, box["y"] + box["height"] - 16)
    assert p.locator("#ep14Day").input_value() != day
    assert p.evaluate(logs) == ["sandbox-ep14"]
    p.close()

    # ep24: click top bolt (index 0, at 12 o'clock: cx, cy - (outerR + 22))
    p = open_ep(browser, "ep24", blocked, missing, errors, viewport={"width": 1280, "height": 860})
    stage = p.locator('.ls-stage[data-lab-scene="ep24"]')
    stage.scroll_into_view_if_needed()
    wait_settled(p)
    box = stage.bounding_box()
    outer_r = min(max(min(box["width"] * 0.34, box["height"] * 0.38), 54), 78)
    bx = box["x"] + box["width"] * 0.5
    by = box["y"] + box["height"] * 0.51 - (outer_r + 22)
    p.mouse.click(bx, by)
    wait_settled(p)
    assert p.locator('#sandbox-ep24 input[type="checkbox"]').nth(0).is_checked(), "ep24 canvas bolt click failed"
    assert p.evaluate("""() => Object.keys(JSON.parse(localStorage.getItem("mag-diary-v1")).labs)""") == ["sandbox-ep24"]
    p.close()


def verify_themes_and_reduced_motion(browser, blocked, missing, errors):
    # 1. Verify all 4 themes redraw cleanly on ep01 & ep07
    for ep in ("ep01", "ep07"):
        p = open_ep(browser, ep, blocked, missing, errors, viewport={"width": 1280, "height": 860})
        stage = p.locator(f'.ls-stage[data-lab-scene="{ep}"]')
        stage.scroll_into_view_if_needed()
        wait_settled(p)
        hashes = {}
        for theme in ("dark", "oled", "sepia", "light"):
            p.evaluate(
                """t => {
                  document.documentElement.setAttribute('data-theme', t);
                  window.dispatchEvent(new CustomEvent('mag-theme-change', { detail: { theme: t } }));
                }""",
                theme,
            )
            p.wait_for_timeout(80)
            hashes[theme] = canvas_hash(p, ep)
        assert hashes["dark"] != hashes["light"], (ep, hashes)
        assert hashes["sepia"] != hashes["oled"], (ep, hashes)
        p.close()

    # 2. Verify prefers-reduced-motion snaps in 1 draw with 0 running animations
    p = open_ep(browser, "ep01", blocked, missing, errors, viewport={"width": 1280, "height": 860})
    p.emulate_media(reduced_motion="reduce")
    stage = p.locator('.ls-stage[data-lab-scene="ep01"]')
    stage.scroll_into_view_if_needed()
    before = p.evaluate("DeepReadLabScenes.inspect('ep01').drawCount")
    p.locator('#sandbox-ep01 [data-p="20,40"]').click()
    p.wait_for_timeout(60)
    info = p.evaluate("DeepReadLabScenes.inspect('ep01')")
    assert info["animating"] is False, info
    assert abs(info["rendered"]["remain"] - 12.0) < 0.01, info
    assert info["drawCount"] - before <= 2, (before, info)
    p.close()

    # 3. Verify chapter without sandbox (ep03) mounts 0 scenes and emits 0 errors
    p = open_ep(browser, "ep03", blocked, missing, errors, viewport={"width": 1280, "height": 860})
    assert p.locator(".ls-stage").count() == 0
    assert p.evaluate("!window.DeepReadLabScenes && !document.querySelector('script[src*=lab-scenes]')")
    p.close()


def main():
    blocked: list[str] = []
    missing: list[str] = []
    errors: list[str] = []
    shot_dir = os.environ.get("LAB_SCENES_SHOT_DIR", "").strip()
    shot_path = Path(shot_dir) if shot_dir else None
    if shot_path:
        shot_path.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        try:
            # Desktop verification across all 12 labs
            for ep in LAB_EPS:
                p = open_ep(
                    browser, ep, blocked, missing, errors,
                    viewport={"width": 1280, "height": 860},
                    device_scale_factor=2,
                )
                assert p.locator(f'.ls-stage[data-lab-scene="{ep}"]').count() == 1, f"{ep}: scene missing"
                overflow = p.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
                assert not overflow, f"{ep}: desktop horizontal overflow"
                verify_interaction(p, ep)
                if shot_path:
                    p.locator(f'.sandbox-card[data-sandbox="{ep}"]').screenshot(
                        path=str(shot_path / f"{ep}_desktop_dark.png")
                    )
                p.close()
            print(f"PASS desktop x{len(LAB_EPS)} labs (mount, formulas, sync, pixel diff, zero idle rAF)")

            # Mobile verification across all 12 labs
            for ep in LAB_EPS:
                p = open_ep(
                    browser, ep, blocked, missing, errors,
                    viewport={"width": 390, "height": 844},
                    device_scale_factor=2,
                    is_mobile=True,
                    has_touch=True,
                )
                stage = p.locator(f'.ls-stage[data-lab-scene="{ep}"]')
                assert stage.count() == 1, f"{ep}: mobile scene missing"
                stage.scroll_into_view_if_needed()
                wait_settled(p)
                overflow = p.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
                assert not overflow, f"{ep}: mobile horizontal overflow"
                box = stage.bounding_box()
                assert box and box["width"] >= 280 and box["height"] >= 180, (ep, box)
                hsh = canvas_hash(p, ep)
                assert int(hsh.split(":")[0]) > 50, f"{ep}: blank mobile canvas"
                if shot_path and ep in ("ep01", "ep07", "ep16", "ep20"):
                    p.locator(f'.sandbox-card[data-sandbox="{ep}"]').screenshot(
                        path=str(shot_path / f"{ep}_mobile_dark.png")
                    )
                p.close()
            print(f"PASS mobile (390x844 @2x) x{len(LAB_EPS)} labs (no overflow, rendered)")

            verify_canvas_clicks(browser, blocked, missing, errors)
            print("PASS direct canvas and diary interactions (ep08, ep14, ep24)")

            verify_themes_and_reduced_motion(browser, blocked, missing, errors)
            print("PASS 4 themes (dark/oled/sepia/light), prefers-reduced-motion, non-sandbox ep03")

            if shot_path:
                # Also capture a light-theme sample for visual QA
                p = open_ep(browser, "ep01", blocked, missing, errors, viewport={"width": 1280, "height": 860}, device_scale_factor=2)
                p.evaluate("document.documentElement.setAttribute('data-theme', 'light')")
                p.locator('#sandbox-ep01 [data-p="20,40"]').click()
                wait_settled(p)
                p.locator('.sandbox-card[data-sandbox="ep01"]').screenshot(path=str(shot_path / "ep01_desktop_light.png"))
                p.close()
        finally:
            browser.close()

    assert not missing, f"Missing local assets: {missing}"
    assert not errors, f"Runtime errors: {errors}"
    print(f"PASS blocked {len(blocked)} external/analytics requests, 0 errors, 0 missing assets")


if __name__ == "__main__":
    main()
