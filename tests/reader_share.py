"""Offline Playwright tests for static reader share controls.

Run after build_site.py:
    python tests/reader_share.py

Serves local docs/ over a virtual host via page.route, aborts all external
requests, runs headless, and never triggers real external share navigations.
"""
from __future__ import annotations

from pathlib import Path
import re
from urllib.parse import parse_qs, unquote, urlsplit
from playwright.sync_api import sync_playwright

DOCS = (Path(__file__).resolve().parents[1] / "docs").resolve()
VIRTUAL_HOST = "study.test"
BASE = f"https://{VIRTUAL_HOST}/"
SITE_ORIGIN = "https://goupenguin.github.io/deepread-studio/"
EP01_URL = SITE_ORIGIN + "ep01.html"
EP02_URL = SITE_ORIGIN + "ep02.html"

# Pre-existing background requests emitted by episode pages on load; still
# aborted by serve(), but ignored when asserting share actions emit no new
# external requests.
IGNORED_BG_HOSTS = {
    "fonts.googleapis.com",
    "fonts.gstatic.com",
    "deepread-stats.freshfeed.workers.dev",
}

# Distinct single-text-node passages from docs/ep01.html (no inline tags,
# entities, or currency spans) so each share trigger can be checked for stale
# state leaks independently.
QUOTE_SEL = "那是十名日本普通工薪族辛辛苦苦干一辈子才能攒下的税前收入总和。"
QUOTE_LONG = (
    "换作常人，面前堆着两套市中心写字楼级别的筹码，手心早就渗汗，脑子里只剩一个念头："
    "立刻套现、买最早一班机票回家。井川意高没有。他已经整整两天两夜没合眼，滴酒未沾，"
    "甚至记不清上一口矿泉水是什么时候咽下去的。他感觉不到困，也感觉不到饿，"
    "日期和时间在脑海里彻底糊成一团。"
)
QUOTE_CARD = "他浑身所有的神经都拧成了一根细线，死死挂在发牌荷官推过来的那两张扑克牌上。"
QUOTE_BM = "翻开原书第一章的时间线，事实远比这个标签残酷得多。"
SECRET_NOTE = "PRIVATE_ANNOTATION_DO_NOT_LEAK_7391"

MOCK_EP01_QUERY = "?mock_param=leak_test&utm_source=fake#sec-2"
MOCK_EP02_QUERY = "?mock_param=ep2_leak&ref=test#sec-1"
MOCK_LEAK_TOKENS = (
    VIRTUAL_HOST,
    "mock_param",
    "leak_test",
    "ep2_leak",
    "utm_source",
    "#sec-1",
    "#sec-2",
    "%23sec-1",
    "%23sec-2",
)

URL_RE = re.compile(r"https?://[^\s\"'<>）)】》」』，。]+")

CLIPBOARD_SPY = """() => {
  window.__copied = [];
  const origExec = document.execCommand ? document.execCommand.bind(document) : null;
  if (origExec) {
    document.execCommand = function (cmd, ...rest) {
      if (String(cmd).toLowerCase() === 'copy') {
        const ae = document.activeElement;
        const val = ae && typeof ae.value === 'string'
          ? ae.value
          : String(window.getSelection ? window.getSelection() : '');
        if (val) window.__copied.push({ via: 'execCommand', text: val });
      }
      return origExec(cmd, ...rest);
    };
  }
  const writeText = function (text) {
    window.__copied.push({ via: 'clipboard', text: String(text) });
    return Promise.resolve();
  };
  try {
    if (navigator.clipboard) {
      Object.defineProperty(navigator.clipboard, 'writeText', {
        configurable: true,
        writable: true,
        value: writeText,
      });
    } else {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText },
      });
    }
  } catch (_) {
    try {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText },
      });
    } catch (__) {}
  }
}"""

IS_SHOWN_JS = """sel => {
  const el = document.querySelector(sel);
  if (!el) return false;
  if (el.hidden) return false;
  if (el.tagName === 'DIALOG' && !el.open) return false;
  if (el.getAttribute('aria-hidden') === 'true') return false;
  const st = getComputedStyle(el);
  if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) {
    return false;
  }
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}"""


