"""Offline Chromium test. Run python tests/dice-motion.py."""
from pathlib import Path
import base64
import re
from playwright.sync_api import sync_playwright

SOURCE = Path(__file__).resolve().parents[1] / "tools" / "desk-dice.js"
ROOMS = ["bgGinzaWarm", "bgGinzaDim", "bgTokyoWarm", "bgTokyoNeon"]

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
      // The most camera-facing plane has the largest projected pip area.
      const proto = CanvasRenderingContext2D.prototype;
      for (const name of ["clearRect","transform","arc"]) {
        const original = proto[name];
        proto[name] = function(...args) {
          if (this.canvas.closest("#hsDice")) {
            if (name === "clearRect") window.faces = [];
            if (name === "transform") {
              const [a,b,c,d] = args;
              faces.push({area:Math.abs(a*d-b*c), dots:0});
            }
            if (name === "arc") faces.at(-1).dots++;
          }
          return original.apply(this,args);
        };
      }
      window.front = () => [0,3].map(i =>
        faces.slice(i,i+3).sort((a,b) => b.area-a.area)[0].dots);
    }""", photo_url(ROOMS[0], False))
    page.add_script_tag(path=str(SOURCE))
    button = page.locator("#hsDice")
    button.focus()
    seen, numbers = set(), set()
    last = None
    for i in range(32):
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
        }""", [ROOMS[i % 4], photo_url(ROOMS[i % 4], i % 8 >= 4)])
        assert motion == button.get_attribute("data-motion")
        assert not page.evaluate("sounds.length")
        page.clock.run_for(1000)
        label = button.get_attribute("aria-label")
        dots = page.evaluate("front()")
        assert re.search(r"[1-6] 和 [1-6]", label) and dots == list(map(int, re.findall("[1-6]", label))), (dots,label)
        numbers.update(dots)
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
    page.emulate_media(reduced_motion="reduce")
    page.evaluate("hsDice.click()")
    assert re.search(r"[1-6] 和 [1-6]", button.get_attribute("aria-label"))
    assert page.evaluate("sounds.length") == 1
    assert not errors, errors
    browser.close()
    print("Passed 32 throws, all motions and values, pagehide and reduced motion")
