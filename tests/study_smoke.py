"""Run after build_site.py with Playwright + Chromium. No site or analytics requests."""
from pathlib import Path
from urllib.parse import unquote, urlsplit
from playwright.sync_api import sync_playwright

DOCS = Path(__file__).resolve().parents[1] / "docs"
BASE = "https://study.test/"
errors = []
assets = []


def serve(route):
    url = urlsplit(route.request.url)
    if url.netloc != "study.test":
        return route.abort()
    path = DOCS / unquote(url.path).lstrip("/")
    if path.is_file() and path.resolve().is_relative_to(DOCS):
        assets.append(path.name)
        return route.fulfill(path=path)
    errors.append("missing: " + url.path)
    return route.fulfill(status=404, body="")


def open_page(browser, *, direct_rain=False, **options):
    page = browser.new_page(**options)
    page.set_default_timeout(5500)
    page.route("**/*", serve)
    page.on("pageerror", lambda err: errors.append(str(err)))
    # Exercise the direct WebGL / 2D paths even on browsers with worker GL.
    # rain_worker.py checks the transferred canvas and its drawing loop.
    if direct_rain:
        page.add_init_script("HTMLCanvasElement.prototype.transferControlToOffscreen=undefined")
    page.add_init_script("""window.draws=0;
      const buffer=WebGLRenderingContext.prototype.bufferData;
      WebGLRenderingContext.prototype.bufferData=function(target,data,...rest){
        if(this.canvas.parentElement?.id==='rainGlCanvas'){
          let widest=0;
          for(let i=0;i<data.length;i+=8) if(data[i+7]===0) widest=Math.max(widest,2*data[i+2]);
          window.beadWidth=widest;
        }
        return buffer.call(this,target,data,...rest);
      };
      const draw=WebGLRenderingContext.prototype.drawArrays;
      WebGLRenderingContext.prototype.drawArrays=function(...args){
        if(this.canvas.parentElement?.id==='rainGlCanvas'||this.canvas.parentElement?.id==='readerAmbientRain') draws++;
        return draw.apply(this,args);
      };""")
    return page


def check_panes(p, inside, outside):
    """Probe the real clipping region before the next weather frame clears it."""
    pixels=p.evaluate("""({inside,outside})=>{
      const canvas=document.querySelector("#atmoCanvas canvas");
      const ctx=canvas.getContext("2d");
      const tall=document.body.dataset.format==="tall";
      const london=document.body.dataset.scene==="mayfair";
      const width=tall?1024:1344;
      const height=london?(tall?870:468):(tall?860:455);
      const w=canvas.width,h=canvas.height;
      ctx.save();
      ctx.setTransform(1,0,0,1,0,0);
      ctx.fillStyle="#00ff00";
      ctx.fillRect(0,0,w,h);
      ctx.restore();
      return [...inside,...outside].map(([x,y])=>
        ctx.getImageData(Math.floor(x*w/width),Math.floor(y*h/height),1,1).data[3]);
    }""",{"inside":inside,"outside":outside})
    assert pixels==[255]*len(inside)+[0]*len(outside),pixels


def weather(browser):
    p=open_page(browser,viewport={"width":1440,"height":810})
    p.goto(BASE+"index.html")
    p.wait_for_selector(".scene-bg.is-shown")
    for width, height, mayfair, manhattan in [
        (1440,810, ([(450,205),(1010,310)],[(270,370),(675,150),(146,185)]),
                   ([(515,201),(1200,189)],[(164,320),(361,221),(999,210)])),
        (390,844, ([(426,640),(774,390)],[(512,400),(195,815),(798,510)]),
                  ([(520,350),(928,800)],[(270,350),(155,786),(752,600)]))
    ]:
        p.set_viewport_size({"width":width,"height":height})
        for idx, room, samples in [(2,"Mayfair",mayfair),(3,"Manhattan",manhattan)]:
            p.locator(f".book-slot[data-idx='{idx}']").click()
            p.wait_for_selector(f"#bg{room}Warm.is-shown")
            p.wait_for_selector("#atmoCanvas canvas")
            check_panes(p,*samples)
    p.close()
    print("PASS weather stays behind the lamp, window frames and transom in both layouts")


