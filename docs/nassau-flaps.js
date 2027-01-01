/* Vintage Black-Lacquer & Brass Mechanical Split-Flap Counter
 * Scene: Late-night Nassau Harbor trading desk (warm lamp left, cool blue screen right,
 * deep teal leather blotter beneath — transparent canvas with internal contact shadow).
 *
 * Self-contained IIFE, zero external dependencies or network fetches.
 * Exposes window.NassauFlaps.mount(canvas, { sound }) -> { destroy(), reset(), pause(hidden) }
 */
(() => {
  "use strict";

  const LOGICAL_W = 900;
  const LOGICAL_H = 400;
  const MIN_VERSION = 1;
  const MAX_VERSION = 7;
  const INITIAL_VERSION = 7;
  const TAU = Math.PI * 2;
  const MAX_QUEUE = 14;

  const ACTIVE_INSTANCES = new WeakMap();

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const wrapVersion = (v) => ((((v - 1) % MAX_VERSION) + MAX_VERSION) % MAX_VERSION) + 1;

  const VERSION_CN = ["一", "二", "三", "四", "五", "六", "七"];

  function buildAriaLabel(ver) {
    const idx = clamp(ver | 0, MIN_VERSION, MAX_VERSION);
    const cn = VERSION_CN[idx - 1];
    const tag = idx === 7 ? "，标记版" : "";
    return `老式黑漆黄铜机械翻字器，当前第${cn}版（共 7 版${tag}）。点击、拖动、滚轮或按左右键与空格翻页，Home 键回到第七版`;
  }

  // Deterministic PRNG for procedural leather, lacquer & brushed brass micro-textures.
  function makeRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function createTextures() {
    if (typeof document === "undefined") return null;

    // 1. Fine Morocco pebble-grain leather tile (for recessed top & side inlays)
    const leather = document.createElement("canvas");
    leather.width = leather.height = 160;
    const lc = leather.getContext("2d");
    if (lc) {
      const rand = makeRng(28741);
      lc.fillStyle = "#12171a";
      lc.fillRect(0, 0, 160, 160);
      // Organic pebble cells with subtle warm-left/cool-right micro-relief
      const cols = 18;
      const rows = 18;
      const cw = 160 / cols;
      const ch = 160 / rows;
      for (let r = -1; r <= rows; r++) {
        for (let c = -1; c <= cols; c++) {
          const cx = (c + 0.25 + rand() * 0.55) * cw;
          const cy = (r + 0.25 + rand() * 0.55) * ch;
          const rx = cw * (0.34 + rand() * 0.16);
          const ry = ch * (0.32 + rand() * 0.16);
          const rot = (rand() - 0.5) * 1.1;
          lc.save();
          lc.translate(cx, cy);
          lc.rotate(rot);
          // Dark valley crease
          lc.beginPath();
          lc.ellipse(0.6, 0.9, rx * 1.04, ry * 1.04, 0, 0, TAU);
          lc.fillStyle = "rgba(2, 5, 7, 0.58)";
          lc.fill();
          // Raised leather pebble body
          const shade = 20 + Math.floor(rand() * 14);
          lc.beginPath();
          lc.ellipse(0, 0, rx, ry, 0, 0, TAU);
          lc.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 6})`;
          lc.fill();
          // Micro highlight on upper-left crest of each pebble
          lc.beginPath();
          lc.ellipse(-rx * 0.26, -ry * 0.28, rx * 0.42, ry * 0.34, 0, 0, TAU);
          lc.fillStyle = `rgba(255, 228, 190, ${0.04 + rand() * 0.05})`;
          lc.fill();
          lc.restore();
        }
      }
    }

    // 2. Brushed antique brass hairline grain tile
    const brass = document.createElement("canvas");
    brass.width = brass.height = 160;
    const bc = brass.getContext("2d");
    if (bc) {
      const rand = makeRng(74197);
      bc.clearRect(0, 0, 160, 160);
      for (let i = 0; i < 360; i++) {
        const x = rand() * 160;
        const y = rand() * 160;
        const len = 14 + rand() * 72;
        const bright = rand() > 0.48;
        bc.strokeStyle = bright
          ? `rgba(255, 241, 198, ${0.04 + rand() * 0.05})`
          : `rgba(38, 22, 6, ${0.05 + rand() * 0.06})`;
        bc.lineWidth = 0.6 + rand() * 0.7;
        bc.beginPath();
        bc.moveTo(x, y);
        bc.lineTo(x + len, y + (rand() - 0.5) * 1.1);
        bc.stroke();
      }
      // Micro-patina specks
      for (let i = 0; i < 70; i++) {
        bc.fillStyle = rand() > 0.3
          ? "rgba(38, 24, 9, 0.06)"
          : "rgba(92, 128, 118, 0.04)";
        bc.beginPath();
        bc.arc(rand() * 160, rand() * 160, 0.5 + rand() * 1.4, 0, TAU);
        bc.fill();
      }
    }

    // 3. Fine satin baked-enamel / lacquer micro-speckle tile
    const enamel = document.createElement("canvas");
    enamel.width = enamel.height = 128;
    const ec = enamel.getContext("2d");
    if (ec) {
      const rand = makeRng(91253);
      ec.clearRect(0, 0, 128, 128);
      for (let i = 0; i < 520; i++) {
        const x = rand() * 128;
        const y = rand() * 128;
        const light = rand() > 0.5;
        ec.fillStyle = light
          ? `rgba(255, 246, 232, ${0.015 + rand() * 0.02})`
          : `rgba(0, 0, 0, ${0.03 + rand() * 0.04})`;
        ec.fillRect(x, y, 1.2, 1.2);
      }
    }

    return { leather, brass, enamel };
  }

  // Rounded rectangle helper (compatible across all browsers without relying on ctx.roundRect)
  function roundedRectPath(c, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.lineTo(x + w - rad, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rad);
    c.lineTo(x + w, y + h - rad);
    c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    c.lineTo(x + rad, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rad);
    c.lineTo(x, y + rad);
    c.quadraticCurveTo(x, y, x + rad, y);
    c.closePath();
  }

  // Rounded flap blade path with side spindle hinge notches (classic Solari blade profile)
  function flapBladePath(c, x, y, w, h, r, notchY, notchW, notchH) {
    const rad = Math.min(r, w * 0.45, h * 0.45);
    const nTop = notchY - notchH * 0.5;
    const nBot = notchY + notchH * 0.5;
    c.beginPath();
    c.moveTo(x + rad, y);
    c.lineTo(x + w - rad, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rad);
    if (nTop > y + rad && nBot < y + h - rad) {
      c.lineTo(x + w, nTop);
      c.lineTo(x + w - notchW, nTop + 1.5);
      c.lineTo(x + w - notchW, nBot - 1.5);
      c.lineTo(x + w, nBot);
    }
    c.lineTo(x + w, y + h - rad);
    c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    c.lineTo(x + rad, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rad);
    if (nTop > y + rad && nBot < y + h - rad) {
      c.lineTo(x, nBot);
      c.lineTo(x + notchW, nBot - 1.5);
      c.lineTo(x + notchW, nTop + 1.5);
      c.lineTo(x, nTop);
    }
    c.lineTo(x, y + rad);
    c.quadraticCurveTo(x, y, x + rad, y);
    c.closePath();
  }

  // ---------------------------------------------------------------------------
  // CUSTOM GEOMETRIC SOLARI / DIN SPLIT-FLAP VECTOR GLYPHS
  // Guarantees 100% OS-independent, razor-sharp typography from 135x60 to 840x373.
  // Each digit is drawn inside box (x, y, w, h) with bold uniform industrial strokes.
  // ---------------------------------------------------------------------------
  function drawSolariDigit(c, digit, x, y, w, h) {
    const sw = w * 0.215; // bold readable stroke width
    const hs = sw * 0.5;
    const x0 = x + hs;
    const x1 = x + w - hs;
    const y0 = y + hs;
    const y1 = y + h - hs;
    const ym = y + h * 0.5;
    const rad = Math.min((x1 - x0) * 0.44, (y1 - y0) * 0.24);

    c.save();
    c.lineWidth = sw;
    c.lineCap = "butt";
    c.lineJoin = "round";

    switch (digit) {
      case 0: {
        c.beginPath();
        c.moveTo(x0 + rad, y0);
        c.lineTo(x1 - rad, y0);
        c.quadraticCurveTo(x1, y0, x1, y0 + rad);
        c.lineTo(x1, y1 - rad);
        c.quadraticCurveTo(x1, y1, x1 - rad, y1);
        c.lineTo(x0 + rad, y1);
        c.quadraticCurveTo(x0, y1, x0, y1 - rad);
        c.lineTo(x0, y0 + rad);
        c.quadraticCurveTo(x0, y0, x0 + rad, y0);
        c.closePath();
        c.stroke();
        break;
      }
      case 1: {
        const cx = x + w * 0.58;
        c.beginPath();
        c.moveTo(cx - w * 0.34, y0 + h * 0.16);
        c.lineTo(cx, y0 + sw * 0.05);
        c.lineTo(cx, y1 + hs);
        c.stroke();
        // Clean industrial foot bar
        c.beginPath();
        c.moveTo(x + w * 0.18, y1);
        c.lineTo(x + w * 0.88, y1);
        c.stroke();
        break;
      }
      case 2: {
        const archR = Math.min((x1 - x0) * 0.46, h * 0.22);
        c.beginPath();
        c.moveTo(x0, y0 + archR + h * 0.04);
        c.lineTo(x0, y0 + archR);
        c.quadraticCurveTo(x0, y0, x0 + archR, y0);
        c.lineTo(x1 - archR, y0);
        c.quadraticCurveTo(x1, y0, x1, y0 + archR);
        c.lineTo(x1, y0 + h * 0.26);
        c.quadraticCurveTo(x1, y0 + h * 0.38, x1 - w * 0.12, y0 + h * 0.47);
        c.lineTo(x0 + w * 0.02, y1 - sw * 0.22);
        c.lineTo(x0, y1);
        c.lineTo(x1 + hs * 0.55, y1);
        c.stroke();
        break;
      }
      case 3: {
        const rTop = Math.min((x1 - x0) * 0.46, h * 0.21);
        const rBot = Math.min((x1 - x0) * 0.48, h * 0.23);
        c.beginPath();
        c.moveTo(x0 + w * 0.04, y0 + rTop * 0.82);
        c.quadraticCurveTo(x0 + w * 0.04, y0, x0 + rTop, y0);
        c.lineTo(x1 - rTop, y0);
        c.quadraticCurveTo(x1, y0, x1, y0 + rTop);
        c.lineTo(x1, ym - rTop * 0.72);
        c.quadraticCurveTo(x1, ym - sw * 0.06, x1 - rTop * 0.9, ym - sw * 0.06);
        c.lineTo(x + w * 0.41, ym - sw * 0.06);
        c.stroke();

        c.beginPath();
        c.moveTo(x + w * 0.41, ym + sw * 0.04);
        c.lineTo(x1 - rBot * 0.88, ym + sw * 0.04);
        c.quadraticCurveTo(x1, ym + sw * 0.04, x1, ym + rBot * 0.82);
        c.lineTo(x1, y1 - rBot);
        c.quadraticCurveTo(x1, y1, x1 - rBot, y1);
        c.lineTo(x0 + rBot, y1);
        c.quadraticCurveTo(x0, y1, x0, y1 - rBot * 0.85);
        c.stroke();
        break;
      }
      case 4: {
        const barY = y + h * 0.67;
        const stemX = x + w * 0.73;
        c.beginPath();
        c.moveTo(stemX, y1 + hs);
        c.lineTo(stemX, y0);
        c.lineTo(x0 + w * 0.02, barY);
        c.lineTo(x1 + hs * 0.55, barY);
        c.stroke();
        break;
      }
      case 5: {
        const midY = y + h * 0.44;
        const rBot = Math.min((x1 - x0) * 0.46, h * 0.23);
        c.beginPath();
        c.moveTo(x1 + hs * 0.4, y0);
        c.lineTo(x0 + w * 0.03, y0);
        c.lineTo(x0 + w * 0.01, midY);
        c.lineTo(x1 - rBot, midY);
        c.quadraticCurveTo(x1, midY, x1, midY + rBot);
        c.lineTo(x1, y1 - rBot);
        c.quadraticCurveTo(x1, y1, x1 - rBot, y1);
        c.lineTo(x0 + rBot, y1);
        c.quadraticCurveTo(x0, y1, x0, y1 - rBot * 0.82);
        c.stroke();
        break;
      }
      case 6: {
        const r = Math.min((x1 - x0) * 0.46, h * 0.22);
        const midY = y + h * 0.48;
        c.beginPath();
        c.moveTo(x1 - w * 0.03, y0 + r * 0.75);
        c.quadraticCurveTo(x1 - w * 0.03, y0, x1 - r, y0);
        c.lineTo(x0 + r, y0);
        c.quadraticCurveTo(x0, y0, x0, y0 + r);
        c.lineTo(x0, y1 - r);
        c.quadraticCurveTo(x0, y1, x0 + r, y1);
        c.lineTo(x1 - r, y1);
        c.quadraticCurveTo(x1, y1, x1, y1 - r);
        c.lineTo(x1, midY + r);
        c.quadraticCurveTo(x1, midY, x1 - r, midY);
        c.lineTo(x0, midY);
        c.stroke();
        break;
      }
      case 7: {
        // Precision Solari 7: horizontal top bar with slight left hook and flush-cut diagonal leg
        c.save();
        c.beginPath();
        c.rect(x - sw, y, w + sw * 2, h);
        c.clip();
        c.beginPath();
        c.moveTo(x0 - hs * 0.28, y0 + h * 0.14);
        c.lineTo(x0 - hs * 0.28, y0);
        c.lineTo(x1, y0);
        c.lineTo(x + w * 0.35, y1 + sw * 0.85);
        c.stroke();
        c.restore();
        break;
      }
    }
    c.restore();
  }

  // Custom crisp condensed industrial vector letters for "VERSION"
  function drawVersionWord(c, x, y, totalW, h) {
    const letters = ["V", "E", "R", "S", "I", "O", "N"];
    const weights = [1.08, 0.90, 1.00, 0.98, 0.42, 1.08, 1.06];
    const gapRatio = 0.26;
    const sumW = weights.reduce((a, b) => a + b, 0) + gapRatio * (letters.length - 1);
    const unit = totalW / sumW;
    const sw = clamp(unit * 0.205, 3.2, 8.2);
    const hs = sw * 0.5;
    const y0 = y + hs;
    const y1 = y + h - hs;
    const ym = y + h * 0.5;

    c.save();
    // Clip cleanly to cap-height & baseline so V / N / R diagonal ends sit razor-flush
    c.beginPath();
    c.rect(x - sw, y, totalW + sw * 2, h);
    c.clip();
    c.lineWidth = sw;
    c.lineCap = "butt";
    c.lineJoin = "round";

    let cursor = x;
    for (let i = 0; i < letters.length; i++) {
      const ch = letters[i];
      const lw = weights[i] * unit;
      const x0 = cursor + hs;
      const x1 = cursor + lw - hs;
      const r = Math.min((x1 - x0) * 0.44, h * 0.22);

      c.beginPath();
      if (ch === "V") {
        c.moveTo(x0, y - sw * 0.2);
        c.lineTo(cursor + lw * 0.5, y1 - hs * 0.28);
        c.lineTo(x1, y - sw * 0.2);
        c.stroke();
      } else if (ch === "E") {
        c.moveTo(x1 + hs * 0.5, y0);
        c.lineTo(x0, y0);
        c.lineTo(x0, y1);
        c.lineTo(x1 + hs * 0.5, y1);
        c.moveTo(x0, ym);
        c.lineTo(x1 - lw * 0.08, ym);
        c.stroke();
      } else if (ch === "R") {
        const bowlB = y + h * 0.53;
        const br = Math.min((x1 - x0) * 0.45, (bowlB - y0) * 0.45);
        c.moveTo(x0, y + h + sw * 0.2);
        c.lineTo(x0, y0);
        c.lineTo(x1 - br, y0);
        c.quadraticCurveTo(x1, y0, x1, y0 + br);
        c.lineTo(x1, bowlB - br);
        c.quadraticCurveTo(x1, bowlB, x1 - br, bowlB);
        c.lineTo(x0, bowlB);
        c.stroke();
        c.beginPath();
        c.moveTo(cursor + lw * 0.55, bowlB);
        c.lineTo(x1 + hs * 0.25, y + h + sw * 0.2);
        c.stroke();
      } else if (ch === "S") {
        const sr = Math.min((x1 - x0) * 0.46, h * 0.21);
        c.moveTo(x1, y0 + sr * 0.85);
        c.quadraticCurveTo(x1, y0, x1 - sr, y0);
        c.lineTo(x0 + sr, y0);
        c.quadraticCurveTo(x0, y0, x0, y0 + sr);
        c.lineTo(x0, ym - sr * 0.65);
        c.quadraticCurveTo(x0, ym - sw * 0.08, x0 + sr, ym - sw * 0.02);
        c.lineTo(x1 - sr, ym + sw * 0.08);
        c.quadraticCurveTo(x1, ym + sw * 0.14, x1, ym + sr * 0.9);
        c.lineTo(x1, y1 - sr);
        c.quadraticCurveTo(x1, y1, x1 - sr, y1);
        c.lineTo(x0 + sr, y1);
        c.quadraticCurveTo(x0, y1, x0, y1 - sr * 0.85);
        c.stroke();
      } else if (ch === "I") {
        const cx = cursor + lw * 0.5;
        c.moveTo(cx, y - sw * 0.2);
        c.lineTo(cx, y + h + sw * 0.2);
        c.stroke();
      } else if (ch === "O") {
        c.moveTo(x0 + r, y0);
        c.lineTo(x1 - r, y0);
        c.quadraticCurveTo(x1, y0, x1, y0 + r);
        c.lineTo(x1, y1 - r);
        c.quadraticCurveTo(x1, y1, x1 - r, y1);
        c.lineTo(x0 + r, y1);
        c.quadraticCurveTo(x0, y1, x0, y1 - r);
        c.lineTo(x0, y0 + r);
        c.quadraticCurveTo(x0, y0, x0 + r, y0);
        c.closePath();
        c.stroke();
      } else if (ch === "N") {
        c.moveTo(x0, y + h + sw * 0.2);
        c.lineTo(x0, y0 + hs * 0.1);
        c.lineTo(x1, y1 - hs * 0.1);
        c.lineTo(x1, y - sw * 0.2);
        c.stroke();
      }
      cursor += lw + gapRatio * unit;
    }
    c.restore();
  }

  // ---------------------------------------------------------------------------
  // MOUNT ENTRYPOINT
  // ---------------------------------------------------------------------------
  function mount(canvas, options) {
    if (!canvas || typeof canvas.getContext !== "function") {
      return { destroy() {}, reset() {}, pause() {} };
    }
    const existing = ACTIVE_INSTANCES.get(canvas);
    if (existing) existing.destroy();

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) {
      return { destroy() {}, reset() {}, pause() {} };
    }

    const soundCb = options && typeof options.sound === "function" ? options.sound : null;
    const reducedQuery = typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

    const origTouchAction = canvas.style.touchAction;
    const origCursor = canvas.style.cursor;
    canvas.style.touchAction = "none";
    canvas.style.cursor = "pointer";

    // Offscreen procedural textures (allocated lazily, released when hidden/destroyed)
    let textures = null;
    let patterns = null;

    function ensurePatterns() {
      if (patterns) return patterns;
      if (!textures) textures = createTextures();
      if (!textures) return null;
      patterns = {
        leather: ctx.createPattern(textures.leather, "repeat"),
        brass: ctx.createPattern(textures.brass, "repeat"),
        enamel: ctx.createPattern(textures.enamel, "repeat")
      };
      return patterns;
    }

    function releaseTextures() {
      patterns = null;
      textures = null;
    }

    // State
    let destroyed = false;
    let externalPaused = false;
    let rafId = 0;
    let lastFrameTs = 0;

    // Logical committed version (1..7, starts at 07) & visually rendered drum version
    let targetVersion = INITIAL_VERSION;
    let displayVersion = INITIAL_VERSION;

    // Active split-flap leaf flip state
    // flip = { from, to, dir (+1|-1), progress (0..1), duration, bounce (0..1), bouncing }
    let flip = null;
    const queue = [];

    // Mechanical secondary animations
    let leverAngle = 0; // radians relative to rest (positive = depressed down, negative = pushed up)
    let leverVel = 0;
    let chassisTremor = 0; // damped micro-shudder when flap slaps down
    let chassisTremorPhase = 0;
    let seventhFlag = 1; // 0 = recessed dark shutter (01..06), 1 = crimson archival flag (07)
    let seventhGlint = 0; // 0..1 one-shot warm sweep across 07 blade upon landing
    let hoverZone = "none"; // "none" | "face" | "lever"

    // Interactive drag / peek / wheel state
    let drag = null;
    let dragPeek = 0; // -1..+1 live flap peek while dragging on face
    let lastPointerUpTs = -Infinity;
    let wheelAccum = 0;
    let lastWheelTs = -Infinity;

    // Layout cache (mapping CSS -> logical 900x400)
    let backingW = 0;
    let backingH = 0;
    let viewScale = 1;
    let viewOffX = 0;
    let viewOffY = 0;
    let lastDpr = 0;

    const isReduced = () => Boolean(reducedQuery && reducedQuery.matches);
    const isEffectivelyPaused = () => destroyed || externalPaused || (typeof document !== "undefined" && document.hidden);

    function emitClickSound() {
      if (!soundCb) return;
      try {
        soundCb("click");
      } catch (_) {}
    }

    function syncAccessibility() {
      const val = String(targetVersion);
      if (canvas.dataset.version !== val) {
        canvas.dataset.version = val;
      }
      const label = buildAriaLabel(targetVersion);
      if (canvas.getAttribute("aria-label") !== label) {
        canvas.setAttribute("aria-label", label);
      }
    }

    function syncCanvasSize() {
      if (destroyed) return false;
      const rect = canvas.getBoundingClientRect();
      const cssW = rect.width;
      const cssH = rect.height;
      if (!(cssW > 0 && cssH > 0)) return false;

      const dpr = clamp(window.devicePixelRatio || 1, 1, 3);
      const pw = Math.max(1, Math.round(cssW * dpr));
      const ph = Math.max(1, Math.round(cssH * dpr));
      if (pw !== backingW || ph !== backingH || dpr !== lastDpr) {
        backingW = pw;
        backingH = ph;
        lastDpr = dpr;
        canvas.width = pw;
        canvas.height = ph;
      }
      const sx = backingW / LOGICAL_W;
      const sy = backingH / LOGICAL_H;
      viewScale = Math.min(sx, sy);
      viewOffX = (backingW - LOGICAL_W * viewScale) * 0.5;
      viewOffY = (backingH - LOGICAL_H * viewScale) * 0.5;
      return true;
    }

    function clientToLogical(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      if (!(rect.width > 0 && rect.height > 0)) return { x: 450, y: 200, rect };
      const dpr = lastDpr || clamp(window.devicePixelRatio || 1, 1, 3);
      const px = (clientX - rect.left) * (backingW > 0 ? backingW / rect.width : dpr);
      const py = (clientY - rect.top) * (backingH > 0 ? backingH / rect.height : dpr);
      return {
        x: (px - viewOffX) / (viewScale || 1),
        y: (py - viewOffY) / (viewScale || 1),
        rect
      };
    }

    function hitZoneAt(lx, ly) {
      if (lx >= 720 && lx <= 885 && ly >= 100 && ly <= 345) return "lever";
      if (lx >= 75 && lx < 745 && ly >= 36 && ly <= 365) return "face";
      return "none";
    }

    function scheduleFrame() {
      if (destroyed || isEffectivelyPaused() || rafId) return;
      lastFrameTs = performance.now();
      rafId = requestAnimationFrame(tick);
    }

    function stopRaf() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function startNextFlip(initialProgress) {
      if (!queue.length) return;
      const dir = queue.shift();
      const from = displayVersion;
      const to = wrapVersion(from + dir);
      const backlog = queue.length;
      const duration = backlog >= 3 ? 0.088 : backlog === 2 ? 0.118 : backlog === 1 ? 0.155 : 0.225;
      flip = {
        from,
        to,
        dir,
        progress: clamp(initialProgress || 0, 0, 0.42),
        duration,
        bouncing: false,
        bounceT: 0
      };
      // Mechanical impulse on the brass side lever
      const kick = dir > 0 ? (backlog >= 2 ? 6.4 : 8.6) : (backlog >= 2 ? -5.8 : -7.8);
      leverVel += kick;
      leverAngle = clamp(leverAngle + (dir > 0 ? 0.09 : -0.08), -0.62, 0.78);
      emitClickSound();
      scheduleFrame();
    }

    function enqueueSteps(delta, initialProgress) {
      if (destroyed || !delta) return;
      const steps = Math.trunc(delta);
      if (!steps) return;
      const dir = steps > 0 ? 1 : -1;
      const count = Math.min(MAX_QUEUE, Math.abs(steps));

      targetVersion = wrapVersion(targetVersion + dir * count);
      syncAccessibility();

      if (isReduced() || isEffectivelyPaused()) {
        queue.length = 0;
        flip = null;
        displayVersion = targetVersion;
        dragPeek = 0;
        leverAngle = 0;
        leverVel = 0;
        chassisTremor = 0;
        seventhFlag = displayVersion === 7 ? 1 : 0;
        seventhGlint = 0;
        emitClickSound();
        if (!isEffectivelyPaused()) render();
        return;
      }

      // If reversing against pending queue, cancel opposing queued steps cleanly first
      for (let i = 0; i < count; i++) {
        if (queue.length && queue[queue.length - 1] === -dir) {
          queue.pop();
        } else if (queue.length < MAX_QUEUE) {
          queue.push(dir);
        }
      }

      // If current flip is only in its post-slap settle tail, immediately advance to next
      if (flip && flip.bouncing) {
        displayVersion = flip.to;
        flip = null;
      }
      if (!flip) {
        startNextFlip(initialProgress);
      } else {
        // Speed up in-flight flip smoothly when rapid dialing piles up
        const backlog = queue.length;
        flip.duration = Math.min(flip.duration, backlog >= 2 ? 0.105 : 0.145);
        scheduleFrame();
      }
    }

    function settleImmediately() {
      queue.length = 0;
      flip = null;
      displayVersion = targetVersion;
      dragPeek = 0;
      leverAngle = 0;
      leverVel = 0;
      chassisTremor = 0;
      seventhFlag = displayVersion === 7 ? 1 : 0;
      seventhGlint = 0;
      stopRaf();
    }

    function resetToSeventh() {
      if (destroyed) return;
      if (drag) cancelDrag(true);

      const currentVisual = flip ? flip.to : displayVersion;
      const diffForward = (INITIAL_VERSION - targetVersion + MAX_VERSION) % MAX_VERSION;
      const diffBack = (targetVersion - INITIAL_VERSION + MAX_VERSION) % MAX_VERSION;

      if (targetVersion === INITIAL_VERSION && currentVisual === INITIAL_VERSION && !queue.length && !flip) {
        // Already on 07: gentle tactile home-detent pulse
        syncAccessibility();
        if (!isReduced() && !isEffectivelyPaused()) {
          leverVel += 3.6;
          seventhGlint = 0.01;
          emitClickSound();
          scheduleFrame();
        }
        return;
      }

      // Clear any stale pending steps and route cleanly along shortest mechanical path to 07
      queue.length = 0;
      if (flip && flip.bouncing) {
        displayVersion = flip.to;
        flip = null;
      }

      const startBase = flip ? flip.to : displayVersion;
      const fSteps = (INITIAL_VERSION - startBase + MAX_VERSION) % MAX_VERSION;
      const bSteps = (startBase - INITIAL_VERSION + MAX_VERSION) % MAX_VERSION;
      const dir = fSteps <= bSteps ? 1 : -1;
      const count = Math.min(fSteps, bSteps);

      targetVersion = INITIAL_VERSION;
      syncAccessibility();

      if (isReduced() || isEffectivelyPaused()) {
        settleImmediately();
        if (diffForward || diffBack) emitClickSound();
        if (!isEffectivelyPaused()) render();
        return;
      }

      for (let i = 0; i < count; i++) queue.push(dir);
      if (!flip) {
        if (queue.length) startNextFlip(0);
        else {
          seventhGlint = 0.01;
          scheduleFrame();
        }
      } else {
        flip.duration = Math.min(flip.duration, 0.12);
        scheduleFrame();
      }
    }

    // -------------------------------------------------------------------------
    // PHYSICS & TIME-STEPPING LOOP (ZERO IDLE rAF)
    // -------------------------------------------------------------------------
    function tick(now) {
      rafId = 0;
      if (destroyed || isEffectivelyPaused()) return;

      const dt = clamp((now - lastFrameTs) / 1000, 0.001, 0.05);
      lastFrameTs = now;

      // 1. Split-flap leaf progress & bounce
      if (flip) {
        if (!flip.bouncing) {
          flip.progress += dt / flip.duration;
          if (flip.progress >= 1) {
            displayVersion = flip.to;
            // Mechanical slap recoil
            const landedOnSeven = displayVersion === 7;
            chassisTremor = Math.min(1.6, chassisTremor + (landedOnSeven ? 1.15 : 0.78));
            chassisTremorPhase = 0;
            if (landedOnSeven && !queue.length) {
              // Subtle double-detent home lock feel on Version 07
              leverVel -= 2.4;
              seventhGlint = 0.001;
            }
            if (queue.length) {
              flip = null;
              startNextFlip(0);
            } else {
              flip.progress = 1;
              flip.bouncing = true;
              flip.bounceT = 0;
            }
          }
        } else {
          flip.bounceT += dt / 0.068;
          if (flip.bounceT >= 1) {
            flip = null;
          }
        }
      } else if (queue.length) {
        startNextFlip(0);
      }

      // 2. Lever spring-damper integration (substepped for frame-rate invariance)
      const targetLever = drag && drag.zone === "lever" ? drag.targetLeverAngle : 0;
      const stiffness = drag && drag.zone === "lever" ? 420 : 305;
      const damping = drag && drag.zone === "lever" ? 28 : 20.5;
      let rem = dt;
      while (rem > 0) {
        const h = Math.min(0.008, rem);
        const acc = -stiffness * (leverAngle - targetLever) - damping * leverVel;
        leverVel += acc * h;
        leverAngle = clamp(leverAngle + leverVel * h, -0.76, 0.88);
        rem -= h;
      }

      // 3. Secondary mechanical details (chassis tremor, 07 ruby shutter, 07 glint)
      if (chassisTremor > 0.002) {
        chassisTremorPhase += dt * 78;
        chassisTremor *= Math.exp(-dt * 24);
      } else {
        chassisTremor = 0;
      }

      const flagGoal = (flip && flip.progress > 0.45 ? flip.to : displayVersion) === 7 ? 1 : 0;
      const flagDiff = flagGoal - seventhFlag;
      if (Math.abs(flagDiff) > 0.002) {
        seventhFlag += flagDiff * Math.min(1, dt * 16);
      } else {
        seventhFlag = flagGoal;
      }

      if (seventhGlint > 0) {
        seventhGlint += dt / 0.42;
        if (seventhGlint >= 1) seventhGlint = 0;
      }

      if (!drag && Math.abs(dragPeek) > 0.002) {
        dragPeek *= Math.exp(-dt * 22);
      } else if (!drag) {
        dragPeek = 0;
      }

      render();

      const leverSettled = !(drag && drag.zone === "lever") &&
        Math.abs(leverAngle) < 0.0045 && Math.abs(leverVel) < 0.04;
      const flagSettled = Math.abs(flagGoal - seventhFlag) < 0.003;
      const allIdle = !flip &&
        !queue.length &&
        !drag &&
        leverSettled &&
        chassisTremor < 0.003 &&
        flagSettled &&
        seventhGlint === 0 &&
        Math.abs(dragPeek) < 0.003;

      if (allIdle) {
        leverAngle = 0;
        leverVel = 0;
        chassisTremor = 0;
        seventhFlag = flagGoal;
        dragPeek = 0;
        render();
      } else {
        rafId = requestAnimationFrame(tick);
      }
    }

    // -------------------------------------------------------------------------
    // RENDERING ENGINE (25° TOP-DOWN BLACK LACQUER, BRASS & MOROCCO LEATHER)
    // -------------------------------------------------------------------------
    function render() {
      if (destroyed) return;
      if (!syncCanvasSize()) return;

      const pat = ensurePatterns();
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, backingW, backingH);

      // Fit logical 900x400 centered with exact aspect preservation
      ctx.translate(viewOffX, viewOffY);
      ctx.scale(viewScale, viewScale);

      // Tiny vertical mechanical shudder on slap-down
      const tremorY = chassisTremor > 0 ? Math.sin(chassisTremorPhase) * chassisTremor * 0.65 : 0;

      // 1. Local contact shadow & directional desk shadow on transparent canvas
      drawContactShadows(ctx);

      ctx.save();
      ctx.translate(0, tremorY);

      // 2. Stepped brass base plinth & dark vulcanized feet
      drawBasePlinth(ctx);

      // 3. Right-side 3D brass cheek & protruding machined brass lever (under/beside body)
      drawRightFlankAndBoss(ctx, pat);

      // 4. Main chassis (top 25° trapezoidal deck, bevels, leather inlay, front black lacquer)
      drawMainChassis(ctx, pat);

      // 5. Recessed split-flap chamber, stacked edges, VERSION plaque & active 01..07 drum
      drawSplitFlapChamber(ctx, pat);

      // 6. Protruding forged brass crank arm & knurled cylindrical handle
      drawBrassLeverArm(ctx, pat);

      ctx.restore();
      ctx.restore();
    }

    function drawContactShadows(c) {
      // Soft ambient occlusion & warm-left lamp cast shadow falling subtly right-rear
      // Tinted deep teal-black to blend organically on the deep teal leather blotter.
      c.save();

      // Broad soft directional shadow cast toward right-bottom from left desk lamp
      c.save();
      c.translate(442, 349);
      c.scale(404, 42);
      const wide = c.createRadialGradient(0, 0, 0.34, 0, 0, 1);
      wide.addColorStop(0, "rgba(1, 10, 13, 0.68)");
      wide.addColorStop(0.56, "rgba(2, 13, 16, 0.38)");
      wide.addColorStop(0.84, "rgba(3, 15, 19, 0.11)");
      wide.addColorStop(1, "rgba(3, 15, 19, 0)");
      c.fillStyle = wide;
      c.fillRect(-1, -1, 2, 2);
      c.restore();

      // Tight dark contact occlusion directly beneath the plinth & rubber feet
      c.save();
      c.translate(420, 355);
      c.scale(348, 21);
      const tight = c.createRadialGradient(0, 0, 0.45, 0, 0, 1);
      tight.addColorStop(0, "rgba(1, 6, 8, 0.90)");
      tight.addColorStop(0.72, "rgba(2, 9, 12, 0.60)");
      tight.addColorStop(1, "rgba(2, 9, 12, 0)");
      c.fillStyle = tight;
      c.fillRect(-1, -1, 2, 2);
      c.restore();

      // Rear-right edge grounding occlusion (gives 25° depth behind right cheek)
      c.save();
      c.translate(736, 294);
      c.rotate(0.18);
      c.scale(48, 76);
      const rear = c.createRadialGradient(0, 0, 0.1, 0, 0, 1);
      rear.addColorStop(0, "rgba(2, 10, 13, 0.36)");
      rear.addColorStop(0.65, "rgba(2, 11, 14, 0.12)");
      rear.addColorStop(1, "rgba(2, 11, 14, 0)");
      c.fillStyle = rear;
      c.fillRect(-1, -1, 2, 2);
      c.restore();

      // Dynamic shadow beneath the protruding right brass lever
      const effAngle = -0.26 + leverAngle; // rest sits ~15° above horizontal
      const tipX = 766 + Math.cos(effAngle) * 74;
      const tipY = 230 + Math.sin(effAngle) * 66;
      const proximity = clamp((tipY - 175) / 145, 0, 1); // higher when lever pulled closer to desk
      const shX = tipX + 8 - proximity * 4;
      const shY = 342 + proximity * 9;
      const shRx = 46 - proximity * 10;
      const shRy = 14 - proximity * 3;
      const shAlpha = 0.22 + proximity * 0.26;
      c.save();
      c.translate(shX, shY);
      c.scale(shRx, shRy);
      const lvSh = c.createRadialGradient(0, 0, 0.18, 0, 0, 1);
      lvSh.addColorStop(0, `rgba(2, 10, 13, ${shAlpha.toFixed(3)})`);
      lvSh.addColorStop(0.6, `rgba(2, 11, 14, ${(shAlpha * 0.42).toFixed(3)})`);
      lvSh.addColorStop(1, "rgba(2, 11, 14, 0)");
      c.fillStyle = lvSh;
      c.fillRect(-1, -1, 2, 2);
      c.restore();

      c.restore();
    }

    function drawBasePlinth(c) {
      c.save();
      // Left & right low-profile dark rubberized feet under the brass skirt
      const feet = [
        [118, 349, 44, 11],
        [668, 349, 44, 11]
      ];
      for (const [fx, fy, fw, fh] of feet) {
        roundedRectPath(c, fx, fy, fw, fh, 4);
        const fg = c.createLinearGradient(fx, fy, fx, fy + fh);
        fg.addColorStop(0, "#151a1d");
        fg.addColorStop(1, "#06090b");
        c.fillStyle = fg;
        c.fill();
      }

      // Stepped solid-brass base skirt wrapping seamlessly into the 25° right cheek
      c.beginPath();
      c.moveTo(738, 333);
      c.lineTo(754, 326);
      c.lineTo(754, 345);
      c.lineTo(741, 354);
      c.closePath();
      const sideSkirtG = c.createLinearGradient(738, 326, 754, 350);
      sideSkirtG.addColorStop(0, "#4c728d");
      sideSkirtG.addColorStop(0.5, "#3a5a70");
      sideSkirtG.addColorStop(1, "#223d4a");
      c.fillStyle = sideSkirtG;
      c.fill();

      roundedRectPath(c, 84, 333, 662, 21, 7);
      const skirtG = c.createLinearGradient(84, 333, 746, 333);
      skirtG.addColorStop(0.00, "#d8a45a");
      skirtG.addColorStop(0.14, "#b27f3e");
      skirtG.addColorStop(0.42, "#5b4426");
      skirtG.addColorStop(0.72, "#463d33");
      skirtG.addColorStop(0.90, "#5c768a");
      skirtG.addColorStop(1.00, "#83b8db");
      c.fillStyle = skirtG;
      c.fill();

      // Subtle top bevel catch-light on stepped plinth
      c.beginPath();
      c.moveTo(91, 334.5);
      c.lineTo(739, 334.5);
      const topLip = c.createLinearGradient(91, 0, 739, 0);
      topLip.addColorStop(0, "rgba(255, 224, 160, 0.72)");
      topLip.addColorStop(0.48, "rgba(218, 178, 116, 0.28)");
      topLip.addColorStop(0.84, "rgba(128, 198, 245, 0.42)");
      topLip.addColorStop(1, "rgba(165, 222, 255, 0.78)");
      c.strokeStyle = topLip;
      c.lineWidth = 1.6;
      c.stroke();

      // Subtle deep-teal blotter bounce light along lower chamfer of plinth
      c.beginPath();
      c.moveTo(92, 352.2);
      c.lineTo(738, 352.2);
      c.strokeStyle = "rgba(38, 108, 116, 0.42)";
      c.lineWidth = 1.4;
      c.stroke();

      // Dark mechanical seam separating plinth from upper housing
      c.beginPath();
      c.moveTo(90, 333);
      c.lineTo(740, 333);
      c.strokeStyle = "rgba(4, 6, 8, 0.88)";
      c.lineWidth = 2.0;
      c.stroke();

      c.restore();
    }

    function drawRightFlankAndBoss(c, pat) {
      c.save();
      // Narrow foreshortened right side cheek visible in 25° perspective
      c.beginPath();
      c.moveTo(736, 120);
      c.lineTo(712, 46);
      c.lineTo(724, 52);
      c.lineTo(752, 128);
      c.lineTo(752, 330);
      c.lineTo(736, 337);
      c.closePath();
      const flankG = c.createLinearGradient(736, 120, 754, 320);
      flankG.addColorStop(0, "#1c2c3a");
      flankG.addColorStop(0.35, "#101a24");
      flankG.addColorStop(0.75, "#0d1620");
      flankG.addColorStop(1, "#182834");
      c.fillStyle = flankG;
      c.fill();

      // Cool blue screen rim along outer right flank edge
      c.beginPath();
      c.moveTo(751, 128);
      c.lineTo(751, 328);
      c.strokeStyle = "rgba(124, 198, 250, 0.46)";
      c.lineWidth = 1.4;
      c.stroke();

      // Machined stepped brass bearing escutcheon mounted to the right cheek
      const bx = 748;
      const by = 228;

      // Outer mounting flange
      c.beginPath();
      c.ellipse(bx, by, 14, 42, 0, 0, TAU);
      const flangeG = c.createLinearGradient(bx, by - 42, bx, by + 42);
      flangeG.addColorStop(0, "#8bc4ec");
      flangeG.addColorStop(0.24, "#9d8864");
      flangeG.addColorStop(0.55, "#4f4331");
      flangeG.addColorStop(0.84, "#2c3944");
      flangeG.addColorStop(1, "#264754");
      c.fillStyle = flangeG;
      c.fill();
      c.strokeStyle = "rgba(5, 8, 12, 0.8)";
      c.lineWidth = 1.5;
      c.stroke();

      // Inner bearing collar
      c.beginPath();
      c.ellipse(bx + 7, by, 10, 29, 0, 0, TAU);
      const collarG = c.createLinearGradient(bx + 7, by - 29, bx + 7, by + 29);
      collarG.addColorStop(0, "#b8e0ff");
      collarG.addColorStop(0.28, "#c29d62");
      collarG.addColorStop(0.58, "#5d492d");
      collarG.addColorStop(0.86, "#313d48");
      collarG.addColorStop(1, "#295462");
      c.fillStyle = collarG;
      c.fill();
      if (pat && pat.brass) {
        c.save();
        c.clip();
        c.fillStyle = pat.brass;
        c.fillRect(bx - 6, by - 32, 26, 64);
        c.restore();
      }
      c.strokeStyle = "rgba(6, 10, 14, 0.72)";
      c.lineWidth = 1.2;
      c.stroke();

      // Recessed dark bearing sleeve around axle
      c.beginPath();
      c.ellipse(bx + 12, by, 7, 16, 0, 0, TAU);
      c.fillStyle = "#090d11";
      c.fill();

      // Horizontal brass axle stub protruding toward pivot
      const axleG = c.createLinearGradient(0, by - 11, 0, by + 11);
      axleG.addColorStop(0, "#d0e9ff");
      axleG.addColorStop(0.28, "#d4a862");
      axleG.addColorStop(0.62, "#594326");
      axleG.addColorStop(1, "#213640");
      c.fillStyle = axleG;
      roundedRectPath(c, bx + 9, by - 10, 18, 20, 4);
      c.fill();
      c.strokeStyle = "rgba(6, 9, 12, 0.65)";
      c.lineWidth = 1;
      c.stroke();

      c.restore();
    }

    function drawMainChassis(c, pat) {
      c.save();

      // ---------------------------------------------------------------------
      // A. 25° TOP DECK (Trapezoid receding backward)
      // ---------------------------------------------------------------------
      const topPath = new Path2D();
      topPath.moveTo(128, 42);
      topPath.lineTo(702, 42);
      topPath.quadraticCurveTo(713, 42, 717, 51);
      topPath.lineTo(741, 114);
      topPath.quadraticCurveTo(743, 121, 735, 123);
      topPath.lineTo(95, 123);
      topPath.quadraticCurveTo(87, 121, 89, 114);
      topPath.lineTo(113, 51);
      topPath.quadraticCurveTo(117, 42, 128, 42);
      topPath.closePath();

      // Outer brushed-brass top casing rim (warm amber left -> cool blue screen right)
      const topBrassG = c.createLinearGradient(92, 42, 740, 122);
      topBrassG.addColorStop(0.00, "#ecc079");
      topBrassG.addColorStop(0.16, "#c28f48");
      topBrassG.addColorStop(0.42, "#6c522f");
      topBrassG.addColorStop(0.68, "#4c4942");
      topBrassG.addColorStop(0.86, "#5c7d97");
      topBrassG.addColorStop(1.00, "#8bc7f2");
      c.fillStyle = topBrassG;
      c.fill(topPath);

      if (pat && pat.brass) {
        c.save();
        c.clip(topPath);
        c.fillStyle = pat.brass;
        c.fillRect(85, 40, 665, 88);
        c.restore();
      }

      // Crisp rear-edge highlight on top deck
      c.beginPath();
      c.moveTo(124, 43.2);
      c.lineTo(706, 43.2);
      const backEdgeG = c.createLinearGradient(124, 0, 706, 0);
      backEdgeG.addColorStop(0, "rgba(255, 224, 162, 0.72)");
      backEdgeG.addColorStop(0.5, "rgba(180, 154, 114, 0.25)");
      backEdgeG.addColorStop(1, "rgba(156, 218, 255, 0.68)");
      c.strokeStyle = backEdgeG;
      c.lineWidth = 1.4;
      c.stroke();

      // Inner recessed top deck panel: Black Morocco leatherette inlay (皮纹)
      const inlayPath = new Path2D();
      inlayPath.moveTo(138, 51);
      inlayPath.lineTo(692, 51);
      inlayPath.quadraticCurveTo(699, 51, 702, 57);
      inlayPath.lineTo(720, 106);
      inlayPath.quadraticCurveTo(722, 111, 715, 112);
      inlayPath.lineTo(115, 112);
      inlayPath.quadraticCurveTo(108, 111, 110, 106);
      inlayPath.lineTo(128, 57);
      inlayPath.quadraticCurveTo(131, 51, 138, 51);
      inlayPath.closePath();

      // Dark mechanical seam groove around leather inlay
      c.save();
      c.strokeStyle = "rgba(4, 6, 8, 0.9)";
      c.lineWidth = 3.2;
      c.stroke(inlayPath);

      c.clip(inlayPath);
      if (pat && pat.leather) {
        c.fillStyle = pat.leather;
        c.fillRect(105, 48, 622, 68);
      } else {
        c.fillStyle = "#14191c";
        c.fillRect(105, 48, 622, 68);
      }

      // Dual ambient lighting wash across leather pebble deck (warm amber left + cool blue screen right)
      const deckLight = c.createLinearGradient(110, 50, 720, 112);
      deckLight.addColorStop(0.00, "rgba(255, 186, 98, 0.24)");
      deckLight.addColorStop(0.28, "rgba(220, 150, 74, 0.08)");
      deckLight.addColorStop(0.54, "rgba(8, 12, 16, 0.28)");
      deckLight.addColorStop(0.80, "rgba(62, 152, 224, 0.14)");
      deckLight.addColorStop(1.00, "rgba(116, 206, 255, 0.30)");
      c.fillStyle = deckLight;
      c.fillRect(105, 48, 622, 68);

      // Subtle inner depth shadow from rear lip & side brass rims
      const deckDepth = c.createLinearGradient(0, 50, 0, 112);
      deckDepth.addColorStop(0, "rgba(2, 4, 6, 0.56)");
      deckDepth.addColorStop(0.24, "rgba(2, 4, 6, 0.08)");
      deckDepth.addColorStop(0.82, "rgba(2, 4, 6, 0.0)");
      deckDepth.addColorStop(1, "rgba(255, 240, 210, 0.06)");
      c.fillStyle = deckDepth;
      c.fillRect(105, 48, 622, 68);

      // Subtle brass trim stitching / twin panel expansion grooves across top leather deck
      c.strokeStyle = "rgba(5, 7, 9, 0.72)";
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(222, 51);
      c.lineTo(212, 112);
      c.moveTo(608, 51);
      c.lineTo(618, 112);
      c.stroke();

      c.strokeStyle = "rgba(218, 184, 130, 0.16)";
      c.lineWidth = 0.8;
      c.beginPath();
      c.moveTo(223.4, 51);
      c.lineTo(213.4, 112);
      c.stroke();
      c.strokeStyle = "rgba(128, 198, 248, 0.18)";
      c.beginPath();
      c.moveTo(609.4, 51);
      c.lineTo(619.4, 112);
      c.stroke();
      c.restore();

      // Tiny recessed brass rivets along the top brass bezel frame
      const topRivets = [
        [123, 81], [707, 81], [156, 46.5], [415, 46.5], [674, 46.5]
      ];
      for (const [rx, ry] of topRivets) {
        drawBrassRivet(c, rx, ry, 2.5, rx < 415);
      }

      // ---------------------------------------------------------------------
      // B. FRONT FACEPLATE (Black Baked Lacquer inside Chamfered Brass Frame)
      // ---------------------------------------------------------------------
      // Outer machined brass housing surround
      roundedRectPath(c, 88, 117, 654, 218, 12);
      const outerFrameG = c.createLinearGradient(88, 117, 742, 335);
      outerFrameG.addColorStop(0.00, "#ebb96f");
      outerFrameG.addColorStop(0.14, "#b9843f");
      outerFrameG.addColorStop(0.38, "#5d4425");
      outerFrameG.addColorStop(0.65, "#42392d");
      outerFrameG.addColorStop(0.86, "#54728a");
      outerFrameG.addColorStop(1.00, "#86c2ec");
      c.fillStyle = outerFrameG;
      c.fill();

      if (pat && pat.brass) {
        c.save();
        c.clip();
        c.fillStyle = pat.brass;
        c.fillRect(88, 117, 654, 218);
        c.restore();
      }

      // Crisp 45° front-top specular bevel ribbon (key 25° 3D cue!)
      c.beginPath();
      c.moveTo(99, 119.2);
      c.lineTo(731, 119.2);
      const browSpec = c.createLinearGradient(99, 0, 731, 0);
      browSpec.addColorStop(0.00, "rgba(255, 232, 178, 0.94)");
      browSpec.addColorStop(0.24, "rgba(244, 198, 124, 0.62)");
      browSpec.addColorStop(0.52, "rgba(176, 152, 120, 0.34)");
      browSpec.addColorStop(0.78, "rgba(126, 196, 246, 0.64)");
      browSpec.addColorStop(1.00, "rgba(192, 236, 255, 0.96)");
      c.strokeStyle = browSpec;
      c.lineWidth = 2.4;
      c.stroke();

      // Dark machined recess seam between outer brass casing and black lacquer faceplate
      roundedRectPath(c, 95, 124, 640, 204, 9);
      c.fillStyle = "#06080a";
      c.fill();

      // Main Satin-Gloss Black Lacquer Faceplate
      roundedRectPath(c, 97.5, 126.5, 635, 199, 7.5);
      const lacG = c.createLinearGradient(97, 126, 732, 325);
      lacG.addColorStop(0.00, "#241d17");
      lacG.addColorStop(0.18, "#161414");
      lacG.addColorStop(0.46, "#0d1013");
      lacG.addColorStop(0.78, "#0f1720");
      lacG.addColorStop(1.00, "#172736");
      c.fillStyle = lacG;
      c.fill();

      // Lacquer enamel micro-grain & curved specular reflections
      c.save();
      roundedRectPath(c, 97.5, 126.5, 635, 199, 7.5);
      c.clip();
      if (pat && pat.enamel) {
        c.fillStyle = pat.enamel;
        c.fillRect(97, 126, 636, 200);
      }
      // Warm amber lamp reflection lobe on upper-left lacquer
      const warmLobe = c.createRadialGradient(132, 134, 6, 132, 134, 210);
      warmLobe.addColorStop(0, "rgba(255, 194, 108, 0.22)");
      warmLobe.addColorStop(0.48, "rgba(232, 152, 66, 0.06)");
      warmLobe.addColorStop(1, "rgba(232, 152, 66, 0)");
      c.fillStyle = warmLobe;
      c.fillRect(97, 126, 320, 200);

      // Cool blue-cyan monitor reflection sheen on right lacquer
      const blueLobe = c.createRadialGradient(716, 178, 8, 716, 178, 195);
      blueLobe.addColorStop(0, "rgba(104, 196, 255, 0.25)");
      blueLobe.addColorStop(0.50, "rgba(62, 146, 218, 0.08)");
      blueLobe.addColorStop(1, "rgba(62, 146, 218, 0)");
      c.fillStyle = blueLobe;
      c.fillRect(460, 126, 275, 200);

      // Subtle lacquer clear-coat diagonal gloss sheen along upper faceplate brow
      const lacquerGlaze = c.createLinearGradient(97, 126, 390, 210);
      lacquerGlaze.addColorStop(0, "rgba(255, 224, 174, 0.08)");
      lacquerGlaze.addColorStop(0.42, "rgba(255, 232, 200, 0.025)");
      lacquerGlaze.addColorStop(1, "rgba(255, 255, 255, 0)");
      c.fillStyle = lacquerGlaze;
      c.fillRect(97, 126, 636, 95);

      // Subtle lower-edge deep teal desk bounce inside faceplate bottom margin
      const tealBounce = c.createLinearGradient(0, 304, 0, 326);
      tealBounce.addColorStop(0, "rgba(20, 68, 76, 0)");
      tealBounce.addColorStop(1, "rgba(32, 102, 112, 0.18)");
      c.fillStyle = tealBounce;
      c.fillRect(97, 304, 636, 22);
      c.restore();

      // Side recessed Morocco leather grip inlays on left & right of faceplate
      const sidePads = [
        [104, 150, 20, 152, true],
        [706, 150, 20, 152, false]
      ];
      for (const [px, py, pw, ph, isLeft] of sidePads) {
        c.save();
        roundedRectPath(c, px, py, pw, ph, 4);
        c.fillStyle = "#080b0d";
        c.fill();
        c.clip();
        if (pat && pat.leather) {
          c.fillStyle = pat.leather;
          c.fillRect(px, py, pw, ph);
        }
        const tint = c.createLinearGradient(px, py, px + pw, py + ph);
        tint.addColorStop(0, isLeft ? "rgba(255, 190, 108, 0.16)" : "rgba(92, 184, 250, 0.16)");
        tint.addColorStop(1, "rgba(4, 8, 11, 0.34)");
        c.fillStyle = tint;
        c.fillRect(px, py, pw, ph);
        c.restore();

        // Fine brass hairline border around leather side grip
        roundedRectPath(c, px, py, pw, ph, 4);
        c.strokeStyle = isLeft ? "rgba(210, 162, 92, 0.42)" : "rgba(116, 182, 228, 0.40)";
        c.lineWidth = 1.0;
        c.stroke();
      }

      // 4 precision slotted brass corner screws on black lacquer faceplate
      drawSlottedScrew(c, 114, 138, 4.4, 0.42, true);
      drawSlottedScrew(c, 716, 138, 4.4, -0.65, false);
      drawSlottedScrew(c, 114, 314, 4.4, -0.35, true);
      drawSlottedScrew(c, 716, 314, 4.4, 0.78, false);

      // Lower front bezel: 7 subtle recessed brass version index pips (1..7)
      const activeIdx = (flip && flip.progress > 0.45 ? flip.to : displayVersion);
      const pipStartX = 340;
      const pipStep = 25;
      const pipY = 317.5;
      for (let i = 1; i <= MAX_VERSION; i++) {
        const px = pipStartX + (i - 1) * pipStep;
        const isCurrent = i === activeIdx;
        const isSeven = i === 7;

        // Countersunk recess
        c.beginPath();
        c.arc(px, pipY, isSeven ? 4.2 : 3.2, 0, TAU);
        c.fillStyle = "rgba(3, 5, 7, 0.88)";
        c.fill();

        if (isSeven) {
          // Hairline brass ring distinguishing the 7th position
          c.beginPath();
          c.arc(px, pipY, 4.6, 0, TAU);
          c.strokeStyle = isCurrent ? "rgba(232, 182, 102, 0.86)" : "rgba(156, 126, 82, 0.42)";
          c.lineWidth = 0.9;
          c.stroke();
        }

        // Brass / vermilion pip core
        c.beginPath();
        c.arc(px, pipY, isCurrent ? 2.5 : 1.9, 0, TAU);
        if (isCurrent && isSeven) {
          c.fillStyle = "#d94a38";
        } else if (isCurrent) {
          c.fillStyle = "#ecc278";
        } else {
          c.fillStyle = "rgba(142, 118, 84, 0.42)";
        }
        c.fill();

        if (isCurrent) {
          c.beginPath();
          c.arc(px - 0.7, pipY - 0.7, 0.85, 0, TAU);
          c.fillStyle = "rgba(255, 246, 224, 0.85)";
          c.fill();
        }
      }

      c.restore();
    }

    function drawBrassRivet(c, x, y, r, warmSide) {
      c.save();
      c.beginPath();
      c.arc(x, y + 0.5, r + 0.9, 0, TAU);
      c.fillStyle = "rgba(4, 6, 8, 0.72)";
      c.fill();

      const g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, 0.2, x, y, r);
      if (warmSide) {
        g.addColorStop(0, "#ffe4ad");
        g.addColorStop(0.55, "#b3803c");
        g.addColorStop(1, "#443016");
      } else {
        g.addColorStop(0, "#c8e7ff");
        g.addColorStop(0.55, "#78858a");
        g.addColorStop(1, "#2a343d");
      }
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fillStyle = g;
      c.fill();
      c.restore();
    }

    function drawSlottedScrew(c, x, y, r, angle, warmSide) {
      c.save();
      // Countersunk shadow well
      c.beginPath();
      c.arc(x, y, r + 1.4, 0, TAU);
      c.fillStyle = "rgba(3, 5, 7, 0.86)";
      c.fill();

      // Screw head dome
      const g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, 0.3, x, y, r);
      if (warmSide) {
        g.addColorStop(0, "#ffe2a6");
        g.addColorStop(0.52, "#ad7b39");
        g.addColorStop(1, "#3c2912");
      } else {
        g.addColorStop(0, "#c4e5ff");
        g.addColorStop(0.52, "#79807c");
        g.addColorStop(1, "#26313b");
      }
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fillStyle = g;
      c.fill();

      // Machined screwdriver slot
      c.translate(x, y);
      c.rotate(angle);
      c.beginPath();
      c.moveTo(-r * 0.78, 0);
      c.lineTo(r * 0.78, 0);
      c.strokeStyle = "rgba(8, 10, 12, 0.82)";
      c.lineWidth = 1.3;
      c.stroke();
      c.beginPath();
      c.moveTo(-r * 0.72, 1.0);
      c.lineTo(r * 0.72, 1.0);
      c.strokeStyle = warmSide ? "rgba(255, 224, 158, 0.38)" : "rgba(154, 214, 255, 0.38)";
      c.lineWidth = 0.7;
      c.stroke();
      c.restore();
    }

    function drawSplitFlapChamber(c, pat) {
      c.save();

      // Outer stepped brass bezel surrounding the recessed split-flap window
      const bx = 136;
      const by = 140;
      const bw = 558;
      const bh = 166;

      // Subtle hover highlight when pointer hovers face
      roundedRectPath(c, bx - 4, by - 4, bw + 8, bh + 8, 11);
      const bezelG = c.createLinearGradient(bx - 4, by - 4, bx + bw + 4, by + bh + 4);
      bezelG.addColorStop(0.00, "#d8a45c");
      bezelG.addColorStop(0.22, "#8e6632");
      bezelG.addColorStop(0.52, "#463828");
      bezelG.addColorStop(0.78, "#4c5c69");
      bezelG.addColorStop(1.00, "#7ab4dc");
      c.fillStyle = bezelG;
      c.fill();
      if (pat && pat.brass) {
        c.save();
        c.clip();
        c.fillStyle = pat.brass;
        c.fillRect(bx - 4, by - 4, bw + 8, bh + 8);
        c.restore();
      }

      // Inner chamfer highlight on bottom sill (catches overhead 25° light)
      c.beginPath();
      c.moveTo(bx + 6, by + bh + 2.5);
      c.lineTo(bx + bw - 6, by + bh + 2.5);
      const sillG = c.createLinearGradient(bx, 0, bx + bw, 0);
      sillG.addColorStop(0, "rgba(255, 224, 162, 0.62)");
      sillG.addColorStop(0.5, "rgba(182, 152, 108, 0.25)");
      sillG.addColorStop(1, "rgba(146, 214, 255, 0.62)");
      c.strokeStyle = sillG;
      c.lineWidth = 1.6;
      c.stroke();

      // Deep dark recessed mechanical housing chamber
      roundedRectPath(c, bx, by, bw, bh, 8);
      c.fillStyle = "#040608";
      c.fill();

      // 25° recessed top inner ceiling overhang (gives real cavity depth!)
      c.save();
      roundedRectPath(c, bx, by, bw, bh, 8);
      c.clip();

      const ceilingG = c.createLinearGradient(0, by, 0, by + 16);
      ceilingG.addColorStop(0, "#14181d");
      ceilingG.addColorStop(0.55, "#090c0f");
      ceilingG.addColorStop(1, "#030507");
      c.fillStyle = ceilingG;
      c.fillRect(bx, by, bw, 16);

      // Left & right inner chamber walls
      c.fillStyle = "rgba(120, 178, 224, 0.09)";
      c.fillRect(bx + bw - 8, by, 8, bh);
      c.fillStyle = "rgba(235, 176, 98, 0.08)";
      c.fillRect(bx, by, 8, bh);

      // Central brass/gunmetal septum divider between VERSION bay and numeral drum
      const sepX = 450;
      const sepW = 14;
      const sepG = c.createLinearGradient(sepX, by, sepX + sepW, by);
      sepG.addColorStop(0, "#171410");
      sepG.addColorStop(0.35, "#3a2e20");
      sepG.addColorStop(0.65, "#232a32");
      sepG.addColorStop(1, "#0c1014");
      c.fillStyle = sepG;
      c.fillRect(sepX, by, sepW, bh);

      // Mechanical Version-07 ruby status aperture embedded cleanly in upper bridge of septum
      drawSeventhAperture(c, sepX + sepW * 0.5, by + 26, seventhFlag);

      // Horizontal steel spindle rod running behind both bays
      const midY = by + bh * 0.5 + 2; // y = 225
      const rodG = c.createLinearGradient(0, midY - 2.5, 0, midY + 2.5);
      rodG.addColorStop(0, "#8ea0ad");
      rodG.addColorStop(0.5, "#384149");
      rodG.addColorStop(1, "#12161a");
      c.fillStyle = rodG;
      c.fillRect(bx + 4, midY - 2, bw - 8, 4);

      // ---------------------------------------------------------------------
      // LEFT BAY: "VERSION" Matte Enamel Split-Flap Plaque
      // ---------------------------------------------------------------------
      const lCard = { x: 150, y: 154, w: 292, h: 140 };
      const plaqueTremor = chassisTremor > 0 ? Math.sin(chassisTremorPhase * 1.15) * chassisTremor * 0.45 : 0;
      drawVersionPlaque(c, lCard.x, lCard.y + plaqueTremor, lCard.w, lCard.h, pat, seventhFlag);

      // ---------------------------------------------------------------------
      // RIGHT BAY: Active 01..07 Mechanical Split-Flap Drum
      // ---------------------------------------------------------------------
      const rCard = { x: 472, y: 154, w: 208, h: 140 };

      // Stacked resting leaf edges visible behind top & bottom of drum (depth!)
      drawStackedFlapEdges(c, rCard.x, rCard.y, rCard.w, rCard.h);

      // Render active stationary & folding split-flap halves
      drawActiveNumeralDrum(c, rCard.x, rCard.y, rCard.w, rCard.h, pat);

      // Top inner bezel overhang shadow cast softly across upper edge of both bays
      const topShadow = c.createLinearGradient(0, by, 0, by + 28);
      topShadow.addColorStop(0, "rgba(0, 0, 0, 0.72)");
      topShadow.addColorStop(0.45, "rgba(0, 0, 0, 0.28)");
      topShadow.addColorStop(1, "rgba(0, 0, 0, 0)");
      c.fillStyle = topShadow;
      c.fillRect(bx, by, bw, 28);

      // Subtle hover sheen inside bezel when cursor is over the display
      if (hoverZone === "face") {
        const hoverG = c.createLinearGradient(bx, by, bx + bw, by);
        hoverG.addColorStop(0, "rgba(255, 206, 134, 0.045)");
        hoverG.addColorStop(0.5, "rgba(255, 255, 255, 0.02)");
        hoverG.addColorStop(1, "rgba(116, 204, 255, 0.05)");
        c.fillStyle = hoverG;
        c.fillRect(bx, by, bw, bh);
      }

      c.restore();
      c.restore();
    }

    function drawSeventhAperture(c, cx, cy, openAmount) {
      c.save();
      // Tiny brass bezel ring
      c.beginPath();
      c.arc(cx, cy, 5.4, 0, TAU);
      c.fillStyle = "#5c4a32";
      c.fill();
      c.beginPath();
      c.arc(cx, cy, 4.3, 0, TAU);
      c.fillStyle = "#080b0e";
      c.fill();

      // Mechanical shutter rotating from matte black (0) to deep archival vermilion enamel (1)
      if (openAmount > 0.02) {
        c.save();
        c.beginPath();
        c.arc(cx, cy, 3.8, 0, TAU);
        c.clip();
        const slideY = (1 - openAmount) * 7.6;
        const rg = c.createRadialGradient(cx - 1.1, cy - 1.1 + slideY, 0.4, cx, cy + slideY, 4.2);
        rg.addColorStop(0, "#f26b54");
        rg.addColorStop(0.52, "#c03526");
        rg.addColorStop(1, "#5c140e");
        c.fillStyle = rg;
        c.fillRect(cx - 4.5, cy - 4.5 + slideY, 9, 9);
        // Tiny glassy highlight pinpoint
        c.beginPath();
        c.arc(cx - 1.1, cy - 1.2 + slideY, 1.1, 0, TAU);
        c.fillStyle = `rgba(255, 232, 214, ${(0.72 * openAmount).toFixed(3)})`;
        c.fill();
        c.restore();
      }
      c.restore();
    }

    function drawVersionPlaque(c, x, y, w, h, pat, sevenAmt) {
      const midY = y + h * 0.5;
      const splitGap = 3.2;

      c.save();
      // Matte charcoal enameled blade
      flapBladePath(c, x, y, w, h, 7, midY, 6.5, 15);
      const cardG = c.createLinearGradient(x, y, x + w, y + h);
      cardG.addColorStop(0.00, "#23211e");
      cardG.addColorStop(0.35, "#191b1d");
      cardG.addColorStop(0.75, "#14171b");
      cardG.addColorStop(1.00, "#171d24");
      c.fillStyle = cardG;
      c.fill();

      c.save();
      c.clip();
      if (pat && pat.enamel) {
        c.fillStyle = pat.enamel;
        c.fillRect(x, y, w, h);
      }
      // Subtle top/bottom half lighting step across split seam
      c.fillStyle = "rgba(255, 234, 198, 0.032)";
      c.fillRect(x, y, w, h * 0.5);
      c.fillStyle = "rgba(0, 0, 0, 0.14)";
      c.fillRect(x, midY, w, h * 0.5);

      // Subtle warm lamp gradient on left edge of plaque
      const warmEdge = c.createLinearGradient(x, y, x + 95, y);
      warmEdge.addColorStop(0, "rgba(255, 194, 114, 0.09)");
      warmEdge.addColorStop(1, "rgba(255, 194, 114, 0)");
      c.fillStyle = warmEdge;
      c.fillRect(x, y, 95, h);

      // Crisp geometric "VERSION" lettering
      const textColor = sevenAmt > 0.5 ? "#efe5ce" : "#e5dcc8";
      c.strokeStyle = textColor;
      drawVersionWord(c, x + 22, y + 40, w - 44, 60);

      // Subtle archival hairline underbar on Version 07 (fades smoothly with sevenAmt)
      if (sevenAmt > 0.02) {
        c.fillStyle = `rgba(214, 166, 92, ${(0.45 * sevenAmt).toFixed(3)})`;
        c.fillRect(x + 24, y + h - 18, (w - 48) * sevenAmt, 1.8);
      }

      // Center mechanical split seam & shadow
      c.fillStyle = "#040608";
      c.fillRect(x, midY - splitGap * 0.5, w, splitGap);
      c.fillStyle = "rgba(255, 235, 200, 0.10)";
      c.fillRect(x, midY + splitGap * 0.5, w, 1.1);
      c.restore();

      // Thin metallic blade rim highlight
      flapBladePath(c, x, y, w, h, 7, midY, 6.5, 15);
      c.strokeStyle = "rgba(220, 194, 152, 0.18)";
      c.lineWidth = 1.0;
      c.stroke();

      // Left & right brushed steel hinge clips gripping the spindle
      drawHingeClips(c, x, y, w, h, midY);
      c.restore();
    }

    function drawHingeClips(c, x, y, w, h, midY) {
      c.save();
      const clips = [
        [x - 1, midY - 7, 7, 14],
        [x + w - 6, midY - 7, 7, 14]
      ];
      for (const [cx, cy, cw, ch] of clips) {
        const cg = c.createLinearGradient(cx, cy, cx, cy + ch);
        cg.addColorStop(0, "#b8a68a");
        cg.addColorStop(0.45, "#5e564a");
        cg.addColorStop(1, "#24282e");
        c.fillStyle = cg;
        roundedRectPath(c, cx, cy, cw, ch, 1.5);
        c.fill();
        c.strokeStyle = "rgba(4, 6, 8, 0.8)";
        c.lineWidth = 0.8;
        c.stroke();
      }
      c.restore();
    }

    function drawStackedFlapEdges(c, x, y, w, h) {
      // Subtle visible edges of stacked resting metal leaves behind the front card
      c.save();
      for (let i = 3; i >= 1; i--) {
        const dy = i * 2.1;
        const inset = i * 1.4;
        // Upper stack lamination edges
        c.fillStyle = `rgba(140, 154, 168, ${(0.18 - i * 0.04).toFixed(3)})`;
        c.fillRect(x + 8 + inset, y - dy, w - 16 - inset * 2, 1.1);
        // Lower stack lamination edges (brighter, catching downward grazing light)
        c.fillStyle = `rgba(162, 178, 194, ${(0.28 - i * 0.05).toFixed(3)})`;
        c.fillRect(x + 8 + inset, y + h + dy - 0.8, w - 16 - inset * 2, 1.2);
      }
      c.restore();
    }

    // Draws either the TOP half ("top") or BOTTOM half ("bottom") of a numeral blade (1..7)
    // in card-local coordinates centered at the horizontal spindle (0, 0), width w, height h.
    function drawNumeralHalf(c, versionNum, half, w, h, pat, shadeDelta, glintPos) {
      const halfH = h * 0.5;
      const gap = 1.65; // half of the 3.3px center split gap
      const x = -w * 0.5;
      const y = -halfH;
      const isSeven = versionNum === 7;

      c.save();
      // Clip strictly to top or bottom half, leaving the clean split seam
      c.beginPath();
      if (half === "top") {
        c.rect(x - 2, y - 2, w + 4, halfH - gap + 2);
      } else {
        c.rect(x - 2, gap, w + 4, halfH - gap + 2);
      }
      c.clip();

      // Blade silhouette
      flapBladePath(c, x, y, w, h, 7, 0, 6.5, 15);
      const bg = c.createLinearGradient(x, y, x + w, y + h);
      bg.addColorStop(0.00, "#21201d");
      bg.addColorStop(0.42, "#171a1e");
      bg.addColorStop(0.80, "#131922");
      bg.addColorStop(1.00, "#17222e");
      c.fillStyle = bg;
      c.fill();

      c.save();
      c.clip();
      if (pat && pat.enamel) {
        c.fillStyle = pat.enamel;
        c.fillRect(x, y, w, h);
      }

      // Subtle upper-half ambient catch vs lower-half resting tone
      if (half === "top") {
        c.fillStyle = "rgba(255, 236, 204, 0.035)";
        c.fillRect(x, y, w, halfH);
      } else {
        c.fillStyle = "rgba(0, 0, 0, 0.14)";
        c.fillRect(x, 0, w, halfH);
      }

      // Cool blue screen grazing sheen on the right edge of the numeral blade
      const blueRim = c.createLinearGradient(x + w - 72, 0, x + w, 0);
      blueRim.addColorStop(0, "rgba(84, 178, 248, 0)");
      blueRim.addColorStop(1, "rgba(104, 198, 255, 0.13)");
      c.fillStyle = blueRim;
      c.fillRect(x + w - 72, y, 72, h);

      // Draw bold Solari "0" and version digit "1".."7"
      const digitColor = isSeven ? "#f7e7c2" : "#eae2cf";
      c.strokeStyle = digitColor;
      const dW = 66;
      const dH = 98;
      const dGap = 16;
      const dLeft = -(dW * 2 + dGap) * 0.5;
      const dTop = -dH * 0.5;
      drawSolariDigit(c, 0, dLeft, dTop, dW, dH);
      drawSolariDigit(c, versionNum, dLeft + dW + dGap, dTop, dW, dH);

      // Subtle Version-07 Archival Easter Egg details on the blade itself:
      // 1) Tiny vermilion-red archival registration dash in top-right corner
      // 2) Fine warm-gilt micro-rule under the 7
      if (isSeven) {
        c.fillStyle = "#d44434";
        roundedRectPath(c, x + w - 24, y + 11, 13, 4.2, 1.8);
        c.fill();
        c.fillStyle = "rgba(255, 224, 200, 0.42)";
        c.fillRect(x + w - 23, y + 11.4, 11, 1.0);

        c.fillStyle = "rgba(232, 184, 102, 0.62)";
        c.fillRect(dLeft + dW + dGap + 6, dTop + dH + 6.5, dW - 12, 2.0);
      }

      // Dynamic lighting / tilt shading during 3D leaf fold
      if (shadeDelta > 0.005) {
        // Specular sheen flash as the tilting blade catches left lamp + right monitor
        const sheenG = c.createLinearGradient(x, y, x + w, y);
        sheenG.addColorStop(0, `rgba(255, 212, 138, ${(shadeDelta * 0.30).toFixed(3)})`);
        sheenG.addColorStop(0.55, `rgba(236, 232, 226, ${(shadeDelta * 0.14).toFixed(3)})`);
        sheenG.addColorStop(1, `rgba(128, 210, 255, ${(shadeDelta * 0.34).toFixed(3)})`);
        c.fillStyle = sheenG;
        c.fillRect(x, y, w, h);
      } else if (shadeDelta < -0.005) {
        c.fillStyle = `rgba(2, 4, 7, ${clamp(-shadeDelta, 0, 0.78).toFixed(3)})`;
        c.fillRect(x, y, w, h);
      }

      // One-shot warm gilt sheen glide upon landing on Version 07
      if (isSeven && glintPos > 0 && glintPos < 1) {
        const gx = lerp(x - 60, x + w + 60, glintPos);
        const gg = c.createLinearGradient(gx - 38, y, gx + 38, y + h * 0.4);
        gg.addColorStop(0, "rgba(255, 228, 166, 0)");
        gg.addColorStop(0.5, "rgba(255, 232, 176, 0.18)");
        gg.addColorStop(1, "rgba(255, 228, 166, 0)");
        c.fillStyle = gg;
        c.fillRect(x, y, w, h);
      }

      // Inner crisp lip highlight right beside the split seam
      if (half === "bottom") {
        c.fillStyle = "rgba(255, 238, 206, 0.11)";
        c.fillRect(x, gap, w, 1.1);
      } else {
        c.fillStyle = "rgba(0, 0, 0, 0.35)";
        c.fillRect(x, -gap - 1.2, w, 1.2);
      }

      c.restore();

      // Subtle blade perimeter bevel
      flapBladePath(c, x, y, w, h, 7, 0, 6.5, 15);
      c.strokeStyle = isSeven ? "rgba(224, 188, 128, 0.24)" : "rgba(182, 198, 214, 0.18)";
      c.lineWidth = 1.0;
      c.stroke();

      c.restore();
    }

    function drawActiveNumeralDrum(c, x, y, w, h, pat) {
      const cx = x + w * 0.5;
      const cy = y + h * 0.5;

      c.save();
      c.translate(cx, cy);

      if (flip && !flip.bouncing) {
        // Active 3D split-flap folding transition
        // Ease slightly: brisk mechanical snap around midpoint, crisp arrival
        const raw = clamp(flip.progress, 0, 1);
        const eased = raw < 0.5
          ? 2 * raw * raw
          : 1 - Math.pow(-2 * raw + 2, 2) * 0.5;
        const theta = eased * Math.PI; // 0 -> PI

        if (flip.dir > 0) {
          // FORWARD FLIP (Top leaf falls downward over bottom)
          // Stationary backdrop: top = TO, bottom = FROM
          drawNumeralHalf(c, flip.to, "top", w, h, pat, -0.18 * (1 - raw), 0);
          drawNumeralHalf(c, flip.from, "bottom", w, h, pat, 0, 0);

          // Moving cast shadow on lower stationary half as top leaf swings down
          const shadowStrength = Math.sin(theta) * 0.62;
          if (shadowStrength > 0.01) {
            const shH = 12 + Math.sin(theta) * (h * 0.44);
            const sg = c.createLinearGradient(0, 1.6, 0, 1.6 + shH);
            sg.addColorStop(0, `rgba(0, 0, 0, ${shadowStrength.toFixed(3)})`);
            sg.addColorStop(1, "rgba(0, 0, 0, 0)");
            c.fillStyle = sg;
            c.fillRect(-w * 0.5, 1.6, w, shH);
          }

          if (theta < Math.PI * 0.5) {
            // Phase 1: FROM top half folding down (0 -> 90°)
            const scaleY = Math.max(0.015, Math.cos(theta));
            const flareX = 1 + 0.026 * Math.sin(theta);
            const sheen = theta < 1.15 ? Math.sin(theta * 1.45) * 0.95 : -((theta - 1.15) / 0.42) * 0.45;
            c.save();
            c.scale(flareX, scaleY);
            drawNumeralHalf(c, flip.from, "top", w, h, pat, sheen, 0);
            c.restore();

            // 3D metallic edge thickness at the swinging outer edge
            const edgeY = -h * 0.5 * scaleY;
            const edgeThick = 2.8 * Math.sin(theta);
            c.fillStyle = "rgba(218, 198, 166, 0.58)";
            c.fillRect(-w * 0.5 * flareX + 6, edgeY - edgeThick, w * flareX - 12, edgeThick);
          } else {
            // Phase 2: TO bottom half unfolding downward (90° -> 180°)
            const scaleY = Math.max(0.015, -Math.cos(theta));
            const flareX = 1 + 0.026 * Math.sin(theta);
            const dark = -Math.pow(1 - scaleY, 1.35) * 0.58;
            c.save();
            c.scale(flareX, scaleY);
            drawNumeralHalf(c, flip.to, "bottom", w, h, pat, dark, 0);
            c.restore();

            // 3D swinging edge highlight
            const edgeY = h * 0.5 * scaleY;
            const edgeThick = 2.6 * Math.sin(theta);
            c.fillStyle = "rgba(186, 212, 234, 0.52)";
            c.fillRect(-w * 0.5 * flareX + 6, edgeY, w * flareX - 12, edgeThick);
          }
        } else {
          // BACKWARD FLIP (Bottom leaf lifts upward over top)
          // Stationary backdrop: top = FROM, bottom = TO
          drawNumeralHalf(c, flip.from, "top", w, h, pat, 0, 0);
          drawNumeralHalf(c, flip.to, "bottom", w, h, pat, -0.18 * (1 - raw), 0);

          // Cast shadow on upper half as bottom leaf sweeps up
          const shadowStrength = Math.sin(theta) * 0.54;
          if (shadowStrength > 0.01) {
            const shH = 10 + Math.sin(theta) * (h * 0.40);
            const sg = c.createLinearGradient(0, -1.6, 0, -1.6 - shH);
            sg.addColorStop(0, `rgba(0, 0, 0, ${shadowStrength.toFixed(3)})`);
            sg.addColorStop(1, "rgba(0, 0, 0, 0)");
            c.fillStyle = sg;
            c.fillRect(-w * 0.5, -1.6 - shH, w, shH);
          }

          if (theta < Math.PI * 0.5) {
            // Phase 1: FROM bottom half lifting up (0 -> 90°)
            const scaleY = Math.max(0.015, Math.cos(theta));
            const flareX = 1 + 0.026 * Math.sin(theta);
            const shade = theta < 1.1 ? Math.sin(theta * 1.4) * 0.72 : -((theta - 1.1) / 0.47) * 0.42;
            c.save();
            c.scale(flareX, scaleY);
            drawNumeralHalf(c, flip.from, "bottom", w, h, pat, shade, 0);
            c.restore();

            const edgeY = h * 0.5 * scaleY;
            const edgeThick = 2.6 * Math.sin(theta);
            c.fillStyle = "rgba(188, 214, 236, 0.52)";
            c.fillRect(-w * 0.5 * flareX + 6, edgeY, w * flareX - 12, edgeThick);
          } else {
            // Phase 2: TO top half unfolding upward (90° -> 180°)
            const scaleY = Math.max(0.015, -Math.cos(theta));
            const flareX = 1 + 0.026 * Math.sin(theta);
            const dark = -Math.pow(1 - scaleY, 1.35) * 0.55;
            c.save();
            c.scale(flareX, scaleY);
            drawNumeralHalf(c, flip.to, "top", w, h, pat, dark, 0);
            c.restore();

            const edgeY = -h * 0.5 * scaleY;
            const edgeThick = 2.6 * Math.sin(theta);
            c.fillStyle = "rgba(220, 198, 166, 0.54)";
            c.fillRect(-w * 0.5 * flareX + 6, edgeY - edgeThick, w * flareX - 12, edgeThick);
          }
        }
      } else if (flip && flip.bouncing) {
        // Subtle crisp physical slap-down flutter rebound at the end of a flip
        const bt = clamp(flip.bounceT, 0, 1);
        const flutter = Math.sin(bt * Math.PI) * (1 - bt) * 0.085;
        drawNumeralHalf(c, displayVersion, "top", w, h, pat, 0, seventhGlint);
        drawNumeralHalf(c, displayVersion, "bottom", w, h, pat, 0, seventhGlint);
        if (flutter > 0.002) {
          c.save();
          if (flip.dir > 0) {
            c.scale(1 + flutter * 0.14, 1 - flutter);
            drawNumeralHalf(c, displayVersion, "bottom", w, h, pat, flutter * 1.4, seventhGlint);
          } else {
            c.scale(1 + flutter * 0.14, 1 - flutter);
            drawNumeralHalf(c, displayVersion, "top", w, h, pat, flutter * 1.4, seventhGlint);
          }
          c.restore();
        }
      } else if (Math.abs(dragPeek) > 0.015) {
        // Live tactile peek while finger/cursor pulls on the flap face before commit
        const dir = dragPeek > 0 ? 1 : -1;
        const peekFrac = clamp(Math.abs(dragPeek), 0, 0.42);
        const theta = peekFrac * Math.PI;
        const nextVer = wrapVersion(displayVersion + dir);
        const scaleY = Math.cos(theta);
        const flareX = 1 + 0.022 * Math.sin(theta);

        if (dir > 0) {
          drawNumeralHalf(c, nextVer, "top", w, h, pat, -0.22, 0);
          drawNumeralHalf(c, displayVersion, "bottom", w, h, pat, 0, 0);
          c.save();
          c.scale(flareX, scaleY);
          drawNumeralHalf(c, displayVersion, "top", w, h, pat, Math.sin(theta) * 0.65, 0);
          c.restore();
        } else {
          drawNumeralHalf(c, displayVersion, "top", w, h, pat, 0, 0);
          drawNumeralHalf(c, nextVer, "bottom", w, h, pat, -0.22, 0);
          c.save();
          c.scale(flareX, scaleY);
          drawNumeralHalf(c, displayVersion, "bottom", w, h, pat, Math.sin(theta) * 0.65, 0);
          c.restore();
        }
      } else {
        // Crisp resting state
        drawNumeralHalf(c, displayVersion, "top", w, h, pat, 0, seventhGlint);
        drawNumeralHalf(c, displayVersion, "bottom", w, h, pat, 0, seventhGlint);
      }

      // Central horizontal split gap shadow + side hinge clips
      c.fillStyle = "rgba(3, 5, 7, 0.92)";
      c.fillRect(-w * 0.5, -1.65, w, 3.3);
      drawHingeClips(c, -w * 0.5, -h * 0.5, w, h, 0);

      c.restore();
    }

    function drawBrassLeverArm(c, pat) {
      // Pivot at right axle stub (768, 228)
      const px = 768;
      const py = 228;
      const restAngle = -0.26; // slightly elevated mechanical toggle stance
      const angle = restAngle + leverAngle;

      // 25° perspective projection of swinging arm
      const armLen = 64;
      const dx = Math.cos(angle) * armLen;
      const dy = Math.sin(angle) * armLen * 0.92;
      const tipX = px + dx;
      const tipY = py + dy;
      const depthScale = 1 + Math.cos(angle) * 0.06;

      c.save();

      // 1. Forged brass pivot hub
      c.beginPath();
      c.arc(px, py, 13.5, 0, TAU);
      const hubG = c.createRadialGradient(px - 4, py - 5, 1.5, px, py, 14);
      hubG.addColorStop(0.00, "#ffe4ad");
      hubG.addColorStop(0.45, "#b78844");
      hubG.addColorStop(0.82, "#596a78");
      hubG.addColorStop(1.00, "#243542");
      c.fillStyle = hubG;
      c.fill();
      c.strokeStyle = "rgba(6, 9, 12, 0.78)";
      c.lineWidth = 1.4;
      c.stroke();

      // 2. Tapered chamfered brass crank arm connecting hub to handle
      const ux = dx / (armLen || 1);
      const uy = dy / (armLen || 1);
      const nx = -uy;
      const ny = ux;
      const rBase = 9.2;
      const rTip = 6.2 * depthScale;

      c.beginPath();
      c.moveTo(px + nx * rBase, py + ny * rBase);
      c.lineTo(tipX + nx * rTip, tipY + ny * rTip);
      c.lineTo(tipX - nx * rTip, tipY - ny * rTip);
      c.lineTo(px - nx * rBase, py - ny * rBase);
      c.closePath();

      const armG = c.createLinearGradient(
        px + nx * rBase, py + ny * rBase,
        px - nx * rBase, py - ny * rBase
      );
      armG.addColorStop(0.00, "#ffe2a6"); // top-left warm key light
      armG.addColorStop(0.28, "#c9964c");
      armG.addColorStop(0.62, "#614828");
      armG.addColorStop(0.88, "#4b6980"); // cool blue screen bounce
      armG.addColorStop(1.00, "#7ec0ec");
      c.fillStyle = armG;
      c.fill();

      if (pat && pat.brass) {
        c.save();
        c.clip();
        c.fillStyle = pat.brass;
        c.fillRect(px - 20, py - 95, 115, 190);
        c.restore();
      }
      c.strokeStyle = "rgba(8, 11, 14, 0.72)";
      c.lineWidth = 1.2;
      c.stroke();

      // Crisp chamfer specular line along upper ridge of crank arm
      c.beginPath();
      c.moveTo(px + nx * (rBase - 2.4), py + ny * (rBase - 2.4));
      c.lineTo(tipX + nx * (rTip - 1.8), tipY + ny * (rTip - 1.8));
      c.strokeStyle = "rgba(255, 240, 196, 0.65)";
      c.lineWidth = 1.4;
      c.stroke();

      // Center brass pivot cap rivet
      drawBrassRivet(c, px, py, 4.6, false);

      // 3. Turned cylindrical knurled brass handle knob extending outward to the right
      const knobW = 36 * depthScale;
      const knobH = 27 * depthScale;
      const kx = tipX - 5;
      const ky = tipY - knobH * 0.5;

      // Subtle hover glow cue when pointer is over the brass lever
      if (hoverZone === "lever" || (drag && drag.zone === "lever")) {
        c.save();
        c.beginPath();
        c.ellipse(kx + knobW * 0.55, tipY, knobW * 0.78, knobH * 0.88, 0, 0, TAU);
        const halo = c.createRadialGradient(kx + knobW * 0.55, tipY, 4, kx + knobW * 0.55, tipY, knobW * 0.88);
        halo.addColorStop(0, "rgba(255, 214, 142, 0.24)");
        halo.addColorStop(0.6, "rgba(116, 202, 255, 0.14)");
        halo.addColorStop(1, "rgba(116, 202, 255, 0)");
        c.fillStyle = halo;
        c.fill();
        c.restore();
      }

      // Cylinder barrel body
      roundedRectPath(c, kx, ky, knobW, knobH, 7.5 * depthScale);
      const barrelG = c.createLinearGradient(kx, ky, kx, ky + knobH);
      barrelG.addColorStop(0.00, "#fff0c8");
      barrelG.addColorStop(0.18, "#e2b267");
      barrelG.addColorStop(0.46, "#8c6530");
      barrelG.addColorStop(0.74, "#4b4135");
      barrelG.addColorStop(0.90, "#4f748f");
      barrelG.addColorStop(1.00, "#7ec0ee");
      c.fillStyle = barrelG;
      c.fill();

      // Fine vertical machined knurling ridges across the barrel grip
      c.save();
      roundedRectPath(c, kx, ky, knobW, knobH, 7.5 * depthScale);
      c.clip();
      const ribs = 7;
      for (let i = 1; i <= ribs; i++) {
        const rx = kx + 4 + (i / (ribs + 1)) * (knobW - 14);
        c.beginPath();
        c.moveTo(rx, ky + 2);
        c.lineTo(rx, ky + knobH - 2);
        c.strokeStyle = "rgba(26, 16, 6, 0.44)";
        c.lineWidth = 1.4;
        c.stroke();
        c.beginPath();
        c.moveTo(rx + 1.3, ky + 2);
        c.lineTo(rx + 1.3, ky + knobH - 2);
        c.strokeStyle = "rgba(255, 236, 188, 0.34)";
        c.lineWidth = 0.9;
        c.stroke();
      }
      // Cool blue screen reflection wrapping the right-most face of the brass barrel
      const rightSheen = c.createLinearGradient(kx + knobW * 0.5, ky, kx + knobW, ky);
      rightSheen.addColorStop(0, "rgba(104, 198, 255, 0)");
      rightSheen.addColorStop(1, "rgba(128, 214, 255, 0.34)");
      c.fillStyle = rightSheen;
      c.fillRect(kx + knobW * 0.45, ky, knobW * 0.55, knobH);
      c.restore();

      roundedRectPath(c, kx, ky, knobW, knobH, 7.5 * depthScale);
      c.strokeStyle = "rgba(8, 12, 16, 0.78)";
      c.lineWidth = 1.25;
      c.stroke();

      // Domed brass end-cap on the outer right face of the handle (catches blue monitor glow!)
      const capX = kx + knobW - 5.2 * depthScale;
      c.beginPath();
      c.ellipse(capX, tipY, 5.4 * depthScale, knobH * 0.45, 0, 0, TAU);
      const capG = c.createRadialGradient(
        capX - 1.5, tipY - 3.5, 1,
        capX, tipY, knobH * 0.48
      );
      capG.addColorStop(0.00, "#d8f0ff");
      capG.addColorStop(0.36, "#96c7ea");
      capG.addColorStop(0.72, "#756854");
      capG.addColorStop(1.00, "#2f3d48");
      c.fillStyle = capG;
      c.fill();
      c.strokeStyle = "rgba(8, 14, 20, 0.65)";
      c.lineWidth = 1.0;
      c.stroke();

      c.restore();
    }

    // -------------------------------------------------------------------------
    // POINTER, DRAG, FLICK, WHEEL & KEYBOARD HANDLERS (CANVAS-SCOPED ONLY)
    // -------------------------------------------------------------------------
    function cancelDrag(silent) {
      if (!drag) return;
      const d = drag;
      drag = null;
      dragPeek = 0;
      canvas.style.cursor = hoverZone === "lever" ? "grab" : "pointer";
      if (canvas.hasPointerCapture && canvas.hasPointerCapture(d.pointerId)) {
        try {
          canvas.releasePointerCapture(d.pointerId);
        } catch (_) {}
      }
      if (!silent && !isReduced() && !isEffectivelyPaused()) {
        scheduleFrame();
      }
    }

    function onPointerDown(e) {
      if (destroyed || isEffectivelyPaused()) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;

      syncCanvasSize();
      const pt = clientToLogical(e.clientX, e.clientY);
      const zone = hitZoneAt(pt.x, pt.y);
      const activeZone = zone === "none" ? "face" : zone;
      const rect = pt.rect;
      const refH = Math.max(54, rect.height || 124);

      drag = {
        pointerId: e.pointerId,
        zone: activeZone,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        anchorY: e.clientY,
        anchorX: e.clientX,
        startLogX: pt.x,
        startLogY: pt.y,
        lastTs: performance.now(),
        velY: 0,
        velX: 0,
        moved: false,
        ratchetSteps: 0,
        targetLeverAngle: 0,
        refH
      };

      canvas.style.cursor = activeZone === "lever" ? "grabbing" : "pointer";
      if (canvas.setPointerCapture) {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch (_) {}
      }
      // Subtle mechanical engagement feel on pointerdown
      if (!isReduced() && activeZone === "lever") {
        scheduleFrame();
      }
    }

    function onPointerMove(e) {
      if (destroyed || isEffectivelyPaused()) return;

      if (!drag) {
        if (e.pointerType === "mouse") {
          const pt = clientToLogical(e.clientX, e.clientY);
          const nextHover = hitZoneAt(pt.x, pt.y);
          if (nextHover !== hoverZone) {
            hoverZone = nextHover;
            canvas.style.cursor = hoverZone === "lever" ? "grab" : "pointer";
            if (!rafId) render();
          }
        }
        return;
      }

      if (e.pointerId !== drag.pointerId) return;
      const now = performance.now();
      const dt = Math.max(0.004, (now - drag.lastTs) / 1000);
      const instVy = (e.clientY - drag.lastY) / dt;
      const instVx = (e.clientX - drag.lastX) / dt;
      drag.velY = drag.velY * 0.45 + instVy * 0.55;
      drag.velX = drag.velX * 0.45 + instVx * 0.55;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      drag.lastTs = now;

      const totalDx = e.clientX - drag.startX;
      const totalDy = e.clientY - drag.startY;
      const deadzone = clamp(drag.refH * 0.08, 5, 10);
      if (!drag.moved && Math.hypot(totalDx, totalDy) > deadzone) {
        drag.moved = true;
      }
      if (!drag.moved) return;

      // Primary axis: vertical drag (down = forward +1, up = backward -1).
      // On the face, horizontal swipe also works intuitively (left = +1, right = -1).
      const stepDist = clamp(drag.refH * 0.24, 16, 68);
      const dyAnchor = e.clientY - drag.anchorY;
      const dxAnchor = e.clientX - drag.anchorX;

      if (drag.zone === "lever") {
        // Lever follows pointer smoothly with progressive mechanical resistance
        const rawAngle = clamp((e.clientY - drag.startY) / (drag.refH * 0.42), -0.66, 0.80);
        drag.targetLeverAngle = rawAngle;
        if (Math.abs(dyAnchor) >= stepDist) {
          const dir = dyAnchor > 0 ? 1 : -1;
          drag.anchorY += dir * stepDist;
          drag.ratchetSteps += dir;
          enqueueSteps(dir, 0);
        } else if (!isReduced()) {
          scheduleFrame();
        }
      } else {
        // Face drag: pick dominant axis (vertical preferred, horizontal supported)
        const useHoriz = Math.abs(dxAnchor) > Math.abs(dyAnchor) * 1.35 && Math.abs(dxAnchor) > 10;
        const primary = useHoriz ? -dxAnchor : dyAnchor;

        // Live flap peek feedback before crossing ratchet threshold
        dragPeek = clamp((primary / stepDist) * 0.36, -0.38, 0.38);

        if (Math.abs(primary) >= stepDist) {
          const dir = primary > 0 ? 1 : -1;
          if (useHoriz) drag.anchorX -= dir * stepDist;
          else drag.anchorY += dir * stepDist;
          drag.ratchetSteps += dir;
          const initProg = clamp(Math.abs(dragPeek) * 0.8, 0.08, 0.32);
          dragPeek = 0;
          enqueueSteps(dir, initProg);
        } else if (!isReduced()) {
          scheduleFrame();
        }
      }
    }

    function onPointerUp(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      const d = drag;
      drag = null;
      lastPointerUpTs = performance.now();

      if (canvas.hasPointerCapture && canvas.hasPointerCapture(d.pointerId)) {
        try {
          canvas.releasePointerCapture(d.pointerId);
        } catch (_) {}
      }
      canvas.style.cursor = hoverZone === "lever" ? "grab" : "pointer";

      if (!d.moved) {
        // Crisp single tap / click
        dragPeek = 0;
        const dir = d.zone === "lever" && d.startLogY < 192 ? -1 : 1;
        enqueueSteps(dir, 0);
        return;
      }

      // Evaluate release velocity for gentle flick vs fast swipe burst
      const staleMs = performance.now() - d.lastTs;
      const effVy = staleMs < 110 ? d.velY : 0;
      const effVx = staleMs < 110 ? d.velX : 0;
      const useHoriz = d.zone === "face" && Math.abs(effVx) > Math.abs(effVy) * 1.3;
      const speedPx = useHoriz ? -effVx : effVy;
      const normSpeed = Math.abs(speedPx) / d.refH; // canvas-heights per second
      const dir = speedPx !== 0
        ? (speedPx > 0 ? 1 : -1)
        : (d.lastY - d.startY >= 0 ? 1 : -1);

      let extraSteps = 0;
      if (d.ratchetSteps === 0) {
        // Light flick that didn't reach full ratchet distance still feels responsive
        const travel = Math.hypot(d.lastX - d.startX, d.lastY - d.startY);
        if (normSpeed >= 1.35 || travel >= clamp(d.refH * 0.14, 9, 20)) {
          extraSteps = normSpeed >= 8.5 ? 4 : normSpeed >= 5.2 ? 3 : normSpeed >= 2.8 ? 2 : 1;
        }
      } else {
        // Fast continuous swipe adds natural inertial follow-through
        if (normSpeed >= 9.0) extraSteps = 3;
        else if (normSpeed >= 5.5) extraSteps = 2;
        else if (normSpeed >= 3.0) extraSteps = 1;
      }

      const initProg = clamp(Math.abs(dragPeek) * 0.75, 0, 0.3);
      dragPeek = 0;

      if (extraSteps > 0) {
        enqueueSteps(dir * extraSteps, initProg);
      } else if (!isReduced()) {
        // Spring lever & any partial peek cleanly back to rest
        scheduleFrame();
      }
    }

    function onPointerCancel(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      cancelDrag(false);
    }

    function onPointerLeave() {
      if (!drag && hoverZone !== "none") {
        hoverZone = "none";
        canvas.style.cursor = "pointer";
        if (!rafId && !isEffectivelyPaused()) render();
      }
    }

    function onClick() {
      if (destroyed || isEffectivelyPaused()) return;
      // Ignore the synthetic click that follows pointerup; handle programmatic/AT clicks cleanly
      if (performance.now() - lastPointerUpTs < 420) return;
      enqueueSteps(1, 0);
    }

    function onWheel(e) {
      if (destroyed || isEffectivelyPaused()) return;
      const raw = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (!raw) return;

      e.preventDefault();
      e.stopPropagation();

      const now = performance.now();
      if (now - lastWheelTs > 240) wheelAccum = 0;
      lastWheelTs = now;

      // Normalize line/page wheel modes to pixel-like units
      const scale = e.deltaMode === 1 ? 36 : e.deltaMode === 2 ? 180 : 1;
      wheelAccum += raw * scale;

      const threshold = 42;
      if (Math.abs(wheelAccum) >= threshold) {
        const steps = clamp(Math.trunc(wheelAccum / threshold), -3, 3);
        wheelAccum -= steps * threshold;
        if (steps !== 0) enqueueSteps(steps, 0);
      }
    }

    function onKeyDown(e) {
      if (destroyed || isEffectivelyPaused()) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;

      if (e.key === "ArrowRight" || e.key === " " || e.code === "Space" || e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        enqueueSteps(1, 0);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        e.stopPropagation();
        enqueueSteps(-1, 0);
      } else if (e.key === "Home") {
        e.preventDefault();
        e.stopPropagation();
        resetToSeventh();
      }
    }

    // -------------------------------------------------------------------------
    // LIFECYCLE, VISIBILITY, REDUCED-MOTION & RESIZE LISTENERS
    // -------------------------------------------------------------------------
    function handlePauseState(shouldPause) {
      if (destroyed) return;
      if (shouldPause) {
        if (drag) cancelDrag(true);
        settleImmediately();
        releaseTextures();
      } else if (!isEffectivelyPaused()) {
        syncCanvasSize();
        render();
      }
    }

    function onVisibilityChange() {
      if (typeof document === "undefined") return;
      handlePauseState(document.hidden || externalPaused);
    }

    function onWindowBlur() {
      if (drag) cancelDrag(false);
    }

    function onWindowResize() {
      if (destroyed || isEffectivelyPaused()) return;
      if (syncCanvasSize() && !rafId) render();
    }

    function onReducedChange() {
      if (destroyed) return;
      if (isReduced()) {
        settleImmediately();
        if (!isEffectivelyPaused()) render();
      }
    }

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerCancel);
    canvas.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("click", onClick);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("keydown", onKeyDown);

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisibilityChange);
    }
    if (typeof window !== "undefined") {
      window.addEventListener("resize", onWindowResize, { passive: true });
      window.addEventListener("blur", onWindowBlur, { passive: true });
    }
    if (reducedQuery) {
      if (typeof reducedQuery.addEventListener === "function") {
        reducedQuery.addEventListener("change", onReducedChange);
      } else if (typeof reducedQuery.addListener === "function") {
        reducedQuery.addListener(onReducedChange);
      }
    }

    let resizeObserver = null;
    if (typeof ResizeObserver === "function") {
      resizeObserver = new ResizeObserver(() => {
        if (destroyed || isEffectivelyPaused()) return;
        if (syncCanvasSize() && !rafId) render();
      });
      resizeObserver.observe(canvas);
    }

    // Initial state & first crisp static paint (0 idle rAF)
    syncAccessibility();
    if (!isEffectivelyPaused()) {
      render();
    }

    const controller = {
      destroy() {
        if (destroyed) return;
        destroyed = true;
        if (drag) cancelDrag(true);
        stopRaf();
        queue.length = 0;
        flip = null;

        canvas.removeEventListener("pointerdown", onPointerDown);
        canvas.removeEventListener("pointermove", onPointerMove);
        canvas.removeEventListener("pointerup", onPointerUp);
        canvas.removeEventListener("pointercancel", onPointerCancel);
        canvas.removeEventListener("pointerleave", onPointerLeave);
        canvas.removeEventListener("click", onClick);
        canvas.removeEventListener("wheel", onWheel);
        canvas.removeEventListener("keydown", onKeyDown);

        if (typeof document !== "undefined") {
          document.removeEventListener("visibilitychange", onVisibilityChange);
        }
        if (typeof window !== "undefined") {
          window.removeEventListener("resize", onWindowResize);
          window.removeEventListener("blur", onWindowBlur);
        }
        if (reducedQuery) {
          if (typeof reducedQuery.removeEventListener === "function") {
            reducedQuery.removeEventListener("change", onReducedChange);
          } else if (typeof reducedQuery.removeListener === "function") {
            reducedQuery.removeListener(onReducedChange);
          }
        }
        if (resizeObserver) {
          resizeObserver.disconnect();
          resizeObserver = null;
        }

        canvas.style.touchAction = origTouchAction;
        canvas.style.cursor = origCursor;
        releaseTextures();
        ACTIVE_INSTANCES.delete(canvas);
      },

      reset() {
        resetToSeventh();
      },

      pause(hidden) {
        if (destroyed) return;
        externalPaused = Boolean(hidden);
        handlePauseState(externalPaused || (typeof document !== "undefined" && document.hidden));
      }
    };

    ACTIVE_INSTANCES.set(canvas, controller);
    return controller;
  }

  if (typeof window !== "undefined") {
    window.NassauFlaps = Object.freeze({ mount });
  }
})();
