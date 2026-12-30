"""Exercise the public manuscripts, including ranges, saved settings, and bookmarks."""
from scene_journey import BASE, serve, sync_playwright


def open_reader(browser, width):
    p = browser.new_page(viewport={"width":width, "height":760}, has_touch=width < 800)
    p.route("**/*",serve)
    p.set_default_timeout(7500)
    p.set_default_navigation_timeout(18000)
    return p


def audit(browser):
    total = [0,0]
    for book, count in enumerate([24,8]):
        for ep in range(1,count+1):
            path = ("mizuhara/" if book else "") + f"ep{ep:02}.html"
            # Direct entry in isolation so the previous chapter cannot preload this one.
            p = open_reader(browser,1280)
            p.goto(BASE+path,wait_until="domcontentloaded")
            p.wait_for_selector("#articleBody .tri-amt",state="attached")
            info = p.evaluate("""() => {
              const nodes = [...document.querySelectorAll('#articleBody .tri-amt')];
              const fail = nodes.filter(e => !e.matches('[role=button][tabindex="0"]') ||
                !e.dataset.jpy.endsWith("日元") || !e.dataset.usd.endsWith("美元") ||
                !e.dataset.cny.endsWith("人民币") ||
                !!e.closest('button, a, pre, code, .brain-ppt-lab, .sandbox-card') ||
                getComputedStyle(e.querySelector('.amt-sub')).display !== "none" ||
                !!e.closest('p')?.textContent.includes('1 美元 = 150 日元') ||
                e.querySelector('.amt-main').textContent !== e.dataset[document.documentElement.dataset.currency.toLowerCase()]);
              const links = [...document.querySelectorAll('a.ep-lab-link')];
              return [nodes.length,fail.map(x=>x.title),document.querySelectorAll('[data-cycle-currency]').length,
                links.every(l=>document.getElementById(l.hash.slice(1))!==null),
                document.querySelectorAll('[data-set-currency]').length];
            }""")
            assert info[0] and info[1:] == [[],0,True,3], (path,info)
            total[book] += info[0]
            p.close()
    print("PASS all chapters, complete conversions",total,flush=True)


def check(browser,width):
    p = open_reader(browser,width)
    errors=[]
    p.on("pageerror",lambda err:errors.append(str(err)))
    is_mobile = width < 800
    p.goto(BASE+"ep01.html")
    p.wait_for_selector("#articleBody .tri-amt")
    assert p.locator("html").get_attribute("data-font") == "serif"
    assert p.locator("#desktopPct").inner_text() == ""
    assert p.locator("[data-bm-count]:visible").count() == 0
    assert p.locator("[data-cycle-currency]").count() == 0
    if is_mobile:
        assert p.locator("#mobileBottomBar").inner_text().count("目录") == 1
    aa = p.locator(("#mobileBar" if is_mobile else "#desktopTopbar")+" [data-open-aa]")
    aa.click()
    p.locator('[data-set-font="sans"]').click()
    p.locator('[data-set-theme="light"]').click()
    p.locator('[data-set-size="21"]').click()
    p.locator('[data-set-ambient="pure"]').click()
    assert p.locator("#readerAudioToggle").is_visible()
    assert p.locator("#aaPanel").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    p.keyboard.press("Escape")
    a = p.locator('.tri-amt[data-jpy="20 亿日元"]').first
    assert a.locator(".amt-main").inner_text() == "20 亿日元"
    assert p.locator('.tri-amt[data-jpy="约 780 万日元"]').first.locator("..").inner_text().startswith("10 万新币")
    a.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
    p.wait_for_timeout(270)
    y = a.bounding_box()["y"]
    if is_mobile:
        a.tap()
    else:
        a.click()
    assert a.locator(".amt-main").inner_text() == "2500 万美元"
    assert abs(a.bounding_box()["y"]-y)<2,(width,y,a.bounding_box())
    assert p.locator('#currencyPop.show').inner_text().endswith("1.7 亿人民币")
    pos=p.locator("#currencyPop").bounding_box()
    assert pos["x"]>=0 and pos["x"]+pos["width"]<=width+1,pos
    a.press("Space")
    assert a.locator(".amt-main").inner_text() == "1.7 亿人民币"
    a.press("Enter")
    assert a.locator(".amt-main").inner_text() == "20 亿日元"
    # Selection on the amount must not accidentally activate the switch.
    a.evaluate("""el=>{
        const sel = getSelection(), r = document.createRange();
        r.selectNodeContents(el.querySelector('.amt-main')); sel.removeAllRanges(); sel.addRange(r);
        el.dispatchEvent(new MouseEvent('click',{detail:1,bubbles:true,cancelable:true}));
        sel.removeAllRanges();
    }""")
    assert p.locator("html").get_attribute("data-currency")=="JPY"
    a.press("Enter")
    assert p.locator('[data-set-currency="USD"]').get_attribute("aria-pressed") == "true"
    p.goto(BASE+"ep02.html")
    assert p.locator("html").get_attribute("data-font")=="sans"
    assert p.locator("html").get_attribute("data-theme")=="light"
    assert p.locator("html").get_attribute("data-currency")=="USD"
    a=p.locator('.tri-amt[data-jpy="30 万到 40 万日元"]').first
    assert a.locator(".amt-main").inner_text()=="3750 到 5000 美元"
    assert "30 万到" not in a.locator("..").inner_text()
    a.press("Enter")
    assert a.locator(".amt-main").inner_text()=="2.55 万到 3.4 万人民币"
    assert p.evaluate("localStorage.getItem('mag-currency')")=="CNY"
    p.goto(BASE+"mizuhara/ep07.html")
    a=p.locator('.tri-amt[data-usd="950 万至 2,500 万美元"]').first
    assert a.locator(".amt-main").inner_text()=="950 万至 2,500 万美元"
    a.press("Enter")
    assert "6,840 万至 1.8 亿元人民币" in a.locator(".amt-main").inner_text()
    a.press("Enter")
    assert "14.25 亿至 37.5 亿日元" in a.locator(".amt-main").inner_text()
    assert p.evaluate("localStorage.getItem('b2-mag-currency')")=="JPY"
    assert p.evaluate("localStorage.getItem('mag-currency')")=="CNY"
    p.goto(BASE+"ep13.html")
    a=p.locator("#articleBody p .tri-amt").last
    a.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
    p.wait_for_timeout(250)
    y=a.bounding_box()["y"]
    a.click()
    assert abs(a.bounding_box()["y"]-y)<2,(width,y,a.bounding_box())
    assert p.locator("#desktopPct").inner_text() not in ("","0%")
    assert not errors,errors
    print("PASS",width,"touch, keyboard, retained position, fonts, range and book preferences",flush=True)
    p.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        for engine in (pw.chromium,pw.webkit,pw.firefox):
            b=engine.launch(headless=True)
            print(engine.name,flush=True)
            if engine.name=="chromium":
                audit(b)
            for width in ([320,390,1366] if engine.name=="chromium" else [390,1366]):
                check(b,width)
            b.close()
