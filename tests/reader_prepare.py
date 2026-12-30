"""Exercise page preparation and activation locally, without external analytics."""
from scene_journey import BASE, serve, sync_playwright


def page_for(browser, errors):
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/*", serve)
    page.set_default_timeout(5000)
    return page


def intent(browser, errors):
    page = page_for(browser, errors)
    # DevTools can disable real speculation. Check what the site asks for,
    # independently of the browser's decision to load the destination.
    page.add_init_script("""{
      window.allowPrepare=true;
      HTMLScriptElement.supports=()=>allowPrepare;
      const connection={effectiveType:'4g',saveData:false};
      Object.defineProperties(navigator,{
        deviceMemory:{configurable:true,value:8,writable:true},
        connection:{value:connection},onLine:{value:true,writable:true}
      });
      window.targets=()=>Array.from(document.querySelectorAll('script[type=speculationrules]'),
        s=>JSON.parse(s.textContent).prerender[0].urls[0]);
    }""")
    page.goto(BASE + "index.html")
    page.wait_for_selector(".scene-bg.is-shown")
    assert page.evaluate("""()=>{
      shelfAction.click();
      const ready=targets();
      window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));
      return [ready,targets()];
    }""") == [[BASE + "bookshelf.html"], []]
    page.wait_for_timeout(710)
    assert page.url == BASE + "index.html"
    # GitHub Pages and an existing offline pack can serve different
    # generations of HTML and JS. The older helper only knew remember().
    assert page.evaluate("""()=>{
      window.StudyPassage={remember(){}};
      shelfAction.click();
      const open=bookOpenTheater.classList.contains('is-active');
      window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));
      return open && !bookOpenTheater.classList.contains('is-active');
    }""")
    for sub, contents, prefix in [("", "bookshelf.html", "mag-"),
                                  ("mizuhara/", "index.html", "b2-mag-")]:
        page.goto(BASE + sub + contents)
        page.evaluate("""()=>{
          const link=document.getElementById('heroPrimaryCta');
          window.hover=type=>link.dispatchEvent(new PointerEvent('pointerover',
            {bubbles:true,relatedTarget:window,pointerType:type}));
          window.leave=()=>link.dispatchEvent(new PointerEvent('pointerout',
            {bubbles:true,relatedTarget:window,pointerType:'mouse'}));
          hover('mouse');leave();hover('touch');
        }""")
        page.wait_for_timeout(180)
        assert not page.evaluate("targets()")
        page.evaluate("hover('mouse')")
        page.wait_for_function("targets().length===1")
        assert page.evaluate("targets()") == [BASE + sub + "ep01.html"]
        assert page.evaluate("""()=>{
          window.dispatchEvent(new StorageEvent('storage',{key:'mag-stat-clock-lock'}));
          const before=targets().length;
          leave();
          return [before,targets().length];
        }""") == [1, 0]
        page.locator("#heroPrimaryCta").focus()
        page.wait_for_function("targets().length===1")
        assert page.evaluate("""prefix=>{
          const check=href=>{StudyPassage.prepare(href);return targets().length;};
          window.dispatchEvent(new StorageEvent('storage',{key:prefix+'pos-ep01'}));
          const counts=[targets().length];
          for(const href of ['ep01.html#anchor','ep01.html?resume=1','https://other.test/ep02.html',
                              'index.html','../../ep03.html']) counts.push(check(href));
          for(const [obj,key,value] of [[navigator,'deviceMemory',4],[navigator,'onLine',false],
                [navigator.connection,'saveData',true],[navigator.connection,'effectiveType','3g'],
                [window,'allowPrepare',false]]){
            const old=obj[key];obj[key]=value;
            counts.push(check('ep02.html'));obj[key]=old;
          }
          localStorage.setItem(prefix+'pos-ep02','{}');
          localStorage.setItem(prefix+'last-read-v2',JSON.stringify({epKey:'ep03',pct:38}));
          counts.push(check('ep02.html'),check('ep03.html'));
          return counts.every(n=>n===0);
        }""", prefix)
        page.evaluate("""()=>{
          StudyPassage.prepare('ep04.html');
          StudyPassage.prepare('ep05.html');
        }""")
        assert page.evaluate("targets()") == [BASE + sub + "ep05.html"]
        page.evaluate("DeepReadJourney.open(location.pathname.split('/').pop())")
        assert not page.evaluate("targets()")
    page.close()
    print("PASS cover cancel, intent, single destination, resource limits, saved places and lookups",flush=True)


def activation(browser, errors, sub, prefix, sound):
    page = page_for(browser, errors)
    # Model an early pageshow and a change of opt-in in the still-active tab.
    page.add_init_script("""{
      window.preparing=true; window.clocks=0; window.audioStarts=0;
      Object.defineProperty(document,'prerendering',{get:()=>preparing});
      Object.defineProperty(window,'DeepReadClock',{set(api){api.start=()=>clocks++;this.clock=api},
        get(){return this.clock}});
      const Context=window.AudioContext;
      window.AudioContext=class extends Context{constructor(...args){super(...args);audioStarts++}};
      sessionStorage.setItem('dr-opted-sound','1');
    }""")
    page.goto(BASE + sub + "ep01.html")
    page.evaluate("scrollTo({top:700,behavior:'instant'})")
    page.wait_for_timeout(430)
    assert page.evaluate("[clocks,audioStarts,Object.keys(localStorage)]") == [0, 0, []]
    page.evaluate("""on=>{
      if(!on) sessionStorage.setItem('dr-opted-sound','0');
      preparing=false;
      document.dispatchEvent(new Event('prerenderingchange'));
    }""", sound)
    assert page.evaluate("[clocks,audioStarts]") == [1, int(sound)]
    assert page.evaluate("p=>!!localStorage.getItem(p+'diary-v1')", prefix)
    if not sub:
        assert page.evaluate("localStorage.getItem('mag-theme-gen')") == "night"
        assert page.evaluate("localStorage.getItem('mag-ambient-gen')") == "warm-default"
    page.evaluate("scrollTo({top:1200,behavior:'instant'})")
    page.wait_for_function("p=>!!localStorage.getItem(p+'pos-ep01')", arg=prefix)
    page.close()
    print("PASS activation only", prefix, "audio", sound,flush=True)


if __name__ == "__main__":
    with sync_playwright() as pw:
        app = pw.chromium.launch(headless=True)
        errors = []
        intent(app, errors)
        for folder, key in [("", "mag-"), ("mizuhara/", "b2-mag-")]:
            for enabled in (False, True):
                activation(app, errors, folder, key, enabled)
        assert not errors, errors
        app.close()