def detail(browser):
    p=open_page(browser,viewport={"width":640,"height":860},device_scale_factor=2,
                is_mobile=True,has_touch=True)
    p.add_init_script("""Object.defineProperty(navigator,"deviceMemory",{value:8});
      // Pause a photo fade to inspect both layers and optionally hold a
      // completed worker result until the next room has been selected.
      const animate=Element.prototype.animate;
      Element.prototype.animate=function(...args) {
        const fx=animate.apply(this,args);
        if(this.matches(".scene-bg")){fx.pause();window.fade=fx}
        return fx;
      };
      window.Worker=class extends Worker {
        constructor(url,...args) {
          super(url,...args);
          if(String(url).endsWith("study-detail-worker.js")) {
            this.addEventListener("message",event=>{
              if(!window.holdDetail)return;
              event.stopImmediatePropagation();
              window.holdDetail=false;
              window.releaseDetail=()=>this.onmessage(event);
            });
          }
        }
      };""")
    p.goto(BASE+"index.html")
    p.wait_for_selector(".room-art canvas.detail")
    original=next(w for w in p.workers if w.url.endswith("study-detail-worker.js"))
    p.evaluate("""()=>{
      window.firstLayer=document.querySelector(".room-art canvas.detail");
      document.querySelector('[data-idx="1"]').click();
    }""")
    p.wait_for_selector("#bgGinzaWarm.is-shown")
    assert p.evaluate("""()=>firstLayer.isConnected && firstLayer.style.zIndex==='0' &&
        getComputedStyle(bgGinzaWarm).zIndex==='1' && bgTokyoWarm.classList.contains('is-under')""")
    p.evaluate("window.holdDetail=true;fade.finish()")
    p.wait_for_function("!!window.releaseDetail")
    assert p.locator("canvas.detail").count()==0
    p.evaluate("document.querySelector('[data-idx=\"2\"]').click()")
    p.wait_for_selector("#bgMayfairWarm.is-shown")
    p.evaluate("releaseDetail()")
    assert p.locator("canvas.detail").count()==0
    p.evaluate("fade.finish()")
    p.wait_for_selector(".room-art canvas.detail")
    assert p.evaluate("firstLayer.style.zIndex==='1' && parseFloat(firstLayer.style.top)===0")
    assert [w for w in p.workers if w.url.endswith("study-detail-worker.js")]==[original]
    for _ in range(60):
        if original not in p.workers: break
        p.wait_for_timeout(100)
    assert not any(w.url.endswith("study-detail-worker.js") for w in p.workers)
    p.close()
    print("PASS sharpened layer through a slow fade, stale photo rejection and worker exit")


