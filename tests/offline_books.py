"""Cold offline launches with a GitHub Pages subpath, no external calls."""
from contextlib import contextmanager
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import json
import os
from pathlib import Path
import tempfile
from threading import Thread, Event
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

DOCS = Path(os.environ.get("DEEPREAD_DOCS", Path(__file__).resolve().parents[1] / "docs")).resolve()
PREFIX = "/deepread-studio/"


class BookServer(ThreadingHTTPServer):
    # Python 3.12 queues five connections by default. An HTTP/1.1 browser
    # can open six at once, dropping a reader script on a busy Windows host.
    request_queue_size = 64


class Handler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        path = urlsplit(path).path
        if not path.startswith(PREFIX):
            return str(DOCS / ".missing")
        return super().translate_path("/" + path[len(PREFIX):])

    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.server.bad=="partial" and self.path.endswith("/offline-pack.json"):
            manifest=json.loads((DOCS/"offline-pack.json").read_text("utf-8"))
            manifest["files"]=[row for row in manifest["files"] if row[0]!="ep24.html"]
            manifest["bytes"]=sum(row[1] for row in manifest["files"])
            self.send_response(200)
            self.end_headers()
            self.wfile.write(json.dumps(manifest).encode())
            return
        if self.server.bad=="slow" and self.path.endswith("ep01.html?stalled"):
            self.send_response(200)
            self.send_header("Content-type","text/html")
            self.end_headers()
            self.wfile.write(b"<html><head>")
            self.wfile.flush()
            Event().wait(4)
            return
        if self.server.bad and self.path.endswith(self.server.bad):
            return self.send_error(503)
        super().do_GET()


@contextmanager
def site():
    web = BookServer(("127.0.0.1", 0), partial(Handler, directory=str(DOCS)))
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
        server.bad="partial"
        page.locator("#save").click()
        ready(page, "下载未完成")
        assert not page.locator("#check").is_visible()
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
        server.bad="slow"
        result=page.evaluate("""async ()=>{const start=performance.now();
          const page=await (await fetch("ep01.html?stalled")).text();
          return [page.includes('articleBody'),performance.now()-start];}""")
        assert result[0] and result[1]<3900, result
        server.bad=""
        page.evaluate("""async () => {
          const c=await caches.open((await caches.keys()).find(x=>x.includes('-v-')));
          await c.put(new URL('ep15.html',location.href),new Response('corrupt'));}""")
        page.reload()
        ready(page, "不完整")
        page.locator("#save").click()
        ready(page, "均可离线")
        page.evaluate("""async () => {
          const c=await caches.open((await caches.keys()).find(x=>x.includes('-v-')));
          await c.put(new URL('ep24.html',location.href),new Response('corrupt'));}""")
        page.locator("#check").click()
        ready(page, "未通过校验")
        page.reload()
        ready(page, "不完整")
        page.locator("#save").click()
        ready(page,"均可离线")
        print(browser,"reject missing chapter, corrupt bytes, interrupted response and repair OK")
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
        # Cabin Wi-Fi can look online even though no site is reachable. The browser
        # may check sw.js for updates, but no book resource should need the network.
        if browser in ("chromium", "webkit"):
            cabin = fixture(engine.launch_persistent_context(folder, **cfg))
            trial = cabin.pages[0] if cabin.pages else cabin.new_page()
            trial.on("pageerror", lambda e: errors.append(str(e)))
            trial.on("requestfailed", lambda r: errors.append((r.url,r.failure))
                     if r.url.startswith(root) and r.url != root+"sw.js" and
                     str(r.failure) not in ("NS_BINDING_ABORTED","net::ERR_ABORTED") else None)
            trial.goto(root+"offline.html")
            ready(trial,"均可离线")
            assert trial.evaluate("navigator.onLine") and trial.locator("#prefer").is_checked()
            for path in ("ep14.html","mizuhara/ep03.html"):
                assert trial.goto(root+path).ok
                trial.wait_for_selector("#articleBody")
                trial.locator(".article-header [data-diary]").click()
                trial.wait_for_selector("#readerDiary")
            cabin.close()
            assert not errors,errors
            print(browser,"unreachable origin with Wi-Fi on, offline priority, both volumes OK")

        flight_mode = browser in ("chromium", "webkit")
        ctx = fixture(engine.launch_persistent_context(folder, offline=flight_mode, **cfg))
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
        if flight_mode:
            assert not page.evaluate("navigator.onLine")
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
                if path=="":
                    page.click("#enterNassau")
                    page.wait_for_selector("#nassau[data-ready]")
                    page.wait_for_function("naPhoto.complete && naPhoto.naturalWidth>0")
                    page.click("#naFlaps")
                    page.wait_for_function("naFlaps.dataset.version==='1'")
                    page.click("#naBack")
                    page.wait_for_selector("#nassau",state="detached")
                    page.click("#inspectCover")
                    page.wait_for_function("document.querySelector('.bp-ink img')?.naturalWidth===1200")
                    page.click(".bp-close")
                    page.wait_for_selector("#bookplate",state="detached")
                    print(browser, "cold offline Nassau, split flaps and original cover verified")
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
        # Offline only, jump into an unopened note and back, then find text via the cached index.
        page.goto(root+"mizuhara/ep01.html")
        text=page.locator("#articleBody > p[id]").first.inner_text()[:18]
        page.evaluate("""q=>localStorage.setItem("b2-mag-bookmarks-v1", JSON.stringify([{
             id:"test",epUrl:"ep01.html",epLabel:"EP 01",quote:q,note:"local only"
        }]))""",text)
        page.goto(root+"mizuhara/ep03.html")
        page.locator(".article-header [data-diary]").click()
        page.locator(".diary-notes summary").click()
        page.locator(".diary-notes button").click()
        page.wait_for_selector("mark[data-reader-anchor-hl]")
        assert "ep01" in page.url
        page.locator(".reader-return button:first-of-type").click()
        page.wait_for_url("**/ep03.html*")
        page.keyboard.press("Control+k")
        page.fill("#searchInput","Jay Min")
        page.wait_for_selector('.search-item[href^="ep04"]')
        page.locator('.search-item[href^="ep04"]').first.click()
        page.wait_for_selector("mark[data-reader-anchor-hl]")
        page.locator(".reader-return button:last-of-type").click()
        page.locator(".article-header [data-atlas]").click()
        assert page.locator("#readerAtlas").is_visible()
        page.keyboard.press("Escape")
        page.wait_for_function("""() => Object.values(JSON.parse(localStorage.getItem('b2-mag-diary-v1')).days).some(ms=>ms>0)""")
        print(browser,"offline diary, old bookmark, search + chapter return, atlas verified")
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
