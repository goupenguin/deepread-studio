"""No external traffic. Exercise the public study and cross-document navigation."""
import json
from pathlib import Path
from urllib.parse import urlsplit, unquote
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1] / "docs"
BASE = "https://shelf.test/deepread-studio/"


def serve(route):
    req = route.request
    if not req.url.startswith(BASE):
        return route.abort()
    rel = unquote(urlsplit(req.url[len(BASE):]).path)
    path = ROOT / (rel or "index.html")
    if not path.is_file():
        return route.fulfill(status=404, body="")
    route.fulfill(path=path)


def setup(browser, width=390, reduced=False):
    p = browser.new_page(viewport={"width":width,"height":844},has_touch=width<800,
                         reduced_motion="reduce" if reduced else "no-preference")
    p.route("**/*",serve)
    p.set_default_timeout(8500)
    p.add_init_script("""window.contact=[];window.fx=[];window.revealReady=[];
      Object.defineProperty(navigator,'vibrate',{value:ms=>contact.push(ms)});
      addEventListener('pagereveal',e=>{
        fx.push(!!e.viewTransition);
        if (e.viewTransition) revealReady.push(!!window.StudyPassage);
      });
      const decode=Image.prototype.decode;
      Image.prototype.decode=async function(){
        if(window.delayLocker&&/bg_locker.*warm/.test(this.src))await new Promise(done=>setTimeout(done,650));
        if(window.failMayfair&&/bg_mayfair/.test(this.src))throw Error('test unavailable');
        return decode.call(this);
      }""")
    p.goto(BASE+"index.html")
    p.wait_for_selector(".scene-bg.is-shown")
    return p


def settled(p,scene):
    p.wait_for_function("""scene=>document.body.dataset.scene===scene &&
       document.querySelectorAll('.scene-bg.is-shown').length===1 &&
       document.querySelector('.scene-bg.is-shown').naturalWidth>0 &&
       !document.querySelector('.is-under')""",arg=scene)


def archive(browser, errors):
    p=setup(browser)
    p.on('pageerror',lambda e:errors.append(str(e)))
    assert p.locator(".footlight-pod").count()==4
    p.locator("#deskPull").click()
    p.locator("#caseFile[open]").wait_for()
    p.keyboard.press("Escape")
    p.wait_for_function("document.activeElement.id==='deskPull'")
    p.locator("#deskCards").click()
    p.wait_for_selector("#squeezeTable[open]")
    if p.evaluate("!!(window.AudioContext || window.webkitAudioContext)"):
        p.wait_for_selector("#squeezeTable[open] #listenCue:not([hidden])")
        assert p.locator("#listenCue").is_enabled()
    else:
        assert p.locator("#audioToggle").is_disabled() and p.locator("#listenCue").is_hidden()
    assert p.evaluate('document.body.classList.contains("is-hand-view")')
    assert len(p.context.pages)==1
    p.locator('#squeezeTable .again').click()
    p.wait_for_selector("#squeezeTable .pair:not([hidden])")
    p.wait_for_function("localStorage.getItem('dr-tokeru-plates-v1')!==null")
    p.keyboard.press("Escape")
    p.wait_for_function('!document.body.classList.contains("is-hand-view")')
    p.wait_for_timeout(500)
    p.locator("#hsDice").click()
    p.wait_for_function("localStorage.getItem('dr-dice-v1')!==null")
    dice=p.evaluate("JSON.parse(localStorage.getItem('dr-dice-v1'))")
    assert 12 in p.evaluate("contact")
    assert len(dice)==2
    p.reload()
    p.wait_for_selector("#hsDice")
    assert " 和 ".join(str(d["value"]) for d in dice) in p.locator("#hsDice").get_attribute("aria-label")
    assert len(p.evaluate("JSON.parse(localStorage.getItem('dr-tokeru-plates-v1'))"))==2
    p.locator(".book-slot[data-idx='1']").click()
    settled(p,"locker")
    p.locator("#lockerCoin").click()
    p.wait_for_function("localStorage.getItem('dr-coin-v1')!==null")
    assert 10 in p.evaluate("contact")
    assert p.locator("#listenCue").is_hidden()
    p.locator("#hsLockerLamp").click()
    p.wait_for_function("document.body.dataset.light==='off' && !!document.querySelector('#bgGinzaDim.is-shown')")
    assert p.locator("#hsLockerLamp").get_attribute("aria-pressed")=="false"
    # Simulate the reduced workload used after a slow run of frames. An
    # unblended, opaque illumination map would replace the entire illustration.
    for light_render in (True, False):
        assert p.evaluate("""on=>{
          document.body.toggleAttribute('data-light-render',on);
          const books=[...document.querySelectorAll('.book-slot')];
          return books.length===4 && books.every(b=>{
            const layer=sel=>getComputedStyle(b.querySelector(sel)).mixBlendMode;
            return b.querySelector('img.book-img').naturalWidth>0 &&
              layer('.book-light-shade')==='multiply' && layer('.book-light-wash')==='soft-light';
          });
        }""",light_render)
    p.locator("#openCaseFile").click()
    p.locator('#caseFile a[href*="daio-loans"]').click()
    p.wait_for_selector("#daio-loans[open]")
    print('PASS physical drawer, deck, cue, two persists, impacts, locker lamp, filing',flush=True)
    p.close()


