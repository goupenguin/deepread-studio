// Nocturnal window weather for Manhattan (3-depth parallax snowfall) and Mayfair (drifting London winter mist).
// Strictly clipped to measured window glass polygons behind foreground lamps and mullions.
(function (scope) {
  "use strict";

  const ROOM_WIDTH = 1344;
  const random = Math.random;
  const range = (a, b) => a + (b - a) * random();

  const windows = {
    manhattan: {
      wide: {
        width: 1344, height: 756, bottom: 455,
        panes: [
          // Left pane with Art Deco oxblood lamp dome & stem excluded so snow falls behind the lamp
          [[0,0],[330,0],[330,305],[278,266],[220,226],[192,216],[156,216],[116,250],[64,310],[64,368],[148,368],[148,455],[0,455]],
          [[386,0],[956,0],[956,455],[386,455]],
          [[1013,0],[1344,0],[1344,455],[1013,455]]
        ]
      },
      tall: {
        width: 1024, height: 1536, bottom: 860,
        panes: [
          [[64,32],[251,32],[251,745],[212,715],[168,685],[146,677],[118,677],[88,703],[49,749],[49,793],[113,793],[113,860],[0,860],[0,650],[32,450],[52,240]],
          [[294,32],[728,32],[728,860],[294,860]],
          [[772,32],[958,32],[972,240],[992,450],[1024,650],[1024,860],[772,860]]
        ]
      }
    },
    mayfair: {
      wide: {
        width: 1344, height: 756, bottom: 468,
        panes: [
          // 4 Georgian casement panes with emerald banker's lamp excluded from bottom-left corner
          [[238,48],[368,48],[368,468],[298,468],[298,314],[238,314]],
          [[400,48],[654,48],[654,468],[400,468]],
          [[694,48],[950,48],[950,468],[694,468]],
          [[982,48],[1110,48],[1110,468],[982,468]]
        ]
      },
      tall: {
        width: 1024, height: 1536, bottom: 870,
        panes: [
          // Upper 4 transom panes + lower 4 casement panes
          [[181,314],[280,314],[280,482],[181,482]],
          [[305,314],[498,314],[498,482],[305,482]],
          [[528,314],[724,314],[724,482],[528,482]],
          [[748,314],[846,314],[846,482],[748,482]],
          [[181,550],[280,550],[280,870],[227,870],[227,752],[181,752]],
          [[305,550],[498,550],[498,870],[305,870]],
          [[528,550],[724,550],[724,870],[528,870]],
          [[748,550],[846,550],[846,870],[748,870]]
        ]
      }
    }
  };

  // Keep the window edges on the weather bitmap. A CSS polygon over a
  // changing canvas forces an additional full-window layer on every frame.
  function clipPanes(ctx, spec) {
    const el = ctx.canvas;
    el.style.height = (spec.bottom / spec.height * 100) + "%";
    // A resize clears the canvas state. A scene or lamp change at the
    // same size does not, so discard the previous mask in either case.
    ctx.restore();
    ctx.clearRect(0, 0, el.width, el.height);
    ctx.save();
    ctx.setTransform(el.width / spec.width, 0, 0, el.height / spec.bottom, 0, 0);
    ctx.beginPath();
    for (const pane of spec.panes) {
      ctx.moveTo(...pane[0]);
      for (let i = 1; i < pane.length; i++) ctx.lineTo(...pane[i]);
      ctx.closePath();
    }
    ctx.clip();
  }

  // The two tiny sprite canvases are read repeatedly by drawImage. Keep
  // them CPU-backed, so entering a room does not compile a GPU gradient.
  function makeSnowSprite() {
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const g = c.getContext("2d", {willReadFrequently:true});
    const r = g.createRadialGradient(16, 16, 1, 16, 16, 15);
    r.addColorStop(0, "rgba(246, 250, 255, 0.95)");
    r.addColorStop(0.38, "rgba(224, 236, 252, 0.58)");
    r.addColorStop(0.75, "rgba(196, 216, 244, 0.16)");
    r.addColorStop(1, "rgba(180, 206, 240, 0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 32, 32);
    return c;
  }

  function makeMistSprite() {
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = 64;
    const g = c.getContext("2d", {willReadFrequently:true});
    const r = g.createRadialGradient(80, 32, 4, 80, 32, 74);
    r.addColorStop(0, "rgba(168, 204, 214, 0.22)");
    r.addColorStop(0.5, "rgba(132, 174, 188, 0.10)");
    r.addColorStop(1, "rgba(100, 145, 162, 0)");
    g.save();
    g.scale(1, 0.42);
    g.fillStyle = r;
    g.beginPath();
    g.arc(80, 76, 74, 0, Math.PI * 2);
    g.fill();
    g.restore();
    return c;
  }

  function makeSurface(host) {
    if (!host) return null;
    let canvas, ctx, mode = "", tall = false, lite = false;
    let simW = ROOM_WIDTH, simH = 455;
    let flakes = [], mists = [], drizzles = [];
    let raf = 0, last = 0, deadline = 0, interval = 1000 / 60, time = 0;
    let snowSprite, mistSprite, slow = 0;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const connection = navigator.connection;

    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      last = deadline = 0;
      host.hidden = true;
    }

    function seedSnow() {
      const count = lite ? 135 : 260;
      flakes = Array.from({ length: count }, (_, i) => {
        // 3 depth planes: 0 = distant dust, 1 = mid drift, 2 = near soft bokeh
        const layer = i < count * 0.54 ? 0 : (i < count * 0.88 ? 1 : 2);
        const size = layer === 0 ? range(0.9, 1.8) : layer === 1 ? range(1.9, 3.4) : range(3.8, 6.6);
        return {
          x: random() * simW,
          y: random() * simH,
          r: size,
          vy: layer === 0 ? range(16, 30) : layer === 1 ? range(32, 56) : range(58, 92),
          vx: range(-11, 8),
          sway: layer === 0 ? range(4, 10) : layer === 1 ? range(11, 22) : range(18, 32),
          freq: range(0.55, 1.45),
          phase: range(0, Math.PI * 2),
          alpha: layer === 0 ? range(0.24, 0.50) : layer === 1 ? range(0.42, 0.74) : range(0.20, 0.40)
        };
      });
    }

    function seedMayfair() {
      const bankCount = lite ? 14 : 24;
      mists = Array.from({ length: bankCount }, () => ({
        x: range(-180, simW + 180),
        y: simH * range(0.22, 0.94),
        w: range(220, 460),
        h: range(56, 130),
        vx: range(5.5, 14.5) * (random() < 0.2 ? -0.6 : 1),
        phase: range(0, Math.PI * 2),
        alpha: range(0.14, 0.34)
      }));
      const dropCount = lite ? 48 : 96;
      drizzles = Array.from({ length: dropCount }, () => ({
        x: random() * simW,
        y: random() * simH,
        vy: range(150, 290),
        len: range(5, 13),
        tilt: range(-0.14, -0.05),
        alpha: range(0.035, 0.095)
      }));
    }

    function configure(nextMode, isTall) {
      stop();
      mode = (nextMode === "manhattan" || nextMode === "mayfair") ? nextMode : "";
      tall = !!isTall;
      if (!mode || reduced.matches || connection?.saveData) return;

      if (!canvas) {
        canvas = document.createElement("canvas");
        canvas.style.cssText = "position:absolute;top:0;left:0;width:100%;pointer-events:none";
        host.replaceChildren(canvas);
        ctx = canvas.getContext("2d");
        snowSprite = makeSnowSprite();
        mistSprite = makeMistSprite();
      }
      if (!ctx) return;

      const spec = windows[mode][tall ? "tall" : "wide"];
      const aspect = spec.bottom / spec.width;
      const nextH = Math.round(ROOM_WIDTH * aspect);
      const mobile = window.innerWidth <= 900 || matchMedia("(pointer: coarse)").matches;
      const nextLite = !!(mobile || (navigator.deviceMemory && navigator.deviceMemory <= 4));

      if (simH !== nextH || lite !== nextLite || (mode === "manhattan" && !flakes.length) || (mode === "mayfair" && !mists.length)) {
        simH = nextH;
        lite = nextLite;
        if (mode === "manhattan") seedSnow();
        else seedMayfair();
      } else if (mode === "manhattan" && !flakes.length) {
        seedSnow();
      } else if (mode === "mayfair" && !mists.length) {
        seedMayfair();
      }

      const vw = host.parentElement?.clientWidth || window.innerWidth;
      const maxPixels = lite ? 480000 : 5100000;
      const cw = Math.max(1, Math.round(Math.min(3840, vw * Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 3), Math.sqrt(maxPixels / aspect))));
      const ch = Math.max(1, Math.round(cw * aspect));
      if (canvas.width !== cw) canvas.width = cw;
      if (canvas.height !== ch) canvas.height = ch;

      clipPanes(ctx, spec);
      interval = lite ? 1000/30 : 0;
      slow = 0;
      restart();
    }

    function paintManhattan(dt) {
      time += dt;
      const gust = Math.sin(time * 0.37) * 9 + Math.cos(time * 0.83) * 4;
      ctx.setTransform(canvas.width / simW, 0, 0, canvas.height / simH, 0, 0);
      ctx.clearRect(0, 0, simW, simH);
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.vy * dt;
        f.x += (f.vx + gust * (0.35 + f.r * 0.11) + Math.sin(time * f.freq + f.phase) * f.sway) * dt;
        if (f.y > simH + 10) {
          f.y = -8 - random() * 18;
          f.x = random() * simW;
        }
        if (f.x < -12) f.x += simW + 24;
        else if (f.x > simW + 12) f.x -= simW + 24;

        // Lower skyline glow warms flakes slightly near the illuminated Art Deco towers
        const warmMix = Math.max(0, (f.y / simH - 0.52) * 0.55);
        ctx.globalAlpha = f.alpha * (1 - warmMix * 0.15);
        const d = f.r * 2.2;
        ctx.drawImage(snowSprite, f.x - d * 0.5, f.y - d * 0.5, d, d);
      }
      ctx.globalAlpha = 1;
    }

    function paintMayfair(dt) {
      time += dt;
      ctx.setTransform(canvas.width / simW, 0, 0, canvas.height / simH, 0, 0);
      ctx.clearRect(0, 0, simW, simH);

      // Fine distant London drizzle streaks in the fog
      ctx.strokeStyle = "rgba(182, 212, 222, 0.85)";
      ctx.lineWidth = 0.85;
      for (let i = 0; i < drizzles.length; i++) {
        const d = drizzles[i];
        d.y += d.vy * dt;
        d.x += d.vy * d.tilt * dt;
        if (d.y > simH + 14) {
          d.y = -14 - random() * 40;
          d.x = random() * simW;
        }
        if (d.x < -10) d.x += simW + 20;
        ctx.globalAlpha = d.alpha;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + d.len * d.tilt, d.y + d.len);
        ctx.stroke();
      }

      // Slow drifting London winter fog ribbons across rooftops and Big Ben
      for (let i = 0; i < mists.length; i++) {
        const m = mists[i];
        m.x += m.vx * dt;
        if (m.vx > 0 && m.x - m.w * 0.5 > simW + 60) m.x = -m.w * 0.5 - 40;
        else if (m.vx < 0 && m.x + m.w * 0.5 < -60) m.x = simW + m.w * 0.5 + 40;
        const breathe = 0.72 + 0.28 * Math.sin(time * 0.45 + m.phase);
        ctx.globalAlpha = m.alpha * breathe;
        ctx.drawImage(mistSprite, m.x - m.w * 0.5, m.y - m.h * 0.5, m.w, m.h);
      }
      ctx.globalAlpha = 1;
    }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (now < deadline - 1) return;
      const dt = Math.min(0.065, (last ? now - last : interval || 1000/60) * 0.001);
      if (!interval) {
        slow = dt > .029 ? slow+1 : Math.max(0,slow-.25);
        if (slow > 10) interval=1000/30;
      }
      deadline = !last || now - deadline > interval ? now + interval : deadline + interval;
      last = now;
      if (mode === "manhattan") paintManhattan(dt);
      else if (mode === "mayfair") paintMayfair(dt);
    }

    function restart() {
      stop();
      if (!mode || !ctx || document.hidden || reduced.matches || connection?.saveData) return;
      host.hidden = false;
      raf = requestAnimationFrame(frame);
    }

    document.addEventListener("visibilitychange", restart);
    window.addEventListener("pagehide", stop);
    window.addEventListener("pageshow", restart);
    const onPref = () => { if (mode) configure(mode, tall); };
    reduced.addEventListener?.("change", onPref);
    connection?.addEventListener?.("change", onPref);

    return { configure };
  }

  scope.StudyAtmosphere = { makeSurface };
})(globalThis);
