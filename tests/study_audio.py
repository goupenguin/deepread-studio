"""Run after build_site.py. Capture the browser mix, without opening audio devices."""
from study_smoke import BASE, assets, errors, open_page, sync_playwright

PROBE = """() => {
  window.plays=[]; window.events=[]; window.probe={blocks:0,peak:0};
  document.addEventListener("desk-sound",e=>events.push(e.detail));
  // Trace just the looping tracks and their common gain, leaving Web Audio
  // to schedule the ramps and compute the actual values on its own clock.
  const links=new WeakMap(),ramps=new WeakMap();
  const ramp=AudioParam.prototype.linearRampToValueAtTime;
  AudioParam.prototype.linearRampToValueAtTime=function(to,end) {
    if(window.testAudio)ramps.set(this,{to,end,duration:end-testAudio.currentTime});
    return ramp.call(this,to,end);
  };
  const beds=[];
  window.ambience=()=>beds.map(param=>({value:param.value,...ramps.get(param)}));
  const start=AudioBufferSourceNode.prototype.start,connect=AudioNode.prototype.connect;
  AudioBufferSourceNode.prototype.start=function(...values){
    if(this.loop){
      const volume=links.get(this), bus=links.get(volume);
      if(!beds.length)beds.push(bus.gain);
      if(beds[0]!==bus.gain)throw Error("Ambience did not reach the same mix");
      beds.push(volume.gain);
    }
    plays.push({loop:this.loop, length:this.buffer.duration, offset:values[1], wall:Date.now(),
                rate:this.playbackRate.value, time:this.context.currentTime});
    return start.apply(this,values);
  };
  AudioNode.prototype.connect=function(...args){
    links.set(this,args[0]);
    if(args[0]===this.context.destination&&!window.testAudio) {
      const ctx=window.testAudio=this.context;
      const tap=ctx.createScriptProcessor(2048,2,2);
      tap.onaudioprocess=e=>{
        let peak=0;
        for(const x of e.inputBuffer.getChannelData(0))peak=Math.max(peak,Math.abs(x));
        probe.peak=Math.max(probe.peak,peak);
        probe.blocks++;
      };
      connect.call(this,tap);
      connect.call(tap,ctx.destination);
      window.testTap=tap;
    }
    return connect.apply(this,args);
  };
}"""

