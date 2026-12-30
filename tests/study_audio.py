"""Run after build_site.py. Capture the browser mix, without opening audio devices."""
from study_smoke import BASE, assets, errors, open_page, sync_playwright

PROBE = """() => {
  window.plays=[]; window.events=[]; window.probe={blocks:0,peak:0};
  document.addEventListener("desk-sound",e=>events.push(e.detail));
  const start=AudioBufferSourceNode.prototype.start,connect=AudioNode.prototype.connect;
  AudioBufferSourceNode.prototype.start=function(...values){
    plays.push({loop:this.loop, length:this.buffer.duration, offset:values[1],
                rate:this.playbackRate.value, time:this.context.currentTime});
    return start.apply(this,values);
  };
  AudioNode.prototype.connect=function(...args){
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

if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True,args=["--enable-unsafe-swiftshader"])
        check(browser)
        browser.close()
