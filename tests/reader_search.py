"""Search in both public books, with delayed and broken responses under our control."""
import os

from playwright.sync_api import expect

from offline_books import DOCS, fixture, site, sync_playwright


def sample(text, url):
    return dict(title=text, text=text, heading=text, volume="卷一", badge="01", url=url)


TEXT = "Alpha mark & <em> '中文' [1.2] C++ $& \\ (a|b) <img>"
INDEX = {"entries": [sample(TEXT, "ep02.html"), sample("Alpha 第二节", "ep03.html")]}


def slow(page, url):
    waiting = []
    page.route("**/search_index.json", lambda route: waiting.append(route))
    page.goto(url)
    field = page.locator("#searchInput")
    status = page.locator("#searchMeta")
    results = page.locator("#searchResults")
    with page.expect_request("**/search_index.json"):
        page.keyboard.press("Control+k")
    page.keyboard.type("alpha mark")
    expect(field).to_have_value("alpha mark")
    expect(status).to_contain_text("正在加载")
    waiting[0].fulfill(json=INDEX)
    expect(status).to_contain_text("找到 1 处")
    for selector in [".search-item-title", ".search-item-snip", ".search-item-sub"]:
        row = results.locator(selector)
        assert row.text_content().endswith(TEXT)
        expect(row.locator("mark")).to_have_text(["Alpha", "mark"])
    expect(results.locator("em, img, mark mark")).to_have_count(0)
    for terms, marks in [
        ("al alpha mark mark", ["Alpha", "mark"]),
        ("[1.2] C++ \\ (a|b)", ["[1.2]", "C++", "\\", "(a|b)"]),
        ("& <em> '中文' $&", ["&", "<em>", "'中文'", "$&"]),
        ("中文 mark", ["mark", "中文"]),
    ]:
        field.fill(terms)
        expect(results.locator(".search-item-title mark")).to_have_text(marks)
        assert results.locator(".search-item-snip").text_content() == TEXT
    field.fill("没有这一节")
    expect(results).to_contain_text("没有找到")
    field.fill("")
    expect(status).to_contain_text("已索引 2")
    assert len(waiting) == 1, len(waiting)

    # A late response must not paint inside a closed dialog, but can seed its cache.
    page.reload()
    with page.expect_request("**/search_index.json"):
        page.keyboard.press("Control+k")
    field.fill("第二节")
    page.keyboard.press("Escape")
    expect(field).to_have_value("第二节")
    with page.expect_request_finished(lambda req: req.url.endswith("search_index.json")):
        waiting[-1].fulfill(json=INDEX)
    expect(results.locator(".search-item")).to_have_count(0)
    page.keyboard.press("Control+k")
    expect(results.locator(".search-item")).to_have_count(1)
    expect(results.locator(".search-item-title")).to_have_text("Alpha 第二节")
    assert len(waiting) == 2, len(waiting)
    page.locator("#searchClose").press("Enter")
    expect(page.locator("#searchModal")).to_be_hidden()
    assert page.url == url

    page.keyboard.press("Control+k")
    field.fill("alpha")
    field.dispatch_event("keydown", {"key": "Enter", "isComposing": True})
    expect(page.locator("#searchModal")).to_be_visible()
    results.locator(".search-item").nth(1).press("Enter")
    page.wait_for_url("**/ep03.html*")


def recover(page, url, term):
    attempts = []

    def respond(route):
        attempts.append(route.request.url)
        if len(attempts) == 1:
            route.fulfill(status=503, body="try later")
        elif len(attempts) == 2:
            route.fulfill(json={"entries": [{}]})
        elif len(attempts) == 3:
            route.fulfill(content_type="application/json", body="{")
        elif len(attempts) == 4:
            route.abort("failed")
        else:
            route.continue_()

    page.route("**/search_index.json", respond)
    page.goto(url)
    page.keyboard.press("Control+k")
    status = page.locator("#searchMeta")
    retry = page.get_by_role("button", name="重新加载")
    expect(status).to_contain_text("HTTP 503")
    retry.press("Enter")
    for message in ["无法读取", "无法读取"]:
        expect(status).to_contain_text(message)
        retry.click()
    expect(status).to_contain_text("网络")
    page.context.set_offline(True)
    page.wait_for_function("!navigator.onLine")
    page.locator("#searchInput").fill(term)
    expect(status).to_contain_text("离线")
    page.context.set_offline(False)
    page.wait_for_function("navigator.onLine")
    retry.click()
    expect(status).to_contain_text("找到")
    expect(page.locator("#searchInput")).to_have_value(term)
    expect(page.locator(".search-item mark").first).to_be_visible()
    expect(retry).to_have_count(0)


def run(browser, base, sub, term):
    errors = []
    ctx = fixture(browser.new_context(service_workers="block"))
    ctx.on("weberror", lambda error: errors.append(str(error.error)))
    try:
        url = base + sub + "ep01.html"
        page = ctx.new_page()
        slow(page, url)
        page.close()
        page = ctx.new_page()
        recover(page, url, term)
        page.close()
        page = ctx.new_page()
        # Some engines allow file reads and bypass route interception. Simulate the
        # denied read at the Fetch boundary, keeping the actual file: page URL.
        page.add_init_script("""const realFetch = window.fetch;
          window.fetch = (url, ...args) => String(url).endsWith("search_index.json")
            ? Promise.reject(new TypeError("Failed to fetch"))
            : realFetch(url, ...args);""")
        page.goto((DOCS / sub / "ep01.html").as_uri())
        page.keyboard.press("Control+k")
        expect(page.locator("#searchMeta")).to_contain_text("本地文件")
        assert not errors, errors
        print(sub or "volume 1", "single request, literal highlights, keyboard, retry, offline and file OK")
    finally:
        ctx.close()


if __name__ == "__main__":
    with site() as (_, root), sync_playwright() as p:
        browser = getattr(p, os.environ.get("READER_BROWSER", "chromium")).launch(headless=True)
        try:
            run(browser, root, "", "井川")
            run(browser, root, "mizuhara/", "Jay Min")
        finally:
            browser.close()