def shelf(browser):
    p = open_page(browser, direct_rain=True, viewport={"width": 632, "height": 828}, device_scale_factor=2,
                  is_mobile=True, has_touch=True)
    p.goto(BASE + "index.html")
    p.wait_for_function("draws > 3")
    assert {name for name in assets if name.startswith("bg_")} == {"bg_tokyo_warm_tall.webp"}, assets
    assert p.locator(".book-slot").count() == 4
    for w, h in [(390,844),(632,828),(820,920),(1024,850),(844,390),(1440,810),
                 (320,700),(360,740),(680,680),(632,828)]:
        p.set_viewport_size({"width": w, "height": h})
        tall = w / h <= 1.6
        p.wait_for_function("""tall=>document.querySelector('.scene-bg.is-shown')?.src.includes('_tall')===tall
            &&document.body.dataset.format===(tall?'tall':'wide')""", arg=tall)
        p.wait_for_timeout(190)
        check = p.evaluate("""()=> {
          let rect=s=>document.querySelector(s).getBoundingClientRect();
          let c=document.querySelector('#rainGlCanvas canvas'), b=rect('.scene-bg.is-shown');
          let a=c.getBoundingClientRect(), title=rect('.study-title');
          const gl=c.getContext('webgl'), prog=gl.getParameter(gl.CURRENT_PROGRAM);
          const sim=gl.getUniform(prog,gl.getUniformLocation(prog,'viewport'));
          const die=b.width*(document.body.dataset.format==='tall'?28/1024:36/1344);
          const beacon=rect('.tower-beacon');
          const books=[...document.querySelectorAll('.book-slot')].map(el=>{
            const r=el.getBoundingClientRect();
            return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
              &&r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight;
          });
          return {books,sameWidth:Math.abs(a.width-b.width)<1,
            beadRatio:window.beadWidth*a.width/sim[0]/die,beaconRatio:beacon.width/die,
            edge:(a.bottom-b.top)/b.height, area:c.width*c.height,
            title:(title.top>=rect('.study-nav').bottom-1 || (innerHeight<=480&&title.top>0)) && title.bottom<rect('.hero-book[data-idx="0"]').top,
            bottom:rect('.study-base').bottom<=innerHeight+1,
            body:document.documentElement.scrollWidth<=innerWidth+1};
        }""")
        assert all(check["books"]) and all(check[k] for k in ("title","bottom","body","sameWidth")), (w,h,check)
        assert .06 < check["beadRatio"] < .23 and .23 < check["beaconRatio"] < .32, (w,h,check)
        assert abs(check["edge"] - (863/1536 if tall else 457/756)) < .002, check
        assert check["area"] < 632000, check

    # AAA lights-out transitions across all 4 books -> 4 distinct scenes
    p.locator("[data-idx='1']").tap()
    assert "02" in p.inner_text("#capNo")
    p.wait_for_selector("#bgGinzaWarm.is-shown")
    assert p.locator("#rainGlCanvas").is_hidden() and p.locator("#atmoCanvas").is_hidden()
    assert "CLUBHOUSE" in p.inner_text("#jstClock")

    p.locator("[data-idx='2']").tap()
    assert "03" in p.inner_text("#capNo")
    p.wait_for_selector("#bgMayfairWarm.is-shown")
    p.wait_for_function("!document.getElementById('atmoCanvas').hidden")
    assert p.locator("#rainGlCanvas").is_hidden() and "LONDON" in p.inner_text("#jstClock")
    # Second tap on an already-selected sealed book tests the wax seal toast
    p.locator("[data-idx='2']").tap()
    p.wait_for_selector("#studyToast.is-show")

    p.locator("[data-idx='3']").tap()
    assert "04" in p.inner_text("#capNo")
    p.wait_for_selector("#bgManhattanWarm.is-shown")
    p.wait_for_function("!document.getElementById('atmoCanvas').hidden")
    assert "NEW YORK" in p.inner_text("#jstClock")

    # Switching back to Book 01 restores Tokyo Winter Rain before opening
    p.locator("[data-idx='0']").tap()
    p.wait_for_selector("#bgTokyoWarm.is-shown")
    p.wait_for_function("!document.getElementById('rainGlCanvas').hidden")
    assert p.locator("#atmoCanvas").is_hidden() and "TOKYO" in p.inner_text("#jstClock")

    # Hold the next image decode, not the entire page, while changing shape.
    p.evaluate("""()=>{window.decodeImage=Image.prototype.decode;
      Image.prototype.decode=function(){return new Promise(resolve=>{
        window.finishExposure=()=>window.decodeImage.call(this).then(resolve);
      })}}""")
    p.set_viewport_size({"width":1180,"height":682})
    p.wait_for_function("!!window.finishExposure")
    assert p.evaluate("""()=>{const bg=document.querySelector('.is-shown');
      return Math.abs(bg.naturalWidth/bg.naturalHeight-bg.clientWidth/bg.clientHeight)<.01}""")
    p.evaluate("()=>{Image.prototype.decode=window.decodeImage;window.finishExposure()}")
    p.wait_for_function("document.querySelector('.room-art').dataset.plate==='wide'")
    p.set_viewport_size({"width":632,"height":828})
    p.wait_for_function("document.querySelector('.room-art').dataset.plate==='tall'")
    p.evaluate("""()=>{for(let i=0;i<6;i++){
        document.querySelector('[data-idx="1"]').click();
        if(document.body.dataset.light==='off')document.getElementById('hsLamp').click();
        document.querySelector('[data-idx="2"]').click();
        document.querySelector('[data-idx="3"]').click();
        document.querySelector('[data-idx="0"]').click();
        if(document.body.dataset.light==='on')document.getElementById('hsLamp').click();
    }}""")
    p.wait_for_selector("#bgTokyoNeon.is-shown")
    p.wait_for_function("!document.getElementById('rainGlCanvas').hidden")
    p.locator("#hsLamp").tap()
    p.wait_for_selector("#bgTokyoWarm.is-shown")
    p.locator("[data-idx='1']").tap()
    p.wait_for_selector("#bgGinzaWarm.is-shown")
    assert p.locator("#rainGlCanvas").is_hidden()
    count = p.evaluate("draws")
    p.wait_for_timeout(300)
    assert count == p.evaluate("draws")
    p.locator("#hsLockerLamp").tap()
    p.wait_for_selector("#bgGinzaDim.is-shown")
    p.locator("[data-idx='0']").tap()
    p.wait_for_selector("#bgTokyoNeon.is-shown")
    p.wait_for_function("n=>draws>n+2", arg=count)
    p.evaluate("""()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});
      document.dispatchEvent(new Event('visibilitychange'));}""")
    count = p.evaluate("draws")
    p.wait_for_timeout(290)
    assert count == p.evaluate("draws")
    p.evaluate("()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))}")
    p.wait_for_function("n=>draws>n+2", arg=count)
    p.emulate_media(reduced_motion="reduce")
    p.wait_for_selector("#rainGlCanvas", state="hidden")
    p.emulate_media(reduced_motion="no-preference")
    p.wait_for_selector("#rainGlCanvas canvas", state="visible")
    p.locator(".hero-book[data-idx='0']").tap()
    p.wait_for_url("**/bookshelf.html")
    assert p.evaluate("localStorage.getItem('dr-study-light')") == "off"
    p.close()
    print("PASS fold x10, delayed decode, four exposures, rapid switching, pause/resume, reduced motion, reading")