def stop_hand(browser, errors):
    p=setup(browser)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.locator('#deskCards').click()
    wrap=p.locator('#squeezeWrap')
    lens=p.locator('#squeezeLens')
    wrap.wait_for()
    p.wait_for_timeout(460)
    start=lens.evaluate("el=>el.toDataURL()")
    wrap.press("ArrowUp")
    assert start!=lens.evaluate("el=>el.toDataURL()")
    wrap.press("ArrowDown")
    assert start==lens.evaluate("el=>el.toDataURL()")
    wrap.press("Enter")
    angle=lens.evaluate("el=>el.toDataURL()")
    assert angle!=start and p.locator('.pair').is_hidden()
    # Closing during auto-reveal must not credit hidden cards, or allow
    # the old animation to complete after the other deck has opened.
    p.evaluate("""()=>{
        document.querySelector('#squeezeTable .again').click();
        document.querySelector('#squeezeTable .putaway').click();
        deskCards.click();
    }""")
    p.wait_for_timeout(600)
    assert p.locator("body.is-hand-view").count()==1
    assert not p.evaluate("localStorage.getItem('dr-tokeru-plates-v1')")
    assert angle==lens.evaluate("el=>el.toDataURL()") and p.locator('.pair').is_hidden()
    p.evaluate("""()=>{
        document.querySelector('#squeezeTable .again').click();
        document.querySelector('#squeezeTable .putaway').click();
        window.StudyCardPeek.openDeck('locker');
    }""")
    p.wait_for_timeout(600)
    assert p.locator('.pair').is_hidden()
    assert not p.evaluate("localStorage.getItem('dr-locker-dossier-v1')")
    assert not p.evaluate("localStorage.getItem('dr-tokeru-plates-v1')")
    p.keyboard.press('Escape')
    p.wait_for_selector('#squeezeTable',state='hidden')
    p.wait_for_function("!stageWorld.classList.contains('is-returning') && !document.body.classList.contains('is-hand-view')")
    p.locator('#deskCards').click()
    assert lens.evaluate("el=>el.toDataURL()")==angle
    wrap.press('Space')
    assert 8 in p.evaluate("contact")
    wrap.press('Space')
    assert p.locator(".pair").is_hidden()
    wrap.press('Space')
    p.locator('.pair').wait_for()
    assert len(p.evaluate("JSON.parse(localStorage.getItem('dr-tokeru-plates-v1'))"))==2
    assert p.locator('.turned canvas').count()==2
    p.close()
    print("PASS interrupt reveal, reopen, switch deck, keyboard and contact",flush=True)


