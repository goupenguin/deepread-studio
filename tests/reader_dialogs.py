"""Search and note controls must remain usable when the available height changes."""
import os

from playwright.sync_api import expect

from offline_books import fixture, site, sync_playwright


def visible_panel(page, selector, control):
    panel = page.locator(selector)
    expect(panel).to_be_visible()
    assert panel.evaluate("""el => {
        const r = el.getBoundingClientRect(), view = visualViewport;
        return r.top >= view.offsetTop - 1 && r.bottom <= view.offsetTop + view.height + 1 &&
          r.left >= 0 && r.right <= innerWidth + 1 && el.scrollWidth <= el.clientWidth + 1;
    }"""), (page.url, selector, panel.bounding_box())
    button = page.locator(control)
    assert button.evaluate("""el => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.left + r.width/2, r.top + r.height/2));
    }"""), (control, button.bounding_box())


def ribbon_note(page):
    page.set_viewport_size(dict(width=1366, height=800))
    paragraph = page.locator("#articleBody > p").filter(has_text="总价值刚好").first
    paragraph.evaluate("""el => {
        const box = el.getBoundingClientRect();
        scrollBy({top: box.top + box.height / 2 - innerHeight * 0.28, behavior: "instant"});
    }""")
    text = paragraph.inner_text().strip()
    assert "亿日元" in text
    ribbon = page.locator("#silkRibbon")
    ribbon.click()
    assert page.locator("#noteQuoteInput").input_value() == text
    expect(page.locator("#noteCommentInput")).to_be_focused()
    page.keyboard.press("Escape")
    expect(ribbon).to_be_focused()
    ribbon.click()
    page.locator("#noteSave").click()
    expect(page.locator(".bm-quote").first).to_contain_text(text)
    assert page.evaluate("JSON.parse(localStorage.getItem('mag-bookmarks-v1'))[0].anchor.k") == "sel"
    page.set_viewport_size(dict(width=390, height=844))
    expect(ribbon).to_be_hidden()
    page.evaluate("""() => {
        document.querySelector('[data-set-currency="USD"]').click();
        scrollTo({top: 0, behavior: "instant"});
    }""")
    page.locator(".bm-jump").first.click()
    expect(paragraph.locator("mark[data-reader-anchor-hl]").first).to_be_in_viewport()
    print("Ribbon captured the visible paragraph and found it after a currency and width change")


def run(browser, url):
    ctx = fixture(browser.new_context(service_workers="block"))
    errors = []
    try:
        page = ctx.new_page()
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.goto(url)
        search = page.locator("[data-open-search]:visible").first
        search.focus()
        page.keyboard.press("Control+k")
        field = page.locator("#searchInput")
        expect(field).to_be_focused()
        expect(page.locator(".search-item").first).to_be_visible()
        sizes = [(1280, 800), (390, 844), (390, 420), (667, 375), (320, 320)]
        for width, height in sizes:
            page.set_viewport_size(dict(width=width, height=height))
            page.wait_for_function("() => Math.abs(searchModal.clientHeight - visualViewport.height) < 2")
            visible_panel(page, ".search-dialog", "#searchClose")
            assert page.locator("#searchResults").evaluate("el => el.clientHeight >= 60")
            assert page.locator(".search-badge").evaluate_all("""badges => badges.every(el => {
                const range = document.createRange();
                range.selectNodeContents(el);
                return range.getClientRects().length === 1;
            })"""), (width, height)
        page.keyboard.press("ArrowDown")
        expect(page.locator(".search-item.active")).to_have_attribute("data-sidx", "1")
        page.keyboard.press("Shift+Tab")
        expect(page.locator(".search-item").last).to_be_focused()
        expect(page.locator(".search-item.active")).to_be_focused()
        page.keyboard.press("Tab")
        expect(field).to_be_focused()
        page.keyboard.press("ArrowDown")
        expect(page.locator(".search-item.active")).to_have_attribute("data-sidx", "0")
        page.set_viewport_size(dict(width=1280, height=800))
        page.keyboard.press("Escape")
        expect(search).to_be_focused()

        trigger = page.locator("[data-quick-note]")
        trigger.click()
        quote = page.locator("#noteQuoteInput")
        expect(quote).to_be_focused()
        quote.fill("当下正在读的一段话")
        page.keyboard.press("Control+k")
        expect(page.locator("#searchModal")).to_be_hidden()
        expect(quote).to_be_focused()
        page.keyboard.press("Shift+Tab")
        expect(page.locator("#noteClose")).to_be_focused()
        page.keyboard.press("Shift+Tab")
        expect(page.locator("#noteSave")).to_be_focused()
        for width, height in sizes:
            page.set_viewport_size(dict(width=width, height=height))
            page.wait_for_function("() => Math.abs(noteModal.clientHeight - visualViewport.height) < 2")
            visible_panel(page, ".note-dialog", "#noteSave")
            visible_panel(page, ".note-dialog", "#noteCancel")
        page.locator("#noteCancel").click()
        expect(trigger).to_be_focused()
        trigger.click()
        quote.fill("笔记原文")
        page.locator("#noteCommentInput").fill("个人批注")
        page.locator("#noteSave").click()
        expect(page.locator(".bm-card").first).to_contain_text("个人批注")
        if page.locator("#silkRibbon").count():
            page.keyboard.press("Escape")
            ribbon_note(page)
        assert not errors, errors
        print(url.split("/deepread-studio/")[1], "five viewport sizes, Tab, Escape, note save/cancel OK")
    finally:
        ctx.close()


if __name__ == "__main__":
    with site() as (_, root), sync_playwright() as p:
        browser = getattr(p, os.environ.get("READER_BROWSER", "chromium")).launch(headless=True)
        try:
            for sub in ["", "mizuhara/"]:
                run(browser, root + sub + "ep01.html")
        finally:
            browser.close()
