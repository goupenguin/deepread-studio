"""Verify the original print, its tilt and the independent per-book page marker."""
import os
from pathlib import Path
from playwright.sync_api import expect
from offline_books import site, fixture, sync_playwright

OUT = os.environ.get("PLATE_SHOTS")
def shot(page, name):
    if OUT:
        page.screenshot(path=str(Path(OUT) / (name + ".png")), timeout=15000)

def usable(page, selector):
    el = page.locator(selector)
    expect(el).to_be_visible()
    assert el.evaluate("""el=>{
        const r=el.getBoundingClientRect();
        return r.left>=-1 && r.right<=innerWidth+1 && r.top>=-1 && r.bottom<=innerHeight+1 &&
          el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }"""), (selector, el.bounding_box(), page.viewport_size)

def check(ctx, base, sub):
    p=ctx.new_page()
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.on("console",lambda m:errors.append(m.text) if 'Cover depth unavailable' in m.text else None)
    tag="homeplate" if sub else "abyss"
    p.set_viewport_size(dict(width=1440,height=900))
    p.goto(base+"index.html")
    if sub:p.locator('.book-slot[data-idx="1"]').click()
    p.wait_for_function("v=>inspectCover.dataset.volume===v",arg="2" if sub else "1")
    usable(p,"#inspectCover")
    p.wait_for_timeout(460)
    shot(p,tag+"-room")
    p.click("#inspectCover")
    p.wait_for_selector("#bookplate[open]")
    p.wait_for_function("()=>document.querySelector('.bp-ink img').naturalWidth===1200")
    assert tag in p.locator(".bp-ink img").get_attribute("src")
    gl=p.evaluate("!!document.createElement('canvas').getContext('webgl2')")
    if gl: p.wait_for_selector(".bp-ready",timeout=12000)
    p.wait_for_timeout(200)
    card=p.locator(".bp-slab")
    box=card.bounding_box()
    p.mouse.move(box['x']+.28*box['width'], box['y']+.34*box['height'])
    p.wait_for_timeout(390)
    left=card.evaluate("el=>getComputedStyle(el).transform")
    shot(p,tag+"-left")
    p.mouse.move(box['x']+.78*box['width'],box['y']+.67*box['height'],steps=9)
    p.wait_for_timeout(400)
    shot(p,tag+"-right")
    assert left!=card.evaluate("el=>getComputedStyle(el).transform")
    p.click(".bp-flat")
    expect(p.locator(".bp-flat")).to_have_attribute("aria-pressed","true")
    expect(p.locator(".bp-ink canvas")).to_be_hidden()
    shot(p,tag+"-original")
    p.click(".bp-zoom")
    expect(p.locator(".bp-zoom")).to_have_attribute("aria-pressed","true")
    p.keyboard.press("Escape")
    expect(p.locator("#bookplate")).to_be_visible()
    p.click(".bp-flat")
    p.click(".bp-flip")
    expect(p.locator(".bp-back")).to_have_attribute("aria-hidden","false")
    p.wait_for_timeout(730)
    shot(p,tag+"-back")
    for w,h in ((390,844),(320,568),(844,390),(568,320),(1024,768)):
        p.set_viewport_size(dict(width=w,height=h))
        p.wait_for_timeout(100)
        for s in (".bp-close",".bp-zoom",".bp-flip",".bp-go"):usable(p,s)
        if w==390:shot(p,tag+"-phone-back")
    p.click(".bp-close")
    expect(p.locator("#bookplate")).to_have_count(0)
    assert not p.evaluate("document.body.hasAttribute('data-gallery')")
    p.set_viewport_size(dict(width=1366,height=810))
    p.goto(base+sub+"ep03.html")
    p.evaluate("""() => {
      const all=document.querySelectorAll('#articleBody > p');
      const para=all[Math.floor(all.length/2)];
      scrollBy({top:para.getBoundingClientRect().top-85,behavior:'instant'});
    }""")
    p.wait_for_timeout(390)
    p.evaluate("document.querySelector('[data-open-bookmarks]').click()")
    p.click("#inspectCover")
    p.click(".bp-pin")
    pin=p.evaluate("k=>JSON.parse(localStorage.getItem(k))","dr-cover-pin-b"+("2" if sub else "1"))
    assert pin["epKey"]=="ep03" and pin["anchor"]["txt"], pin
    expect(p.locator(".bp-place")).to_contain_text("第 3")
    p.click(".bp-close")
    p.locator("#bookmarksClose").click()
    p.evaluate("scrollTo({top:0,behavior:'instant'})")
    p.wait_for_timeout(550)
    p.set_viewport_size(dict(width=390,height=844))
    p.goto(base+"index.html")
    if sub and p.get_attribute("body","data-scene")!="locker":
        p.locator('.book-slot[data-idx="1"]').click()
    p.wait_for_function("v=>inspectCover.dataset.volume===v",arg="2" if sub else "1")
    p.wait_for_timeout(460)
    usable(p,"#inspectCover")
    shot(p,tag+"-phone-room")
    p.click("#inspectCover")
    p.wait_for_function("document.querySelector('.bp-ink img')?.naturalWidth===1200")
    p.wait_for_timeout(150)
    shot(p,tag+"-phone-front")
    p.click(".bp-flip")
    p.click(".bp-go")
    p.wait_for_url("**/ep03.html?bookmark=1")
    p.wait_for_selector("mark[data-reader-anchor-hl]",timeout=3000)
    hit=p.locator("mark[data-reader-anchor-hl]").first
    assert hit.inner_text().strip() in pin["anchor"]["txt"],(hit.inner_text(),pin)
    assert "?" not in p.url.split("?")[0] and pin["anchor"]["txt"] not in p.url
    assert not errors,errors
    print("PASS",tag,"WebGL2",gl,"both sides, modes, zoom, 6 sizes, return to pin",hit.bounding_box()['y'])
    p.close()

def fallback(browser, base):
    ctx=fixture(browser.new_context(reduced_motion="reduce",has_touch=True,service_workers="block",viewport={"width":375,"height":740}))
    try:
        p=ctx.new_page()
        p.add_init_script("""{
           const orig=HTMLCanvasElement.prototype.getContext;
           HTMLCanvasElement.prototype.getContext=function(t,...rest) {
             return t.startsWith("webgl") ? null : orig.call(this,t,...rest);
           }
        }""")
        p.goto(base+"index.html")
        p.locator("#inspectCover").tap()
        p.wait_for_function("document.querySelector('.bp-ink img')?.naturalWidth===1200")
        p.locator(".bp-flip").tap()
        p.locator(".bp-flip").tap()
        p.locator(".bp-zoom").tap()
        p.locator(".bp-close").tap()
        expect(p.locator("#bookplate")).to_have_count(0)
        p.locator('[data-idx="2"]').tap()
        expect(p.locator("#inspectCover")).to_be_hidden()
        print("PASS touch, reduced motion, no WebGL, sealed volumes")
    finally:ctx.close()

if __name__=="__main__":
    with site() as (_,base),sync_playwright() as pw:
        engine=os.getenv("READER_BROWSER","chromium")
        options={"headless":True}
        if engine=="chromium":options["args"]=["--enable-unsafe-swiftshader"]
        b=getattr(pw,engine).launch(**options)
        try:
            ctx=fixture(b.new_context(service_workers="block"))
            for sub in ("","mizuhara/"):check(ctx,base,sub)
            ctx.close()
            fallback(b,base)
        finally:b.close()
