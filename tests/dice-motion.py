"""Offline Chromium test. Run python tests/dice-motion.py."""
from pathlib import Path
import base64
import re
from playwright.sync_api import sync_playwright

SOURCE = Path(__file__).resolve().parents[1] / "tools" / "desk-dice.js"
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
    page.set_content('<div id="stageWorld"><div class="room-art">'
                     '<img class="scene-bg is-shown" id="bgGinzaWarm"></div></div>')
    page.evaluate("""async url => {
      window.photo = document.querySelector("img");
      photo.src = url;
      await photo.decode();
      window.sounds = [];
      document.addEventListener("desk-sound", e => sounds.push(e.detail));
      let seed = 123;
      Math.random = () => (seed = 16807*seed%2147483647)/2147483647;
      // Count dark pixels at the nine candidate pip centres on the most
      // camera-facing plane. Read the actual tile before the next die reuses it.
      window.faces = [];
      window.tiles = new Set();
      Object.defineProperty(navigator,"hardwareConcurrency",{value:8,configurable:true});
      Object.defineProperty(navigator,"deviceMemory",{value:8,configurable:true});
      window.inspectDie = (basis,canvas) => {
        const size = canvas.width;
        tiles.add(size);
        if (size !== 132) return;
        const pixels = canvas.getContext("2d").getImageData(0,0,size,size).data;
        const normal = basis.reduce((a,b) => Math.abs(a[2])>Math.abs(b[2]) ? a : b);
        const [u,v] = basis.filter(axis => axis !== normal);
        let dots = 0;
        for (const a of [-5.8,0,5.8]) for (const b of [-5.8,0,5.8]) {
          const coord = j => Math.floor(size*(.5+(
            14.5*Math.sign(normal[2])*normal[j]+a*u[j]+b*v[j])/44));
          const k = 4*(coord(1)*size+coord(0));
          if (!pixels[k+3]) throw Error("Missing die face");
          if (pixels[k]<75) dots++;
        }
        faces.push(dots);
      };
    }""", photo_url(ROOMS[0], False))
    script = SOURCE.read_text(encoding="utf8").replace(
        "ctx.putImageData(pixels,0,0);", "ctx.putImageData(pixels,0,0); inspectDie(basis,canvas);")
    page.add_script_tag(content=script)
    button = page.locator("#hsDice")
    button.focus()
    seen, numbers = set(), set()
    last = None
    for i in range(32):
        if i == 16:
            page.set_viewport_size({"width":632,"height":828})
        page.evaluate("tiles.clear()")
        page.keyboard.press("Enter" if i % 2 else "Space")
        motion = button.get_attribute("data-motion")
        assert motion and motion != last
        last = motion
        seen.add(motion)
        page.evaluate("""async ([id,url]) => {
            hsDice.click();
            photo.id = id;
            photo.src = url;
            await photo.decode();
            photo.parentNode.dataset.plate = id;
        }""", [ROOMS[i % len(ROOMS)], photo_url(ROOMS[i % len(ROOMS)], i % 16 >= 8)])
        assert motion == button.get_attribute("data-motion")
        assert not page.evaluate("sounds.length")
        page.clock.run_for(1000)
        label = button.get_attribute("aria-label")
        dots = page.evaluate("faces.splice(0)")
        assert re.search(r"[1-6] 和 [1-6]", label) and dots == list(map(int, re.findall("[1-6]", label))), (dots,label)
        numbers.update(dots)
        assert set(page.evaluate("[...tiles]")) == {132, 66 if i<16 else 44}
        hits = page.evaluate("sounds.splice(0)")
        assert len(hits) >= 4
        for hit in hits:
            assert hit["type"] == "dice" and .2 <= hit["gain"] <= 1 and .9 <= hit["rate"] <= 1.12
        for pan in {h["pan"] for h in hits}:
            gains = [h["gain"] for h in hits if h["pan"] == pan]
            assert gains == sorted(gains, reverse=True)
    assert len(seen) == 4 and len(numbers) == 6
    page.evaluate("hsDice.click(); window.dispatchEvent(new Event('pagehide'))")
    page.clock.run_for(1200)
    assert not page.evaluate("sounds.length")
    page.set_viewport_size({"width":1440,"height":810})
    page.evaluate("Object.defineProperty(navigator,'hardwareConcurrency',{value:2,configurable:true}); tiles.clear(); hsDice.click()")
    page.clock.run_for(1000)
    assert set(page.evaluate("[...tiles]")) == {44,132}
    page.evaluate("sounds.length=0; tiles.clear()")
    page.emulate_media(reduced_motion="reduce")
    page.evaluate("hsDice.click()")
    assert re.search(r"[1-6] 和 [1-6]", button.get_attribute("aria-label"))
    assert page.evaluate("sounds.length") == 1
    assert page.evaluate("[...tiles]") == [132]
    assert not errors, errors
    browser.close()
    print("Passed 32 throws, all motions and values, pagehide and reduced motion")