def fallbacks(browser):
    for mode in ["reduce", "save", "canvas", "loss"]:
        p = open_page(browser, direct_rain=True, viewport={"width":390,"height":844})
        if mode == "reduce":
            p.emulate_media(reduced_motion="reduce")
        if mode == "save":
            p.add_init_script("Object.defineProperty(navigator.connection,'saveData',{value:true})")
        if mode == "canvas":
            p.add_init_script("""const get=HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext=function(t,...args){
              return t.startsWith('webgl')?null:get.call(this,t,...args)};""")
        p.goto(BASE + "index.html")
        p.wait_for_selector("body.is-developed")
        if mode == "loss":
            p.wait_for_function("draws > 2")
            p.evaluate("""()=>{
              const gl=document.querySelector('#rainGlCanvas canvas').getContext('webgl');
              window.staleDraws=0;
              const draw=gl.drawArrays;
              gl.drawArrays=function(...args){staleDraws++;return draw.apply(this,args)};
              gl.getExtension('WEBGL_lose_context').loseContext();
            }""")
        if mode in ("loss","canvas"):
            p.wait_for_selector('#rainGlCanvas[data-renderer="canvas"] canvas')
            if mode=="loss":
                count=p.evaluate("staleDraws")
                p.wait_for_timeout(230)
                assert p.evaluate("staleDraws")==count, "detached WebGL loop is still drawing"
        else:
            assert p.locator("#rainGlCanvas canvas").count() == 0
        p.locator("#shelfAction").click()
        p.wait_for_url("**/bookshelf.html")
        p.close()
    print("PASS save-data, reduced motion, no WebGL, context loss, CTA")