class Harness:
    def __init__(self, browser, width: int, height: int):
        self.width = width
        self.height = height
        self.errors: list[str] = []
        self.missing_assets: list[str] = []
        self.blocked_external: list[str] = []
        self.unexpected_external: list[str] = []
        self.popups: list[str] = []

        self.context = browser.new_context(
            viewport={"width": width, "height": height},
            device_scale_factor=2 if width <= 430 else 1,
        )
        self.context.add_init_script("(" + CLIPBOARD_SPY + ")()")
        self.context.on("page", self._on_new_page)
        self.page = self.context.new_page()
        self.page.set_default_timeout(5500)
        self.page.on("pageerror", lambda err: self.errors.append(str(err)))
        self.page.on("popup", lambda pop: self.popups.append(pop.url))
        self.page.route("**/*", self._serve)

    def _on_new_page(self, new_page):
        if hasattr(self, "page") and new_page is not self.page:
            self.popups.append(new_page.url)

    def _serve(self, route):
        url = urlsplit(route.request.url)
        if url.netloc != VIRTUAL_HOST:
            self.blocked_external.append(route.request.url)
            if url.netloc.lower() not in IGNORED_BG_HOSTS:
                self.unexpected_external.append(route.request.url)
            return route.abort()
        rel = unquote(url.path).lstrip("/") or "index.html"
        path = (DOCS / rel).resolve()
        if path.is_file() and path.is_relative_to(DOCS):
            return route.fulfill(path=path)
        self.missing_assets.append(url.path)
        return route.fulfill(status=404, body="")

    def assert_clean(self, label: str) -> None:
        assert not self.errors, f"pageerror in {label}: {self.errors}"
        assert not self.missing_assets, f"missing local assets in {label}: {self.missing_assets}"
        assert not self.popups, f"unexpected popup/navigation in {label}: {self.popups}"
        assert not self.unexpected_external, (
            f"unexpected external request in {label}: {self.unexpected_external}"
        )

    def close(self) -> None:
        self.context.close()


def is_shown(page, selector: str) -> bool:
    return bool(page.evaluate(IS_SHOWN_JS, selector))


def wait_shown(page, selector: str, timeout: int = 4000) -> None:
    page.wait_for_function(IS_SHOWN_JS, arg=selector, timeout=timeout)


def wait_hidden(page, selector: str, timeout: int = 4000) -> None:
    page.wait_for_function(f"sel => !({IS_SHOWN_JS})(sel)", arg=selector, timeout=timeout)


def require_selector(page, selector: str, context: str) -> None:
    count = page.locator(selector).count()
    assert count >= 1, f"missing required selector {selector} ({context})"


def assert_no_overflow(page, label: str, extra_selectors: tuple[str, ...] = ()) -> None:
    metrics = page.evaluate(
        """sels => {
          const iw = window.innerWidth;
          const docSw = document.documentElement.scrollWidth;
          const bodySw = document.body.scrollWidth;
          const boxes = {};
          for (const sel of sels) {
            const el = document.querySelector(sel);
            if (!el) continue;
            const r = el.getBoundingClientRect();
            boxes[sel] = {
              left: Math.round(r.left * 10) / 10,
              right: Math.round(r.right * 10) / 10,
              width: Math.round(r.width * 10) / 10,
              height: Math.round(r.height * 10) / 10,
            };
          }
          return { iw, docSw, bodySw, boxes };
        }""",
        list(extra_selectors),
    )
    iw = metrics["iw"]
    assert metrics["docSw"] <= iw + 1 and metrics["bodySw"] <= iw + 1, (
        f"horizontal overflow at {label}: {metrics}"
    )
    for sel, box in metrics["boxes"].items():
        assert box["width"] > 0 and box["height"] > 0, (
            f"element {sel} has empty box at {label}: {box}"
        )
        assert box["left"] >= -1 and box["right"] <= iw + 1, (
            f"element {sel} overflows viewport ({iw}px) at {label}: {box}"
        )


def quote_matches(haystack: str, quote: str, min_prefix: int = 12) -> bool:
    q = " ".join(quote.split())
    h = " ".join(haystack.split())
    if q in h:
        return True
    prefix = q[: min(len(q), min_prefix)]
    return len(prefix) >= min_prefix and prefix in h


def assert_clean_site_urls(text: str, expected_url: str, label: str) -> None:
    for tok in MOCK_LEAK_TOKENS:
        assert tok not in text, f"mock/virtual token {tok!r} leaked in {label}: {text!r}"
    assert expected_url in text, f"expected URL {expected_url!r} missing in {label}: {text!r}"
    assert expected_url + "?" not in text and expected_url + "#" not in text, (
        f"query/hash appended to {expected_url!r} in {label}: {text!r}"
    )
    urls = [u.rstrip(".,;:!?)]}") for u in URL_RE.findall(text)]
    site_urls = [
        u for u in urls
        if "deepread-studio" in u or VIRTUAL_HOST in u or re.search(r"/ep\d+\.html", u)
    ]
    assert site_urls, f"no chapter URL extracted in {label}: {text!r}"
    for u in site_urls:
        assert u == expected_url, f"unexpected chapter URL {u!r} (want {expected_url!r}) in {label}"


