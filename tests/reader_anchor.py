"""Offline Playwright tests for tools/reader-anchor.js.

Run directly:
    python tests/reader_anchor.py

Serves local docs/ over a virtual host via page.route, injects tools/reader-anchor.js,
aborts all external requests (including analytics/stats workers and fonts), and verifies
capture(), here(), and jump(anchor, text, hash) on Book 1, Book 2, and synthetic pages.
"""
from __future__ import annotations

import json
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
DOCS = (ROOT / "docs").resolve()
ANCHOR_JS = (ROOT / "tools" / "reader-anchor.js").resolve()

VIRTUAL_HOST = "study.test"
BASE = f"https://{VIRTUAL_HOST}/"

IGNORED_BG_HOSTS = {
    "fonts.googleapis.com",
    "fonts.gstatic.com",
    "deepread-stats.freshfeed.workers.dev",
}


class Harness:
    def __init__(self, browser, width: int = 1280, height: int = 860):
        self.errors: list[str] = []
        self.console_logs: list[str] = []
        self.blocked_external: list[str] = []
        self.unexpected_external: list[str] = []
        self.missing_assets: list[str] = []

        self.context = browser.new_context(
            viewport={"width": width, "height": height},
            device_scale_factor=2 if width <= 430 else 1,
        )
        self.page = self.context.new_page()
        self.page.set_default_timeout(6000)
        self.page.on("pageerror", lambda err: self.errors.append(str(err)))
        self.page.on("console", lambda msg: self.console_logs.append(f"{msg.type}:{msg.text}"))
        self.page.route("**/*", self._serve)

    def _serve(self, route):
        url = urlsplit(route.request.url)
        if url.netloc != VIRTUAL_HOST:
            self.blocked_external.append(route.request.url)
            if url.netloc.lower() not in IGNORED_BG_HOSTS:
                self.unexpected_external.append(route.request.url)
            return route.abort()
        rel = unquote(url.path).lstrip("/") or "index.html"
        if rel == "__test__/reader-anchor.js":
            return route.fulfill(path=ANCHOR_JS, content_type="application/javascript; charset=utf-8")
        path = (DOCS / rel).resolve()
        if path.is_file() and path.is_relative_to(DOCS):
            return route.fulfill(path=path)
        self.missing_assets.append(url.path)
        return route.fulfill(status=404, body="")

    def load_doc(self, rel_path: str) -> None:
        self.page.goto(BASE + rel_path.lstrip("/"), wait_until="domcontentloaded")
        self.page.wait_for_selector("#articleBody")
        # Wait for page runtime (currency/entity init) to settle
        self.page.wait_for_timeout(150)
        self.page.add_script_tag(path=str(ANCHOR_JS))

    def assert_clean(self, label: str) -> None:
        assert not self.errors, f"pageerror in {label}: {self.errors}"
        assert not self.unexpected_external, f"unexpected external in {label}: {self.unexpected_external}"

    def close(self) -> None:
        self.context.close()


def test_static_hygiene() -> None:
    src = ANCHOR_JS.read_text(encoding="utf-8")
    non_ascii = [ch for ch in src if ord(ch) > 127]
    assert not non_ascii, f"reader-anchor.js must be ASCII-only / no Chinese copy, found: {non_ascii[:10]}"

    forbidden = [
        r"\blocalStorage\b",
        r"\bsessionStorage\b",
        r"\bdocument\.cookie\b",
        r"\bfetch\s*\(",
        r"\bXMLHttpRequest\b",
        r"\bsendBeacon\b",
        r"\bconsole\.",
        r"\bhistory\.",
        r"\blocation\.",
    ]
    for pat in forbidden:
        assert not re.search(pat, src), f"forbidden API pattern {pat} found in reader-anchor.js"


