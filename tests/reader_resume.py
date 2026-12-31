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


def observe_frames(ctx):
    ctx.add_init_script("""window.framesSeen=[];
      addEventListener('pagereveal',event=>{
        const fx=event.viewTransition;
        if (!fx) return;
        let finished=false;
        fx.finished.then(()=>finished=true);
        fx.ready.then(function sample(){
          if (finished) return;
          const style=getComputedStyle(document.documentElement,'::view-transition-new(root)');
          framesSeen.push([Number(style.opacity),scrollY,style.animationPlayState,
            document.readyState==="complete",Math.round(performance.now())]);
          requestAnimationFrame(sample);
        }).catch(()=>{});
      });
    """)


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
    observe_frames(ctx)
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
        assert not any(opacity>.01 and y0==0 for opacity,y0,*_ in frames),frames[:6]
    assert last(page,prefix)["pct"]==pct and not errors,errors
    print("PASS",browser.browser_type.name,sub or "volume 1",pct,"reflow" if narrow else "near start",flush=True)
    ctx.close()


def lookup_arrival(browser, sub):
    """Even with slow chapter scripts, the first visible frame must show the quote."""
    ctx = browser.new_context()
    observe_frames(ctx)
    errors = []

    def fixture(route):
        if route.request.url.endswith("/sandboxes.js"):
            time.sleep(.38)
        return serve(route)

    ctx.route("**/*", fixture)
    page = visit(ctx,390,844)
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(BASE+sub+"ep01.html")
    page.evaluate("""()=>{const list=document.querySelectorAll('#articleBody > p');
      list[Math.floor(list.length/2)].scrollIntoView({behavior:'instant',block:'center'})}""")
    prefix = "b2-" if sub else ""
    page.wait_for_function("k=>!!localStorage.getItem(k)",arg=prefix+"mag-last-read-v2")
    start = page.evaluate("scrollY")
    assert start>200
    page.evaluate("document.querySelector('.article-header [data-atlas]').click()")
    page.locator('#readerAtlas [data-all]').click()
    page.locator('.atlas-list button').nth(1).click()
    page.locator('#readerAtlas [data-source]').click()
    page.wait_for_url("**/ep02.html#*")
    page.wait_for_selector('.reader-return')
    page.wait_for_selector('#articleBody [data-reader-anchor-hl]')

    def check_frames():
        page.wait_for_timeout(420)
        position = page.evaluate("scrollY")
        assert position>100 and not page.locator("html[data-resuming]").count()
        if browser.browser_type.name=="chromium":
            seen = [y for alpha,y,*_ in page.evaluate("framesSeen") if alpha>.01]
            assert seen and all(abs(y-position)<8 for y in seen),(sub,page.url,position,seen)
        assert last(page,prefix)["epKey"]=="ep01"
        return position

    check_frames()
    page.locator(".reader-return button:first-of-type").click()
    page.wait_for_url("**/ep01.html")
    page.wait_for_function("scrollY>100 && !DeepReadJourney.looking()")
    end = check_frames()
    assert abs(start-end)<95 and not errors,(start,end,errors)
    print("PASS",browser.browser_type.name,sub or "volume 1","slow lookup and return",flush=True)
    ctx.close()


def lookup_reload(browser, sub):
    """Reloading an unconfirmed lookup must not move the saved bookmark."""
    ctx = browser.new_context()
    ctx.route("**/*", serve)
    page = visit(ctx, 390, 844)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    prefix = "b2-" if sub else ""
    try:
        page.goto(BASE+sub+"ep01.html")
        go_to(page, 32)
        page.wait_for_function("k=>JSON.parse(localStorage.getItem(k))?.pct>=30", arg=prefix+"mag-last-read-v2")
        start = page.evaluate("scrollY")
        original = last(page, prefix)
        page.evaluate("DeepReadJourney.open('ep02.html','private-test-phrase')")
        page.wait_for_url("**/ep02.html")
        page.wait_for_selector(".reader-return")
        assert "private-test-phrase" not in page.evaluate("JSON.stringify(history.state)+location.href")
        assert not page.evaluate("history.state.deepReadReturn.anchor")
        page.reload()
        page.wait_for_selector(".reader-return")
        page.keyboard.press("PageDown")
        go_to(page, 75)
        page.wait_for_timeout(1150)
        assert last(page, prefix) == original
        page.locator(".reader-return button").first.click()
        page.wait_for_url("**/ep01.html")
        page.wait_for_function("scrollY>100 && !DeepReadJourney.looking()")
        assert abs(page.evaluate("scrollY")-start)<95 and not errors, errors
        print("PASS", browser.browser_type.name, sub or "volume 1", "reload during lookup", flush=True)
    finally:
        ctx.close()


def slow_chapter(browser):
    """Reader setup cannot block a normal page turn or trap the user on failure."""
    ctx = browser.new_context()
    observe_frames(ctx)
    delay = 0
    def fixture(route):
        if delay and route.request.url.endswith("/sandboxes.js"):
            time.sleep(delay)
        return serve(route)
    ctx.route("**/*",fixture)
    page = visit(ctx,390,844)
    page.goto(BASE+"ep01.html")
    delay = .55
    page.locator('a[href="ep02.html"].hero-cta').first.click()
    page.wait_for_url("**/ep02.html")
    page.wait_for_timeout(420)
    ordinary = page.evaluate("framesSeen")
    assert ordinary and any(a>.01 and not complete for a,_,_,complete,_ in ordinary),ordinary[:6]
    assert not any(state=="paused" for _,_,state,*_ in ordinary)
    print("PASS first visit paints before chapter helpers arrive",flush=True)

    delay = 1.85
    page.evaluate("document.querySelector('.article-header [data-atlas]').click()")
    page.locator('#readerAtlas [data-all]').click()
    page.locator('.atlas-list button').nth(2).click()
    page.locator('#readerAtlas [data-source]').click()
    page.wait_for_url("**/ep03.html#*")
    page.wait_for_selector('.reader-return')
    page.wait_for_selector('#articleBody [data-reader-anchor-hl]')
    page.wait_for_timeout(410)
    delayed = page.evaluate("framesSeen")
    assert delayed and any(a>.01 and not complete for a,_,_,complete,_ in delayed),delayed[-5:]
    assert not any(a>.01 and y==0 for a,y,*_ in delayed),delayed[-5:]
    assert not page.locator("html[data-resuming]").count()
    assert page.evaluate("scrollY>100 && !DeepReadJourney.positioning()")
    print("PASS bounded wait and late quote",flush=True)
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
            for sub in ("","mizuhara/"):
                lookup_arrival(browser,sub)
                lookup_reload(browser,sub)
            if engine.name=="chromium":
                slow_chapter(browser)
            other_tabs_and_links(browser)
            browser.close()