def verify_share_link(
    page,
    selector: str,
    kind: str,
    expected_url: str,
    expected_quote: str | None = None,
    forbidden: tuple[str, ...] = (),
    label: str = "",
) -> dict:
    require_selector(page, f"#readerShare {selector}", f"{label} ({kind})")
    loc = page.locator(f"#readerShare {selector}").first
    assert loc.is_visible(), f"{selector} not visible in {label}"
    info = loc.evaluate(
        """el => ({
          tag: el.tagName,
          href: el.getAttribute('href') || '',
          target: el.getAttribute('target') || '',
        })"""
    )
    assert info["tag"] == "A", f"{selector} must be <a> in {label}, got {info}"
    assert info["target"] == "_blank", f"{selector} target must be _blank in {label}, got {info}"
    href = info["href"]
    assert href, f"{selector} missing href in {label}"

    parts = urlsplit(href)
    host = parts.netloc.lower()
    assert parts.scheme == "https", f"{selector} must be https in {label}: {href!r}"
    if kind == "weibo":
        assert "weibo.com" in host, f"weibo link has unexpected host {host!r} in {label}: {href!r}"
    elif kind == "x":
        assert host in {"x.com", "www.x.com", "twitter.com", "www.twitter.com"}, (
            f"x link has unexpected host {host!r} in {label}: {href!r}"
        )

    for tok in MOCK_LEAK_TOKENS:
        assert tok not in href, f"mock token {tok!r} leaked in raw {kind} href ({label}): {href!r}"

    params = parse_qs(parts.query, keep_blank_values=True)
    all_values = [v for vals in params.values() for v in vals]
    joined = "\n".join(all_values)

    if "url" in params:
        assert params["url"][0] == expected_url, (
            f"{kind} url param mismatch in {label}: got {params['url'][0]!r}, want {expected_url!r}"
        )
    assert_clean_site_urls(joined, expected_url, f"{kind} params ({label})")

    text_payload = "\n".join(
        params.get("title", []) + params.get("text", [])
    ).strip() or joined.strip()
    assert text_payload, f"{kind} share text empty in {label}: {href!r}"

    if expected_quote is not None:
        assert quote_matches(joined, expected_quote), (
            f"{kind} link missing quote (or truncated prefix) in {label}: "
            f"quote={expected_quote!r}, params={params!r}"
        )

    for bad in forbidden:
        assert bad not in href and bad not in joined, (
            f"forbidden text {bad!r} leaked in {kind} link ({label}): {joined!r}"
        )
    return {"href": href, "params": params, "joined": joined}


def trigger_copy_and_verify(
    page,
    expected_url: str,
    expected_quote: str | None = None,
    forbidden: tuple[str, ...] = (),
    label: str = "",
) -> str:
    require_selector(page, "#readerShare [data-share='copy']", label)
    page.evaluate("window.__copied = []")
    page.locator("#readerShare [data-share='copy']").first.click()
    page.wait_for_function("window.__copied.length > 0", timeout=3500)
    copied = page.evaluate("window.__copied[window.__copied.length - 1].text")
    assert isinstance(copied, str) and copied.strip(), f"empty clipboard copy in {label}"
    assert_clean_site_urls(copied, expected_url, f"copy ({label})")
    if expected_quote is not None:
        assert quote_matches(copied, expected_quote), (
            f"copied text missing quote in {label}: quote={expected_quote!r}, copied={copied!r}"
        )
    for bad in forbidden:
        assert bad not in copied, f"forbidden text {bad!r} leaked in copy ({label}): {copied!r}"
    return copied


def inspect_wechat_qr(page) -> dict:
    return page.evaluate(
        """() => {
          const panel = document.querySelector('#shareWechat');
          if (!panel) return { ok: false, reason: 'missing #shareWechat' };
          const pr = panel.getBoundingClientRect();
          if (pr.width <= 0 || pr.height <= 0) return { ok: false, reason: 'collapsed #shareWechat' };

          // Reject any external image src inside #shareWechat (must be local/offline).
          const extImgs = [...panel.querySelectorAll('img')].filter(img => {
            const s = (img.getAttribute('src') || '').trim();
            return /^https?:\\/\\//i.test(s);
          });
          if (extImgs.length) {
            return { ok: false, reason: 'external img src in #shareWechat', src: extImgs[0].getAttribute('src') };
          }

          const canvas = panel.querySelector('canvas');
          if (canvas) {
            const r = canvas.getBoundingClientRect();
            let nonUniform = false;
            let sample = null;
            try {
              const ctx = canvas.getContext('2d');
              if (ctx && canvas.width > 0 && canvas.height > 0) {
                const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
                let dark = 0, light = 0;
                const pixels = canvas.width * canvas.height;
                const pxStep = Math.max(1, Math.floor(pixels / 2500) | 1);
                for (let p = 0; p < pixels; p += pxStep) {
                  const i = p * 4;
                  if (data[i + 3] < 16) continue;
                  const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
                  if (lum < 128) dark++; else light++;
                }
                nonUniform = dark > 20 && light > 20;
                sample = { dark, light };
              }
            } catch (e) {}
            return {
              ok: r.width >= 80 && r.height >= 80 && Math.abs(r.width - r.height) <= 16 && nonUniform,
              kind: 'canvas',
              w: r.width,
              h: r.height,
              sample,
              signature: canvas.toDataURL('image/png'),
            };
          }

          const svgs = [...panel.querySelectorAll('svg')].filter(s => {
            const r = s.getBoundingClientRect();
            return r.width >= 60 && r.height >= 60;
          });
          if (svgs.length) {
            const svg = svgs[0];
            const r = svg.getBoundingClientRect();
            const shapes = svg.querySelectorAll('rect, path, polygon, circle, use').length;
            const pathLen = [...svg.querySelectorAll('path')].reduce(
              (n, p) => n + (p.getAttribute('d') || '').length, 0
            );
            const hasModules = shapes >= 20 || pathLen >= 100;
            return {
              ok: r.width >= 80 && r.height >= 80 && Math.abs(r.width - r.height) <= 16 && hasModules,
              kind: 'svg',
              w: r.width,
              h: r.height,
              shapes,
              pathLen,
              signature: svg.outerHTML,
            };
          }

          const img = panel.querySelector('img');
          if (img) {
            const r = img.getBoundingClientRect();
            const src = (img.getAttribute('src') || '').trim();
            const isData = src.startsWith('data:image/');
            return {
              ok: isData && img.complete && img.naturalWidth >= 60
                && r.width >= 80 && r.height >= 80 && Math.abs(r.width - r.height) <= 16,
              kind: 'img',
              w: r.width,
              h: r.height,
              naturalWidth: img.naturalWidth,
              signature: src,
            };
          }

          return { ok: false, reason: 'no canvas/svg/data-img QR found inside #shareWechat' };
        }"""
    )


