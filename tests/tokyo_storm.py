"""Headless Tokyo storm regression. Render in memory and block off-site requests."""
from pathlib import Path
import sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from bookshelf_template import render_sanctuary_bookshelf_html


def test_storm():
    html = render_sanctuary_bookshelf_html(series_title="test", author_name="test",
        author_x_handle="", author_x_url="", stats_api_url="", episode_count=1,
        total_chars=1, sandbox_count=0)

    def serve(route):
        url = urlsplit(route.request.url)
        if url.netloc != "study.test":
            return route.abort()
        if url.path == "/":
            return route.fulfill(content_type="text/html; charset=utf-8", body=html)
        base = ROOT / ("tools" if url.path in ("/rain-glass.js", "/study-sound.js") else "docs")
        path = (base / url.path.lstrip("/")).resolve()
        if path.is_relative_to(base) and path.is_file():
            return route.fulfill(path=path)
        route.abort()

    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, args=["--enable-unsafe-swiftshader"])
        page = browser.new_page(reduced_motion="no-preference")
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("**/*", serve)
        page.add_init_script("""
          const later = window.setTimeout;
          const cancel = window.clearTimeout;
          window.clearTimeout = id => {
            if (id === window.pendingBoom) window.pendingBoom = null;
            cancel(id);
          };
          window.setTimeout = (fn, ms, ...args) => {
            if (fn.name === "strike") {
              window.strike = fn;
              window.intervalMs = ms;
              return later(fn, 120000);
            }
            const id = later(fn, ms, ...args);
            if (ms >= 1200 && ms <= 3000 && String(fn).includes("createBuffer("))
              window.pendingBoom = id;
            return id;
          };
          window.booms = [];
          const start = AudioBufferSourceNode.prototype.start;
          AudioBufferSourceNode.prototype.start = function(...args) {
            if (this.buffer?.sampleRate === 16000 && this.buffer.duration === 5) {
              booms.push(performance.now() - flashTime);
              this.addEventListener("ended", () => window.ended = true);
            }
            return start.apply(this,args);
          };
          window.flash = () => { window.flashTime = performance.now(); strike(); };
        """)
        page.goto("https://study.test/")
        page.wait_for_function("!rainGlCanvas.hidden && stormFlash.style.clipPath")
        assert page.evaluate("16000 <= intervalMs && intervalMs <= 30000")
        assert page.evaluate("stormFlash.style.clipPath === rainGlCanvas.firstChild.style.clipPath")
        page.evaluate("flash()")
        assert page.evaluate("stormFlash.getAnimations().length === 1 && intervalMs >= 34000")
        page.evaluate("audioToggle.click()")
        page.wait_for_function("audioToggle.getAttribute('aria-busy')==='false'")
        assert page.evaluate("audioToggle.getAttribute('aria-pressed')==='true'")
        page.evaluate("flash()")
        assert page.evaluate("!!window.pendingBoom")
        page.evaluate("audioToggle.click()")
        assert page.evaluate("!window.pendingBoom")
        page.evaluate("""audioToggle.click();
            flash(); document.querySelector('[data-set-scene=ginza]').click();
            document.querySelector('[data-set-scene=tokyo]').click()""")
        page.wait_for_function("!rainGlCanvas.hidden")
        assert page.evaluate("!window.pendingBoom")
        page.evaluate("flash()")
        page.emulate_media(reduced_motion="reduce")
        page.wait_for_function("rainGlCanvas.hidden && !stormFlash.getAnimations().length")
        assert page.evaluate("!window.pendingBoom")
        page.emulate_media(reduced_motion="no-preference")
        page.wait_for_function("!rainGlCanvas.hidden")
        page.evaluate("""flash();
          Object.defineProperty(navigator.connection,'saveData',{value:true,configurable:true});
          navigator.connection.dispatchEvent(new Event('change'));
          if (window.pendingBoom) throw Error("data saver left thunder pending");
          delete navigator.connection.saveData;
          navigator.connection.dispatchEvent(new Event('change'));
          flash();
          Object.defineProperty(document,'hidden',{value:true,configurable:true});
          document.dispatchEvent(new Event('visibilitychange'));
          delete document.hidden;
          document.dispatchEvent(new Event('visibilitychange'));""")
        page.wait_for_timeout(3200)
        assert page.evaluate("booms.length === 0")
        page.evaluate("flash()")
        page.wait_for_function("booms.length === 1", timeout=4500)
        delay = page.evaluate("booms[0]")
        assert 1190 <= delay < 3500, delay
        page.evaluate("document.querySelector('[data-set-scene=ginza]').click()")
        page.wait_for_function("window.ended", timeout=1000)
        assert not errors, errors
        print("Storm OK, thunder delay %.0f ms" % delay)
        browser.close()


if __name__ == "__main__":
    test_storm()