def check(browser):
    p=open_page(browser,viewport={'width':632,'height':828},is_mobile=True,
                has_touch=True,device_scale_factor=2)
    p.add_init_script("("+PROBE+")()")
    p.goto(BASE+"index.html")
    p.wait_for_selector(".scene-bg.is-shown")
    p.locator("#hsWhisky").tap()
    # Let any late ice contact finish while muted. A collision after unmuting
    # is audible even when the motion began with the audio button turned off.
    p.wait_for_selector(".whisky-motion",state="detached")
    assert not p.evaluate("!!window.testAudio")
    assert not any(name.endswith('.mp3') for name in assets)
    p.locator("#audioToggle").tap()
    p.wait_for_function("plays.filter(x=>x.loop).length===2 && probe.peak>.001")
    assert p.locator("#audioToggle").get_attribute("aria-pressed")=="true"
    assert p.evaluate("plays.every(x=>x.loop)")
    p.locator("#hsDice").tap()
    p.wait_for_function("plays.filter(x=>!x.loop).length>=4")
    assert p.evaluate("plays.filter(x=>!x.loop).every(x=>x.offset>=9.23 && x.offset<10.47)")
    p.wait_for_function("hsDice.getAttribute('aria-label').includes(' 和 ')")
    p.evaluate("events.length=plays.length=0")
    p.locator("#hsWhisky").tap()
    p.wait_for_function("events.some(x=>x.type==='slosh')")
    assert 0 < p.evaluate("plays[0].offset") < 2.9
    p.locator("#deskCards").tap()
    p.wait_for_function("plays.some(x=>x.offset>5.4&&x.offset<6.3)")
    p.keyboard.press('Escape')
    p.locator("#deskWheel").tap()
    p.wait_for_function("plays.some(x=>x.offset>12.4)")
    p.wait_for_selector("#deskWheel.stopped",timeout=8200)
    assert p.evaluate("events.filter(x=>x.type==='tick').length")>=2
    p.locator("#hsChips").tap()
    p.wait_for_function("events.some(x=>x.type==='chip')")
    p.locator("#hsLamp").tap()
    assert p.evaluate("plays.some(x=>Math.abs(x.offset-10.982)<.001||Math.abs(x.offset-11.357)<.001)")
    print('study mix',p.evaluate("probe"),flush=True)
    assert p.evaluate("probe.peak>.03 && probe.peak<1")
    p.evaluate("""()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});
        document.dispatchEvent(new Event('visibilitychange'))}""")
    p.wait_for_function("testAudio.state==='suspended'")
    p.evaluate("()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))}")
    p.wait_for_function("testAudio.state==='running'")
    p.locator("#audioToggle").tap()
    p.wait_for_function("testAudio.state==='suspended'")
    p.evaluate("plays.length=0;hsDice.click();hsWhisky.click();deskCards.click()")
    p.wait_for_timeout(650)
    # Put the cards away before reaching for the study's mute control.
    p.keyboard.press('Escape')
    p.wait_for_selector("dialog[open]", state="detached")
    assert p.evaluate("plays.length===0")
    p.locator("#audioToggle").tap()
    p.wait_for_function("testAudio.state==='running'")
    assert assets.count('study-foley.mp3')==assets.count('study-room.mp3')==1
    p.close()
    assets.clear()
    p=open_page(browser,viewport={'width':1440,'height':900})
    p.add_init_script("("+PROBE+")()")
    p.add_init_script("""localStorage.setItem("mag-ambient","rain");
        localStorage.setItem("mag-ambient-gen","warm-default");
        Object.defineProperty(navigator.connection,"saveData",{value:true});""")
    p.goto(BASE+"ep01.html")
    p.locator("#desktopTopbar [data-open-aa]").click()
    p.wait_for_selector("#readerAudioToggle")
    assert not any(name.endswith('.mp3') for name in assets)
    p.locator("#readerAudioToggle").click()
    p.wait_for_function("readerAudioToggle.getAttribute('aria-busy')==='false'&&probe.peak>.001")
    assert assets.count("study-foley.mp3")==1 and "study-room.mp3" not in assets
    p.locator('[data-set-ambient="pure"]').click()
    p.keyboard.press("Escape")
    p.wait_for_function("document.documentElement.dataset.ambient==='pure'")
    p.wait_for_timeout(1700)
    p.evaluate("probe.peak=0")
    p.wait_for_timeout(300)
    assert p.evaluate("probe.peak<.001")
    # The browser can navigate immediately. Read the sound event in the same task.
    assert p.evaluate("""()=>{document.querySelector('a[href="ep02.html"]').click();
      return plays.some(x=>x.offset>=6.32 && x.offset<8.4)}""")
    p.wait_for_url("**/ep02.html")
    p.close()
    assert not errors,errors
    print("PASS default mute, real output, impacts, suspension, room switch, page turn and data saver")

def expect_mix(p, expected):
    # First entry is the ambient bus. The rest follow track creation order.
    p.wait_for_function("""values=>{
      const mix=ambience();
      return mix.length===values.length && mix.every((g,i)=>
        Math.abs(g.to-values[i])<.0001 && testAudio.currentTime>g.end &&
        Math.abs(g.value-values[i])<.0001);
    }""",arg=expected)
    mix=p.evaluate("ambience()")
    assert all(abs(g["duration"]-.4)<.015 for g in mix),mix


def check_crossfades(browser):
    p=open_page(browser,viewport={"width":1280,"height":800})
    p.add_init_script("("+PROBE+")()")
    p.goto(BASE+"index.html")
    p.wait_for_selector(".scene-bg.is-shown")
    p.locator("#audioToggle").click()
    expect_mix(p,[1,.129,.026])
    for index, levels in [
        (1,[1,0,.026]),            # locker room
        (2,[1,0,.026,.068]),       # Mayfair
        (3,[1,0,.020,0,.074]),     # Manhattan
        (0,[1,.129,.026,0,0]),     # the original Tokyo rain loop
    ]:
        p.locator(f'.book-slot[data-idx="{index}"]').click()
        expect_mix(p,levels)
        assert p.evaluate("probe.peak>0 && probe.peak<1")
    assert p.evaluate("plays.filter(x=>x.loop).length===4")
    # Keep the opt-in from the study and choose rain for both readers.
    p.evaluate("""()=>{
      localStorage.setItem("mag-ambient-gen","warm-default");
      for(const prefix of ["","b2-"])localStorage.setItem(prefix+"mag-ambient","rain");
    }""")
    for chapter, part in [("ep01","sec-1"),("mizuhara/ep01","c1s01"),
                          ("mizuhara/ep02","c2s04"),("mizuhara/ep05","c5s04")]:
        p.goto(BASE+chapter+".html")
        p.wait_for_function("readerAudioToggle.getAttribute('aria-pressed')==='true'")
        p.locator("#"+part).evaluate("h=>h.scrollIntoView({block:'center',behavior:'instant'})")
        expect_mix(p,[10**(-3/20),.078,.015])
        p.evaluate("scrollTo({top:document.body.scrollHeight,behavior:'instant'})")
        expect_mix(p,[1,.078,.015])
        assert p.evaluate("probe.peak>.001")
    p.close()
    assert not errors,errors
    print("PASS 400 ms room fades, same-tab opt-in and -3 dB ambience at four sections")


