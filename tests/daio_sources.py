"""Audit the public filing drawers and the two finance labs against their source tables."""
import json
import os
from pathlib import Path
from urllib.parse import urlsplit, unquote
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "docs"
BASE = "https://books.invalid/"
PACK = {row[0] for row in json.loads((SITE / "offline-pack.json").read_text("utf8"))["files"]}
DATA = json.loads((ROOT / "tools/daio-ledger.json").read_text("utf8"))
assert len(DATA) == 35 and len([r for r in DATA if r[2] > 0]) == 26
assert sum(r[2] for r in DATA if r[2] > 0) == 10680 and sum(r[2] for r in DATA) == 5930
assert sum(r[4] for r in DATA) == 3
assert [sum(r[2] for r in DATA if r[3] == k) for k in ("cash", "stock", "via", "lvs")] == [-1807, -2943, 2250, 850]
assert [sum(r[2] for r in DATA if r[1] == k and r[2] > 0) for k in range(1,8)] == [2750,2450,2280,2250,550,300,100]
assert sum(1 for p in PACK if p.startswith("assets/daio/")) == 7


def serve(route):
    url = urlsplit(route.request.url)
    if url.hostname != 'books.invalid':
        return route.abort()
    name = unquote(url.path).lstrip('/') or "index.html"
    target = SITE / name
    if not target.is_file():
        return route.fulfill(status=404,body="")
    route.fulfill(path=target)


def test(engine, width, shots):
    browser = engine.launch(headless=True)
    page = browser.new_page(viewport={"width":width, "height":820},has_touch=width < 600)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/*", serve)
    page.set_default_timeout(6000)
    for slug, key in (("07","loans"), ("08","approval"), ("16","bond")):
        page.goto(BASE + "ep" + slug + ".html#daio-" + key)
        page.wait_for_selector(".daio-file[open]")
        page.wait_for_function("""() => {
          const y = document.querySelector(".daio-file").getBoundingClientRect().top;
          return y >= 0 && y < 200;
        }""")
        assert page.locator(".daio-sheet").count() == (2 if slug=="08" else 3)
        for i, sheet in enumerate(page.locator(".daio-sheet").all()):
            if i:
                sheet.locator("summary").click()
            image = sheet.locator("img")
            image.scroll_into_view_if_needed()
            image.evaluate("img=>img.decode()")
            assert image.get_attribute("src") in PACK
            assert image.evaluate("img=>img.naturalWidth===Number(img.getAttribute('width')) && img.width<=innerWidth")
            assert sheet.locator("a").get_attribute("href").startswith("https://www.daio-paper.co.jp/wp-content/uploads/")
            if shots and i==0:
                page.locator(".daio-file").evaluate('e=>e.scrollIntoView({block:"start",behavior:"instant"})')
                page.wait_for_timeout(120)
                page.screenshot(path=shots / f"sheet-{slug}-{width}.png")
            zoom = sheet.locator(".daio-scale")
            zoom.click()
            assert zoom.get_attribute("aria-pressed") == "true"
            assert sheet.locator(".daio-scroll").evaluate("e=>e.scrollWidth>e.clientWidth && (e.scrollLeft=e.scrollWidth)>0 && e.scrollLeft>0")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
            zoom.press("Enter")
            assert zoom.get_attribute("aria-pressed") == "false"
        if slug=="07":
            page.wait_for_selector("#ep07Time", state="attached")
            readings=page.evaluate("""() => Array.from({length:17},(_,i)=>{
              const slider=document.getElementById("ep07Time");
              slider.value=i;slider.dispatchEvent(new Event('input',{bubbles:true}));
              return [...document.querySelectorAll('#ep07List [data-sub]')].map(el=>[+el.dataset.amount,+el.dataset.via]);
            })""")
            assert [sum(r[0] for r in months) for months in readings] == [550,1500,1500,2000,2000,2000,2000,2000,3100,4100,4600,5250,5250,6280,8530,9630,10680]
            assert [r[1] for r in readings[-1]] == [400,1250,600,0,0,0,0]
            assert page.locator("#ep07Events .loan-entry").count()==35
            page.locator("#ep07Filters [data-f=s4]").click()
            assert page.locator("#ep07Events .loan-entry").count()==3
            assert "LVS" in page.locator("#ep07Events").text_content()
            assert "22.5" in page.locator("#ep07LedgerVal").text_content()
            page.locator("#ep07Filters [data-f=all]").click()
            if shots:
                page.locator("#sandbox-ep07").evaluate('e=>e.scrollIntoView({block:"start",behavior:"instant"})')
                page.wait_for_timeout(450)
                page.screenshot(path=shots / f"ledger-{width}.png")
        if slug=="16":
            assert page.locator("#ep16Price").input_value()=="1443"
            assert "18.56%" in page.inner_text("#ep16Stake")
            assert "14.2" in page.inner_text("#ep16Note")
            page.locator("[data-cb='300,1443,0']").click()
            assert "21.2" in page.inner_text("#ep16Stake")
    assert not errors,errors
    print(engine.name,width,"originals, zoom, 17 monthly totals and bond terms OK",flush=True)
    browser.close()


if __name__=="__main__":
    shots = Path(os.environ["DAIO_SHOTS"]) if os.environ.get("DAIO_SHOTS") else None
    with sync_playwright() as playwright:
        for width in (360,1366):
            test(playwright.chromium, width, shots)
        test(playwright.webkit, 390, None)
