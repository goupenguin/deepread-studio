/* =====================================================================
 * DeepRead Studio — Book 1 (12 Sandboxes) Value-Synced Visual Scenes
 * Loads at end of chapter AFTER sandboxes.js.
 * Covers all 12 Book 1 labs:
 *   ep01, ep02, ep05, ep06, ep07, ep08, ep12, ep14, ep16, ep18, ep20, ep24
 * Zero dependencies · Does not modify formulas, controls, or prose.
 * Mobile / 4-theme / prefers-reduced-motion / zero-idle-rAF optimized.
 * ===================================================================== */
(function () {
  "use strict";

  var FONT_SANS = 'system-ui, -apple-system, "PingFang SC", "Inter", sans-serif';
  var FONT_MONO = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';

  var motionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  var reducedMotion = !!(motionQuery && motionQuery.matches);

  /* -------------------------------------------------------------------
   * Theme & Color Helpers (4 themes: dark, oled, sepia, light)
   * ------------------------------------------------------------------- */
  function readCssVar(style, name, fallback) {
    var v = style.getPropertyValue(name);
    return v && v.trim() ? v.trim() : fallback;
  }

  function hexToRgba(color, alpha) {
    if (!color) return "rgba(180,150,110," + alpha + ")";
    var c = color.trim();
    if (c.indexOf("rgba(") === 0 || c.indexOf("rgb(") === 0) {
      var nums = c.match(/[\d.]+/g);
      if (nums && nums.length >= 3) {
        return "rgba(" + nums[0] + "," + nums[1] + "," + nums[2] + "," + alpha + ")";
      }
    }
    if (c[0] === "#") {
      var hex = c.slice(1);
      if (hex.length === 3) {
        hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
      }
      if (hex.length === 6) {
        var r = parseInt(hex.slice(0, 2), 16);
        var g = parseInt(hex.slice(2, 4), 16);
        var b = parseInt(hex.slice(4, 6), 16);
        return "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
      }
    }
    return c;
  }

  function getPalette() {
    var theme = document.documentElement.getAttribute("data-theme") || "dark";
    var isDark = theme === "dark" || theme === "oled";
    var isSepia = theme === "sepia";
    var cs = window.getComputedStyle(document.documentElement);

    var accent = readCssVar(cs, "--accent", isDark ? "#d7b27a" : "#b33a2b");
    var amber = readCssVar(cs, "--amber", isDark ? "#e0b15a" : "#b45309");
    var emerald = readCssVar(cs, "--emerald", isDark ? "#7dbea2" : "#15803d");
    var blue = readCssVar(cs, "--blue", isDark ? "#8eb4d8" : "#1d4ed8");
    var purple = readCssVar(cs, "--purple", isDark ? "#c4a4de" : "#7e22ce");
    var ink = readCssVar(cs, "--ink", isDark ? "#f0e6d4" : "#1c1917");
    var inkSoft = readCssVar(cs, "--ink-soft", isDark ? "#d5c7b0" : "#44403c");
    var muted = readCssVar(cs, "--muted", isDark ? "#9c8e7b" : "#78716c");

    return {
      theme: theme,
      isDark: isDark,
      isSepia: isSepia,
      ink: ink,
      inkSoft: inkSoft,
      muted: muted,
      accent: accent,
      crimson: isDark ? "#d95b4a" : (isSepia ? "#9f2f22" : "#b33a2b"),
      crimsonDeep: isDark ? "#8c2920" : "#7c1d15",
      brass: isDark ? "#d9b377" : (isSepia ? "#9c7233" : "#a87832"),
      amber: amber,
      emerald: emerald,
      blue: blue,
      purple: purple,
      feltTop: isDark ? (theme === "oled" ? "#111714" : "#16201b") : (isSepia ? "#ddd5bf" : "#e3e7e0"),
      feltBot: isDark ? (theme === "oled" ? "#090c0a" : "#0e1512") : (isSepia ? "#cfc5ab" : "#d4dbd2"),
      surfaceSub: isDark ? "rgba(255,244,226,0.045)" : "rgba(28,25,23,0.04)",
      grid: isDark ? "rgba(240,230,212,0.10)" : "rgba(28,25,23,0.10)",
      gridStrong: isDark ? "rgba(240,230,212,0.22)" : "rgba(28,25,23,0.22)",
      shadow: isDark ? "rgba(0,0,0,0.58)" : "rgba(28,25,23,0.22)",
      highlight: isDark ? "rgba(255,246,228,0.22)" : "rgba(255,255,255,0.68)",
      chipIvory: isDark ? "#efe3cc" : "#fbf7ee",
      glassEdge: isDark ? "rgba(232,222,204,0.26)" : "rgba(48,40,32,0.26)",
      glassSheen: isDark ? "rgba(255,255,255,0.09)" : "rgba(255,255,255,0.55)"
    };
  }

  /* -------------------------------------------------------------------
   * Math & Geometry Primitives
   * ------------------------------------------------------------------- */
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function fmt(n, digits) {
    var d = digits === undefined ? 1 : digits;
    return Number(n.toFixed(d)).toString();
  }

  function normCdf(x) {
    var sign = x < 0 ? -1 : 1;
    var ax = Math.abs(x) / Math.SQRT2;
    var t = 1 / (1 + 0.3275911 * ax);
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
    return 0.5 * (1 + sign * y);
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  /* Realistic 3D extruded cylindrical clay casino chip */
  function drawClayChip(ctx, cx, cy, rx, ry, thick, opts) {
    var body = opts.body;
    var sideDark = opts.sideDark;
    var spot = opts.spot;
    var inlay = opts.inlay;
    var alpha = opts.alpha === undefined ? 1 : opts.alpha;
    var ghost = !!opts.ghost;

    ctx.save();
    ctx.globalAlpha = alpha;

    if (ghost) {
      ctx.setLineDash([2.5, 2.5]);
      ctx.strokeStyle = opts.ghostStroke || "rgba(215,178,122,0.42)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Soft cast shadow directly beneath this chip
    if (opts.shadow) {
      ctx.fillStyle = opts.shadowColor || "rgba(0,0,0,0.34)";
      ctx.beginPath();
      ctx.ellipse(cx + rx * 0.08, cy + thick + ry * 0.22, rx * 1.08, ry * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Extruded cylindrical side wall
    var sideGrad = ctx.createLinearGradient(cx - rx, cy, cx + rx, cy);
    sideGrad.addColorStop(0, sideDark);
    sideGrad.addColorStop(0.28, body);
    sideGrad.addColorStop(0.66, sideDark);
    sideGrad.addColorStop(1, "rgba(10,7,5,0.88)");

    ctx.fillStyle = sideGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy + thick, rx, ry, 0, 0, Math.PI);
    ctx.lineTo(cx - rx, cy);
    ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();

    // Alternating clay edge spots along the front rim
    var spotAngles = [0.22, 0.50, 0.78];
    ctx.fillStyle = spot;
    for (var s = 0; s < spotAngles.length; s++) {
      var a = spotAngles[s] * Math.PI;
      var sx = cx + Math.cos(a) * rx;
      var sy = cy + Math.sin(a) * ry;
      var sw = Math.max(2.2, rx * 0.20 * Math.sin(a));
      ctx.fillRect(sx - sw * 0.5, sy - 0.5, sw, thick + 0.6);
    }

    // Top face bevel & clay texture
    var topGrad = ctx.createLinearGradient(cx - rx * 0.6, cy - ry, cx + rx * 0.7, cy + ry);
    topGrad.addColorStop(0, opts.topLight || body);
    topGrad.addColorStop(0.55, body);
    topGrad.addColorStop(1, sideDark);
    ctx.fillStyle = topGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rim specular hairline
    ctx.strokeStyle = opts.rim || "rgba(255,245,225,0.34)";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx - 0.5, ry - 0.35, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();

    // Recessed inner ring & inlay disc (drawn mainly on visible top chip)
    if (opts.topDetail) {
      ctx.strokeStyle = hexToRgba(spot, 0.72);
      ctx.lineWidth = 1.05;
      ctx.setLineDash([Math.max(2.5, rx * 0.28), Math.max(2.5, rx * 0.22)]);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.74, ry * 0.74, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = inlay;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.48, ry * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /* Rectangular VIP Casino Plaque (for high-stakes threshold in ep06) */
  function drawPlaque(ctx, x, y, w, h, thick, fill, side, trim, label) {
    ctx.save();
    // Drop shadow
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    roundRectPath(ctx, x + 2, y + thick + 2, w, h, 4);
    ctx.fill();

    // Extruded bottom thickness
    ctx.fillStyle = side;
    roundRectPath(ctx, x, y + thick, w, h, 4);
    ctx.fill();

    // Top beveled face
    var g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, fill);
    g.addColorStop(1, side);
    ctx.fillStyle = g;
    roundRectPath(ctx, x, y, w, h, 4);
    ctx.fill();

    // Inner metallic frame
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1;
    roundRectPath(ctx, x + 3, y + 2.5, w - 6, h - 5, 2.5);
    ctx.stroke();

    if (label) {
      ctx.fillStyle = trim;
      ctx.font = "700 9.5px " + FONT_MONO;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x + w * 0.5, y + h * 0.5 + 0.5);
    }
    ctx.restore();
  }

  /* Precision Mechanical Gear (for ep05 Skill Table) */
  function drawGear(ctx, cx, cy, rOuter, rInner, teeth, angle, fill, stroke, hubFill) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.beginPath();
    var step = (Math.PI * 2) / teeth;
    for (var i = 0; i < teeth; i++) {
      var a0 = i * step;
      var a1 = a0 + step * 0.22;
      var a2 = a0 + step * 0.42;
      var a3 = a0 + step * 0.68;
      var a4 = a0 + step * 0.88;
      if (i === 0) ctx.moveTo(Math.cos(a0) * rInner, Math.sin(a0) * rInner);
      else ctx.lineTo(Math.cos(a0) * rInner, Math.sin(a0) * rInner);
      ctx.lineTo(Math.cos(a1) * rOuter, Math.sin(a1) * rOuter);
      ctx.lineTo(Math.cos(a2) * rOuter, Math.sin(a2) * rOuter);
      ctx.lineTo(Math.cos(a3) * rInner, Math.sin(a3) * rInner);
      ctx.lineTo(Math.cos(a4) * rInner, Math.sin(a4) * rInner);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Inner cutout ring & spokes
    ctx.beginPath();
    ctx.arc(0, 0, rInner * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = hubFill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, rInner * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = stroke;
    ctx.fill();
    ctx.restore();
  }

  /* -------------------------------------------------------------------
   * 12 BESPOKE BOOK 1 LAB SCENES
   * ------------------------------------------------------------------- */

  /* 1. EP01 — Volumetric Clay Chip Stacks & Locked High-Water Reference Plane */
  var sceneEp01 = {
    read: function (mount) {
      var peak = Number((mount.querySelector("#ep01Peak") || {}).value || 20);
      var dropPct = Number((mount.querySelector("#ep01Drop") || {}).value || 0);
      var lost = peak * (dropPct / 100);
      var remain = peak - lost;
      var urge = Math.min(99, Math.round(12 + dropPct * 0.85 + Math.min(12, peak * 0.3)));
      return { peak: peak, dropPct: dropPct, remain: remain, lost: lost, urge: urge };
    },
    draw: function (ctx, w, h, st, pal) {
      var compact = w < 430;
      var padL = compact ? 16 : 26;
      var padR = compact ? 16 : 26;
      var tableY = h - 34;
      var topLimY = 30;

      // Subtle baize felt plane in perspective
      var feltGrad = ctx.createLinearGradient(0, tableY - 56, 0, h);
      feltGrad.addColorStop(0, "transparent");
      feltGrad.addColorStop(0.28, hexToRgba(pal.feltTop, 0.72));
      feltGrad.addColorStop(1, pal.feltBot);
      ctx.fillStyle = feltGrad;
      ctx.fillRect(0, tableY - 52, w, h - (tableY - 52));

      // Tabletop rail line
      ctx.strokeStyle = hexToRgba(pal.brass, 0.26);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, tableY + 14);
      ctx.lineTo(w - padR, tableY + 14);
      ctx.stroke();

      // Distribute peak chips (1 chip = 1 亿, max 40) across 4 columns (max 10 per column)
      var maxChipsPerCol = 10;
      var peakTotal = clamp(st.peak, 2, 40);
      var remainTotal = clamp(st.remain, 0, peakTotal);
      var cols = 4;

      var areaL = padL + (compact ? 42 : 76);
      var areaR = w - padR - (compact ? 64 : 112);
      var colSpan = Math.max(120, areaR - areaL);
      var rx = clamp(colSpan / (cols * 2.55), 14, 26);
      var ry = rx * 0.34;
      var chipStep = clamp((tableY - topLimY - 26) / maxChipsPerCol, 9, 13.5);
      var chipThick = clamp(chipStep * 0.56, 4.8, 7.2);

      // Compute balanced column target heights for `peakTotal`
      var peakCounts = [];
      var basePer = Math.floor(peakTotal / cols);
      var remPeak = Math.round(peakTotal) - basePer * cols;
      var order = [1, 2, 0, 3];
      for (var c = 0; c < cols; c++) peakCounts[c] = basePer;
      for (var r = 0; r < remPeak; r++) peakCounts[order[r % cols]] += 1;

      var tallestPeakCount = Math.max.apply(null, peakCounts.concat([1]));
      var peakLineY = tableY - tallestPeakCount * chipStep - ry;

      // Distribute remaining chips bottom-up uniformly across columns
      var remainInt = Math.floor(remainTotal + 0.001);
      var remainFrac = remainTotal - remainInt;
      var remCounts = [0, 0, 0, 0];
      var leftToPlace = remainInt;
      for (var level = 0; level < maxChipsPerCol && leftToPlace > 0; level++) {
        for (var k = 0; k < cols && leftToPlace > 0; k++) {
          var ci = order[k];
          if (remCounts[ci] < peakCounts[ci]) {
            remCounts[ci] += 1;
            leftToPlace -= 1;
          }
        }
      }
      // Track which column gets the fractional chip fade
      var fracCol = -1;
      if (remainFrac > 0.04) {
        for (var fk = 0; fk < cols; fk++) {
          var fci = order[fk];
          if (remCounts[fci] < peakCounts[fci]) {
            fracCol = fci;
            break;
          }
        }
      }

      var tallestRemCount = Math.max.apply(null, remCounts.concat([0])) + (fracCol >= 0 ? remainFrac : 0);
      var remLineY = tableY - tallestRemCount * chipStep - ry;

      // Locked Peak Reference Ceiling Hairline
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = hexToRgba(pal.brass, 0.78);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(padL, peakLineY);
      ctx.lineTo(w - padR, peakLineY);
      ctx.stroke();
      ctx.restore();

      // Peak anchor tag at top-left
      ctx.fillStyle = pal.brass;
      ctx.font = "700 11px " + FONT_MONO;
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(fmt(st.peak, 0) + " 亿", padL, peakLineY - 4);

      // Draw columns of chips (solid remain + translucent ghost peak)
      var chipThemes = [
        { body: pal.crimson, sideDark: pal.crimsonDeep, topLight: "#e57666", spot: pal.chipIvory, inlay: pal.chipIvory },
        { body: "#2c4c6e", sideDark: "#182c42", topLight: "#49739c", spot: pal.brass, inlay: pal.chipIvory },
        { body: pal.crimson, sideDark: pal.crimsonDeep, topLight: "#e57666", spot: pal.brass, inlay: pal.chipIvory },
        { body: "#235347", sideDark: "#14332b", topLight: "#3b7868", spot: pal.chipIvory, inlay: pal.chipIvory }
      ];

      for (var col = 0; col < cols; col++) {
        var cx = areaL + (col + 0.5) * (colSpan / cols);
        var pCnt = peakCounts[col];
        var rCnt = remCounts[col];
        var ct = chipThemes[col % chipThemes.length];

        // Cast ground shadow when stack has any real chips
        if (rCnt > 0 || col === fracCol) {
          ctx.fillStyle = pal.shadow;
          ctx.beginPath();
          ctx.ellipse(cx + 3, tableY + 3, rx * 1.16, ry * 1.35, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Solid chips
        for (var i = 0; i < rCnt; i++) {
          var jitter = ((col * 7 + i * 13) % 5 - 2) * 0.45;
          var cy = tableY - i * chipStep;
          drawClayChip(ctx, cx + jitter, cy, rx, ry, chipThick, {
            body: ct.body,
            sideDark: ct.sideDark,
            topLight: ct.topLight,
            spot: ct.spot,
            inlay: ct.inlay,
            topDetail: i === rCnt - 1 && col !== fracCol,
            shadow: i === 0,
            shadowColor: pal.shadow
          });
        }

        // Fractional chip fading smoothly during slider drag
        if (col === fracCol) {
          var fy = tableY - rCnt * chipStep - (1 - remainFrac) * 6;
          drawClayChip(ctx, cx, fy, rx, ry, chipThick, {
            body: ct.body,
            sideDark: ct.sideDark,
            topLight: ct.topLight,
            spot: ct.spot,
            inlay: ct.inlay,
            alpha: remainFrac,
            topDetail: true
          });
        }

        // Ghost silhouette rings up to locked peak height
        for (var g = rCnt + (col === fracCol ? 1 : 0); g < pCnt; g++) {
          var gy = tableY - g * chipStep;
          drawClayChip(ctx, cx, gy, rx, ry, chipThick, {
            ghost: true,
            ghostStroke: hexToRgba(pal.brass, g === pCnt - 1 ? 0.52 : 0.24)
          });
        }
      }

      // Dislodged / house-raked chips on the right side proportional to lost
      var rakeX = w - padR - (compact ? 28 : 48);
      var lostVis = Math.min(8, Math.round((st.lost / Math.max(1, st.peak)) * 8));
      for (var d = 0; d < lostVis; d++) {
        var dx = rakeX + ((d % 2) * 2 - 1) * (compact ? 6 : 11);
        var dy = tableY + 2 - d * (chipStep * 0.55);
        drawClayChip(ctx, dx, dy, rx * 0.68, ry * 0.68, chipThick * 0.72, {
          body: pal.isDark ? "#4a433b" : "#8c8275",
          sideDark: pal.isDark ? "#2a2520" : "#5c544b",
          topLight: pal.isDark ? "#665c50" : "#a89f92",
          spot: hexToRgba(pal.brass, 0.55),
          inlay: hexToRgba(pal.chipIvory, 0.45),
          alpha: 0.72,
          topDetail: d === lostVis - 1
        });
      }

      // Vertical loss-aversion tension caliper between Peak and Remain
      if (st.lost > 0.05) {
        var calX = padL + (compact ? 18 : 34);
        var calTop = peakLineY;
        var calBot = Math.max(calTop + 8, remLineY);
        var urgencyCol = st.urge < 35 ? pal.emerald : st.urge < 68 ? pal.amber : pal.crimson;

        ctx.strokeStyle = urgencyCol;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(calX - 5, calTop);
        ctx.lineTo(calX + 5, calTop);
        ctx.moveTo(calX, calTop);
        ctx.lineTo(calX, calBot);
        ctx.moveTo(calX - 5, calBot);
        ctx.lineTo(calX + 5, calBot);
        ctx.stroke();

        ctx.fillStyle = urgencyCol;
        ctx.font = "700 11px " + FONT_MONO;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText("-" + fmt(st.lost, 1) + " 亿", calX + 7, (calTop + calBot) * 0.5);
      }

      // Bottom numeric footer (strictly reusing existing figures)
      ctx.fillStyle = pal.muted;
      ctx.font = "600 11px " + FONT_SANS;
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText("实剩 " + fmt(st.remain, 1) + " 亿", padL, h - 7);

      ctx.textAlign = "right";
      ctx.fillStyle = st.urge >= 68 ? pal.crimson : pal.muted;
      ctx.fillText("追损冲动 " + Math.round(st.urge) + "/100", w - padR, h - 7);
    }
  };

  /* 2. EP02 — Probability Funnel (±1σ/±2σ Cone) + 1.06% Physical House Rake Tray */
  var sceneEp02 = {
    init: function () {
      return { pts: [{ h: 0, v: 0 }], lastHands: 0 };
    },
    read: function (mount, extra) {
      var hTxt = (mount.querySelector("#ep02Hands") || {}).textContent || "0";
      var pTxt = (mount.querySelector("#ep02Peak") || {}).textContent || "0";
      var nTxt = (mount.querySelector("#ep02Now") || {}).textContent || "0";
      var hands = parseInt(hTxt.replace(/[^\d]/g, ""), 10) || 0;
      var peak = parseFloat(pTxt.replace(/[^\d.-]/g, "")) || 0;
      var now = parseFloat(nTxt.replace(/[^\d.-]/g, "")) || 0;

      if (hands === 0) {
        extra.pts = [{ h: 0, v: 0 }];
        extra.lastHands = 0;
      } else if (hands !== extra.lastHands) {
        if (hands < extra.lastHands) extra.pts = [{ h: 0, v: 0 }];
        extra.pts.push({ h: hands, v: now });
        if (extra.pts.length > 40) extra.pts = extra.pts.slice(extra.pts.length - 40);
        extra.lastHands = hands;
      }
      var expLossOku = (hands * 1000 * 0.0106) / 10000; // in 亿日元
      var winProb = hands > 0 ? normCdf((-0.0106 * Math.sqrt(hands)) / 0.95) * 100 : 50;
      return { hands: hands, peak: peak, now: now, expLossOku: expLossOku, winProb: winProb };
    },
    draw: function (ctx, w, h, st, pal) {
      var compact = w < 440;
      var pad = 14;
      var splitX = compact ? w * 0.64 : w * 0.67;

      // Left Zone: Binomial Drift Cone (0 -> horizon)
      var cL = pad + 34;
      var cR = splitX - 12;
      var cT = 24;
      var cB = h - 26;
      var cW = Math.max(80, cR - cL);
      var cH = Math.max(80, cB - cT);

      var maxH = Math.max(100, Math.ceil(st.hands / 100) * 100);
      // Max amplitude in 亿日元 at horizon (1 hand = 0.1 亿)
      var sigmaMax = 0.1 * 0.95 * Math.sqrt(maxH);
      var muMax = -0.1 * 0.0106 * maxH;
      var yMax = Math.max(2.2, 2.1 * sigmaMax, st.peak * 1.15, st.now * 1.15);
      var yMin = Math.min(-2.2, muMax - 2.1 * sigmaMax, st.now * 1.15);

      function sx(handsVal) { return cL + (handsVal / maxH) * cW; }
      function sy(okuVal) { return cT + ((yMax - okuVal) / (yMax - yMin)) * cH; }

      var yZero = sy(0);

      // Subtle positive-profit zone tint above zero
      ctx.fillStyle = hexToRgba(pal.emerald, pal.isDark ? 0.055 : 0.065);
      ctx.fillRect(cL, cT, cW, Math.max(0, yZero - cT));

      // ±2σ outer probability cone
      var steps = 36;
      ctx.beginPath();
      for (var i = 0; i <= steps; i++) {
        var hv = (i / steps) * maxH;
        var mu = -0.1 * 0.0106 * hv;
        var sg = 0.1 * 0.95 * Math.sqrt(hv);
        var x = sx(hv), y = sy(mu + 2 * sg);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      for (var j = steps; j >= 0; j--) {
        var hv2 = (j / steps) * maxH;
        var mu2 = -0.1 * 0.0106 * hv2;
        var sg2 = 0.1 * 0.95 * Math.sqrt(hv2);
        ctx.lineTo(sx(hv2), sy(mu2 - 2 * sg2));
      }
      ctx.closePath();
      ctx.fillStyle = hexToRgba(pal.amber, pal.isDark ? 0.09 : 0.11);
      ctx.fill();

      // ±1σ inner probability cone
      ctx.beginPath();
      for (var k = 0; k <= steps; k++) {
        var hk = (k / steps) * maxH;
        var muk = -0.1 * 0.0106 * hk;
        var sgk = 0.1 * 0.95 * Math.sqrt(hk);
        var xk = sx(hk), yk = sy(muk + sgk);
        if (k === 0) ctx.moveTo(xk, yk); else ctx.lineTo(xk, yk);
      }
      for (var m = steps; m >= 0; m--) {
        var hm = (m / steps) * maxH;
        var mum = -0.1 * 0.0106 * hm;
        var sgm = 0.1 * 0.95 * Math.sqrt(hm);
        ctx.lineTo(sx(hm), sy(mum - sgm));
      }
      ctx.closePath();
      ctx.fillStyle = hexToRgba(pal.amber, pal.isDark ? 0.16 : 0.18);
      ctx.fill();

      // Zero axis & -1.06% expectation spine
      ctx.strokeStyle = pal.gridStrong;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cL, yZero);
      ctx.lineTo(cR, yZero);
      ctx.stroke();

      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = pal.amber;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sx(0), sy(0));
      ctx.lineTo(sx(maxH), sy(muMax));
      ctx.stroke();
      ctx.restore();

      // Current hand vertical slice & live position marker
      var curX = sx(clamp(st.hands, 0, maxH));
      var curY = sy(clamp(st.now, yMin, yMax));
      ctx.strokeStyle = hexToRgba(pal.ink, 0.25);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(curX, cT);
      ctx.lineTo(curX, cB);
      ctx.stroke();

      // Current net marker dot
      ctx.fillStyle = st.now >= 0 ? pal.emerald : pal.crimson;
      ctx.beginPath();
      ctx.arc(curX, curY, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.isDark ? "#110f0c" : "#ffffff";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Labels on left zone
      ctx.fillStyle = pal.muted;
      ctx.font = "600 10.5px " + FONT_MONO;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText("0", cL - 5, yZero);
      ctx.fillText("+" + fmt(yMax, 1) + "亿", cL - 4, cT + 6);
      ctx.fillText(fmt(yMin, 1) + "亿", cL - 4, cB - 4);

      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillStyle = pal.emerald;
      ctx.fillText("P(>0) " + fmt(st.winProb, 0) + "%", cL + 4, cT + 2);

      ctx.fillStyle = pal.muted;
      ctx.textBaseline = "bottom";
      ctx.fillText("0", cL, h - 6);
      ctx.textAlign = "right";
      ctx.fillText(Math.round(maxH) + " 把", cR, h - 6);

      // Divider
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(splitX, 16);
      ctx.lineTo(splitX, h - 16);
      ctx.stroke();

      // Right Zone: Physical 1.06% House Commission Drop-Box
      var boxL = splitX + 12;
      var boxR = w - pad;
      var boxW = Math.max(66, boxR - boxL);
      var boxCx = boxL + boxW * 0.5;
      var trayBot = h - 32;
      var trayTop = 34;

      ctx.fillStyle = pal.muted;
      ctx.font = "600 10.5px " + FONT_SANS;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText("1.06% 抽水", boxCx, 12);

      // Acrylic drop-box walls
      var vesselW = Math.min(boxW - 10, 86);
      var vx = boxCx - vesselW * 0.5;
      var vh = trayBot - trayTop;
      roundRectPath(ctx, vx, trayTop, vesselW, vh, 6);
      ctx.fillStyle = pal.surfaceSub;
      ctx.fill();
      ctx.strokeStyle = pal.glassEdge;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Accumulating brass commission chips inside the drop-box
      // 1 chip ≈ 0.04 亿 (400 万) expected rake; max 14 chips
      var maxRakeChips = 14;
      var rakeChips = clamp(st.expLossOku / 0.04, 0, maxRakeChips);
      var fullChips = Math.floor(rakeChips);
      var fracChip = rakeChips - fullChips;
      var chipRx = vesselW * 0.34;
      var chipRy = chipRx * 0.33;
      var chipGap = (vh - 22) / maxRakeChips;

      for (var rc = 0; rc < fullChips; rc++) {
        drawClayChip(ctx, boxCx, trayBot - 8 - rc * chipGap, chipRx, chipRy, Math.max(3.8, chipGap * 0.55), {
          body: pal.brass,
          sideDark: "#7a5724",
          topLight: "#f0d39a",
          spot: pal.chipIvory,
          inlay: pal.isDark ? "#2a1f12" : "#5e431a",
          topDetail: rc === fullChips - 1 && fracChip < 0.08
        });
      }
      if (fracChip > 0.08) {
        drawClayChip(ctx, boxCx, trayBot - 8 - fullChips * chipGap - (1 - fracChip) * 8, chipRx, chipRy, Math.max(3.8, chipGap * 0.55), {
          body: pal.brass,
          sideDark: "#7a5724",
          topLight: "#f0d39a",
          spot: pal.chipIvory,
          inlay: pal.isDark ? "#2a1f12" : "#5e431a",
          alpha: fracChip,
          topDetail: true
        });
      }

      ctx.fillStyle = pal.amber;
      ctx.font = "700 11px " + FONT_MONO;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText(fmt(st.expLossOku * 10000, 0) + "万", boxCx, h - 7);
    }
  };

  /* 3. EP05 — Dual-Table Mechanical Paradigm: Skill Gears vs. Unlinked Random Shoe */
  var sceneEp05 = {
    observeMutations: true,
    read: function (mount) {
      var scores = [-1, -1, -1];
      var picked = mount.querySelectorAll(".sb-quiz-opt.picked");
      for (var i = 0; i < picked.length; i++) {
        var q = Number(picked[i].getAttribute("data-q"));
        var o = Number(picked[i].getAttribute("data-o"));
        if (q >= 0 && q < 3) scores[q] = 2 - o; // o=0 -> 2, o=1 -> 1, o=2 -> 0
      }
      var answered = 0;
      var total = 0;
      for (var k = 0; k < 3; k++) {
        if (scores[k] >= 0) {
          answered += 1;
          total += scores[k];
        }
      }
      return {
        q0: scores[0] < 0 ? -1 : scores[0],
        q1: scores[1] < 0 ? -1 : scores[1],
        q2: scores[2] < 0 ? -1 : scores[2],
        answered: answered,
        total: total
      };
    },
    draw: function (ctx, w, h, st, pal) {
      var compact = w < 440;
      var pad = compact ? 12 : 20;
      var midX = w * 0.5;
      var chamberY = 30;
      var chamberH = h - 74;
      var gapW = compact ? 34 : 58;
      var boxW = (w - pad * 2 - gapW) * 0.5;

      var leftX = pad;
      var rightX = midX + gapW * 0.5;
      var cy = chamberY + chamberH * 0.52;

      // Left Chamber: 技能盘 (Coupled Mechanical Gears)
      roundRectPath(ctx, leftX, chamberY, boxW, chamberH, 9);
      ctx.fillStyle = pal.surfaceSub;
      ctx.fill();
      ctx.strokeStyle = hexToRgba(pal.emerald, 0.36);
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.fillStyle = pal.emerald;
      ctx.font = "700 11.5px " + FONT_SANS;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText("技能盘", leftX + boxW * 0.5, chamberY - 17);

      var r1 = clamp(Math.min(boxW, chamberH) * 0.24, 18, 28);
      var r2 = r1 * 0.68;
      var gAngle = st.answered * 0.55 + st.total * 0.28;
      var g1x = leftX + boxW * 0.39;
      var g1y = cy + 4;
      var g2x = g1x + (r1 + r2) * 0.87;
      var g2y = cy - r1 * 0.42;

      var hubBg = pal.isDark ? "#14110d" : "#f5f0e6";
      drawGear(ctx, g1x, g1y, r1, r1 * 0.78, 10, gAngle, hexToRgba(pal.emerald, 0.22), pal.emerald, hubBg);
      drawGear(ctx, g2x, g2y, r2, r2 * 0.76, 7, -gAngle * (10 / 7) + 0.3, hexToRgba(pal.brass, 0.24), pal.brass, hubBg);

      // Right Chamber: 随机盘 (Independent 50/50 Probability Wheel + Shoe Card)
      roundRectPath(ctx, rightX, chamberY, boxW, chamberH, 9);
      ctx.fillStyle = pal.surfaceSub;
      ctx.fill();
      ctx.strokeStyle = hexToRgba(pal.crimson, 0.34);
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.fillStyle = pal.crimson;
      ctx.font = "700 11.5px " + FONT_SANS;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText("随机盘", rightX + boxW * 0.5, chamberY - 17);

      // Clean 2-half balanced probability disc (Banker / Player) — always invariant
      var wr = clamp(Math.min(boxW, chamberH) * 0.28, 20, 32);
      var wcx = rightX + boxW * 0.5;
      var wcy = cy;

      ctx.beginPath();
      ctx.moveTo(wcx, wcy);
      ctx.arc(wcx, wcy, wr, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.closePath();
      ctx.fillStyle = hexToRgba(pal.crimson, 0.28);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(wcx, wcy);
      ctx.arc(wcx, wcy, wr, Math.PI * 0.5, Math.PI * 1.5);
      ctx.closePath();
      ctx.fillStyle = hexToRgba(pal.blue, 0.26);
      ctx.fill();

      ctx.strokeStyle = pal.gridStrong;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(wcx, wcy, wr, 0, Math.PI * 2);
      ctx.stroke();

      // Fixed independent pointer
      ctx.fillStyle = pal.ink;
      ctx.font = "700 10px " + FONT_MONO;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("50/50", wcx, wcy);

      // Center Gap: 3 Question Boundary Nodes (Air-gap vs Phantom Illusion Bridge)
      var qVals = [st.q0, st.q1, st.q2];
      var bridgeL = leftX + boxW + 2;
      var bridgeR = rightX - 2;

      // Insulator midline
      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = pal.gridStrong;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(midX, chamberY + 6);
      ctx.lineTo(midX, chamberY + chamberH - 6);
      ctx.stroke();
      ctx.restore();

      for (var qi = 0; qi < 3; qi++) {
        var ny = chamberY + chamberH * (0.24 + qi * 0.26);
        var sc = qVals[qi];
        if (sc >= 1) {
          // Illusion filament attempting to connect skill gear to random disc
          ctx.save();
          if (sc < 1.5) ctx.setLineDash([3, 3]);
          ctx.strokeStyle = sc >= 1.5 ? pal.crimson : pal.amber;
          ctx.lineWidth = sc >= 1.5 ? 2.2 : 1.4;
          ctx.beginPath();
          ctx.moveTo(bridgeL, ny);
          ctx.lineTo(bridgeR, ny);
          ctx.stroke();
          ctx.restore();
        }
        // Node badge
        ctx.beginPath();
        ctx.arc(midX, ny, 8.5, 0, Math.PI * 2);
        ctx.fillStyle = sc < 0 ? (pal.isDark ? "#201c17" : "#ebe5d8")
          : sc < 0.5 ? pal.emerald
          : sc < 1.5 ? pal.amber : pal.crimson;
        ctx.fill();
        ctx.strokeStyle = pal.isDark ? "#12100d" : "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = sc < 0 ? pal.muted : "#ffffff";
        ctx.font = "700 9.5px " + FONT_MONO;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(qi + 1), midX, ny + 0.5);
      }

      // Bottom calibration track (0 -> 6 score)
      var trackL = pad + 8;
      var trackR = w - pad - 8;
      var trackY = h - 22;
      var trackW = trackR - trackL;

      var grad = ctx.createLinearGradient(trackL, 0, trackR, 0);
      grad.addColorStop(0, pal.emerald);
      grad.addColorStop(0.5, pal.amber);
      grad.addColorStop(1, pal.crimson);
      roundRectPath(ctx, trackL, trackY - 3, trackW, 6, 3);
      ctx.fillStyle = grad;
      ctx.globalAlpha = st.answered > 0 ? 0.78 : 0.28;
      ctx.fill();
      ctx.globalAlpha = 1;

      var frac = clamp(st.total / 6, 0, 1);
      var needleX = trackL + frac * trackW;
      ctx.beginPath();
      ctx.arc(needleX, trackY, 6, 0, Math.PI * 2);
      ctx.fillStyle = st.answered === 0 ? pal.muted : (st.total <= 1 ? pal.emerald : st.total <= 3 ? pal.amber : pal.crimson);
      ctx.fill();
      ctx.strokeStyle = pal.isDark ? "#110f0c" : "#ffffff";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = pal.muted;
      ctx.font = "600 10.5px " + FONT_MONO;
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(Math.round(st.answered) + " / 3", trackL, trackY - 7);
      ctx.textAlign = "right";
      ctx.fillText(Math.round(st.total) + " / 6", trackR, trackY - 7);
    }
  };

  /* 4. EP06 — Wanting/Liking Scissors Divergence Field + Escalating Threshold Chip/Plaque Tower */
  var sceneEp06 = {
    read: function (mount) {
      var vol = Number((mount.querySelector("#ep06Vol") || {}).value || 1);
      var st = Number((mount.querySelector("#ep06Streak") || {}).value || 2);
      var needWan = Math.round(10 * Math.pow(1.22, st) * (1 + vol * 0.28));
      var cappedWan = Math.min(20000, needWan);
      var want = Math.min(98, Math.round(35 + st * 1.9 + vol * 0.25));
      var like = Math.max(12, Math.round(86 - st * 2.1 - vol * 0.35));
      var gap = Math.max(0, want - like);
      return { vol: vol, st: st, cappedWan: cappedWan, want: want, like: like, gap: gap };
    },
    draw: function (ctx, w, h, st, pal) {
      var compact = w < 440;
      var pad = 14;
      var splitX = compact ? w * 0.65 : w * 0.69;

      // Left Zone: Scissors Divergence Field (1 -> 30 rounds)
      var cL = pad + 26;
      var cR = splitX - 12;
      var cT = 26;
      var cB = h - 26;
      var cW = Math.max(90, cR - cL);
      var cH = Math.max(90, cB - cT);

      function sx(r) { return cL + ((r - 1) / 29) * cW; }
      function sy(p) { return cT + (1 - p / 100) * cH; }

      // Subtle horizontal percentage grid
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      [0, 50, 100].forEach(function (tick) {
        var gy = sy(tick);
        ctx.beginPath();
        ctx.moveTo(cL, gy);
        ctx.lineTo(cR, gy);
        ctx.stroke();
        ctx.fillStyle = pal.muted;
        ctx.font = "600 10px " + FONT_MONO;
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(tick + "%", cL - 4, gy);
      });

      function wantAt(r) { return Math.min(98, 35 + r * 1.9 + st.vol * 0.25); }
      function likeAt(r) { return Math.max(12, 86 - r * 2.1 - st.vol * 0.35); }

      // Ghost full trajectories (1 -> 30)
      ctx.strokeStyle = hexToRgba(pal.crimson, 0.24);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (var r1 = 1; r1 <= 30; r1++) {
        var x1 = sx(r1), y1 = sy(wantAt(r1));
        if (r1 === 1) ctx.moveTo(x1, y1); else ctx.lineTo(x1, y1);
      }
      ctx.stroke();

      ctx.strokeStyle = hexToRgba(pal.emerald, 0.24);
      ctx.beginPath();
      for (var r2 = 1; r2 <= 30; r2++) {
        var x2 = sx(r2), y2 = sy(likeAt(r2));
        if (r2 === 1) ctx.moveTo(x2, y2); else ctx.lineTo(x2, y2);
      }
      ctx.stroke();

      // Shaded Scissors Gap Area (only where Want > Like up to current st.st)
      var curR = clamp(st.st, 1, 30);
      var steps = Math.max(2, Math.ceil((curR - 1) * 2) + 1);
      ctx.beginPath();
      var hasGap = false;
      for (var i = 0; i <= steps; i++) {
        var rv = 1 + (i / steps) * (curR - 1);
        var wv = wantAt(rv), lv = likeAt(rv);
        if (wv > lv) hasGap = true;
        var px = sx(rv), py = sy(Math.max(wv, lv));
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      for (var j = steps; j >= 0; j--) {
        var rv2 = 1 + (j / steps) * (curR - 1);
        ctx.lineTo(sx(rv2), sy(Math.min(wantAt(rv2), likeAt(rv2))));
      }
      ctx.closePath();
      if (hasGap) {
        var gapGrad = ctx.createLinearGradient(cL, 0, sx(curR), 0);
        gapGrad.addColorStop(0, hexToRgba(pal.amber, 0.06));
        gapGrad.addColorStop(1, hexToRgba(pal.crimson, pal.isDark ? 0.26 : 0.18));
        ctx.fillStyle = gapGrad;
        ctx.fill();
      }

      // Active Wanting curve (up to curR)
      ctx.strokeStyle = pal.crimson;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (var ia = 0; ia <= steps; ia++) {
        var ra = 1 + (ia / steps) * (curR - 1);
        var xa = sx(ra), ya = sy(wantAt(ra));
        if (ia === 0) ctx.moveTo(xa, ya); else ctx.lineTo(xa, ya);
      }
      ctx.stroke();

      // Active Liking curve (up to curR)
      ctx.strokeStyle = pal.emerald;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (var ib = 0; ib <= steps; ib++) {
        var rb = 1 + (ib / steps) * (curR - 1);
        var xb = sx(rb), yb = sy(likeAt(rb));
        if (ib === 0) ctx.moveTo(xb, yb); else ctx.lineTo(xb, yb);
      }
      ctx.stroke();

      // Caliper at current st.st
      var curX = sx(curR);
      var wy = sy(st.want);
      var ly = sy(st.like);
      ctx.strokeStyle = hexToRgba(pal.ink, 0.45);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(curX, wy);
      ctx.lineTo(curX, ly);
      ctx.stroke();

      ctx.fillStyle = pal.crimson;
      ctx.beginPath();
      ctx.arc(curX, wy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.emerald;
      ctx.beginPath();
      ctx.arc(curX, ly, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Minimal legend reusing existing terms
      ctx.font = "700 10.5px " + FONT_SANS;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillStyle = pal.crimson;
      ctx.fillText("想要 " + Math.round(st.want) + "%", cL, 7);
      ctx.fillStyle = pal.emerald;
      ctx.fillText("喜欢 " + Math.round(st.like) + "%", cL + 74, 7);

      ctx.fillStyle = pal.muted;
      ctx.font = "600 10px " + FONT_MONO;
      ctx.textBaseline = "bottom";
      ctx.fillText("1 次", cL, h - 6);
      ctx.textAlign = "right";
      ctx.fillText("30 次", cR, h - 6);

      // Divider
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(splitX, 16);
      ctx.lineTo(splitX, h - 16);
      ctx.stroke();

      // Right Zone: Escalating Threshold Chip/Plaque Stack (log scale: 10万 -> 2亿)
      var rL = splitX + 10;
      var rW = Math.max(70, w - pad - rL);
      var rCx = rL + rW * 0.5;
      var baseY = h - 34;

      ctx.fillStyle = pal.muted;
      ctx.font = "600 10.5px " + FONT_SANS;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText("单把门槛", rCx, 8);

      // Log ratio from 10万 (0) to 20000万 (1)
      var logPos = clamp((Math.log(Math.max(10, st.cappedWan)) - Math.log(10)) / (Math.log(20000) - Math.log(10)), 0, 1);

      // Baseline 10万 chip on far left of right zone
      var rx = clamp(rW * 0.24, 13, 21);
      var ry = rx * 0.34;
      if (st.cappedWan < 1000) {
        // Round clay chips growing taller
        var nChips = clamp(Math.round(1 + logPos * 14), 1, 10);
        for (var ci = 0; ci < nChips; ci++) {
          drawClayChip(ctx, rCx, baseY - ci * 10, rx, ry, 5.2, {
            body: ci > 5 ? pal.crimson : "#2c4c6e",
            sideDark: ci > 5 ? pal.crimsonDeep : "#182c42",
            topLight: ci > 5 ? "#e57666" : "#49739c",
            spot: pal.brass,
            inlay: pal.chipIvory,
            topDetail: ci === nChips - 1,
            shadow: ci === 0
          });
        }
      } else {
        // Heavy VIP Casino Plaques for >= 1000万 / 亿级 bets!
        var nPlaques = clamp(Math.round(1 + ((logPos - 0.55) / 0.45) * 6), 1, 7);
        var pw = Math.min(rW - 14, 78);
        var ph = 20;
        var pLabel = st.cappedWan >= 10000 ? fmt(st.cappedWan / 10000, 1) + "亿" : Math.round(st.cappedWan) + "万";
        for (var pi = 0; pi < nPlaques; pi++) {
          var isTop = pi === nPlaques - 1;
          drawPlaque(
            ctx,
            rCx - pw * 0.5 + ((pi % 2) - 0.5) * 2,
            baseY - 14 - pi * 14,
            pw,
            ph,
            5,
            isTop ? pal.crimson : (pi % 2 === 0 ? "#4d2320" : "#3a2d1f"),
            isTop ? pal.crimsonDeep : "#201310",
            pal.brass,
            isTop ? pLabel : ""
          );
        }
      }

      var needTxt = st.cappedWan >= 10000 ? fmt(st.cappedWan / 10000, 2) + " 亿" : Math.round(st.cappedWan) + " 万";
      ctx.fillStyle = pal.accent;
      ctx.font = "700 11px " + FONT_MONO;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText(needTxt, rCx, h - 7);
    }
  };

  /* 5. EP07 — 7-Subsidiary Sankey Cashflow Conduit + 爱璐儿商工 Detour + 4 Official Notches */
  var EP07_SUBS = [
    { id: "s1", label: "爱璐儿纸业科技", short: "#1 爱璐儿", amt: 27.5, month: 4 },
    { id: "s2", label: "大王纸品加工", short: "#2 大王纸品", amt: 24.5, month: 7 },
    { id: "s3", label: "大宫制纸", short: "#3 大宫制纸", amt: 22.8, month: 10 },
    { id: "s4", label: "磐城大王制纸", short: "#4 磐城大王", amt: 22.5, month: 12, detour: true },
    { id: "s5", label: "爱璐儿特克赛尔", short: "#5 特克赛尔", amt: 5.5, month: 14 },
    { id: "s6", label: "赤平制纸", short: "#6 赤平制纸", amt: 3.0, month: 16, trigger: true },
    { id: "s7", label: "富士纸业供应", short: "#7 富士纸业", amt: 1.0, month: 15 }
  ];
  var EP07_MONTHS = [
    "2010.05", "2010.06", "2010.07", "2010.08", "2010.09", "2010.10",
    "2010.11", "2010.12", "2011.01", "2011.02", "2011.03", "2011.04",
    "2011.05", "2011.06", "2011.07", "2011.08", "2011.09"
  ];

  var sceneEp07 = {
    interactive: true,
    read: function (mount) {
      var mIdx = Number((mount.querySelector("#ep07Time") || {}).value || 16);
      var activeBtn = mount.querySelector("#ep07Filters .sb-btn.active");
      var selId = activeBtn ? activeBtn.getAttribute("data-f") : "all";
      var selIdx = -1;
      var state = { mIdx: mIdx, selIdx: -1, sum: 0 };
      for (var i = 0; i < EP07_SUBS.length; i++) {
        var s = EP07_SUBS[i];
        var unlocked = s.month <= mIdx;
        var shown = mIdx === 16 ? s.amt : Math.round(s.amt * (unlocked ? 1 : Math.max(0, (mIdx - 1) / s.month)) * 10) / 10;
        state["a" + i] = shown;
        state.sum += shown;
        if (s.id === selId) selIdx = i;
      }
      state.selIdx = selIdx;
      return state;
    },
    draw: function (ctx, w, h, st, pal, hitRegions, mount) {
      var compact = w < 440;
      var pad = compact ? 10 : 16;
      var topY = 26;
      var botY = h - 22;
      var usableH = botY - topY;

      var leftColW = compact ? 104 : 128;
      var tankW = compact ? 44 : 74;
      var tankX = w - pad - tankW - (compact ? 26 : 36);
      var srcX = pad + leftColW;

      // Top date & cumulative readout
      var mIdxInt = clamp(Math.round(st.mIdx), 1, 16);
      ctx.fillStyle = pal.muted;
      ctx.font = "700 11px " + FONT_MONO;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(EP07_MONTHS[mIdxInt] || "2011.09", pad, 7);

      ctx.textAlign = "right";
      ctx.fillStyle = pal.accent;
      ctx.fillText(fmt(st.sum, 1) + " / 106.8 亿", w - pad, 7);

      // Right Cumulative 106.8 亿 Tank
      var tankTop = topY + 6;
      var tankH = usableH - 12;
      roundRectPath(ctx, tankX, tankTop, tankW, tankH, 7);
      ctx.fillStyle = pal.surfaceSub;
      ctx.fill();
      ctx.strokeStyle = pal.glassEdge;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      var fillFrac = clamp(st.sum / 106.8, 0, 1);
      var fillH = tankH * fillFrac;
      if (fillH > 1) {
        ctx.save();
        roundRectPath(ctx, tankX + 1, tankTop + 1, tankW - 2, tankH - 2, 6);
        ctx.clip();
        var tGrad = ctx.createLinearGradient(0, tankTop + tankH - fillH, 0, tankTop + tankH);
        tGrad.addColorStop(0, hexToRgba(pal.crimson, 0.78));
        tGrad.addColorStop(1, hexToRgba(pal.crimsonDeep, 0.92));
        ctx.fillStyle = tGrad;
        ctx.fillRect(tankX, tankTop + tankH - fillH, tankW, fillH);
        ctx.restore();
      }

      // 4 Official statutory calibration notches (55.3, 59.3, 85.8, 106.8)
      var notches = [
        { v: 106.8, lbl: "106.8" },
        { v: 85.8, lbl: "85.8" },
        { v: 59.3, lbl: "59.3" },
        { v: 55.3, lbl: "55.3" }
      ];
      ctx.font = "600 9.5px " + FONT_MONO;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      for (var ni = 0; ni < notches.length; ni++) {
        var ny = tankTop + tankH * (1 - notches[ni].v / 106.8);
        ctx.strokeStyle = hexToRgba(pal.brass, 0.7);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tankX, ny);
        ctx.lineTo(tankX + tankW + 4, ny);
        ctx.stroke();
        ctx.fillStyle = pal.muted;
        // Avoid overlap between 59.3 and 55.3 labels
        var labelY = ni === 2 ? ny - 4.5 : (ni === 3 ? ny + 4.5 : ny);
        ctx.fillText(notches[ni].lbl, tankX + tankW + 6, labelY);
      }

      // Detour relay coordinates for #4 磐城大王 -> 爱璐儿商工
      var detourX = srcX + (tankX - srcX) * 0.52;
      var rowStep = usableH / 7;
      var detourY = topY + rowStep * 3.5;

      var selIdx = Math.round(st.selIdx);
      var hasSel = selIdx >= 0 && selIdx < 7;

      // Pass 1: Draw all 7 Sankey flow conduits
      var stackOffset = 0;
      for (var i = 0; i < 7; i++) {
        var sub = EP07_SUBS[i];
        var amt = Math.max(0, st["a" + i] || 0);
        var isSel = hasSel && selIdx === i;
        var isDim = hasSel && !isSel;
        var syNode = topY + (i + 0.5) * rowStep;
        var ribbonW = Math.max(1.4, (amt / 27.5) * 14);
        var destY = tankTop + tankH - ((stackOffset + amt * 0.5) / 106.8) * tankH;
        stackOffset += amt;

        var strokeCol = sub.trigger ? pal.amber : (sub.detour ? pal.purple : pal.crimson);
        var alpha = isDim ? 0.14 : (isSel ? 0.92 : 0.54);

        if (amt > 0.04) {
          ctx.save();
          ctx.strokeStyle = hexToRgba(strokeCol, alpha);
          ctx.lineWidth = ribbonW;
          ctx.lineCap = "round";
          ctx.beginPath();
          if (sub.detour) {
            ctx.moveTo(srcX, syNode);
            ctx.bezierCurveTo(srcX + 26, syNode, detourX - 24, detourY, detourX, detourY);
            ctx.bezierCurveTo(detourX + 26, detourY, tankX - 26, destY, tankX - 1, destY);
          } else {
            var mid = (srcX + tankX) * 0.5;
            ctx.moveTo(srcX, syNode);
            ctx.bezierCurveTo(mid, syNode, mid, destY, tankX - 1, destY);
          }
          ctx.stroke();
          ctx.restore();
        }
      }

      // Draw intermediate detour relay badge (爱璐儿商工)
      var dActive = (st.a3 || 0) > 0.2;
      var dDim = hasSel && selIdx !== 3;
      ctx.save();
      ctx.globalAlpha = dDim ? 0.28 : (dActive ? 1 : 0.4);
      var dw = compact ? 52 : 66;
      var dh = 18;
      roundRectPath(ctx, detourX - dw * 0.5, detourY - dh * 0.5, dw, dh, 9);
      ctx.fillStyle = pal.isDark ? "#1f1924" : "#f3ecfa";
      ctx.fill();
      ctx.strokeStyle = pal.purple;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.fillStyle = pal.purple;
      ctx.font = "700 9.5px " + FONT_SANS;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("爱璐儿商工", detourX, detourY + 0.5);
      ctx.restore();

      // Pass 2: Left Subsidiary Nodes & Hit Regions
      for (var j = 0; j < 7; j++) {
        var s2 = EP07_SUBS[j];
        var amt2 = Math.max(0, st["a" + j] || 0);
        var isSel2 = hasSel && selIdx === j;
        var isDim2 = hasSel && !isSel2;
        var ny2 = topY + (j + 0.5) * rowStep;
        var boxH = Math.min(24, rowStep - 5);
        var bx = pad;
        var by = ny2 - boxH * 0.5;

        ctx.save();
        ctx.globalAlpha = isDim2 ? 0.34 : 1;
        roundRectPath(ctx, bx, by, leftColW - 4, boxH, 5);
        ctx.fillStyle = isSel2 ? hexToRgba(pal.accent, 0.16) : pal.surfaceSub;
        ctx.fill();
        ctx.strokeStyle = isSel2 ? pal.accent : (s2.trigger && mIdxInt === 16 ? pal.amber : pal.gridStrong);
        ctx.lineWidth = isSel2 ? 1.4 : 0.9;
        ctx.stroke();

        // Subtle inline fill proportion bar along bottom edge
        var pW = ((leftColW - 8) * amt2) / 27.5;
        if (pW > 1) {
          ctx.fillStyle = s2.trigger ? pal.amber : (s2.detour ? pal.purple : pal.crimson);
          ctx.fillRect(bx + 2, by + boxH - 3, pW, 2);
        }

        ctx.fillStyle = pal.ink;
        ctx.font = (isSel2 ? "700 " : "600 ") + (compact ? "9.5px " : "10.5px ") + FONT_SANS;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(compact ? s2.short : s2.label, bx + 5, ny2 - 0.5);

        ctx.fillStyle = pal.muted;
        ctx.font = "700 " + (compact ? "9px " : "9.5px ") + FONT_MONO;
        ctx.textAlign = "right";
        ctx.fillText(fmt(amt2, 1), bx + leftColW - 8, ny2 - 0.5);
        ctx.restore();

        (function (subId) {
          hitRegions.push({
            x: bx, y: by, w: leftColW - 4, h: boxH,
            onClick: function () {
              var activeNow = mount.querySelector("#ep07Filters .sb-btn.active");
              var curF = activeNow ? activeNow.getAttribute("data-f") : "all";
              var targetF = curF === subId ? "all" : subId;
              var btn = mount.querySelector('#ep07Filters .sb-btn[data-f="' + targetF + '"]');
              if (btn) btn.click();
            }
          });
        })(s2.id);
      }
    }
  };

  /* 6. EP08 — 5-Layer Defense Bulkhead Gates & 16-Month Concealment Corridor */
  var sceneEp08 = {
    interactive: true,
    read: function (mount) {
      var cbs = mount.querySelectorAll('input[type="checkbox"]');
      var state = { cutSum: 0, count: 0 };
      for (var i = 0; i < 5; i++) {
        var on = cbs[i] && cbs[i].checked ? 1 : 0;
        state["g" + i] = on;
        if (on) {
          state.count += 1;
          state.cutSum += Number(cbs[i].getAttribute("data-cut") || 0);
        }
      }
      var hideMonths = Math.max(0.5, 16.0 - state.cutSum);
      var leakOku = state.count === 0 ? 106.8 : Math.max(1.5, Number((106.8 * Math.pow(hideMonths / 16.0, 1.35)).toFixed(1)));
      var rate = Math.round(((16.0 - hideMonths) / 15.5) * 100);
      state.hideMonths = hideMonths;
      state.leakOku = leakOku;
      state.rate = rate;
      return state;
    },
    draw: function (ctx, w, h, st, pal, hitRegions, mount) {
      var compact = w < 440;
      var pad = compact ? 12 : 20;
      var corL = pad;
      var corR = w - pad;
      var corW = corR - corL;
      var corT = 32;
      var corB = h - 56;
      var corH = corB - corT;
      var midY = corT + corH * 0.5;

      // 16-month corridor background
      roundRectPath(ctx, corL, corT, corW, corH, 8);
      ctx.fillStyle = pal.surfaceSub;
      ctx.fill();
      ctx.strokeStyle = pal.gridStrong;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Month scale ticks along top (0 -> 16m)
      ctx.fillStyle = pal.muted;
      ctx.font = "600 10px " + FONT_MONO;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      [0, 4, 8, 12, 16].forEach(function (m) {
        var tx = corL + (m / 16) * corW;
        ctx.strokeStyle = pal.grid;
        ctx.beginPath();
        ctx.moveTo(tx, corT);
        ctx.lineTo(tx, corB);
        ctx.stroke();
        ctx.fillText(m + "m", tx, corT - 5);
      });

      // Leakage stream running from 0m up to st.hideMonths
      var stopX = corL + clamp(st.hideMonths / 16, 0.03, 1) * corW;
      var streamHalfH = clamp(6 + (st.leakOku / 106.8) * (corH * 0.30), 6, corH * 0.36);

      var beamGrad = ctx.createLinearGradient(corL, 0, stopX, 0);
      beamGrad.addColorStop(0, hexToRgba(pal.crimson, 0.72));
      beamGrad.addColorStop(1, hexToRgba(st.hideMonths < 4 ? pal.amber : pal.crimson, 0.32));
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(corL + 2, midY - 5);
      ctx.lineTo(stopX, midY - streamHalfH);
      ctx.lineTo(stopX, midY + streamHalfH);
      ctx.lineTo(corL + 2, midY + 5);
      ctx.closePath();
      ctx.fill();

      // Intercept wall / breach marker at stopX
      var blocked = st.count > 0;
      ctx.strokeStyle = blocked ? pal.emerald : pal.crimson;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(stopX, corT + 4);
      ctx.lineTo(stopX, corB - 4);
      ctx.stroke();

      // 5 Interactive Defense Gates positioned evenly along the corridor
      var gateMarks = ["①", "②", "③", "④", "⑤"];
      var gateLabels = ["双人复核", "穿透审计", "独董否决", "财务轮岗", "匿名举报"];
      var gateW = compact ? 18 : 22;

      for (var i = 0; i < 5; i++) {
        var closed = clamp(st["g" + i] || 0, 0, 1);
        var gx = corL + ((i + 0.85) / 5.7) * corW;
        var shutterH = closed * (corH - 8);

        // Gate slot housing
        ctx.strokeStyle = hexToRgba(closed > 0.5 ? pal.emerald : pal.muted, 0.45);
        ctx.lineWidth = 1;
        ctx.strokeRect(gx - gateW * 0.5, corT + 4, gateW, corH - 8);

        // Moving steel/emerald bulkhead shutter descending from top
        if (shutterH > 1) {
          var sg = ctx.createLinearGradient(gx - gateW * 0.5, corT, gx + gateW * 0.5, corT);
          sg.addColorStop(0, hexToRgba(pal.emerald, 0.85));
          sg.addColorStop(0.5, hexToRgba(pal.emerald, 0.55));
          sg.addColorStop(1, hexToRgba(pal.emerald, 0.88));
          ctx.fillStyle = sg;
          ctx.fillRect(gx - gateW * 0.5 + 1.5, corT + 5, gateW - 3, Math.max(0, shutterH - 2));
        } else {
          // Open aperture dashed lines
          ctx.save();
          ctx.setLineDash([2, 3]);
          ctx.strokeStyle = hexToRgba(pal.crimson, 0.45);
          ctx.beginPath();
          ctx.moveTo(gx, corT + 8);
          ctx.lineTo(gx, corB - 8);
          ctx.stroke();
          ctx.restore();
        }

        // Gate index badge below corridor
        ctx.fillStyle = closed > 0.5 ? pal.emerald : pal.muted;
        ctx.font = "700 11px " + FONT_SANS;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(gateMarks[i], gx, corB + 6);
        if (!compact) {
          ctx.font = "600 9.5px " + FONT_SANS;
          ctx.fillText(gateLabels[i], gx, corB + 21);
        }

        (function (idx) {
          hitRegions.push({
            x: gx - gateW * 0.9, y: corT, w: gateW * 1.8, h: corH + 34,
            onClick: function () {
              var cbs = mount.querySelectorAll('input[type="checkbox"]');
              if (cbs[idx]) cbs[idx].click();
            }
          });
        })(i);
      }

      // Bottom summary readout
      ctx.fillStyle = blocked ? pal.emerald : pal.crimson;
      ctx.font = "700 11px " + FONT_MONO;
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(fmt(st.hideMonths, 1) + " 个月 · " + fmt(st.leakOku, 1) + " 亿", pad, h - 5);

      ctx.textAlign = "right";
      ctx.fillStyle = pal.muted;
      ctx.fillText(Math.round(st.rate) + "%", w - pad, h - 5);
    }
  };

  /* 7. EP12 — 4-Column Volumetric Capital Erosion Cylinders (House Edge Drain Vessels) */
  var EP12_GAMES = [
    { name: "彩票", edge: "55%", retain: 0.45, colorKey: "crimson" },
    { name: "赛马", edge: "25%", retain: 0.75, colorKey: "amber" },
    { name: "柏青哥", edge: "15%", retain: 0.85, colorKey: "purple" },
    { name: "百家乐", edge: "1.06%", retain: 0.9894, colorKey: "blue" }
  ];

  var sceneEp12 = {
    read: function (mount) {
      var cap = Number((mount.querySelector("#ep12Cap") || {}).value || 100);
      var rounds = Number((mount.querySelector("#ep12Rnd") || {}).value || 10);
      return { cap: cap, rounds: rounds };
    },
    draw: function (ctx, w, h, st, pal) {
      var compact = w < 440;
      var pad = compact ? 12 : 22;
      var topY = 26;
      var botY = h - 38;
      var vH = botY - topY;
      var colW = (w - pad * 2) / 4;
      var cylW = clamp(colW * 0.54, 34, 68);
      var rx = cylW * 0.5;
      var ry = clamp(rx * 0.24, 5, 8.5);

      // Top right round count
      ctx.fillStyle = pal.muted;
      ctx.font = "700 10.5px " + FONT_MONO;
      ctx.textAlign = "right";
      ctx.textBaseline = "top";
      ctx.fillText(Math.round(st.cap) + "万 × " + Math.round(st.rounds) + " 轮", w - pad, 7);

      // Horizontal 100% / 50% / 0% reference hairlines
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      [0, 0.5, 1].forEach(function (f) {
        var gy = botY - f * vH;
        ctx.beginPath();
        ctx.moveTo(pad, gy);
        ctx.lineTo(w - pad, gy);
        ctx.stroke();
      });

      for (var i = 0; i < 4; i++) {
        var gm = EP12_GAMES[i];
        var col = pal[gm.colorKey];
        var cx = pad + (i + 0.5) * colW;
        var ratio = Math.pow(gm.retain, st.rounds);
        var rem = st.cap * ratio;
        var fillH = Math.max(0, ratio * (vH - ry * 2));
        var liquidTop = botY - ry - fillH;

        // Glass cylinder walls
        ctx.fillStyle = pal.surfaceSub;
        ctx.fillRect(cx - rx, topY + ry, cylW, vH - ry * 2);

        // Drained upper zone subtle diagonal hatch
        ctx.save();
        ctx.beginPath();
        ctx.rect(cx - rx, topY + ry, cylW, Math.max(0, liquidTop - (topY + ry)));
        ctx.clip();
        ctx.strokeStyle = hexToRgba(pal.muted, 0.14);
        ctx.lineWidth = 1;
        for (var hy = topY - cylW; hy < liquidTop + cylW; hy += 8) {
          ctx.beginPath();
          ctx.moveTo(cx - rx, hy);
          ctx.lineTo(cx + rx, hy + cylW * 0.6);
          ctx.stroke();
        }
        ctx.restore();

        // Remaining capital volumetric fluid column
        if (fillH > 0.8) {
          var lGrad = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
          lGrad.addColorStop(0, hexToRgba(col, 0.90));
          lGrad.addColorStop(0.35, hexToRgba(col, 0.58));
          lGrad.addColorStop(1, hexToRgba(col, 0.92));
          ctx.fillStyle = lGrad;
          ctx.fillRect(cx - rx + 1, liquidTop, cylW - 2, fillH);

          // Bottom ellipse
          ctx.beginPath();
          ctx.ellipse(cx, botY - ry, rx - 1, ry, 0, 0, Math.PI);
          ctx.fill();

          // Liquid top meniscus ellipse
          ctx.fillStyle = hexToRgba(col, 0.96);
          ctx.beginPath();
          ctx.ellipse(cx, liquidTop, rx - 1, ry * 0.86, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = pal.highlight;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.ellipse(cx, liquidTop, rx - 2, ry * 0.8, 0, Math.PI * 1.05, Math.PI * 1.95);
          ctx.stroke();
        }

        // Glass rim outline & specular streak
        ctx.strokeStyle = pal.glassEdge;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(cx - rx, topY + ry);
        ctx.lineTo(cx - rx, botY - ry);
        ctx.ellipse(cx, botY - ry, rx, ry, 0, Math.PI, 0, true);
        ctx.lineTo(cx + rx, topY + ry);
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(cx, topY + ry, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Glass vertical sheen highlight
        ctx.fillStyle = pal.glassSheen;
        ctx.fillRect(cx - rx + 4, topY + ry * 2, 3, vH - ry * 4);

        // Percentage readout floating cleanly
        ctx.fillStyle = ratio > 0.25 ? pal.ink : col;
        ctx.font = "700 10.5px " + FONT_MONO;
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        var pctY = Math.min(botY - ry - 4, Math.max(topY + ry + 14, liquidTop - 4));
        ctx.fillText(fmt(ratio * 100, ratio < 0.01 ? 2 : 0) + "%", cx, pctY);

        // Footer game name + edge
        ctx.fillStyle = pal.ink;
        ctx.font = "700 11px " + FONT_SANS;
        ctx.textBaseline = "top";
        ctx.fillText(gm.name, cx, botY + 6);

        ctx.fillStyle = col;
        ctx.font = "600 9.8px " + FONT_MONO;
        ctx.fillText("-" + gm.edge + " · " + fmt(rem, 0) + "万", cx, botY + 21);
      }
    }
  };

  /* 8. EP14 — 30-Day Thermal Empathy Beam (Cold Oath vs Hot Pulse) + Live 9亿 Chip Mountain */
  var EP14_CURVE = [
    0.3, 1.4, 4.6, 9.0, 8.2, 6.8, 7.5, 5.9, 6.4, 4.8,
    5.1, 3.9, 4.3, 3.1, 2.7, 3.4, 2.2, 1.9, 2.4, 1.5,
    1.3, 1.7, 1.0, 0.8, 1.1, 0.5, 0.4, 0.2, 0.1, 0.0
  ];

  var sceneEp14 = {
    interactive: true,
    read: function (mount) {
      var day = Number((mount.querySelector("#ep14Day") || {}).value || 1);
      var dIdx = clamp(Math.round(day) - 1, 0, 29);
      var bal = EP14_CURVE[dIdx];
      var cold = day === 1 ? 82 : day <= 4 ? Math.max(12, 82 - (day - 1) * 23) : day < 28 ? 8 : 65;
      var hot = day === 1 ? 38 : day <= 4 ? Math.min(97, 45 + day * 13) : day < 28 ? Math.max(70, 96 - (day - 4) * 1.1) : 15;
      return { day: day, bal: bal, cold: cold, hot: hot };
    },
    draw: function (ctx, w, h, st, pal, hitRegions, mount) {
      var compact = w < 440;
      var pad = compact ? 12 : 18;
      var splitX = compact ? w * 0.45 : w * 0.44;
      var stripTop = h - 34;

      // Left Zone: Cold vs Hot Tipping Balance Beam Apparatus
      var bCx = (pad + splitX - 8) * 0.5;
      var bSpan = Math.min((splitX - pad - 28) * 0.43, 68);
      var fulcrumY = stripTop - 48;
      var tiltRad = clamp(((st.hot - st.cold) / 100) * 0.34, -0.32, 0.32);

      // Fulcrum brass pedestal
      ctx.fillStyle = hexToRgba(pal.brass, 0.55);
      ctx.beginPath();
      ctx.moveTo(bCx - 15, stripTop - 22);
      ctx.lineTo(bCx + 15, stripTop - 22);
      ctx.lineTo(bCx + 3, fulcrumY);
      ctx.lineTo(bCx - 3, fulcrumY);
      ctx.closePath();
      ctx.fill();

      // Tipping Beam
      ctx.save();
      ctx.translate(bCx, fulcrumY);
      ctx.rotate(tiltRad);
      ctx.strokeStyle = pal.brass;
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-bSpan, 0);
      ctx.lineTo(bSpan, 0);
      ctx.stroke();
      ctx.restore();

      // Cold Pan (left) & Hot Pan (right)
      var lx = bCx - Math.cos(tiltRad) * bSpan;
      var ly = fulcrumY - Math.sin(tiltRad) * bSpan;
      var rx = bCx + Math.cos(tiltRad) * bSpan;
      var ry = fulcrumY + Math.sin(tiltRad) * bSpan;

      var colMaxH = Math.max(42, fulcrumY - 46);
      var coldH = (st.cold / 100) * colMaxH;
      var hotH = (st.hot / 100) * colMaxH;
      var tubeW = compact ? 16 : 22;

      // Cold glass column above left pan
      roundRectPath(ctx, lx - tubeW * 0.5, ly - coldH - 4, tubeW, Math.max(6, coldH), 4);
      ctx.fillStyle = hexToRgba(pal.blue, 0.78);
      ctx.fill();
      ctx.strokeStyle = pal.blue;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Hot thermal column above right pan
      roundRectPath(ctx, rx - tubeW * 0.5, ry - hotH - 4, tubeW, Math.max(6, hotH), 4);
      var hGrad = ctx.createLinearGradient(0, ry - hotH, 0, ry);
      hGrad.addColorStop(0, pal.amber);
      hGrad.addColorStop(1, pal.crimson);
      ctx.fillStyle = hGrad;
      ctx.fill();

      // Pivot cap
      ctx.beginPath();
      ctx.arc(bCx, fulcrumY, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = pal.brass;
      ctx.fill();

      // Readouts on top of columns
      ctx.font = "700 10.5px " + FONT_MONO;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillStyle = pal.blue;
      ctx.fillText(Math.round(st.cold) + "%", lx, ly - coldH - 7);
      ctx.fillStyle = pal.crimson;
      ctx.fillText(Math.round(st.hot) + "%", rx, ry - hotH - 7);

      ctx.font = "600 10px " + FONT_SANS;
      ctx.textBaseline = "top";
      ctx.fillStyle = pal.blue;
      ctx.fillText("冷静誓言", bCx - bSpan, stripTop - 16);
      ctx.fillStyle = pal.crimson;
      ctx.fillText("热态脉冲", bCx + bSpan, stripTop - 16);

      // Divider
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(splitX, 14);
      ctx.lineTo(splitX, stripTop - 8);
      ctx.stroke();

      // Right Zone: Live Chip Mountain (0 -> 9.0 亿) vs Day-4 9亿 Ghost Peak
      var mL = splitX + 14;
      var mR = w - pad;
      var mW = Math.max(90, mR - mL);
      var tableY = stripTop - 16;
      var chipCols = 3;
      var chipRx = clamp(mW / (chipCols * 2.7), 13, 24);
      var chipRy = chipRx * 0.34;
      var maxPerCol = 6; // 3 cols * 6 = 18 chips -> 0.5 亿 each = 9.0 亿
      var chipStep = clamp((tableY - 36) / maxPerCol, 10, 15);
      var peakY = tableY - maxPerCol * chipStep - chipRy;

      // Day 4 9亿 Ghost Reference Ceiling (appears once day >= 4)
      if (st.day >= 3.5) {
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = hexToRgba(pal.brass, 0.65);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(mL, peakY);
        ctx.lineTo(mR, peakY);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = pal.brass;
        ctx.font = "700 10px " + FONT_MONO;
        ctx.textAlign = "right";
        ctx.textBaseline = "bottom";
        ctx.fillText("Day 4 · 9.0亿", mR, peakY - 3);
      }

      var totalChips = clamp(st.bal / 0.5, 0, 18);
      var fullC = Math.floor(totalChips + 0.001);
      var fracC = totalChips - fullC;
      var order3 = [1, 0, 2];
      var colCounts = [0, 0, 0];
      var rem = fullC;
      for (var lv = 0; lv < maxPerCol && rem > 0; lv++) {
        for (var oc = 0; oc < 3 && rem > 0; oc++) {
          colCounts[order3[oc]] += 1;
          rem -= 1;
        }
      }
      var fracCol = -1;
      if (fracC > 0.05) {
        for (var fc = 0; fc < 3; fc++) {
          if (colCounts[order3[fc]] < maxPerCol) { fracCol = order3[fc]; break; }
        }
      }

      for (var cc = 0; cc < 3; cc++) {
        var ccx = mL + (cc + 0.5) * (mW / 3);
        var cnt = colCounts[cc];
        for (var ci = 0; ci < cnt; ci++) {
          drawClayChip(ctx, ccx, tableY - ci * chipStep, chipRx, chipRy, chipStep * 0.54, {
            body: pal.crimson,
            sideDark: pal.crimsonDeep,
            topLight: "#e57666",
            spot: pal.brass,
            inlay: pal.chipIvory,
            topDetail: ci === cnt - 1 && cc !== fracCol,
            shadow: ci === 0
          });
        }
        if (cc === fracCol) {
          drawClayChip(ctx, ccx, tableY - cnt * chipStep, chipRx, chipRy, chipStep * 0.54, {
            body: pal.crimson,
            sideDark: pal.crimsonDeep,
            topLight: "#e57666",
            spot: pal.brass,
            inlay: pal.chipIvory,
            alpha: fracC,
            topDetail: true
          });
        }
        if (st.day >= 4.2) {
          for (var gc = cnt + (cc === fracCol ? 1 : 0); gc < maxPerCol; gc++) {
            drawClayChip(ctx, ccx, tableY - gc * chipStep, chipRx, chipRy, chipStep * 0.54, {
              ghost: true,
              ghostStroke: hexToRgba(pal.brass, 0.25)
            });
          }
        }
      }

      // Live Day & Balance badge
      ctx.fillStyle = pal.ink;
      ctx.font = "700 11px " + FONT_MONO;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText("Day " + Math.round(st.day) + " · " + fmt(st.bal, 1) + "亿", mL, 10);

      // Bottom Interactive 30-Day Calendar Rib
      var ribL = pad;
      var ribW = w - pad * 2;
      var cellW = ribW / 30;
      var curDay = clamp(Math.round(st.day), 1, 30);

      for (var d = 1; d <= 30; d++) {
        var dx = ribL + (d - 1) * cellW;
        var val = EP14_CURVE[d - 1];
        var barH = Math.max(2.5, (val / 9.0) * 16);
        var isCur = d === curDay;
        var isPast = d <= curDay;
        ctx.fillStyle = isCur ? pal.accent : (d === 4 ? pal.emerald : (isPast ? hexToRgba(pal.crimson, 0.62) : pal.gridStrong));
        ctx.fillRect(dx + 1, h - 10 - barH, Math.max(2, cellW - 2), barH);

        (function (dayNum) {
          hitRegions.push({
            x: dx, y: stripTop, w: cellW, h: 32,
            onClick: function () {
              var inp = mount.querySelector("#ep14Day");
              if (inp) {
                inp.value = String(dayNum);
                inp.dispatchEvent(new Event("input", { bubbles: true }));
              }
            }
          });
        })(d);
      }
    }
  };

  /* 9. EP16 — Cap-Table Dilution Ring (20% = 72° Cutoff Line) + Expanding Share Denominator Blocks */
  var sceneEp16 = {
    read: function (mount) {
      var sizeOku = Number((mount.querySelector("#ep16Size") || {}).value || 300);
      var price = Number((mount.querySelector("#ep16Price") || {}).value || 1150);
      var convPct = Number((mount.querySelector("#ep16Conv") || {}).value || 100);
      var baseSharesWan = 14500;
      var hokuSharesWan = 3074;
      var newSharesWan = (sizeOku * 10000 / price) * (convPct / 100);
      var totalSharesWan = baseSharesWan + newSharesWan;
      var afterPct = (hokuSharesWan / totalSharesWan) * 100;
      return {
        sizeOku: sizeOku,
        price: price,
        convPct: convPct,
        newSharesWan: newSharesWan,
        totalSharesWan: totalSharesWan,
        afterPct: afterPct
      };
    },
    draw: function (ctx, w, h, st, pal) {
      var compact = w < 440;
      var pad = compact ? 12 : 20;
      var splitX = compact ? w * 0.49 : w * 0.52;

      var baseWan = 14500;
      var hokuWan = 3074;
      var otherWan = baseWan - hokuWan;
      var breached = st.afterPct < 20.0;

      // Left Zone: Expanding Share-Pie Ring with Fixed 20% (72°) Cutoff Laser
      var cx = (pad + splitX) * 0.5 - (compact ? 6 : 0);
      var cy = h * 0.52;
      // Subtle radius growth proportional to total share denominator
      var scaleFactor = Math.sqrt(st.totalSharesWan / baseWan);
      var baseR = clamp(Math.min(splitX - pad * 2, h - 46) * 0.35, compact ? 38 : 44, compact ? 50 : 68);
      var outerR = baseR * clamp(scaleFactor, 1, 1.18);
      var innerR = outerR * 0.56;

      var startA = -Math.PI * 0.5;
      var hokuA = (hokuWan / st.totalSharesWan) * Math.PI * 2;
      var newA = (st.newSharesWan / st.totalSharesWan) * Math.PI * 2;
      var otherA = Math.max(0, Math.PI * 2 - hokuA - newA);

      function arcBand(a0, a1, fill) {
        if (a1 - a0 < 0.002) return;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, a0, a1);
        ctx.arc(cx, cy, innerR, a1, a0, true);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      }

      // 1. Hokuetsu fixed shares (squeezed narrower as total expands)
      arcBand(startA, startA + hokuA, breached ? pal.crimson : pal.emerald);
      // 2. Convertible bond newly minted shares
      arcBand(startA + hokuA, startA + hokuA + newA, pal.amber);
      // 3. Existing other shares
      arcBand(startA + hokuA + newA, startA + hokuA + newA + otherA, hexToRgba(pal.blue, 0.36));

      // Fixed 20% (72°) Brass Threshold Hairline from 12 o'clock
      var cutAngle = startA + 0.20 * Math.PI * 2;
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = pal.brass;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(cutAngle) * (innerR - 6), cy + Math.sin(cutAngle) * (innerR - 6));
      ctx.lineTo(cx + Math.cos(cutAngle) * (outerR + 12), cy + Math.sin(cutAngle) * (outerR + 12));
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = pal.brass;
      ctx.font = "700 10px " + FONT_MONO;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("20%", cx + Math.cos(cutAngle) * (outerR + 15), cy + Math.sin(cutAngle) * (outerR + 15));

      // Center ring percentage readout
      ctx.fillStyle = breached ? pal.crimson : pal.emerald;
      ctx.font = "800 16px " + FONT_MONO;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(fmt(st.afterPct, 2) + "%", cx, cy - 5);
      ctx.fillStyle = pal.muted;
      ctx.font = "600 10px " + FONT_SANS;
      ctx.fillText("北越持股", cx, cy + 12);

      // Right Zone: Share-Count Denominator Stack (Fixed Numerator vs Expanding Denominator)
      var rL = splitX + (compact ? 14 : 16);
      var rR = w - pad;
      var rW = Math.max(96, rR - rL);
      var maxShares = 22000; // max possible total ~2.12亿股
      var barY1 = compact ? 64 : 56;
      var barY2 = compact ? 136 : 124;
      var barH = 24;

      // Numerator bar (fixed 3,074 万股)
      ctx.fillStyle = pal.muted;
      ctx.font = "600 " + (compact ? "10px " : "10.5px ") + FONT_SANS;
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText(compact ? "北越股数" : "北越股数（不变）", rL, barY1 - 5);
      ctx.font = "700 " + (compact ? "10px " : "10.5px ") + FONT_MONO;
      ctx.textAlign = "right";
      ctx.fillStyle = pal.ink;
      ctx.fillText(compact ? "3,074万" : "3,074万股", rR, barY1 - 5);

      roundRectPath(ctx, rL, barY1, rW, barH, 5);
      ctx.fillStyle = pal.surfaceSub;
      ctx.fill();
      var hokuW = (hokuWan / maxShares) * rW;
      roundRectPath(ctx, rL, barY1, hokuW, barH, 5);
      ctx.fillStyle = breached ? pal.crimson : pal.emerald;
      ctx.fill();

      // Denominator bar (14,500 万股 + newSharesWan)
      ctx.fillStyle = pal.muted;
      ctx.font = "600 " + (compact ? "10px " : "10.5px ") + FONT_SANS;
      ctx.textAlign = "left";
      ctx.fillText(compact ? "总股本" : "总股本（稀释分母）", rL, barY2 - 5);
      ctx.font = "700 " + (compact ? "10px " : "10.5px ") + FONT_MONO;
      ctx.textAlign = "right";
      ctx.fillStyle = pal.ink;
      ctx.fillText(fmt(st.totalSharesWan / 10000, 2) + "亿股", rR, barY2 - 5);

      roundRectPath(ctx, rL, barY2, rW, barH, 5);
      ctx.fillStyle = pal.surfaceSub;
      ctx.fill();

      var baseBarW = (baseWan / maxShares) * rW;
      var newBarW = Math.min(rW - baseBarW, (st.newSharesWan / maxShares) * rW);
      roundRectPath(ctx, rL, barY2, baseBarW, barH, 5);
      ctx.fillStyle = hexToRgba(pal.blue, 0.56);
      ctx.fill();
      if (newBarW > 1) {
        ctx.fillStyle = pal.amber;
        ctx.fillRect(rL + baseBarW, barY2, newBarW, barH);
      }

      // Legend ticks below denominator
      ctx.font = "600 10px " + FONT_MONO;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillStyle = pal.amber;
      ctx.fillText("+" + fmt(st.newSharesWan, 0) + " 万股", rL, barY2 + barH + 8);

      ctx.textAlign = "right";
      ctx.fillStyle = breached ? pal.crimson : pal.emerald;
      ctx.fillText(breached ? "< 20%" : "≥ 20%", rR, barY2 + barH + 8);
    }
  };

  /* 10. EP18 — 48h Circadian Wake Dial + Brake/Pain/Throttle Counterbalance Torque */
  var sceneEp18 = {
    read: function (mount) {
      var hr = Number((mount.querySelector("#ep18Hr") || {}).value || 12);
      var win = Number((mount.querySelector("#ep18Win") || {}).value || 2);
      var loss = Number((mount.querySelector("#ep18Loss") || {}).value || 0);
      var brake = Math.max(5, Math.round(96 - hr * 1.55 - win * 1.8 - loss * 0.55));
      var pain = Math.max(6, Math.round(92 - hr * 1.15 - win * 3.0 - loss * 0.85));
      var gas = Math.min(99, Math.round(18 + hr * 0.95 + win * 4.2 + loss * 1.05));
      return { hr: hr, win: win, loss: loss, brake: brake, pain: pain, gas: gas };
    },
    draw: function (ctx, w, h, st, pal) {
      var compact = w < 440;
      var pad = compact ? 12 : 20;
      var splitX = compact ? w * 0.44 : w * 0.42;

      // Left Zone: 48-Hour Circadian Wake Dial (0h -> 16h -> 24h -> 48h)
      var dCx = (pad + splitX - 6) * 0.5;
      var dCy = h * 0.53;
      var dR = clamp(Math.min(splitX - pad * 2, h - 52) * 0.42, 42, 64);

      // Dial track (270 deg sweep from 135° to 405°)
      var aStart = Math.PI * 0.75;
      var aSweep = Math.PI * 1.5;
      ctx.strokeStyle = pal.gridStrong;
      ctx.lineWidth = 8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(dCx, dCy, dR, aStart, aStart + aSweep);
      ctx.stroke();

      // Active awake arc colored by sleep-deprivation zone
      var hrFrac = clamp(st.hr / 48, 0, 1);
      var wakeCol = st.hr <= 16 ? pal.emerald : st.hr <= 28 ? pal.amber : pal.crimson;
      if (hrFrac > 0.005) {
        ctx.strokeStyle = wakeCol;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(dCx, dCy, dR, aStart, aStart + aSweep * hrFrac);
        ctx.stroke();
      }

      // Tick markers at 0h, 16h, 24h, 48h
      [0, 16, 24, 48].forEach(function (tick) {
        var ta = aStart + (tick / 48) * aSweep;
        ctx.strokeStyle = pal.inkSoft;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(dCx + Math.cos(ta) * (dR - 8), dCy + Math.sin(ta) * (dR - 8));
        ctx.lineTo(dCx + Math.cos(ta) * (dR - 3), dCy + Math.sin(ta) * (dR - 3));
        ctx.stroke();
        ctx.fillStyle = pal.muted;
        ctx.font = "600 9.5px " + FONT_MONO;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(tick + "h", dCx + Math.cos(ta) * (dR + 14), dCy + Math.sin(ta) * (dR + 14));
      });

      // Center wake hours readout
      ctx.fillStyle = wakeCol;
      ctx.font = "800 18px " + FONT_MONO;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(Math.round(st.hr) + "h", dCx, dCy - 4);
      ctx.fillStyle = pal.muted;
      ctx.font = "600 10px " + FONT_SANS;
      ctx.fillText("连续清醒", dCx, dCy + 14);

      // Divider
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(splitX, 16);
      ctx.lineTo(splitX, h - 16);
      ctx.stroke();

      // Right Zone: Brake vs Throttle Mechanical Opposition + Insula Warning Ring
      var rL = splitX + (compact ? 12 : 20);
      var rR = w - pad;
      var rW = Math.max(110, rR - rL);
      var rMid = rL + rW * 0.5;

      // Top Opposing Force Tug-of-War: Brake (Left, emerald) vs Gas (Right, crimson)
      var tugY = 58;
      var tugH = 18;
      var totalForce = Math.max(1, st.brake + st.gas);
      var brakeShare = st.brake / totalForce;
      var splitTug = rL + brakeShare * rW;

      roundRectPath(ctx, rL, tugY, rW, tugH, 9);
      ctx.fillStyle = pal.surfaceSub;
      ctx.fill();

      ctx.save();
      roundRectPath(ctx, rL, tugY, rW, tugH, 9);
      ctx.clip();
      ctx.fillStyle = hexToRgba(st.brake > 30 ? pal.emerald : pal.amber, 0.78);
      ctx.fillRect(rL, tugY, splitTug - rL, tugH);
      ctx.fillStyle = hexToRgba(st.gas < 50 ? pal.amber : pal.crimson, 0.82);
      ctx.fillRect(splitTug, tugY, rR - splitTug, tugH);
      ctx.restore();

      // Center equilibrium notch & moving torque indicator
      ctx.strokeStyle = pal.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(splitTug, tugY - 4);
      ctx.lineTo(splitTug, tugY + tugH + 4);
      ctx.stroke();

      ctx.font = "700 10.5px " + FONT_SANS;
      ctx.textBaseline = "bottom";
      ctx.textAlign = "left";
      ctx.fillStyle = pal.emerald;
      ctx.fillText("前额叶刹车 " + Math.round(st.brake) + "%", rL, tugY - 6);
      ctx.textAlign = "right";
      ctx.fillStyle = pal.crimson;
      ctx.fillText("纹状体油门 " + Math.round(st.gas) + "%", rR, tugY - 6);

      // Middle: Insula Warning Sensitivity Gauge (Wave Dampening)
      var waveY = 128;
      var waveAmp = 3 + (st.pain / 100) * 16;
      ctx.strokeStyle = st.pain > 50 ? pal.blue : pal.amber;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (var wx = 0; wx <= rW; wx += 3) {
        var normX = wx / rW;
        var env = Math.sin(normX * Math.PI);
        var wy = waveY + Math.sin(normX * Math.PI * 10) * waveAmp * env;
        if (wx === 0) ctx.moveTo(rL + wx, wy); else ctx.lineTo(rL + wx, wy);
      }
      ctx.stroke();

      ctx.fillStyle = st.pain > 50 ? pal.blue : pal.amber;
      ctx.font = "700 10.5px " + FONT_SANS;
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillText("脑岛警报", rL, waveY - 18);
      ctx.font = "700 10.5px " + FONT_MONO;
      ctx.textAlign = "right";
      ctx.fillText(Math.round(st.pain) + "%", rR, waveY - 18);

      // Bottom: Win streak & Loss pressure pills (reusing exact values)
      var pillY = h - 30;
      ctx.fillStyle = pal.muted;
      ctx.font = "600 10.5px " + FONT_MONO;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("连赢 " + Math.round(st.win) + " 把", rL, pillY);
      ctx.textAlign = "right";
      ctx.fillText("已亏 " + Math.round(st.loss) + " 亿", rR, pillY);
      ctx.textAlign = "center";
      ctx.fillStyle = st.brake >= 60 && st.gas < 50 ? pal.emerald : st.brake >= 30 ? pal.amber : pal.crimson;
      ctx.fillText("●", rMid, pillY);
    }
  };

  /* 11. EP20 — 4-Case Log-Scale Blowup Map × Overlaid 3-Axis Structural Profile */
  var EP20_CASES = [
    { id: "ikawa", name: "井川意高", usdM: 133.5, leverage: 78, blindspot: 92, months: 16, colorKey: "crimson" },
    { id: "mizuhara", name: "水原一平", usdM: 17, leverage: 72, blindspot: 96, months: 28, colorKey: "amber" },
    { id: "leeson", name: "尼克·里森", usdM: 1300, leverage: 94, blindspot: 98, months: 31, colorKey: "blue" },
    { id: "hwang", name: "比尔·黄", usdM: 20000, leverage: 99, blindspot: 90, months: 12, colorKey: "purple" }
  ];

  var sceneEp20 = {
    interactive: true,
    observeMutations: true,
    read: function (mount) {
      var activeCaseBtn = mount.querySelector("[data-case].active");
      var matrixBtn = mount.querySelector("#ep20MatrixBtn.active");
      var activeId = activeCaseBtn ? activeCaseBtn.getAttribute("data-case") : "ikawa";
      var activeIdx = 0;
      for (var i = 0; i < EP20_CASES.length; i++) {
        if (EP20_CASES[i].id === activeId) activeIdx = i;
      }
      return { activeIdx: activeIdx, matrix: matrixBtn ? 1 : 0 };
    },
    draw: function (ctx, w, h, st, pal, hitRegions, mount) {
      var compact = w < 450;
      var pad = compact ? 12 : 18;
      var splitX = compact ? w * 0.56 : w * 0.58;
      var isMatrix = st.matrix > 0.5;
      var curIdx = clamp(Math.round(st.activeIdx), 0, 3);

      // Left Zone: Spatial Plot (X: Concealment Months 0->36, Y: Log10 USD Loss $10M->$30B)
      var cL = pad + 32;
      var cR = splitX - 12;
      var cT = 26;
      var cB = h - 28;
      var cW = Math.max(80, cR - cL);
      var cH = Math.max(80, cB - cT);

      var logMin = Math.log10(10);
      var logMax = Math.log10(35000);
      function sx(m) { return cL + (m / 36) * cW; }
      function sy(usdM) { return cT + (1 - (Math.log10(usdM) - logMin) / (logMax - logMin)) * cH; }

      // Grid lines
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      [10, 100, 1000, 10000].forEach(function (u) {
        var gy = sy(u);
        ctx.beginPath();
        ctx.moveTo(cL, gy);
        ctx.lineTo(cR, gy);
        ctx.stroke();
        ctx.fillStyle = pal.muted;
        ctx.font = "600 9.5px " + FONT_MONO;
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillText(u >= 1000 ? "$" + (u / 1000) + "B" : "$" + u + "M", cL - 4, gy);
      });

      [0, 12, 24, 36].forEach(function (m) {
        var gx = sx(m);
        ctx.beginPath();
        ctx.moveTo(gx, cT);
        ctx.lineTo(gx, cB);
        ctx.stroke();
        ctx.fillStyle = pal.muted;
        ctx.font = "600 9.5px " + FONT_MONO;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(m + "m", gx, cB + 5);
      });

      // Plot all 4 case rings
      for (var i = 0; i < EP20_CASES.length; i++) {
        var cs = EP20_CASES[i];
        var px = sx(cs.months);
        var py = sy(cs.usdM);
        var col = pal[cs.colorKey];
        var isSel = isMatrix || i === curIdx;
        var rad = 6 + ((Math.log10(cs.usdM) - logMin) / (logMax - logMin)) * (compact ? 11 : 15);

        if (isSel && !isMatrix) {
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = hexToRgba(col, 0.55);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cL, py); ctx.lineTo(px, py);
          ctx.moveTo(px, py); ctx.lineTo(px, cB);
          ctx.stroke();
          ctx.restore();
        }

        // Outer blindspot halo
        ctx.beginPath();
        ctx.arc(px, py, rad + 4, 0, Math.PI * 2);
        ctx.strokeStyle = hexToRgba(col, isSel ? 0.85 : 0.25);
        ctx.lineWidth = isSel ? 1.8 : 1;
        ctx.stroke();

        // Inner leverage core
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fillStyle = hexToRgba(col, isSel ? 0.45 : 0.16);
        ctx.fill();

        // Crisp label
        ctx.fillStyle = isSel ? pal.ink : pal.muted;
        ctx.font = (isSel ? "700 " : "500 ") + "10px " + FONT_SANS;
        ctx.textAlign = cs.months > 22 ? "right" : "left";
        ctx.textBaseline = "middle";
        var lx = cs.months > 22 ? px - rad - 7 : px + rad + 7;
        ctx.fillText(cs.name, lx, py);

        (function (cid) {
          hitRegions.push({
            x: px - rad - 8, y: py - rad - 8, w: (rad + 8) * 2, h: (rad + 8) * 2,
            onClick: function () {
              var btn = mount.querySelector('[data-case="' + cid + '"]');
              if (btn) btn.click();
            }
          });
        })(cs.id);
      }

      // Divider
      ctx.strokeStyle = pal.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(splitX, 16);
      ctx.lineTo(splitX, h - 16);
      ctx.stroke();

      // Right Zone: 3-Axis Structural Similarity Triangle (杠杆 / 盲区 / 藏匿时长)
      var rCx = (splitX + w - pad) * 0.5 + (compact ? 4 : 0);
      var rCy = h * 0.54;
      var triR = clamp(Math.min(w - pad - splitX - (compact ? 30 : 24), h - 66) * 0.42, 34, 66);
      var axes = [
        { ang: -Math.PI * 0.5, lbl: "杠杆" },
        { ang: Math.PI * 0.17, lbl: "盲区" },
        { ang: Math.PI * 0.83, lbl: "周期" }
      ];

      // Concentric reference triangles (33%, 66%, 100%)
      [0.33, 0.66, 1.0].forEach(function (f) {
        ctx.beginPath();
        for (var a = 0; a < 3; a++) {
          var ax = rCx + Math.cos(axes[a].ang) * triR * f;
          var ay = rCy + Math.sin(axes[a].ang) * triR * f;
          if (a === 0) ctx.moveTo(ax, ay); else ctx.lineTo(ax, ay);
        }
        ctx.closePath();
        ctx.strokeStyle = pal.grid;
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // Axis spokes & labels
      for (var ai = 0; ai < 3; ai++) {
        var ax2 = rCx + Math.cos(axes[ai].ang) * triR;
        var ay2 = rCy + Math.sin(axes[ai].ang) * triR;
        ctx.strokeStyle = pal.grid;
        ctx.beginPath();
        ctx.moveTo(rCx, rCy);
        ctx.lineTo(ax2, ay2);
        ctx.stroke();
        ctx.fillStyle = pal.muted;
        ctx.font = "600 10.5px " + FONT_SANS;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(axes[ai].lbl, rCx + Math.cos(axes[ai].ang) * (triR + 15), rCy + Math.sin(axes[ai].ang) * (triR + 14));
      }

      // Overlay all 4 structural polygons (ghosted vs highlighted)
      for (var p = 0; p < EP20_CASES.length; p++) {
        var pc = EP20_CASES[p];
        var activeP = isMatrix || p === curIdx;
        var vals = [pc.leverage / 100, pc.blindspot / 100, clamp(pc.months / 36, 0, 1)];
        var pCol = pal[pc.colorKey];

        ctx.beginPath();
        for (var vi = 0; vi < 3; vi++) {
          var vx = rCx + Math.cos(axes[vi].ang) * triR * vals[vi];
          var vy = rCy + Math.sin(axes[vi].ang) * triR * vals[vi];
          if (vi === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.fillStyle = hexToRgba(pCol, activeP ? (isMatrix ? 0.14 : 0.24) : 0.04);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(pCol, activeP ? 0.92 : 0.24);
        ctx.lineWidth = activeP ? 2 : 1;
        ctx.stroke();
      }
    }
  };

  /* 12. EP24 — 6-Bolt Concentric Vault Lock / Personal Circuit-Breaker Ring */
  var EP24_SHORT = ["隔离账户", "单日上限", "禁熬夜", "24h 冷却", "外部双签", "警报复盘"];

  var sceneEp24 = {
    interactive: true,
    read: function (mount) {
      var cbs = mount.querySelectorAll('input[type="checkbox"]');
      var state = { done: 0 };
      for (var i = 0; i < 6; i++) {
        var on = cbs[i] && cbs[i].checked ? 1 : 0;
        state["r" + i] = on;
        state.done += on;
      }
      state.score = Math.round((state.done / 6) * 100);
      return state;
    },
    draw: function (ctx, w, h, st, pal, hitRegions, mount) {
      var compact = w < 420;
      var cx = w * 0.5;
      var cy = h * 0.51;
      var outerR = clamp(Math.min(w * 0.34, h * 0.38), 54, 78);
      var coreR = outerR * 0.44;
      var sealed = st.done >= 5.95;

      // Outer 6-sector containment ring
      var sectorGap = 0.09;
      var stepA = (Math.PI * 2) / 6;

      for (var i = 0; i < 6; i++) {
        var eng = clamp(st["r" + i] || 0, 0, 1);
        var centerA = -Math.PI * 0.5 + i * stepA;
        var a0 = centerA - stepA * 0.5 + sectorGap;
        var a1 = centerA + stepA * 0.5 - sectorGap;

        // Sector arc
        ctx.strokeStyle = eng > 0.5 ? (sealed ? pal.brass : pal.emerald) : hexToRgba(pal.crimson, 0.32);
        ctx.lineWidth = eng > 0.5 ? 6 : 3;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, a0, a1);
        ctx.stroke();

        // Radial locking bolt sliding inward as rule engages
        var boltOuter = outerR - 4 - eng * 10;
        var boltInner = coreR + 14 - eng * 10;
        var bx0 = cx + Math.cos(centerA) * boltOuter;
        var by0 = cy + Math.sin(centerA) * boltOuter;
        var bx1 = cx + Math.cos(centerA) * boltInner;
        var by1 = cy + Math.sin(centerA) * boltInner;

        ctx.strokeStyle = eng > 0.5 ? (sealed ? pal.brass : pal.emerald) : pal.muted;
        ctx.lineWidth = 6.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(bx0, by0);
        ctx.lineTo(bx1, by1);
        ctx.stroke();

        // Numbered node button outside the ring
        var nodeR = outerR + (compact ? 18 : 22);
        var nx = cx + Math.cos(centerA) * nodeR;
        var ny = cy + Math.sin(centerA) * nodeR;

        ctx.beginPath();
        ctx.arc(nx, ny, 10, 0, Math.PI * 2);
        ctx.fillStyle = eng > 0.5 ? pal.emerald : pal.surfaceSub;
        ctx.fill();
        ctx.strokeStyle = eng > 0.5 ? pal.emerald : pal.gridStrong;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = eng > 0.5 ? "#ffffff" : pal.muted;
        ctx.font = "700 10px " + FONT_MONO;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(i + 1), nx, ny + 0.5);

        // Side short labels on wider viewports (all 6 bolts cleanly labeled)
        if (!compact) {
          ctx.fillStyle = eng > 0.5 ? pal.ink : pal.muted;
          ctx.font = "600 10.5px " + FONT_SANS;
          if (i === 0 || i === 3) {
            ctx.textAlign = "left";
            ctx.fillText(EP24_SHORT[i], nx + 15, ny + 0.5);
          } else {
            var isRight = i === 1 || i === 2;
            ctx.textAlign = isRight ? "left" : "right";
            ctx.fillText(EP24_SHORT[i], nx + (isRight ? 16 : -16), ny + 0.5);
          }
        }

        (function (idx) {
          hitRegions.push({
            x: nx - 18, y: ny - 18, w: 36, h: 36,
            onClick: function () {
              var cbs = mount.querySelectorAll('input[type="checkbox"]');
              if (cbs[idx]) cbs[idx].click();
            }
          });
        })(i);
      }

      // Central Locking Core
      ctx.beginPath();
      ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
      ctx.fillStyle = sealed ? hexToRgba(pal.emerald, 0.16) : pal.surfaceSub;
      ctx.fill();
      ctx.strokeStyle = sealed ? pal.brass : (st.done > 0 ? pal.emerald : pal.gridStrong);
      ctx.lineWidth = sealed ? 2.2 : 1.4;
      ctx.stroke();

      ctx.fillStyle = sealed ? pal.emerald : (st.done <= 1 ? pal.crimson : pal.ink);
      ctx.font = "800 17px " + FONT_MONO;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(Math.round(st.done) + " / 6", cx, cy - 5);

      ctx.fillStyle = pal.muted;
      ctx.font = "600 10px " + FONT_MONO;
      ctx.fillText(Math.round(st.score) + "%", cx, cy + 12);
    }
  };

  var SCENES = {
    ep01: sceneEp01,
    ep02: sceneEp02,
    ep05: sceneEp05,
    ep06: sceneEp06,
    ep07: sceneEp07,
    ep08: sceneEp08,
    ep12: sceneEp12,
    ep14: sceneEp14,
    ep16: sceneEp16,
    ep18: sceneEp18,
    ep20: sceneEp20,
    ep24: sceneEp24
  };

  /* -------------------------------------------------------------------
   * Scene Controller (Event-Driven Spring/Lerp, Zero Idle rAF, DPR<=2)
   * ------------------------------------------------------------------- */
  var instances = [];

  function mountScene(card, key, spec) {
    if (card.getAttribute("data-lab-scene-ready") === "1") return;
    var mount = card.querySelector("#sandbox-" + key) || card.querySelector(".sandbox-mount");
    if (!mount) return;
    card.setAttribute("data-lab-scene-ready", "1");

    var stage = document.createElement("figure");
    stage.className = "ls-stage ls-stage--" + key + (spec.interactive ? " is-interactive" : "");
    stage.setAttribute("data-lab-scene", key);
    stage.setAttribute("role", "img");
    stage.setAttribute("aria-label", card.getAttribute("aria-label") || key);

    var canvas = document.createElement("canvas");
    canvas.className = "ls-canvas";
    stage.appendChild(canvas);
    card.insertBefore(stage, mount);

    var ctx = canvas.getContext("2d");
    var extra = spec.init ? spec.init() : {};
    var cur = null;
    var target = null;
    var rafId = 0;
    var lastTs = 0;
    var inView = true;
    var lastCssW = 0;
    var lastCssH = 0;
    var hitRegions = [];
    var drawCount = 0;

    function cloneNums(obj) {
      var out = {};
      var keys = Object.keys(obj);
      for (var i = 0; i < keys.length; i++) out[keys[i]] = obj[keys[i]];
      return out;
    }

    function stopRaf() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function renderFrame(force) {
      if (!ctx || !cur || (!inView && !force) || document.hidden) return;
      var cssW = Math.round(canvas.clientWidth || stage.clientWidth || 320);
      var cssH = Math.round(canvas.clientHeight || 220);
      if (cssW < 40 || cssH < 40) return;

      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var pxW = Math.round(cssW * dpr);
      var pxH = Math.round(cssH * dpr);
      if (canvas.width !== pxW || canvas.height !== pxH) {
        canvas.width = pxW;
        canvas.height = pxH;
      }
      lastCssW = cssW;
      lastCssH = cssH;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      hitRegions = [];
      spec.draw(ctx, cssW, cssH, cur, getPalette(), hitRegions, mount, extra);
      drawCount += 1;
    }

    function step(ts) {
      rafId = 0;
      if (!cur || !target || document.hidden || !inView) return;
      var dt = lastTs ? Math.min(0.05, Math.max(0.004, (ts - lastTs) / 1000)) : 0.016;
      lastTs = ts;

      var factor = reducedMotion ? 1 : (1 - Math.exp(-15 * dt));
      var maxDiff = 0;
      var keys = Object.keys(target);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        var tv = target[k];
        var cv = cur[k];
        if (typeof tv !== "number" || typeof cv !== "number" || !isFinite(tv)) {
          cur[k] = tv;
        } else {
          var diff = tv - cv;
          if (Math.abs(diff) < 0.0015 || reducedMotion) {
            cur[k] = tv;
          } else {
            cur[k] = cv + diff * factor;
            if (Math.abs(tv - cur[k]) > maxDiff) maxDiff = Math.abs(tv - cur[k]);
          }
        }
      }

      renderFrame(false);
      if (maxDiff > 0.0015 && !reducedMotion && inView && !document.hidden) {
        rafId = requestAnimationFrame(step);
      } else {
        lastTs = 0;
      }
    }

    function sync(immediate) {
      if (!mount.childNodes.length) return;
      target = spec.read(mount, extra);
      if (!cur || immediate || reducedMotion || !inView) {
        stopRaf();
        cur = cloneNums(target);
        lastTs = 0;
        renderFrame(true);
        return;
      }
      if (!rafId) {
        lastTs = 0;
        rafId = requestAnimationFrame(step);
      }
    }

    // Event listeners on mount (delegated so they survive innerHTML rebuilds)
    var syncQueued = false;
    function scheduleSync() {
      if (syncQueued) return;
      syncQueued = true;
      Promise.resolve().then(function () {
        syncQueued = false;
        sync(false);
      });
    }

    mount.addEventListener("input", scheduleSync);
    mount.addEventListener("change", scheduleSync);
    mount.addEventListener("click", scheduleSync);

    // Watch mount mutations if sandbox hasn't populated yet OR rewrites innerHTML
    if (typeof MutationObserver !== "undefined") {
      var mo = new MutationObserver(function () {
        scheduleSync();
        if (!spec.observeMutations && mount.childNodes.length > 0 && cur) {
          mo.disconnect();
        }
      });
      mo.observe(mount, { childList: true });
    }

    // Direct canvas interaction (click & hover pointer) for interactive scenes
    if (spec.interactive) {
      function findHit(clientX, clientY) {
        var r = canvas.getBoundingClientRect();
        var x = clientX - r.left;
        var y = clientY - r.top;
        for (var i = hitRegions.length - 1; i >= 0; i--) {
          var hr = hitRegions[i];
          if (x >= hr.x && x <= hr.x + hr.w && y >= hr.y && y <= hr.y + hr.h) return hr;
        }
        return null;
      }

      canvas.addEventListener("click", function (e) {
        var hit = findHit(e.clientX, e.clientY);
        if (hit && hit.onClick) {
          hit.onClick();
          // The generated button/slider event may be synthetic. Keep the original click.
          card.dispatchEvent(new CustomEvent("reader-lab-action", {bubbles:true, detail:e}));
        }
      });

      canvas.addEventListener("pointermove", function (e) {
        if (e.pointerType === "touch") return;
        stage.classList.toggle("is-hover-hit", !!findHit(e.clientX, e.clientY));
      });
      canvas.addEventListener("pointerleave", function () {
        stage.classList.remove("is-hover-hit");
      });
    }

    // Responsive ResizeObserver (redraw only on actual dimension change)
    if (typeof ResizeObserver !== "undefined") {
      var ro = new ResizeObserver(function () {
        var cw = Math.round(canvas.clientWidth || 0);
        var ch = Math.round(canvas.clientHeight || 0);
        if (cw >= 40 && ch >= 40 && (Math.abs(cw - lastCssW) >= 1 || Math.abs(ch - lastCssH) >= 1)) {
          renderFrame();
        }
      });
      ro.observe(stage);
    }

    // Viewport IntersectionObserver (skip offscreen repaints)
    if (typeof IntersectionObserver !== "undefined") {
      var io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          inView = entries[i].isIntersecting;
          if (inView) {
            if (target) cur = cloneNums(target);
            renderFrame();
          } else {
            stopRaf();
          }
        }
      }, { rootMargin: "120px 0px" });
      io.observe(stage);
    }

    var inst = {
      key: key,
      stage: stage,
      canvas: canvas,
      sync: sync,
      redraw: renderFrame,
      stop: stopRaf,
      isAnimating: function () { return rafId !== 0; },
      inspect: function () {
        return {
          key: key,
          state: target ? cloneNums(target) : null,
          rendered: cur ? cloneNums(cur) : null,
          animating: rafId !== 0,
          drawCount: drawCount,
          width: lastCssW,
          height: lastCssH
        };
      }
    };
    instances.push(inst);
    sync(true);
  }

  function mountAll() {
    var cards = document.querySelectorAll(".sandbox-card[data-sandbox]");
    for (var i = 0; i < cards.length; i++) {
      var key = cards[i].getAttribute("data-sandbox");
      if (key && SCENES[key]) mountScene(cards[i], key, SCENES[key]);
    }
  }

  function refreshAll(immediate) {
    for (var i = 0; i < instances.length; i++) {
      if (immediate) instances[i].sync(true);
      else instances[i].redraw();
    }
  }

  // Global theme, visibility, and reduced-motion listeners
  window.addEventListener("mag-theme-change", function () {
    refreshAll(false);
  });

  if (typeof MutationObserver !== "undefined") {
    new MutationObserver(function () {
      refreshAll(false);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      for (var i = 0; i < instances.length; i++) instances[i].stop();
    } else {
      refreshAll(true);
    }
  });

  if (motionQuery) {
    var onMotionChange = function () {
      reducedMotion = !!motionQuery.matches;
      refreshAll(true);
    };
    if (motionQuery.addEventListener) motionQuery.addEventListener("change", onMotionChange);
    else if (motionQuery.addListener) motionQuery.addListener(onMotionChange);
  }

  window.DeepReadLabScenes = {
    version: "1.0",
    keys: Object.keys(SCENES),
    mount: mountAll,
    refresh: refreshAll,
    inspect: function (key) {
      if (key) {
        for (var i = 0; i < instances.length; i++) {
          if (instances[i].key === key) return instances[i].inspect();
        }
        return null;
      }
      return instances.map(function (it) { return it.inspect(); });
    },
    activeAnimations: function () {
      var n = 0;
      for (var i = 0; i < instances.length; i++) {
        if (instances[i].isAnimating()) n += 1;
      }
      return n;
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountAll);
  } else {
    mountAll();
  }
})();