def check_paper(browser):
    for sub in ("", "mizuhara/"):
        p=open_page(browser,viewport={"width":1280,"height":800})
        p.add_init_script("("+PROBE+")()")
        p.add_init_script("""{
          window.paperKey="dr-paper:"+new URL(".",location.href).pathname;
          window.paperState=[];
          const oldRead=Storage.prototype.getItem;
          Storage.prototype.getItem=function(k){
            const value=oldRead.call(this,k);
            if(k===paperKey){
              const saved=JSON.parse(value);
              paperState.push([saved&&Date.now()-saved.at,window.testAudio?.state,document.hidden]);
            }
            return value;
          };
          window.sheetPlays=()=>plays.filter(x=>!x.loop&&x.offset>6.32&&x.offset<8.41);
          window.tapSheet=()=>{
            const link=document.querySelector('a.hero-cta[href="ep02.html"]');
            link.addEventListener('click',e=>e.preventDefault(),{once:true});
            link.click();
          };
          window.turnReady=()=>window.testAudio?.state==='running' &&
            readerAudioToggle.getAttribute('aria-busy')==='false' && plays.some(x=>x.loop);
        }""")
        p.goto(BASE+sub+"ep01.html")
        p.evaluate("readerAudioToggle.click()")
        p.wait_for_function("turnReady()")
        # A slow navigation has already played the main fold. Never replay it.
        p.evaluate("tapSheet()")
        p.wait_for_function("sheetPlays().length===1 && testAudio.currentTime-sheetPlays()[0].time>.12")
        assert not p.evaluate("""()=>{
          dispatchEvent(new PageTransitionEvent('pagehide'));
          const saved=sessionStorage.getItem(paperKey);
          dispatchEvent(new PageTransitionEvent('pageshow'));
          return saved;
        }""")
        p.wait_for_function("turnReady()")
        # Force an early pagehide, then let the real next document consume it.
        before, saved = p.evaluate("""()=>{
          tapSheet();
          dispatchEvent(new PageTransitionEvent('pagehide'));
          return [sheetPlays().at(-1),JSON.parse(sessionStorage.getItem(paperKey))];
        }""")
        assert saved and saved["to"]=="/"+sub+"ep02.html" and saved["heard"]<75,saved
        p.goto(BASE+sub+"ep02.html")
        p.wait_for_function("turnReady()")
        p.wait_for_function("!sessionStorage.getItem(paperKey)")
        after=p.evaluate("sheetPlays()")
        assert len(after)==1 and abs(after[0]["offset"]-before["offset"]-saved["heard"]*.00118)<.0001,(sub,after,saved,p.evaluate("paperState"))
        assert p.evaluate("!sessionStorage.getItem(paperKey)")
        # Repeated pageshow, stale metadata and other destinations stay quiet.
        assert p.evaluate("""async s=>{
          for(const test of [{...s,at:Date.now()-900},{...s,to:'/other',at:Date.now()},
                            {...s,heard:120,at:Date.now()},{...s,i:7,at:Date.now()}]){
            sessionStorage.setItem(paperKey,JSON.stringify(test));
            dispatchEvent(new PageTransitionEvent('pageshow'));
            await new Promise(resolve=>setTimeout(resolve,15));
            if (sessionStorage.getItem(paperKey)) return false;
          }
          const room=plays.find(x=>x.loop && Math.abs(x.length-12)<.01);
          const phase=(room.wall*.001-room.offset)/room.length;
          return sheetPlays().length===1 && Math.abs(phase-Math.round(phase))<.003;
        }""", saved)
        p.evaluate("""s=>{
          sessionStorage.setItem(paperKey,JSON.stringify({...s,at:Date.now()}));
          sessionStorage.setItem('dr-opted-sound','0');
          dispatchEvent(new PageTransitionEvent('pageshow'));
          readerAudioToggle.click();
        }""", saved)
        p.wait_for_function("turnReady()")
        assert p.evaluate("!sessionStorage.getItem(paperKey) && sheetPlays().length===1")
        p.close()
    assert not errors,errors
    print("PASS interrupted and complete paper turns, same recording, room phase, expiry and destination")


if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,args=["--enable-unsafe-swiftshader"])
        check(browser)
        check_crossfades(browser)
        check_paper(browser)
        browser.close()
