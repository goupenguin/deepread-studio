"""Verify all published evidence jumps and that later relationships do not appear by default."""
import os
from offline_books import site, fixture, sync_playwright

def check(page,root,sub,count):
    page.goto(root+sub+"ep01.html")
    page.locator(".article-header [data-atlas]").click()
    assert page.locator(".atlas-list button").count()==1
    assert not page.locator(".atlas-tabs").is_visible()
    page.locator("[data-all]").click()
    assert page.locator(".atlas-tabs button").count()==3
    # Capture source jumps through the ordinary public UI.
    for tab, num in enumerate(count):
        page.locator(".atlas-tabs button").nth(tab).click()
        assert page.locator(".atlas-list button").count()==num
        assert page.locator(".atlas-chart svg>path").count()==num
        for i in range(num):
            page.locator(".atlas-list button").nth(i).click()
            assert page.locator(".atlas-list button").nth(i).get_attribute("aria-pressed")=="true"
            heading=page.locator(".atlas-detail h3").inner_text()
            source=page.locator(".atlas-detail small").inner_text()
            assert page.locator(".atlas-chart svg>path.picked").count()==1
            assert page.locator("#readerAtlas").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
            page.locator("[data-source]").click()
            page.wait_for_selector(".reader-return")
            marks=page.locator("#articleBody [data-reader-anchor-hl]")
            assert marks.count(),(heading,source,page.url,page.locator(".reader-return").inner_text())
            assert page.evaluate("""() => {
                const m=document.querySelector('#articleBody [data-reader-anchor-hl]');
                return m && m.getBoundingClientRect().top < innerHeight && m.getBoundingClientRect().bottom>0;
            }"""),(heading,source,page.url)
            page.locator(".reader-return button:last-of-type").click()
            page.evaluate("document.querySelector('.article-header [data-atlas]').click()")
            page.locator("[data-all]").click()
            page.locator(".atlas-tabs button").nth(tab).click()
        print("atlas",sub or "one",tab,num,"pass")
    page.keyboard.press("Escape")
    page.evaluate("localStorage.clear()")
    page.goto(root+sub+("ep05.html" if sub else "ep03.html"))
    segment="#c5s02" if sub else "#sec-1"
    page.locator(segment).scroll_into_view_if_needed()
    page.evaluate("""v=>{const h=document.querySelector(v);window.scrollBy({top:h.getBoundingClientRect().top-84,behavior:'instant'})}""",segment)
    trigger="汇入尾号 1911" if sub else "祖父井川伊势吉"
    page.locator("#articleBody > p").filter(has_text=trigger).first.scroll_into_view_if_needed()
    key=("b2-" if sub else "")+"mag-atlas-v1"
    page.wait_for_function("k=>!!localStorage.getItem(k)",arg=key)
    page.evaluate("document.querySelector('.article-header [data-atlas]').click()")
    text=page.locator("#readerAtlas").inner_text()
    assert ("1911" if sub else "井川伊势吉") in text,text
    assert ("647519282" if sub else "井川俊高") not in text,text
    page.keyboard.press("Escape")
    print("spoiler guard pass",sub)

if __name__=="__main__":
    with site() as (_,root),sync_playwright() as p:
        b=getattr(p,os.environ.get("READER_BROWSER","chromium")).launch(headless=True)
        ctx=fixture(b.new_context(viewport={"width":375,"height":812}))
        page=ctx.new_page()
        issues=[]
        def report(problem):
            issues.append(problem)
            print("Reader error:",problem,flush=True)
        def failed(request):
            if request.url.startswith(root) and request.resource_type=="script":
                report((request.url,request.failure))
        page.on("requestfailed",failed)
        page.on("response",lambda r: report((r.url,r.status)) if
                r.url.startswith(root) and r.request.resource_type=="script" and r.status>=400 else None)
        page.on("pageerror",lambda error:report(str(error)))
        check(page,root,"",[6,7,4])
        check(page,root,"mizuhara/",[4,5,4])
        assert not issues,issues
        b.close()