def qr_fingerprint(qr: dict) -> str:
    sig = str(qr.get("signature") or "")
    return re.sub(r'\bid="[^"]*"', "", sig)


def open_wechat_and_verify(page, label: str, must_start_hidden: bool = True, forbidden: tuple[str, ...] = ()) -> dict:
    require_selector(page, "#readerShare [data-share='moments']", label)
    if must_start_hidden:
        assert not is_shown(page, "#shareWechat"), f"#shareWechat should stay hidden before click ({label})"
    if not is_shown(page, "#shareWechat"):
        page.locator("#readerShare [data-share='moments']").first.click()
    wait_shown(page, "#shareWechat")
    qr = inspect_wechat_qr(page)
    assert qr.get("ok"), f"invalid WeChat QR in {label}: {qr}"
    panel_text = page.locator("#shareWechat").inner_text()
    for bad in forbidden:
        assert bad not in panel_text, f"forbidden text {bad!r} leaked in #shareWechat ({label})"
    return qr


def select_article_text(page, target: str) -> None:
    found = page.evaluate(
        """target => {
          const p = [...document.querySelectorAll('#articleBody p')].find(
            el => (el.textContent || '').includes(target)
          );
          if (!p) return false;
          p.scrollIntoView({ block: 'center', behavior: 'instant' });
          return true;
        }""",
        target,
    )
    assert found, f"target quote not found in #articleBody: {target!r}"
    # Let scroll event finish before creating selection, because scroll hides #selectionPop.
    page.wait_for_timeout(140)
    selected = page.evaluate(
        """target => {
          const p = [...document.querySelectorAll('#articleBody p')].find(
            el => (el.textContent || '').includes(target)
          );
          if (!p) return null;
          const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
          let node = walker.nextNode();
          while (node && !node.nodeValue.includes(target)) node = walker.nextNode();
          if (!node) return null;
          const start = node.nodeValue.indexOf(target);
          const range = document.createRange();
          range.setStart(node, start);
          range.setEnd(node, start + target.length);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
          p.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
          return sel.toString().trim();
        }""",
        target,
    )
    assert selected == target, f"failed to select quote: got {selected!r}, want {target!r}"
    wait_shown(page, "#selectionPop")


def open_bookmarks_drawer(page) -> None:
    desktop_btn = page.locator("#desktopTopbar [data-open-bookmarks]")
    if desktop_btn.count() and desktop_btn.first.is_visible():
        desktop_btn.first.click()
        wait_shown(page, "#bookmarksDrawer")
        return

    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(120)
    bottom_btn = page.locator("#mobileBottomBar [data-open-bookmarks]")
    if bottom_btn.count() and bottom_btn.first.is_visible():
        page.wait_for_function(
            "!document.getElementById('mobileBottomBar')?.classList.contains('nav-hidden')",
            timeout=3000,
        )
        page.wait_for_timeout(120)
        bottom_btn.first.click()
        wait_shown(page, "#bookmarksDrawer")
        return

    # On narrow viewports where the mobile bottom bar is hidden, open the sidebar first.
    page.wait_for_function(
        "!document.getElementById('mobileBar')?.classList.contains('nav-hidden')",
        timeout=3000,
    )
    page.locator("#menuToggle").click()
    page.wait_for_selector("#sidebar.open")
    page.wait_for_timeout(240)
    page.locator("#sidebar [data-open-bookmarks]").click()
    wait_shown(page, "#bookmarksDrawer")


