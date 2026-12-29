"""Offline Chromium test. Run python tests/whisky-motion.py."""
from pathlib import Path
import base64
import re
from playwright.sync_api import sync_playwright

SOURCE = Path(__file__).resolve().parents[1] / "tools" / "desk-whisky.js"
ROOMS = [
    "bgGinzaWarm", "bgGinzaDim", "bgTokyoWarm", "bgTokyoNeon",
    "bgMayfairWarm", "bgMayfairDim", "bgManhattanWarm", "bgManhattanDim"
]

def photo_url(room, tall):
    stem = re.sub("[A-Z]", lambda m: "_" + m[0].lower(), room)
    assets = SOURCE.parents[1] / "examples/tokeru-daio-paper/assets/study"
    path = assets / (stem + ("_tall.webp" if tall else ".jpg"))
    mime = "webp" if tall else "jpeg"
    return f"data:image/{mime};base64," + base64.b64encode(path.read_bytes()).decode()


with sync_playwright() as pw:
    browser = pw.chromium.launch(headless=True)
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.clock.install(time=1700000000)
    page.clock.pause_at(1700000001)
    page.route("**/*", lambda route: route.abort())
    page.set_content("""<style>.room-art{position:relative;width:900px;height:500px}
      img{position:absolute;inset:0;width:100%;height:100%}</style>
      <div class="room-art"><img class="scene-bg is-shown"></div><button id="hsWhisky"></button>""")
    page.evaluate("""() => {
      window.photo=document.querySelector("img");
      window.sounds=[];
      document.addEventListener("desk-sound",e=>sounds.push({...e.detail,t:performance.now()}));
      window.kick=n=>{Math.random=()=>n; hsWhisky.click(); return hsWhisky.dataset.motion};
      window.count=()=>document.querySelectorAll(".whisky-motion").length;
    }""")
    page.add_script_tag(path=str(SOURCE))
    for tall in [False, True]:
        for room in ROOMS:
            page.evaluate("""async ([id,url,tall])=>{
              photo.id=id;
              photo.src=url;
              photo.style.top=tall && id.includes("Ginza")?"-2.28%":"0";
              photo.parentNode.style.height=tall?"1260px":"500px";
              await photo.decode();
              delete hsWhisky.dataset.motion;
              sounds.length=0;
              Math.random=()=>.99;
              hsWhisky.dispatchEvent(new MouseEvent("click",{detail:1,clientX:tall?1300:0}));
            }""", [room,photo_url(room,tall),tall])
            page.clock.run_for(192)
            assert page.evaluate("sounds.map(s=>s.type)")==["slosh","ice"],room
            if "Tokyo" in room:
                x,y,r = (821,920,32) if tall else (1071.5,534,42)
            elif "Manhattan" in room:
                x,y,r = (817,918,32) if tall else (1072,532,42)
            elif "Mayfair" in room:
                x,y,r = (740,933,40) if tall else (971,551,52)
            else:
                x,y,r = (747,967,40) if tall else (975,549,52)
            for width in (360,704,1200):
                assert page.evaluate("""([x,y,r,width])=>{
                  photo.parentNode.style.width=width+"px";
                  const b=photo.getBoundingClientRect(), c=document.querySelector("canvas");
                  const a=c.getBoundingClientRect();
                  return Math.abs(a.x+a.width/2-b.x-x*b.width/photo.naturalWidth)<.1 &&
                    Math.abs(a.y+a.height/2-b.y-y*b.height/photo.naturalHeight)<.1 &&
                    Math.abs(a.width-2*r*b.width/photo.naturalWidth)<.1 &&
                    c.getContext("2d").getImageData(c.width/2,c.height/2,1,1).data[3]>0;
                }""",[x,y,r,width])
            page.evaluate('photo.classList.remove("is-shown")')
            page.clock.run_for(32)
            assert page.evaluate("count()")==0
            page.evaluate('photo.classList.add("is-shown")')
    for name,n in [("tap",0),("double",0),("swirl",.5),("shake",.99)]:
        assert page.evaluate("n=>{sounds.length=0;return kick(n)}",n)==name
        page.clock.run_for(3300)
        sounds=page.evaluate("sounds")
        assert page.evaluate("count()")==0
        assert sounds[0]["type"]=="slosh"
        assert sounds[0]["gain"]==dict(tap=.4,double=.6,swirl=.49,shake=.74)[name]
        hits=[s for s in sounds if s["type"]=="ice"]
        sloshes=[s for s in sounds if s["type"]=="slosh"]
        assert len(sloshes)==(2 if name=="double" else 1)
        if name=="double":
            assert 280 <= sloshes[1]["t"]-sloshes[0]["t"] <= 330
        print(name,[(s["t"]-sounds[0]["t"],round(s["gain"],2)) for s in hits])
        assert all(s["type"]=="ice" and .2<=s["gain"]<=1 and .9<=s["rate"]<=1.12
                   and s["pan"]==.46 and s["t"]>sounds[0]["t"] for s in hits)
        assert all(b["t"]-a["t"]>140 for a,b in zip(hits,hits[1:]))
        if name=="tap":
            assert not hits
        if name=="shake":
            assert hits
    assert page.evaluate("""()=>{
      let last=hsWhisky.dataset.motion;
      for(let i=0;i<32;i++){
        const next=kick(.4);
        if(next===last || count()!==1) return false;
        last=next;
      }
      document.dispatchEvent(new Event("visibilitychange"));
      return count()===0;
    }""")
    page.emulate_media(reduced_motion="reduce")
    page.evaluate("sounds.length=0; kick(0)")
    page.clock.run_for(300)
    assert page.evaluate("count()===0 && sounds.length===1 && sounds[0].type==='ice'")
    assert not errors,errors
    browser.close()
