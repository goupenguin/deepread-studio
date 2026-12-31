"""In-browser search and annotation round trips; only the local static book is used."""
from offline_books import fixture, site, sync_playwright
import os

HIT = "mark[data-reader-anchor-hl]"
BACK = ".reader-return button:first-of-type"


def run(ctx, base, sub, width):
    page=ctx.new_page()
    page.set_viewport_size(dict(width=width,height=844))
    page.set_default_timeout(15000)
    problems=[]
    page.on("pageerror",lambda e:problems.append(str(e)))
    root=base+sub
    prefix="b2-" if sub else ""
    page.goto(root+"ep01.html")
    quote=page.evaluate("""async () => {
      const walker=document.createTreeWalker(articleBody,NodeFilter.SHOW_TEXT);
      let choice;
      while(walker.nextNode()){
        let t=walker.currentNode;
        if(t.parentElement.matches("#articleBody > p") && t.length>36)choice=t;
      }
      choice.parentElement.scrollIntoView({behavior:'instant',block:'center'});
      await new Promise(resolve=>setTimeout(resolve,300));
      const sel=getSelection(),r=document.createRange();
      r.setStart(choice,2);r.setEnd(choice,27);sel.removeAllRanges();sel.addRange(r);
      choice.parentElement.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}));
      return sel.toString();
    }""")
    page.locator("#selPopNote").click()
    page.fill("#noteCommentInput","private-note-never-in-url")
    page.click("#noteSave")
    page.wait_for_selector(".bm-jump")
    item=page.evaluate("k=>JSON.parse(localStorage.getItem(k))[0]",prefix+"mag-bookmarks-v1")
    assert item["anchor"]["txt"] and item["note"].startswith("private")
    page.locator(".bm-jump").click()
    assert page.locator(HIT).first.inner_text().strip() in quote
    page.locator(".reader-return button:last-of-type").click()
    page.goto(root+"ep03.html")
    page.evaluate("""() => {
      const paras=document.querySelectorAll('#articleBody > p');
      const p=paras[Math.floor(paras.length/2)];
      scrollBy({top:p.getBoundingClientRect().top-155,behavior:'instant'});
    }""")
    page.wait_for_timeout(650)
    before=page.evaluate("() => [scrollY, ReaderAnchor.here()]")
    assert before[1],before
    page.evaluate("document.querySelector('[data-open-bookmarks]').click()")
    page.locator(".bm-jump").click()
    page.wait_for_url("**/ep01.html*")
    page.wait_for_selector(HIT)
    assert "ep01.html" in page.url and "private" not in page.url
    page.wait_for_timeout(400)
    assert page.evaluate("k=>JSON.parse(localStorage.getItem(k)).epKey",prefix+"mag-last-read-v2")=="ep03"
    page.locator(BACK).click()
    # The departing page also has a visible highlight until navigation commits.
    page.wait_for_url("**/ep03.html*")
    page.wait_for_selector(HIT)
    assert "ep03.html" in page.url
    page.wait_for_timeout(350)
    dy=page.evaluate("scrollY")-before[0]
    assert abs(dy)<95,(dy,before,page.evaluate("ReaderAnchor.here()"))
    page.keyboard.press("Control+k")
    page.fill("#searchInput",quote[:12])
    page.wait_for_function("""q=>document.querySelector('.search-item mark')?.textContent===q""",arg=quote[:12])
    if sub:
        page.keyboard.press("Enter")
    else:
        page.locator(".search-item").first.click()
    page.wait_for_url("**/ep01.html*")
    page.wait_for_selector(HIT)
    assert quote[:12] in page.locator(HIT).first.inner_text()
    page.locator(BACK).click()
    page.wait_for_url("**/ep03.html*")
    page.wait_for_selector(HIT)
    page.wait_for_timeout(450)
    page.goto(root+("index.html" if sub else "bookshelf.html"))
    cta=page.locator("#heroPrimaryCta")
    assert cta.get_attribute("href")=="ep03.html?resume=1"
    assert ("章" if sub else "集") in cta.inner_text()
    page.evaluate("k=>localStorage.setItem(k,'21')",prefix+"mag-size")
    page.set_viewport_size(dict(width=760 if width<680 else 390,height=844))
    cta.click()
    page.wait_for_url("**/ep03.html*")
    page.wait_for_selector(HIT)
    r=page.locator(HIT).first.bounding_box()
    assert -60 < r["y"] < 355,r
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    page.wait_for_timeout(350)
    print(sub or "volume 1",width,"note/search/return OK; delta",dy,"px; reflow",r["y"])
    page.close()
    assert not problems,problems


if __name__=="__main__":
    with site() as (_,base),sync_playwright() as p:
        browser=getattr(p,os.environ.get("READER_BROWSER","chromium")).launch(headless=True)
        for width in [390,1366]:
            ctx=fixture(browser.new_context())
            for sub in ["","mizuhara/"]:
                run(ctx,base,sub,width)
            ctx.close()
        browser.close()