def desk(browser):
    for width, height in [(1440,810),(632,828),(390,844)]:
        for scene in ("tokyo", "mayfair", "manhattan"):
            for light in ("on", "off"):
                p = open_page(browser, viewport={"width":width,"height":height}, device_scale_factor=2)
                p.add_init_script(f"""localStorage.setItem('dr-study-scene','{scene}');
                    localStorage.setItem('dr-study-light','{light}')""")
                p.goto(BASE+"index.html")
                p.wait_for_selector(".scene-bg.is-shown")
                p.wait_for_selector(".is-under",state="detached")
                # Tap centres measured in the photo, including the separate
                # loose chip / stack and both dice on the narrow touch layout.
                hit=p.evaluate("""()=>{
                    const photo=document.querySelector('.scene-bg.is-shown');
                    const b=photo.getBoundingClientRect(), tall=photo.naturalWidth===1024;
                    const sc=document.body.dataset.scene;
                    const table={
                      tokyo: tall?[[821,920],[860,985],[896,962],[907,996],[938,989]]:
                                  [[1072,534],[1124,621],[1170,585],[1183,633],[1223,624]],
                      manhattan: tall?[[817,918],[856,985],[891,959],[901,993],[932,986]]:
                                      [[1072,532],[1123,619],[1169,585],[1183,630],[1223,621]],
                      mayfair: tall?[[740,933],[805,998],[827,959],[861,986],[898,990]]:
                                    [[971,551],[1057,636],[1086,585],[1130,621],[1179,626]],
                      ginza: tall?[[747,967],[811,1028],[834,998],[866,1020],[900,1029]]:
                                  [[975,549],[1060,631],[1090,584],[1132,620],[1178,631]]
                    };
                    return table[sc].map(([x,y])=>document.elementFromPoint(
                      b.x+x*b.width/photo.naturalWidth,b.y+y*b.height/photo.naturalHeight
                    )?.closest('button')?.id);
                }""")
                assert hit==["hsWhisky","hsChips","hsChips","hsDice","hsDice"],(width,scene,light,hit)
                p.evaluate("hsWhisky.click(); hsChips.click()")
                expected_canvases = 3 if scene in ("mayfair", "manhattan") and width > 0 else 2
                assert p.locator(".room-art > canvas:not(.detail)").count()==2, (scene,light,width,errors)
                p.evaluate("hsWhisky.click()")
                assert p.locator(".whisky-motion").count() == 1
                p.emulate_media(reduced_motion="reduce")
                p.wait_for_selector(".whisky-motion",state="detached")
                p.close()
    print("PASS desk motion, repeated taps, reduced motion and exposure changes")


def play(browser):
    for w,h in [(1440,810),(390,844)]:
        p=open_page(browser,viewport={"width":w,"height":h},has_touch=w<500)
        p.goto(BASE+"index.html")
        p.wait_for_selector("#hsDice")
        p.evaluate("window.chipHits=0;hsChips.addEventListener('click',()=>chipHits++)")
        p.locator("#hsDice").click()
        p.wait_for_function("/[1-6] 和 [1-6]/.test(hsDice.getAttribute('aria-label'))")
        assert not p.evaluate("chipHits")
        cards=p.locator("#deskCards")
        cards.click()
        p.wait_for_selector("#squeezeTable[open]")
        assert p.locator(".covered").count()==2
        p.wait_for_timeout(550)
        wrap=p.locator("#squeezeWrap")
        lens=p.locator("#squeezeLens")
        box=wrap.bounding_box()
        x,y=box["x"]+.32*box["width"],box["y"]+.78*box["height"]
        start=lens.evaluate("c=>c.toDataURL()")
        p.mouse.move(x,y)
        p.mouse.down()
        p.mouse.move(x+box["width"]*.04,y-box["height"]*.24,steps=8)
        p.mouse.up()
        half=lens.evaluate("c=>c.toDataURL()")
        assert start!=half and not p.locator(".turned").count()
        p.keyboard.press("Escape")
        assert cards.get_attribute("aria-expanded")=="false"
        cards.click()
        assert half==lens.evaluate("c=>c.toDataURL()")
        if w<500:
            p.locator(".again").tap()
        else:
            p.locator(".again").click()
        p.wait_for_function("document.querySelectorAll('.turned').length===2")
        assert p.locator(".collect").is_hidden()
        p.emulate_media(reduced_motion="reduce")
        p.evaluate("for(let i=0;i<50;i++)document.querySelector('.again').click()")
        assert "52/52" in p.locator(".collect").inner_text()
        p.locator(".collect").click()
        labels=p.locator(".plates button:enabled").evaluate_all("els=>els.map(el=>el.getAttribute('aria-label'))")
        assert len(set(labels))==52
        p.locator(".plates button").first.click()
        p.wait_for_selector(".enlarged canvas")
        for _ in range(3):
            p.keyboard.press("Escape")
        p.wait_for_selector("#squeezeTable",state="hidden")
        p.emulate_media(reduced_motion="no-preference")
        p.evaluate("localStorage.setItem('dr-tokeru-plates-v1',JSON.stringify(Array.from({length:51},(_,i)=>i)))")
        p.reload()
        cards.click()
        if w<500:
            p.locator(".again").tap()
        else:
            p.locator(".again").click()
        p.wait_for_function("document.querySelectorAll('.turned').length===2")
        assert len(set(p.locator(".turned").evaluate_all("els=>els.map(el=>el.getAttribute('aria-label'))")))==2
        assert "52/52" in p.locator(".collect").inner_text()
        p.keyboard.press("Escape")
        # The actual desk tracks back from the hand. Measure the rotor
        # only after it is in the viewport at its resting coordinates.
        p.wait_for_function("""!document.body.classList.contains('is-hand-view') &&
          !stageWorld.classList.contains('is-returning')""", timeout=2300)
        assert p.locator(".hero-book[data-idx='0']").evaluate("""el=>{
            const b=el.getBoundingClientRect();
            return el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
        }""")
        wheel=p.locator("#deskWheel")
        r=wheel.bounding_box()
        x,y=r["x"]+.5*r["width"],r["y"]+.25*r["height"]
        p.mouse.move(x,y)
        p.mouse.down()
        assert wheel.evaluate("(e,[x,y])=>e.contains(document.elementFromPoint(x,y))",[x,y])
        p.mouse.move(x+.42*r["width"],y,steps=5)
        p.mouse.up()
        p.wait_for_selector("#deskWheel.stopped",timeout=8000)
        assert int(wheel.get_attribute("data-label").split()[-1]) in range(37)
        p.emulate_media(reduced_motion="reduce")
        wheel.click()
        assert "stopped" in wheel.get_attribute("class")
        p.close()
    print("PASS independent dice, card flips, book accessibility, wheel drag and tap")