def select_occurrence_in_body(page, needle: str, occurrence_idx: int = 0) -> None:
    ok = page.evaluate(
        """([needle, occIdx]) => {
          const body = document.getElementById('articleBody');
          const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT, null);
          const nodes = [];
          let n;
          while ((n = walker.nextNode())) {
            if (!n.nodeValue) continue;
            const p = n.parentElement;
            if (!p || p.closest('.sandbox-card, .brain-ppt-lab, script, style, button')) continue;
            const st = getComputedStyle(p);
            if (st.display === 'none' || st.visibility === 'hidden') continue;
            if (p.closest('details:not([open])') && !p.closest('summary')) continue;
            nodes.push(n);
          }
          let full = '';
          const map = [];
          for (const tn of nodes) {
            for (let i = 0; i < tn.nodeValue.length; i++) {
              full += tn.nodeValue[i];
              map.push([tn, i]);
            }
          }
          let pos = -1;
          let from = 0;
          for (let k = 0; k <= occIdx; k++) {
            pos = full.indexOf(needle, from);
            if (pos === -1) return false;
            from = pos + 1;
          }
          const start = map[pos];
          const end = map[pos + needle.length - 1];
          const r = document.createRange();
          r.setStart(start[0], start[1]);
          r.setEnd(end[0], end[1] + 1);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(r);
          return true;
        }""",
        [needle, occurrence_idx],
    )
    assert ok, f"could not select occurrence {occurrence_idx} of {needle!r}"


