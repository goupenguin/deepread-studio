"""Exercise the actual rain worker, blocked workers, and late texture delivery."""
from urllib.parse import urlsplit

from study_smoke import BASE, DOCS, errors, open_page, sync_playwright


# This runs only in the intercepted worker, not in the published script.
PROBE = """if (typeof document==="undefined") {
  const gl=WebGLRenderingContext.prototype;
  const draw=gl.drawArrays, buffer=gl.bufferData, texture=gl.texImage2D;
  self.probe={draws:0, uploads:0};
  gl.texImage2D=function(...args) {
    const image=args.at(-1);
    probe.texture=[image.width,image.height];
    probe.uploads++;
    return texture.apply(this,args);
  };
  gl.bufferData=function(target,points,...args) {
    let largest=0;
    for(let i=0;i<points.length;i+=8) {
      if(points[i+7]===0)largest=Math.max(largest,2*points[i+2]);
    }
    probe.bead=largest;
    return buffer.call(this,target,points,...args);
  };
  gl.drawArrays=function(...args) {
    self.rainContext=this;
    probe.draws++;
    probe.size=[this.canvas.width,this.canvas.height];
    return draw.apply(this,args);
  };
  self.sample=()=>{
    const ctx=self.rainContext, prog=ctx.getParameter(ctx.CURRENT_PROGRAM);
    const sim=ctx.getUniform(prog,ctx.getUniformLocation(prog,'viewport'));
    return {...probe,simWidth:sim[0],error:ctx.getError()};
  };
}
"""


def open_worker(browser, path="index.html"):
    p=open_page(browser,viewport={"width":1440,"height":810})
    p.add_init_script("""localStorage.setItem('mag-ambient-gen','warm-default');
      for(const prefix of ["","b2-"]) localStorage.setItem(prefix+"mag-ambient","rain");""")

    def instrument(route):
        url=urlsplit(route.request.url)
        assert url.netloc=="study.test" and url.path in ("/rain-glass.js","/mizuhara/rain-glass.js")
        source=(DOCS/url.path[1:]).read_text(encoding="utf-8")
        route.fulfill(body=PROBE+source,content_type="text/javascript")

    p.route("**/rain-glass.js",instrument)
    with p.expect_worker(predicate=lambda w:w.url.endswith("/rain-glass.js")) as event:
        p.goto(BASE+path)
    p.wait_for_selector('[data-renderer="webgl"] canvas')
    w=event.value
    w.evaluate("""async()=>{
        const until=performance.now()+4000;
        while(probe.draws<2 && performance.now()<until)await new Promise(r=>setTimeout(r,20));
        if(probe.draws<2)throw Error("Rain worker did not draw");
    }""")
    return p,w


def sample(w):
    result=w.evaluate("sample()")
    assert result["error"]==0 and result["simWidth"]==1344,result
    return result


def check_pause(p,w):
    p.wait_for_timeout(120)
    count=w.evaluate("probe.draws")
    p.wait_for_timeout(180)
    assert w.evaluate("probe.draws")==count
    return count