def close_share_by_button(page, label: str) -> None:
    require_selector(page, "#shareClose", label)
    page.locator("#shareClose").click()
    wait_hidden(page, "#readerShare")


def close_share_by_escape(page, label: str) -> None:
    page.keyboard.press("Escape")
    wait_hidden(page, "#readerShare")


def assert_dialog_controls_fit(page, label: str, include_wechat: bool = False) -> None:
    sels = [
        "#readerShare",
        "#readerShare [data-share='weibo']",
        "#readerShare [data-share='x']",
        "#readerShare [data-share='moments']",
        "#readerShare [data-share='copy']",
        "#shareClose",
    ]
    if include_wechat:
        sels.append("#shareWechat")
    assert_no_overflow(page, label, tuple(sels))


def test_initial_unobtrusive_and_layout(browser) -> None:
    for w, h in [(1440, 900), (390, 844), (360, 740)]:
        tag = f"initial-{w}x{h}"
        env = Harness(browser, w, h)
        p = env.page
        p.goto(BASE + "ep01.html")
        p.wait_for_selector("#articleBody p")
        p.wait_for_timeout(150)

        # Unobtrusive initial state: no share modal, no WeChat panel, no selection pill.
        assert not is_shown(p, "#readerShare"), f"#readerShare should not open on load ({tag})"
        assert not is_shown(p, "#shareWechat"), f"#shareWechat should not open on load ({tag})"
        assert not is_shown(p, "#selectionPop"), f"#selectionPop should not open on load ({tag})"
        assert_no_overflow(p, f"{tag}-load")

        # End-of-chapter trigger exists below the initial fold and does not cover center text.
        require_selector(p, "#shareEpisode", tag)
        placement = p.evaluate(
            """() => {
              const btn = document.getElementById('shareEpisode');
              const r = btn.getBoundingClientRect();
              const mid = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
              return {
                top: r.top,
                ih: window.innerHeight,
                midInShare: !!(mid && (mid.closest('#readerShare') || mid.closest('#shareEpisode'))),
              };
            }"""
        )
        assert placement["top"] >= placement["ih"] and not placement["midInShare"], (
            f"#shareEpisode intrudes into initial reading viewport ({tag}): {placement}"
        )

        # Click expands dialog; WeChat stays collapsed until explicitly clicked.
        p.locator("#shareEpisode").scroll_into_view_if_needed()
        p.locator("#shareEpisode").click()
        wait_shown(p, "#readerShare")
        assert p.locator("#readerShare").count() == 1, f"expected single #readerShare ({tag})"
        assert_dialog_controls_fit(p, f"{tag}-dialog-open", include_wechat=False)

        open_wechat_and_verify(p, f"{tag}-wechat", must_start_hidden=True)
        assert_dialog_controls_fit(p, f"{tag}-dialog-wechat", include_wechat=True)

        # Close via button, reopen, close via Escape.
        close_share_by_button(p, f"{tag}-close-btn")
        p.locator("#shareEpisode").click()
        wait_shown(p, "#readerShare")
        close_share_by_escape(p, f"{tag}-close-esc")

        env.assert_clean(tag)
        env.close()
    print("PASS initial unobtrusive state, click-to-expand, close button/Esc, desktop & narrow layout")