def test_book1_desktop_and_reflow(browser) -> None:
    h = Harness(browser, 1280, 860)
    try:
        storage_before = {}
        h.load_doc("ep01.html")
        page = h.page

        # Verify API surface & zero side effects on load
        init_check = page.evaluate("""() => {
          return {
            hasApi: !!window.ReaderAnchor,
            keys: Object.keys(window.ReaderAnchor || {}).sort(),
            scrollY: window.scrollY,
            href: location.href,
            marks: document.querySelectorAll('[data-reader-anchor-hl]').length,
            storageLen: localStorage.length,
          };
        }""")
        assert init_check["hasApi"] and init_check["keys"] == ["capture", "here", "jump"], init_check
        assert init_check["scrollY"] == 0, init_check
        assert init_check["marks"] == 0, init_check
        storage_before["len"] = init_check["storageLen"]
        href_before = init_check["href"]
        ext_before = len(h.blocked_external)
        logs_before = len(h.console_logs)

        # capture() returns null when collapsed or outside #articleBody
        assert page.evaluate("() => window.ReaderAnchor.capture()") is None
        outside_cap = page.evaluate("""() => {
          const el = document.querySelector('.next-ep-title');
          if (!el || !el.firstChild) return 'missing';
          const r = document.createRange();
          r.selectNodeContents(el);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(r);
          const res = window.ReaderAnchor.capture();
          sel.removeAllRanges();
          return res;
        }""")
        assert outside_cap is None, f"selection outside #articleBody should return null, got {outside_cap}"

        # 1. Repeated occurrence disambiguation ("同名多处"): capture 4th "井川" in ep01.html
        select_occurrence_in_body(page, "井川", 3)
        anc_rep = page.evaluate("() => window.ReaderAnchor.capture()")
        assert anc_rep is not None, "capture failed on repeated term"
        # Verify compact & JSON-serializable & no URL
        serialized = json.dumps(anc_rep, ensure_ascii=False)
        assert len(serialized) < 400, f"anchor too bloated: {serialized}"
        assert "study.test" not in serialized and "http" not in serialized, serialized
        anc_rep = json.loads(serialized)

        page.evaluate("() => { window.getSelection().removeAllRanges(); window.scrollTo(0, 0); }")
        ok = page.evaluate("a => window.ReaderAnchor.jump(a, '井川', '')", anc_rep)
        assert ok is True
        matched_info = page.evaluate("""() => {
          const marks = Array.from(document.querySelectorAll('mark[data-reader-anchor-hl="1"]'));
          if (!marks.length) return null;
          const p = marks[0].closest('p, h2, h3, li');
          const r = marks[0].getBoundingClientRect();
          return {
            text: marks.map(m => m.textContent).join(''),
            paraText: p ? p.textContent : '',
            top: r.top,
            bottom: r.bottom,
            vh: window.innerHeight,
          };
        }""")
        assert matched_info and matched_info["text"] == "井川", matched_info
        assert anc_rep["pre"][-6:] in matched_info["paraText"] or anc_rep["suf"][:6] in matched_info["paraText"], (
            anc_rep, matched_info
        )
        assert 40 <= matched_info["top"] < matched_info["vh"], f"target not scrolled cleanly into view: {matched_info}"

        # 2. Cross-strong + currency (.tri-amt) capture in JPY, then switch to USD and CNY, jump still works!
        select_occurrence_in_body(page, "总价值刚好 20 亿日元", 0)
        anc_cur = page.evaluate("() => window.ReaderAnchor.capture()")
        assert anc_cur is not None and "20 亿日元" in anc_cur["txt"], anc_cur

        # Switch Book 1 currency to USD via Aa button
        page.evaluate("""() => {
          window.getSelection().removeAllRanges();
          const btn = document.querySelector('[data-set-currency="USD"]');
          if (btn) btn.click();
          window.scrollTo(0, document.body.scrollHeight);
        }""")
        page.wait_for_timeout(80)
        ok_usd = page.evaluate("a => window.ReaderAnchor.jump(a, '', '')", anc_cur)
        assert ok_usd is True, "currency-switched jump (JPY -> USD) failed"
        hl_usd = page.evaluate("""() => Array.from(document.querySelectorAll('mark[data-reader-anchor-hl="1"]')).map(m => m.textContent).join('')""")
        assert "2500 万美元" in hl_usd, f"expected USD highlight, got {hl_usd!r}"

        # Old bookmark raw "=" currency string while in USD mode
        ok_raw_cur = page.evaluate(
            """() => window.ReaderAnchor.jump(null, '总价值刚好 20 亿日元（=2500 万美元=1.7 亿人民币）。', '#sec-1')"""
        )
        assert ok_raw_cur is True, "raw '=' currency bookmark jump failed"

        # 3. Entity popover (.entity-ref) interaction NOT broken during or after highlight!
        entity_text = page.evaluate("""() => {
          const el = document.querySelector('#articleBody .entity-ref');
          return el ? el.textContent : null;
        }""")
        assert entity_text, "expected at least one .entity-ref in Book 1"
        ok_ent = page.evaluate("t => window.ReaderAnchor.jump(null, t, '#sec-1')", entity_text)
        assert ok_ent is True
        # Click the highlighted mark inside .entity-ref while highlight is active
        ent_opened = page.evaluate("""() => {
          const mark = document.querySelector('#articleBody .entity-ref mark[data-reader-anchor-hl="1"]')
            || document.querySelector('#articleBody .entity-ref');
          mark.click();
          const pop = document.getElementById('entityPopover');
          return !!(pop && pop.classList.contains('open'));
        }""")
        assert ent_opened is True, ".entity-ref click broken during highlight"
        page.keyboard.press("Escape")

        # 4. Existing user highlight (<mark class="existing-hl">) preserved & click intact!
        existing_ok = page.evaluate("""() => {
          const targetP = Array.from(document.querySelectorAll('#articleBody p')).find(
            p => p.textContent.includes('翻开原书第一章的时间线')
          );
          if (!targetP) return { ok: false, reason: 'no para' };
          const tn = Array.from(targetP.childNodes).find(n => n.nodeType === 3 && n.nodeValue.includes('时间线'));
          if (!tn) return { ok: false, reason: 'no text node' };
          const idx = tn.nodeValue.indexOf('时间线');
          const after = tn.splitText(idx);
          after.splitText(3);
          const um = document.createElement('mark');
          um.className = 'existing-hl';
          um.dataset.noteId = 'note-77';
          window.__existingClicks = 0;
          um.addEventListener('click', () => { window.__existingClicks++; });
          after.parentNode.insertBefore(um, after);
          um.appendChild(after);

          const jumped = window.ReaderAnchor.jump(null, '翻开原书第一章的时间线，事实远比这个标签残酷得多。', '#sec-2');
          const stillThere = targetP.querySelector('mark.existing-hl[data-note-id="note-77"]');
          const innerRa = stillThere ? stillThere.querySelector('mark[data-reader-anchor-hl="1"]') : null;
          if (innerRa) innerRa.click();
          return {
            ok: jumped && !!stillThere && !!innerRa && window.__existingClicks === 1,
            jumped,
            hasExisting: !!stillThere,
            hasInnerRa: !!innerRa,
            clicks: window.__existingClicks,
          };
        }""")
        assert existing_ok["ok"], f"existing highlight test failed: {existing_ok}"

        # Wait for brief highlight to auto-clear and confirm existing highlight stays intact!
        page.wait_for_timeout(2500)
        after_clear = page.evaluate("""() => {
          const ra = document.querySelectorAll('mark[data-reader-anchor-hl="1"]').length;
          const um = document.querySelector('mark.existing-hl[data-note-id="note-77"]');
          if (um) um.click();
          return { ra, hasExisting: !!um, text: um ? um.textContent : '', clicks: window.__existingClicks };
        }""")
        assert after_clear == {"ra": 0, "hasExisting": True, "text": "时间线", "clicks": 2}, after_clear

        # 5. Hash priority (#sec-2 vs #sec-1) & fallback to full text & negative non-match
        sec2_hit = page.evaluate("""() => {
          const ok = window.ReaderAnchor.jump(null, '井川', '#sec-2');
          const mark = document.querySelector('mark[data-reader-anchor-hl="1"]');
          const sec2 = document.getElementById('sec-2');
          const sec3 = document.getElementById('sec-3');
          const afterSec2 = !!(mark && sec2 && (sec2.compareDocumentPosition(mark) & Node.DOCUMENT_POSITION_FOLLOWING));
          const beforeSec3 = !!(mark && sec3 && (mark.compareDocumentPosition(sec3) & Node.DOCUMENT_POSITION_FOLLOWING));
          return { ok, afterSec2, beforeSec3 };
        }""")
        assert sec2_hit == {"ok": True, "afterSec2": True, "beforeSec3": True}, sec2_hit

        # Wrong hash -> fallback to full article
        fallback_ok = page.evaluate(
            "() => window.ReaderAnchor.jump(null, '翻开原书第一章的时间线，事实远比这个标签残酷得多。', '#sec-1')"
        )
        assert fallback_ok is True

        # Non-matching text -> false, no scroll, no highlight
        before_y = page.evaluate("() => window.scrollY")
        miss = page.evaluate("() => window.ReaderAnchor.jump(null, 'NONEXISTENT_PHRASE_XYZ_404', '#sec-2')")
        after_y = page.evaluate("() => window.scrollY")
        marks_miss = page.evaluate("() => document.querySelectorAll('mark[data-reader-anchor-hl=\"1\"]').length")
        assert miss is False and before_y == after_y and marks_miss == 0

        # Multi-term search (AND semantics)
        assert page.evaluate("() => window.ReaderAnchor.jump(null, '滨海湾 筹码', '#sec-1')") is True
        assert page.evaluate("() => window.ReaderAnchor.jump(null, '滨海湾 NONEXISTENT_999', '#sec-1')") is False

        # Hash-only jump & invalid hash
        assert page.evaluate("() => window.ReaderAnchor.jump(null, '', '#sec-3')") is True
        assert page.evaluate("() => window.ReaderAnchor.jump(null, '', '#nonexistent-sec')") is False

        # 6. Cross-paragraph long selection (>160 chars) capture & jump
        long_cross_ok = page.evaluate("""() => {
          const ps = Array.from(document.querySelectorAll('#articleBody p')).filter(p => p.textContent.length > 90);
          if (ps.length < 2) return { ok: false, reason: 'few paras' };
          const r = document.createRange();
          r.setStart(ps[0].firstChild, 0);
          const last = ps[1].lastChild;
          r.setEnd(last, last.nodeType === 3 ? last.nodeValue.length : last.childNodes.length);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(r);
          const anc = window.ReaderAnchor.capture();
          sel.removeAllRanges();
          if (!anc || !anc.tail || typeof anc.eb !== 'number') return { ok: false, anc };
          window.scrollTo(0, 0);
          const jumped = window.ReaderAnchor.jump(anc, '', '');
          const marks = document.querySelectorAll('mark[data-reader-anchor-hl="1"]');
          const joined = Array.from(marks).map(m => m.textContent).join('');
          return {
            ok: jumped && marks.length >= 2 && joined.includes(anc.txt.slice(0, 15)) && joined.includes(anc.tail.slice(-15)),
            ancSize: JSON.stringify(anc).length,
            marksCount: marks.length,
          };
        }""")
        assert long_cross_ok["ok"], long_cross_ok
        assert long_cross_ok["ancSize"] < 460, long_cross_ok

        # 7. here() + font-size & foldable screen width reflow recovery: jump(anchor, '', '')
        page.set_viewport_size({"width": 390, "height": 844})
        page.wait_for_timeout(100)
        # Scroll halfway into a long paragraph
        pos = page.evaluate("""() => {
          const p = Array.from(document.querySelectorAll('#articleBody p')).find(el => el.textContent.length > 160);
          const r = p.getBoundingClientRect();
          window.scrollTo(0, window.scrollY + r.top + 30);
          return window.ReaderAnchor.here();
        }""")
        assert pos is not None and pos["k"] == "here" and pos["txt"], pos
        # Change font size AND unfold to wide inner screen (860x900)
        page.evaluate("() => document.documentElement.setAttribute('data-size', '21')")
        page.set_viewport_size({"width": 860, "height": 900})
        page.wait_for_timeout(100)
        restored = page.evaluate("a => window.ReaderAnchor.jump(a, '', '')", pos)
        assert restored is True
        pos_after = page.evaluate("""() => {
          const m = document.querySelector('mark[data-reader-anchor-hl="1"]');
          if (!m) return null;
          const r = m.getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, text: m.textContent, vh: window.innerHeight };
        }""")
        assert pos_after and 0 <= pos_after["top"] <= 260, f"reflow restore drifted: {pos_after}"

        # Privacy & isolation assertions
        assert page.evaluate("() => location.href") == href_before, "URL mutated!"
        assert len(h.blocked_external) == ext_before, f"new external requests: {h.blocked_external[ext_before:]}"
        assert len(h.console_logs) == logs_before, f"unexpected console logs: {h.console_logs[logs_before:]}"
        h.assert_clean("book1")
    finally:
        h.close()