def study(browser):
    p,w=open_worker(browser)
    first=sample(w)
    assert first["uploads"]==1 and first["texture"]==[1344,756],first
    for width,height in [(1260,720),(390,844),(820,960),(1440,810)]:
        p.set_viewport_size({"width":width,"height":height})
        tall=width/height<=1.6
        p.wait_for_function("x=>document.body.dataset.format===x && !rainGlCanvas.hidden",
                            arg="tall" if tall else "wide")
        p.wait_for_timeout(230)
        row=sample(w)
        assert row["texture"]==([1024,1536] if tall else [1344,756]),row
        die=28/1024 if tall else 36/1344
        assert .055 < row["bead"]/row["simWidth"]/die < .24,row
        actual=p.locator("#rainGlCanvas canvas").evaluate("el=>[el.width,el.height]")
        assert actual==row["size"],(actual,row)
    assert row["uploads"]==3,row
    p.evaluate("""()=>{
      window.flicker=0;
      new MutationObserver(entries=>window.flicker+=entries.length)
        .observe(rainGlCanvas,{attributes:true,attributeFilter:["hidden"]});
    }""")
    p.set_viewport_size({"width":1380,"height":790})
    p.wait_for_timeout(120)
    assert p.evaluate("flicker")==0
    # A delayed lamp bitmap must not put Tokyo rain on the clubhouse glass.
    p.evaluate("""()=>{
      const make=createImageBitmap;
      window.createImageBitmap=(image,...args)=>{
        if(image.src?.includes('tokyo_neon'))
          return new Promise(resolve=>window.finishBitmap=()=>resolve(make(image,...args)));
        return make(image,...args);
      };
      hsLamp.click();
    }""")
    p.wait_for_function("!!window.finishBitmap")
    assert p.locator("#rainGlCanvas canvas").is_visible()
    p.locator('[data-idx="1"]').click()
    p.wait_for_selector("#bgGinzaDim.is-shown")
    p.evaluate("finishBitmap()")
    count=check_pause(p,w)
    assert p.locator("#rainGlCanvas").is_hidden() and sample(w)["uploads"]==3
    p.locator("#hsLockerLamp").click()
    p.wait_for_selector("#bgGinzaWarm.is-shown")
    p.locator('[data-idx="0"]').click()
    p.wait_for_selector("#rainGlCanvas canvas")
    p.wait_for_timeout(230)
    assert sample(w)["draws"]>count
    p.emulate_media(reduced_motion="reduce")
    p.wait_for_selector("#rainGlCanvas",state="hidden")
    count=check_pause(p,w)
    p.emulate_media(reduced_motion="no-preference")
    p.wait_for_selector("#rainGlCanvas canvas")
    p.wait_for_timeout(230)
    assert sample(w)["draws"]>count
    w.evaluate("rainContext.getExtension('WEBGL_lose_context').loseContext()")
    p.wait_for_selector('#rainGlCanvas[data-renderer="canvas"] canvas')
    p.close()
    print("PASS rain worker, both plates, delayed upload, pause, resume, GPU loss",flush=True)


def fold_in_flight(browser):
    p,w=open_worker(browser)
    p.evaluate("""()=>{
      const make=createImageBitmap;
      window.createImageBitmap=(image,...args)=>{
        if(image.src?.includes('warm_tall'))
          return new Promise(resolve=>window.finishFold=()=>resolve(make(image,...args)));
        return make(image,...args);
      };
    }""")
    p.set_viewport_size({"width":390,"height":844})
    p.wait_for_function("!!window.finishFold")
    assert p.locator("#rainGlCanvas").is_hidden(), "wide texture stretched over tall photograph"
    p.evaluate("finishFold()")
    p.wait_for_selector("#rainGlCanvas canvas")
    p.wait_for_timeout(120)
    assert sample(w)["texture"]==[1024,1536]
    p.close()
    print("PASS old drops stay hidden while the other aspect ratio is pending",flush=True)


def readers(browser):
    for path in ("ep01.html","mizuhara/ep01.html"):
        p,w=open_worker(browser,path)
        assert sample(w)["texture"]==[1344,756]
        p.set_viewport_size({"width":390,"height":844})
        p.wait_for_selector("#readerAmbientRain",state="hidden")
        count=check_pause(p,w)
        p.set_viewport_size({"width":1280,"height":720})
        p.wait_for_selector("#readerAmbientRain canvas")
        p.wait_for_timeout(300)
        assert sample(w)["draws"]>count and sample(w)["uploads"]==1
        p.close()
    print("PASS both readers pause offscreen rain at phone width and reuse the texture",flush=True)


def blocked(browser):
    p=open_page(browser,viewport={"width":390,"height":844})
    p.add_init_script("""const Original=Worker;
        window.Worker=class extends Original {
            constructor(src,...args) {
                if(String(src).endsWith('rain-glass.js'))throw Error('Worker blocked');
                super(src,...args);
            }
        };""")
    p.goto(BASE+"index.html")
    p.wait_for_selector('#rainGlCanvas[data-renderer="canvas"] canvas')
    p.locator("#shelfAction").click()
    p.wait_for_url("**/bookshelf.html")
    p.close()
    print("PASS blocked worker, fallback rain and navigation",flush=True)


if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,args=["--enable-unsafe-swiftshader"])
        study(browser)
        fold_in_flight(browser)
        readers(browser)
        blocked(browser)
        browser.close()
    assert not errors,errors