def test_all_triggers_links_copy_wechat_card_and_note_privacy(browser) -> None:
    for w, h in [(1440, 900), (390, 844)]:
        tag = f"triggers-{w}x{h}"
        env = Harness(browser, w, h)
        p = env.page
        p.goto(BASE + "ep01.html" + MOCK_EP01_QUERY)
        p.wait_for_selector("#articleBody p")
        p.wait_for_timeout(150)

        assert not is_shown(p, "#readerShare"), f"#readerShare opened unexpectedly ({tag})"
        assert not is_shown(p, "#shareWechat"), f"#shareWechat opened unexpectedly ({tag})"

        # 1. End-of-chapter share (#shareEpisode) with mock query/hash stripped.
        require_selector(p, "#shareEpisode", tag)
        p.locator("#shareEpisode").scroll_into_view_if_needed()
        p.locator("#shareEpisode").click()
        wait_shown(p, "#readerShare")
        assert p.locator("#readerShare").count() == 1
        p.evaluate("window.__shareDialogRef = document.getElementById('readerShare')")

        verify_share_link(p, "[data-share='weibo']", "weibo", EP01_URL, label=f"{tag}-ep")
        verify_share_link(p, "[data-share='x']", "x", EP01_URL, label=f"{tag}-ep")
        trigger_copy_and_verify(p, EP01_URL, label=f"{tag}-ep")
        open_wechat_and_verify(p, f"{tag}-ep-wechat", must_start_hidden=True)
        assert_dialog_controls_fit(p, f"{tag}-ep-open", include_wechat=True)
        close_share_by_button(p, f"{tag}-ep-close")

        # 2. Text selection share (#selPopShare) — short quote + long quote (truncation tolerant).
        select_article_text(p, QUOTE_SEL)
        require_selector(p, "#selPopShare", f"{tag}-sel")
        assert_no_overflow(p, f"{tag}-selpop", ("#selectionPop", "#selPopShare"))
        p.locator("#selPopShare").click()
        wait_shown(p, "#readerShare")
        assert p.evaluate("document.getElementById('readerShare') === window.__shareDialogRef"), (
            f"#selPopShare did not open the same #readerShare dialog ({tag})"
        )
        verify_share_link(
            p, "[data-share='weibo']", "weibo", EP01_URL, expected_quote=QUOTE_SEL, label=f"{tag}-sel"
        )
        verify_share_link(
            p, "[data-share='x']", "x", EP01_URL, expected_quote=QUOTE_SEL, label=f"{tag}-sel"
        )
        trigger_copy_and_verify(p, EP01_URL, expected_quote=QUOTE_SEL, label=f"{tag}-sel")
        close_share_by_escape(p, f"{tag}-sel-esc")

        select_article_text(p, QUOTE_LONG)
        p.locator("#selPopShare").click()
        wait_shown(p, "#readerShare")
        assert p.evaluate("document.getElementById('readerShare') === window.__shareDialogRef")
        verify_share_link(
            p,
            "[data-share='weibo']",
            "weibo",
            EP01_URL,
            expected_quote=QUOTE_LONG,
            forbidden=(QUOTE_SEL[:12],),
            label=f"{tag}-sel-long",
        )
        verify_share_link(
            p,
            "[data-share='x']",
            "x",
            EP01_URL,
            expected_quote=QUOTE_LONG,
            forbidden=(QUOTE_SEL[:12],),
            label=f"{tag}-sel-long",
        )
        close_share_by_escape(p, f"{tag}-sel-long-esc")

        # 3. Quote card healthy rendering + #qcardShare opening the same #readerShare.
        select_article_text(p, QUOTE_CARD)
        p.locator("#selPopCard").click()
        wait_shown(p, "#quoteCardModal")
        assert_no_overflow(p, f"{tag}-qcard")
        card_check = p.evaluate(
            """() => {
              const c = document.getElementById('qcardCanvas');
              if (!c) return { ok: false, reason: 'missing canvas' };
              const r = c.getBoundingClientRect();
              const url = c.toDataURL('image/png');
              return { ok: c.width === 1080 && c.height === 1350 && r.width > 120 && url.length > 5000, url };
            }"""
        )
        assert card_check["ok"], f"quote card canvas failed ({tag}): {card_check}"
        p.locator("[data-qcard-style='ginza']").click()
        ginza_png = p.evaluate("document.getElementById('qcardCanvas').toDataURL('image/png')")
        assert ginza_png != card_check["url"], f"quote card skin switch did not redraw ({tag})"
        assert p.locator("#qcardCopyText").is_visible() and p.locator("#qcardDownload").is_visible()

        require_selector(p, "#qcardShare", f"{tag}-qcard")
        p.locator("#qcardShare").click()
        wait_shown(p, "#readerShare")
        assert p.evaluate("document.getElementById('readerShare') === window.__shareDialogRef"), (
            f"#qcardShare did not open the same #readerShare dialog ({tag})"
        )
        verify_share_link(
            p,
            "[data-share='weibo']",
            "weibo",
            EP01_URL,
            expected_quote=QUOTE_CARD,
            forbidden=(QUOTE_SEL[:12], QUOTE_LONG[:12]),
            label=f"{tag}-qcard",
        )
        verify_share_link(
            p,
            "[data-share='x']",
            "x",
            EP01_URL,
            expected_quote=QUOTE_CARD,
            forbidden=(QUOTE_SEL[:12], QUOTE_LONG[:12]),
            label=f"{tag}-qcard",
        )
        trigger_copy_and_verify(
            p,
            EP01_URL,
            expected_quote=QUOTE_CARD,
            forbidden=(QUOTE_SEL[:12], QUOTE_LONG[:12]),
            label=f"{tag}-qcard",
        )
        close_share_by_button(p, f"{tag}-qcard-share-close")
        if is_shown(p, "#quoteCardModal"):
            p.locator("#qcardClose").click()
            wait_hidden(p, "#quoteCardModal")

        # 4. Saved bookmark with private note -> .bm-share must NOT leak personal annotation.
        select_article_text(p, QUOTE_BM)
        p.locator("#selPopNote").click()
        wait_shown(p, "#noteModal")
        p.fill("#noteCommentInput", SECRET_NOTE)
        p.locator("#noteSave").click()
        wait_shown(p, "#bookmarksDrawer")

        bm_text = p.locator("#bookmarksList").inner_text()
        assert QUOTE_BM[:12] in bm_text and SECRET_NOTE in bm_text, (
            f"saved bookmark or private note not present in drawer ({tag})"
        )
        require_selector(p, "#bookmarksList .bm-share", f"{tag}-bm")
        p.locator("#bookmarksList .bm-share").first.click()
        wait_shown(p, "#readerShare")
        assert p.evaluate("document.getElementById('readerShare') === window.__shareDialogRef"), (
            f".bm-share did not open the same #readerShare dialog ({tag})"
        )

        dialog_all_text = p.evaluate(
            "() => (document.getElementById('readerShare')?.textContent || '')"
        )
        assert SECRET_NOTE not in dialog_all_text, f"private note leaked into #readerShare DOM ({tag})"
        verify_share_link(
            p,
            "[data-share='weibo']",
            "weibo",
            EP01_URL,
            expected_quote=QUOTE_BM,
            forbidden=(SECRET_NOTE, QUOTE_CARD[:12]),
            label=f"{tag}-bm",
        )
        verify_share_link(
            p,
            "[data-share='x']",
            "x",
            EP01_URL,
            expected_quote=QUOTE_BM,
            forbidden=(SECRET_NOTE, QUOTE_CARD[:12]),
            label=f"{tag}-bm",
        )
        trigger_copy_and_verify(
            p,
            EP01_URL,
            expected_quote=QUOTE_BM,
            forbidden=(SECRET_NOTE, QUOTE_CARD[:12]),
            label=f"{tag}-bm",
        )
        open_wechat_and_verify(
            p, f"{tag}-bm-wechat", must_start_hidden=False, forbidden=(SECRET_NOTE,)
        )
        close_share_by_escape(p, f"{tag}-bm-esc")
        if is_shown(p, "#bookmarksDrawer"):
            p.locator("#bookmarksClose").click()
            wait_hidden(p, "#bookmarksDrawer")

        # 5. Re-clicking #shareEpisode clears prior quote state cleanly.
        p.locator("#shareEpisode").scroll_into_view_if_needed()
        p.locator("#shareEpisode").click()
        wait_shown(p, "#readerShare")
        verify_share_link(
            p,
            "[data-share='weibo']",
            "weibo",
            EP01_URL,
            forbidden=(QUOTE_BM[:12], SECRET_NOTE),
            label=f"{tag}-ep-reset",
        )
        verify_share_link(
            p,
            "[data-share='x']",
            "x",
            EP01_URL,
            forbidden=(QUOTE_BM[:12], SECRET_NOTE),
            label=f"{tag}-ep-reset",
        )
        close_share_by_button(p, f"{tag}-ep-reset-close")

        env.assert_clean(tag)
        env.close()
    print("PASS all 4 share triggers, canonical URLs without query/hash, card health, copy, WeChat QR, private note isolation")