def test_book2_mizuhara(browser) -> None:
    h = Harness(browser, 1280, 860)
    try:
        # 1. ep01: Book 2 hidden .amt-sub currency switching & collapsed <details>
        h.load_doc("mizuhara/ep01.html")
        page = h.page
        href_before = page.evaluate("() => location.href")
        ext_before = len(h.blocked_external)

        # Select text crossing Book 2 .tri-amt (7 亿美元, where .amt-sub is display:none!)
        select_occurrence_in_body(page, "签下 10 年 7 亿美元 的体坛纪录长约", 0)
        anc_b2 = page.evaluate("() => window.ReaderAnchor.capture()")
        assert anc_b2 is not None and anc_b2.get("id") == "c1p003", anc_b2
        assert "7 亿美元" in anc_b2["txt"], anc_b2

        # Switch Book 2 currency from USD -> CNY by clicking the inline .tri-amt
        page.evaluate("""() => {
          window.getSelection().removeAllRanges();
          const amt = document.querySelector('#c1p003 .tri-amt');
          amt.click();
          window.scrollTo(0, document.body.scrollHeight);
        }""")
        page.wait_for_timeout(80)
        cur_mode = page.evaluate("() => document.documentElement.getAttribute('data-currency')")
        assert cur_mode == "CNY", cur_mode

        # Jump with USD-captured anchor while page displays CNY
        assert page.evaluate("a => window.ReaderAnchor.jump(a, '', '')", anc_b2) is True
        hl_text = page.evaluate(
            "() => Array.from(document.querySelectorAll('mark[data-reader-anchor-hl=\"1\"]')).map(m => m.textContent).join('')"
        )
        assert "50.4 亿元人民币" in hl_text, f"expected CNY display highlight, got {hl_text!r}"

        # Click .tri-amt WHILE highlighted -> currency MUST still cycle cleanly to JPY!
        page.evaluate("""() => {
          const mark = document.querySelector('#c1p003 .tri-amt mark[data-reader-anchor-hl="1"]')
            || document.querySelector('#c1p003 .tri-amt');
          mark.click();
        }""")
        assert page.evaluate("() => document.documentElement.getAttribute('data-currency')") == "JPY"

        # Search hidden currency ("7 亿美元") while page displays JPY -> highlights visible .amt-main!
        assert page.evaluate("() => window.ReaderAnchor.jump(null, '7 亿美元', '#c1p003')") is True
        hl_hidden = page.evaluate("""() => {
          const m = document.querySelector('#c1p003 .amt-main mark[data-reader-anchor-hl="1"]');
          return m ? m.textContent : null;
        }""")
        assert hl_hidden and "1,050 亿日元" in hl_hidden, f"expected .amt-main highlight, got {hl_hidden!r}"

        # Search text inside closed <details class="archive" id="proof-spoken">
        closed_before = page.evaluate("() => document.getElementById('proof-spoken').open")
        assert closed_before is False
        assert page.evaluate("() => window.ReaderAnchor.jump(null, '前一页最后一个词是 I', '')") is True
        opened_after = page.evaluate("() => document.getElementById('proof-spoken').open")
        assert opened_after is True, "closed <details> should open when jump matches inside it"

        assert page.evaluate("() => location.href") == href_before
        assert len(h.blocked_external) == ext_before

        # 2. ep03: paragraph hash #c3p027 exact priority + hash-only jump + fallback
        h.load_doc("mizuhara/ep03.html")
        c3p027_txt = page.evaluate("() => document.getElementById('c3p027')?.textContent?.trim() || ''")
        assert len(c3p027_txt) > 10, "expected #c3p027 in docs/mizuhara/ep03.html"
        snippet = c3p027_txt[:14]
        assert page.evaluate("s => window.ReaderAnchor.jump(null, s, '#c3p027')", snippet) is True
        in_c3p027 = page.evaluate("() => !!document.querySelector('#c3p027 mark[data-reader-anchor-hl=\"1\"]')")
        assert in_c3p027 is True

        # Hash-only jump to #c3p027
        page.evaluate("() => window.scrollTo(0, 0)")
        assert page.evaluate("() => window.ReaderAnchor.jump(null, '', '#c3p027')") is True
        rect_top = page.evaluate("() => document.getElementById('c3p027').getBoundingClientRect().top")
        assert 40 <= rect_top <= 350, rect_top

        # Paragraph in another section queried with #c3p027 falls back cleanly
        first_p = page.evaluate("() => document.getElementById('c3p002').textContent.trim().slice(0, 14)")
        assert page.evaluate("s => window.ReaderAnchor.jump(null, s, '#c3p027')", first_p) is True
        in_c3p002 = page.evaluate("() => !!document.querySelector('#c3p002 mark[data-reader-anchor-hl=\"1\"]')")
        assert in_c3p002 is True

        h.assert_clean("book2")
    finally:
        h.close()


