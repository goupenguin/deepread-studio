"""Offline page integration for both books and the study. Never posts to production."""
from pathlib import Path
from urllib.parse import urlsplit, unquote
from playwright.sync_api import sync_playwright
import re

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
BASE = "https://reader.test/deepread-studio/"
API = "https://statistics.test/api/stats"
LIVE_API = "https://deepread-stats.freshfeed.workers.dev/api/stats"


def check(browser, narrow=False):
    ctx = browser.new_context(viewport={"width": 375 if narrow else 1366, "height": 812})
    reports, errors = [], []

    def intercept(route):
        req = route.request
        if req.url == API:
            info = req.post_data_json
            reports.append(info)
            assert req.method == "POST"
            assert not req.headers.get("referer")
            assert set(info) == {"sid", "visit", "seq", "page", "seconds", "active", "hit", "finish"}
            return route.fulfill(json={"ok": True, "pageViews": 321, "siteViews": 456, "onlineNow": 7},
                                 headers={"Access-Control-Allow-Origin": "https://reader.test"})
        if req.url.startswith(BASE):
            path = DOCS / unquote(urlsplit(req.url).path).removeprefix("/deepread-studio/")
            if path.resolve().is_relative_to(DOCS) and path.is_file():
                # Unload keepalive requests can outlive a page route. Never give
                # Chromium a real endpoint, even in an intercepted document.
                if path.suffix == ".html":
                    source = path.read_text(encoding="utf-8").replace(LIVE_API, API)
                    assert API in source and LIVE_API not in source
                    return route.fulfill(body=source, content_type="text/html; charset=utf-8")
                return route.fulfill(path=path)
            errors.append("Missing file " + req.url)
        if "deepread-stats." in req.url:
            errors.append("Unexpected statistics request " + req.url)
        return route.abort()

    ctx.route("**/*", intercept)
    p = ctx.new_page()
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.set_default_timeout(6000)
    for url, key in [("index.html", "bookshelf"), ("bookshelf.html", "index"),
                     ("ep01.html", "ep01"), ("mizuhara/index.html", "b2_index"),
                     ("mizuhara/ep01.html", "b2_ep01")]:
        start = len(reports)
        p.goto(BASE + url + "?ref=private#unused", wait_until="domcontentloaded")
        p.wait_for_function("""() => (document.querySelector('#studyStatText, #pageStatBadge')?.textContent || '').includes('321')""")
        items = [x for x in reports[start:] if x["page"] == key and x["active"]]
        assert len(items) == 1 and items[0]['hit'] and items[0]['seq'] == 1, (key, items)
        assert items[0]['sid'] == reports[0]['sid']
        if key.endswith("ep01"):
            assert p.locator("#statOnlineNow").inner_text() == "7"
            p.evaluate("window.dispatchEvent(new CustomEvent('mag-ep-finished'))")
            p.wait_for_function("key => sessionStorage.getItem('mag-stat-fin-'+key)==='1'", arg=key)
            assert [x for x in reports if x["finish"] and x["page"] == key]
        assert not errors, errors
    assert len({x["visit"] for x in reports}) == 5
    p.reload(wait_until='domcontentloaded')
    p.wait_for_function("document.querySelector('#statPageViews')?.textContent === '321'")
    assert not reports[-1]['hit']
    assert not errors, errors
    ctx.close()
    print("OK: 5 page types, shared daily ID, page-specific hit and finish, no duplicate reload", "mobile" if narrow else "desktop")


if __name__ == "__main__":
    keys = set()
    files = [DOCS/"bookshelf.html", DOCS/"mizuhara/index.html", *DOCS.glob("ep*.html"), *DOCS.glob("mizuhara/ep*.html")]
    for file in files:
        page = file.read_text(encoding="utf-8")
        keys.add(re.search(r'data-stat-key="([^"]+)"', page).group(1))
        assert page.count("reading-clock.js") == 1 and page.count('id="pageStatBadge"') == 1
    assert len(keys) == len(files) == 34
    assert (DOCS / "reading-clock.js").read_bytes() == (ROOT / "tools/reading-clock.js").read_bytes()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, args=["--host-resolver-rules=MAP * ~NOTFOUND"])
        check(browser)
        check(browser, True)
        browser.close()
