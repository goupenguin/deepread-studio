/* Standalone Playable Desk Keepsakes
 * 1. Tokyo Scene Only  (#ksPocketWatch)   — Hinged Brass Mechanical Hunter-Case Pocket Watch
 * 2. Locker Scene Only (#ksUmpireCounter) — Vintage Handheld Brushed-Steel Baseball Umpire Counter
 *
 * Self-contained, zero external network dependencies, HiDPI/4K crisp Canvas 2D rendering,
 * time-stepped spring/damping physics, zero idle rAF, visibility & reduced-motion protected,
 * synced with project default mute and window.StudySound.deskOutput() / desk-sound,
 * native <dialog> close-up with full pointer, touch, and keyboard accessibility.
 */
(() => {
  "use strict";

  function initKeepsakes() {
    if (document.getElementById("ksDialog")) return;

    const body = document.body;
    const stage = document.getElementById("stageWorld");
    const room = stage?.querySelector(".room-art");
    if (!body || !stage) return;

    const TAU = Math.PI * 2;
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const reducedQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
    const isReduced = () => Boolean(reducedQuery.matches);
    const isLightOff = () => body.dataset.light === "off";
    const isConstrained = () => Boolean(navigator.connection?.saveData) || body.hasAttribute("data-light-render");

    // -----------------------------------------------------------------------
    // 1. PROCEDURAL BRUSHED-METAL & PATINA TEXTURE TILES (Generated Once)
    // -----------------------------------------------------------------------
    function makeMetalTile(mode) {
      const sz = 192;
      const cv = document.createElement("canvas");
      cv.width = cv.height = sz;
      const c = cv.getContext("2d");
      let seed = mode === "brass" ? 73129 : 41983;
      const rand = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      c.clearRect(0, 0, sz, sz);
      // Directional hairline brushing
      for (let i = 0; i < 420; i++) {
        const y = rand() * sz;
        const x = rand() * sz;
        const len = 18 + rand() * 84;
        const bright = rand() > 0.48;
        c.strokeStyle = mode === "brass"
          ? (bright ? "rgba(255,244,204,0.065)" : "rgba(42,24,6,0.075)")
          : (bright ? "rgba(255,255,255,0.075)" : "rgba(10,14,22,0.085)");
        c.lineWidth = 0.6 + rand() * 0.8;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + len, y + (rand() - 0.5) * 1.4);
        c.stroke();
      }
      // Subtle micro-patina & wear specks
      for (let i = 0; i < 95; i++) {
        const x = rand() * sz;
        const y = rand() * sz;
        const r = 0.5 + rand() * 1.8;
        c.fillStyle = mode === "brass"
          ? (rand() > 0.35 ? "rgba(46,28,8,0.06)" : "rgba(116,138,92,0.035)")
          : "rgba(14,18,26,0.055)";
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.fill();
      }
      return cv;
    }

    const brassTile = makeMetalTile("brass");
    const steelTile = makeMetalTile("steel");

    // -----------------------------------------------------------------------
    // 2. SOUND & HAPTICS (Synced to Project Default Mute & StudySound)
    // -----------------------------------------------------------------------
    function emitDeskSound(detail) {
      document.dispatchEvent(new CustomEvent("desk-sound", { detail }));
    }

    function emitContact(kind) {
      document.dispatchEvent(new CustomEvent("study-contact", { detail: kind || "coin" }));
    }

    function getAudioOut() {
      const out = window.StudySound?.deskOutput?.();
      if (!out || !out.context || out.context.state !== "running") return null;
      return out;
    }

    function synthPing(out, freq, freqEnd, dur, gain, type = "sine", delay = 0) {
      const ctx = out.context;
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (freqEnd && freqEnd !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + dur);
      }
      g.gain.setValueAtTime(0.0005, t);
      g.gain.linearRampToValueAtTime(gain, t + Math.min(0.004, dur * 0.2));
      g.gain.exponentialRampToValueAtTime(0.0004, t + dur);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + dur + 0.01);
    }

    function synthNoiseClick(out, centerHz, q, dur, gain, delay = 0) {
      const ctx = out.context;
      const t = ctx.currentTime + delay;
      const len = Math.max(32, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.24));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const flt = ctx.createBiquadFilter();
      flt.type = "bandpass";
      flt.frequency.value = centerHz;
      flt.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(gain, t);
      src.connect(flt).connect(g).connect(out);
      src.start(t);
    }

    function playWatchLatch(opening) {
      emitDeskSound({ type: "tick", gain: opening ? 0.34 : 0.42, rate: opening ? 1.24 : 0.78, pan: 0.16 });
      const out = getAudioOut();
      if (!out) return;
      if (opening) {
        synthNoiseClick(out, 3600, 2.2, 0.032, 0.13);
        synthPing(out, 2760, 2610, 0.16, 0.032, "sine", 0.004);
        synthPing(out, 4620, 4410, 0.11, 0.018, "triangle", 0.006);
      } else {
        synthNoiseClick(out, 1650, 1.5, 0.042, 0.18);
        synthPing(out, 880, 420, 0.075, 0.055, "triangle", 0.002);
        synthPing(out, 2180, 1960, 0.08, 0.022, "sine", 0.005);
      }
    }

    function playWatchPusher(isReset) {
      emitDeskSound({ type: "tick", gain: isReset ? 0.36 : 0.28, rate: isReset ? 1.18 : 1.04, pan: 0.18 });
      const out = getAudioOut();
      if (!out) return;
      synthNoiseClick(out, isReset ? 3200 : 2800, 2.6, 0.022, 0.11);
      synthPing(out, isReset ? 2950 : 2340, isReset ? 2400 : 2020, 0.055, 0.024, "sine");
      if (isReset) {
        synthPing(out, 3860, 3220, 0.09, 0.018, "triangle", 0.028);
      }
    }

    function playWatchWind() {
      emitDeskSound({ type: "tick", gain: 0.20, rate: 1.32, pan: 0.14 });
      const out = getAudioOut();
      if (!out) return;
      synthNoiseClick(out, 4400, 3.0, 0.016, 0.085);
      synthPing(out, 3420, 3180, 0.032, 0.018, "triangle");
    }

    function playWatchTick(tock) {
      const out = getAudioOut();
      if (!out) return;
      const base = tock ? 4320 : 4980;
      synthNoiseClick(out, base, 4.2, 0.011, 0.038);
      synthPing(out, base * 0.82, base * 0.74, 0.018, 0.0085, "sine");
    }

    function playUmpireClick(wheelIndex, dir) {
      const rates = [0.96, 1.12, 0.84];
      emitDeskSound({ type: "tick", gain: 0.34, rate: (rates[wheelIndex] || 1) + (dir < 0 ? -0.06 : 0.04), pan: 0.12 });
      const out = getAudioOut();
      if (!out) return;
      const f = [1940, 2280, 1680][wheelIndex] || 2000;
      synthNoiseClick(out, f * 1.45, 2.4, 0.024, 0.16);
      synthPing(out, f, f * 0.76, 0.048, 0.042, "triangle");
      synthPing(out, f * 2.1, f * 1.85, 0.038, 0.018, "sine", 0.003);
    }

    function playUmpireReset() {
      emitDeskSound({ type: "tick", gain: 0.42, rate: 0.90, pan: 0.12 });
      const out = getAudioOut();
      if (!out) return;
      synthNoiseClick(out, 1480, 1.6, 0.038, 0.17, 0);
      synthPing(out, 1220, 740, 0.07, 0.05, "triangle", 0);
      [0.035, 0.075, 0.118].forEach((d, idx) => {
        synthNoiseClick(out, 2500 + idx * 320, 2.8, 0.02, 0.11, d);
        synthPing(out, 2050 + idx * 240, 1680 + idx * 180, 0.045, 0.026, "sine", d);
      });
    }

    // -----------------------------------------------------------------------
    // 3. STATE & PERSISTENCE
    // -----------------------------------------------------------------------
    const WATCH_KEY = "dr-ks-watch-v1";
    const UMPIRE_KEY = "dr-ks-umpire-v1";

    const watch = {
      lidPos: 0,
      lidVel: 0,
      lidTarget: 0,
      running: false,
      chronoSec: 0,
      chronoDisplay: 0,
      chronoVel: 0,
      flybackActive: false,
      power: 0.76,
      powerDisplay: 0.76,
      crownAngle: 0,
      crownTarget: 0,
      crownVel: 0,
      plungerStart: 0,
      plungerReset: 0,
      plungerCrown: 0,
      balancePhase: 0,
      lastTickBeat: -1
    };

    const umpire = {
      wheels: [
        { key: "ball", name: "坏球", code: "BALL", mod: 4, value: 0, pos: 0, target: 0, vel: 0 },
        { key: "strike", name: "好球", code: "STRIKE", mod: 3, value: 0, pos: 0, target: 0, vel: 0 },
        { key: "out", name: "出局", code: "OUT", mod: 3, value: 0, pos: 0, target: 0, vel: 0 }
      ],
      resetPlunger: 0,
      resetVel: 0,
      recoilX: 0,
      recoilY: 0,
      recoilVx: 0,
      recoilVy: 0
    };

    try {
      const sw = JSON.parse(localStorage.getItem(WATCH_KEY));
      if (sw && typeof sw === "object") {
        if (typeof sw.lidOpen === "boolean") {
          watch.lidPos = watch.lidTarget = sw.lidOpen ? 1 : 0;
        }
        if (Number.isFinite(sw.power)) {
          watch.power = watch.powerDisplay = clamp(sw.power, 0.05, 1);
        }
      }
    } catch (_) {}

    try {
      const su = JSON.parse(localStorage.getItem(UMPIRE_KEY));
      if (su && typeof su === "object") {
        umpire.wheels.forEach(w => {
          const val = su[w.key];
          if (Number.isInteger(val) && val >= 0 && val < w.mod) {
            w.value = w.pos = w.target = val;
          }
        });
      }
    } catch (_) {}

    function saveWatch() {
      try {
        localStorage.setItem(WATCH_KEY, JSON.stringify({
          lidOpen: watch.lidTarget > 0.5,
          power: +watch.power.toFixed(3)
        }));
      } catch (_) {}
    }

    function saveUmpire() {
      try {
        localStorage.setItem(UMPIRE_KEY, JSON.stringify({
          ball: umpire.wheels[0].value,
          strike: umpire.wheels[1].value,
          out: umpire.wheels[2].value
        }));
      } catch (_) {}
    }

    function getTokyoTime() {
      const now = new Date();
      try {
        const parts = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Tokyo",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hourCycle: "h23"
        }).formatToParts(now);
        const h = Number(parts.find(p => p.type === "hour")?.value || 0);
        const m = Number(parts.find(p => p.type === "minute")?.value || 0);
        const s = Number(parts.find(p => p.type === "second")?.value || 0);
        return { h, m, s: s + now.getMilliseconds() / 1000 };
      } catch (_) {
        const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
        const jst = new Date(utcMs + 9 * 3600000);
        return {
          h: jst.getHours(),
          m: jst.getMinutes(),
          s: jst.getSeconds() + jst.getMilliseconds() / 1000
        };
      }
    }

    // -----------------------------------------------------------------------
    // 4. DOM CREATION (2 Desk Miniatures + 1 Independent Native <dialog>)
    // -----------------------------------------------------------------------
    function makeDeskButton(id, label) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = id;
      btn.className = "ks-prop";
      btn.dataset.label = id === "ksPocketWatch" ? "黄铜机械怀表" : "棒球裁判计数器";
      btn.setAttribute("aria-label", label);
      btn.setAttribute("aria-haspopup", "dialog");
      btn.setAttribute("aria-expanded", "false");
      const cv = document.createElement("canvas");
      cv.setAttribute("aria-hidden", "true");
      btn.appendChild(cv);
      stage.appendChild(btn);
      return { btn, cv, ctx: cv.getContext("2d") };
    }

    const watchDesk = makeDeskButton("ksPocketWatch", "拿起东京书桌上的黄铜机械怀表近看把玩");
    const umpireDesk = makeDeskButton("ksUmpireCounter", "拿起更衣室桌上的复古棒球裁判计数器近看把玩");

    const dialog = document.createElement("dialog");
    dialog.id = "ksDialog";
    dialog.className = "ks-dialog";
    dialog.setAttribute("aria-label", "桌上收藏品近景把玩");
    dialog.innerHTML =
      '<div class="ks-shell">' +
        '<div class="ks-stage" id="ksStage">' +
          '<canvas id="ksMacroCanvas"></canvas>' +
          '<div class="ks-parts" id="ksParts"></div>' +
        "</div>" +
        '<div class="ks-side">' +
          '<div class="ks-readout" id="ksReadout" role="status" aria-live="polite"></div>' +
          '<div class="ks-controls" id="ksControls"></div>' +
        "</div>" +
      "</div>";
    body.appendChild(dialog);

    const ksStage = dialog.querySelector("#ksStage");
    const macroCanvas = dialog.querySelector("#ksMacroCanvas");
    const macroCtx = macroCanvas.getContext("2d");
    const ksParts = dialog.querySelector("#ksParts");
    const ksReadout = dialog.querySelector("#ksReadout");
    const ksControls = dialog.querySelector("#ksControls");

    // -----------------------------------------------------------------------
    // 5. HIDPI / 4K CANVAS SIZING HELPERS
    // -----------------------------------------------------------------------
    const MINI_W = 280;
    const MINI_H = 144;
    const MACRO_SIZE = 640;
    let macroScale = 2;

    function syncMiniCanvas(item) {
      if (!item.ctx) return 2;
      const dpr = clamp(window.devicePixelRatio || 1, 1, isConstrained() ? 1.5 : 3);
      const rect = item.btn.getBoundingClientRect();
      const targetScale = clamp(Math.ceil((Math.max(rect.width || 96, 96) * dpr * 1.15) / MINI_W), 1.5, 3);
      const w = Math.round(MINI_W * targetScale);
      const h = Math.round(MINI_H * targetScale);
      if (item.cv.width !== w || item.cv.height !== h) {
        item.cv.width = w;
        item.cv.height = h;
      }
      return targetScale;
    }

    function syncMacroCanvas() {
      if (!macroCtx) return;
      const dpr = clamp(window.devicePixelRatio || 1, 1, isConstrained() ? 1.5 : 3);
      const rect = ksStage.getBoundingClientRect();
      const cssW = rect.width || 480;
      const nextScale = clamp(Math.round(((cssW * dpr) / MACRO_SIZE) * 4) / 4, 1.5, 3);
      const dim = Math.round(MACRO_SIZE * nextScale);
      if (macroCanvas.width !== dim || macroCanvas.height !== dim) {
        macroScale = nextScale;
        macroCanvas.width = macroCanvas.height = dim;
      }
    }

    // -----------------------------------------------------------------------
    // 6. SHARED HOROLOGY / METALCRAFT DRAWING PRIMITIVES
    // -----------------------------------------------------------------------
    function drawScrew(c, x, y, r, angle) {
      c.save();
      c.translate(x, y);
      // Countersunk dark recess
      c.fillStyle = "rgba(6,8,12,0.72)";
      c.beginPath();
      c.arc(0, 0, r * 1.18, 0, TAU);
      c.fill();

      // Machined bevel rim
      const rim = c.createLinearGradient(-r, -r, r, r);
      rim.addColorStop(0, "rgba(255,255,255,0.42)");
      rim.addColorStop(0.5, "rgba(110,118,128,0.2)");
      rim.addColorStop(1, "rgba(12,16,22,0.7)");
      c.strokeStyle = rim;
      c.lineWidth = Math.max(0.8, r * 0.16);
      c.beginPath();
      c.arc(0, 0, r * 1.08, 0, TAU);
      c.stroke();

      // Screw head dome
      const head = c.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
      head.addColorStop(0, "#eef3f8");
      head.addColorStop(0.45, "#9da6b0");
      head.addColorStop(0.85, "#565e68");
      head.addColorStop(1, "#2a3038");
      c.fillStyle = head;
      c.beginPath();
      c.arc(0, 0, r, 0, TAU);
      c.fill();

      // Slotted groove
      c.rotate(angle);
      c.fillStyle = "#161a20";
      c.fillRect(-r * 0.84, -r * 0.17, r * 1.68, r * 0.34);
      c.fillStyle = "rgba(255,255,255,0.42)";
      c.fillRect(-r * 0.80, r * 0.15, r * 1.60, r * 0.11);
      c.restore();
    }

    function drawBrassScrew(c, x, y, r, angle) {
      c.save();
      c.translate(x, y);
      c.fillStyle = "rgba(22,12,4,0.7)";
      c.beginPath();
      c.arc(0, 0, r * 1.16, 0, TAU);
      c.fill();
      const head = c.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      head.addColorStop(0, "#fff2c2");
      head.addColorStop(0.5, "#cc9b4a");
      head.addColorStop(1, "#5c3912");
      c.fillStyle = head;
      c.beginPath();
      c.arc(0, 0, r, 0, TAU);
      c.fill();
      c.rotate(angle);
      c.fillStyle = "#2b1706";
      c.fillRect(-r * 0.82, -r * 0.16, r * 1.64, r * 0.32);
      c.restore();
    }

    // -----------------------------------------------------------------------
    // 7. DESK MINIATURE RENDERERS (True Tabletop Perspective + Contact AO)
    // -----------------------------------------------------------------------
    function renderWatchMini() {
      const c = watchDesk.ctx;
      if (!c) return;
      const sc = syncMiniCanvas(watchDesk);
      c.setTransform(sc, 0, 0, sc, 0, 0);
      c.clearRect(0, 0, MINI_W, MINI_H);

      const dim = isLightOff();
      const cx = 114;
      const cy = 78;
      const rx = 64;
      const ry = 28;
      const thickness = 11;

      // 1. Directional cast shadow matching desk lamp (from upper-left -> lower-right)
      c.save();
      const shShiftX = dim ? 3 : 11;
      const shShiftY = dim ? 9 : 12;
      const shGrad = c.createRadialGradient(cx + shShiftX, cy + shShiftY, 10, cx + shShiftX + 6, cy + shShiftY + 2, rx * 1.38);
      shGrad.addColorStop(0, dim ? "rgba(2,4,9,0.88)" : "rgba(6,3,1,0.82)");
      shGrad.addColorStop(0.58, dim ? "rgba(2,4,9,0.42)" : "rgba(8,4,1,0.38)");
      shGrad.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = shGrad;
      c.beginPath();
      c.ellipse(cx + shShiftX, cy + shShiftY, rx * 1.35, ry * 1.48, 0.05, 0, TAU);
      c.fill();

      // Tight dark contact ambient occlusion directly underneath the brass case
      const aoGrad = c.createRadialGradient(cx, cy + thickness, 6, cx, cy + thickness, rx * 1.06);
      aoGrad.addColorStop(0, "rgba(2,1,0,0.96)");
      aoGrad.addColorStop(0.75, "rgba(3,2,1,0.68)");
      aoGrad.addColorStop(1, "rgba(3,2,1,0)");
      c.fillStyle = aoGrad;
      c.beginPath();
      c.ellipse(cx, cy + thickness + 1, rx * 1.04, ry * 1.08, 0, 0, TAU);
      c.fill();
      c.restore();

      // 2. Curled braided brass Albert fob chain resting to the right on the leather blotter
      c.save();
      const chainPts = [
        [cx + 66, cy - 2], [cx + 80, cy + 4], [cx + 95, cy + 12],
        [cx + 111, cy + 16], [cx + 127, cy + 13], [cx + 138, cy + 4], [cx + 131, cy - 5]
      ];
      // Chain contact shadow
      c.strokeStyle = "rgba(4,2,1,0.72)";
      c.lineWidth = 7;
      c.lineCap = "round";
      c.lineJoin = "round";
      c.beginPath();
      chainPts.forEach(([x, y], i) => (i ? c.lineTo(x + 2, y + 4) : c.moveTo(x + 2, y + 4)));
      c.stroke();

      // Individual oval brass links
      for (let i = 0; i < chainPts.length - 1; i++) {
        const [x0, y0] = chainPts[i];
        const [x1, y1] = chainPts[i + 1];
        const mx = (x0 + x1) * 0.5;
        const my = (y0 + y1) * 0.5;
        const ang = Math.atan2(y1 - y0, x1 - x0);
        c.save();
        c.translate(mx, my);
        c.rotate(ang);
        c.strokeStyle = i % 2 ? "#c79444" : "#f0cf84";
        c.lineWidth = 2.6;
        c.beginPath();
        c.ellipse(0, 0, 8.5, 3.8, 0, 0, TAU);
        c.stroke();
        c.strokeStyle = "rgba(48,26,6,0.65)";
        c.lineWidth = 0.9;
        c.beginPath();
        c.ellipse(0, 0.8, 7.6, 2.8, 0, 0, TAU);
        c.stroke();
        c.restore();
      }
      c.restore();

      // 3. Turned Brass Pendant Crown & Bow on Right-Top Edge (oriented gracefully toward viewer-right)
      c.save();
      c.translate(cx + 58, cy - 9);
      c.rotate(0.24);
      const neckG = c.createLinearGradient(0, -8, 0, 8);
      neckG.addColorStop(0, "#f8e09e");
      neckG.addColorStop(0.5, "#b37f32");
      neckG.addColorStop(1, "#45270b");
      c.fillStyle = neckG;
      c.beginPath();
      c.roundRect(-2, -6, 17, 12, 3);
      c.fill();
      // Knurled crown
      c.fillStyle = "#e8c06c";
      c.beginPath();
      c.roundRect(12, -8.5, 10, 17, 4);
      c.fill();
      c.strokeStyle = "rgba(56,30,8,0.6)";
      c.lineWidth = 1;
      for (let k = -5; k <= 5; k += 2.5) {
        c.beginPath();
        c.moveTo(13, k);
        c.lineTo(21, k);
        c.stroke();
      }
      // Oval brass bow ring
      c.strokeStyle = "#d8aa58";
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(18, 0, 12, 11, 0, -Math.PI * 0.72, Math.PI * 0.72);
      c.stroke();
      c.restore();

      // 4. Stepped Brass Case Side Wall Thickness
      const sideGrad = c.createLinearGradient(cx - rx, cy, cx + rx, cy);
      sideGrad.addColorStop(0, "#4c2c0e");
      sideGrad.addColorStop(0.22, "#d8a852");
      sideGrad.addColorStop(0.42, "#fff0bd");
      sideGrad.addColorStop(0.68, "#946121");
      sideGrad.addColorStop(0.88, "#4b2a0d");
      sideGrad.addColorStop(1, "#2a1606");
      c.fillStyle = sideGrad;
      c.beginPath();
      c.ellipse(cx, cy + thickness, rx, ry, 0, 0, Math.PI);
      c.lineTo(cx - rx, cy);
      c.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, true);
      c.closePath();
      c.fill();

      // Milled case band groove line
      c.strokeStyle = "rgba(42,22,6,0.58)";
      c.lineWidth = 1.2;
      c.beginPath();
      c.ellipse(cx, cy + thickness * 0.56, rx - 0.5, ry - 0.5, 0, 0.08, Math.PI - 0.08);
      c.stroke();

      // 5. Watch Top Bezel & Lid / Enamel Dial Preview
      const topGrad = c.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
      topGrad.addColorStop(0, "#f9e3a4");
      topGrad.addColorStop(0.32, "#cca050");
      topGrad.addColorStop(0.68, "#7e501b");
      topGrad.addColorStop(1, "#d9ae62");
      c.fillStyle = topGrad;
      c.beginPath();
      c.ellipse(cx, cy, rx, ry, 0, 0, TAU);
      c.fill();

      // Recessed inner bezel ring
      c.strokeStyle = "rgba(60,34,10,0.7)";
      c.lineWidth = 1.8;
      c.beginPath();
      c.ellipse(cx, cy, rx - 5, ry - 2.4, 0, 0, TAU);
      c.stroke();

      if (watch.lidTarget > 0.5) {
        // Lid left open: show crisp aged porcelain enamel dial + blued hands + folded back lid edge
        const dialG = c.createRadialGradient(cx - 8, cy - 4, 4, cx, cy, rx - 8);
        dialG.addColorStop(0, "#fbf4e2");
        dialG.addColorStop(0.75, "#e6d4b2");
        dialG.addColorStop(1, "#bca278");
        c.fillStyle = dialG;
        c.beginPath();
        c.ellipse(cx, cy, rx - 8, ry - 3.6, 0, 0, TAU);
        c.fill();

        // Tiny hands
        const t = getTokyoTime();
        const hAng = ((t.h % 12) + t.m / 60) * (TAU / 12) - Math.PI / 2;
        const mAng = (t.m + t.s / 60) * (TAU / 60) - Math.PI / 2;
        c.save();
        c.translate(cx, cy);
        c.scale(1, (ry - 4) / (rx - 8));
        c.strokeStyle = "#192d4a";
        c.lineCap = "round";
        c.lineWidth = 3.2;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(Math.cos(hAng) * 24, Math.sin(hAng) * 24);
        c.stroke();
        c.lineWidth = 2.2;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(Math.cos(mAng) * 38, Math.sin(mAng) * 38);
        c.stroke();
        c.fillStyle = "#c8943a";
        c.beginPath();
        c.arc(0, 0, 4, 0, TAU);
        c.fill();
        c.restore();

        // Subtle glass specular arc
        c.strokeStyle = "rgba(255,250,235,0.45)";
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(cx, cy, rx - 14, ry - 7, 0, -Math.PI * 0.85, -Math.PI * 0.25);
        c.stroke();
      } else {
        // Closed hunter lid: sunburst guilloche + central engraved crest shield
        c.save();
        c.beginPath();
        c.ellipse(cx, cy, rx - 6, ry - 2.8, 0, 0, TAU);
        c.clip();
        c.strokeStyle = "rgba(74,44,14,0.28)";
        c.lineWidth = 0.8;
        for (let i = 0; i < 36; i++) {
          const a = (i / 36) * TAU;
          c.beginPath();
          c.moveTo(cx, cy);
          c.lineTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
          c.stroke();
        }
        // Central oval escutcheon crest
        const crestG = c.createLinearGradient(cx - 20, cy - 9, cx + 20, cy + 9);
        crestG.addColorStop(0, "#fae2a2");
        crestG.addColorStop(0.5, "#be8a3c");
        crestG.addColorStop(1, "#6f4414");
        c.fillStyle = crestG;
        c.beginPath();
        c.ellipse(cx, cy, 22, 9.5, 0, 0, TAU);
        c.fill();
        c.strokeStyle = "rgba(54,30,8,0.68)";
        c.lineWidth = 1.1;
        c.stroke();
        // Diagonal specular highlight across domed brass cover
        const gloss = c.createLinearGradient(cx - 46, cy - 22, cx + 30, cy + 16);
        gloss.addColorStop(0, "rgba(255,250,224,0)");
        gloss.addColorStop(0.45, "rgba(255,248,220,0.34)");
        gloss.addColorStop(0.55, "rgba(255,248,220,0)");
        c.fillStyle = gloss;
        c.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
        c.restore();
      }

      // Subtle warm back-edge footlight bounce when room lamp is off (matches book footlights!)
      if (dim) {
        c.save();
        c.strokeStyle = "rgba(255,204,116,0.44)";
        c.lineWidth = 2.2;
        c.beginPath();
        c.ellipse(cx, cy - 1, rx - 1, ry - 0.8, 0, Math.PI * 1.14, Math.PI * 1.86);
        c.stroke();
        c.restore();
      }
    }

    function renderUmpireMini() {
      const c = umpireDesk.ctx;
      if (!c) return;
      const sc = syncMiniCanvas(umpireDesk);
      c.setTransform(sc, 0, 0, sc, 0, 0);
      c.clearRect(0, 0, MINI_W, MINI_H);

      const dim = isLightOff();
      const cx = 140;
      const cy = 78;

      // 1. Directional oak desk cast shadow + tight contact AO
      c.save();
      c.translate(cx, cy);
      c.rotate(-0.12);
      const shX = dim ? 3 : 10;
      const shY = dim ? 10 : 12;
      const cast = c.createRadialGradient(shX, shY, 12, shX + 4, shY + 2, 108);
      cast.addColorStop(0, dim ? "rgba(2,5,12,0.88)" : "rgba(6,3,1,0.80)");
      cast.addColorStop(0.62, dim ? "rgba(2,5,12,0.42)" : "rgba(8,4,1,0.34)");
      cast.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = cast;
      c.beginPath();
      c.ellipse(shX, shY, 102, 42, 0, 0, TAU);
      c.fill();

      // Contact AO
      const ao = c.createRadialGradient(0, 12, 8, 0, 12, 88);
      ao.addColorStop(0, "rgba(2,1,0,0.96)");
      ao.addColorStop(0.75, "rgba(3,2,1,0.68)");
      ao.addColorStop(1, "rgba(3,2,1,0)");
      c.fillStyle = ao;
      c.beginPath();
      c.ellipse(0, 12, 84, 34, 0, 0, TAU);
      c.fill();

      // 2. Perspective-foreshortened brushed stainless steel umpire body
      const w = 132;
      const h = 58;
      const thick = 11;

      // Top brass reset plunger cap protruding on upper-left edge
      c.fillStyle = "#c89542";
      c.beginPath();
      c.roundRect(-w * 0.5 - 12, -9, 14, 15, 4);
      c.fill();
      c.fillStyle = "#982428";
      c.fillRect(-w * 0.5 - 5, -7, 3, 11);

      // Serrated thumbwheels peeking from top/bottom scalloped edges
      c.fillStyle = "#1c2026";
      c.beginPath();
      c.roundRect(-34, -h * 0.5 - 5, 34, 9, 3);
      c.roundRect(-34, h * 0.5 - 3, 34, 11, 3);
      c.roundRect(14, h * 0.5 - 3, 30, 11, 3);
      c.fill();

      // Machined gunmetal extruded 3D side wall
      const sideG = c.createLinearGradient(-w * 0.5, 0, w * 0.5, 0);
      sideG.addColorStop(0, "#1d232b");
      sideG.addColorStop(0.25, "#5c6672");
      sideG.addColorStop(0.55, "#8792a0");
      sideG.addColorStop(0.85, "#343b44");
      sideG.addColorStop(1, "#161a20");
      c.fillStyle = sideG;
      c.beginPath();
      c.roundRect(-w * 0.5, -h * 0.5 + thick, w, h, 16);
      c.fill();

      // Brushed vintage gunmetal/pewter stainless faceplate harmonized with warm oak / cool stadium light
      const faceG = c.createLinearGradient(-w * 0.5, -h * 0.5, w * 0.5, h * 0.5);
      faceG.addColorStop(0, dim ? "#788ba0" : "#cfc7ba");
      faceG.addColorStop(0.35, dim ? "#49586a" : "#938e86");
      faceG.addColorStop(0.7, dim ? "#2e3a48" : "#5c5954");
      faceG.addColorStop(1, dim ? "#435264" : "#7e7971");
      c.fillStyle = faceG;
      c.beginPath();
      c.roundRect(-w * 0.5, -h * 0.5, w, h, 16);
      c.fill();

      // Chamfered top specular rim
      c.strokeStyle = dim ? "rgba(196,226,255,0.45)" : "rgba(255,248,230,0.58)";
      c.lineWidth = 1.6;
      c.stroke();

      // 4 tiny corner slotted screws
      for (const [sx, sy] of [[-52, -18], [52, -18], [-52, 18], [52, 18]]) {
        c.fillStyle = "#2b323b";
        c.beginPath();
        c.ellipse(sx, sy, 3.6, 2.2, 0, 0, TAU);
        c.fill();
        c.fillStyle = "#ced6de";
        c.beginPath();
        c.ellipse(sx - 0.5, sy - 0.4, 2.4, 1.4, 0, 0, TAU);
        c.fill();
      }

      // 3 Recessed Circular Glass Dial Windows showing LIVE B / S / O count!
      const slots = [
        { x: -24, y: -11, val: umpire.wheels[0].value, accent: "#f4d28c" },
        { x: -24, y: 12,  val: umpire.wheels[1].value, accent: "#e87872" },
        { x: 24,  y: 1,   val: umpire.wheels[2].value, accent: "#e87872" }
      ];
      for (const sl of slots) {
        c.fillStyle = "#101419";
        c.beginPath();
        c.ellipse(sl.x, sl.y, 15.5, 9.2, 0, 0, TAU);
        c.fill();
        c.strokeStyle = "rgba(230,238,246,0.45)";
        c.lineWidth = 1.1;
        c.stroke();
        c.fillStyle = sl.val > 0 ? sl.accent : "#f0ece2";
        c.font = "bold 12px Georgia, serif";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(String(sl.val), sl.x, sl.y + 0.5);
        // Tiny lens glare
        c.strokeStyle = "rgba(255,255,255,0.34)";
        c.lineWidth = 1.1;
        c.beginPath();
        c.ellipse(sl.x, sl.y, 12, 6.2, 0, -Math.PI * 0.85, -Math.PI * 0.2);
        c.stroke();
      }

      // Warm footlight rim bounce when lights off
      if (dim) {
        c.strokeStyle = "rgba(255,204,116,0.42)";
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(-w * 0.42, -h * 0.5);
        c.lineTo(w * 0.42, -h * 0.5);
        c.stroke();
      }
      c.restore();
    }

    // -----------------------------------------------------------------------
    // 8. MACRO AAA RENDERER — TOKYO BRASS HUNTER-CASE MECHANICAL POCKET WATCH
    // -----------------------------------------------------------------------
    function getWatchGeometry() {
      const cx = 320 + watch.lidPos * 82;
      const cy = 354;
      const R = 152;
      const crownX = cx;
      const crownY = cy - R - 34 + watch.plungerCrown * 7;
      const pStartAng = -Math.PI / 6; // 2 o'clock
      const pResetAng = Math.PI / 6;  // 4 o'clock
      return {
        cx, cy, R,
        hingeX: cx - R + 2,
        hingeY: cy,
        crown: { x: crownX, y: crownY, r: 28 },
        bow: { x: cx, y: cy - R - 64, rx: 40, ry: 34 },
        pusherStart: {
          x: cx + Math.cos(pStartAng) * (R + 18 - watch.plungerStart * 9),
          y: cy + Math.sin(pStartAng) * (R + 18 - watch.plungerStart * 9),
          ang: pStartAng,
          r: 22
        },
        pusherReset: {
          x: cx + Math.cos(pResetAng) * (R + 18 - watch.plungerReset * 9),
          y: cy + Math.sin(pResetAng) * (R + 18 - watch.plungerReset * 9),
          ang: pResetAng,
          r: 22
        }
      };
    }

    function drawWatchMacro() {
      const c = macroCtx;
      if (!c) return;
      c.setTransform(macroScale, 0, 0, macroScale, 0, 0);
      c.clearRect(0, 0, MACRO_SIZE, MACRO_SIZE);

      const dim = isLightOff();
      const g = getWatchGeometry();
      const { cx, cy, R, hingeX, hingeY } = g;
      const lidAngle = watch.lidPos * (138 * Math.PI / 180); // 0 -> 138 deg
      const cosLid = Math.cos(lidAngle);
      const sinLid = Math.sin(lidAngle);
      const lidR = R - 4;

      // 1. Grounded Desk Shadows (watch body + open lid shadow)
      c.save();
      const shX = dim ? 6 : 16;
      const shY = dim ? 16 : 22;
      const bodySh = c.createRadialGradient(cx + shX, cy + shY, R * 0.28, cx + shX, cy + shY, R * 1.38);
      bodySh.addColorStop(0, "rgba(2,1,0,0.78)");
      bodySh.addColorStop(0.68, "rgba(3,2,1,0.34)");
      bodySh.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = bodySh;
      c.beginPath();
      c.arc(cx + shX, cy + shY, R * 1.38, 0, TAU);
      c.fill();

      // Open lid cast shadow to the left
      if (cosLid < -0.05) {
        const lidCenterX = hingeX + lidR * cosLid;
        const lidRx = Math.max(8, lidR * Math.abs(cosLid));
        const lidSh = c.createRadialGradient(lidCenterX + 8, cy + 20, 12, lidCenterX + 8, cy + 22, lidR * 1.15);
        lidSh.addColorStop(0, "rgba(2,1,0,0.62)");
        lidSh.addColorStop(0.7, "rgba(3,2,1,0.22)");
        lidSh.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = lidSh;
        c.beginPath();
        c.ellipse(lidCenterX + 8, cy + 20, lidRx * 1.12, lidR * 1.06, 0, 0, TAU);
        c.fill();
      }
      c.restore();

      // 2. Short Curled Brass Albert Chain from Top Bow
      c.save();
      const chain = [
        [cx + 32, cy - R - 76], [cx + 68, cy - R - 92], [cx + 104, cy - R - 84],
        [cx + 132, cy - R - 58], [cx + 150, cy - R - 24]
      ];
      c.strokeStyle = "rgba(4,2,1,0.52)";
      c.lineWidth = 14;
      c.lineCap = "round";
      c.beginPath();
      chain.forEach(([x, y], i) => (i ? c.lineTo(x + 4, y + 10) : c.moveTo(x + 4, y + 10)));
      c.stroke();
      for (let i = 0; i < chain.length - 1; i++) {
        const [x0, y0] = chain[i];
        const [x1, y1] = chain[i + 1];
        const mx = (x0 + x1) * 0.5;
        const my = (y0 + y1) * 0.5;
        const ang = Math.atan2(y1 - y0, x1 - x0);
        c.save();
        c.translate(mx, my);
        c.rotate(ang);
        const lg = c.createLinearGradient(-16, -8, 16, 8);
        lg.addColorStop(0, "#754b18");
        lg.addColorStop(0.42, "#fae09c");
        lg.addColorStop(1, "#5c3810");
        c.strokeStyle = lg;
        c.lineWidth = 5.6;
        c.beginPath();
        c.ellipse(0, 0, 17, 8, 0, 0, TAU);
        c.stroke();
        c.strokeStyle = "rgba(38,20,4,0.6)";
        c.lineWidth = 1.4;
        c.stroke();
        c.restore();
      }
      c.restore();

      // 3. Top Brass Bow Ring, Pendant Neck & Knurled Winding Crown (12 o'clock)
      c.save();
      // Articulated oval bow ring
      const bowG = c.createLinearGradient(cx - 42, cy - R - 96, cx + 42, cy - R - 34);
      bowG.addColorStop(0, "#5a3510");
      bowG.addColorStop(0.28, "#f7de9a");
      bowG.addColorStop(0.55, "#b98334");
      bowG.addColorStop(0.82, "#fce6a8");
      bowG.addColorStop(1, "#4e2d0d");
      c.strokeStyle = bowG;
      c.lineWidth = 10;
      c.beginPath();
      c.ellipse(cx, cy - R - 62, 36, 30, 0, 0, TAU);
      c.stroke();
      c.strokeStyle = "rgba(42,22,6,0.58)";
      c.lineWidth = 1.6;
      c.beginPath();
      c.ellipse(cx, cy - R - 62, 41, 35, 0, 0, TAU);
      c.stroke();

      // Turned pendant neck stem
      const stemG = c.createLinearGradient(cx - 18, 0, cx + 18, 0);
      stemG.addColorStop(0, "#4a2a0d");
      stemG.addColorStop(0.25, "#e6ba64");
      stemG.addColorStop(0.45, "#fff1c0");
      stemG.addColorStop(0.76, "#8c5b1e");
      stemG.addColorStop(1, "#3b2009");
      c.fillStyle = stemG;
      c.beginPath();
      c.roundRect(cx - 14, cy - R - 30, 28, 34, 4);
      c.fill();
      // Neck collar ring
      c.fillStyle = stemG;
      c.beginPath();
      c.roundRect(cx - 18, cy - R - 14, 36, 10, 4);
      c.fill();

      // Knurled winding crown (rotates ridges as crownAngle turns & depresses slightly on click)
      const crY = cy - R - 46 + watch.plungerCrown * 7;
      const crW = 46;
      const crH = 22;
      const crG = c.createLinearGradient(cx - crW / 2, crY, cx + crW / 2, crY);
      crG.addColorStop(0, "#49290c");
      crG.addColorStop(0.22, "#dfaf59");
      crG.addColorStop(0.46, "#fff0bd");
      crG.addColorStop(0.75, "#9c6824");
      crG.addColorStop(1, "#3a1f08");
      c.fillStyle = crG;
      c.beginPath();
      c.roundRect(cx - crW / 2, crY, crW, crH, 7);
      c.fill();

      // Animated vertical knurling ridges driven by watch.crownAngle
      c.save();
      c.beginPath();
      c.roundRect(cx - crW / 2, crY, crW, crH, 7);
      c.clip();
      const teeth = 11;
      const phase = ((watch.crownAngle / (TAU / 18)) % 1 + 1) % 1;
      for (let i = -1; i <= teeth + 1; i++) {
        const u = (i + phase) / teeth;
        const tx = cx - crW / 2 + u * crW;
        c.strokeStyle = "rgba(42,22,6,0.62)";
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(tx, crY + 2);
        c.lineTo(tx, crY + crH - 2);
        c.stroke();
        c.strokeStyle = "rgba(255,244,202,0.34)";
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(tx + 1.4, crY + 2);
        c.lineTo(tx + 1.4, crY + crH - 2);
        c.stroke();
      }
      c.restore();
      c.strokeStyle = "rgba(48,26,8,0.72)";
      c.lineWidth = 1.4;
      c.beginPath();
      c.roundRect(cx - crW / 2, crY, crW, crH, 7);
      c.stroke();
      c.restore();

      // 4. Side Chronograph Pushers (2 o'clock Start/Stop, 4 o'clock Reset)
      function drawPusher(ang, depress, activeRing) {
        c.save();
        c.translate(cx, cy);
        c.rotate(ang);
        // Threaded collar
        const colG = c.createLinearGradient(0, -12, 0, 12);
        colG.addColorStop(0, "#4e2c0e");
        colG.addColorStop(0.35, "#f0ca78");
        colG.addColorStop(0.72, "#8f5d1e");
        colG.addColorStop(1, "#3a1e08");
        c.fillStyle = colG;
        c.fillRect(R - 4, -10, 15, 20);
        // Plunger stem & mushroom cap
        const travel = depress * 8;
        c.fillStyle = colG;
        c.fillRect(R + 9 - travel, -6, 10, 12);
        const capG = c.createLinearGradient(0, -14, 0, 14);
        capG.addColorStop(0, "#5c3612");
        capG.addColorStop(0.3, "#fae29f");
        capG.addColorStop(0.6, "#c28c3a");
        capG.addColorStop(1, "#45260b");
        c.fillStyle = capG;
        c.beginPath();
        c.roundRect(R + 16 - travel, -13, 11, 26, 4);
        c.fill();
        if (activeRing) {
          c.strokeStyle = "rgba(184,48,40,0.85)";
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(R + 18 - travel, -11);
          c.lineTo(R + 18 - travel, 11);
          c.stroke();
        }
        c.strokeStyle = "rgba(44,24,6,0.68)";
        c.lineWidth = 1.2;
        c.beginPath();
        c.roundRect(R + 16 - travel, -13, 11, 26, 4);
        c.stroke();
        c.restore();
      }
      drawPusher(g.pusherStart.ang, watch.plungerStart, false);
      drawPusher(g.pusherReset.ang, watch.plungerReset, true);

      // 5. Left Brass Hinge Barrel (9 o'clock) & Right Thumb Catch Lip (3 o'clock)
      c.save();
      const hg = c.createLinearGradient(hingeX - 11, hingeY - 26, hingeX + 6, hingeY + 26);
      hg.addColorStop(0, "#593512");
      hg.addColorStop(0.38, "#f3d489");
      hg.addColorStop(0.75, "#87561b");
      hg.addColorStop(1, "#3c2109");
      c.fillStyle = hg;
      c.beginPath();
      c.roundRect(hingeX - 10, hingeY - 28, 14, 56, 5);
      c.fill();
      c.strokeStyle = "rgba(42,22,6,0.7)";
      c.lineWidth = 1.3;
      for (const hy of [-10, 10]) {
        c.beginPath();
        c.moveTo(hingeX - 10, hingeY + hy);
        c.lineTo(hingeX + 4, hingeY + hy);
        c.stroke();
      }
      // Right thumb nail-nick catch at 3 o'clock
      c.fillStyle = "#e3b762";
      c.beginPath();
      c.roundRect(cx + R - 3, cy - 12, 8, 24, 4);
      c.fill();
      c.restore();

      // 6. Main Turned Brass Case Body & Bezel
      c.save();
      const caseG = c.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      caseG.addColorStop(0, "#fff0bd");
      caseG.addColorStop(0.22, "#dca950");
      caseG.addColorStop(0.50, "#915e20");
      caseG.addColorStop(0.76, "#e6be6c");
      caseG.addColorStop(1, "#4e2c0e");
      c.fillStyle = caseG;
      c.beginPath();
      c.arc(cx, cy, R, 0, TAU);
      c.fill();

      // Brushed brass grain overlay clipped to bezel
      c.save();
      c.beginPath();
      c.arc(cx, cy, R, 0, TAU);
      c.clip();
      const pat = c.createPattern(brassTile, "repeat");
      if (pat) {
        c.fillStyle = pat;
        c.fillRect(cx - R, cy - R, R * 2, R * 2);
      }
      c.restore();

      // Stepped inner brass bezel rings
      c.strokeStyle = "rgba(46,24,6,0.72)";
      c.lineWidth = 2.2;
      c.beginPath();
      c.arc(cx, cy, R - 2, 0, TAU);
      c.stroke();

      const bezelG = c.createLinearGradient(cx + R, cy + R, cx - R, cy - R);
      bezelG.addColorStop(0, "#f5da94");
      bezelG.addColorStop(0.45, "#8b591d");
      bezelG.addColorStop(0.82, "#f8e2a6");
      bezelG.addColorStop(1, "#5c3610");
      c.strokeStyle = bezelG;
      c.lineWidth = 10;
      c.beginPath();
      c.arc(cx, cy, R - 10, 0, TAU);
      c.stroke();
      c.restore();

      // 7. AGED PORCELAIN ENAMEL DIAL, OPEN-HEART ESCAPEMENT, HANDS & DOMED CRYSTAL
      const dR = R - 16;
      c.save();
      c.beginPath();
      c.arc(cx, cy, dR, 0, TAU);
      c.clip();

      // Warm ivory-porcelain enamel base
      const dialG = c.createRadialGradient(cx - 24, cy - 28, 12, cx, cy, dR);
      dialG.addColorStop(0, "#fdf8ec");
      dialG.addColorStop(0.68, "#f2e5cb");
      dialG.addColorStop(0.92, "#dec9a2");
      dialG.addColorStop(1, "#b4986d");
      c.fillStyle = dialG;
      c.fillRect(cx - dR, cy - dR, dR * 2, dR * 2);

      // Subtle authentic antique enamel micro-crazing hairline near 5 o'clock
      c.strokeStyle = "rgba(92,72,48,0.14)";
      c.lineWidth = 0.8;
      c.beginPath();
      c.moveTo(cx + 56, cy + 72);
      c.quadraticCurveTo(cx + 76, cy + 88, cx + 92, cy + 106);
      c.stroke();

      // Outer 1/5th-second chronograph railway track
      c.strokeStyle = "#2b221a";
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(cx, cy, dR - 6, 0, TAU);
      c.stroke();
      c.lineWidth = 0.8;
      c.beginPath();
      c.arc(cx, cy, dR - 14, 0, TAU);
      c.stroke();

      for (let i = 0; i < 300; i++) {
        const a = (i / 300) * TAU - Math.PI / 2;
        const isFive = i % 25 === 0;
        const isSec = i % 5 === 0;
        const rOut = dR - 6;
        const rIn = isFive ? dR - 16 : isSec ? dR - 14 : dR - 10;
        c.strokeStyle = isFive ? "#1a1410" : isSec ? "#2d241c" : "rgba(45,36,28,0.55)";
        c.lineWidth = isFive ? 1.8 : isSec ? 1.1 : 0.65;
        c.beginPath();
        c.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
        c.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
        c.stroke();
      }

      // Red cardinal 5-second arabic indices (60, 15, 30, 45)
      c.font = "600 9px Georgia, serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      for (let s = 5; s <= 60; s += 5) {
        const a = (s / 60) * TAU - Math.PI / 2;
        c.fillStyle = s % 15 === 0 ? "#9c2422" : "#3a2d20";
        c.fillText(String(s), cx + Math.cos(a) * (dR - 23), cy + Math.sin(a) * (dR - 23));
      }

      // Classic Roman Numerals
      const romans = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
      c.fillStyle = "#1c1510";
      c.font = "600 18px Georgia, 'Times New Roman', serif";
      for (let i = 0; i < 12; i++) {
        // Leave clean breathing room for open-heart at 9 and power reserve at 3
        if (i === 9 || i === 3) continue;
        const a = (i / 12) * TAU - Math.PI / 2;
        const rr = dR - 41;
        c.save();
        c.translate(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        c.rotate(a + Math.PI / 2);
        c.fillText(romans[i], 0, 0);
        c.restore();
      }

      // Signature Horology Inscriptions (cleanly spaced between sub-dials and center)
      c.fillStyle = "#322519";
      c.font = "600 8.5px Georgia, serif";
      c.fillText("TOKYO · CHRONOGRAPH", cx, cy - 29);
      c.fillStyle = "#6c5234";
      c.font = "500 7.5px Georgia, serif";
      c.fillText("NO. 01 · 17 JEWELS", cx, cy + 31);

      // Recessed 30-Minute Chrono Sub-Dial at 12 o'clock
      const sub12Y = cy - 64;
      const subR = 22;
      c.fillStyle = "#eadbbf";
      c.beginPath();
      c.arc(cx, sub12Y, subR, 0, TAU);
      c.fill();
      c.strokeStyle = "rgba(80,58,32,0.45)";
      c.lineWidth = 1.2;
      c.stroke();
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * TAU - Math.PI / 2;
        c.strokeStyle = i % 5 === 0 ? "#2a2018" : "rgba(42,32,24,0.45)";
        c.lineWidth = i % 5 === 0 ? 1.15 : 0.65;
        c.beginPath();
        c.moveTo(cx + Math.cos(a) * (subR - (i % 5 === 0 ? 4.8 : 2.8)), sub12Y + Math.sin(a) * (subR - (i % 5 === 0 ? 4.8 : 2.8)));
        c.lineTo(cx + Math.cos(a) * (subR - 1), sub12Y + Math.sin(a) * (subR - 1));
        c.stroke();
      }
      c.fillStyle = "#2b2016";
      c.font = "600 7px Georgia, serif";
      c.fillText("30", cx, sub12Y - 12);
      c.fillText("10", cx + 10.5, sub12Y + 6);
      c.fillText("20", cx - 10.5, sub12Y + 6);

      const minAng = ((watch.chronoDisplay / 60) % 30) / 30 * TAU - Math.PI / 2;
      c.save();
      c.translate(cx, sub12Y);
      c.rotate(minAng);
      c.strokeStyle = "#183052";
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(-4, 0);
      c.lineTo(subR - 5, 0);
      c.stroke();
      c.fillStyle = "#b98434";
      c.beginPath();
      c.arc(0, 0, 2.2, 0, TAU);
      c.fill();
      c.restore();

      // Recessed Small-Seconds Sub-Dial at 6 o'clock (Live Tokyo JST seconds)
      const sub6Y = cy + 64;
      const tokyo = getTokyoTime();
      c.fillStyle = "#eadbbf";
      c.beginPath();
      c.arc(cx, sub6Y, subR, 0, TAU);
      c.fill();
      c.strokeStyle = "rgba(80,58,32,0.45)";
      c.lineWidth = 1.2;
      c.stroke();
      for (let i = 0; i < 60; i += 5) {
        const a = (i / 60) * TAU - Math.PI / 2;
        c.strokeStyle = i % 15 === 0 ? "#2a2018" : "rgba(42,32,24,0.48)";
        c.lineWidth = i % 15 === 0 ? 1.15 : 0.65;
        c.beginPath();
        c.moveTo(cx + Math.cos(a) * (subR - 4.5), sub6Y + Math.sin(a) * (subR - 4.5));
        c.lineTo(cx + Math.cos(a) * (subR - 1), sub6Y + Math.sin(a) * (subR - 1));
        c.stroke();
      }
      c.fillStyle = "#2b2016";
      c.font = "600 7px Georgia, serif";
      c.fillText("60", cx, sub6Y - 12);
      c.fillText("30", cx, sub6Y + 12.5);
      const sec6Ang = (tokyo.s / 60) * TAU - Math.PI / 2;
      c.save();
      c.translate(cx, sub6Y);
      c.rotate(sec6Ang);
      c.strokeStyle = "#183052";
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(-5, 0);
      c.lineTo(subR - 5, 0);
      c.stroke();
      c.fillStyle = "#b98434";
      c.beginPath();
      c.arc(0, 0, 2.4, 0, TAU);
      c.fill();
      c.restore();

      // Open-Heart Mechanical Escapement Aperture at 9 o'clock (Balance Wheel + Ruby + 2 Slotted Screws!)
      const escX = cx - 64;
      const escY = cy;
      const escR = 27;
      c.save();
      c.beginPath();
      c.arc(escX, escY, escR, 0, TAU);
      c.clip();
      // Deep perlage dark brass plate
      const plateG = c.createRadialGradient(escX, escY, 2, escX, escY, escR);
      plateG.addColorStop(0, "#38291b");
      plateG.addColorStop(1, "#16100a");
      c.fillStyle = plateG;
      c.fillRect(escX - escR, escY - escR, escR * 2, escR * 2);

      // Oscillating brass balance wheel + hairspring
      const oscAng = Math.sin(watch.balancePhase) * 0.44;
      c.save();
      c.translate(escX, escY);
      c.rotate(oscAng);
      // Coiled blued hairspring
      c.strokeStyle = "rgba(92,150,218,0.72)";
      c.lineWidth = 0.85;
      c.beginPath();
      for (let t = 0; t < 18; t += 0.35) {
        const sr = 2.5 + t * 0.44;
        const sx = Math.cos(t) * sr;
        const sy = Math.sin(t) * sr;
        if (t === 0) c.moveTo(sx, sy);
        else c.lineTo(sx, sy);
      }
      c.stroke();
      // Brass balance rim & spokes
      c.strokeStyle = "#e8be66";
      c.lineWidth = 3.2;
      c.beginPath();
      c.arc(0, 0, 19.5, 0, TAU);
      c.stroke();
      c.lineWidth = 1.6;
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * TAU;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(Math.cos(a) * 19, Math.sin(a) * 19);
        c.stroke();
      }
      c.restore();

      // Engraved brass balance cock bridge + 2 real slotted micro-screws + crimson ruby chaton
      const bridgeG = c.createLinearGradient(escX - 24, escY - 12, escX + 18, escY + 14);
      bridgeG.addColorStop(0, "#754c18");
      bridgeG.addColorStop(0.5, "#f3d58a");
      bridgeG.addColorStop(1, "#6a4214");
      c.strokeStyle = bridgeG;
      c.lineWidth = 6.5;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(escX - 24, escY - 8);
      c.quadraticCurveTo(escX - 4, escY - 2, escX + 20, escY + 10);
      c.stroke();

      drawBrassScrew(c, escX - 18, escY - 7, 3.6, 0.6);
      drawBrassScrew(c, escX + 15, escY + 8, 3.4, -0.8);

      // Gold chaton & ruby pivot jewel
      c.fillStyle = "#f2cf7e";
      c.beginPath();
      c.arc(escX, escY, 5.4, 0, TAU);
      c.fill();
      const rubyG = c.createRadialGradient(escX - 1, escY - 1, 0.5, escX, escY, 3.6);
      rubyG.addColorStop(0, "#ff7c94");
      rubyG.addColorStop(0.55, "#b81834");
      rubyG.addColorStop(1, "#5e0818");
      c.fillStyle = rubyG;
      c.beginPath();
      c.arc(escX, escY, 3.6, 0, TAU);
      c.fill();
      c.restore();

      // Beveled brass rim around escapement window
      c.strokeStyle = "#b88636";
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(escX, escY, escR, 0, TAU);
      c.stroke();

      // Power Reserve Sector Gauge at 3 o'clock (上链动储)
      const prX = cx + 64;
      const prY = cy + 6;
      const prR = 26;
      c.save();
      c.strokeStyle = "rgba(62,44,22,0.52)";
      c.lineWidth = 1.1;
      c.beginPath();
      c.arc(prX, prY, prR, -Math.PI * 0.84, -Math.PI * 0.16);
      c.stroke();
      // Coloured reserve arc
      c.strokeStyle = watch.powerDisplay < 0.2 ? "#a82824" : "#9c6d24";
      c.lineWidth = 3.2;
      c.beginPath();
      c.arc(prX, prY, prR - 3, -Math.PI * 0.84, -Math.PI * 0.84 + Math.PI * 0.68 * watch.powerDisplay);
      c.stroke();
      c.fillStyle = "#5a4228";
      c.font = "600 7.5px Georgia, serif";
      c.fillText("E", prX - 24, prY - 12);
      c.fillText("F", prX + 24, prY - 12);
      c.font = "500 7px Georgia, serif";
      c.fillText("RES.", prX, prY + 9);
      const prAng = -Math.PI * 0.84 + Math.PI * 0.68 * watch.powerDisplay;
      c.strokeStyle = "#183052";
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(prX, prY);
      c.lineTo(prX + Math.cos(prAng) * (prR - 5), prY + Math.sin(prAng) * (prR - 5));
      c.stroke();
      c.fillStyle = "#c08d38";
      c.beginPath();
      c.arc(prX, prY, 2.5, 0, TAU);
      c.fill();
      c.restore();

      // Main Blued-Steel Breguet Hour & Minute Hands (Live Tokyo Time)
      const hAng = ((tokyo.h % 12) + tokyo.m / 60) * (TAU / 12) - Math.PI / 2;
      const mAng = (tokyo.m + tokyo.s / 60) * (TAU / 60) - Math.PI / 2;

      function drawBreguetHand(angle, len, width, ringAt) {
        c.save();
        // Cast shadow onto enamel dial
        c.translate(cx + 3, cy + 4);
        c.rotate(angle);
        c.strokeStyle = "rgba(18,12,6,0.28)";
        c.lineWidth = width;
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(-14, 0);
        c.lineTo(len, 0);
        c.stroke();
        c.restore();

        c.save();
        c.translate(cx, cy);
        c.rotate(angle);
        const hg = c.createLinearGradient(0, -width, 0, width);
        hg.addColorStop(0, "#3a69a8");
        hg.addColorStop(0.5, "#142744");
        hg.addColorStop(1, "#0a1426");
        c.fillStyle = hg;
        c.strokeStyle = hg;
        c.lineWidth = width;
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(-15, 0);
        c.lineTo(ringAt - 6, 0);
        c.stroke();
        // Breguet moon-eye ring
        c.lineWidth = Math.max(1.6, width * 0.56);
        c.beginPath();
        c.arc(ringAt, 0, 5.5, 0, TAU);
        c.stroke();
        // Tapered pointer tip
        c.beginPath();
        c.moveTo(ringAt + 5, -width * 0.45);
        c.lineTo(len, 0);
        c.lineTo(ringAt + 5, width * 0.45);
        c.closePath();
        c.fill();
        c.restore();
      }
      drawBreguetHand(hAng, 72, 4.4, 48);
      drawBreguetHand(mAng, 108, 3.3, 76);

      // Central Chronograph Sweep Seconds Hand (Heat-blued needle with gilded tear-drop tail)
      const cSecAng = (watch.chronoDisplay / 60) * TAU - Math.PI / 2;
      c.save();
      c.translate(cx + 3.5, cy + 4.5);
      c.rotate(cSecAng);
      c.strokeStyle = "rgba(18,12,6,0.28)";
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(-26, 0);
      c.lineTo(dR - 11, 0);
      c.stroke();
      c.restore();

      c.save();
      c.translate(cx, cy);
      c.rotate(cSecAng);
      c.strokeStyle = "#9c2420";
      c.lineWidth = 1.65;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(-26, 0);
      c.lineTo(dR - 11, 0);
      c.stroke();
      c.fillStyle = "#b42b26";
      c.beginPath();
      c.ellipse(-20, 0, 6.5, 3.2, 0, 0, TAU);
      c.fill();
      c.restore();

      // Center brass pinion cap
      const pinG = c.createRadialGradient(cx - 2, cy - 2, 0.5, cx, cy, 6.5);
      pinG.addColorStop(0, "#fff5cc");
      pinG.addColorStop(0.55, "#c9963e");
      pinG.addColorStop(1, "#5c3810");
      c.fillStyle = pinG;
      c.beginPath();
      c.arc(cx, cy, 6.5, 0, TAU);
      c.fill();

      // Inner bezel recess shadow
      const innerSh = c.createRadialGradient(cx, cy, dR - 14, cx, cy, dR);
      innerSh.addColorStop(0, "rgba(0,0,0,0)");
      innerSh.addColorStop(1, "rgba(28,16,6,0.46)");
      c.fillStyle = innerSh;
      c.fillRect(cx - dR, cy - dR, dR * 2, dR * 2);

      // Domed Mineral Crystal Glass Reflection & Specular Crescent
      const glassG = c.createLinearGradient(cx - dR, cy - dR, cx + dR * 0.65, cy + dR * 0.65);
      glassG.addColorStop(0, dim ? "rgba(216,236,255,0.22)" : "rgba(255,249,232,0.26)");
      glassG.addColorStop(0.32, "rgba(255,248,228,0.06)");
      glassG.addColorStop(0.52, "rgba(255,255,255,0)");
      glassG.addColorStop(0.88, "rgba(255,232,180,0.08)");
      glassG.addColorStop(1, "rgba(255,244,210,0.16)");
      c.fillStyle = glassG;
      c.beginPath();
      c.arc(cx, cy, dR, 0, TAU);
      c.fill();

      c.strokeStyle = dim ? "rgba(214,236,255,0.34)" : "rgba(255,250,235,0.42)";
      c.lineWidth = 3.6;
      c.lineCap = "round";
      c.beginPath();
      c.arc(cx, cy, dR - 9, -Math.PI * 0.84, -Math.PI * 0.34);
      c.stroke();

      // Dynamic shadow cast by the hinged brass lid onto the enamel dial as it opens/closes
      if (watch.lidPos < 0.88) {
        const coverShadow = clamp(1 - watch.lidPos * 1.15, 0, 0.72);
        const shEdge = hingeX + (lidR * 2) * Math.max(0, cosLid);
        const lg = c.createLinearGradient(hingeX, cy, Math.max(hingeX + 24, shEdge + 46), cy);
        lg.addColorStop(0, "rgba(8,4,1," + coverShadow.toFixed(3) + ")");
        lg.addColorStop(0.7, "rgba(8,4,1," + (coverShadow * 0.55).toFixed(3) + ")");
        lg.addColorStop(1, "rgba(8,4,1,0)");
        c.fillStyle = lg;
        c.fillRect(cx - dR, cy - dR, dR * 2, dR * 2);
      }
      c.restore();

      // 8. HINGED HUNTER-CASE BRASS LID (3D Hinge Projection: Outer Guilloché <-> Inner Perlage)
      c.save();
      c.translate(hingeX, hingeY);
      const sx = cosLid;
      const absSx = Math.abs(sx);

      // Draw lid brass rim edge thickness when partially swung (visible around 90°)
      if (sinLid > 0.14) {
        const rimW = 8.5 * sinLid;
        const rimG = c.createLinearGradient(-rimW, -lidR, rimW, lidR);
        rimG.addColorStop(0, "#5c3610");
        rimG.addColorStop(0.45, "#fae29f");
        rimG.addColorStop(1, "#4d2c0d");
        c.fillStyle = rimG;
        c.beginPath();
        c.ellipse(lidR * sx - Math.sign(sx || 1) * rimW * 0.35, 0, Math.max(4, lidR * absSx + rimW * 0.5), lidR, 0, 0, TAU);
        c.fill();
      }

      if (absSx > 0.02) {
        c.save();
        c.scale(sx, 1);
        c.translate(lidR, 0);

        if (sx > 0) {
          // OUTER HUNTER LID: Domed Brushed Brass + Sunburst Guilloché + Engraved Shield Crest
          const lidG = c.createLinearGradient(-lidR, -lidR, lidR, lidR);
          const glint = (1 - watch.lidPos) * 0.16;
          lidG.addColorStop(0, "#f9e3a4");
          lidG.addColorStop(clamp(0.28 + glint, 0.1, 0.5), "#d3a04a");
          lidG.addColorStop(0.62, "#87561c");
          lidG.addColorStop(0.86, "#dfaf5b");
          lidG.addColorStop(1, "#553210");
          c.fillStyle = lidG;
          c.beginPath();
          c.arc(0, 0, lidR, 0, TAU);
          c.fill();

          c.save();
          c.beginPath();
          c.arc(0, 0, lidR, 0, TAU);
          c.clip();
          const pat = c.createPattern(brassTile, "repeat");
          if (pat) {
            c.fillStyle = pat;
            c.fillRect(-lidR, -lidR, lidR * 2, lidR * 2);
          }

          // Engine-turned sunburst guilloché rays
          c.strokeStyle = "rgba(74,42,12,0.28)";
          c.lineWidth = 0.9;
          for (let i = 0; i < 72; i++) {
            const a = (i / 72) * TAU;
            c.beginPath();
            c.moveTo(Math.cos(a) * 44, Math.sin(a) * 44);
            c.lineTo(Math.cos(a) * (lidR - 18), Math.sin(a) * (lidR - 18));
            c.stroke();
          }

          // Concentric beaded & milled ornamental rings
          c.strokeStyle = "rgba(56,31,9,0.58)";
          c.lineWidth = 2;
          c.beginPath();
          c.arc(0, 0, lidR - 12, 0, TAU);
          c.stroke();
          c.strokeStyle = "rgba(255,244,204,0.44)";
          c.lineWidth = 1.2;
          c.beginPath();
          c.arc(0, 0, lidR - 15, 0, TAU);
          c.stroke();
          c.strokeStyle = "rgba(68,38,10,0.45)";
          c.lineWidth = 1.2;
          c.beginPath();
          c.arc(0, 0, lidR - 22, 0, TAU);
          c.stroke();

          // Beaded pearls along inner ring
          for (let i = 0; i < 48; i++) {
            const a = (i / 48) * TAU;
            c.fillStyle = i % 2 ? "rgba(255,242,198,0.52)" : "rgba(64,36,10,0.42)";
            c.beginPath();
            c.arc(Math.cos(a) * (lidR - 18.5), Math.sin(a) * (lidR - 18.5), 1.35, 0, TAU);
            c.fill();
          }

          // Central Engraved Heraldic Cartouche Shield
          const shG = c.createLinearGradient(-44, -52, 44, 52);
          shG.addColorStop(0, "#fce7aa");
          shG.addColorStop(0.5, "#c5903c");
          shG.addColorStop(1, "#704514");
          c.fillStyle = shG;
          c.beginPath();
          c.ellipse(0, 0, 44, 54, 0, 0, TAU);
          c.fill();
          c.strokeStyle = "rgba(56,31,9,0.72)";
          c.lineWidth = 1.8;
          c.stroke();
          c.strokeStyle = "rgba(255,244,206,0.5)";
          c.lineWidth = 1;
          c.beginPath();
          c.ellipse(0, 0, 38, 48, 0, 0, TAU);
          c.stroke();

          // Engraved compass star & inscription inside shield
          c.strokeStyle = "#4b2a0c";
          c.fillStyle = "#4b2a0c";
          c.lineWidth = 1.3;
          c.beginPath();
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * TAU - Math.PI / 2;
            const rr = k % 2 === 0 ? 15 : 5;
            if (k === 0) c.moveTo(Math.cos(a) * rr, -12 + Math.sin(a) * rr);
            else c.lineTo(Math.cos(a) * rr, -12 + Math.sin(a) * rr);
          }
          c.closePath();
          c.fill();
          c.font = "700 10.5px Georgia, serif";
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.fillText("TOKYO", 0, 14);
          c.font = "600 9px Georgia, serif";
          c.fillText("NO. 01", 0, 28);

          // Honest wear patina & micro-scratches on outer lid
          c.strokeStyle = "rgba(255,246,214,0.22)";
          c.lineWidth = 0.85;
          c.beginPath();
          c.moveTo(52, -74);
          c.lineTo(78, -56);
          c.moveTo(-72, 62);
          c.lineTo(-48, 76);
          c.stroke();

          // Moving specular band as lid turns
          const specShift = (watch.lidPos - 0.12) * 180;
          const specG = c.createLinearGradient(-lidR + specShift, -lidR, lidR * 0.4 + specShift, lidR);
          specG.addColorStop(0, "rgba(255,250,230,0)");
          specG.addColorStop(0.45, "rgba(255,250,224,0.26)");
          specG.addColorStop(0.55, "rgba(255,250,224,0)");
          c.fillStyle = specG;
          c.fillRect(-lidR, -lidR, lidR * 2, lidR * 2);
          c.restore();

          c.strokeStyle = "rgba(44,24,6,0.75)";
          c.lineWidth = 2;
          c.beginPath();
          c.arc(0, 0, lidR, 0, TAU);
          c.stroke();
        } else {
          // INNER LID FACE (revealed past 90°): Engine-turned Perlage + Stamped Watchmaker Hallmark
          const inG = c.createRadialGradient(-18, -18, 10, 0, 0, lidR);
          inG.addColorStop(0, "#ebd194");
          inG.addColorStop(0.65, "#b7883d");
          inG.addColorStop(1, "#694417");
          c.fillStyle = inG;
          c.beginPath();
          c.arc(0, 0, lidR, 0, TAU);
          c.fill();

          c.save();
          c.beginPath();
          c.arc(0, 0, lidR - 8, 0, TAU);
          c.clip();
          // Engine-turned circular perlage spots
          for (let ring = 22; ring < lidR; ring += 24) {
            const cnt = Math.round((TAU * ring) / 22);
            for (let k = 0; k < cnt; k++) {
              const a = (k / cnt) * TAU;
              const px = Math.cos(a) * ring;
              const py = Math.sin(a) * ring;
              c.strokeStyle = "rgba(255,245,210,0.22)";
              c.lineWidth = 1;
              c.beginPath();
              c.arc(px, py, 10, 0, TAU);
              c.stroke();
            }
          }
          // Flip text horizontally back so stamped inner hallmark reads cleanly!
          c.scale(-1, 1);
          c.fillStyle = "rgba(62,36,10,0.76)";
          c.font = "600 11px Georgia, serif";
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.fillText("CALIBRE 106", 0, -14);
          c.font = "500 9px Georgia, serif";
          c.fillText("17 JEWELS · SWISS ESC.", 0, 6);
          c.fillText("TOKYO ARCHIVE", 0, 24);
          // Watchmaker service needle scratch
          c.strokeStyle = "rgba(255,246,216,0.26)";
          c.lineWidth = 0.7;
          c.beginPath();
          c.moveTo(-42, 54);
          c.lineTo(-14, 64);
          c.stroke();
          c.restore();

          // Machined inner lip rim
          c.strokeStyle = "#f2d68d";
          c.lineWidth = 7;
          c.beginPath();
          c.arc(0, 0, lidR - 4, 0, TAU);
          c.stroke();
          c.strokeStyle = "rgba(44,24,6,0.72)";
          c.lineWidth = 1.8;
          c.beginPath();
          c.arc(0, 0, lidR, 0, TAU);
          c.stroke();
        }
        c.restore();
      }
      c.restore();
    }

    // -----------------------------------------------------------------------
    // 9. MACRO AAA RENDERER — LOCKER VINTAGE BASEBALL UMPIRE COUNTER
    // -----------------------------------------------------------------------
    function getUmpireGeometry() {
      const cx = 320 + umpire.recoilX;
      const cy = 336 + umpire.recoilY;
      return {
        cx, cy,
        w: 326,
        h: 414,
        reset: { x: cx, y: cy - 228 + umpire.resetPlunger * 13, r: 30 },
        windows: [
          { idx: 0, x: cx - 74, y: cy - 84, r: 46, wheelX: cx - 166, wheelY: cy - 84, dir: "v", w: 30, h: 108 },
          { idx: 1, x: cx + 74, y: cy - 84, r: 46, wheelX: cx + 166, wheelY: cy - 84, dir: "v", w: 30, h: 108 },
          { idx: 2, x: cx,      y: cy + 94, r: 46, wheelX: cx,       wheelY: cy + 210, dir: "h", w: 116, h: 28 }
        ]
      };
    }

    function drawUmpireBodyPath(c, cx, cy, w, h) {
      const x0 = cx - w / 2;
      const x1 = cx + w / 2;
      const y0 = cy - h / 2;
      const y1 = cy + h / 2;
      const cr = 40;
      c.beginPath();
      c.moveTo(x0 + cr, y0);
      c.lineTo(x1 - cr, y0);
      c.quadraticCurveTo(x1, y0, x1, y0 + cr);
      // Right upper thumb scallop for STRIKE wheel
      c.lineTo(x1, cy - 136);
      c.quadraticCurveTo(x1 - 14, cy - 84, x1, cy - 32);
      c.lineTo(x1, y1 - cr);
      c.quadraticCurveTo(x1, y1, x1 - cr, y1);
      // Bottom center thumb scallop for OUT wheel
      c.lineTo(cx + 58, y1);
      c.quadraticCurveTo(cx, y1 - 13, cx - 58, y1);
      c.lineTo(x0 + cr, y1);
      c.quadraticCurveTo(x0, y1, x0, y1 - cr);
      // Left upper thumb scallop for BALL wheel
      c.lineTo(x0, cy - 32);
      c.quadraticCurveTo(x0 + 14, cy - 84, x0, cy - 136);
      c.lineTo(x0, y0 + cr);
      c.quadraticCurveTo(x0, y0, x0 + cr, y0);
      c.closePath();
    }

    function drawUmpireMacro() {
      const c = macroCtx;
      if (!c) return;
      c.setTransform(macroScale, 0, 0, macroScale, 0, 0);
      c.clearRect(0, 0, MACRO_SIZE, MACRO_SIZE);

      const dim = isLightOff();
      const g = getUmpireGeometry();
      const { cx, cy, w, h } = g;

      // 1. Grounded Oak Desk Contact Shadow
      c.save();
      const shX = dim ? 6 : 16;
      const shY = dim ? 16 : 22;
      c.filter = "blur(18px)";
      c.fillStyle = "rgba(2,2,4,0.72)";
      drawUmpireBodyPath(c, cx + shX, cy + shY, w * 1.02, h * 1.02);
      c.fill();
      c.filter = "none";
      c.restore();

      // 2. Top Knurled Brass RESET Spring Plunger
      c.save();
      const rx = g.reset.x;
      const ry = g.reset.y;
      // Threaded shoulder collar
      const colG = c.createLinearGradient(rx - 28, 0, rx + 28, 0);
      colG.addColorStop(0, "#3b230a");
      colG.addColorStop(0.28, "#e6be6c");
      colG.addColorStop(0.55, "#8f5f22");
      colG.addColorStop(0.85, "#f0cf82");
      colG.addColorStop(1, "#331d08");
      c.fillStyle = colG;
      c.beginPath();
      c.roundRect(rx - 26, cy - h / 2 - 14, 52, 22, 5);
      c.fill();
      // Plunger shaft
      c.fillStyle = "#8a94a0";
      c.fillRect(rx - 12, ry + 8, 24, (cy - h / 2 - 10) - (ry + 8) + 6);
      // Crimson enamel collar band
      c.fillStyle = "#982226";
      c.beginPath();
      c.roundRect(rx - 22, ry + 4, 44, 7, 2);
      c.fill();
      // Knurled brass plunger cap
      const capG = c.createLinearGradient(rx - 30, 0, rx + 30, 0);
      capG.addColorStop(0, "#4c2c0e");
      capG.addColorStop(0.24, "#f4d78e");
      capG.addColorStop(0.5, "#b37c2e");
      capG.addColorStop(0.78, "#fae3a4");
      capG.addColorStop(1, "#3d2209");
      c.fillStyle = capG;
      c.beginPath();
      c.roundRect(rx - 30, ry - 15, 60, 21, 7);
      c.fill();
      // Knurling grooves
      c.strokeStyle = "rgba(44,24,6,0.56)";
      c.lineWidth = 1.4;
      for (let kx = -24; kx <= 24; kx += 5) {
        c.beginPath();
        c.moveTo(rx + kx, ry - 13);
        c.lineTo(rx + kx, ry + 4);
        c.stroke();
      }
      c.strokeStyle = "rgba(38,20,6,0.72)";
      c.lineWidth = 1.5;
      c.beginPath();
      c.roundRect(rx - 30, ry - 15, 60, 21, 7);
      c.stroke();
      c.restore();

      // 3. Exposed Serrated Mechanical Ratchet Thumbwheels (Behind Case Scallops)
      g.windows.forEach(win => {
        const wh = umpire.wheels[win.idx];
        c.save();
        if (win.dir === "v") {
          const leftSide = win.idx === 0;
          const x = leftSide ? win.wheelX - 18 : win.wheelX - 12;
          const y = win.wheelY - win.h / 2;
          const wg = c.createLinearGradient(x, y, x + win.w, y);
          wg.addColorStop(0, "#171a20");
          wg.addColorStop(0.42, "#4b525c");
          wg.addColorStop(0.65, "#232830");
          wg.addColorStop(1, "#0f1216");
          c.fillStyle = wg;
          c.beginPath();
          c.roundRect(x, y, win.w, win.h, 8);
          c.fill();

          // Moving serrated teeth synced directly to wh.pos
          c.save();
          c.beginPath();
          c.roundRect(x, y, win.w, win.h, 8);
          c.clip();
          const pitch = 11;
          const shift = ((wh.pos * 33) % pitch + pitch) % pitch;
          for (let ty = y - pitch; ty < y + win.h + pitch; ty += pitch) {
            const yy = ty + shift;
            c.fillStyle = "rgba(218,184,116,0.44)";
            c.fillRect(x, yy, win.w, 3);
            c.fillStyle = "rgba(6,8,12,0.82)";
            c.fillRect(x, yy + 3, win.w, 3.2);
          }
          // Cylindrical shading top-to-bottom
          const cyl = c.createLinearGradient(0, y, 0, y + win.h);
          cyl.addColorStop(0, "rgba(0,0,0,0.68)");
          cyl.addColorStop(0.26, "rgba(255,255,255,0.08)");
          cyl.addColorStop(0.52, "rgba(255,248,224,0.14)");
          cyl.addColorStop(0.8, "rgba(0,0,0,0.22)");
          cyl.addColorStop(1, "rgba(0,0,0,0.72)");
          c.fillStyle = cyl;
          c.fillRect(x, y, win.w, win.h);
          c.restore();

          c.strokeStyle = "rgba(18,22,28,0.85)";
          c.lineWidth = 1.6;
          c.beginPath();
          c.roundRect(x, y, win.w, win.h, 8);
          c.stroke();
        } else {
          // Bottom-center horizontal serrated OUT wheel
          const x = win.wheelX - win.w / 2;
          const y = win.wheelY - 14;
          const wg = c.createLinearGradient(x, y, x, y + win.h);
          wg.addColorStop(0, "#14181e");
          wg.addColorStop(0.45, "#4d5560");
          wg.addColorStop(1, "#12151a");
          c.fillStyle = wg;
          c.beginPath();
          c.roundRect(x, y, win.w, win.h, 8);
          c.fill();

          c.save();
          c.beginPath();
          c.roundRect(x, y, win.w, win.h, 8);
          c.clip();
          const pitch = 11;
          const shift = ((wh.pos * 33) % pitch + pitch) % pitch;
          for (let tx = x - pitch; tx < x + win.w + pitch; tx += pitch) {
            const xx = tx + shift;
            c.fillStyle = "rgba(218,184,116,0.44)";
            c.fillRect(xx, y, 3, win.h);
            c.fillStyle = "rgba(6,8,12,0.82)";
            c.fillRect(xx + 3, y, 3.2, win.h);
          }
          const cyl = c.createLinearGradient(x, 0, x + win.w, 0);
          cyl.addColorStop(0, "rgba(0,0,0,0.68)");
          cyl.addColorStop(0.28, "rgba(255,255,255,0.08)");
          cyl.addColorStop(0.52, "rgba(255,248,224,0.14)");
          cyl.addColorStop(1, "rgba(0,0,0,0.72)");
          c.fillStyle = cyl;
          c.fillRect(x, y, win.w, win.h);
          c.restore();

          c.strokeStyle = "rgba(18,22,28,0.85)";
          c.lineWidth = 1.6;
          c.beginPath();
          c.roundRect(x, y, win.w, win.h, 8);
          c.stroke();
        }
        c.restore();
      });

      // 4. Machined 3D Extruded Gunmetal Side Wall
      c.save();
      const wallG = c.createLinearGradient(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2);
      wallG.addColorStop(0, "#4c5460");
      wallG.addColorStop(0.5, "#232830");
      wallG.addColorStop(1, "#0d1015");
      c.fillStyle = wallG;
      drawUmpireBodyPath(c, cx + 6, cy + 9, w, h);
      c.fill();
      c.restore();

      // 5. Main Brushed Stainless / Satin Chrome Faceplate
      c.save();
      drawUmpireBodyPath(c, cx, cy, w, h);
      const bodyG = c.createLinearGradient(cx - w * 0.55, cy - h * 0.55, cx + w * 0.55, cy + h * 0.55);
      if (dim) {
        bodyG.addColorStop(0, "#9ab0c6");
        bodyG.addColorStop(0.26, "#6b7e92");
        bodyG.addColorStop(0.54, "#4b5a6b");
        bodyG.addColorStop(0.82, "#67788a");
        bodyG.addColorStop(1, "#35414f");
      } else {
        bodyG.addColorStop(0, "#e7e4dc");
        bodyG.addColorStop(0.24, "#b8bcc2");
        bodyG.addColorStop(0.52, "#7e858e");
        bodyG.addColorStop(0.78, "#aeb3b9");
        bodyG.addColorStop(1, "#575e66");
      }
      c.fillStyle = bodyG;
      c.fill();

      // Brushed stainless texture + honest thumb-wear patina around cutouts
      c.save();
      c.clip();
      const pat = c.createPattern(steelTile, "repeat");
      if (pat) {
        c.fillStyle = pat;
        c.fillRect(cx - w / 2, cy - h / 2, w, h);
      }
      // Subtle warm directional sheen from upper-left banker's lamp
      const sheen = c.createRadialGradient(cx - 95, cy - 135, 16, cx - 50, cy - 70, 290);
      sheen.addColorStop(0, dim ? "rgba(186,222,255,0.22)" : "rgba(255,236,192,0.28)");
      sheen.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = sheen;
      c.fillRect(cx - w / 2, cy - h / 2, w, h);

      // Subtle patina darkening near the three finger scallops
      for (const [px, py] of [[cx - w / 2, cy - 84], [cx + w / 2, cy - 84], [cx, cy + h / 2]]) {
        const patG = c.createRadialGradient(px, py, 6, px, py, 56);
        patG.addColorStop(0, "rgba(18,16,14,0.24)");
        patG.addColorStop(1, "rgba(18,16,14,0)");
        c.fillStyle = patG;
        c.fillRect(px - 60, py - 60, 120, 120);
      }

      // Authentic fine hairline usage scuffs along lower steel chamfer
      c.strokeStyle = "rgba(255,255,255,0.24)";
      c.lineWidth = 0.85;
      c.beginPath();
      c.moveTo(cx - 118, cy + 124);
      c.lineTo(cx - 86, cy + 138);
      c.moveTo(cx + 88, cy + 114);
      c.lineTo(cx + 116, cy + 96);
      c.moveTo(cx - 32, cy - 154);
      c.lineTo(cx + 8, cy - 148);
      c.stroke();
      c.restore();

      // Machined bright beveled outer edge & recessed inner groove
      const rimG = c.createLinearGradient(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2);
      rimG.addColorStop(0, "rgba(255,252,242,0.75)");
      rimG.addColorStop(0.5, "rgba(140,150,162,0.28)");
      rimG.addColorStop(1, "rgba(18,22,28,0.72)");
      c.strokeStyle = rimG;
      c.lineWidth = 3;
      drawUmpireBodyPath(c, cx, cy, w - 1, h - 1);
      c.stroke();

      c.strokeStyle = "rgba(20,24,30,0.42)";
      c.lineWidth = 1.2;
      drawUmpireBodyPath(c, cx, cy, w - 14, h - 14);
      c.stroke();
      c.restore();

      // 6. Four Real Countersunk Slotted Steel Screws at Corners
      drawScrew(c, cx - 126, cy - 168, 9.5, 0.52);
      drawScrew(c, cx + 126, cy - 168, 9.5, -0.74);
      drawScrew(c, cx - 126, cy + 166, 9.5, 1.18);
      drawScrew(c, cx + 126, cy + 166, 9.5, -0.26);

      // 7. Recessed Stamped Header & Riveted Brass Serial Plaque (Zero Overlap with Dial Labels!)
      c.save();
      c.textAlign = "center";
      c.textBaseline = "middle";
      // Embossed stamped header
      c.fillStyle = "rgba(255,255,255,0.34)";
      c.font = "700 13px Georgia, serif";
      c.fillText("HOME PLATE", cx, cy - 175.5);
      c.fillStyle = "#22272f";
      c.fillText("HOME PLATE", cx, cy - 176.5);

      c.fillStyle = "rgba(255,255,255,0.26)";
      c.font = "600 8.5px system-ui, sans-serif";
      c.fillText("UMPIRE INDICATOR · PAT. 1958", cx, cy - 159.5);
      c.fillStyle = "#2e343e";
      c.fillText("UMPIRE INDICATOR · PAT. 1958", cx, cy - 160.5);

      // Center brass riveted badge plate positioned cleanly between upper & lower dials
      const bpY = cy + 3;
      const bpW = 152;
      const bpH = 22;
      const bpG = c.createLinearGradient(cx - bpW / 2, bpY - bpH / 2, cx + bpW / 2, bpY + bpH / 2);
      bpG.addColorStop(0, "#4a3012");
      bpG.addColorStop(0.28, "#dab062");
      bpG.addColorStop(0.65, "#9c6d28");
      bpG.addColorStop(1, "#553612");
      c.fillStyle = bpG;
      c.beginPath();
      c.roundRect(cx - bpW / 2, bpY - bpH / 2, bpW, bpH, 5);
      c.fill();
      c.strokeStyle = "rgba(28,18,6,0.72)";
      c.lineWidth = 1.2;
      c.stroke();

      // Two tiny brass rivets
      for (const rxOff of [-bpW / 2 + 9, bpW / 2 - 9]) {
        c.fillStyle = "#3a2208";
        c.beginPath();
        c.arc(cx + rxOff, bpY, 2.8, 0, TAU);
        c.fill();
        c.fillStyle = "#fae4a8";
        c.beginPath();
        c.arc(cx + rxOff - 0.6, bpY - 0.6, 1.5, 0, TAU);
        c.fill();
      }
      const isFullCount = umpire.wheels[0].value === 3 && umpire.wheels[1].value === 2;
      c.fillStyle = "#231405";
      c.font = "700 9.5px Georgia, serif";
      c.fillText(isFullCount ? "FULL COUNT · 3 - 2" : "CLUBHOUSE · NO. 17", cx, bpY + 0.5);
      c.restore();

      // 8. Three Deep-Set Beveled Glass Aperture Windows & Rolling Cylindrical Numeral Drums
      g.windows.forEach(win => {
        const wh = umpire.wheels[win.idx];
        const { x, y, r } = win;

        // Engraved labels above & below window
        c.save();
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillStyle = "rgba(255,255,255,0.34)";
        c.font = "700 11px system-ui, sans-serif";
        c.fillText(wh.code, x, y - r - 12);
        c.fillStyle = "#1f242c";
        c.fillText(wh.code, x, y - r - 13);

        c.fillStyle = "rgba(255,255,255,0.28)";
        c.font = "600 10.5px 'Noto Serif SC', sans-serif";
        c.fillText(wh.name, x, y + r + 15);
        c.fillStyle = "#242a34";
        c.fillText(wh.name, x, y + r + 14);
        c.restore();

        // Outer machined brass/chrome bezel ring
        const bzG = c.createLinearGradient(x - r, y - r, x + r, y + r);
        bzG.addColorStop(0, "#3a4048");
        bzG.addColorStop(0.45, "#cfd6de");
        bzG.addColorStop(0.82, "#5b636e");
        bzG.addColorStop(1, "#eceff2");
        c.fillStyle = bzG;
        c.beginPath();
        c.arc(x, y, r + 5, 0, TAU);
        c.fill();

        // Recessed cylindrical black-enamel numeral drum
        c.save();
        c.beginPath();
        c.arc(x, y, r - 1, 0, TAU);
        c.clip();

        const drumG = c.createLinearGradient(x, y - r, x, y + r);
        drumG.addColorStop(0, "#05070a");
        drumG.addColorStop(0.26, "#191e26");
        drumG.addColorStop(0.50, "#242b35");
        drumG.addColorStop(0.76, "#171c24");
        drumG.addColorStop(1, "#040608");
        c.fillStyle = drumG;
        c.fillRect(x - r, y - r, r * 2, r * 2);

        // Draw rolling numerals along the cylindrical drum surface (prev, current, next)
        const baseInt = Math.floor(wh.pos);
        const frac = wh.pos - baseInt;
        const stepSpan = r * 1.48;
        c.textAlign = "center";
        c.textBaseline = "middle";

        for (let off = -1; off <= 2; off++) {
          const dVal = ((baseInt + off) % wh.mod + wh.mod) % wh.mod;
          const rel = off - frac;
          if (Math.abs(rel) > 1.25) continue;
          const offsetPx = rel * stepSpan;
          const curveAngle = clamp(rel * 1.18, -1.45, 1.45);
          const foreshorten = Math.max(0.15, Math.cos(curveAngle));
          const alpha = clamp(1 - Math.abs(rel) * 0.78, 0.12, 1);

          c.save();
          if (win.dir === "v") {
            c.translate(x, y + offsetPx);
            c.scale(1, foreshorten);
          } else {
            c.translate(x + offsetPx, y);
            c.scale(foreshorten, 1);
          }
          const isWarn = (wh.key === "ball" && dVal === 3) || (wh.key !== "ball" && dVal === 2);
          c.fillStyle = isWarn
            ? (wh.key === "ball" ? "rgba(248,208,116," + alpha + ")" : "rgba(238,104,96," + alpha + ")")
            : "rgba(246,240,228," + alpha + ")";
          c.font = "700 50px Georgia, 'Times New Roman', serif";
          c.fillText(String(dVal), 0, 2);
          c.restore();
        }

        // Deep aperture edge vignette shadow
        const vig = c.createRadialGradient(x, y, r * 0.56, x, y, r);
        vig.addColorStop(0, "rgba(0,0,0,0)");
        vig.addColorStop(1, "rgba(0,0,0,0.72)");
        c.fillStyle = vig;
        c.fillRect(x - r, y - r, r * 2, r * 2);

        // Beveled mineral glass lens dome reflection
        const lensG = c.createLinearGradient(x - r, y - r, x + r * 0.6, y + r * 0.6);
        lensG.addColorStop(0, "rgba(255,255,255,0.28)");
        lensG.addColorStop(0.36, "rgba(255,255,255,0.06)");
        lensG.addColorStop(0.55, "rgba(255,255,255,0)");
        lensG.addColorStop(1, "rgba(220,236,255,0.12)");
        c.fillStyle = lensG;
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.fill();

        c.strokeStyle = "rgba(255,255,255,0.42)";
        c.lineWidth = 2.6;
        c.lineCap = "round";
        c.beginPath();
        c.arc(x, y, r - 6, -Math.PI * 0.85, -Math.PI * 0.28);
        c.stroke();
        c.restore();

        // Inner dark aperture ring
        c.strokeStyle = "rgba(8,10,14,0.88)";
        c.lineWidth = 1.6;
        c.beginPath();
        c.arc(x, y, r - 1, 0, TAU);
        c.stroke();
      });
    }

    // -----------------------------------------------------------------------
    // 10. TIME-STEPPED SPRING & DAMPING ENGINE (ZERO IDLE RAF!)
    // -----------------------------------------------------------------------
    let activeKind = null; // "watch" | "umpire" | null
    let activeTrigger = null;
    let rafId = 0;
    let reducedTimer = 0;
    let lastFrameTime = 0;
    let returnTimer = 0;
    let drag = null;

    function watchNeedsAnim() {
      if (Math.abs(watch.lidPos - watch.lidTarget) > 0.0012 || Math.abs(watch.lidVel) > 0.004) return true;
      if (Math.abs(watch.crownAngle - watch.crownTarget) > 0.003 || Math.abs(watch.crownVel) > 0.01) return true;
      if (Math.abs(watch.powerDisplay - watch.power) > 0.002) return true;
      if (watch.plungerStart > 0.004 || watch.plungerReset > 0.004 || watch.plungerCrown > 0.004) return true;
      if (watch.flybackActive) return true;
      if (!isReduced() && watch.running && watch.power > 0.002 && watch.lidPos > 0.05) return true;
      return false;
    }

    function umpireNeedsAnim() {
      if (umpire.resetPlunger > 0.004 || Math.abs(umpire.resetVel) > 0.005) return true;
      if (Math.abs(umpire.recoilX) > 0.04 || Math.abs(umpire.recoilY) > 0.04 ||
          Math.abs(umpire.recoilVx) > 0.1 || Math.abs(umpire.recoilVy) > 0.1) return true;
      for (const w of umpire.wheels) {
        if (Math.abs(w.pos - w.target) > 0.0012 || Math.abs(w.vel) > 0.004) return true;
      }
      return false;
    }

    function needsAnimation() {
      if (!dialog.open || document.hidden || !activeKind) return false;
      if (drag) return false; // Drag renders directly on pointermove
      return activeKind === "watch" ? watchNeedsAnim() : umpireNeedsAnim();
    }

    function stopLoop() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (reducedTimer) {
        clearInterval(reducedTimer);
        reducedTimer = 0;
      }
    }

    function scheduleLoop() {
      if (!dialog.open || document.hidden || !activeKind) {
        stopLoop();
        return;
      }
      // In reduced-motion mode, never run 60fps rAF; use a 1s interval ONLY if watch chrono is running
      if (isReduced()) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (activeKind === "watch" && watch.running && watch.power > 0.002 && watch.lidTarget > 0.5) {
          if (!reducedTimer) {
            reducedTimer = setInterval(() => {
              if (!dialog.open || document.hidden || !watch.running || activeKind !== "watch") {
                stopLoop();
                return;
              }
              watch.chronoSec += 1;
              watch.chronoDisplay = watch.chronoSec;
              watch.power = Math.max(0, watch.power - 0.002);
              watch.powerDisplay = watch.power;
              if (watch.power <= 0) watch.running = false;
              playWatchTick(Math.floor(watch.chronoSec) % 2 === 1);
              renderMacro();
              updateControlsUI();
              if (!watch.running) stopLoop();
            }, 1000);
          }
        } else if (reducedTimer) {
          clearInterval(reducedTimer);
          reducedTimer = 0;
        }
        return;
      }

      if (reducedTimer) {
        clearInterval(reducedTimer);
        reducedTimer = 0;
      }
      if (!rafId && needsAnimation()) {
        lastFrameTime = performance.now();
        rafId = requestAnimationFrame(stepFrame);
      }
    }

    function stepWatch(dt) {
      // Hinged brass lid damped spring (stiffness 170, damping 15 -> crisp pop with gentle settle)
      const lidF = (watch.lidTarget - watch.lidPos) * 170 - watch.lidVel * 15;
      watch.lidVel += lidF * dt;
      watch.lidPos += watch.lidVel * dt;
      if (watch.lidPos < 0) {
        watch.lidPos = 0;
        if (watch.lidVel < -0.5) watch.lidVel *= -0.22;
        else watch.lidVel = 0;
      } else if (watch.lidPos > 1.04) {
        watch.lidPos = 1.04;
        if (watch.lidVel > 0.3) watch.lidVel *= -0.25;
        else watch.lidVel = 0;
      }
      if (Math.abs(watch.lidPos - watch.lidTarget) < 0.0012 && Math.abs(watch.lidVel) < 0.004) {
        watch.lidPos = watch.lidTarget;
        watch.lidVel = 0;
      }

      // Winding crown rotation spring
      const crF = (watch.crownTarget - watch.crownAngle) * 190 - watch.crownVel * 20;
      watch.crownVel += crF * dt;
      watch.crownAngle += watch.crownVel * dt;
      if (Math.abs(watch.crownAngle - watch.crownTarget) < 0.003 && Math.abs(watch.crownVel) < 0.01) {
        watch.crownAngle = watch.crownTarget;
        watch.crownVel = 0;
      }

      // Smooth power reserve gauge needle
      watch.powerDisplay += (watch.power - watch.powerDisplay) * Math.min(1, dt * 10);
      if (Math.abs(watch.powerDisplay - watch.power) < 0.002) watch.powerDisplay = watch.power;

      // Plunger spring returns
      watch.plungerStart = Math.max(0, watch.plungerStart - dt * 6.5);
      watch.plungerReset = Math.max(0, watch.plungerReset - dt * 6.5);
      watch.plungerCrown = Math.max(0, watch.plungerCrown - dt * 6.5);

      // Chronograph flyback reset spring
      if (watch.flybackActive) {
        const curMod = ((watch.chronoDisplay % 60) + 60) % 60;
        const target = curMod > 30 ? 60 : 0;
        const err = target - curMod;
        watch.chronoVel += (err * 240 - watch.chronoVel * 19) * dt;
        let next = curMod + watch.chronoVel * dt;
        if (Math.abs(target - next) < 0.03 && Math.abs(watch.chronoVel) < 0.12) {
          watch.chronoDisplay = 0;
          watch.chronoSec = 0;
          watch.chronoVel = 0;
          watch.flybackActive = false;
        } else {
          watch.chronoDisplay = next;
        }
      } else if (watch.running && watch.power > 0.002 && watch.lidPos > 0.05) {
        watch.chronoSec += dt;
        // Authentic 5Hz mechanical escapement micro-sweep (18,000 vph)
        const beat = Math.floor(watch.chronoSec * 5);
        watch.chronoDisplay = beat / 5 + (watch.chronoSec * 5 - beat) * 0.22 * 0.2;
        watch.balancePhase += dt * 5 * Math.PI;
        watch.power = Math.max(0, watch.power - dt * 0.0022);
        if (beat !== watch.lastTickBeat) {
          watch.lastTickBeat = beat;
          playWatchTick(beat % 2 === 1);
        }
        if (watch.power <= 0.002) {
          watch.power = 0;
          watch.running = false;
          updateControlsUI();
        }
      }
    }

    function stepUmpire(dt) {
      // Reset plunger return spring
      if (umpire.resetPlunger > 0 || Math.abs(umpire.resetVel) > 0.001) {
        const rf = (0 - umpire.resetPlunger) * 240 - umpire.resetVel * 20;
        umpire.resetVel += rf * dt;
        umpire.resetPlunger = clamp(umpire.resetPlunger + umpire.resetVel * dt, 0, 1.1);
        if (umpire.resetPlunger < 0.004 && Math.abs(umpire.resetVel) < 0.005) {
          umpire.resetPlunger = 0;
          umpire.resetVel = 0;
        }
      }

      // Subtle chassis recoil spring
      umpire.recoilVx += (-umpire.recoilX * 320 - umpire.recoilVx * 22) * dt;
      umpire.recoilVy += (-umpire.recoilY * 320 - umpire.recoilVy * 22) * dt;
      umpire.recoilX += umpire.recoilVx * dt;
      umpire.recoilY += umpire.recoilVy * dt;
      if (Math.abs(umpire.recoilX) < 0.04 && Math.abs(umpire.recoilVx) < 0.1) {
        umpire.recoilX = umpire.recoilVx = 0;
      }
      if (Math.abs(umpire.recoilY) < 0.04 && Math.abs(umpire.recoilVy) < 0.1) {
        umpire.recoilY = umpire.recoilVy = 0;
      }

      // Three independent ratcheted numeral drums (lively underdamped detent spring!)
      for (const w of umpire.wheels) {
        if (Math.abs(w.pos - w.target) <= 0.0012 && Math.abs(w.vel) <= 0.004) {
          w.pos = w.target;
          w.vel = 0;
          continue;
        }
        const f = (w.target - w.pos) * 310 - w.vel * 18.5;
        w.vel += f * dt;
        w.pos += w.vel * dt;
        if (Math.abs(w.pos - w.target) <= 0.0012 && Math.abs(w.vel) <= 0.004) {
          w.pos = w.target;
          w.vel = 0;
        }
      }
    }

    function stepFrame(now) {
      rafId = 0;
      if (!dialog.open || document.hidden || !activeKind) return;
      const rawDt = clamp((now - lastFrameTime) / 1000, 0.001, 0.045);
      lastFrameTime = now;

      // Sub-step physics for numerical stability on high/low refresh displays
      const steps = rawDt > 0.014 ? 2 : 1;
      const dt = rawDt / steps;
      for (let i = 0; i < steps; i++) {
        if (activeKind === "watch") stepWatch(dt);
        else stepUmpire(dt);
      }

      renderMacro();
      if (activeKind === "watch" && watch.running) updateReadoutOnly();

      if (needsAnimation()) {
        rafId = requestAnimationFrame(stepFrame);
      } else {
        // Final settled frame; stop rAF completely until next user action!
        if (activeKind === "watch") renderWatchMini();
        else renderUmpireMini();
        updateControlsUI();
      }
    }

    function renderMacro() {
      syncMacroCanvas();
      if (activeKind === "watch") drawWatchMacro();
      else if (activeKind === "umpire") drawUmpireMacro();
    }

    // -----------------------------------------------------------------------
    // 11. ACTIONS (Watch & Umpire)
    // -----------------------------------------------------------------------
    function toggleWatchLid(forceState) {
      const next = typeof forceState === "boolean" ? (forceState ? 1 : 0) : (watch.lidTarget > 0.5 ? 0 : 1);
      if (next === watch.lidTarget && Math.abs(watch.lidPos - next) < 0.01) return;
      watch.lidTarget = next;
      watch.plungerCrown = 1;
      if (next === 0) {
        watch.running = false;
      }
      if (isReduced()) {
        watch.lidPos = next;
        watch.lidVel = 0;
        watch.plungerCrown = 0;
      } else {
        watch.lidVel = next === 1 ? 3.8 : -3.4;
      }
      playWatchLatch(next === 1);
      emitContact("coin");
      saveWatch();
      renderMacro();
      renderWatchMini();
      updateControlsUI();
      scheduleLoop();
    }

    function toggleWatchRun() {
      watch.plungerStart = 1;
      if (watch.lidTarget < 0.5) {
        // Automatically pop lid open so user sees the movement running!
        watch.lidTarget = 1;
        if (isReduced()) watch.lidPos = 1;
        else watch.lidVel = 4.0;
        playWatchLatch(true);
        saveWatch();
      }
      if (!watch.running) {
        if (watch.power < 0.05) {
          watch.power = 0.45;
          if (isReduced()) watch.powerDisplay = watch.power;
          playWatchWind();
          saveWatch();
        }
        watch.flybackActive = false;
        watch.running = true;
        watch.lastTickBeat = Math.floor(watch.chronoSec * 5);
      } else {
        watch.running = false;
      }
      playWatchPusher(false);
      emitContact("corner");
      if (isReduced()) watch.plungerStart = 0;
      renderMacro();
      updateControlsUI();
      scheduleLoop();
    }

    function resetWatchChrono() {
      watch.plungerReset = 1;
      watch.running = false;
      if (isReduced() || Math.abs(watch.chronoDisplay) < 0.05) {
        watch.chronoSec = 0;
        watch.chronoDisplay = 0;
        watch.chronoVel = 0;
        watch.flybackActive = false;
        watch.plungerReset = 0;
      } else {
        watch.flybackActive = true;
        watch.chronoVel = -18;
      }
      playWatchPusher(true);
      emitContact("coin");
      renderMacro();
      updateControlsUI();
      scheduleLoop();
    }

    function windWatch(amount = 0.18) {
      watch.power = clamp(watch.power + amount, 0, 1);
      watch.crownTarget += Math.PI * 0.55;
      watch.plungerCrown = 0.45;
      if (isReduced()) {
        watch.crownAngle = watch.crownTarget;
        watch.powerDisplay = watch.power;
        watch.plungerCrown = 0;
      }
      playWatchWind();
      emitContact("corner");
      saveWatch();
      renderMacro();
      updateControlsUI();
      scheduleLoop();
    }

    function stepUmpireWheel(idx, delta) {
      const w = umpire.wheels[idx];
      if (!w || !delta) return;
      const step = delta > 0 ? 1 : -1;
      w.target += step;
      w.value = ((Math.round(w.target) % w.mod) + w.mod) % w.mod;
      if (isReduced()) {
        w.pos = w.target;
        w.vel = 0;
      } else {
        w.vel += step * 8.5;
        if (idx === 0) umpire.recoilY += step * 2.2;
        else if (idx === 1) umpire.recoilY += step * 2.2;
        else umpire.recoilX += step * 2.2;
      }
      playUmpireClick(idx, step);
      emitContact("coin");
      saveUmpire();
      renderMacro();
      renderUmpireMini();
      updateControlsUI();
      scheduleLoop();
    }

    function resetUmpireAll() {
      umpire.resetPlunger = 1;
      umpire.resetVel = 0;
      umpire.wheels.forEach((w, idx) => {
        const curMod = ((Math.round(w.target) % w.mod) + w.mod) % w.mod;
        if (curMod !== 0) {
          w.target -= curMod;
          if (!isReduced()) w.vel = -(10 + idx * 2.4);
        }
        w.value = 0;
        if (isReduced()) {
          w.pos = w.target;
          w.vel = 0;
        }
      });
      if (isReduced()) {
        umpire.resetPlunger = 0;
        umpire.recoilX = umpire.recoilY = 0;
      } else {
        umpire.recoilVy = 44;
      }
      playUmpireReset();
      emitContact("glove");
      saveUmpire();
      renderMacro();
      renderUmpireMini();
      updateControlsUI();
      scheduleLoop();
    }

    // -----------------------------------------------------------------------
    // 12. READOUT, CONTROLS & KEYBOARD-ACCESSIBLE OVERLAY HOTSPOTS
    // -----------------------------------------------------------------------
    function formatChrono(sec) {
      const s = Math.max(0, sec);
      const mins = Math.floor(s / 60);
      const rem = s % 60;
      const whole = Math.floor(rem);
      const tenths = Math.floor((rem - whole) * 10);
      return String(mins).padStart(2, "0") + ":" + String(whole).padStart(2, "0") + "." + tenths;
    }

    function updateReadoutOnly() {
      if (activeKind === "watch") {
        const t = getTokyoTime();
        const hhmm = String(t.h).padStart(2, "0") + ":" + String(t.m).padStart(2, "0");
        const pwr = Math.round(watch.power * 100);
        if (watch.lidTarget < 0.5) {
          ksReadout.textContent = "合盖 · 东京 " + hhmm + " · 动储 " + pwr + "%";
        } else if (watch.running) {
          ksReadout.textContent = "走时 " + formatChrono(watch.chronoSec) + " · 东京 " + hhmm + " · 动储 " + pwr + "%";
        } else {
          ksReadout.textContent = "已开盖 · 计时 " + formatChrono(watch.chronoSec) + " · 动储 " + pwr + "%";
        }
      } else if (activeKind === "umpire") {
        const b = umpire.wheels[0].value;
        const s = umpire.wheels[1].value;
        const o = umpire.wheels[2].value;
        const tag = (b === 3 && s === 2) ? " · 满球数" : (o === 2 ? " · 两出局" : "");
        ksReadout.textContent = "坏球 " + b + "　·　好球 " + s + "　·　出局 " + o + tag;
      }
    }

    function updateControlsUI() {
      updateReadoutOnly();
      if (activeKind === "watch") {
        const btnLid = ksControls.querySelector('[data-act="lid"]');
        const btnRun = ksControls.querySelector('[data-act="run"]');
        if (btnLid) {
          const open = watch.lidTarget > 0.5;
          btnLid.textContent = open ? "合盖" : "开盖";
          btnLid.setAttribute("aria-pressed", String(open));
        }
        if (btnRun) {
          btnRun.textContent = watch.running ? "停止" : "启动";
          btnRun.setAttribute("aria-pressed", String(watch.running));
        }
      } else if (activeKind === "umpire") {
        umpire.wheels.forEach((w, idx) => {
          const b = ksControls.querySelector('[data-act="wheel-' + idx + '"]');
          if (b) b.textContent = w.name + " " + w.value;
        });
      }
    }

    function buildDialogControls(kind) {
      ksControls.replaceChildren();
      ksParts.replaceChildren();

      function addBtn(label, act, cls, onClick) {
        const b = document.createElement("button");
        b.type = "button";
        b.dataset.act = act;
        if (cls) b.className = cls;
        b.textContent = label;
        b.addEventListener("click", onClick);
        ksControls.appendChild(b);
        return b;
      }

      if (kind === "watch") {
        addBtn("开盖", "lid", "ks-primary", () => toggleWatchLid());
        addBtn("启动", "run", "", () => toggleWatchRun());
        addBtn("归零", "reset", "", () => resetWatchChrono());
        addBtn("上链", "wind", "", () => windWatch(0.2));
        addBtn("放回桌面", "close", "ks-close", () => closeDialog());
      } else {
        umpire.wheels.forEach((w, idx) => {
          addBtn(w.name + " " + w.value, "wheel-" + idx, idx === 0 ? "ks-primary" : "", () => stepUmpireWheel(idx, 1));
        });
        addBtn("复位", "reset", "", () => resetUmpireAll());
        addBtn("放回桌面", "close", "ks-close", () => closeDialog());
      }
      updateControlsUI();
    }

    // -----------------------------------------------------------------------
    // 13. DIRECT POINTER, TOUCH & WHEEL INTERACTION ON MACRO CANVAS
    // -----------------------------------------------------------------------
    function clientToLogical(e) {
      const r = macroCanvas.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) / Math.max(1, r.width)) * MACRO_SIZE,
        y: ((e.clientY - r.top) / Math.max(1, r.height)) * MACRO_SIZE
      };
    }

    function hitWatchPart(pt) {
      const g = getWatchGeometry();
      if (Math.hypot(pt.x - g.crown.x, pt.y - g.crown.y) <= 38) return "crown";
      if (Math.hypot(pt.x - g.pusherStart.x, pt.y - g.pusherStart.y) <= 30) return "start";
      if (Math.hypot(pt.x - g.pusherReset.x, pt.y - g.pusherReset.y) <= 30) return "reset";
      // Open inner lid on the left
      if (watch.lidPos > 0.55) {
        const lidCx = g.hingeX + (g.R - 4) * Math.cos(watch.lidPos * (138 * Math.PI / 180));
        if (Math.hypot((pt.x - lidCx) / 0.78, pt.y - g.cy) <= g.R * 0.98) return "lid-open";
      }
      // Main case / closed lid / enamel dial
      if (Math.hypot(pt.x - g.cx, pt.y - g.cy) <= g.R + 6) {
        return watch.lidPos < 0.55 ? "lid-closed" : "dial";
      }
      return null;
    }

    function hitUmpirePart(pt) {
      const g = getUmpireGeometry();
      if (Math.hypot(pt.x - g.reset.x, pt.y - g.reset.y) <= 40) return { part: "reset" };
      for (const win of g.windows) {
        if (Math.hypot(pt.x - win.x, pt.y - win.y) <= win.r + 10) {
          return { part: "wheel", idx: win.idx, dir: win.dir };
        }
        const halfW = win.dir === "v" ? 30 : win.w * 0.56;
        const halfH = win.dir === "v" ? win.h * 0.56 : 26;
        if (Math.abs(pt.x - win.wheelX) <= halfW && Math.abs(pt.y - win.wheelY) <= halfH) {
          return { part: "wheel", idx: win.idx, dir: win.dir };
        }
      }
      return null;
    }

    function cancelDrag() {
      if (!drag) return;
      const pid = drag.id;
      drag = null;
      ksStage.classList.remove("is-dragging");
      try {
        if (ksStage.hasPointerCapture(pid)) ksStage.releasePointerCapture(pid);
      } catch (_) {}
    }

    ksStage.addEventListener("pointerdown", e => {
      if (!dialog.open || !activeKind || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
      const pt = clientToLogical(e);
      if (activeKind === "watch") {
        const hit = hitWatchPart(pt);
        if (!hit) return;
        e.preventDefault();
        try { ksStage.setPointerCapture(e.pointerId); } catch (_) {}
        ksStage.classList.add("is-dragging");
        drag = {
          kind: "watch",
          id: e.pointerId,
          part: hit,
          startX: pt.x,
          startY: pt.y,
          lastX: pt.x,
          lastY: pt.y,
          lastT: performance.now(),
          vel: 0,
          moved: false,
          startLid: watch.lidPos,
          windAccum: 0
        };
        if (hit === "start") watch.plungerStart = 0.85;
        else if (hit === "reset") watch.plungerReset = 0.85;
        else if (hit === "crown") watch.plungerCrown = 0.55;
        renderMacro();
      } else if (activeKind === "umpire") {
        const hit = hitUmpirePart(pt);
        if (!hit) return;
        e.preventDefault();
        try { ksStage.setPointerCapture(e.pointerId); } catch (_) {}
        ksStage.classList.add("is-dragging");
        const wh = hit.part === "wheel" ? umpire.wheels[hit.idx] : null;
        drag = {
          kind: "umpire",
          id: e.pointerId,
          part: hit.part,
          idx: hit.idx,
          dir: hit.dir,
          startX: pt.x,
          startY: pt.y,
          lastX: pt.x,
          lastY: pt.y,
          lastT: performance.now(),
          vel: 0,
          moved: false,
          startPos: wh ? wh.pos : 0,
          lastDetent: wh ? Math.round(wh.pos) : 0
        };
        if (hit.part === "reset") {
          umpire.resetPlunger = 0.85;
          renderMacro();
        }
      }
    });

    ksStage.addEventListener("pointermove", e => {
      if (!drag || drag.id !== e.pointerId || !e.isPrimary) return;
      const pt = clientToLogical(e);
      const now = performance.now();
      const dt = Math.max(0.008, (now - drag.lastT) / 1000);
      const dx = pt.x - drag.startX;
      const dy = pt.y - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) > 7) drag.moved = true;

      if (drag.kind === "watch" && drag.moved) {
        if (drag.part === "lid-closed" || drag.part === "lid-open") {
          // Drag left to open, drag right to close
          const next = clamp(drag.startLid - dx / 250, 0, 1);
          const iv = -(pt.x - drag.lastX) / (250 * dt);
          drag.vel = drag.vel * 0.45 + iv * 0.55;
          watch.lidPos = next;
          watch.lidVel = 0;
          renderMacro();
        } else if (drag.part === "crown") {
          // Drag along crown to wind mainspring with crisp tactile ratchet clicks
          const delta = (pt.x - drag.lastX) - (pt.y - drag.lastY) * 0.65;
          drag.windAccum += Math.abs(delta);
          watch.crownAngle += delta * 0.045;
          watch.crownTarget = watch.crownAngle;
          if (drag.windAccum >= 22) {
            drag.windAccum = 0;
            watch.power = clamp(watch.power + 0.075, 0, 1);
            watch.powerDisplay = watch.power;
            playWatchWind();
            emitContact("corner");
            saveWatch();
            updateReadoutOnly();
          }
          renderMacro();
        }
      } else if (drag.kind === "umpire" && drag.moved && drag.part === "wheel") {
        const w = umpire.wheels[drag.idx];
        const axisDelta = drag.dir === "v" ? (pt.y - drag.startY) : (pt.x - drag.startX);
        const stepPx = 56;
        const rawPos = drag.startPos + axisDelta / stepPx;
        const instVel = ((drag.dir === "v" ? (pt.y - drag.lastY) : (pt.x - drag.lastX)) / stepPx) / dt;
        drag.vel = drag.vel * 0.45 + clamp(instVel, -18, 18) * 0.55;
        w.pos = rawPos;
        w.vel = 0;
        const det = Math.round(rawPos);
        if (det !== drag.lastDetent) {
          const dir = Math.sign(det - drag.lastDetent);
          drag.lastDetent = det;
          w.value = ((det % w.mod) + w.mod) % w.mod;
          playUmpireClick(drag.idx, dir);
          emitContact("coin");
          saveUmpire();
          updateControlsUI();
          renderUmpireMini();
        }
        renderMacro();
      }

      drag.lastX = pt.x;
      drag.lastY = pt.y;
      drag.lastT = now;
    });

    function finishPointer(e) {
      if (!drag || drag.id !== e.pointerId) return;
      const d = drag;
      cancelDrag();
      const canceled = e.type !== "pointerup";

      if (d.kind === "watch") {
        if (!d.moved && !canceled) {
          if (d.part === "start") toggleWatchRun();
          else if (d.part === "reset") resetWatchChrono();
          else if (d.part === "crown") {
            if (watch.lidTarget < 0.5) toggleWatchLid(true);
            else windWatch(0.2);
          } else if (d.part === "lid-closed") toggleWatchLid(true);
          else if (d.part === "lid-open") toggleWatchLid(false);
          else if (d.part === "dial") toggleWatchRun();
        } else if (d.part === "lid-closed" || d.part === "lid-open") {
          const openTarget = d.vel > 0.65 ? 1 : d.vel < -0.65 ? 0 : (watch.lidPos >= 0.42 ? 1 : 0);
          watch.lidTarget = openTarget;
          if (openTarget === 0) watch.running = false;
          if (isReduced()) {
            watch.lidPos = openTarget;
            watch.lidVel = 0;
          } else {
            watch.lidVel = clamp(d.vel, -6, 6);
          }
          playWatchLatch(openTarget === 1);
          saveWatch();
          renderMacro();
          renderWatchMini();
          updateControlsUI();
          scheduleLoop();
        } else {
          watch.plungerStart = watch.plungerReset = watch.plungerCrown = 0;
          renderMacro();
          scheduleLoop();
        }
      } else if (d.kind === "umpire") {
        if (!d.moved && !canceled) {
          if (d.part === "reset") resetUmpireAll();
          else if (d.part === "wheel") stepUmpireWheel(d.idx, 1);
        } else if (d.part === "wheel") {
          const w = umpire.wheels[d.idx];
          const flickBoost = clamp(Math.round(d.vel * 0.16), -2, 2);
          const snapTarget = Math.round(w.pos) + (canceled ? 0 : flickBoost);
          w.target = snapTarget;
          w.value = ((snapTarget % w.mod) + w.mod) % w.mod;
          if (isReduced()) {
            w.pos = w.target;
            w.vel = 0;
          } else {
            w.vel = clamp(d.vel, -14, 14);
          }
          if (snapTarget !== d.lastDetent) {
            playUmpireClick(d.idx, Math.sign(snapTarget - d.lastDetent));
          }
          saveUmpire();
          renderMacro();
          renderUmpireMini();
          updateControlsUI();
          scheduleLoop();
        } else if (d.part === "reset") {
          umpire.resetPlunger = 0;
          renderMacro();
          scheduleLoop();
        }
      }
    }

    ksStage.addEventListener("pointerup", finishPointer);
    ksStage.addEventListener("pointercancel", finishPointer);
    ksStage.addEventListener("lostpointercapture", finishPointer);

    // Mouse-wheel turning on umpire dials or watch winding crown
    ksStage.addEventListener("wheel", e => {
      if (!dialog.open || !activeKind) return;
      const pt = clientToLogical(e);
      if (activeKind === "umpire") {
        const hit = hitUmpirePart(pt);
        if (hit && hit.part === "wheel") {
          e.preventDefault();
          stepUmpireWheel(hit.idx, e.deltaY > 0 ? 1 : -1);
        }
      } else if (activeKind === "watch") {
        const hit = hitWatchPart(pt);
        if (hit === "crown") {
          e.preventDefault();
          windWatch(0.12);
        }
      }
    }, { passive: false });

    // Keyboard Shortcuts inside the Native Dialog
    dialog.addEventListener("keydown", e => {
      if (!dialog.open || !activeKind) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (activeKind === "watch") {
        if (k === "o") { e.preventDefault(); toggleWatchLid(); }
        else if (k === "t") { e.preventDefault(); toggleWatchRun(); }
        else if (k === "r") { e.preventDefault(); resetWatchChrono(); }
        else if (k === "w") { e.preventDefault(); windWatch(0.2); }
      } else if (activeKind === "umpire") {
        const dir = e.shiftKey ? -1 : 1;
        if (k === "1" || k === "b") { e.preventDefault(); stepUmpireWheel(0, dir); }
        else if (k === "2" || k === "s") { e.preventDefault(); stepUmpireWheel(1, dir); }
        else if (k === "3" || k === "o") { e.preventDefault(); stepUmpireWheel(2, dir); }
        else if (k === "r") { e.preventDefault(); resetUmpireAll(); }
      }
    });

    // -----------------------------------------------------------------------
    // 14. MODAL OPEN / CLOSE, CAMERA ZOOM CHOREOGRAPHY & MUTUAL EXCLUSION
    // -----------------------------------------------------------------------
    function canOpenModal(expectedScene) {
      if (document.hidden) return false;
      if (body.dataset.scene !== expectedScene) return false;
      if (dialog.open) return false;
      if (body.classList.contains("is-unbinding") || body.classList.contains("is-hand-view")) return false;
      if (document.querySelector("dialog[open]")) return false;
      if (room?._deskPropLock) return false;
      return true;
    }

    function positionCameraToProp(triggerEl) {
      if (!triggerEl) return;
      const scale = window.innerWidth < 680 ? 1.88 : 1.48;
      const dx = triggerEl.offsetLeft - stage.offsetWidth / 2;
      const dy = triggerEl.offsetTop - stage.offsetHeight / 2;
      const x = window.innerWidth * 0.5 - stage.offsetLeft - dx * scale;
      const y = window.innerHeight * 0.62 - stage.offsetTop - dy * scale;
      stage.style.setProperty("--ks-x", x.toFixed(1) + "px");
      stage.style.setProperty("--ks-y", y.toFixed(1) + "px");
      stage.style.setProperty("--ks-scale", String(scale));
    }

    function openKeepsake(kind) {
      const expectedScene = kind === "watch" ? "tokyo" : "locker";
      if (!canOpenModal(expectedScene)) return false;

      // Dismiss non-modal locker SMS intercept card cleanly if visible
      document.getElementById("lockerIntercept")?.classList.remove("is-show");

      activeKind = kind;
      activeTrigger = kind === "watch" ? watchDesk.btn : umpireDesk.btn;
      dialog.setAttribute("aria-label", kind === "watch" ? "黄铜机械怀表近景把玩" : "复古棒球裁判计数器近景把玩");

      clearTimeout(returnTimer);
      stage.classList.remove("is-returning");
      body.classList.remove("is-ks-returning");
      positionCameraToProp(activeTrigger);
      body.classList.add("is-ks-view");
      activeTrigger.setAttribute("aria-expanded", "true");

      buildDialogControls(kind);
      dialog.showModal();
      document.dispatchEvent(new CustomEvent("study-toy-discovery", {detail: {scene:expectedScene, toy:kind}}));
      document.dispatchEvent(new CustomEvent("study-gallery", {detail:true}));
      renderMacro();
      scheduleLoop();

      // Focus primary action button cleanly for keyboard & screen-reader users
      ksControls.querySelector(".ks-primary")?.focus({ preventScroll: true });
      return true;
    }

    function closeDialog() {
      if (!dialog.open) return;
      cancelDrag();
      stopLoop();
      if (activeKind === "watch") {
        watch.running = false;
        watch.plungerStart = watch.plungerReset = watch.plungerCrown = 0;
        watch.lidPos = watch.lidTarget;
        watch.lidVel = 0;
        renderWatchMini();
      } else if (activeKind === "umpire") {
        umpire.resetPlunger = umpire.resetVel = 0;
        umpire.recoilX = umpire.recoilY = umpire.recoilVx = umpire.recoilVy = 0;
        umpire.wheels.forEach(w => { w.pos = w.target; w.vel = 0; });
        renderUmpireMini();
      }
      dialog.close();
    }

    dialog.addEventListener("close", () => {
      cancelDrag();
      stopLoop();
      const trigger = activeTrigger;
      activeKind = null;
      activeTrigger = null;

      if (trigger) trigger.setAttribute("aria-expanded", "false");
      stage.classList.add("is-returning");
      body.classList.add("is-ks-returning");
      body.classList.remove("is-ks-view");
      document.dispatchEvent(new CustomEvent("study-gallery", {detail:false}));
      clearTimeout(returnTimer);
      returnTimer = setTimeout(() => {
        stage.classList.remove("is-returning");
        body.classList.remove("is-ks-returning");
      }, isReduced() ? 0 : 460);

      if (trigger && trigger.isConnected && getComputedStyle(trigger).display !== "none") {
        trigger.focus({ preventScroll: true });
      }
    });

    dialog.addEventListener("cancel", e => {
      e.preventDefault();
      closeDialog();
    });

    dialog.addEventListener("click", e => {
      if (e.target === dialog) closeDialog();
    });

    watchDesk.btn.addEventListener("click", () => openKeepsake("watch"));
    umpireDesk.btn.addEventListener("click", () => openKeepsake("umpire"));

    // -----------------------------------------------------------------------
    // 15. LIFECYCLE GUARDS (Visibility, Scene Switch, Light Switch, Resize)
    // -----------------------------------------------------------------------
    function onHide() {
      cancelDrag();
      stopLoop();
      if (activeKind === "watch" && watch.running) {
        watch.running = false;
        if (dialog.open) updateControlsUI();
      }
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) onHide();
      else if (dialog.open) {
        renderMacro();
        scheduleLoop();
      }
    });
    window.addEventListener("pagehide", onHide);
    window.addEventListener("blur", () => {
      if (drag) cancelDrag();
    });

    reducedQuery.addEventListener?.("change", () => {
      if (isReduced()) {
        stopLoop();
        watch.lidPos = watch.lidTarget;
        watch.lidVel = 0;
        watch.powerDisplay = watch.power;
        watch.plungerStart = watch.plungerReset = watch.plungerCrown = 0;
        umpire.wheels.forEach(w => { w.pos = w.target; w.vel = 0; });
        umpire.resetPlunger = umpire.recoilX = umpire.recoilY = 0;
        if (dialog.open) {
          renderMacro();
          scheduleLoop();
        }
      }
    });

    // Sync miniature lighting & enforce scene isolation if scene switches programmatically
    new MutationObserver(() => {
      const sc = body.dataset.scene;
      if (dialog.open) {
        if ((activeKind === "watch" && sc !== "tokyo") || (activeKind === "umpire" && sc !== "locker")) {
          closeDialog();
        } else {
          renderMacro();
        }
      }
      renderWatchMini();
      renderUmpireMini();
    }).observe(body, { attributes: true, attributeFilter: ["data-scene", "data-light"] });

    let resizeRaf = 0;
    window.addEventListener("resize", () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        renderWatchMini();
        renderUmpireMini();
        if (dialog.open) {
          positionCameraToProp(activeTrigger);
          renderMacro();
        }
      });
    }, { passive: true });

    // Initial crisp miniature render (0 rAF loops started!)
    renderWatchMini();
    renderUmpireMini();

    // Minimal diagnostic/integration surface
    window.DeskKeepsakes = {
      open: openKeepsake,
      close: closeDialog,
      isAnimating: () => Boolean(rafId || reducedTimer),
      getState: () => ({
        open: dialog.open,
        activeKind,
        watch: {
          lidOpen: watch.lidTarget > 0.5,
          lidPos: +watch.lidPos.toFixed(3),
          running: watch.running,
          chronoSec: +watch.chronoSec.toFixed(2),
          power: +watch.power.toFixed(3)
        },
        umpire: {
          ball: umpire.wheels[0].value,
          strike: umpire.wheels[1].value,
          out: umpire.wheels[2].value
        }
      })
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initKeepsakes, { once: true });
  } else {
    initKeepsakes();
  }
})();