def test_synthetic_edge_cases(browser) -> None:
    h = Harness(browser, 900, 700)
    try:
        page = h.page
        html = """<!doctype html><html><head><style>
          body { margin: 0; font-size: 18px; line-height: 1.7; }
          .desktop-topbar { position: sticky; top: 0; height: 48px; background: #eee; }
          #articleBody { max-width: 600px; margin: 40px auto; padding-bottom: 1200px; }
        </style></head><body>
          <div class="desktop-topbar">bar</div>
          <div id="articleBody">
            <h2 id="sec-1">Section One</h2>
            <p id="p1">First token alpha appears here, second token alpha appears middle, third token alpha appears end.</p>
            <p id="p2">Line one with <span>span text</span><br>and <strong>bold <a id="lnk" href="#noop">link</a></strong> plus <mark class="prev-hl">marked words</mark> ending.</p>
            <h2 id="sec-2">Section Two</h2>
            <p id="p3">Another token alpha inside section two.</p>
          </div>
        </body></html>"""
        page.set_content(html)
        page.add_script_tag(path=str(ANCHOR_JS))

        # 1. Exact 2nd occurrence inside the SAME paragraph
        select_occurrence_in_body(page, "alpha", 1)
        anc2 = page.evaluate("() => window.ReaderAnchor.capture()")
        assert anc2 is not None and anc2["id"] == "p1", anc2
        page.evaluate("() => window.getSelection().removeAllRanges()")
        assert page.evaluate("a => window.ReaderAnchor.jump(a, 'alpha', '')", anc2) is True
        chosen_ctx = page.evaluate("""() => {
          const m = document.querySelector('mark[data-reader-anchor-hl="1"]');
          return {
            prev: m.previousSibling ? m.previousSibling.nodeValue : '',
            text: m.textContent,
            next: m.nextSibling ? m.nextSibling.nodeValue : '',
          };
        }""")
        assert chosen_ctx["prev"].endswith("second token ") and chosen_ctx["next"].startswith(" appears middle"), chosen_ctx

        # 2. Cross <br>, <span>, <strong>, <a>, existing <mark> + link click preserved
        cross_ok = page.evaluate("""() => {
          window.__linkClicked = 0;
          document.getElementById('lnk').addEventListener('click', e => {
            e.preventDefault();
            window.__linkClicked++;
          });
          const ok = window.ReaderAnchor.jump(null, 'span text\\nand bold link plus marked words', '#sec-1');
          const lnkMark = document.querySelector('#lnk mark[data-reader-anchor-hl="1"]');
          if (lnkMark) lnkMark.click();
          const prevHl = document.querySelector('mark.prev-hl');
          return {
            ok,
            linkClicks: window.__linkClicked,
            hasPrevHl: !!prevHl,
            prevHlInside: !!(prevHl && prevHl.querySelector('mark[data-reader-anchor-hl="1"]')),
          };
        }""")
        assert cross_ok == {"ok": True, "linkClicks": 1, "hasPrevHl": True, "prevHlInside": True}, cross_ok

        # 3. Stale anchor from another chapter MUST return false
        stale = {"v": 1, "k": "here", "bi": 1, "si": 1, "off": 0, "len": 16, "txt": "completely different chapter text"}
        assert page.evaluate("a => window.ReaderAnchor.jump(a, '', '')", stale) is False

        # 4. Page without #articleBody fails gracefully
        page.set_content("<!doctype html><html><body><p>No article body</p></body></html>")
        page.add_script_tag(path=str(ANCHOR_JS))
        assert page.evaluate("() => window.ReaderAnchor.capture()") is None
        assert page.evaluate("() => window.ReaderAnchor.here()") is None
        assert page.evaluate("() => window.ReaderAnchor.jump(null, 'No article body', '')") is False

        h.assert_clean("synthetic")
    finally:
        h.close()


