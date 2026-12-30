"""Exercise the real two-volume reader on a virtual host, including a slow resume."""
import time
from playwright.sync_api import sync_playwright
from scene_journey import BASE, serve


def visit(context, width=1280, height=720):
    page = context.new_page()
    page.set_viewport_size({"width": width, "height": height})
    page.set_default_timeout(10000)
    return page


def go_to(page, pct):
    page.evaluate("""p => scrollTo({behavior:'instant',
        top:Math.round(p*(document.documentElement.scrollHeight-innerHeight)/100)})""", pct)


def last(page, prefix=""):
    return page.evaluate("k=>JSON.parse(localStorage.getItem(k))", prefix+"mag-last-read-v2")


def resume(browser, sub, pct, narrow):
    prefix = "b2-" if sub else ""
    ctx = browser.new_context()
    errors = []
    slow = False

    def fixture(route):
        if slow and route.request.url.endswith("/sandboxes.js"):
            time.sleep(.38)  # Keep the newly requested chapter unmounted for several frames.
        return serve(route)

    ctx.route("**/*", fixture)
    ctx.add_init_script("""window.framesSeen=[];
      addEventListener('pagereveal',event=>{
        const fx=event.viewTransition;
        if (!fx) return;
        let finished=false;
        fx.finished.then(()=>finished=true);
        fx.ready.then(function sample(){
          if (finished) return;
          const style=getComputedStyle(document.documentElement,'::view-transition-new(root)');
          framesSeen.push([Number(style.opacity),scrollY,style.animationPlayState]);
          requestAnimationFrame(sample);
        }).catch(()=>{});
      });
    """)
    page = visit(ctx)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(BASE+sub+"ep01.html")
    page.wait_for_selector("#articleBody")
    go_to(page,pct)
    page.wait_for_function("k=>!!localStorage.getItem(k)",arg=prefix+"mag-last-read-v2")
    saved = last(page,prefix)
    assert saved["epKey"]=="ep01" and saved["pct"]==pct,saved
    if sub:
        page.evaluate("localStorage.setItem('dr-study-scene','locker')")
    page.goto(BASE+"index.html")
    if narrow:
        page.set_viewport_size({"width":390,"height":844})
    page.wait_for_selector("#lastPlace")
    label = page.locator("#lastPlace").inner_text()
    assert ("1 章" if sub else "1 集") in label and f"{pct}%" in label,label
    assert page.locator("#browseBook").is_visible()
    assert page.evaluate("""()=>{
      const rect=id=>document.getElementById(id).getBoundingClientRect();
      return Math.abs(rect('shelfAction').x+rect('shelfAction').width/2-innerWidth/2)<2 &&
        rect('browseBook').right<=innerWidth && rect('shelfAction').right<rect('browseBook').x &&
        rect('shelfAction').bottom<document.querySelector('.is-active-book .book-img').getBoundingClientRect().top;
    }""")
    # No closing/opening of the cover when the book is already in progress.
    page.evaluate("""()=>{window.attemptedCover=false;
      new MutationObserver(()=>{if(bookOpenTheater.classList.contains('is-active'))sessionStorage.extraCover='1'})
       .observe(bookOpenTheater,{attributes:true,attributeFilter:['class']})}""")
    slow = narrow
    page.locator('#shelfAction').click()
    page.wait_for_url(BASE+sub+"ep01.html")
    page.wait_for_selector("#resumeToast.show")
    assert not page.evaluate("sessionStorage.extraCover")
    page.wait_for_timeout(770)
    assert not page.locator("html[data-resuming]").count()
    assert page.evaluate("resumeToastTop.offsetHeight<36 && resumeToast.scrollWidth<=innerWidth-16")
    y = page.evaluate("scrollY")
    if not narrow:
        assert abs(saved["scrollTop"]-y)<8,(y,saved)
    elif saved.get("block"):
        frac = page.evaluate("""b=>{const r=document.getElementById(b.id).getBoundingClientRect();
          return (document.documentElement.clientHeight*.28-r.top)/r.height}""",saved["block"])
        assert abs(frac-saved["block"]["fraction"])<.035,(frac,saved)
    elif saved.get("anchor"):
        mark = page.locator("mark[data-reader-anchor-hl]").first
        assert mark.is_visible() and -60<mark.bounding_box()["y"]<380
    else:
        raise AssertionError("missing prose or figure position")
    if narrow and browser.browser_type.name=="chromium":
        frames = page.evaluate("framesSeen")
        assert frames and any(row[2]=="paused" and row[0]==0 for row in frames),frames[:5]
        assert not any(opacity>.01 and y0==0 for opacity,y0,state in frames),frames[:6]
    assert last(page,prefix)["pct"]==pct and not errors,errors
    print("PASS",browser.browser_type.name,sub or "volume 1",pct,"reflow" if narrow else "near start",flush=True)
    ctx.close()


def other_tabs_and_links(browser):
    ctx = browser.new_context()
    ctx.route("**/*",serve)
    old, new = visit(ctx), visit(ctx)
    for index,(page,pct) in enumerate(((old,40),(new,65)),1):
        page.goto(BASE+f"ep0{index}.html")
        go_to(page,pct)
        page.wait_for_function("p=>JSON.parse(localStorage.getItem('mag-last-read-v2'))?.pct===p",arg=pct)
    newest = last(new)
    old.goto(BASE+"index.html")
    assert last(old)==newest
    old.goto(BASE+"ep01.html#sec-4")
    old.wait_for_function("scrollY>100")
    old.wait_for_timeout(1550)
    assert last(old)==newest
    old.keyboard.press("PageDown")
    old.wait_for_function("JSON.parse(localStorage.getItem('mag-last-read-v2')).epKey==='ep01'")
    print("PASS",browser.browser_type.name,"shared link, old tab and intentional scroll",flush=True)
    ctx.close()


if __name__=="__main__":
    with sync_playwright() as pw:
        for engine in (pw.chromium,pw.webkit,pw.firefox):
            browser=engine.launch(headless=True)
            for sample in [("",3,False), ("mizuhara/",2,False), ("",77,True), ("mizuhara/",44,True)]:
                resume(browser,*sample)
            other_tabs_and_links(browser)
            browser.close()
