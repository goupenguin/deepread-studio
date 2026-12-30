"""Cold offline launches with a GitHub Pages subpath, no external calls."""
from contextlib import contextmanager
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import json
import os
from pathlib import Path
import tempfile
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

DOCS = Path(os.environ.get("DEEPREAD_DOCS", Path(__file__).resolve().parents[1] / "docs")).resolve()
PREFIX = "/deepread-studio/"


class Handler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        path = urlsplit(path).path
        if not path.startswith(PREFIX):
            return str(DOCS / ".missing")
        return super().translate_path("/" + path[len(PREFIX):])

    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.server.bad and self.path.endswith(self.server.bad):
            return self.send_error(503)
        super().do_GET()


@contextmanager
def site():
    web = ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(DOCS)))
    web.bad = ""
    thread = Thread(target=web.serve_forever, daemon=True)
    thread.start()
    try:
        yield web, f"http://127.0.0.1:{web.server_port}" + PREFIX
    finally:
        web.shutdown()
        thread.join()
        web.server_close()


def fixture(ctx):
    ctx.route("https://**/*", lambda r: r.abort())
    ctx.set_default_timeout(12000)
    return ctx


def ready(page, text):
    page.wait_for_function("""msg => {
      const state=document.querySelector("#state").textContent;
      return state.includes(msg) || (msg !== "尚未下载" && /未完成|未通过|暂时无法/.test(state) && !document.querySelector("#save").disabled);
    }""", arg=text, timeout=45000)
    assert text in page.locator("#state").inner_text(),page.locator(".panel").inner_text()


def check(p, folder, browser="chromium"):
    engine = getattr(p, browser)
    cfg = dict(headless=True, viewport={"width":390,"height":844})
    errors = []
    with site() as (server, root):
        ctx = fixture(engine.launch_persistent_context(folder, **cfg))
        page = ctx.pages[0] if ctx.pages else ctx.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(root+"offline.html")
        ready(page, "尚未下载")
        page.evaluate("localStorage.setItem('private-test','keep')")
        server.bad="mizuhara/ep07.html"
        page.locator("#save").click()
        ready(page, "下载未完成")
        assert not page.locator("#check").is_visible()
        assert not page.evaluate("caches.keys().then(xs => xs.some(x => x.includes('-v-')))")
        server.bad=""
        page.locator("#save").click()
        ready(page, "均可离线")
        assert single_clean_pack(page)
        page.locator("#check").click()
        ready(page, "校验通过")
        print(browser,"download + failure recovery + integrity verified")
        server.bad="offline-pack.json"
        page.locator("#save").click()
        ready(page, "下载未完成")
        assert "原有离线包" in page.locator("#note").inner_text()
        server.bad=""
        page.locator("#prefer").check()
        ready(page, "均可离线")
        assert page.locator("#prefer").is_checked()
        assert page.goto(root+"ep02.html").from_service_worker
        assert not errors,errors
        ctx.close()
        # A fresh browser process on the same profile. No document or HTTP connection survives.
        # Firefox interception with Playwright offline=True can preempt the worker.
        # Shut down the origin itself to test a cold launch without an HTTP fallback.
        server.shutdown()
        server.server_close()
        ctx = fixture(engine.launch_persistent_context(folder, offline=(browser=="chromium"), **cfg))
        page = ctx.pages[0] if ctx.pages else ctx.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("requestfailed", lambda r: errors.append((r.url, r.failure)) if r.url.startswith(root)
                and str(r.failure) not in ("NS_BINDING_ABORTED", "net::ERR_ABORTED") else None)
        r = page.goto(root+"offline.html")
        assert r.from_service_worker or browser != "chromium"
        ready(page, "均可离线")
        page.locator("#check").click()
        ready(page,"校验通过")
        assert page.locator("#prefer").is_checked()
        if browser == "chromium":
            page.locator("#prefer").uncheck()
        ready(page, "均可离线")
        pages = ["","index.html","bookshelf.html","mizuhara/","mizuhara/index.html"]
        pages += [f"ep{i:02d}.html" for i in range(1,25)]
        pages += [f"mizuhara/ep{i:02d}.html" for i in range(1,9)]
        total = labs = 0
        for path in pages:
            result = page.goto(root+path+"?resume=1", wait_until="domcontentloaded")
            assert result.ok and (browser != "chromium" or result.from_service_worker), path
            if path in ("","index.html"):
                assert page.locator(".flight-link").count()
                page.wait_for_load_state("load")
                page.wait_for_timeout(350)
                assert page.evaluate("""async () => {
                    const images = [...document.images].filter(i => i.src && !i.src.startsWith("data:"));
                    images.forEach(i => i.loading="eager");
                    await Promise.allSettled(images.map(i => i.decode()));
                    return images.every(i => i.naturalWidth > 0);
                }""")
                continue
            page.wait_for_function("!!document.querySelector('.reader-pockets')")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), path
            if path in ("bookshelf.html","mizuhara/index.html"):
                page.keyboard.press("Control+k")
                page.fill("#searchInput", "5848" if path.startswith("mizuhara") else "井川")
                page.wait_for_selector(".search-item",state="attached")
                page.keyboard.press("Escape")
            if "ep" in path:
                assert page.locator("#articleBody").count(),path
            if page.locator("[data-brain-lab]").count():
                labs+=1
                page.wait_for_selector(".bp-nav-btn", state="attached")
                page.locator("[data-bp-next]").first.click()
                assert page.locator("[data-bp-prev]").first.is_enabled()
            images = page.evaluate("""async () => {
                const all = Array.from(document.images).filter(i=>i.getAttribute('src'));
                for (const i of all) i.loading='eager';
                await Promise.allSettled(all.map(i=>i.decode()));
                return [all.length,all.filter(i=>!i.naturalWidth).map(i=>i.src)];
            }""")
            assert not images[1], (path,images)
            total += images[0]
        assert labs == 6
        assert single_clean_pack(page)
        print(browser,"cold launch, directories, both indices, 32 chapters,",total,"images,",labs,"labs")
        page.goto(root+"offline.html")
        ready(page, "均可离线")
        page.evaluate("""async () => {const c=await caches.open((await caches.keys()).find(x=>x.includes('-v-')));
            await c.delete(new URL('ep23.html',location.href));}""")
        page.reload()
        ready(page,"不完整")
        page.on("dialog", lambda d:d.accept())
        page.locator("#remove").click()
        ready(page, "尚未下载")
        assert page.evaluate("localStorage.getItem('private-test')") == "keep"
        assert not errors,errors
        ctx.close()


def single_clean_pack(page):
    return page.evaluate("""async () => {
        const entries=(await caches.keys()).filter(x=>x.includes('-v-'));
        if(entries.length!==1)return false;
        const files=await (await caches.open(entries[0])).keys();
        return files.length>100 && files.every(r=>!r.url.includes('/memory/')&&!r.url.includes('stats')&&!r.url.includes('private')&&!r.url.includes('raw_books'));
    }""")


if __name__=="__main__":
    with tempfile.TemporaryDirectory(prefix="offline-reader-") as temp, sync_playwright() as p:
        check(p, temp, os.environ.get("READER_BROWSER","chromium"))
    print("PASS offline pack")