def journey(browser, errors, reduced):
    p=setup(browser,width=1280 if not reduced else 390,reduced=reduced)
    p.on('pageerror',lambda e:errors.append(str(e)))
    if not reduced:
        p.evaluate("delayLocker=true;document.querySelector('[data-idx=\"1\"]').click()")
        p.wait_for_timeout(100)
        assert p.locator(".scene-bg.is-shown").get_attribute("id")=="bgTokyoWarm"
        p.evaluate("document.querySelector('[data-idx=\"3\"]').click()")
        settled(p,"manhattan")
        p.wait_for_timeout(720)
        assert p.evaluate('document.body.dataset.scene')=="manhattan"
        p.evaluate("delayLocker=false;failMayfair=true;document.querySelector('[data-idx=\"2\"]').click()")
        p.wait_for_function("document.querySelector('.is-active-book').dataset.idx==='3'")
        assert p.locator(".scene-bg.is-shown").get_attribute("id")=="bgManhattanWarm"
        p.evaluate("failMayfair=false")
    p.evaluate("""()=>{ for(const i of [3,1,0,2,1])document.querySelector('[data-idx="'+i+'"]').click(); }""")
    settled(p,'locker')
    assert "本垒失守" in p.locator('#capTitle').inner_text()
    if not reduced:
        # Capture the clicked rectangle before hover lifts off. The board
        # must start there, while the spine and bookmark remain on the block.
        assert p.evaluate("""()=>{
          const jacket=document.querySelector('.is-active-book .book-img');
          const from=jacket.getBoundingClientRect();
          shelfAction.click();
          const moves=bookOpenTheater.getAnimations({subtree:true});
          moves.forEach(a=>{if(!(a instanceof CSSTransition)){a.pause();a.currentTime=0}});
          const start=flyleafCoverImg.getBoundingClientRect();
          return ['x','y','width','height'].every(k=>Math.abs(start[k]-from[k])<1)
            && document.querySelector('.open-book-edge').src===jacket.src;
        }""")
        p.wait_for_selector("#bookOpenTheater.is-active")
        p.keyboard.press('Escape')
        p.wait_for_timeout(680)
        assert p.url==BASE+"index.html" and not p.locator("body.is-unbinding").count()
    p.locator("#shelfAction").click()
    p.wait_for_url(BASE+"mizuhara/index.html")
    p.go_back()
    p.wait_for_url(BASE+'index.html')
    settled(p,'locker')
    assert not p.locator("body.is-unbinding").count()
    p.evaluate("localStorage.setItem('mag-last-read-v2',JSON.stringify({epKey:'ep02',pct:46}))")
    p.locator('.book-slot[data-idx="0"]').click()
    settled(p,'tokyo')
    assert p.locator('#browseBook').is_visible()
    assert p.locator('#shelfAction').get_attribute("href")=="ep02.html"
    p.locator('#shelfAction').click()
    p.wait_for_url(BASE+'ep02.html')
    p.locator('a[href="ep03.html"].hero-cta').first.click()
    p.wait_for_url(BASE+'ep03.html')
    p.wait_for_timeout(490)
    assert not p.locator('.page-turn-curtain').count()
    if p.evaluate("HTMLScriptElement.supports?.('module') && 'blocking' in HTMLScriptElement.prototype"):
        assert all(p.evaluate("revealReady")), "transition code arrived after first paint"
    if browser.browser_type.name=="chromium" and not reduced:
        assert p.evaluate("fx.includes(true)"), "no native transition on chapter change"
    assert len(p.context.pages)==1
    if reduced:
        assert not p.evaluate('document.querySelector("html").hasAttribute("data-plain-arrival")')
    print('PASS selection, navigation, back, chapters, reduced=',reduced, 'native reveal',p.evaluate('fx'),flush=True)
    p.close()


def slow_return(browser):
    for width in (390,1440):
        p=browser.new_page(viewport={"width":width,"height":844})
        p.route("**/*",serve)
        p.add_init_script("""const decodeImage=Image.prototype.decode;
          Image.prototype.decode=async function(){
            if (this.src.includes("bg_tokyo_warm")) await new Promise(r=>setTimeout(r,660));
            return decodeImage.call(this);
          };
          window.arrivals=[];
          addEventListener("pagereveal",e=>{
            const fx=e.viewTransition;
            if (!fx || !document.body.dataset.scene) return;
            let finished=false;
            fx.finished.then(()=>finished=true);
            fx.ready.then(function measure(){
              if(finished) return;
              const style=getComputedStyle(document.documentElement,'::view-transition-new(root)');
              arrivals.push([Number(style.opacity),!!document.querySelector('.scene-bg.is-shown')?.naturalWidth]);
              requestAnimationFrame(measure);
            }).catch(()=>{});
          });
        """)
        p.goto(BASE+"ep03.html")
        p.locator('a[href="index.html"]').first.evaluate("link=>link.click()")
        p.wait_for_url(BASE+"index.html")
        p.wait_for_selector(".scene-bg.is-shown")
        p.wait_for_timeout(450)
        samples=p.evaluate("arrivals")
        assert any(visible>.02 and loaded for visible,loaded in samples),samples
        assert not any(visible>.02 and not loaded for visible,loaded in samples),samples
        assert not p.locator("html[data-resuming]").count()
        p.close()
        print("PASS slow return without empty background",width,flush=True)


if __name__=="__main__":
    with sync_playwright() as pw:
        for engine in (pw.chromium,pw.webkit):
            b=engine.launch(headless=True)
            errors=[]
            print(engine.name,flush=True)
            archive(b,errors)
            stop_hand(b,errors)
            for reduced in (False,True):
                journey(b,errors,reduced)
            if engine.name=="chromium":
                slow_return(b)
            assert not errors,errors
            b.close()
