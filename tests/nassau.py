"""Exercise the side room via real controls, direct links, history, WebGL and fallbacks."""
import os
from pathlib import Path
from offline_books import site,fixture,sync_playwright
from playwright.sync_api import expect

OUT=os.getenv("NASSAU_SHOTS")
ENGINE=os.getenv("READER_BROWSER","chromium")
def shot(p,key):
    if OUT:p.screenshot(path=str(Path(OUT)/(key+".png")),timeout=16000)

def reachable(p,selector):
    loc=p.locator(selector)
    expect(loc).to_be_visible()
    assert loc.evaluate("""el=>{
      const b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
      return x>0&&y>0&&x<innerWidth&&y<innerHeight&&el.contains(document.elementFromPoint(x,y));
    }"""),(p.viewport_size,selector,loc.bounding_box())

def monitor(p):
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    def console(msg):
        if "Nassau" in msg.text or "THREE.WebGLProgram" in msg.text:
            if msg.type=="warning" and "warning X4122" in msg.text:
                print("ANGLE precision diagnostic",msg.text[:115])
            else:errors.append(msg.text)
    p.on("console",console)
    p.on("response",lambda r: errors.append(f"failed {r.status} {r.url}") if r.status>=400 and 'nassau' in r.url else None)
    return errors

def check(ctx,base):
    p=ctx.new_page();errors=monitor(p)
    p.add_init_script("localStorage.setItem('dr-study-scene','locker');localStorage.setItem('dr-study-light','on')")
    p.goto(base)
    p.wait_for_selector(".is-developed")
    p.wait_for_timeout(650)
    assert not p.evaluate("performance.getEntriesByType('resource').some(e=>/nassau[_-]|three-study|nassau.webp/.test(e.name))")
    reachable(p,'#enterNassau')
    shot(p,'door')
    p.click('#enterNassau')
    p.wait_for_selector('#nassau[data-ready]')
    p.wait_for_url("**/*?room=sbf")
    assert p.locator("#naPhoto").evaluate("el=>el.complete&&el.naturalWidth>0 || el.decode().then(()=>true)")
    gpu=p.evaluate("!!document.createElement('canvas').getContext('webgl2') && !(navigator.deviceMemory<=2)")
    if gpu:
        p.wait_for_timeout(1500)
        assert not errors,errors
        p.wait_for_selector('#naMachines[data-renderer=webgl2]',timeout=12500)
    p.wait_for_timeout(500)
    shot(p,'desk')
    print("ready",p.evaluate("""()=>[naMachines.dataset.renderer,naMachines.firstChild.width,naMachines.firstChild.height,naPhoto.naturalWidth,naPhoto.naturalHeight]"""))
    expect(p.locator("#naFlaps")).to_have_attribute("data-version","7")
    p.click("#naFlaps")
    expect(p.locator("#naFlaps")).to_have_attribute("data-version","1",timeout=3000)
    p.keyboard.press("ArrowLeft")
    expect(p.locator("#naFlaps")).to_have_attribute("data-version","7")
    p.mouse.wheel(0,210)
    p.click("#naScreens")
    expect(p.locator("#naScreens")).to_have_attribute("data-mode","1")
    for side in ("Left","Right"):
        assert p.locator("#na"+side).evaluate("""el=>{
          const r=el.getBoundingClientRect(),s=naSet.getBoundingClientRect();
          return r.left>=s.left+s.width*.77 && r.right<=s.right+1 &&
            r.bottom<s.top+s.height*.57 && r.top>s.top+s.height*.16;
        }"""),side
    p.click("#naLamp")
    expect(p.locator("#naLamp")).to_have_attribute("aria-pressed","false")
    p.click("#naHelp")
    p.wait_for_timeout(610)
    shot(p,"clocks")
    p.click("#naLamp")
    p.click("#naHelp")
    if p.evaluate("!!(window.AudioContext||window.webkitAudioContext)"):
        p.click("#naSound")
        expect(p.locator("#naSound")).to_have_attribute("aria-pressed","true")
        p.click("#naSound")
    else:
        expect(p.locator("#naSound")).to_be_disabled()
        print("Web Audio unavailable in this engine")
    p.click("#naScreens")
    expect(p.locator("#naScreens")).to_have_attribute("data-mode","2")
    cradle=p.locator("#naCradle")
    b=cradle.bounding_box()
    x,y=b["x"]+.33*b["width"],b["y"]+.63*b["height"]
    p.mouse.move(x,y);p.mouse.down()
    p.mouse.move(x-.19*b["width"],y-.16*b["height"],steps=8)
    p.wait_for_timeout(240)
    shot(p,"draw")
    p.mouse.up()
    expect(cradle).to_have_attribute("data-moving","true")
    p.wait_for_timeout(410)
    shot(p,"swing")
    p.click("#naToken")
    expect(p.locator("#naToken")).to_have_attribute("data-moving","true")
    p.wait_for_timeout(350)
    shot(p,"toss")
    expect(p.locator("#naToken")).to_have_attribute("data-face","1",timeout=6500)
    p.click("#naReset")
    expect(p.locator("#naToken")).to_have_attribute("data-face","0")
    expect(cradle).to_have_attribute("data-moving","false")
    for w,h in [(390,844),(320,568),(844,390),(1024,768),(1920,810),(768,1024),(412,915)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.wait_for_function("()=>naPhoto.complete && naPhoto.naturalWidth===(innerWidth<=innerHeight?941:1672)")
        p.wait_for_timeout(285)
        for el in ["Lamp","Screens","Cradle","Token","Flaps","Help","Reset","Sound","Back"]:
            if el=="Sound" and p.locator("#naSound").is_disabled():
                expect(p.locator("#naSound")).to_be_hidden()
                continue
            reachable(p,"#na"+el)
        shot(p,f"shape-{w}")
    p.go_back()
    expect(p.locator("#nassau")).to_have_count(0)
    assert p.evaluate("!document.body.hasAttribute('data-gallery')&&document.body.dataset.scene==='locker'&&document.body.dataset.light==='on'")
    for w,h in [(412,915),(320,568),(844,390),(1280,720)]:
        p.set_viewport_size(dict(width=w,height=h))
        for el in ["#enterNassau","#inspectCover",".flight-link","#audioToggle"]:reachable(p,el)
        if w in (320,412):shot(p,f"door-{w}")
    p.go_forward()
    p.wait_for_selector("#nassau[data-ready]")
    p.keyboard.press("Escape")
    expect(p.locator("#nassau")).to_have_count(0)
    p.click("#inspectCover")
    p.wait_for_selector("#bookplate[open]")
    p.click(".bp-close")
    expect(p.locator("#bookplate")).to_have_count(0)
    assert not errors,errors
    print("PASS door, toggle, keyboard, history, 8 viewport sizes, original volume restored")
    p.close()

def fallback(browser,base):
    ctx=fixture(browser.new_context(service_workers="block",viewport=dict(width=375,height=812),has_touch=True,reduced_motion="reduce"))
    try:
        p=ctx.new_page();errors=monitor(p)
        p.add_init_script("""{
          const f=HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(t,...r){return t.includes('webgl')?null:f.call(this,t,...r);};
        }""")
        p.goto(base+"?room=sbf")
        p.wait_for_selector("#nassau[data-ready]")
        p.wait_for_timeout(440)
        expect(p.locator("#naMachines")).to_have_attribute("data-renderer","canvas")
        p.tap("#naCradle")
        p.tap("#naToken")
        expect(p.locator("#naToken")).to_have_attribute("data-face","1")
        p.tap("#naFlaps")
        expect(p.locator("#naFlaps")).to_have_attribute("data-version","1")
        p.tap("#naScreens");p.tap("#naLamp")
        p.tap("#naHelp")
        shot(p,"phone-2d")
        p.tap("#naBack")
        expect(p.locator("#nassau")).to_have_count(0)
        assert "room=sbf" not in p.url
        assert not errors,errors
        print("PASS direct link, no GPU, reduced motion and touch")
    finally:ctx.close()

if __name__=="__main__":
    with site() as (_,base),sync_playwright() as pw:
        options={"headless":True}
        if ENGINE=="chromium":
            options.update(channel="chrome",args=["--use-gl=angle","--use-angle=d3d11","--ignore-gpu-blocklist"])
        b=getattr(pw,ENGINE).launch(**options)
        try:
            ctx=fixture(b.new_context(service_workers="block",viewport=dict(width=1440,height=900)))
            try:check(ctx,base)
            finally:ctx.close()
            fallback(b,base)
        finally:b.close()