def test_adversarial_cases(browser) -> None:
    h = Harness(browser, 1280, 860)
    try:
        h.load_doc("ep01.html")
        page = h.page

        # 1. Triple-click style Element-boundary selection (start at <p> offset 0, end at next <p> offset 0)
        triple_anc = page.evaluate("""() => {
          const ps = Array.from(document.querySelectorAll('#articleBody > p'));
          const p0 = ps[4];
          const p1 = ps[5];
          const r = document.createRange();
          r.setStart(p0, 0);
          r.setEnd(p1, 0);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(r);
          const anc = window.ReaderAnchor.capture();
          sel.removeAllRanges();
          return { anc, p0: p0.textContent.trim(), p1Start: p1.textContent.trim().slice(0, 6) };
        }""")
        assert triple_anc["anc"] is not None
        assert triple_anc["anc"]["txt"].startswith(triple_anc["p0"][:12]), triple_anc
        assert triple_anc["p1Start"] not in triple_anc["anc"]["txt"], triple_anc
        assert "eb" not in triple_anc["anc"], f"triple-click leaked into next paragraph: {triple_anc['anc']}"

        # 2. Rapid consecutive jumps (success -> success -> failure) leave zero stale marks
        rapid = page.evaluate("""() => {
          const r1 = window.ReaderAnchor.jump(null, '滨海湾金沙', '#sec-1');
          const r2 = window.ReaderAnchor.jump(null, '井川意高', '#sec-2');
          const m2 = document.querySelectorAll('mark[data-reader-anchor-hl="1"]').length;
          const r3 = window.ReaderAnchor.jump(null, 'IMPOSSIBLE_TOKEN_XYZ_777', '#sec-2');
          const m3 = document.querySelectorAll('mark[data-reader-anchor-hl="1"]').length;
          return { r1, r2, m2, r3, m3 };
        }""")
        assert rapid == {"r1": True, "r2": True, "m2": 1, "r3": False, "m3": 0}, rapid

        # 3. Malformed / hostile / out-of-body hash inputs never throw and return false
        hostile = page.evaluate("""() => {
          return [
            window.ReaderAnchor.jump(),
            window.ReaderAnchor.jump(null, null, null),
            window.ReaderAnchor.jump({}, '', ''),
            window.ReaderAnchor.jump('bad', 123, {}),
            window.ReaderAnchor.jump(null, '   ', '#'),
            window.ReaderAnchor.jump(null, '', '#sidebar'),
            window.ReaderAnchor.jump(null, 'NONEXISTENT', '#%E0%A4%A'),
          ];
        }""")
        assert hostile == [False] * 7, hostile

        # 4. Partial selection starting inside .entity-ref and ending outside it
        partial_ent = page.evaluate("""() => {
          const ref = document.querySelector('#articleBody .entity-ref');
          if (!ref || !ref.firstChild || !ref.nextSibling || ref.nextSibling.nodeType !== 3) return { skip: true };
          const r = document.createRange();
          r.setStart(ref.firstChild, 1);
          r.setEnd(ref.nextSibling, Math.min(4, ref.nextSibling.nodeValue.length));
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(r);
          const anc = window.ReaderAnchor.capture();
          sel.removeAllRanges();
          window.scrollTo(0, 0);
          const jumped = window.ReaderAnchor.jump(anc, '', '');
          const refMark = ref.querySelector('mark[data-reader-anchor-hl="1"]');
          if (refMark) refMark.click();
          const popOpen = !!(document.getElementById('entityPopover')?.classList.contains('open'));
          return { ok: !!(anc && jumped && refMark && popOpen), txt: anc ? anc.txt : '' };
        }""")
        if not partial_ent.get("skip"):
            assert partial_ent["ok"], partial_ent
            page.keyboard.press("Escape")

        # 5. Reverse reflow: desktop 1280px size 21 -> mobile 360px size 15
        page.evaluate("""() => {
          document.documentElement.setAttribute('data-size', '21');
          const sec3 = document.getElementById('sec-3');
          window.scrollTo({ top: window.scrollY + sec3.getBoundingClientRect().top + 180, behavior: 'instant' });
        }""")
        pos_wide = page.evaluate("() => window.ReaderAnchor.here()")
        assert pos_wide is not None and pos_wide["k"] == "here"
        page.set_viewport_size({"width": 360, "height": 740})
        page.evaluate("() => document.documentElement.setAttribute('data-size', '15')")
        page.wait_for_timeout(100)
        assert page.evaluate("a => window.ReaderAnchor.jump(a, '', '')", pos_wide) is True
        mob_check = page.evaluate("""() => {
          const m = document.querySelector('mark[data-reader-anchor-hl="1"]');
          const bar = document.querySelector('.mobile-bar');
          const barBottom = bar ? bar.getBoundingClientRect().bottom : 0;
          const r = m ? m.getBoundingClientRect() : null;
          return { hasMark: !!m, top: r ? r.top : -999, barBottom, vh: window.innerHeight };
        }""")
        assert mob_check["hasMark"] and mob_check["top"] >= mob_check["barBottom"] - 2 and mob_check["top"] < mob_check["vh"] * 0.6, mob_check

        # 6. here() returns null when scrolled completely past #articleBody (e.g. footer)
        page.evaluate("""() => {
          const next = document.querySelector('.next-ep-card');
          if (next) {
            next.style.marginBottom = '1500px';
            window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' });
          }
        }""")
        past_here = page.evaluate("() => window.ReaderAnchor.here()")
        assert past_here is None, f"expected null past #articleBody, got {past_here}"

        # 7. Book 2 footnotes-box (#take1), exhibit (#clock), collapsed refs-box (#ref1)
        page.set_viewport_size({"width": 1280, "height": 860})
        h.load_doc("mizuhara/ep01.html")
        assert page.evaluate("() => window.ReaderAnchor.jump(null, '单点传话造出的虚幻共识', '#take1')") is True
        assert page.evaluate("() => window.ReaderAnchor.jump(null, '首尔开幕战开球', '#clock')") is True
        assert page.evaluate("() => document.getElementById('ref1').open") is False
        assert page.evaluate("() => window.ReaderAnchor.jump(null, '联邦法庭认罪听证逐字记录', '#ref1')") is True
        assert page.evaluate("() => document.getElementById('ref1').open") is True

        h.assert_clean("adversarial")
    finally:
        h.close()


def main() -> None:
    test_static_hygiene()
    print("[PASS] static hygiene & privacy checks")
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        try:
            test_book1_desktop_and_reflow(browser)
            print("[PASS] book1 (docs/ep01.html) desktop + mobile reflow + currency + entity + existing mark")
            test_book2_mizuhara(browser)
            print("[PASS] book2 (docs/mizuhara/ep01.html & ep03.html) hidden amt-sub + #c3p027 + <details>")
            test_synthetic_edge_cases(browser)
            print("[PASS] synthetic edge cases (same-para multi-match, <br>/<span>/<strong>/<a>/<mark>, stale anchor)")
            test_adversarial_cases(browser)
            print("[PASS] adversarial cases (triple-click, rapid jumps, hostile args, partial entity, reverse reflow, #take1/#clock/#ref1)")
        finally:
            browser.close()
    print("ALL READER ANCHOR TESTS PASSED")


if __name__ == "__main__":
    main()