def test_cross_chapter_bookmark_share(browser) -> None:
    for w, h in [(1440, 900), (390, 844)]:
        tag = f"cross-chapter-{w}x{h}"
        env = Harness(browser, w, h)
        p = env.page

        # Save a real ep01 bookmark (with private note) and record ep01 QR fingerprint.
        p.goto(BASE + "ep01.html" + MOCK_EP01_QUERY)
        p.wait_for_selector("#articleBody p")
        require_selector(p, "#shareEpisode", f"{tag}-ep01")
        p.locator("#shareEpisode").scroll_into_view_if_needed()
        p.locator("#shareEpisode").click()
        wait_shown(p, "#readerShare")
        ep01_qr = open_wechat_and_verify(p, f"{tag}-ep01-qr", must_start_hidden=True)
        close_share_by_button(p, f"{tag}-ep01-close")

        select_article_text(p, QUOTE_BM)
        p.locator("#selPopNote").click()
        wait_shown(p, "#noteModal")
        p.fill("#noteCommentInput", SECRET_NOTE)
        p.locator("#noteSave").click()
        wait_shown(p, "#bookmarksDrawer")

        # Move to ep02 with mock query/hash; verify ep02 episode share uses ep02.html first.
        p.goto(BASE + "ep02.html" + MOCK_EP02_QUERY)
        p.wait_for_selector("#articleBody p")
        require_selector(p, "#shareEpisode", f"{tag}-ep02")
        p.locator("#shareEpisode").scroll_into_view_if_needed()
        p.locator("#shareEpisode").click()
        wait_shown(p, "#readerShare")
        verify_share_link(
            p, "[data-share='weibo']", "weibo", EP02_URL, forbidden=("ep01.html",), label=f"{tag}-ep02"
        )
        verify_share_link(
            p, "[data-share='x']", "x", EP02_URL, forbidden=("ep01.html",), label=f"{tag}-ep02"
        )
        ep02_qr = open_wechat_and_verify(p, f"{tag}-ep02-qr", must_start_hidden=True)
        assert qr_fingerprint(ep02_qr) != qr_fingerprint(ep01_qr), (
            f"ep02 QR should differ from ep01 QR ({tag})"
        )
        close_share_by_button(p, f"{tag}-ep02-close")

        # From ep02, open Bookmarks drawer and share the ep01 bookmark -> must keep ep01 original link!
        open_bookmarks_drawer(p)
        ep01_card = p.locator("#bookmarksList .bm-card").filter(
            has=p.locator("a.bm-src[href*='ep01.html']")
        ).first
        assert ep01_card.count() == 1, f"saved ep01 bookmark missing on ep02 ({tag})"
        require_selector(p, "#bookmarksList .bm-share", f"{tag}-ep02-bm")
        ep01_card.locator(".bm-share").click()
        wait_shown(p, "#readerShare")
        assert p.locator("#readerShare").count() == 1

        dialog_text = p.evaluate("() => (document.getElementById('readerShare')?.textContent || '')")
        assert SECRET_NOTE not in dialog_text, f"private note leaked in cross-chapter dialog ({tag})"
        verify_share_link(
            p,
            "[data-share='weibo']",
            "weibo",
            EP01_URL,
            expected_quote=QUOTE_BM,
            forbidden=("ep02.html", SECRET_NOTE),
            label=f"{tag}-bm-ep01",
        )
        verify_share_link(
            p,
            "[data-share='x']",
            "x",
            EP01_URL,
            expected_quote=QUOTE_BM,
            forbidden=("ep02.html", SECRET_NOTE),
            label=f"{tag}-bm-ep01",
        )
        trigger_copy_and_verify(
            p,
            EP01_URL,
            expected_quote=QUOTE_BM,
            forbidden=("ep02.html", SECRET_NOTE),
            label=f"{tag}-bm-ep01",
        )
        bm_qr = open_wechat_and_verify(
            p,
            f"{tag}-bm-ep01-qr",
            must_start_hidden=False,
            forbidden=("ep02.html", SECRET_NOTE),
        )
        assert qr_fingerprint(bm_qr) != qr_fingerprint(ep02_qr), (
            f"cross-chapter ep01 bookmark QR wrongly matches ep02 QR ({tag})"
        )
        assert_dialog_controls_fit(p, f"{tag}-bm-ep01-fit", include_wechat=True)
        close_share_by_escape(p, f"{tag}-bm-ep01-esc")

        env.assert_clean(tag)
        env.close()
    print("PASS cross-chapter bookmark share preserves ep01 original link & QR from ep02 without leaking note")