def reader(browser):
    p = open_page(browser, direct_rain=True, viewport={"width":390, "height":844}, device_scale_factor=2)
    p.add_init_script("""localStorage.setItem('dr-study-scene','mayfair');
      localStorage.setItem('mag-ambient','rain');
      localStorage.setItem('mag-ambient-gen','warm-default')""")
    assets.clear()
    p.goto(BASE + "ep01.html")
    p.wait_for_timeout(350)
    assert not any(name.startswith('bg_') or name == 'rain-glass.js' for name in assets), assets
    assert p.locator("#readerAmbientRain canvas").count() == 0
    p.set_viewport_size({"width":1440, "height":900})
    p.wait_for_function("draws > 4")
    assert 'bg_tokyo_neon.jpg' in assets and 'bg_mayfair_dim.jpg' not in assets, assets
    p.evaluate("window.scrollTo(0,document.body.scrollHeight*.51)")
    p.wait_for_timeout(400)
    assert p.evaluate("""()=>{const frame=document.querySelector('.room-view').getBoundingClientRect();
      const rain=document.querySelector('#readerAmbientRain canvas').getBoundingClientRect();
      return Math.abs(frame.top-rain.top)<1 && Math.abs(frame.width-rain.width)<1
      && Math.abs(rain.height/frame.height-457/756)<.002
      && document.getElementById('roomPlate').style.getPropertyValue('--room-y').endsWith('%')
      && getComputedStyle(document.querySelector('.room-view')).backgroundImage.includes('neon')
      && document.elementFromPoint(innerWidth*.5,innerHeight*.5).closest('#articleBody')!==null}""")
    p.evaluate("window.scrollTo(0,0)")
    p.wait_for_timeout(350)
    p.locator("#desktopTopbar [data-open-aa]").click()
    p.locator('[data-set-ambient="pure"]').click()
    p.wait_for_selector("#readerAmbientRain", state="hidden")
    assert p.locator("html").get_attribute("data-ambient") == "pure"
    p.locator('[data-set-ambient="warm"]').click()
    assert p.locator("html").get_attribute("data-ambient") == "warm"
    assert p.evaluate("getComputedStyle(document.querySelector('.room-view')).backgroundImage.includes('mayfair')")
    p.locator('[data-set-ambient="rain"]').click()
    p.keyboard.press("Escape")
    p.wait_for_selector("#readerAmbientRain canvas")
    p.set_viewport_size({"width":632, "height":828})
    p.wait_for_function("document.getElementById('readerAmbientRain').hidden")
    count=p.evaluate("draws")
    p.wait_for_timeout(240)
    assert count == p.evaluate("draws")
    p.set_viewport_size({"width":1280, "height":720})
    p.wait_for_function("n=>draws > n+2",arg=count)
    p.close()
    print("PASS reader no mobile assets, scroll, themes, folding and resuming")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, args=["--enable-unsafe-swiftshader"])
        shelf(browser)
        weather(browser)
        detail(browser)
        fallbacks(browser)
        desk(browser)
        play(browser)
        reader(browser)
        browser.close()
    assert not errors, errors