def test_second_book_and_fallbacks(browser):
    env = Harness(browser, 320, 700)
    try:
        p = env.page
        p.add_init_script("""Object.defineProperty(navigator, 'share', { value:undefined, configurable:true });""")
        path = "mizuhara/ep01.html"
        link = SITE_ORIGIN + path
        p.goto(BASE + path + MOCK_EP01_QUERY)
        p.locator("#shareEpisode").click()
        assert not p.locator("[data-share=native]").is_visible()
        p.locator("[data-share=copy]").click()
        p.wait_for_function("window.__copied.length > 0")
        assert p.evaluate("window.__copied.at(-1).text") == link
        p.keyboard.press("Escape")
        quote = "临近终场，电视转播镜头扫过道奇队休息区。"
        select_article_text(p, quote)
        p.locator("#selPopCard").click()
        p.locator("#qcardShare").click()
        verify_share_link(p, "[data-share=x]", "x", link, quote, label="second volume")
        p.keyboard.press("Escape")
        assert p.locator("#qcardCanvas").is_visible()
        p.locator("#qcardClose").click()
        select_article_text(p, quote)
        p.locator("#selPopNote").click()
        p.fill("#noteCommentInput", SECRET_NOTE)
        p.locator("#noteSave").click()
        p.evaluate("""() => {
          Object.defineProperty(navigator, 'share', {value:data=>window.lastShare=data});
          Object.defineProperty(navigator.clipboard, 'writeText', {value:()=>Promise.reject()});
          document.execCommand=()=>false;
        }""")
        p.locator(".bm-share").first.click()
        p.locator("[data-share=native]").click()
        data = p.evaluate("window.lastShare")
        assert data["url"] == link and quote in data["text"] and SECRET_NOTE not in str(data)
        p.locator("[data-share=copy]").click()
        p.wait_for_selector("#shareManual")
        text = p.locator("#shareManual").input_value()
        assert quote in text and link in text and SECRET_NOTE not in text
        env.assert_clean("book 2 native + fallback")
    finally:
        env.close()
    print("PASS second volume, native support detection, note isolation and clipboard denial")


def main() -> None:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, args=["--enable-unsafe-swiftshader"])
        try:
            test_initial_unobtrusive_and_layout(browser)
            test_all_triggers_links_copy_wechat_card_and_note_privacy(browser)
            test_cross_chapter_bookmark_share(browser)
            test_second_book_and_fallbacks(browser)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
