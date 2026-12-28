(() => {
  "use strict";

  // Exclusive center canvas region on 300x420 warm-white card stock
  const X0 = 51, Y0 = 48, W = 198, H = 324;
  const CX = 150, CY = 210;
  // Inner illustration plate bounds
  const IX = 63, IY = 63, IW = 174, IH = 276;
  const ICX = 150, ICY = 201;
  const TAU = Math.PI * 2;

  const PALETTES = [
    // 0: Spades - Tokyo Nightscapes
    {
      ink: "#121e28", mid: "#233849", tint: "#1c3142", tint2: "#446377",
      accent: "#d69a45", accent2: "#8f3134", wash: "#e9dec4",
      paper: "#f7eed8", paperDim: "#dcd0b4",
      g1: "#6a4b24", g2: "#dfbb76", g3: "#9a733a", g4: "#edd59f", g5: "#63441e"
    },
    // 1: Hearts - VIP Casino Tables
    {
      ink: "#281116", mid: "#6c1f27", tint: "#173d31", tint2: "#2c6150",
      accent: "#9b2b33", accent2: "#d8a852", wash: "#efe2c6",
      paper: "#f8eed9", paperDim: "#e1cea8",
      g1: "#704c24", g2: "#e8c47d", g3: "#a47a3d", g4: "#f2dba6", g5: "#684620"
    },
    // 2: Clubs - Paper Mill & Paper Rolls
    {
      ink: "#172426", mid: "#30484a", tint: "#3b5754", tint2: "#708881",
      accent: "#b88246", accent2: "#8c3b2e", wash: "#eee3ca",
      paper: "#f9f1de", paperDim: "#dfd0ac",
      g1: "#6b4d27", g2: "#d9b571", g3: "#97713a", g4: "#ead29c", g5: "#62441f"
    },
    // 3: Diamonds - Prison Bars & Time
    {
      ink: "#231a1c", mid: "#5c2326", tint: "#4a535a", tint2: "#7e868b",
      accent: "#99472f", accent2: "#c2944c", wash: "#ebe0c7",
      paper: "#f5ead2", paperDim: "#d9c8a7",
      g1: "#6a4b24", g2: "#d8b46f", g3: "#946f38", g4: "#e7ce97", g5: "#5f411d"
    }
  ];

  // Deterministic PRNG so redraws never flicker
  function mkRng(seed) {
    let s = (seed >>> 0) || 1;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function goldGrad(ctx, P, x0 = X0, y0 = Y0, x1 = X0 + W, y1 = Y0 + H) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, P.g1);
    g.addColorStop(0.26, P.g2);
    g.addColorStop(0.52, P.g3);
    g.addColorStop(0.78, P.g4);
    g.addColorStop(1, P.g5);
    return g;
  }

  function vGrad(ctx, y0, y1, stops) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    for (let i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]);
    return g;
  }

  function rGrad(ctx, cx, cy, r0, r1, stops) {
    const g = ctx.createRadialGradient(cx, cy, r0, cx, cy, r1);
    for (let i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]);
    return g;
  }

  // Vector suit symbols (independent of system fonts)
  function drawSuit(ctx, suit, cx, cy, r, fill, stroke, lw = 0) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    if (suit === 0) {
      // Classic engraved Spade with distinct rounded lower lobes and flared foot
      ctx.moveTo(0, -r * 1.02);
      ctx.bezierCurveTo(r * 0.42, -r * 0.46, r * 1.02, -r * 0.02, r * 0.84, r * 0.44);
      ctx.bezierCurveTo(r * 0.72, r * 0.72, r * 0.28, r * 0.72, r * 0.12, r * 0.42);
      ctx.quadraticCurveTo(r * 0.14, r * 0.78, r * 0.36, r * 0.96);
      ctx.lineTo(-r * 0.36, r * 0.96);
      ctx.quadraticCurveTo(-r * 0.14, r * 0.78, -r * 0.12, r * 0.42);
      ctx.bezierCurveTo(-r * 0.28, r * 0.72, -r * 0.72, r * 0.72, -r * 0.84, r * 0.44);
      ctx.bezierCurveTo(-r * 1.02, -r * 0.02, -r * 0.42, -r * 0.46, 0, -r * 1.02);
      ctx.closePath();
    } else if (suit === 1) {
      // Heart
      ctx.moveTo(0, r * 0.94);
      ctx.bezierCurveTo(-r * 0.98, r * 0.34, -r * 0.98, -r * 0.52, -r * 0.46, -r * 0.82);
      ctx.bezierCurveTo(-r * 0.14, -r * 0.98, 0, -r * 0.62, 0, -r * 0.44);
      ctx.bezierCurveTo(0, -r * 0.62, r * 0.14, -r * 0.98, r * 0.46, -r * 0.82);
      ctx.bezierCurveTo(r * 0.98, -r * 0.52, r * 0.98, r * 0.34, 0, r * 0.94);
      ctx.closePath();
    } else if (suit === 2) {
      // Club
      const cr = r * 0.39;
      ctx.arc(0, -r * 0.44, cr, 0, TAU);
      ctx.moveTo(r * 0.46 + cr, r * 0.12);
      ctx.arc(r * 0.46, r * 0.12, cr, 0, TAU);
      ctx.moveTo(-r * 0.46 + cr, r * 0.12);
      ctx.arc(-r * 0.46, r * 0.12, cr, 0, TAU);
      ctx.moveTo(-r * 0.09, r * 0.22);
      ctx.quadraticCurveTo(-r * 0.14, r * 0.74, -r * 0.36, r * 0.96);
      ctx.lineTo(r * 0.36, r * 0.96);
      ctx.quadraticCurveTo(r * 0.14, r * 0.74, r * 0.09, r * 0.22);
      ctx.closePath();
    } else {
      // Diamond (concave engraved diamond)
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(r * 0.34, -r * 0.32, r * 0.82, 0);
      ctx.quadraticCurveTo(r * 0.34, r * 0.32, 0, r);
      ctx.quadraticCurveTo(-r * 0.34, r * 0.32, -r * 0.82, 0);
      ctx.quadraticCurveTo(-r * 0.34, -r * 0.32, 0, -r);
      ctx.closePath();
    }
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke && lw > 0) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    ctx.restore();
  }

  // Fine copperplate hatching clipped to current clip region
  function hatchBox(ctx, x, y, w, h, angleDeg, step, color, lw = 0.55, alpha = 0.38) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate((angleDeg * Math.PI) / 180);
    const diag = Math.hypot(w, h) * 0.56;
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    for (let pos = -diag; pos <= diag; pos += step) {
      ctx.moveTo(-diag, pos);
      ctx.lineTo(diag, pos);
    }
    ctx.stroke();
    ctx.restore();
  }

  function crossHatch(ctx, x, y, w, h, a1, a2, step, color, lw = 0.5, alpha = 0.28) {
    hatchBox(ctx, x, y, w, h, a1, step, color, lw, alpha);
    hatchBox(ctx, x, y, w, h, a2, step * 1.15, color, lw, alpha * 0.78);
  }

  // Classic intaglio engraving sky: multi-stop wash + horizontal variable-spacing burin lines
  function skyPlate(ctx, x, y, w, h, stops, lineCol, alpha = 0.28, stepMin = 2.2, stepMax = 5.2) {
    ctx.save();
    ctx.fillStyle = vGrad(ctx, y, y + h, stops);
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = lineCol;
    ctx.lineWidth = 0.55;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    let yy = y + 1.5;
    while (yy < y + h) {
      const t = (yy - y) / h;
      ctx.moveTo(x, yy);
      ctx.lineTo(x + w, yy);
      yy += stepMin + (stepMax - stepMin) * t * t;
    }
    ctx.stroke();
    ctx.restore();
  }

  function sunburst(ctx, cx, cy, rIn, rOut, count, color, lw = 0.6, alpha = 0.45) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU;
      const r2 = i % 2 === 0 ? rOut : rIn + (rOut - rIn) * 0.72;
      ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
    }
    ctx.stroke();
    ctx.restore();
  }

  function stipple(ctx, cx, cy, rx, ry, count, color, rng, rMax = 0.85, alpha = 0.55) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    for (let i = 0; i < count; i++) {
      const a = rng() * TAU;
      const d = Math.sqrt(rng());
      const px = cx + Math.cos(a) * rx * d;
      const py = cy + Math.sin(a) * ry * d;
      const rad = 0.35 + rng() * (rMax - 0.35);
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // Draw a crisp crescent moon with engraved contour
  function crescentMoon(ctx, cx, cy, r, fill, shadowCol, tilt = -0.35) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI * 0.68, Math.PI * 0.68, false);
    ctx.arc(r * 0.46, 0, r * 0.84, Math.PI * 0.56, -Math.PI * 0.56, true);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = shadowCol;
    ctx.lineWidth = 0.65;
    ctx.stroke();
    ctx.restore();
  }

  function drawStar(ctx, cx, cy, r, fill, alpha = 0.9) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = fill;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rr = i % 2 === 0 ? r : r * 0.24;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function rainLines(ctx, x, y, w, h, count, angle, color, rng, alpha = 0.36) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.55;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    const dx = Math.sin(angle);
    const dy = Math.cos(angle);
    for (let i = 0; i < count; i++) {
      const sx = x + rng() * w;
      const sy = y + rng() * h;
      const len = 10 + rng() * 24;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + dx * len, sy + dy * len);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Helper to fill, optionally hatch inside, and stroke a custom path
  function engraveShape(ctx, buildPath, opts) {
    ctx.save();
    buildPath(ctx);
    if (opts.fill) {
      ctx.fillStyle = opts.fill;
      ctx.fill();
    }
    if (opts.hatch) {
      ctx.save();
      buildPath(ctx);
      ctx.clip();
      const hb = opts.hatch;
      hatchBox(ctx, hb.x ?? IX, hb.y ?? IY, hb.w ?? IW, hb.h ?? IH,
        hb.angle ?? 45, hb.step ?? 3.2, hb.color ?? "#121e28", hb.lw ?? 0.5, hb.alpha ?? 0.35);
      if (hb.cross) {
        hatchBox(ctx, hb.x ?? IX, hb.y ?? IY, hb.w ?? IW, hb.h ?? IH,
          (hb.angle ?? 45) + 90, (hb.step ?? 3.2) * 1.2, hb.color ?? "#121e28", hb.lw ?? 0.5, (hb.alpha ?? 0.35) * 0.7);
      }
      ctx.restore();
    }
    if (opts.stroke) {
      buildPath(ctx);
      ctx.strokeStyle = opts.stroke;
      ctx.lineWidth = opts.lw ?? 1.1;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke();
    }
    ctx.restore();
  }

  // Build varied inner plate aperture paths by rank
  function aperturePath(ctx, rank) {
    const x = IX, y = rank >= 10 ? IY + 10 : IY;
    const w = IW, h = rank >= 10 ? IH - 10 : IH;
    const r = x + w, b = y + h, cx = x + w / 2;
    ctx.beginPath();
    if (rank === 0) {
      // Grand arched cathedral oval cartouche for Aces
      ctx.moveTo(x, b - 18);
      ctx.lineTo(x, y + 66);
      ctx.quadraticCurveTo(x, y, cx, y);
      ctx.quadraticCurveTo(r, y, r, y + 66);
      ctx.lineTo(r, b - 18);
      ctx.quadraticCurveTo(r, b, r - 18, b);
      ctx.lineTo(x + 18, b);
      ctx.quadraticCurveTo(x, b, x, b - 18);
      ctx.closePath();
    } else if (rank === 1 || rank === 5 || rank === 9) {
      // Roman arch plate
      const ar = 48;
      ctx.moveTo(x, b);
      ctx.lineTo(x, y + ar);
      ctx.bezierCurveTo(x, y + 6, cx - 34, y, cx, y);
      ctx.bezierCurveTo(cx + 34, y, r, y + 6, r, y + ar);
      ctx.lineTo(r, b);
      ctx.closePath();
    } else if (rank === 2 || rank === 6) {
      // Beveled octagonal copperplate
      const c = 15;
      ctx.moveTo(x + c, y);
      ctx.lineTo(r - c, y);
      ctx.lineTo(r, y + c);
      ctx.lineTo(r, b - c);
      ctx.lineTo(r - c, b);
      ctx.lineTo(x + c, b);
      ctx.lineTo(x, b - c);
      ctx.lineTo(x, y + c);
      ctx.closePath();
    } else if (rank === 3 || rank === 7) {
      // Concave-notched antique ticket / bookplate
      const c = 12;
      ctx.moveTo(x + c, y);
      ctx.lineTo(r - c, y);
      ctx.arc(r, y, c, Math.PI, Math.PI * 0.5, true);
      ctx.lineTo(r, b - c);
      ctx.arc(r, b, c, -Math.PI * 0.5, Math.PI, true);
      ctx.lineTo(x + c, b);
      ctx.arc(x, b, c, 0, -Math.PI * 0.5, true);
      ctx.lineTo(x, y + c);
      ctx.arc(x, y, c, Math.PI * 0.5, 0, true);
      ctx.closePath();
    } else if (rank >= 10) {
      // Sovereign double-shoulder gothic niche for J/Q/K
      const sh = 24;
      ctx.moveTo(x, b);
      ctx.lineTo(x, y + sh);
      ctx.quadraticCurveTo(x + 16, y + sh, x + 22, y + 8);
      ctx.quadraticCurveTo(cx, y - 6, r - 22, y + 8);
      ctx.quadraticCurveTo(r - 16, y + sh, r, y + sh);
      ctx.lineTo(r, b);
      ctx.closePath();
    } else {
      // Classic rectangular plate with soft micro-bevel
      const c = 5;
      ctx.moveTo(x + c, y);
      ctx.lineTo(r - c, y);
      ctx.quadraticCurveTo(r, y, r, y + c);
      ctx.lineTo(r, b - c);
      ctx.quadraticCurveTo(r, b, r - c, b);
      ctx.lineTo(x + c, b);
      ctx.quadraticCurveTo(x, b, x, b - c);
      ctx.lineTo(x, y + c);
      ctx.quadraticCurveTo(x, y, x + c, y);
      ctx.closePath();
    }
  }

  function drawCornerOrnament(ctx, suit, x, y, sx, sy, P, gilt) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    ctx.strokeStyle = gilt;
    ctx.fillStyle = P.ink;
    ctx.lineWidth = 0.85;
    if (suit === 0) {
      // Architectural lantern bracket + tiny star
      ctx.beginPath();
      ctx.moveTo(0, 14); ctx.lineTo(0, 0); ctx.lineTo(14, 0);
      ctx.moveTo(3, 10); ctx.quadraticCurveTo(3, 3, 10, 3);
      ctx.stroke();
      drawStar(ctx, 5.5, 5.5, 2.6, P.g2, 0.9);
    } else if (suit === 1) {
      // Baroque casino filigree scroll
      ctx.beginPath();
      ctx.moveTo(0, 15); ctx.bezierCurveTo(0, 4, 4, 0, 15, 0);
      ctx.moveTo(2, 11); ctx.bezierCurveTo(8, 11, 11, 8, 11, 2);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(4.5, 4.5, 1.5, 0, TAU); ctx.fillStyle = P.accent; ctx.fill();
    } else if (suit === 2) {
      // Brass mill corner plate + rivet
      ctx.beginPath();
      ctx.moveTo(0, 12); ctx.lineTo(0, 0); ctx.lineTo(12, 0);
      ctx.lineTo(12, 4); ctx.lineTo(4, 4); ctx.lineTo(4, 12); ctx.closePath();
      ctx.fillStyle = P.g3; ctx.globalAlpha = 0.25; ctx.fill();
      ctx.globalAlpha = 1; ctx.stroke();
      ctx.beginPath(); ctx.arc(2.5, 2.5, 1.2, 0, TAU); ctx.fillStyle = P.ink; ctx.fill();
    } else {
      // Iron diamond trellis corner
      ctx.beginPath();
      ctx.moveTo(0, 13); ctx.lineTo(0, 0); ctx.lineTo(13, 0);
      ctx.moveTo(0, 7); ctx.lineTo(7, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(5, 2.5); ctx.lineTo(7.5, 5); ctx.lineTo(5, 7.5); ctx.lineTo(2.5, 5); ctx.closePath();
      ctx.fillStyle = P.accent; ctx.fill();
    }
    ctx.restore();
  }

  function drawFrameBase(ctx, suit, rank, P) {
    const gilt = goldGrad(ctx, P);
    // Subtle aged parchment backing inside the center box
    ctx.fillStyle = vGrad(ctx, Y0, Y0 + H, [0, "#fbf3df", 0.55, "#f3e5c7", 1, "#e5d1ad"]);
    ctx.fillRect(X0 + 1, Y0 + 1, W - 2, H - 2);

    // Outer engraved double rules
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 1.1;
    ctx.strokeRect(X0 + 2.5, Y0 + 2.5, W - 5, H - 5);

    ctx.strokeStyle = gilt;
    ctx.lineWidth = 1.7;
    ctx.strokeRect(X0 + 5.5, Y0 + 5.5, W - 11, H - 11);

    ctx.strokeStyle = P.ink;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 0.55;
    ctx.strokeRect(X0 + 8.5, Y0 + 8.5, W - 17, H - 17);
    ctx.globalAlpha = 1;

    // Fine border micro-beads along vertical edges for courts & Aces
    if (rank === 0 || rank >= 10) {
      ctx.fillStyle = gilt;
      for (let yy = Y0 + 26; yy <= Y0 + H - 34; yy += 11) {
        ctx.beginPath();
        ctx.arc(X0 + 7, yy, 0.9, 0, TAU);
        ctx.arc(X0 + W - 7, yy, 0.9, 0, TAU);
        ctx.fill();
      }
    }

    // Suit corner ornaments
    drawCornerOrnament(ctx, suit, X0 + 9, Y0 + 9, 1, 1, P, gilt);
    drawCornerOrnament(ctx, suit, X0 + W - 9, Y0 + 9, -1, 1, P, gilt);
    drawCornerOrnament(ctx, suit, X0 + 9, Y0 + H - 9, 1, -1, P, gilt);
    drawCornerOrnament(ctx, suit, X0 + W - 9, Y0 + H - 9, -1, -1, P, gilt);

    // Top crown/monogram header for Court cards (J, Q, K)
    if (rank >= 10) {
      const label = ["J", "Q", "K"][rank - 10];
      ctx.save();
      ctx.translate(CX, Y0 + 16);
      // Small crown or crest wings
      ctx.strokeStyle = gilt;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-42, 0); ctx.lineTo(-14, 0);
      ctx.moveTo(14, 0); ctx.lineTo(42, 0);
      ctx.stroke();
      // Central lozenge medallion
      ctx.fillStyle = P.ink;
      ctx.beginPath();
      ctx.moveTo(0, -8); ctx.lineTo(12, 0); ctx.lineTo(0, 8); ctx.lineTo(-12, 0); ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = gilt;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.fillStyle = P.g4;
      ctx.font = "bold 9.5px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, 0, 0.5);
      ctx.restore();
    } else if (rank === 0) {
      // Ace crest dot & fine wreath arc at top
      ctx.save();
      ctx.strokeStyle = gilt;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(CX - 34, Y0 + 12); ctx.quadraticCurveTo(CX, Y0 + 6, CX + 34, Y0 + 12);
      ctx.stroke();
      drawStar(ctx, CX, Y0 + 11, 3.2, P.g2, 0.95);
      ctx.restore();
    }
  }

  function drawFrameOverlay(ctx, suit, rank, P, title) {
    const gilt = goldGrad(ctx, P);

    // Crisp double rim around aperture
    ctx.save();
    aperturePath(ctx, rank);
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.strokeStyle = gilt;
    ctx.lineWidth = 0.75;
    ctx.stroke();
    ctx.restore();

    // Bottom engraved title cartouche (y = 344..364)
    const ty = 344, th = 20, tx = 63, tw = 174;
    ctx.save();
    ctx.fillStyle = "#f4e6c9";
    ctx.fillRect(tx, ty, tw, th);
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 0.9;
    ctx.strokeRect(tx, ty, tw, th);
    ctx.strokeStyle = gilt;
    ctx.lineWidth = 0.7;
    ctx.strokeRect(tx + 2, ty + 2, tw - 4, th - 4);

    // Tiny flanking suit glyphs inside cartouche
    const sc = suit % 2 ? P.accent : P.ink;
    drawSuit(ctx, suit, tx + 11, ty + th / 2, 4.3, sc);
    drawSuit(ctx, suit, tx + tw - 11, ty + th / 2, 4.3, sc);

    // Subtle hairline dividers
    ctx.strokeStyle = gilt;
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(tx + 19, ty + 4); ctx.lineTo(tx + 19, ty + th - 4);
    ctx.moveTo(tx + tw - 19, ty + 4); ctx.lineTo(tx + tw - 19, ty + th - 4);
    ctx.stroke();

    // Engraved Chinese title
    ctx.fillStyle = P.ink;
    ctx.font = '600 10.5px "Noto Serif SC","Songti SC","STSong","SimSun",Georgia,serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, CX, ty + th / 2 + 0.5);
    ctx.restore();
  }

  // ============================================================================
  // SUIT 0: SPADES (黑桃) — 东京夜景 (Tokyo Nightscapes)
  // ============================================================================
  const SPADES = [
    // A: 东京赤塔夜幕
    {
      title: "东京塔",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, IH, [0, "#0d1822", 0.52, "#1c3345", 0.85, "#425f70", 1, "#c79a5b"], P.ink, 0.34, 2.0, 4.5);
        sunburst(ctx, ICX, 148, 12, 130, 48, P.g4, 0.55, 0.28);
        crescentMoon(ctx, 196, 108, 14, P.paper, P.ink, -0.4);
        for (let i = 0; i < 18; i++) drawStar(ctx, IX + 12 + rng() * (IW - 24), IY + 14 + rng() * 95, 1.2 + rng() * 1.8, P.g4, 0.7);

        // Engraved cloud bands
        for (const [cy, w, d] of [[156, 62, 1], [174, 52, -1], [218, 70, 1]]) {
          ctx.save();
          ctx.fillStyle = P.paper;
          ctx.globalAlpha = 0.22;
          ctx.beginPath();
          ctx.ellipse(ICX + d * 42, cy, w, 9, 0, 0, TAU);
          ctx.fill();
          ctx.restore();
        }

        // Distant Tokyo skyline
        ctx.fillStyle = "#111e28";
        const bldgs = [[63, 276, 18], [80, 260, 14], [93, 272, 16], [190, 264, 15], [204, 250, 17], [220, 270, 18]];
        for (const [bx, by, bw] of bldgs) {
          ctx.fillRect(bx, by, bw, 342 - by);
          ctx.fillStyle = P.accent;
          for (let wy = by + 5; wy < 328; wy += 6) {
            for (let wx = bx + 3; wx < bx + bw - 3; wx += 4) {
              if (rng() > 0.45) ctx.fillRect(wx, wy, 1.8, 2.6);
            }
          }
          ctx.fillStyle = "#111e28";
        }

        // Tokyo Tower silhouette & lattice
        const tx = ICX, topY = 82, baseY = 330;
        // Antenna
        ctx.strokeStyle = P.paper;
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(tx, topY); ctx.lineTo(tx, topY + 26); ctx.stroke();
        drawStar(ctx, tx, topY, 4.5, P.g4, 0.95);

        // Red-white banded tower body
        const bands = [
          [108, 134, P.accent2], [134, 158, P.paper], [158, 186, P.accent2],
          [186, 212, P.paper], [212, 246, P.accent2], [246, 278, P.paper], [278, 330, P.accent2]
        ];
        const halfW = y => {
          const t = (y - 108) / (baseY - 108);
          return 3.5 + 38 * Math.pow(t, 1.78);
        };
        for (const [y1, y2, col] of bands) {
          const w1 = halfW(y1), w2 = halfW(y2);
          engraveShape(ctx, c => {
            c.beginPath();
            c.moveTo(tx - w1, y1); c.lineTo(tx + w1, y1);
            c.lineTo(tx + w2, y2); c.lineTo(tx - w2, y2);
            c.closePath();
          }, { fill: col, stroke: P.ink, lw: 0.9, hatch: { x: tx - 45, y: y1, w: 90, h: y2 - y1, angle: 45, step: 3.4, color: P.ink, alpha: 0.28 } });
        }

        // Arched base cutout
        ctx.fillStyle = "#162634";
        ctx.beginPath();
        ctx.moveTo(tx - 24, baseY + 2);
        ctx.quadraticCurveTo(tx, baseY - 46, tx + 24, baseY + 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1.2; ctx.stroke();

        // Cross-bracing lattice
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 0.7;
        for (let yy = 114; yy < 300; yy += 12) {
          const y2 = Math.min(315, yy + 12);
          const w1 = halfW(yy), w2 = halfW(y2);
          ctx.beginPath();
          ctx.moveTo(tx - w1, yy); ctx.lineTo(tx + w2, y2);
          ctx.moveTo(tx + w1, yy); ctx.lineTo(tx - w2, y2);
          ctx.stroke();
        }

        // Main & top observation decks
        for (const [dy, dw, dh] of [[152, 13, 8], [220, 26, 13]]) {
          ctx.fillStyle = P.ink;
          ctx.fillRect(tx - dw, dy, dw * 2, dh);
          ctx.strokeStyle = gilt;
          ctx.lineWidth = 1;
          ctx.strokeRect(tx - dw, dy, dw * 2, dh);
          ctx.fillStyle = P.accent;
          for (let wx = tx - dw + 3; wx < tx + dw - 3; wx += 4.2) {
            ctx.fillRect(wx, dy + 3, 2.2, dh - 6);
          }
        }

        // Ceremonial gilded Spade base wreath
        drawSuit(ctx, 0, tx, 315, 11, P.ink, gilt, 1.1);
      }
    },
    // 2: 银座霓虹雨巷
    {
      title: "雨夜银座",
      draw(ctx, P, rng) {
        skyPlate(ctx, IX, IY, IW, 166, [0, "#0d1822", 0.65, "#1f3546", 1, "#3b5669"], P.ink, 0.34);
        // Distant misty Ginza street haze at vanishing point
        ctx.fillStyle = rGrad(ctx, ICX, 214, 2, 42, [0, "#d69a4555", 0.55, "#425f7233", 1, "#18283500"]);
        ctx.beginPath(); ctx.arc(ICX, 214, 42, 0, TAU); ctx.fill();
        // Perspective wet street floor
        ctx.fillStyle = vGrad(ctx, 224, IY + IH, [0, "#1c2d3a", 0.5, "#13202b", 1, "#0b141c"]);
        ctx.fillRect(IX, 224, IW, IY + IH - 224);

        // Left & right Ginza facades receding to vanishing point (150, 226)
        const vpX = 150, vpY = 224;
        for (const side of [-1, 1]) {
          engraveShape(ctx, c => {
            c.beginPath();
            c.moveTo(side < 0 ? IX : IX + IW, IY + 12);
            c.lineTo(vpX + side * 20, 152);
            c.lineTo(vpX + side * 20, vpY);
            c.lineTo(side < 0 ? IX : IX + IW, 316);
            c.closePath();
          }, { fill: side < 0 ? "#182835" : "#1d2f3e", stroke: P.ink, lw: 1.1, hatch: { angle: side < 0 ? 22 : -22, step: 3.4, color: P.ink, alpha: 0.42 } });

          // Protruding vertical neon/bar signs
          const signs = [
            [0.14, 14, 38, P.accent],
            [0.38, 11, 30, P.accent2],
            [0.62, 8.5, 22, P.paper],
            [0.80, 6, 16, P.accent]
          ];
          for (const [t, sw, sh, col] of signs) {
            const bx = (side < 0 ? IX + 8 : IX + IW - 8) + (vpX + side * 16 - (side < 0 ? IX + 8 : IX + IW - 8)) * t;
            const by = 110 + t * 52;
            const sx = side < 0 ? bx : bx - sw;
            // Glow halo
            ctx.fillStyle = rGrad(ctx, sx + sw / 2, by + sh / 2, 1, sh * 0.85, [0, col + "66", 1, col + "00"]);
            ctx.beginPath(); ctx.arc(sx + sw / 2, by + sh / 2, sh * 0.85, 0, TAU); ctx.fill();
            // Sign box
            ctx.fillStyle = col;
            ctx.fillRect(sx, by, sw, sh);
            ctx.strokeStyle = P.ink;
            ctx.lineWidth = 0.85;
            ctx.strokeRect(sx, by, sw, sh);
            // Horizontal calligraphy strokes inside sign
            ctx.strokeStyle = P.ink;
            ctx.lineWidth = 0.7;
            for (let ky = by + 5; ky < by + sh - 4; ky += 5.5) {
              ctx.beginPath(); ctx.moveTo(sx + 2.5, ky); ctx.lineTo(sx + sw - 2.5, ky); ctx.stroke();
            }
          }
        }

        // Cobblestone perspective & golden puddle reflections
        ctx.strokeStyle = P.tint2;
        ctx.globalAlpha = 0.4;
        ctx.lineWidth = 0.6;
        for (let y = 232; y < IY + IH; y += 6 + (y - 230) * 0.08) {
          ctx.beginPath(); ctx.moveTo(IX, y); ctx.lineTo(IX + IW, y); ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Rippling lantern reflections in wet street
        for (let i = 0; i < 22; i++) {
          const ry = 232 + i * 4.8;
          const spread = 8 + i * 1.9;
          ctx.strokeStyle = i % 3 === 0 ? P.accent2 : P.accent;
          ctx.globalAlpha = 0.48 - i * 0.014;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(ICX - spread + rng() * 10, ry);
          ctx.lineTo(ICX + spread - rng() * 10, ry);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Lone silhouetted umbrella figure walking down Ginza alley
        ctx.fillStyle = P.ink;
        ctx.beginPath();
        ctx.arc(ICX, 242, 13, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = P.g2; ctx.lineWidth = 0.75; ctx.stroke();
        ctx.fillStyle = P.ink;
        ctx.fillRect(ICX - 4, 242, 8, 22);
        ctx.fillRect(ICX - 3, 264, 2.5, 9);
        ctx.fillRect(ICX + 0.8, 264, 2.5, 9);

        rainLines(ctx, IX, IY, IW, IH, 65, -0.14, P.paper, rng, 0.34);
      }
    },
    // 3: 新桥京味暖帘
    {
      title: "新桥暖帘",
      draw(ctx, P, rng) {
        skyPlate(ctx, IX, IY, IW, 72, [0, "#12202b", 1, "#263f52"], P.ink, 0.3);
        // Wooden ryotei exterior wall
        ctx.fillStyle = "#221d1a";
        ctx.fillRect(IX, 118, IW, 222);
        hatchBox(ctx, IX, 118, IW, 222, 90, 4.5, P.ink, 0.65, 0.42);

        // Warm interior golden doorway glow
        ctx.fillStyle = rGrad(ctx, ICX, 232, 6, 78, [0, "#f8dca0", 0.45, "#d6943f", 0.85, "#4c2c18", 1, "#1a1412"]);
        ctx.fillRect(92, 152, 116, 152);

        // Shoji sliding wooden lattice inside doorway
        ctx.strokeStyle = "#3a2518";
        ctx.lineWidth = 1.1;
        for (let x = 100; x <= 200; x += 12) {
          ctx.beginPath(); ctx.moveTo(x, 154); ctx.lineTo(x, 304); ctx.stroke();
        }
        for (let y = 160; y <= 300; y += 16) {
          ctx.beginPath(); ctx.moveTo(92, y); ctx.lineTo(208, y); ctx.stroke();
        }

        // Tiled overhanging eaves (kawara)
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(IX - 4, 138);
          c.lineTo(IX + 18, 96);
          c.lineTo(IX + IW - 18, 96);
          c.lineTo(IX + IW + 4, 138);
          c.closePath();
        }, { fill: "#1d2e3a", stroke: P.ink, lw: 1.2, hatch: { angle: 0, step: 4.5, color: P.ink, alpha: 0.45 } });
        // Roof tile scallops
        ctx.strokeStyle = P.g3;
        ctx.lineWidth = 0.85;
        for (let tx = IX + 8; tx < IX + IW - 6; tx += 11) {
          ctx.beginPath(); ctx.arc(tx, 138, 5.2, 0, Math.PI); ctx.stroke();
        }

        // Split indigo Noren curtain (3 panels)
        const panels = [96, 133, 170];
        ctx.strokeStyle = P.g2;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(90, 150); ctx.lineTo(210, 150); ctx.stroke();
        for (let i = 0; i < 3; i++) {
          const px = panels[i];
          engraveShape(ctx, c => {
            c.beginPath();
            c.moveTo(px, 150);
            c.lineTo(px + 34, 150);
            c.lineTo(px + 33, 224 + (i === 1 ? 4 : 0));
            c.lineTo(px + 1, 224 + (i === 1 ? 4 : 0));
            c.closePath();
          }, { fill: "#182c3d", stroke: P.ink, lw: 1, hatch: { angle: 45, step: 3.5, color: P.ink, alpha: 0.35 } });
          // White Kamon crest circle on center panel
          if (i === 1) {
            ctx.strokeStyle = P.paper;
            ctx.lineWidth = 1.1;
            ctx.beginPath(); ctx.arc(px + 17, 187, 10, 0, TAU); ctx.stroke();
            drawSuit(ctx, 0, px + 17, 187, 5.5, P.paper);
          }
        }

        // Glowing cylindrical paper lantern on left
        ctx.fillStyle = rGrad(ctx, 80, 188, 2, 26, [0, "#fff2c6", 0.55, "#dca048aa", 1, "#dca04800"]);
        ctx.beginPath(); ctx.arc(80, 188, 26, 0, TAU); ctx.fill();
        engraveShape(ctx, c => {
          c.beginPath();
          c.ellipse(80, 188, 9.5, 16, 0, 0, TAU);
        }, { fill: "#f6deb0", stroke: P.ink, lw: 0.95 });
        ctx.fillStyle = P.ink;
        ctx.fillRect(74, 170, 12, 3.5);
        ctx.fillRect(74, 203, 12, 3.5);
        ctx.strokeStyle = P.accent2; ctx.lineWidth = 0.6;
        for (let ly = 178; ly <= 198; ly += 5) {
          ctx.beginPath(); ctx.moveTo(71, ly); ctx.lineTo(89, ly); ctx.stroke();
        }

        // Stone threshold & wet granite step + bamboo leaves at right
        ctx.fillStyle = "#2b3942";
        ctx.fillRect(IX, 304, IW, 36);
        hatchBox(ctx, IX, 304, IW, 36, 0, 3.5, P.ink, 0.6, 0.35);
        ctx.fillStyle = P.paperDim;
        ctx.fillRect(94, 304, 112, 10);
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9; ctx.strokeRect(94, 304, 112, 10);

        // Bamboo stalk & leaves right edge
        ctx.strokeStyle = P.g2; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(222, 338); ctx.lineTo(225, 160); ctx.stroke();
        ctx.fillStyle = "#2b4a42";
        for (const [lx, ly, a] of [[224, 210, -0.5], [223, 218, -0.9], [225, 250, -0.4], [222, 258, -1.1]]) {
          ctx.save(); ctx.translate(lx, ly); ctx.rotate(a);
          ctx.beginPath(); ctx.ellipse(-10, 0, 10, 2.5, 0, 0, TAU); ctx.fill();
          ctx.restore();
        }
        stipple(ctx, ICX, 275, 45, 24, 35, P.g4, rng, 0.7, 0.35);
      }
    },
    // 4: 东大赤门银杏
    {
      title: "东大赤门",
      draw(ctx, P, rng) {
        skyPlate(ctx, IX, IY, IW, 195, [0, "#101d28", 0.55, "#233c4f", 1, "#577382"], P.ink, 0.3);
        crescentMoon(ctx, 102, 104, 15, P.paper, P.ink, -0.35);
        for (let i = 0; i < 14; i++) drawStar(ctx, IX + 15 + rng() * (IW - 30), IY + 15 + rng() * 80, 1.3 + rng() * 1.4, P.g4, 0.72);

        // Ground courtyard
        ctx.fillStyle = vGrad(ctx, 252, IY + IH, [0, "#2b3740", 1, "#121b22"]);
        ctx.fillRect(IX, 252, IW, IY + IH - 252);
        hatchBox(ctx, IX, 252, IW, IY + IH - 252, 0, 4, P.ink, 0.55, 0.35);

        // Akamon (Red Gate) main roof
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(82, 194);
          c.quadraticCurveTo(100, 180, 114, 158);
          c.lineTo(186, 158);
          c.quadraticCurveTo(200, 180, 218, 194);
          c.closePath();
        }, { fill: "#1b2b36", stroke: P.ink, lw: 1.2, hatch: { angle: 90, step: 3.5, color: P.ink, alpha: 0.45 } });
        // Roof ridge ornament
        ctx.fillStyle = P.g2;
        ctx.fillRect(112, 155, 76, 4);

        // Vermilion gate pillars & beam (Akamon red)
        ctx.fillStyle = P.accent2;
        ctx.fillRect(104, 194, 92, 12);
        ctx.fillRect(110, 206, 11, 56);
        ctx.fillRect(179, 206, 11, 56);
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1;
        ctx.strokeRect(104, 194, 92, 12);
        ctx.strokeRect(110, 206, 11, 56);
        ctx.strokeRect(179, 206, 11, 56);

        // Open gate dark archway + inner glow
        ctx.fillStyle = rGrad(ctx, ICX, 240, 2, 34, [0, "#d8a454", 0.5, "#3a2e2b", 1, "#121a22"]);
        ctx.fillRect(121, 206, 58, 56);

        // Flanking guardhouses (Bansho)
        for (const [bx, w] of [[68, 36], [196, 36]]) {
          ctx.fillStyle = "#1f303c";
          ctx.beginPath();
          ctx.moveTo(bx - 4, 224); ctx.lineTo(bx + 6, 208); ctx.lineTo(bx + w - 6, 208); ctx.lineTo(bx + w + 4, 224);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = P.accent2;
          ctx.fillRect(bx, 224, w, 38);
          ctx.strokeStyle = P.ink; ctx.strokeRect(bx, 224, w, 38);
          // Wooden grid window
          ctx.fillStyle = P.ink;
          ctx.fillRect(bx + 7, 232, w - 14, 14);
        }

        // Ginkgo fan-leaves drifting across the gate in muted gold
        function ginkgo(cx, cy, s, rot) {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(rot);
          ctx.fillStyle = P.g2;
          ctx.strokeStyle = P.ink;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(0, s * 0.7);
          ctx.lineTo(0, 0);
          ctx.bezierCurveTo(-s * 0.9, -s * 0.2, -s, -s * 0.95, -s * 0.12, -s * 0.95);
          ctx.lineTo(0, -s * 0.55);
          ctx.lineTo(s * 0.12, -s * 0.95);
          ctx.bezierCurveTo(s, -s * 0.95, s * 0.9, -s * 0.2, 0, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        const leaves = [
          [88, 134, 9, 0.4], [148, 124, 11, -0.3], [206, 142, 10, 0.8],
          [125, 178, 8, -0.7], [176, 218, 9, 0.5], [96, 286, 11, 1.1],
          [156, 294, 12, -0.4], [202, 312, 9, 0.2], [118, 322, 8, -0.9]
        ];
        for (const [lx, ly, ls, lr] of leaves) ginkgo(lx, ly, ls, lr);
      }
    },
    // 5: 六三五号夜驰
    {
      title: "夜车",
      draw(ctx, P, rng) {
        skyPlate(ctx, IX, IY, IW, 165, [0, "#0c1721", 0.65, "#1f3547", 1, "#3d596b"], P.ink, 0.34);
        // Distant city skyline & suspension bridge cables
        ctx.strokeStyle = P.g3; ctx.lineWidth = 0.6; ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(74, 152); ctx.lineTo(74, 210);
        ctx.moveTo(212, 160); ctx.lineTo(212, 210);
        ctx.moveTo(IX, 198); ctx.quadraticCurveTo(74, 152, 144, 198);
        ctx.quadraticCurveTo(212, 160, IX + IW, 196);
        ctx.stroke();
        ctx.globalAlpha = 1;

        ctx.fillStyle = "#121f29";
        for (let bx = IX; bx < IX + IW; bx += 13) {
          const bh = 18 + (rng() * 34) | 0;
          ctx.fillRect(bx, 224 - bh, 11, bh);
        }

        // Elevated Shuto Expressway concrete deck
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(IX, 232); c.lineTo(IX + IW, 218);
          c.lineTo(IX + IW, 340); c.lineTo(IX, 340);
          c.closePath();
        }, { fill: "#1b2833", stroke: P.ink, lw: 1.1, hatch: { angle: -8, step: 5, color: P.ink, alpha: 0.42 } });

        // Guardrail & sodium streetlamps
        ctx.strokeStyle = P.g2; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(IX, 236); ctx.lineTo(IX + IW, 222); ctx.stroke();
        for (const [lx, ly] of [[86, 178], [148, 170], [208, 164]]) {
          ctx.strokeStyle = P.ink; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(lx, ly + 56); ctx.lineTo(lx, ly); ctx.lineTo(lx + 10, ly - 3); ctx.stroke();
          ctx.fillStyle = rGrad(ctx, lx + 10, ly - 3, 1, 18, [0, "#fff0be", 0.4, "#d69a4588", 1, "#d69a4500"]);
          ctx.beginPath(); ctx.arc(lx + 10, ly - 3, 18, 0, TAU); ctx.fill();
        }

        // Golden headlight beams slicing road ahead (leftward)
        ctx.save();
        ctx.fillStyle = vGrad(ctx, 250, 315, [0, "#f5d78c88", 1, "#f5d78c08"]);
        ctx.beginPath();
        ctx.moveTo(106, 266); ctx.lineTo(IX, 256); ctx.lineTo(IX, 312); ctx.lineTo(106, 282);
        ctx.closePath(); ctx.fill();
        ctx.restore();

        // Vintage BMW 635CSi shark-nose coupe profile
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(102, 278); // front chin
          c.lineTo(100, 264); // shark nose slant
          c.lineTo(106, 256); // hood front
          c.lineTo(142, 252); // long hood
          c.lineTo(158, 234); // A-pillar
          c.lineTo(194, 233); // coupe roof
          c.lineTo(212, 250); // C-pillar Hofmeister kink
          c.lineTo(226, 254); // trunk
          c.lineTo(228, 274); // rear bumper
          c.lineTo(102, 278);
          c.closePath();
        }, { fill: "#2a4152", stroke: P.ink, lw: 1.2, hatch: { angle: 12, step: 3.2, color: P.ink, alpha: 0.3 } });

        // Side greenhouse windows
        ctx.fillStyle = P.paper;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.moveTo(146, 252); ctx.lineTo(160, 237); ctx.lineTo(191, 236); ctx.lineTo(205, 250);
        ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(176, 236); ctx.lineTo(174, 251); ctx.stroke();

        // Chrome beltline trim & dual headlights
        ctx.strokeStyle = P.g4; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(102, 263); ctx.lineTo(226, 260); ctx.stroke();
        ctx.fillStyle = "#fff4c9";
        ctx.beginPath(); ctx.arc(103, 262, 3, 0, TAU); ctx.fill();
        ctx.fillStyle = P.accent2;
        ctx.fillRect(223, 256, 4, 6);

        // Alloy spoked wheels
        for (const wx of [125, 200]) {
          ctx.fillStyle = P.ink;
          ctx.beginPath(); ctx.arc(wx, 278, 12.5, 0, TAU); ctx.fill();
          ctx.fillStyle = P.g2;
          ctx.beginPath(); ctx.arc(wx, 278, 7.5, 0, TAU); ctx.fill();
          ctx.strokeStyle = P.ink; ctx.lineWidth = 0.75;
          for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI) / 3;
            ctx.beginPath();
            ctx.moveTo(wx - Math.cos(a) * 7, 278 - Math.sin(a) * 7);
            ctx.lineTo(wx + Math.cos(a) * 7, 278 + Math.sin(a) * 7);
            ctx.stroke();
          }
        }

        // Speed lines & rain
        ctx.strokeStyle = P.paper; ctx.globalAlpha = 0.35; ctx.lineWidth = 0.7;
        for (let i = 0; i < 7; i++) {
          const sy = 296 + i * 6;
          ctx.beginPath(); ctx.moveTo(74 + rng() * 30, sy); ctx.lineTo(225, sy - 6); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        rainLines(ctx, IX, IY, IW, 165, 38, -0.25, P.paper, rng, 0.25);
      }
    },
    // 6: 满钻金表典当
    {
      title: "典当金表",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        // Dark velvet pawnshop counter
        ctx.fillStyle = vGrad(ctx, IY, IY + IH, [0, "#121d26", 0.5, "#1d2d3b", 1, "#0d161e"]);
        ctx.fillRect(IX, IY, IW, IH);
        crossHatch(ctx, IX, IY, IW, IH, 35, -35, 5.5, P.ink, 0.5, 0.34);

        // Hanging antique pawn balance scale at top
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(ICX, IY + 8); ctx.lineTo(ICX, 114);
        ctx.moveTo(100, 114); ctx.lineTo(200, 114);
        ctx.stroke();
        for (const sx of [100, 200]) {
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.moveTo(sx, 114); ctx.lineTo(sx - 15, 146);
          ctx.moveTo(sx, 114); ctx.lineTo(sx + 15, 146);
          ctx.stroke();
          ctx.fillStyle = gilt;
          ctx.beginPath();
          ctx.arc(sx, 146, 16, 0, Math.PI);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = P.ink; ctx.lineWidth = 0.8; ctx.stroke();
        }

        // Velvet tray holding 10 gold watches (2 curved rows of 5)
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(74, 174); c.lineTo(226, 174);
          c.lineTo(232, 326); c.lineTo(68, 326);
          c.closePath();
        }, { fill: "#281820", stroke: gilt, lw: 1.5, hatch: { angle: 45, step: 4.5, color: P.ink, alpha: 0.35 } });

        // Draw 10 golden Rolex watches with fluted bezels & diamond glints
        const positions = [];
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 5; c++) {
            positions.push([90 + c * 30, 212 + r * 66]);
          }
        }
        for (let i = 0; i < 10; i++) {
          const [wx, wy] = positions[i];
          // Gold bracelet straps
          ctx.fillStyle = P.g3;
          ctx.fillRect(wx - 6.5, wy - 22, 13, 44);
          ctx.strokeStyle = P.ink; ctx.lineWidth = 0.65;
          for (let ly = wy - 20; ly <= wy + 20; ly += 4) {
            ctx.beginPath(); ctx.moveTo(wx - 6.5, ly); ctx.lineTo(wx + 6.5, ly); ctx.stroke();
          }
          // Fluted gold bezel
          ctx.fillStyle = gilt;
          ctx.beginPath(); ctx.arc(wx, wy, 11.5, 0, TAU); ctx.fill();
          ctx.strokeStyle = P.ink; ctx.lineWidth = 0.85; ctx.stroke();
          // Dial
          ctx.fillStyle = i % 2 === 0 ? "#182936" : "#f4e6c6";
          ctx.beginPath(); ctx.arc(wx, wy, 8.2, 0, TAU); ctx.fill();
          // Diamond hour glints
          ctx.fillStyle = P.g4;
          for (let h = 0; h < 12; h += 3) {
            const a = (h / 12) * TAU;
            ctx.beginPath(); ctx.arc(wx + Math.cos(a) * 6.2, wy + Math.sin(a) * 6.2, 0.9, 0, TAU); ctx.fill();
          }
          // Hands
          ctx.strokeStyle = i % 2 === 0 ? P.g4 : P.ink;
          ctx.lineWidth = 0.85;
          const a1 = -1.1 + i * 0.45, a2 = 0.7 - i * 0.3;
          ctx.beginPath();
          ctx.moveTo(wx, wy); ctx.lineTo(wx + Math.cos(a1) * 5.2, wy + Math.sin(a1) * 5.2);
          ctx.moveTo(wx, wy); ctx.lineTo(wx + Math.cos(a2) * 3.8, wy + Math.sin(a2) * 3.8);
          ctx.stroke();
          if (i === 2 || i === 7) drawStar(ctx, wx + 7, wy - 7, 4.2, P.g4, 0.95);
        }

        // Brass jeweler's loupe at lower right
        ctx.save();
        ctx.translate(202, 304);
        ctx.fillStyle = gilt;
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = "#c9dce688";
        ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, TAU); ctx.fill();
        ctx.restore();
        stipple(ctx, ICX, 245, 72, 62, 40, P.g4, rng, 0.7, 0.3);
      }
    },
    // 7: 黑卡废铁暗影
    {
      title: "黑卡",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, IH, [0, "#101b24", 0.6, "#1f303d", 1, "#13171b"], P.ink, 0.32);

        // Bar top horizon
        ctx.fillStyle = "#261d19";
        ctx.fillRect(IX, 232, IW, 108);
        hatchBox(ctx, IX, 232, IW, 108, 0, 3.8, P.ink, 0.6, 0.4);

        // Curling cigar smoke rising into the night
        ctx.save();
        ctx.strokeStyle = P.paper;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 2.2;
        for (let s = 0; s < 3; s++) {
          ctx.beginPath();
          ctx.moveTo(192 + s * 4, 218);
          ctx.bezierCurveTo(172 + s * 10, 180, 224 - s * 8, 136, 186 + s * 9, 82);
          ctx.stroke();
        }
        ctx.restore();

        // Crystal whisky rocks glass in background right
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(176, 174); c.lineTo(220, 174);
          c.lineTo(215, 242); c.lineTo(181, 242);
          c.closePath();
        }, { fill: "#283a47", stroke: P.paperDim, lw: 1 });
        // Amber liquor inside
        ctx.fillStyle = vGrad(ctx, 202, 238, [0, "#d89b42", 1, "#7c471b"]);
        ctx.fillRect(181, 206, 34, 30);
        // Faceted ice cube
        ctx.fillStyle = P.paper; ctx.globalAlpha = 0.42;
        ctx.fillRect(189, 202, 16, 15);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.8; ctx.strokeRect(189, 202, 16, 15);

        // Tilted Amex Centurion Titanium Black Card foreground hero
        ctx.save();
        ctx.translate(142, 248);
        ctx.rotate(-0.26);
        // Drop shadow
        ctx.fillStyle = "#080d12aa";
        ctx.fillRect(-56, -34, 120, 74);
        // Titanium black body
        engraveShape(ctx, c => {
          c.beginPath();
          c.rect(-60, -38, 120, 74);
        }, { fill: "#131c24", stroke: gilt, lw: 1.4, hatch: { x: -60, y: -38, w: 120, h: 74, angle: 45, step: 4.5, color: "#2d4354", alpha: 0.35 } });
        // Intricate guilloche inner card border
        ctx.strokeStyle = P.g2;
        ctx.lineWidth = 0.7;
        ctx.strokeRect(-54, -32, 108, 62);
        ctx.strokeRect(-51, -29, 102, 56);
        // Centurion medallion emblem
        ctx.strokeStyle = P.g4;
        ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); ctx.stroke();
        // Stylized helmet crest inside emblem
        ctx.fillStyle = P.g2;
        ctx.beginPath();
        ctx.moveTo(0, -11); ctx.quadraticCurveTo(8, -5, 6, 8);
        ctx.lineTo(-6, 8); ctx.quadraticCurveTo(-8, -5, 0, -11);
        ctx.closePath(); ctx.fill();
        // Gold EMV chip
        ctx.fillStyle = gilt;
        ctx.fillRect(-44, -10, 15, 11);
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.6; ctx.strokeRect(-44, -10, 15, 11);
        // Stark diagonal crack signifying "useless scrap titanium"
        ctx.strokeStyle = P.paper;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(18, -38); ctx.lineTo(12, -14); ctx.lineTo(20, 4); ctx.lineTo(8, 22); ctx.lineTo(14, 36);
        ctx.stroke();
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(19, -38); ctx.lineTo(13, -14); ctx.lineTo(21, 4); ctx.lineTo(9, 22); ctx.lineTo(15, 36);
        ctx.stroke();
        ctx.restore();
        stipple(ctx, 145, 150, 55, 45, 35, P.g4, rng, 0.7, 0.28);
      }
    },
    // 8: 地库密谈双灯
    {
      title: "地库密谈",
      draw(ctx, P, rng) {
        // Dark underground hotel garage vault
        ctx.fillStyle = vGrad(ctx, IY, IY + IH, [0, "#0b1218", 0.52, "#192630", 1, "#0d141a"]);
        ctx.fillRect(IX, IY, IW, IH);
        crossHatch(ctx, IX, IY, IW, IH, 45, -45, 5, P.ink, 0.55, 0.38);

        // Solitary overhead fluorescent light bar + stark triangular cone
        ctx.fillStyle = "#f7edd6";
        ctx.fillRect(122, 84, 56, 4.5);
        ctx.fillStyle = vGrad(ctx, 88, 310, [0, "#f4e4bd66", 0.55, "#c5a97328", 1, "#c5a97300"]);
        ctx.beginPath();
        ctx.moveTo(122, 88); ctx.lineTo(178, 88);
        ctx.lineTo(234, 312); ctx.lineTo(66, 312);
        ctx.closePath(); ctx.fill();

        // Heavy concrete parking columns with yellow-gold warning bands
        for (const [cx, cw] of [[72, 22], [206, 22]]) {
          engraveShape(ctx, c => { c.beginPath(); c.rect(cx, 72, cw, 224); }, {
            fill: "#263540", stroke: P.ink, lw: 1.1,
            hatch: { x: cx, y: 72, w: cw, h: 224, angle: 90, step: 3.4, color: P.ink, alpha: 0.4 }
          });
          // Hazard chevron stripes
          ctx.fillStyle = P.g2;
          for (let sy = 216; sy < 248; sy += 8) {
            ctx.fillRect(cx + 1, sy, cw - 2, 3.5);
          }
        }

        // Ceiling pipes
        ctx.strokeStyle = P.tint2; ctx.lineWidth = 1.4;
        for (const py of [76, 98]) {
          ctx.beginPath(); ctx.moveTo(IX, py); ctx.lineTo(IX + IW, py); ctx.stroke();
        }

        // Garage floor & painted stall lines
        ctx.fillStyle = "#162028";
        ctx.fillRect(IX, 266, IW, 74);
        ctx.strokeStyle = P.paperDim; ctx.lineWidth = 1; ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.moveTo(106, 266); ctx.lineTo(74, 338);
        ctx.moveTo(194, 266); ctx.lineTo(226, 338);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Two black executive sedans facing each other in silhouette
        for (const dir of [-1, 1]) {
          const sx = ICX + dir * 42;
          ctx.save();
          ctx.translate(sx, 262);
          ctx.scale(dir, 1);
          engraveShape(ctx, c => {
            c.beginPath();
            c.moveTo(-24, 18); c.lineTo(-24, 0);
            c.lineTo(-16, -16); c.lineTo(14, -16);
            c.lineTo(24, 0); c.lineTo(24, 18);
            c.closePath();
          }, { fill: "#0f171e", stroke: P.tint2, lw: 0.9 });
          // Windshield
          ctx.fillStyle = "#2b4150";
          ctx.fillRect(-13, -13, 24, 10);
          // Glowing twin headlights facing center
          ctx.fillStyle = "#fff1c2";
          ctx.fillRect(-21, 3, 7, 4);
          ctx.fillRect(14, 3, 7, 4);
          // Warm beam halo
          ctx.fillStyle = rGrad(ctx, -18, 5, 1, 16, [0, "#f2ce7c99", 1, "#f2ce7c00"]);
          ctx.beginPath(); ctx.arc(-18, 5, 16, 0, TAU); ctx.fill();
          ctx.restore();
        }

        // Two tiny silhouetted figures conferring in the cone of light
        for (const [fx, h] of [[141, 30], [159, 29]]) {
          ctx.fillStyle = P.ink;
          ctx.beginPath(); ctx.arc(fx, 250, 3.6, 0, TAU); ctx.fill();
          ctx.beginPath();
          ctx.moveTo(fx - 5, 255); ctx.lineTo(fx + 5, 255);
          ctx.lineTo(fx + 4, 255 + h); ctx.lineTo(fx - 4, 255 + h);
          ctx.closePath(); ctx.fill();
        }
        stipple(ctx, ICX, 180, 48, 70, 32, P.paper, rng, 0.65, 0.24);
      }
    },
    // 9: 深夜三点镜头
    {
      title: "凌晨三点",
      draw(ctx, P, rng) {
        skyPlate(ctx, IX, IY, IW, 198, [0, "#0c1721", 0.55, "#233c4f", 1, "#4c6a7d"], P.ink, 0.32);

        // Distant dark residence with one glowing 3:00 AM upstairs window
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(86, 194); c.lineTo(86, 128);
          c.lineTo(150, 104); c.lineTo(214, 128);
          c.lineTo(214, 194); c.closePath();
        }, { fill: "#162430", stroke: P.paperDim, lw: 0.9, hatch: { angle: 45, step: 3.6, color: P.ink, alpha: 0.45 } });
        // Subtle roof gable highlight
        ctx.strokeStyle = P.g2; ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.moveTo(84, 129); ctx.lineTo(150, 104); ctx.lineTo(216, 129); ctx.stroke();

        // Solitary glowing upstairs window
        ctx.fillStyle = rGrad(ctx, 164, 146, 2, 34, [0, "#ffeeb8", 0.45, "#d89a4288", 1, "#d89a4200"]);
        ctx.beginPath(); ctx.arc(164, 146, 34, 0, TAU); ctx.fill();
        ctx.fillStyle = "#f9e3a8";
        ctx.fillRect(154, 134, 20, 24);
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1;
        ctx.strokeRect(154, 134, 20, 24);
        ctx.beginPath();
        ctx.moveTo(164, 134); ctx.lineTo(164, 158);
        ctx.moveTo(154, 146); ctx.lineTo(174, 146);
        ctx.stroke();

        // Subtle engraved 03:00 clock dial in upper left night sky
        ctx.save();
        ctx.translate(92, 92);
        ctx.fillStyle = "#101c26aa";
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.fill();
        ctx.strokeStyle = P.g2; ctx.lineWidth = 0.95; ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(0, -9); // 12
        ctx.moveTo(0, 0); ctx.lineTo(7, 0);  // 3
        ctx.stroke();
        ctx.restore();

        // Iron estate fence bars across midground with moonlit edge sheen
        ctx.fillStyle = "#142029";
        ctx.fillRect(IX, 194, IW, 146);
        hatchBox(ctx, IX, 194, IW, 146, 45, 5, P.ink, 0.5, 0.35);
        for (let fx = 72; fx <= 228; fx += 14) {
          ctx.strokeStyle = P.ink; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(fx, 180); ctx.lineTo(fx, 234); ctx.stroke();
          ctx.strokeStyle = P.tint2; ctx.lineWidth = 0.65;
          ctx.beginPath(); ctx.moveTo(fx - 1, 180); ctx.lineTo(fx - 1, 234); ctx.stroke();
          ctx.fillStyle = P.g3;
          ctx.beginPath(); ctx.moveTo(fx, 173); ctx.lineTo(fx + 2.8, 181); ctx.lineTo(fx - 2.8, 181); ctx.closePath(); ctx.fill();
        }
        ctx.strokeStyle = P.tint2; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(IX, 194); ctx.lineTo(IX + IW, 194); ctx.stroke();

        // Foreground telephoto camera lens & tripod silhouette (journalist stakeout)
        ctx.strokeStyle = "#2b4252"; ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(126, 276); ctx.lineTo(94, 338);
        ctx.moveTo(126, 276); ctx.lineTo(126, 338);
        ctx.moveTo(126, 276); ctx.lineTo(162, 338);
        ctx.stroke();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1.8;
        ctx.stroke();

        // Camera body + long telephoto barrel aimed up-right at the lit window
        ctx.save();
        ctx.translate(126, 268);
        ctx.rotate(-0.48);
        engraveShape(ctx, c => { c.beginPath(); c.rect(-24, -14, 28, 28); }, { fill: "#1a2834", stroke: P.g2, lw: 1.1 });
        engraveShape(ctx, c => { c.beginPath(); c.rect(4, -11, 56, 22); }, { fill: "#283d4d", stroke: P.g4, lw: 0.95 });
        // Lens focus rings
        ctx.strokeStyle = P.g2; ctx.lineWidth = 1;
        for (const rx of [16, 24, 44, 52]) {
          ctx.beginPath(); ctx.moveTo(rx, -11); ctx.lineTo(rx, 11); ctx.stroke();
        }
        // Glinting glass objective element
        ctx.fillStyle = rGrad(ctx, 60, 0, 1, 11, [0, "#eef6fa", 0.6, "#55869e", 1, "#12212c"]);
        ctx.beginPath(); ctx.ellipse(60, 0, 4.5, 11, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = P.g4; ctx.lineWidth = 1; ctx.stroke();
        ctx.restore();

        // Flash/shutter glint star
        drawStar(ctx, 181, 242, 6.5, P.g4, 0.95);
        rainLines(ctx, IX, IY, IW, IH, 52, -0.15, P.paper, rng, 0.3);
      }
    },
    // 10: 霞关特搜铁楼
    {
      title: "东京地检",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, 165, [0, "#0e1923", 0.6, "#1f3546", 1, "#415b6d"], P.ink, 0.32);

        // Glowing scales of justice watermark in the night sky
        ctx.save();
        ctx.translate(ICX, 114);
        ctx.strokeStyle = P.g4; ctx.globalAlpha = 0.55; ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(0, -24); ctx.lineTo(0, 18);
        ctx.moveTo(-36, -12); ctx.lineTo(36, -12);
        ctx.moveTo(-36, -12); ctx.lineTo(-46, 8); ctx.moveTo(-36, -12); ctx.lineTo(-26, 8);
        ctx.moveTo(36, -12); ctx.lineTo(26, 8); ctx.moveTo(36, -12); ctx.lineTo(46, 8);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-36, 8, 10, 0, Math.PI);
        ctx.arc(36, 8, 10, 0, Math.PI);
        ctx.stroke();
        ctx.restore();

        // Imposing Kasumigaseki courthouse / prosecutors building
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(74, 176); c.lineTo(ICX, 146); c.lineTo(226, 176);
          c.closePath();
        }, { fill: "#283946", stroke: P.ink, lw: 1.2 });
        ctx.strokeStyle = gilt; ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.moveTo(84, 172); ctx.lineTo(ICX, 152); ctx.lineTo(216, 172); ctx.closePath(); ctx.stroke();

        // Entablature & main stone block
        engraveShape(ctx, c => { c.beginPath(); c.rect(76, 176, 148, 122); }, {
          fill: "#1f2e3a", stroke: P.ink, lw: 1.1,
          hatch: { x: 76, y: 176, w: 148, h: 122, angle: 0, step: 4.5, color: P.ink, alpha: 0.35 }
        });

        // 10 glowing amber office windows (2 rows x 5)
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 5; c++) {
            const wx = 90 + c * 26.5;
            const wy = 194 + r * 36;
            ctx.fillStyle = (r === 0 && c === 2) ? "#fff0be" : "#d89c46";
            ctx.fillRect(wx, wy, 13, 21);
            ctx.strokeStyle = P.ink; ctx.lineWidth = 0.8; ctx.strokeRect(wx, wy, 13, 21);
          }
        }

        // Six fluted neoclassical stone columns
        for (let i = 0; i < 6; i++) {
          const cx = 82 + i * 26.5;
          ctx.fillStyle = P.paperDim;
          ctx.fillRect(cx - 3.2, 180, 6.4, 114);
          ctx.strokeStyle = P.ink; ctx.lineWidth = 0.85;
          ctx.strokeRect(cx - 3.2, 180, 6.4, 114);
          ctx.beginPath(); ctx.moveTo(cx, 182); ctx.lineTo(cx, 292); ctx.stroke();
        }

        // Grand stone steps receding forward
        for (let s = 0; s < 6; s++) {
          const sy = 298 + s * 7;
          ctx.fillStyle = s % 2 ? "#2b3b47" : "#3a4d5c";
          ctx.fillRect(IX, sy, IW, 7);
          ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(IX, sy); ctx.lineTo(IX + IW, sy); ctx.stroke();
        }
        stipple(ctx, ICX, 108, 65, 32, 26, P.g4, rng, 0.7, 0.35);
      }
    },
    // J: 银座夜行纨绔
    {
      title: "银座夜宴",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, IH, [0, "#0e1a24", 0.5, "#1f3445", 1, "#101b24"], P.ink, 0.32);
        sunburst(ctx, ICX, 188, 18, 120, 44, P.g3, 0.6, 0.35);

        // Art Deco skyline crown behind
        ctx.fillStyle = "#162634";
        const deco = [[76, 178, 16], [96, 148, 18], [138, 118, 24], [186, 148, 18], [208, 178, 16]];
        for (const [bx, by, bw] of deco) {
          ctx.fillRect(bx, by, bw, 160);
          ctx.strokeStyle = gilt; ctx.lineWidth = 0.75; ctx.strokeRect(bx, by, bw, 160);
        }

        // Tailored black tuxedo shoulders & peaked silk lapels
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(74, 338); c.lineTo(82, 232);
          c.quadraticCurveTo(106, 206, 134, 198);
          c.lineTo(ICX, 268);
          c.lineTo(166, 198);
          c.quadraticCurveTo(194, 206, 218, 232);
          c.lineTo(226, 338);
          c.closePath();
        }, { fill: "#111b24", stroke: gilt, lw: 1.2, hatch: { angle: 45, step: 4, color: "#2d4558", alpha: 0.35 } });

        // Crisp ivory dress shirt V-front & pleats
        ctx.fillStyle = P.paper;
        ctx.beginPath();
        ctx.moveTo(132, 198); ctx.lineTo(168, 198); ctx.lineTo(ICX, 274); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.8; ctx.stroke();

        // Velvet crimson bow tie
        ctx.fillStyle = P.accent2;
        ctx.beginPath();
        ctx.moveTo(ICX, 206); ctx.lineTo(ICX - 18, 198); ctx.lineTo(ICX - 18, 214); ctx.closePath();
        ctx.moveTo(ICX, 206); ctx.lineTo(ICX + 18, 198); ctx.lineTo(ICX + 18, 214); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = gilt; ctx.lineWidth = 0.85; ctx.stroke();
        ctx.fillStyle = gilt; ctx.fillRect(ICX - 3, 202, 6, 8);

        // Pocket handkerchief & watch chain draped across waistcoat
        ctx.fillStyle = P.paper;
        ctx.beginPath();
        ctx.moveTo(182, 244); ctx.lineTo(192, 234); ctx.lineTo(202, 244); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = gilt; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(178, 244); ctx.lineTo(204, 244); ctx.stroke();
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(106, 294); ctx.quadraticCurveTo(ICX, 324, 194, 294);
        ctx.stroke();
        drawSuit(ctx, 0, ICX, 314, 7.5, P.g2, P.ink, 0.8);

        // Twin clinking champagne flutes in upper foreground
        for (const [fx, rot] of [[116, 0.24], [184, -0.24]]) {
          ctx.save();
          ctx.translate(fx, 152);
          ctx.rotate(rot);
          ctx.fillStyle = "#f2d68a55";
          ctx.strokeStyle = P.g4; ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(-7, -28); ctx.lineTo(7, -28);
          ctx.quadraticCurveTo(8, 4, 0, 12);
          ctx.quadraticCurveTo(-8, 4, -7, -28);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, 12); ctx.lineTo(0, 34);
          ctx.moveTo(-9, 34); ctx.lineTo(9, 34);
          ctx.stroke();
          ctx.restore();
        }
        stipple(ctx, ICX, 118, 42, 26, 36, P.g4, rng, 0.9, 0.7);
      }
    },
    // Q: 祇园扇影琉璃
    {
      title: "祇园折扇",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, 232, [0, "#101b26", 0.55, "#23394c", 1, "#4e6a78"], P.ink, 0.3);

        // Grand open gilded folding fan (Sensu)
        const fx = ICX, fy = 224, rOut = 74, rIn = 22;
        engraveShape(ctx, c => {
          c.beginPath();
          c.arc(fx, fy, rOut, -Math.PI * 0.84, -Math.PI * 0.16);
          c.arc(fx, fy, rIn, -Math.PI * 0.16, -Math.PI * 0.84, true);
          c.closePath();
        }, { fill: vGrad(ctx, fy - rOut, fy, [0, "#f5e3b4", 0.55, "#d8b16a", 1, "#8d6331"]), stroke: P.ink, lw: 1.2 });

        // Fan ribs radiating from pivot
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.65;
        for (let i = 0; i <= 14; i++) {
          const a = -Math.PI * 0.84 + (i / 14) * (Math.PI * 0.68);
          ctx.beginPath();
          ctx.moveTo(fx + Math.cos(a) * 6, fy + Math.sin(a) * 6);
          ctx.lineTo(fx + Math.cos(a) * rOut, fy + Math.sin(a) * rOut);
          ctx.stroke();
        }
        // Crimson sun & willow motif painted on the fan
        ctx.fillStyle = P.accent2;
        ctx.beginPath(); ctx.arc(fx, fy - 48, 12, 0, TAU); ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7;
        for (let w = -2; w <= 2; w++) {
          ctx.beginPath();
          ctx.moveTo(fx + w * 14, fy - 66);
          ctx.quadraticCurveTo(fx + w * 12 + 6, fy - 42, fx + w * 16, fy - 24);
          ctx.stroke();
        }
        // Pivot pin
        ctx.fillStyle = gilt;
        ctx.beginPath(); ctx.arc(fx, fy, 4.5, 0, TAU); ctx.fill();
        ctx.strokeStyle = P.ink; ctx.stroke();

        // Ornamental Kanzashi hairpin diagonally behind fan
        ctx.save();
        ctx.strokeStyle = P.accent2; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(92, 124); ctx.lineTo(206, 202); ctx.stroke();
        ctx.fillStyle = gilt;
        ctx.beginPath(); ctx.arc(92, 124, 6.5, 0, TAU); ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.8; ctx.stroke();
        ctx.restore();

        // Kamogawa arched wooden bridge & moonlit river below
        ctx.fillStyle = vGrad(ctx, 252, 340, [0, "#1c3140", 1, "#0d1822"]);
        ctx.fillRect(IX, 252, IW, 88);
        hatchBox(ctx, IX, 252, IW, 88, 0, 3.6, P.paper, 0.45, 0.16);

        // Bridge arch
        ctx.strokeStyle = P.ink; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(IX, 282); ctx.quadraticCurveTo(ICX, 244, IX + IW, 282); ctx.stroke();
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(IX, 274); ctx.quadraticCurveTo(ICX, 236, IX + IW, 274); ctx.stroke();
        for (let bx = 80; bx <= 220; bx += 20) {
          const t = (bx - IX) / IW;
          const by = 282 - 4 * t * (1 - t) * 38;
          ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 9); ctx.stroke();
        }

        // Glowing floating water lanterns
        for (const [lx, ly, ls] of [[96, 306, 7], [150, 316, 9], [202, 302, 7]]) {
          ctx.fillStyle = rGrad(ctx, lx, ly, 1, ls * 2.2, [0, "#ffeeb4", 0.5, "#d69a4566", 1, "#d69a4500"]);
          ctx.beginPath(); ctx.arc(lx, ly, ls * 2.2, 0, TAU); ctx.fill();
          ctx.fillStyle = P.paper;
          ctx.fillRect(lx - ls * 0.5, ly - ls * 0.6, ls, ls * 1.1);
          ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7; ctx.strokeRect(lx - ls * 0.5, ly - ls * 0.6, ls, ls * 1.1);
        }
        stipple(ctx, ICX, 114, 65, 25, 25, P.g4, rng, 0.75, 0.45);
      }
    },
    // K: 出狱水晶之夜
    {
      title: "出狱之夜",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, 210, [0, "#0b1520", 0.55, "#1c3347", 1, "#4d6775"], P.ink, 0.3);
        sunburst(ctx, ICX, 134, 16, 118, 40, P.g4, 0.6, 0.34);

        // National Diet Building (国会議事堂) stepped pyramid dome on horizon
        ctx.fillStyle = "#192935";
        ctx.fillRect(72, 184, 156, 34);
        ctx.beginPath();
        ctx.moveTo(124, 184); ctx.lineTo(136, 146); ctx.lineTo(ICX, 128);
        ctx.lineTo(164, 146); ctx.lineTo(176, 184); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = gilt; ctx.lineWidth = 0.9; ctx.stroke();
        // Glowing casino-bill night windows
        ctx.fillStyle = P.accent;
        for (let wx = 82; wx <= 214; wx += 11) {
          ctx.fillRect(wx, 194, 5, 9);
        }

        // White linen celebration tablecloth
        engraveShape(ctx, c => { c.beginPath(); c.rect(IX, 218, IW, 122); }, {
          fill: "#1a2833", stroke: P.ink, lw: 1,
          hatch: { angle: 45, step: 4.5, color: P.ink, alpha: 0.35 }
        });

        // Cristal Champagne bottle (left-center) with gold foil neck
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(114, 174); c.lineTo(126, 174);
          c.lineTo(128, 206);
          c.quadraticCurveTo(140, 224, 140, 250);
          c.lineTo(140, 326); c.lineTo(100, 326);
          c.lineTo(100, 250);
          c.quadraticCurveTo(100, 224, 112, 206);
          c.closePath();
        }, { fill: "#2e483d", stroke: P.ink, lw: 1.2, hatch: { x: 100, y: 220, w: 40, h: 106, angle: 90, step: 3.2, color: P.ink, alpha: 0.35 } });
        // Gold foil neck & Cristal label
        ctx.fillStyle = gilt;
        ctx.fillRect(113, 173, 14, 34);
        ctx.fillStyle = P.g4;
        ctx.fillRect(105, 252, 30, 32);
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.8; ctx.strokeRect(105, 252, 30, 32);
        drawSuit(ctx, 0, 120, 268, 6.5, P.ink);

        // Tall crystal goblet filled with 1964 DRC crimson Burgundy (right-center)
        ctx.save();
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(164, 212); c.lineTo(204, 212);
          c.bezierCurveTo(208, 252, 198, 272, 184, 276);
          c.bezierCurveTo(170, 272, 160, 252, 164, 212);
          c.closePath();
        }, { fill: "#e6efe833", stroke: P.paper, lw: 1.1 });
        // Deep ruby wine level
        ctx.fillStyle = P.accent2;
        ctx.beginPath();
        ctx.moveTo(165, 240); cLine(ctx, 203, 240);
        ctx.bezierCurveTo(204, 258, 196, 271, 184, 275);
        ctx.bezierCurveTo(172, 271, 164, 258, 165, 240);
        ctx.closePath(); ctx.fill();
        // Goblet stem & gilded foot
        ctx.strokeStyle = P.g4; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(184, 276); ctx.lineTo(184, 322);
        ctx.moveTo(166, 324); ctx.quadraticCurveTo(184, 318, 202, 324);
        ctx.stroke();
        ctx.restore();

        // Effervescent golden champagne bubbles & stars
        for (let i = 0; i < 24; i++) {
          const bx = 112 + (rng() - 0.5) * 44;
          const by = 92 + rng() * 82;
          ctx.fillStyle = P.g4;
          ctx.beginPath(); ctx.arc(bx, by, 0.8 + rng() * 1.4, 0, TAU); ctx.fill();
        }
        drawStar(ctx, 120, 146, 5.5, P.g4, 0.9);
      }
    }
  ];

  function cLine(ctx, x, y) { ctx.lineTo(x, y); }

  // ============================================================================
  // SUIT 1: HEARTS (红桃) — 贵宾牌桌 (VIP Casino Tables)
  // ============================================================================
  const HEARTS = [
    // A: 金沙三塔牌冠
    {
      title: "金沙酒店",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, 198, [0, "#1c1216", 0.55, "#4d1d24", 1, "#b47b47"], P.ink, 0.3);
        sunburst(ctx, ICX, 134, 14, 114, 48, P.g4, 0.55, 0.34);

        // Emerald casino bay water / baize base
        engraveShape(ctx, c => { c.beginPath(); c.rect(IX, 224, IW, 116); }, {
          fill: vGrad(ctx, 224, 340, [0, "#194336", 1, "#0d251d"]),
          stroke: gilt, lw: 1,
          hatch: { x: IX, y: 224, w: IW, h: 116, angle: 0, step: 4.2, color: P.ink, alpha: 0.28 }
        });

        // Marina Bay Sands 3 iconic curved towers
        for (const tx of [104, 150, 196]) {
          engraveShape(ctx, c => {
            c.beginPath();
            c.moveTo(tx - 15, 226);
            c.quadraticCurveTo(tx - 10, 178, tx - 9, 136);
            c.lineTo(tx + 9, 136);
            c.quadraticCurveTo(tx + 10, 178, tx + 15, 226);
            c.closePath();
          }, { fill: "#28191d", stroke: gilt, lw: 1, hatch: { x: tx - 16, y: 136, w: 32, h: 90, angle: 0, step: 3.4, color: P.g2, alpha: 0.4 } });
        }

        // Cantilevered SkyPark boat deck crowning the 3 towers
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(74, 134);
          c.quadraticCurveTo(148, 126, 228, 128);
          c.lineTo(222, 138);
          c.quadraticCurveTo(148, 138, 80, 141);
          c.closePath();
        }, { fill: gilt, stroke: P.ink, lw: 1.1 });

        // Radiant crimson & gold VIP baccarat heart medallion below
        ctx.save();
        ctx.translate(ICX, 282);
        ctx.fillStyle = "#122e25";
        ctx.beginPath(); ctx.ellipse(0, 0, 62, 38, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.ellipse(0, 0, 55, 32, 0, 0, TAU); ctx.stroke();
        drawSuit(ctx, 1, 0, 1, 21, P.accent, gilt, 1.3);
        ctx.restore();
        stipple(ctx, ICX, 112, 68, 28, 30, P.g4, rng, 0.75, 0.4);
      }
    },
    // 2: 百元家族雀桌
    {
      title: "麻将桌",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        // Emerald wool mahjong table surface
        ctx.fillStyle = vGrad(ctx, IY, IY + IH, [0, "#1d4a3c", 0.5, "#15392e", 1, "#0d241d"]);
        ctx.fillRect(IX, IY, IW, IH);
        crossHatch(ctx, IX, IY, IW, IH, 45, -45, 5.5, P.ink, 0.45, 0.28);

        // Wooden table rim strips top & bottom
        ctx.fillStyle = "#3a1e18";
        ctx.fillRect(IX, IY, IW, 16);
        ctx.fillRect(IX, IY + IH - 16, IW, 16);
        ctx.strokeStyle = gilt; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(IX, IY + 16); ctx.lineTo(IX + IW, IY + 16);
        ctx.moveTo(IX, IY + IH - 16); ctx.lineTo(IX + IW, IY + IH - 16);
        ctx.stroke();

        // Perspective mahjong tile helper
        function tile(x, y, w, h, motif) {
          // Green tile back depth
          ctx.fillStyle = "#265744";
          ctx.fillRect(x + 3, y + 4, w, h);
          ctx.strokeStyle = P.ink; ctx.lineWidth = 0.85;
          ctx.strokeRect(x + 3, y + 4, w, h);
          // Ivory face
          ctx.fillStyle = P.paper;
          ctx.fillRect(x, y, w, h);
          ctx.strokeRect(x, y, w, h);
          if (motif === "zhong") {
            // Red Dragon 中
            ctx.strokeStyle = P.accent; ctx.lineWidth = 1.6;
            ctx.strokeRect(x + 6, y + 9, w - 12, 10);
            ctx.beginPath(); ctx.moveTo(x + w / 2, y + 5); ctx.lineTo(x + w / 2, y + h - 5); ctx.stroke();
          } else if (motif === "pin") {
            // Circles (Pinzu)
            for (const [dx, dy] of [[-5, -7], [5, -7], [0, 0], [-5, 7], [5, 7]]) {
              ctx.strokeStyle = dy === 0 ? P.accent : P.ink; ctx.lineWidth = 1.1;
              ctx.beginPath(); ctx.arc(x + w / 2 + dx, y + h / 2 + dy, 3.2, 0, TAU); ctx.stroke();
            }
          } else {
            // Bamboo (Souzu)
            ctx.fillStyle = "#1e5642";
            for (const bx of [-5, 0, 5]) {
              ctx.fillRect(x + w / 2 + bx - 1.2, y + 7, 2.4, 10);
              ctx.fillRect(x + w / 2 + bx - 1.2, y + 20, 2.4, 10);
            }
          }
        }

        // Back wall of facedown tiles
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = "#2b634e";
          ctx.fillRect(82 + i * 22, 102, 20, 14);
          ctx.strokeStyle = P.ink; ctx.lineWidth = 0.85;
          ctx.strokeRect(82 + i * 22, 102, 20, 14);
          ctx.fillStyle = P.paperDim;
          ctx.fillRect(82 + i * 22, 116, 20, 5);
          ctx.strokeRect(82 + i * 22, 116, 20, 5);
        }

        // Hero fanned standing tiles in center
        tile(84, 160, 26, 36, "pin");
        tile(114, 152, 26, 36, "zhong");
        tile(144, 152, 26, 36, "sou");
        tile(174, 160, 26, 36, "zhong");

        // Stacks of 100-yen coins & tenbou scoring sticks in foreground
        for (const [cx, cy, n] of [[96, 272, 6], [126, 286, 4], [194, 274, 7]]) {
          for (let k = 0; k < n; k++) {
            const yy = cy - k * 4.5;
            ctx.fillStyle = k === n - 1 ? P.paper : P.g3;
            ctx.beginPath(); ctx.ellipse(cx, yy, 13, 5.5, 0, 0, TAU); ctx.fill();
            ctx.strokeStyle = P.ink; ctx.lineWidth = 0.75; ctx.stroke();
          }
          ctx.fillStyle = P.ink;
          ctx.font = "bold 7.5px Georgia, serif";
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText("100", cx, cy - (n - 1) * 4.5);
        }

        // Scoring sticks (Tenbou)
        for (let s = 0; s < 3; s++) {
          ctx.fillStyle = P.paper;
          ctx.fillRect(142, 250 + s * 10, 34, 5.5);
          ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7;
          ctx.strokeRect(142, 250 + s * 10, 34, 5.5);
          ctx.fillStyle = P.accent;
          ctx.beginPath(); ctx.arc(159, 252.8 + s * 10, 1.4, 0, TAU); ctx.fill();
        }
        stipple(ctx, ICX, 224, 58, 22, 24, P.g4, rng, 0.7, 0.35);
      }
    },
    // 3: 黄金海岸初甜
    {
      title: "黄金海岸",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, 166, [0, "#24131a", 0.55, "#6b2932", 1, "#dfa959"], P.ink, 0.28);

        // Crescent bay ocean
        ctx.fillStyle = vGrad(ctx, 184, 246, [0, "#1e4b40", 1, "#122b25"]);
        ctx.fillRect(IX, 184, IW, 62);
        hatchBox(ctx, IX, 184, IW, 62, 0, 3.2, P.g4, 0.5, 0.24);

        // Rising golden sun over Gold Coast horizon
        ctx.fillStyle = gilt;
        ctx.beginPath(); ctx.arc(ICX, 184, 26, Math.PI, 0); ctx.fill();
        sunburst(ctx, ICX, 184, 28, 86, 28, P.g4, 0.55, 0.35);

        // Curving silhouetted coastal palm trees left & right
        for (const [px, dir] of [[78, 1], [222, -1]]) {
          ctx.strokeStyle = P.ink; ctx.lineWidth = 3.2;
          ctx.beginPath(); ctx.moveTo(px, 244); ctx.quadraticCurveTo(px + dir * 18, 178, px + dir * 24, 128); ctx.stroke();
          for (let f = -2; f <= 2; f++) {
            const a = -Math.PI * 0.5 + f * 0.52;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(px + dir * 24, 128);
            ctx.quadraticCurveTo(px + dir * 24 + Math.cos(a) * 18, 118, px + dir * 24 + Math.cos(a) * 28, 134 + Math.abs(f) * 5);
            ctx.stroke();
          }
        }

        // Emerald foreground table holding Blackjack Natural (A + J) & cascading coins
        ctx.fillStyle = "#163a2f";
        ctx.fillRect(IX, 236, IW, 104);
        ctx.strokeStyle = gilt; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(IX, 236); ctx.lineTo(IX + IW, 236); ctx.stroke();

        // Fanned Blackjack 21 cards
        for (const [dx, rot, txt, s] of [[-18, -0.22, "A", 0], [16, 0.18, "J", 1]]) {
          ctx.save();
          ctx.translate(ICX + dx, 266);
          ctx.rotate(rot);
          ctx.fillStyle = P.paper;
          ctx.fillRect(-20, -30, 40, 58);
          ctx.strokeStyle = P.ink; ctx.lineWidth = 1.1; ctx.strokeRect(-20, -30, 40, 58);
          ctx.strokeStyle = gilt; ctx.lineWidth = 0.6; ctx.strokeRect(-17, -27, 34, 52);
          ctx.fillStyle = s === 1 ? P.accent : P.ink;
          ctx.font = "bold 12px Georgia, serif";
          ctx.textAlign = "left"; ctx.textBaseline = "top";
          ctx.fillText(txt, -15, -25);
          drawSuit(ctx, s, 0, 2, 11, s === 1 ? P.accent : P.ink);
          ctx.restore();
        }

        // Shower of gold coins spilling across lower foreground
        for (let i = 0; i < 16; i++) {
          const cx = 78 + rng() * 144;
          const cy = 294 + rng() * 38;
          ctx.fillStyle = gilt;
          ctx.beginPath(); ctx.ellipse(cx, cy, 8.5, 4.2, (rng() - 0.5) * 0.4, 0, TAU); ctx.fill();
          ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7; ctx.stroke();
        }
      }
    },
    // 4: 劳斯莱斯迎驾
    {
      title: "接送专车",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, IH, [0, "#1c0d11", 0.5, "#3b171e", 1, "#180d10"], P.ink, 0.34);

        // Chandelier glow at top center
        ctx.fillStyle = rGrad(ctx, ICX, 94, 2, 46, [0, "#fff2c6", 0.5, "#d8a85266", 1, "#d8a85200"]);
        ctx.beginPath(); ctx.arc(ICX, 94, 46, 0, TAU); ctx.fill();

        // Parted crimson VIP velvet portico curtains on left & right
        for (const side of [-1, 1]) {
          engraveShape(ctx, c => {
            c.beginPath();
            c.moveTo(side < 0 ? IX : IX + IW, IY);
            c.lineTo(ICX + side * 26, IY);
            c.bezierCurveTo(ICX + side * 34, 150, ICX + side * 66, 200, side < 0 ? IX + 18 : IX + IW - 18, 340);
            c.lineTo(side < 0 ? IX : IX + IW, 340);
            c.closePath();
          }, { fill: "#6f1d26", stroke: P.ink, lw: 1.1, hatch: { angle: side * 12, step: 4, color: P.ink, alpha: 0.35 } });
        }

        // Rolls-Royce car hood & fenders front elevation
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(80, 294); c.lineTo(84, 232);
          c.quadraticCurveTo(100, 212, 126, 210);
          c.lineTo(174, 210);
          c.quadraticCurveTo(200, 212, 216, 232);
          c.lineTo(220, 294);
          c.closePath();
        }, { fill: "#1a1418", stroke: gilt, lw: 1.1, hatch: { angle: 45, step: 4.5, color: P.ink, alpha: 0.4 } });

        // Windshield roofline
        ctx.fillStyle = "#2b2025";
        ctx.beginPath();
        ctx.moveTo(106, 210); ctx.lineTo(118, 174); ctx.lineTo(182, 174); ctx.lineTo(194, 210);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = gilt; ctx.lineWidth = 1; ctx.stroke();

        // Iconic Pantheon Temple Radiator Grille
        ctx.fillStyle = gilt;
        ctx.fillRect(126, 204, 48, 86);
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1.1; ctx.strokeRect(126, 204, 48, 86);
        // Pediment cap
        ctx.beginPath();
        ctx.moveTo(124, 204); ctx.lineTo(ICX, 194); ctx.lineTo(176, 204);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Vertical grille slats
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1;
        for (let gx = 131; gx <= 169; gx += 4.2) {
          ctx.beginPath(); ctx.moveTo(gx, 206); ctx.lineTo(gx, 288); ctx.stroke();
        }
        // RR badge
        ctx.fillStyle = P.ink;
        ctx.fillRect(144, 199, 12, 11);
        ctx.strokeStyle = P.g4; ctx.lineWidth = 0.7; ctx.strokeRect(144, 199, 12, 11);

        // Winged Spirit of Ecstasy hood ornament
        ctx.save();
        ctx.translate(ICX, 188);
        ctx.fillStyle = P.g4;
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(0, 6); ctx.lineTo(-2, -6); ctx.lineTo(0, -14); ctx.lineTo(2, -6); ctx.closePath();
        ctx.moveTo(-1, -4); ctx.quadraticCurveTo(-13, -14, -15, -2); ctx.quadraticCurveTo(-8, -3, -1, 1);
        ctx.moveTo(1, -4); ctx.quadraticCurveTo(13, -14, 15, -2); ctx.quadraticCurveTo(8, -3, 1, 1);
        ctx.fill(); ctx.stroke();
        ctx.restore();

        // Glowing square VIP headlamps + red carpet
        for (const hx of [96, 186]) {
          ctx.fillStyle = rGrad(ctx, hx + 9, 250, 2, 22, [0, "#fff4c9", 0.5, "#e6b96377", 1, "#e6b96300"]);
          ctx.beginPath(); ctx.arc(hx + 9, 250, 22, 0, TAU); ctx.fill();
          ctx.fillStyle = "#fff4cf";
          ctx.fillRect(hx, 243, 18, 13);
          ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9; ctx.strokeRect(hx, 243, 18, 13);
        }

        // Red carpet runway below bumper
        ctx.fillStyle = P.accent;
        ctx.beginPath();
        ctx.moveTo(106, 294); ctx.lineTo(194, 294); ctx.lineTo(222, 340); ctx.lineTo(78, 340);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.2; ctx.stroke();
        stipple(ctx, ICX, 134, 44, 24, 22, P.g4, rng, 0.7, 0.35);
      }
    },
    // 5: 零息亿圆借条
    {
      title: "借条",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        // Deep emerald VIP baize desk
        ctx.fillStyle = vGrad(ctx, IY, IY + IH, [0, "#153a2e", 0.5, "#1f4f3f", 1, "#0f2920"]);
        ctx.fillRect(IX, IY, IW, IH);
        crossHatch(ctx, IX, IY, IW, IH, 45, -45, 5.2, P.ink, 0.45, 0.3);

        // Tilted antique VIP Marker slip (零息一亿借条)
        ctx.save();
        ctx.translate(ICX - 4, 200);
        ctx.rotate(-0.14);
        ctx.fillStyle = "#081712aa";
        ctx.fillRect(-58, -86, 124, 178);
        engraveShape(ctx, c => { c.beginPath(); c.rect(-62, -90, 124, 178); }, {
          fill: "#f7ecd2", stroke: P.ink, lw: 1.2,
          hatch: { x: -62, y: -90, w: 124, h: 178, angle: 0, step: 7, color: P.g3, alpha: 0.14 }
        });
        ctx.strokeStyle = gilt; ctx.lineWidth = 1;
        ctx.strokeRect(-56, -84, 112, 166);

        // Header crest & MARKER banner
        drawSuit(ctx, 1, 0, -68, 7, P.accent);
        ctx.fillStyle = P.ink;
        ctx.font = "bold 9px Georgia, serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("VIP CREDIT MARKER", 0, -52);
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(-46, -44); ctx.lineTo(46, -44); ctx.stroke();

        // ¥100,000,000 engraved amount box
        ctx.fillStyle = "#efe0be";
        ctx.fillRect(-48, -34, 96, 26);
        ctx.strokeStyle = P.accent; ctx.lineWidth = 0.9;
        ctx.strokeRect(-48, -34, 96, 26);
        ctx.fillStyle = P.ink;
        ctx.font = "bold 12.5px Georgia, serif";
        ctx.fillText("¥100,000,000", 0, -20);

        // Zero interest & ledger lines
        ctx.fillStyle = P.mid;
        ctx.font = "italic 8.5px Georgia, serif";
        ctx.fillText("INTEREST  0.00%", 0, 4);
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.6;
        for (const ly of [20, 34, 48]) {
          ctx.beginPath(); ctx.moveTo(-46, ly); ctx.lineTo(46, ly); ctx.stroke();
        }
        // Flowing cursive signature scribble
        ctx.strokeStyle = "#1d2738"; ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(-36, 44);
        ctx.bezierCurveTo(-24, 28, -14, 52, -4, 38);
        ctx.bezierCurveTo(6, 26, 12, 48, 28, 36);
        ctx.quadraticCurveTo(36, 32, 44, 42);
        ctx.stroke();

        // Crimson wax seal at bottom left
        ctx.fillStyle = P.accent;
        ctx.beginPath(); ctx.arc(-32, 66, 12, 0, TAU); ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.85; ctx.stroke();
        ctx.strokeStyle = P.g4; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.arc(-32, 66, 8.5, 0, TAU); ctx.stroke();
        drawSuit(ctx, 1, -32, 66, 4.2, P.g4);
        ctx.restore();

        // Diagonal lacquered gold-nibbed fountain pen resting across the slip
        ctx.save();
        ctx.translate(166, 232);
        ctx.rotate(-0.72);
        ctx.fillStyle = "#181316";
        ctx.fillRect(-52, -4.5, 84, 9);
        ctx.strokeStyle = gilt; ctx.lineWidth = 0.9;
        ctx.strokeRect(-52, -4.5, 84, 9);
        // Gold clip & band
        ctx.fillStyle = gilt;
        ctx.fillRect(-10, -4.5, 5, 9);
        // Pointed gold nib
        ctx.beginPath();
        ctx.moveTo(32, -4); ctx.lineTo(50, 0); ctx.lineTo(32, 4); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7; ctx.stroke();
        ctx.restore();
        stipple(ctx, ICX, 200, 68, 95, 28, P.g4, rng, 0.65, 0.25);
      }
    },
    // 6: 澳门永利水幕
    {
      title: "澳门夜色",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, 210, [0, "#1c0e14", 0.55, "#4c1c24", 1, "#9a5d3b"], P.ink, 0.3);

        // Curved Macau hotel tower backdrop in warm bronze
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(86, 224); c.lineTo(94, 98);
          c.quadraticCurveTo(ICX, 86, 206, 98);
          c.lineTo(214, 224); c.closePath();
        }, { fill: "#694127", stroke: P.ink, lw: 1.1, hatch: { x: 86, y: 90, w: 128, h: 134, angle: 0, step: 4, color: P.ink, alpha: 0.38 } });
        // Vertical gilt fins on tower
        ctx.strokeStyle = P.g4; ctx.lineWidth = 0.65; ctx.globalAlpha = 0.55;
        for (let vx = 102; vx <= 198; vx += 12) {
          ctx.beginPath(); ctx.moveTo(vx, 96); ctx.lineTo(vx, 224); ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Dancing symmetrical fountain plumes (Performance Lake)
        const jets = [
          [-56, 48], [-40, 74], [-24, 102], [-10, 122], [0, 136],
          [10, 122], [24, 102], [40, 74], [56, 48]
        ];
        for (const [dx, h] of jets) {
          const jx = ICX + dx;
          ctx.strokeStyle = P.paper;
          ctx.lineWidth = dx === 0 ? 2.2 : 1.4;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.moveTo(jx, 266);
          ctx.quadraticCurveTo(jx + dx * 0.16, 266 - h * 0.65, jx + dx * 0.22, 266 - h);
          ctx.stroke();
          // Water spray burst at peak
          stipple(ctx, jx + dx * 0.22, 266 - h + 6, 7, 12, 12, P.paper, rng, 0.9, 0.72);
        }
        ctx.globalAlpha = 1;

        // Reflection lagoon pool below
        engraveShape(ctx, c => { c.beginPath(); c.rect(IX, 258, IW, 82); }, {
          fill: vGrad(ctx, 258, 340, [0, "#1a3c34", 1, "#0d1f1b"]),
          stroke: gilt, lw: 1,
          hatch: { x: IX, y: 258, w: IW, h: 82, angle: 0, step: 3.4, color: P.g4, alpha: 0.26 }
        });

        // Golden balustrade arch foreground framing the fountain
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(IX, 278); ctx.lineTo(IX + IW, 278);
        ctx.stroke();
        for (let rx = 74; rx <= 226; rx += 15) {
          ctx.fillStyle = gilt;
          ctx.fillRect(rx - 1.8, 278, 3.6, 20);
        }
        ctx.fillStyle = "#2b161b";
        ctx.fillRect(IX, 298, IW, 42);
        hatchBox(ctx, IX, 298, IW, 42, 45, 4.5, P.ink, 0.5, 0.36);
        drawSuit(ctx, 1, ICX, 319, 8.5, P.accent, gilt, 0.9);
      }
    },
    // 7: 泥码高塔崩塌
    {
      title: "筹码",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, 160, [0, "#241015", 0.65, "#4c1b23", 1, "#1e3d33"], P.ink, 0.3);

        // Crimson-and-emerald VIP tabletop
        ctx.fillStyle = vGrad(ctx, 214, 340, [0, "#1c4a3b", 1, "#0e271f"]);
        ctx.fillRect(IX, 214, IW, 126);
        crossHatch(ctx, IX, 214, IW, 126, 30, -30, 5.5, P.ink, 0.45, 0.28);

        function drawChip(cx, cy, rx, ry, col, rot = 0) {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(rot);
          // Chip side wall
          ctx.fillStyle = P.ink;
          ctx.beginPath();
          ctx.ellipse(0, 3.6, rx, ry, 0, 0, Math.PI);
          ctx.lineTo(-rx, 0);
          ctx.ellipse(0, 0, rx, ry, 0, Math.PI, 0, true);
          ctx.closePath(); ctx.fill();
          // Top disc
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.fill();
          ctx.strokeStyle = P.ink; ctx.lineWidth = 0.75; ctx.stroke();
          // Edge stripes
          ctx.strokeStyle = P.paper; ctx.lineWidth = 1.6;
          for (let k = 0; k < 4; k++) {
            const a = k * Math.PI * 0.5 + 0.35;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * rx * 0.7, Math.sin(a) * ry * 0.7);
            ctx.lineTo(Math.cos(a) * rx * 0.96, Math.sin(a) * ry * 0.96);
            ctx.stroke();
          }
          ctx.fillStyle = P.g4;
          ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.48, ry * 0.48, 0, 0, TAU); ctx.fill();
          ctx.restore();
        }

        // Left stable stack of dead-chips
        for (let i = 0; i < 11; i++) {
          drawChip(94, 274 - i * 5.2, 16, 6.2, i % 3 === 0 ? P.g2 : P.accent);
        }

        // Right rectangular Macau million-dollar plaques stack
        for (let i = 0; i < 7; i++) {
          const py = 286 - i * 6.5;
          ctx.fillStyle = i % 2 ? "#7a232b" : "#c79a4e";
          ctx.fillRect(184, py, 36, 14);
          ctx.strokeStyle = P.ink; ctx.lineWidth = 0.85;
          ctx.strokeRect(184, py, 36, 14);
          ctx.strokeStyle = P.paper; ctx.lineWidth = 0.5;
          ctx.strokeRect(187, py + 2.5, 30, 9);
        }

        // Central towering stack buckling & collapsing mid-air!
        for (let i = 0; i < 9; i++) {
          drawChip(148, 256 - i * 5.2, 17, 6.6, P.accent);
        }
        // Toppling upper chips flying off in an arc
        const tumbling = [
          [145, 198, 0.25, P.g2],
          [138, 178, 0.55, P.accent],
          [156, 158, -0.35, P.paperDim],
          [124, 148, 0.85, P.accent],
          [172, 134, -0.68, P.g2],
          [146, 114, 0.42, P.accent],
          [116, 108, -0.82, P.g2]
        ];
        for (const [cx, cy, rot, col] of tumbling) {
          drawChip(cx, cy, 16, 6.4, col, rot);
        }
        // Motion engraving arcs
        ctx.strokeStyle = P.g4; ctx.lineWidth = 0.7; ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(148, 206); ctx.quadraticCurveTo(132, 152, 112, 102);
        ctx.moveTo(154, 200); ctx.quadraticCurveTo(174, 154, 182, 126);
        ctx.stroke();
        ctx.globalAlpha = 1;
        // Foreground scattered chips
        drawChip(122, 306, 15, 6, P.g2, 0.12);
        drawChip(162, 314, 15, 6, P.accent, -0.18);
        stipple(ctx, ICX, 150, 56, 52, 26, P.g4, rng, 0.7, 0.3);
      }
    },
    // 8: 百家乐搓牌瞬
    {
      title: "搓牌",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        // Dramatic spotlight on green baccarat felt
        ctx.fillStyle = rGrad(ctx, ICX, 196, 8, 132, [0, "#296854", 0.5, "#153a2e", 1, "#0a1c16"]);
        ctx.fillRect(IX, IY, IW, IH);
        sunburst(ctx, ICX, 194, 34, 135, 42, P.g4, 0.5, 0.22);

        // Engraved curved felt betting arc ("BANKER / PLAYER")
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(ICX, 344, 122, -Math.PI * 0.82, -Math.PI * 0.18); ctx.stroke();
        ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.arc(ICX, 344, 115, -Math.PI * 0.82, -Math.PI * 0.18); ctx.stroke();

        // Main baccarat card being peeled/squeezed upward!
        ctx.save();
        ctx.translate(ICX, 202);
        // Cast shadow
        ctx.fillStyle = "#06120eaa";
        ctx.beginPath();
        ctx.moveTo(-48, -68); ctx.lineTo(54, -64); ctx.lineTo(58, 76); ctx.lineTo(-42, 74);
        ctx.closePath(); ctx.fill();

        // Card back portion (crimson engraved guilloche) lying flat at top
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(-50, -72); c.lineTo(50, -72);
          c.lineTo(50, 12); c.lineTo(-50, 12);
          c.closePath();
        }, { fill: "#751e27", stroke: P.ink, lw: 1.2, hatch: { x: -50, y: -72, w: 100, h: 84, angle: 45, step: 4, color: P.g3, alpha: 0.45, cross: true } });
        ctx.strokeStyle = P.paper; ctx.lineWidth = 1;
        ctx.strokeRect(-45, -67, 90, 74);

        // Curled bottom flap revealing the warm-ivory face & Natural 9 crimson hearts!
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(-50, 10);
          c.bezierCurveTo(-22, -8, 22, -8, 50, 10);
          c.lineTo(44, 70);
          c.bezierCurveTo(18, 54, -18, 54, -44, 70);
          c.closePath();
        }, { fill: vGrad(ctx, -6, 70, [0, "#d4c09b", 0.35, "#faf0da", 1, "#eedbb8"]), stroke: P.ink, lw: 1.2 });

        // Revealed pips peeking under the curl (3-column baccarat "Natural 9" silhouette)
        const pips = [[-22, 16], [22, 16], [0, 26], [-22, 36], [22, 36], [-22, 52], [22, 52]];
        for (const [px, py] of pips) drawSuit(ctx, 1, px, py, 5.5, P.accent);

        // Engraved tuxedo-cuffed thumbs pressing the curled card corners
        for (const side of [-1, 1]) {
          // Dark tuxedo sleeve cuff
          ctx.fillStyle = "#181316";
          ctx.beginPath();
          ctx.moveTo(side * 66, 74); ctx.lineTo(side * 46, 58);
          ctx.lineTo(side * 38, 76); ctx.lineTo(side * 58, 96);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = gilt; ctx.lineWidth = 0.85; ctx.stroke();
          // White French shirt cuff & gold cufflink
          ctx.fillStyle = P.paper;
          ctx.beginPath();
          ctx.moveTo(side * 50, 62); ctx.lineTo(side * 42, 56);
          ctx.lineTo(side * 34, 72); ctx.lineTo(side * 42, 78);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = gilt;
          ctx.beginPath(); ctx.arc(side * 43, 68, 2, 0, TAU); ctx.fill();
          // Sculpted thumb pressing the peeled corner
          engraveShape(ctx, c => {
            c.beginPath();
            c.moveTo(side * 44, 56);
            c.bezierCurveTo(side * 32, 46, side * 20, 48, side * 20, 58);
            c.bezierCurveTo(side * 20, 66, side * 30, 72, side * 38, 74);
            c.closePath();
          }, { fill: "#ebd5b3", stroke: P.ink, lw: 0.95, hatch: { x: -46, y: 46, w: 92, h: 32, angle: side * 30, step: 3.2, color: P.ink, alpha: 0.25 } });
        }
        ctx.restore();
        drawStar(ctx, ICX, 228, 5, P.g4, 0.9);
        stipple(ctx, ICX, 212, 46, 26, 26, P.g4, rng, 0.7, 0.35);
      }
    },
    // 9: 魔法时刻波峰
    {
      title: "魔法时刻",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        // Antique engraved chart parchment over deep crimson-slate
        skyPlate(ctx, IX, IY, IW, IH, [0, "#241117", 0.45, "#4f1e26", 0.75, "#193b30", 1, "#0d1f19"], P.ink, 0.32);

        // Fine engraved coordinate grid
        ctx.strokeStyle = P.g3; ctx.lineWidth = 0.45; ctx.globalAlpha = 0.38;
        for (let gx = IX + 14; gx < IX + IW; gx += 16) {
          ctx.beginPath(); ctx.moveTo(gx, IY + 12); ctx.lineTo(gx, IY + IH - 12); ctx.stroke();
        }
        for (let gy = IY + 18; gy < IY + IH; gy += 18) {
          ctx.beginPath(); ctx.moveTo(IX + 8, gy); ctx.lineTo(IX + IW - 8, gy); ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Zero equilibrium axis
        ctx.strokeStyle = P.paper; ctx.lineWidth = 0.9; ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.moveTo(IX + 8, 228); ctx.lineTo(IX + IW - 8, 228); ctx.stroke();
        ctx.setLineDash([]);

        // Area fill under the "Fluctuation Wave" curve
        const pts = [
          [66, 232], [82, 220], [96, 240], [112, 204], [126, 174],
          [142, 128], [156, 102], [168, 144], [180, 198], [194, 264], [212, 304], [234, 326]
        ];
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(pts[0][0], 228);
          for (const [px, py] of pts) c.lineTo(px, py);
          c.lineTo(234, 228);
          c.closePath();
        }, { fill: "#d8a85226", hatch: { angle: 45, step: 3.6, color: P.g4, alpha: 0.34 } });

        // Bold gilded fluctuation curve
        ctx.strokeStyle = gilt; ctx.lineWidth = 2.2;
        ctx.beginPath();
        pts.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
        ctx.stroke();

        // Blazing 9-ray "Magic Moment" star at peak (156, 102)
        sunburst(ctx, 156, 102, 5, 42, 18, P.g4, 0.75, 0.75);
        drawStar(ctx, 156, 102, 10, P.paper, 0.95);
        drawSuit(ctx, 1, 156, 102, 4.5, P.accent);

        // Plunging abyss cross-hatch shadow bottom right
        crossHatch(ctx, 172, 242, 64, 96, 40, -40, 3.8, P.ink, 0.65, 0.55);

        // Engraved wave data nodes
        for (const [px, py] of pts) {
          ctx.fillStyle = py < 228 ? P.g4 : P.accent;
          ctx.beginPath(); ctx.arc(px, py, 2.3, 0, TAU); ctx.fill();
          ctx.strokeStyle = P.ink; ctx.lineWidth = 0.65; ctx.stroke();
        }
        stipple(ctx, 156, 102, 34, 34, 28, P.g4, rng, 0.8, 0.55);
      }
    },
    // 10: 四十八时燃灯
    {
      title: "四十八小时",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, IH, [0, "#1c0e13", 0.5, "#3e1920", 1, "#162d26"], P.ink, 0.32);

        // Radiant glow around windowless VIP crystal chandelier
        ctx.fillStyle = rGrad(ctx, ICX, 118, 4, 82, [0, "#fff2c6cc", 0.4, "#d8a85255", 1, "#d8a85200"]);
        ctx.beginPath(); ctx.arc(ICX, 118, 82, 0, TAU); ctx.fill();

        // Tiered VIP crystal chandelier
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(ICX, IY); ctx.lineTo(ICX, 148); ctx.stroke();
        for (const [cy, rw] of [[96, 26], [122, 48], [142, 30]]) {
          ctx.beginPath(); ctx.ellipse(ICX, cy, rw, 7, 0, 0, TAU); ctx.stroke();
          // Crystal drops
          for (let x = ICX - rw; x <= ICX + rw; x += 8) {
            ctx.fillStyle = P.paper;
            ctx.beginPath(); ctx.ellipse(x, cy + 8, 1.8, 4.2, 0, 0, TAU); ctx.fill();
          }
        }
        // Burning candle tips
        for (const [cx, cy] of [[104, 112], [126, 110], [174, 110], [196, 112], [150, 86]]) {
          ctx.fillStyle = P.paper; ctx.fillRect(cx - 1.5, cy, 3, 10);
          ctx.fillStyle = "#ffe89e";
          ctx.beginPath(); ctx.ellipse(cx, cy - 3.5, 2.2, 4.2, 0, 0, TAU); ctx.fill();
        }

        // Emerald table below
        ctx.fillStyle = "#163c30";
        ctx.fillRect(IX, 264, IW, 76);
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(IX, 264); ctx.lineTo(IX + IW, 264); ctx.stroke();

        // Central tall brass 48-hour hourglass
        ctx.fillStyle = gilt;
        ctx.fillRect(126, 184, 48, 6);
        ctx.fillRect(126, 290, 48, 6);
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(132, 190); ctx.lineTo(132, 290);
        ctx.moveTo(168, 190); ctx.lineTo(168, 290);
        ctx.stroke();
        // Glass bulbs
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(135, 190); c.lineTo(165, 190);
          c.bezierCurveTo(165, 224, 152, 234, 152, 240);
          c.bezierCurveTo(152, 246, 165, 256, 165, 290);
          c.lineTo(135, 290);
          c.bezierCurveTo(135, 256, 148, 246, 148, 240);
          c.bezierCurveTo(148, 234, 135, 224, 135, 190);
          c.closePath();
        }, { fill: "#f7ecd222", stroke: P.paper, lw: 1 });
        // Trickling golden sand
        ctx.fillStyle = P.g2;
        ctx.beginPath(); ctx.moveTo(143, 224); ctx.lineTo(157, 224); ctx.lineTo(150, 238); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(150, 260); ctx.lineTo(164, 289); ctx.lineTo(136, 289); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = P.g4; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(150, 238); ctx.lineTo(150, 264); ctx.stroke();

        // Whisky glass left & untouched espresso cup right
        ctx.fillStyle = "#c9853488";
        ctx.fillRect(82, 266, 24, 28);
        ctx.strokeStyle = P.paper; ctx.lineWidth = 0.9; ctx.strokeRect(80, 256, 28, 40);
        // Espresso cup & saucer
        ctx.fillStyle = P.paper;
        ctx.beginPath(); ctx.ellipse(208, 296, 18, 4.5, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(208, 280, 11, 0, Math.PI); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = P.ink; ctx.stroke();
        stipple(ctx, ICX, 152, 54, 28, 28, P.g4, rng, 0.75, 0.45);
      }
    },
    // J: 叠码仔金匣
    {
      title: "叠码仔",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, IH, [0, "#1c0e13", 0.55, "#461b23", 1, "#17342a"], P.ink, 0.32);

        // Open velvet-lined brass attaché case (top lid angled open)
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(82, 186); c.lineTo(94, 102); c.lineTo(206, 102); c.lineTo(218, 186);
          c.closePath();
        }, { fill: "#5e1a22", stroke: gilt, lw: 1.5, hatch: { angle: 45, step: 4.5, color: P.ink, alpha: 0.35 } });
        // Brass inner lid lining & crest
        ctx.strokeStyle = gilt; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(90, 180); ctx.lineTo(100, 110); ctx.lineTo(200, 110); ctx.lineTo(210, 180); ctx.closePath(); ctx.stroke();
        drawSuit(ctx, 1, ICX, 144, 13, P.g2, P.ink, 0.9);

        // Lower attaché tray packed with rectangular VIP chip plaques
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(78, 190); c.lineTo(222, 190); c.lineTo(228, 294); c.lineTo(72, 294);
          c.closePath();
        }, { fill: "#18392e", stroke: gilt, lw: 1.6 });

        // 3 tidy rows of high-denomination chip plaques
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 4; c++) {
            const px = 86 + c * 33;
            const py = 200 + r * 28;
            ctx.fillStyle = (r + c) % 2 === 0 ? P.accent : P.g2;
            ctx.fillRect(px, py, 27, 22);
            ctx.strokeStyle = P.ink; ctx.lineWidth = 0.85; ctx.strokeRect(px, py, 27, 22);
            ctx.strokeStyle = P.paper; ctx.lineWidth = 0.5; ctx.strokeRect(px + 3, py + 3, 21, 16);
          }
        }

        // Ornate brass VIP room key resting across bottom edge
        ctx.save();
        ctx.translate(ICX, 314);
        ctx.fillStyle = gilt;
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.arc(-34, 0, 11, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#1a2e27";
        ctx.beginPath(); ctx.arc(-34, 0, 5, 0, TAU); ctx.fill();
        ctx.fillStyle = gilt;
        ctx.fillRect(-23, -2.5, 62, 5);
        ctx.fillRect(22, 2.5, 5, 9);
        ctx.fillRect(32, 2.5, 5, 11);
        ctx.strokeRect(-23, -2.5, 62, 5);
        ctx.restore();
        stipple(ctx, ICX, 144, 52, 28, 24, P.g4, rng, 0.75, 0.4);
      }
    },
    // Q: 华克山庄九亿
    {
      title: "华克山庄",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, 206, [0, "#1c0f15", 0.52, "#4b1f29", 1, "#a77045"], P.ink, 0.3);

        // Nine radiant stars forming a crescent crown in the Seoul night sky (9 亿)
        for (let i = 0; i < 9; i++) {
          const a = -Math.PI * 0.85 + (i / 8) * Math.PI * 0.7;
          drawStar(ctx, ICX + Math.cos(a) * 62, 144 + Math.sin(a) * 44, i === 4 ? 5.2 : 3.4, P.g4, 0.92);
        }

        // Wooded Achasan hillside silhouette
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(IX, 238);
          c.quadraticCurveTo(106, 186, ICX, 174);
          c.quadraticCurveTo(196, 186, IX + IW, 238);
          c.lineTo(IX + IW, 260); c.lineTo(IX, 260);
          c.closePath();
        }, { fill: "#1d3129", stroke: P.ink, lw: 1, hatch: { angle: 35, step: 4, color: P.ink, alpha: 0.4 } });

        // Walkerhill hillside casino hotel & pavilion roof
        engraveShape(ctx, c => {
          c.beginPath();
          c.rect(108, 152, 84, 42);
        }, { fill: "#2e1a1f", stroke: gilt, lw: 1.1 });
        // Gently upturned Korean eaves cap
        ctx.fillStyle = P.accent;
        ctx.beginPath();
        ctx.moveTo(100, 154); ctx.quadraticCurveTo(ICX, 134, 200, 154);
        ctx.lineTo(192, 158); ctx.lineTo(108, 158); ctx.closePath();
        ctx.fill(); ctx.strokeStyle = gilt; ctx.lineWidth = 0.9; ctx.stroke();
        // Lit VIP suites
        ctx.fillStyle = P.g4;
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 6; c++) {
            ctx.fillRect(114 + c * 12, 162 + r * 9, 7, 5);
          }
        }

        // Winding Han River & illuminated suspension bridge below
        ctx.fillStyle = vGrad(ctx, 246, 340, [0, "#183831", 1, "#0c1e1a"]);
        ctx.fillRect(IX, 246, IW, 94);
        hatchBox(ctx, IX, 246, IW, 94, 0, 3.6, P.g4, 0.45, 0.2);

        ctx.strokeStyle = gilt; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(IX, 268); ctx.lineTo(IX + IW, 268); ctx.stroke();
        for (const px of [104, 150, 196]) {
          ctx.beginPath(); ctx.moveTo(px, 248); ctx.lineTo(px, 276); ctx.stroke();
        }

        // Foreground crescent of gleaming stacked chips (3000万 -> 9亿)
        for (let i = 0; i < 7; i++) {
          const sx = 86 + i * 21;
          const h = 14 + Math.sin((i / 6) * Math.PI) * 26;
          ctx.fillStyle = i % 2 === 0 ? gilt : P.accent;
          ctx.fillRect(sx - 7, 330 - h, 14, h);
          ctx.strokeStyle = P.ink; ctx.lineWidth = 0.8; ctx.strokeRect(sx - 7, 330 - h, 14, h);
          for (let sy = 330 - h + 4; sy < 330; sy += 4.5) {
            ctx.beginPath(); ctx.moveTo(sx - 7, sy); ctx.lineTo(sx + 7, sy); ctx.stroke();
          }
        }
        stipple(ctx, ICX, 290, 58, 18, 22, P.g4, rng, 0.7, 0.32);
      }
    },
    // K: 吸收壁归零座
    {
      title: "归零",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, 226, [0, "#140a0e", 0.55, "#36141b", 1, "#1e1215"], P.ink, 0.34);

        // Solitary spotlight beam onto an empty high-roller throne
        ctx.fillStyle = vGrad(ctx, IY, 272, [0, "#f5dfa644", 0.7, "#c99a5418", 1, "#c99a5400"]);
        ctx.beginPath();
        ctx.moveTo(124, IY); ctx.lineTo(176, IY); ctx.lineTo(222, 272); ctx.lineTo(78, 272);
        ctx.closePath(); ctx.fill();

        // High-backed tufted crimson velvet VIP chair (empty)
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(106, 254); c.lineTo(102, 134);
          c.quadraticCurveTo(ICX, 102, 198, 134);
          c.lineTo(194, 254); c.closePath();
        }, { fill: "#6e1c25", stroke: gilt, lw: 1.6, hatch: { x: 102, y: 112, w: 96, h: 142, angle: 45, step: 6, color: P.ink, alpha: 0.3, cross: true } });

        // Tufted diamond quilting buttons
        ctx.fillStyle = P.g2;
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 3; c++) {
            const bx = 124 + c * 26 + (r % 2 ? 0 : 0);
            const by = 142 + r * 24;
            ctx.beginPath(); ctx.arc(bx, by, 1.8, 0, TAU); ctx.fill();
          }
        }
        // Chair armrests & gilded crown finial
        ctx.fillStyle = "#4d141b";
        ctx.fillRect(92, 212, 14, 46);
        ctx.fillRect(194, 212, 14, 46);
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.2;
        ctx.strokeRect(92, 212, 14, 46);
        ctx.strokeRect(194, 212, 14, 46);
        drawSuit(ctx, 1, ICX, 114, 8, gilt, P.ink, 0.8);

        // Upturned empty baccarat shoe on table edge
        ctx.fillStyle = "#193a2f";
        ctx.fillRect(IX, 256, IW, 32);
        ctx.save();
        ctx.translate(184, 266);
        ctx.rotate(-0.24);
        ctx.fillStyle = "#26181a";
        ctx.fillRect(-18, -10, 36, 18);
        ctx.strokeStyle = gilt; ctx.lineWidth = 0.9; ctx.strokeRect(-18, -10, 36, 18);
        ctx.restore();

        // Stark horizontal "Absorbing Barrier (0)" abyss below
        ctx.fillStyle = "#0b0a0c";
        ctx.fillRect(IX, 288, IW, 52);
        crossHatch(ctx, IX, 288, IW, 52, 45, -45, 3.6, "#3b2024", 0.55, 0.5);
        // Glowing gold boundary line with "0" medallion
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(IX, 288); ctx.lineTo(IX + IW, 288); ctx.stroke();
        ctx.fillStyle = "#120c0e";
        ctx.beginPath(); ctx.arc(ICX, 288, 12, 0, TAU); ctx.fill();
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.1; ctx.stroke();
        ctx.fillStyle = P.g4;
        ctx.font = "bold 12px Georgia, serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("0", ICX, 288.5);
        stipple(ctx, ICX, 174, 48, 42, 24, P.g4, rng, 0.7, 0.25);
      }
    }
  ];

  // ============================================================================
  // SUIT 2: CLUBS (梅花) — 造纸厂与纸卷 (Paper Mill & Paper Rolls)
  // ============================================================================
  const CLUBS = [
    // A: 三岛巨卷徽记
    {
      title: "三岛纸卷",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, 166, [0, "#1c2d2e", 0.55, "#42615d", 1, "#cbb184"], P.ink, 0.28);
        sunburst(ctx, ICX, 152, 22, 122, 44, P.g4, 0.55, 0.28);

        // Distant Mishima mill chimneys on horizon
        ctx.fillStyle = "#203133";
        ctx.fillRect(76, 118, 9, 64);
        ctx.fillRect(92, 130, 7, 52);
        ctx.fillRect(204, 124, 9, 58);
        // Steam curls
        ctx.strokeStyle = P.paper; ctx.lineWidth = 1.4; ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(80, 116); ctx.bezierCurveTo(90, 96, 114, 102, 128, 88);
        ctx.moveTo(208, 122); ctx.bezierCurveTo(196, 102, 182, 106, 172, 92);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Industrial concrete floor
        ctx.fillStyle = "#243536";
        ctx.fillRect(IX, 232, IW, 108);
        hatchBox(ctx, IX, 232, IW, 108, 0, 4.2, P.ink, 0.55, 0.35);

        // Colossal Jumbo Paper Roll (3/4 cylindrical engraving)
        // Cylinder side body
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(114, 156); c.lineTo(204, 156);
          c.ellipse(204, 200, 18, 44, 0, -Math.PI / 2, Math.PI / 2);
          c.lineTo(114, 244);
          c.closePath();
        }, { fill: vGrad(ctx, 156, 244, [0, "#fbf4e3", 0.45, "#ebd9b7", 0.82, "#b4976b", 1, "#79603e"]), stroke: P.ink, lw: 1.2 });
        // Curved contour lines along paper cylinder
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.55; ctx.globalAlpha = 0.32;
        for (const cy of [170, 186, 214, 228, 236]) {
          ctx.beginPath(); ctx.moveTo(126, cy); ctx.lineTo(212, cy); ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Front wound paper face (concentric rings)
        engraveShape(ctx, c => {
          c.beginPath(); c.ellipse(114, 200, 26, 44, 0, 0, TAU);
        }, { fill: "#f6ebd4", stroke: P.ink, lw: 1.25 });
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.55; ctx.globalAlpha = 0.52;
        for (let r = 0.86; r > 0.28; r -= 0.12) {
          ctx.beginPath(); ctx.ellipse(114, 200, 26 * r, 44 * r, 0, 0, TAU); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        // Dark brass hollow core
        ctx.fillStyle = "#192426";
        ctx.beginPath(); ctx.ellipse(114, 200, 7.5, 13, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.4; ctx.stroke();

        // Unfurling bright white paper ribbon cascading down into a gilded Club emblem
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(116, 244); c.lineTo(204, 244);
          c.bezierCurveTo(214, 276, 178, 294, 186, 330);
          c.lineTo(106, 330);
          c.bezierCurveTo(100, 294, 126, 276, 116, 244);
          c.closePath();
        }, { fill: vGrad(ctx, 244, 330, [0, "#d8c39b", 0.35, "#faf3e2", 1, "#e7d5b2"]), stroke: P.ink, lw: 1.1 });

        drawSuit(ctx, 2, 148, 294, 16, P.ink, gilt, 1.1);
        stipple(ctx, ICX, 116, 56, 24, 22, P.paper, rng, 0.75, 0.35);
      }
    },
    // 2: 爱媛千坪旧宅
    {
      title: "爱媛旧宅",
      draw(ctx, P, rng) {
        skyPlate(ctx, IX, IY, IW, 165, [0, "#24393b", 0.6, "#5c7873", 1, "#dfc699"], P.ink, 0.28);

        // Distant Shikoku mountains
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(IX, 210);
          c.quadraticCurveTo(108, 148, 162, 178);
          c.quadraticCurveTo(204, 152, IX + IW, 198);
          c.lineTo(IX + IW, 224); c.lineTo(IX, 224);
          c.closePath();
        }, { fill: "#385250", stroke: P.ink, lw: 0.9, hatch: { angle: 45, step: 4.5, color: P.ink, alpha: 0.3 } });

        // Grand 1200-tsubo Ehime estate sweeping tiled roof (Irimoya)
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(74, 222); c.quadraticCurveTo(96, 200, 118, 166);
          c.lineTo(182, 166); c.quadraticCurveTo(204, 200, 226, 222);
          c.closePath();
        }, { fill: "#1e2e30", stroke: P.ink, lw: 1.2, hatch: { angle: 0, step: 4.2, color: P.ink, alpha: 0.45 } });
        ctx.fillStyle = P.g2; ctx.fillRect(114, 163, 72, 4);

        // White plaster mansion walls & dark wood beams
        ctx.fillStyle = P.paper;
        ctx.fillRect(88, 222, 124, 46);
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1; ctx.strokeRect(88, 222, 124, 46);
        for (const vx of [118, 150, 182]) {
          ctx.beginPath(); ctx.moveTo(vx, 222); ctx.lineTo(vx, 268); ctx.stroke();
        }

        // Stone courtyard & garden wall
        ctx.fillStyle = "#314242";
        ctx.fillRect(IX, 268, IW, 72);
        hatchBox(ctx, IX, 268, IW, 72, 0, 4.5, P.ink, 0.5, 0.34);

        // Gnarled coastal pine branch reaching from upper left
        ctx.strokeStyle = P.ink; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(IX, 118); ctx.quadraticCurveTo(98, 110, 128, 134); ctx.stroke();
        for (const [px, py, rx] of [[86, 108, 22], [116, 124, 24], [134, 136, 16]]) {
          ctx.fillStyle = "#203835";
          ctx.beginPath(); ctx.ellipse(px, py, rx, 9, 0, 0, TAU); ctx.fill();
          ctx.strokeStyle = P.ink; ctx.lineWidth = 0.8; ctx.stroke();
        }

        // Stark diagonal Spartan father's golf club leaning across the courtyard
        ctx.save();
        ctx.strokeStyle = P.g4; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(196, 198); ctx.lineTo(126, 322); ctx.stroke();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(196, 198); ctx.lineTo(126, 322); ctx.stroke();
        // Golf iron head
        ctx.fillStyle = P.g2;
        ctx.beginPath();
        ctx.moveTo(126, 322); ctx.lineTo(106, 326); ctx.quadraticCurveTo(100, 322, 106, 315);
        ctx.lineTo(122, 314); ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Leather grip
        ctx.strokeStyle = P.accent2; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(196, 198); ctx.lineTo(181, 224); ctx.stroke();
        ctx.restore();
        stipple(ctx, ICX, 114, 52, 24, 20, P.paper, rng, 0.7, 0.32);
      }
    },
    // 3: 临海烟囱白雾
    {
      title: "临海纸厂",
      draw(ctx, P, rng) {
        skyPlate(ctx, IX, IY, IW, 200, [0, "#1c2f32", 0.55, "#4e6d69", 1, "#d8bd8e"], P.ink, 0.28);

        // Three tall Mishima striped smokestacks
        const stacks = [[96, 112, 11], [132, 92, 14], [174, 122, 10]];
        for (const [sx, sy, sw] of stacks) {
          engraveShape(ctx, c => {
            c.beginPath();
            c.moveTo(sx - sw * 0.42, sy); c.lineTo(sx + sw * 0.42, sy);
            c.lineTo(sx + sw * 0.65, 226); c.lineTo(sx - sw * 0.65, 226);
            c.closePath();
          }, { fill: P.paperDim, stroke: P.ink, lw: 1 });
          // Red industrial aviation warning bands
          ctx.fillStyle = P.accent2;
          for (let by = sy + 12; by < sy + 52; by += 18) {
            ctx.fillRect(sx - sw * 0.48, by, sw * 0.96, 8);
          }
          // Billowing sculptural white steam plumes drifting rightward
          for (let p = 0; p < 5; p++) {
            const px = sx + p * 16 + 4;
            const py = sy - 8 - p * 6;
            const pr = 7 + p * 3.2;
            ctx.fillStyle = P.paper;
            ctx.globalAlpha = 0.82 - p * 0.1;
            ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
            ctx.strokeStyle = P.mid; ctx.lineWidth = 0.65; ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }

        // Vast factory sawtooth mill roofs along waterfront
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(IX, 236); c.lineTo(IX, 208);
          for (let x = IX; x < IX + IW; x += 22) {
            c.lineTo(x + 12, 196); c.lineTo(x + 22, 208);
          }
          c.lineTo(IX + IW, 236); c.closePath();
        }, { fill: "#1d2d2f", stroke: P.ink, lw: 1, hatch: { angle: 45, step: 4, color: P.ink, alpha: 0.4 } });

        // Seto Inland Sea harbor & paper-pulp freighter ship
        ctx.fillStyle = vGrad(ctx, 236, 340, [0, "#314d4d", 0.5, "#1e3436", 1, "#122124"]);
        ctx.fillRect(IX, 236, IW, 104);
        hatchBox(ctx, IX, 236, IW, 104, 0, 3.8, P.paper, 0.45, 0.22);

        // Cargo ship docked at Mishima quay
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(96, 276); c.lineTo(212, 276);
          c.lineTo(202, 294); c.lineTo(106, 294);
          c.closePath();
        }, { fill: P.accent2, stroke: P.ink, lw: 1.1 });
        ctx.fillStyle = P.paper;
        ctx.fillRect(174, 256, 24, 20);
        ctx.strokeStyle = P.ink; ctx.strokeRect(174, 256, 24, 20);
        // Deck cranes
        ctx.strokeStyle = P.g2; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(132, 276); ctx.lineTo(132, 250); ctx.lineTo(154, 258);
        ctx.stroke();

        // Shimmering sea reflections
        ctx.strokeStyle = P.g4; ctx.lineWidth = 0.85; ctx.globalAlpha = 0.55;
        for (let i = 0; i < 12; i++) {
          const ry = 300 + i * 3.4;
          ctx.beginPath(); ctx.moveTo(98 + rng() * 24, ry); ctx.lineTo(192 - rng() * 28, ry); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    },
    // 4: 三百亿抄纸机
    {
      title: "抄纸机",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        // Industrial machine hall backdrop
        skyPlate(ctx, IX, IY, IW, IH, [0, "#192729", 0.5, "#2d4445", 1, "#162324"], P.ink, 0.34);

        // Overhead steel gantry trusses
        ctx.strokeStyle = P.tint2; ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(IX, 86); ctx.lineTo(IX + IW, 86);
        ctx.moveTo(IX, 102); ctx.lineTo(IX + IW, 102);
        for (let tx = IX; tx < IX + IW; tx += 16) {
          ctx.moveTo(tx, 86); ctx.lineTo(tx + 16, 102);
          ctx.moveTo(tx + 16, 86); ctx.lineTo(tx, 102);
        }
        ctx.stroke();

        // Cast-iron side frame housing
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(72, 326); c.lineTo(72, 134); c.lineTo(228, 134); c.lineTo(228, 326);
          c.closePath();
        }, { fill: "#203234", stroke: P.ink, lw: 1.2, hatch: { angle: 45, step: 5, color: P.ink, alpha: 0.35 } });

        // Continuous bright taut paper web threading through bronze drying cylinders!
        const cyls = [
          [104, 174, 24], [164, 174, 24],
          [134, 224, 24], [194, 224, 24],
          [104, 276, 24], [164, 276, 24]
        ];
        // Taut paper ribbon S-path behind/around rollers
        ctx.strokeStyle = P.paper;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(IX, 150);
        ctx.lineTo(104, 150); ctx.lineTo(164, 150);
        ctx.lineTo(188, 174); ctx.lineTo(134, 200);
        ctx.lineTo(194, 200); ctx.lineTo(218, 224);
        ctx.lineTo(104, 252); ctx.lineTo(164, 252);
        ctx.lineTo(IX + IW, 286);
        ctx.stroke();

        // Massive engraved bronze drying cylinders
        for (const [cx, cy, r] of cyls) {
          engraveShape(ctx, c => { c.beginPath(); c.arc(cx, cy, r, 0, TAU); }, {
            fill: rGrad(ctx, cx - 6, cy - 6, 2, r, [0, P.g4, 0.55, P.g3, 1, "#4e361c"]),
            stroke: P.ink, lw: 1.2
          });
          // Concentric machined rings & bolt rivets
          ctx.strokeStyle = P.ink; ctx.lineWidth = 0.65;
          ctx.beginPath(); ctx.arc(cx, cy, r * 0.68, 0, TAU); ctx.stroke();
          ctx.fillStyle = "#192628";
          ctx.beginPath(); ctx.arc(cx, cy, 5.5, 0, TAU); ctx.fill();
          ctx.strokeStyle = gilt; ctx.lineWidth = 0.9; ctx.stroke();
          for (let b = 0; b < 6; b++) {
            const a = (b * Math.PI) / 3;
            ctx.fillStyle = P.ink;
            ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82, 1.3, 0, TAU); ctx.fill();
          }
        }
        stipple(ctx, ICX, 120, 62, 16, 24, P.paper, rng, 0.75, 0.3);
      }
    },
    // 5: 纸浆蒸煮巨釜
    {
      title: "蒸煮釜",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, 210, [0, "#1c2c2d", 0.55, "#425e5b", 1, "#c9ac7f"], P.ink, 0.28);

        // Twin giant riveted pulp digester towers
        for (const [tx, ty, tw] of [[104, 102, 42], [174, 118, 38]]) {
          engraveShape(ctx, c => {
            c.beginPath();
            c.arc(tx, ty + tw / 2, tw / 2, Math.PI, 0);
            c.lineTo(tx + tw / 2, 262);
            c.lineTo(tx - tw / 2, 262);
            c.closePath();
          }, {
            fill: vGrad(ctx, ty, 262, [0, "#667e79", 0.5, "#3a5250", 1, "#1e2e2f"]),
            stroke: P.ink, lw: 1.2,
            hatch: { x: tx - tw / 2, y: ty, w: tw, h: 165, angle: 90, step: 4.5, color: P.ink, alpha: 0.32 }
          });
          // Horizontal riveted boiler seams
          ctx.strokeStyle = gilt; ctx.lineWidth = 0.85;
          for (let ry = ty + 34; ry < 252; ry += 28) {
            ctx.beginPath(); ctx.moveTo(tx - tw / 2, ry); ctx.lineTo(tx + tw / 2, ry); ctx.stroke();
          }
        }

        // Steel catwalk bridge & piping between towers
        ctx.strokeStyle = P.ink; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(125, 164); ctx.lineTo(155, 164);
        ctx.moveTo(125, 214); ctx.lineTo(155, 214);
        ctx.stroke();

        // Brass steam pressure gauge in upper right foreground
        ctx.save();
        ctx.translate(202, 104);
        ctx.fillStyle = gilt;
        ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAU); ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = P.paper;
        ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); ctx.fill();
        for (let a = -2.4; a <= 0.8; a += 0.4) {
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 9.5, Math.sin(a) * 9.5);
          ctx.lineTo(Math.cos(a) * 12.5, Math.sin(a) * 12.5);
          ctx.stroke();
        }
        ctx.strokeStyle = P.accent2; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(7, -6); ctx.stroke();
        ctx.restore();

        // Stacked pine timber logs at the base (raw wood pulp)
        ctx.fillStyle = "#263332";
        ctx.fillRect(IX, 260, IW, 80);
        const rows = [[78, 322, 11], [86, 304, 10], [94, 286, 9]];
        for (const [sx, sy, cnt] of rows) {
          for (let i = 0; i < cnt; i++) {
            const lx = sx + i * 14.5;
            ctx.fillStyle = i % 2 ? "#c79b61" : "#b08046";
            ctx.beginPath(); ctx.arc(lx, sy, 7.2, 0, TAU); ctx.fill();
            ctx.strokeStyle = P.ink; ctx.lineWidth = 0.85; ctx.stroke();
            ctx.beginPath(); ctx.arc(lx, sy, 3.6, 0, TAU); ctx.stroke();
          }
        }
        stipple(ctx, 118, 92, 34, 18, 22, P.paper, rng, 0.9, 0.5);
      }
    },
    // 6: 雨天银行收伞
    {
      title: "雨中收伞",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, IH, [0, "#1d3134", 0.5, "#446263", 1, "#1e2e30"], P.ink, 0.3);

        // Pale storm break glow behind snatched umbrella so silhouette pops cleanly
        ctx.fillStyle = rGrad(ctx, 156, 148, 4, 66, [0, "#efe4c855", 0.6, "#8fa8a422", 1, "#263a3c00"]);
        ctx.beginPath(); ctx.arc(156, 148, 66, 0, TAU); ctx.fill();

        // Storm clouds top
        for (const [cx, cy, rx] of [[104, 92, 36], [150, 84, 44], [196, 94, 34]]) {
          ctx.fillStyle = "#162426";
          ctx.beginPath(); ctx.ellipse(cx, cy, rx, 15, 0, 0, TAU); ctx.fill();
        }

        // Gentleman's umbrella pulled upward & snatched away into storm wind
        ctx.save();
        ctx.translate(158, 150);
        ctx.rotate(0.28);
        // Canopy inverted/tugged upward with warm gilt rib highlights
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(-50, 10);
          c.quadraticCurveTo(0, -46, 50, 10);
          c.quadraticCurveTo(25, -4, 0, 6);
          c.quadraticCurveTo(-25, -4, -50, 10);
          c.closePath();
        }, { fill: "#18272b", stroke: P.paperDim, lw: 1.15, hatch: { x: -50, y: -46, w: 100, h: 58, angle: 45, step: 3.8, color: P.ink, alpha: 0.4 } });
        // Highlighted umbrella rib seams
        ctx.strokeStyle = P.g2; ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(0, -18); ctx.quadraticCurveTo(-18, -8, -24, 3);
        ctx.moveTo(0, -18); ctx.quadraticCurveTo(18, -8, 24, 3);
        ctx.stroke();
        // Shaft & J-hook cane handle
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -28); ctx.lineTo(0, 56);
        ctx.arc(-8, 56, 8, 0, Math.PI);
        ctx.stroke();
        ctx.restore();

        // Rain-drenched puddle surface below
        ctx.fillStyle = "#162527";
        ctx.fillRect(IX, 266, IW, 74);
        ctx.strokeStyle = P.paperDim; ctx.lineWidth = 0.7; ctx.globalAlpha = 0.45;
        for (const [rx, ry, rw] of [[94, 314, 18], [198, 304, 22], [148, 326, 28]]) {
          ctx.beginPath(); ctx.ellipse(rx, ry, rw, 4.5, 0, 0, TAU); ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Thick 900-billion debt ledger left exposed in the rain below
        ctx.save();
        ctx.translate(ICX - 4, 268);
        ctx.rotate(-0.08);
        engraveShape(ctx, c => { c.beginPath(); c.rect(-46, -24, 92, 52); }, {
          fill: "#6b2f28", stroke: P.ink, lw: 1.2,
          hatch: { x: -46, y: -24, w: 92, h: 52, angle: 45, step: 4.5, color: P.ink, alpha: 0.3 }
        });
        ctx.fillStyle = P.paper;
        ctx.fillRect(-38, -14, 76, 30);
        ctx.strokeStyle = gilt; ctx.lineWidth = 0.9; ctx.strokeRect(-38, -14, 76, 30);
        ctx.fillStyle = P.ink;
        ctx.font = 'bold 12px "Noto Serif SC","Songti SC",Georgia,serif';
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("900億", 0, 1);
        ctx.restore();

        // Torrential slashing diagonal engraved rain
        rainLines(ctx, IX, IY, IW, IH, 88, -0.22, P.paper, rng, 0.42);
      }
    },
    // 7: 柔纸千叠丝缕
    {
      title: "纸巾",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, IH, [0, "#243a3a", 0.55, "#4d6d68", 1, "#2a3e3d"], P.ink, 0.28);

        // Soft floating silk-like Elleair tissue ribbons billowing upward
        const sheets = [
          [150, 232, 86, 128, 122, 92, 174, 108, 198, 224],
          [134, 234, 96, 170, 152, 134, 212, 150, 184, 234],
          [116, 236, 80, 188, 126, 166, 174, 188, 164, 236]
        ];
        sheets.forEach((s, idx) => {
          engraveShape(ctx, c => {
            c.beginPath();
            c.moveTo(s[0], s[1]);
            c.bezierCurveTo(s[2], s[3], s[4], s[5], s[6], s[7]);
            c.quadraticCurveTo(s[8] + 10, (s[7] + s[9]) * 0.5, s[8], s[9]);
            c.closePath();
          }, {
            fill: idx === 0 ? "#fbf5e6" : idx === 1 ? "#f2e5cb" : "#e8d6b4",
            stroke: P.ink, lw: 0.95,
            hatch: { angle: -30 + idx * 20, step: 4.5, color: P.tint, alpha: 0.22 }
          });
        });

        // Delicate botanical fold lines inside the tissue ribbons
        ctx.strokeStyle = P.g3; ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(132, 222); ctx.bezierCurveTo(118, 172, 138, 128, 162, 114);
        ctx.moveTo(158, 224); ctx.bezierCurveTo(154, 180, 176, 156, 196, 152);
        ctx.stroke();

        // Ornate gilded tissue box below in 3/4 perspective
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(84, 246); c.lineTo(150, 224); c.lineTo(216, 246);
          c.lineTo(150, 268); c.closePath();
        }, { fill: "#3c5b57", stroke: P.ink, lw: 1.1 });
        // Oval dispensing slot
        ctx.fillStyle = "#162425";
        ctx.beginPath(); ctx.ellipse(150, 246, 28, 7, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = gilt; ctx.lineWidth = 0.9; ctx.stroke();

        // Left & right box faces
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(84, 246); c.lineTo(150, 268); c.lineTo(150, 316); c.lineTo(84, 294);
          c.closePath();
        }, { fill: "#28403f", stroke: P.ink, lw: 1.1, hatch: { angle: 45, step: 4, color: P.ink, alpha: 0.35 } });
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(150, 268); c.lineTo(216, 246); c.lineTo(216, 294); c.lineTo(150, 316);
          c.closePath();
        }, { fill: "#1d3131", stroke: P.ink, lw: 1.1, hatch: { angle: -45, step: 4, color: P.ink, alpha: 0.4 } });

        // Gold botanical crest on box side
        drawSuit(ctx, 2, 117, 280, 8, gilt, P.ink, 0.7);
        drawSuit(ctx, 2, 183, 280, 8, gilt, P.ink, 0.7);
        stipple(ctx, ICX, 134, 58, 38, 32, P.paper, rng, 0.85, 0.48);
      }
    },
    // 8: 白衣骑士阻击
    {
      title: "白衣骑士",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, 194, [0, "#182729", 0.55, "#3a5554", 1, "#c7ab7c"], P.ink, 0.3);

        // Perspective engraved chessboard below
        const by = 228;
        ctx.fillStyle = "#1b2a2c";
        ctx.fillRect(IX, by, IW, 112);
        for (let r = 0; r < 4; r++) {
          const y1 = by + r * 28, y2 = y1 + 28;
          for (let c = 0; c < 6; c++) {
            const x1 = IX + c * 29;
            ctx.fillStyle = (r + c) % 2 === 0 ? P.paperDim : "#203234";
            ctx.fillRect(x1, y1, 29, 28);
            ctx.strokeStyle = P.ink; ctx.lineWidth = 0.6; ctx.strokeRect(x1, y1, 29, 28);
          }
        }

        // Paper-mill fortress silhouette behind Knight
        ctx.fillStyle = "#263a3b";
        ctx.fillRect(102, 168, 96, 60);
        for (let mx = 102; mx < 198; mx += 16) ctx.fillRect(mx, 158, 10, 10);
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9; ctx.strokeRect(102, 168, 96, 60);

        // Hero Ivory & Gold Chess Knight (White Knight defending Hokuetsu from Oji TOB)
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(118, 256); c.lineTo(182, 256); // plinth base
          c.lineTo(176, 242); c.lineTo(124, 242); c.closePath();
        }, { fill: gilt, stroke: P.ink, lw: 1.1 });

        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(126, 242);
          c.quadraticCurveTo(132, 206, 146, 186);
          c.lineTo(126, 194); // jaw under
          c.lineTo(116, 180); // muzzle
          c.lineTo(128, 156); // forehead
          c.lineTo(136, 134); // ear
          c.lineTo(148, 146); // poll
          c.bezierCurveTo(178, 154, 186, 198, 174, 242);
          c.closePath();
        }, {
          fill: vGrad(ctx, 134, 242, [0, "#fbf4e3", 0.55, "#e6d4b0", 1, "#b49667"]),
          stroke: P.ink, lw: 1.3,
          hatch: { x: 148, y: 146, w: 38, h: 96, angle: 30, step: 3.4, color: P.ink, alpha: 0.28 }
        });
        // Carved eye & bridle
        ctx.fillStyle = P.ink;
        ctx.beginPath(); ctx.arc(136, 162, 2.2, 0, TAU); ctx.fill();
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(122, 178); ctx.lineTo(148, 168); ctx.stroke();

        // Three advancing dark enemy pawns in foreground
        for (const [px, py] of [[88, 304], [150, 316], [212, 304]]) {
          ctx.fillStyle = "#141f22";
          ctx.beginPath(); ctx.arc(px, py - 24, 7.5, 0, TAU); ctx.fill();
          ctx.beginPath();
          ctx.moveTo(px - 12, py); ctx.quadraticCurveTo(px - 6, py - 14, px - 4, py - 18);
          ctx.lineTo(px + 4, py - 18); ctx.quadraticCurveTo(px + 6, py - 14, px + 12, py);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = P.g3; ctx.lineWidth = 0.8; ctx.stroke();
        }
        stipple(ctx, ICX, 118, 55, 22, 22, P.g4, rng, 0.75, 0.35);
      }
    },
    // 9: 七社暗渠通电
    {
      title: "七家子公司",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, IH, [0, "#152325", 0.52, "#2b4244", 1, "#121e20"], P.ink, 0.34);

        // Vintage black executive desk telephone at top center
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(116, 152); c.lineTo(124, 118); c.lineTo(176, 118); c.lineTo(184, 152);
          c.closePath();
        }, { fill: "#141e21", stroke: gilt, lw: 1.1 });
        // Rotary dial
        ctx.fillStyle = P.g2;
        ctx.beginPath(); ctx.arc(ICX, 136, 11, 0, TAU); ctx.fill();
        ctx.fillStyle = P.paper;
        ctx.beginPath(); ctx.arc(ICX, 136, 5.5, 0, TAU); ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7; ctx.stroke();

        // Handset lifted slightly off cradle (one phone call drains 106.8B)
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(100, 108);
          c.quadraticCurveTo(ICX, 90, 200, 108);
          c.lineTo(196, 120);
          c.quadraticCurveTo(ICX, 104, 104, 120);
          c.closePath();
        }, { fill: "#1a272a", stroke: gilt, lw: 1.1 });

        // 7 branching golden-and-ink conduit wires radiating downward into 7 subsidiary vaults
        const vaults = [
          [78, 250], [102, 274], [126, 294], [150, 304],
          [174, 294], [198, 274], [222, 250]
        ];
        for (let i = 0; i < 7; i++) {
          const [vx, vy] = vaults[i];
          ctx.strokeStyle = gilt; ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(ICX, 154);
          ctx.bezierCurveTo(ICX, 204, vx, 208, vx, vy - 12);
          ctx.stroke();

          // Tiny glowing cash pulse beads flowing down the wire
          const t = 0.45 + (i % 3) * 0.14;
          const bx = ICX + (vx - ICX) * t;
          const by = 154 + (vy - 166) * t;
          ctx.fillStyle = P.g4;
          ctx.beginPath(); ctx.arc(bx, by, 2.2, 0, TAU); ctx.fill();

          // Miniature subsidiary vault / safe box
          engraveShape(ctx, c => { c.beginPath(); c.rect(vx - 11, vy - 11, 22, 22); }, {
            fill: "#263b3d", stroke: P.ink, lw: 1
          });
          ctx.strokeStyle = gilt; ctx.lineWidth = 0.7;
          ctx.strokeRect(vx - 8.5, vy - 8.5, 17, 17);
          ctx.beginPath(); ctx.arc(vx, vy, 4.2, 0, TAU); ctx.stroke();
        }
        // Subtle 7-star arc above phone
        for (let i = 0; i < 7; i++) {
          const a = -Math.PI * 0.82 + (i / 6) * Math.PI * 0.64;
          drawStar(ctx, ICX + Math.cos(a) * 52, 114 + Math.sin(a) * 32, 2.3, P.g4, 0.78);
        }
        stipple(ctx, ICX, 212, 62, 42, 26, P.g4, rng, 0.65, 0.28);
      }
    },
    // 10: 失明审计铜镜
    {
      title: "审计",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, IH, [0, "#192829", 0.5, "#324c4b", 1, "#182526"], P.ink, 0.3);

        // Open double-column corporate audit ledger book below
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(74, 216); c.quadraticCurveTo(112, 206, ICX, 218);
          c.quadraticCurveTo(188, 206, 226, 216);
          c.lineTo(222, 326); c.quadraticCurveTo(186, 316, ICX, 328);
          c.quadraticCurveTo(114, 316, 78, 326);
          c.closePath();
        }, { fill: P.paper, stroke: P.ink, lw: 1.2 });
        // Center spine & ruled audit columns
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(ICX, 218); ctx.lineTo(ICX, 328); ctx.stroke();
        ctx.strokeStyle = P.mid; ctx.lineWidth = 0.55;
        for (let ly = 232; ly <= 312; ly += 10) {
          ctx.beginPath();
          ctx.moveTo(84, ly); ctx.lineTo(142, ly);
          ctx.moveTo(158, ly); ctx.lineTo(216, ly);
          ctx.stroke();
        }
        // Vermilion "OK / APPROVED" audit stamp blind to the bleed
        ctx.save();
        ctx.translate(188, 286);
        ctx.rotate(-0.18);
        ctx.strokeStyle = P.accent2; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 11, 0, TAU); ctx.stroke();
        ctx.fillStyle = P.accent2;
        ctx.font = "bold 8.5px Georgia, serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("AUDIT", 0, 0.5);
        ctx.restore();

        // Large ornate brass magnifying glass with a cracked/blinded lens hovering above
        ctx.save();
        ctx.translate(142, 166);
        // Handle
        ctx.rotate(0.65);
        ctx.fillStyle = "#2b1c18";
        ctx.fillRect(36, -5, 58, 10);
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.1; ctx.strokeRect(36, -5, 58, 10);
        ctx.restore();

        // Brass rim
        ctx.fillStyle = gilt;
        ctx.beginPath(); ctx.arc(142, 166, 40, 0, TAU); ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1.2; ctx.stroke();
        // Frosted opaque/cracked lens
        engraveShape(ctx, c => { c.beginPath(); c.arc(142, 166, 33, 0, TAU); }, {
          fill: rGrad(ctx, 134, 156, 2, 34, [0, "#dbe5e2", 0.65, "#8da39e", 1, "#4e6663"]),
          stroke: P.ink, lw: 0.9,
          hatch: { x: 108, y: 132, w: 68, h: 68, angle: -40, step: 4.2, color: P.ink, alpha: 0.25 }
        });
        // Stark glass fracture web across the lens
        ctx.strokeStyle = P.paper; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(116, 144); ctx.lineTo(142, 166); ctx.lineTo(166, 188);
        ctx.moveTo(142, 166); ctx.lineTo(168, 150);
        ctx.moveTo(142, 166); ctx.lineTo(126, 194);
        ctx.stroke();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(117, 145); ctx.lineTo(143, 167); ctx.lineTo(167, 189);
        ctx.stroke();
        stipple(ctx, 142, 166, 48, 48, 22, P.g4, rng, 0.7, 0.3);
      }
    },
    // J: 三十亿债突袭 (300亿CB突袭)
    {
      title: "可转债",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, IH, [0, "#172527", 0.55, "#334d4c", 1, "#162324"], P.ink, 0.34);

        // Fracturing circular equity pie-chart behind
        ctx.save();
        ctx.translate(ICX, 206);
        engraveShape(ctx, c => { c.beginPath(); c.arc(0, 0, 60, 0, TAU); }, {
          fill: "#263c3d", stroke: gilt, lw: 1.4
        });
        // 21% Hokuetsu slice detached & pushed outward
        ctx.save();
        ctx.translate(7, -6);
        engraveShape(ctx, c => {
          c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 58, -Math.PI * 0.48, -Math.PI * 0.04); c.closePath();
        }, { fill: P.accent2, stroke: P.ink, lw: 1.1 });
        ctx.restore();
        // Remaining slices
        ctx.strokeStyle = gilt; ctx.lineWidth = 0.9;
        for (const a of [0.8, 2.2, 3.6]) {
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 60, Math.sin(a) * 60); ctx.stroke();
        }
        ctx.restore();

        // Ornate Convertible Bond Certificate (CB 300億) foreground
        engraveShape(ctx, c => { c.beginPath(); c.rect(86, 152, 128, 92); }, {
          fill: P.paper, stroke: P.ink, lw: 1.2,
          hatch: { x: 86, y: 152, w: 128, h: 92, angle: 0, step: 6, color: P.g3, alpha: 0.16 }
        });
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.2;
        ctx.strokeRect(91, 157, 118, 82);
        ctx.fillStyle = P.ink;
        ctx.font = "bold 9px Georgia, serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("CONVERTIBLE BOND", ICX, 174);
        ctx.fillStyle = P.accent2;
        ctx.font = 'bold 14px "Noto Serif SC","Songti SC",Georgia,serif';
        ctx.fillText("300 億", ICX, 198);
        ctx.fillStyle = P.mid;
        ctx.font = "italic 8.5px Georgia, serif";
        ctx.fillText("EURO-YEN  2015", ICX, 220);

        // Sharp fountain-pen lance piercing diagonally through the corner & splitting the equity chart!
        ctx.save();
        ctx.translate(184, 212);
        ctx.rotate(0.42);
        ctx.fillStyle = gilt;
        ctx.beginPath();
        ctx.moveTo(-3.8, -118); ctx.lineTo(3.8, -118);
        ctx.lineTo(3, 86); ctx.lineTo(0, 120); ctx.lineTo(-3, 86);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1; ctx.stroke();
        // Crossguard hilt
        ctx.fillRect(-18, -94, 36, 5);
        ctx.strokeRect(-18, -94, 36, 5);
        ctx.restore();
        drawStar(ctx, 189, 200, 6, P.g4, 0.95);
        stipple(ctx, ICX, 200, 68, 68, 24, P.g4, rng, 0.7, 0.3);
      }
    },
    // Q: 创业家退场印
    {
      title: "退场",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, IH, [0, "#1c2b2c", 0.55, "#3a5452", 1, "#1e2c2d"], P.ink, 0.32);

        // Torn parchment boardroom decree scroll behind
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(86, 114); c.lineTo(214, 114);
          c.lineTo(214, 248); c.lineTo(192, 238); c.lineTo(172, 252);
          c.lineTo(150, 236); c.lineTo(126, 254); c.lineTo(104, 240); c.lineTo(86, 250);
          c.closePath();
        }, { fill: P.paper, stroke: P.ink, lw: 1.1 });
        // Scroll top roller
        ctx.fillStyle = gilt;
        ctx.fillRect(76, 106, 148, 10);
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9; ctx.strokeRect(76, 106, 148, 10);

        // Vertical Japanese decree lines on scroll
        ctx.strokeStyle = P.mid; ctx.lineWidth = 0.7; ctx.globalAlpha = 0.6;
        for (let vx = 102; vx <= 198; vx += 14) {
          ctx.beginPath(); ctx.moveTo(vx, 128); ctx.lineTo(vx, 226); ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Cracked circular vermilion corporate Hanko seal (split right down the middle!)
        for (const [dx, dy, startA, endA] of [[-4, -2, Math.PI * 0.52, Math.PI * 1.48], [4, 2, -Math.PI * 0.48, Math.PI * 0.48]]) {
          ctx.save();
          ctx.translate(ICX + dx, 184 + dy);
          ctx.strokeStyle = P.accent2; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.arc(0, 0, 32, startA, endA); ctx.stroke();
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(0, 0, 26, startA, endA); ctx.stroke();
          // Stylized seal-script bars inside each half
          ctx.fillStyle = P.accent2;
          ctx.fillRect(dx < 0 ? -18 : 4, -14, 14, 4);
          ctx.fillRect(dx < 0 ? -18 : 4, -2, 14, 4);
          ctx.fillRect(dx < 0 ? -18 : 4, 10, 14, 4);
          ctx.restore();
        }

        // Brass & ivory turned Hanko stamp body lying fallen in foreground
        ctx.save();
        ctx.translate(ICX, 294);
        ctx.rotate(-0.18);
        engraveShape(ctx, c => { c.beginPath(); c.rect(-46, -12, 92, 24); }, {
          fill: vGrad(ctx, -12, 12, [0, P.g4, 0.5, P.g3, 1, "#5c3f1d"]), stroke: P.ink, lw: 1.1
        });
        // Red ink rim on stamp end
        ctx.fillStyle = P.accent2;
        ctx.fillRect(42, -12, 5, 24);
        ctx.strokeStyle = P.ink; ctx.strokeRect(42, -12, 5, 24);
        ctx.restore();

        // Flanking laurel twigs in muted gold
        ctx.strokeStyle = gilt; ctx.lineWidth = 0.9;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(ICX + side * 62, 268);
          ctx.quadraticCurveTo(ICX + side * 70, 200, ICX + side * 52, 134);
          ctx.stroke();
        }
        stipple(ctx, ICX, 184, 42, 42, 24, P.accent2, rng, 0.85, 0.35);
      }
    },
    // K: 老父书房绝笔
    {
      title: "父亲的信",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, IH, [0, "#141d1e", 0.52, "#243536", 1, "#181412"], P.ink, 0.34);

        // Warm pool of light from classic emerald-and-brass banker's desk lamp
        ctx.fillStyle = rGrad(ctx, ICX, 144, 4, 96, [0, "#ffefc2cc", 0.45, "#d8a45444", 1, "#d8a45400"]);
        ctx.beginPath(); ctx.arc(ICX, 144, 96, 0, TAU); ctx.fill();

        // Banker's lamp brass stem & green glass dome shade
        ctx.strokeStyle = gilt; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(ICX, 138); ctx.lineTo(ICX, 208); ctx.stroke();
        ctx.fillStyle = gilt;
        ctx.beginPath(); ctx.ellipse(ICX, 208, 22, 6, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9; ctx.stroke();
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(114, 144); c.quadraticCurveTo(ICX, 100, 186, 144); c.closePath();
        }, { fill: "#285847", stroke: gilt, lw: 1.2 });

        // Dark mahogany study desk surface
        ctx.fillStyle = "#261a16";
        ctx.fillRect(IX, 212, IW, 128);
        hatchBox(ctx, IX, 212, IW, 128, 0, 4.5, P.ink, 0.55, 0.36);

        // Handwritten folded Japanese letter (2021 绝笔字条) illuminated on desk
        ctx.save();
        ctx.translate(ICX - 6, 268);
        ctx.rotate(-0.08);
        engraveShape(ctx, c => { c.beginPath(); c.rect(-56, -42, 112, 86); }, {
          fill: P.paper, stroke: P.ink, lw: 1.15
        });
        // Fold crease & vertical handwritten brush ink strokes
        ctx.strokeStyle = P.g3; ctx.lineWidth = 0.65;
        ctx.beginPath(); ctx.moveTo(-56, 2); ctx.lineTo(56, 2); ctx.stroke();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1.1;
        for (let col = 0; col < 6; col++) {
          const cx = 40 - col * 15;
          ctx.beginPath();
          let py = -30;
          while (py < 30) {
            const seg = 5 + rng() * 9;
            ctx.moveTo(cx + (rng() - 0.5) * 2.5, py);
            ctx.lineTo(cx + (rng() - 0.5) * 3, py + seg);
            py += seg + 3.5;
          }
          ctx.stroke();
        }
        ctx.restore();

        // Inkstone (top-left of desk) & worn brass fountain pen (foreground right)
        engraveShape(ctx, c => { c.beginPath(); c.rect(74, 216, 24, 34); }, { fill: "#181e20", stroke: gilt, lw: 0.9 });
        ctx.save();
        ctx.translate(184, 306);
        ctx.rotate(-0.42);
        ctx.fillStyle = "#191c1e";
        ctx.fillRect(-38, -3.5, 62, 7);
        ctx.fillStyle = gilt;
        ctx.beginPath(); ctx.moveTo(24, -3); ctx.lineTo(38, 0); ctx.lineTo(24, 3); ctx.closePath(); ctx.fill();
        ctx.restore();

        // Three drifting autumn crimson-gold maple leaves (Sept 2019 / 2021)
        for (const [mx, my, rot] of [[92, 118, 0.3], [204, 152, -0.5], [198, 240, 0.7]]) {
          ctx.save();
          ctx.translate(mx, my);
          ctx.rotate(rot);
          ctx.fillStyle = P.accent2;
          ctx.strokeStyle = P.ink; ctx.lineWidth = 0.65;
          ctx.beginPath();
          for (let k = 0; k < 10; k++) {
            const a = (k * Math.PI) / 5 - Math.PI / 2;
            const rr = k % 2 === 0 ? 8.5 : 3.4;
            if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
            else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
        }
      }
    }
  ];

  // ============================================================================
  // SUIT 3: DIAMONDS (方块) — 铁窗与时间 (Prison Bars & Time)
  // ============================================================================
  const DIAMONDS = [
    // A: 铁窗残漏徽印
    {
      title: "铁窗",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, IH, [0, "#231f22", 0.5, "#545d63", 1, "#2a2325"], P.ink, 0.34);

        // Diagonal shafts of daylight piercing through high cell bars
        ctx.fillStyle = vGrad(ctx, 84, 310, [0, "#f6ebd055", 1, "#f6ebd005"]);
        ctx.beginPath();
        ctx.moveTo(76, 84); ctx.lineTo(208, 84); ctx.lineTo(234, 326); ctx.lineTo(108, 326);
        ctx.closePath(); ctx.fill();

        // Heavy vertical iron prison bars & horizontal tie rails
        ctx.fillStyle = "#1f1c1e";
        for (let bx = 82; bx <= 218; bx += 22.6) {
          ctx.fillRect(bx - 2.4, IY, 4.8, IH);
          ctx.strokeStyle = "#8a919666"; ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.moveTo(bx - 1, IY); ctx.lineTo(bx - 1, IY + IH); ctx.stroke();
        }
        for (const by of [118, 284]) {
          ctx.fillStyle = "#2b2628";
          ctx.fillRect(IX, by, IW, 7);
          ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9; ctx.strokeRect(IX, by, IW, 7);
        }

        // Central engraved diamond medallion framing a gleaming brass hourglass
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(ICX, 114); c.lineTo(212, 201); c.lineTo(ICX, 288); c.lineTo(88, 201);
          c.closePath();
        }, { fill: "#281e21", stroke: gilt, lw: 1.8 });
        ctx.strokeStyle = P.paperDim; ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(ICX, 122); cLine(ctx, 204, 201); cLine(ctx, ICX, 280); cLine(ctx, 96, 201);
        ctx.closePath(); ctx.stroke();

        // Antique brass hourglass centered inside diamond
        ctx.fillStyle = gilt;
        ctx.fillRect(126, 148, 48, 5.5);
        ctx.fillRect(126, 248, 48, 5.5);
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(132, 154); c.lineTo(168, 154);
          c.bezierCurveTo(168, 184, 152, 194, 152, 201);
          c.bezierCurveTo(152, 208, 168, 218, 168, 248);
          c.lineTo(132, 248);
          c.bezierCurveTo(132, 218, 148, 208, 148, 201);
          c.bezierCurveTo(148, 194, 132, 184, 132, 154);
          c.closePath();
        }, { fill: "#f5ead222", stroke: P.paper, lw: 1.05 });

        // Oxidized copper-gold sand falling
        ctx.fillStyle = P.accent2;
        ctx.beginPath(); ctx.moveTo(138, 174); ctx.lineTo(162, 174); ctx.lineTo(150, 199); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(150, 224); ctx.lineTo(165, 247); ctx.lineTo(135, 247); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = P.g4; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(150, 199); ctx.lineTo(150, 228); ctx.stroke();

        stipple(ctx, ICX, 201, 38, 54, 28, P.g4, rng, 0.7, 0.35);
      }
    },
    // 2: 拘置所赠坐垫
    {
      title: "坐垫",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        // Quiet concrete detention cell wall
        skyPlate(ctx, IX, IY, IW, 210, [0, "#3b4247", 0.65, "#5c656b", 1, "#454c51"], P.ink, 0.32);

        // High barred transom skylight
        engraveShape(ctx, c => { c.beginPath(); c.rect(104, 86, 92, 42); }, {
          fill: "#f5ebd2", stroke: P.ink, lw: 1.4
        });
        ctx.strokeStyle = P.ink; ctx.lineWidth = 2.2;
        for (let bx = 118; bx <= 182; bx += 16) {
          ctx.beginPath(); ctx.moveTo(bx, 86); ctx.lineTo(bx, 128); ctx.stroke();
        }

        // Woven tatami floor below
        engraveShape(ctx, c => { c.beginPath(); c.rect(IX, 210, IW, 130); }, {
          fill: "#988e6d", stroke: P.ink, lw: 1.1,
          hatch: { x: IX, y: 210, w: IW, h: 130, angle: 0, step: 3, color: P.ink, alpha: 0.25 }
        });
        // Dark cotton tatami border strip
        ctx.fillStyle = "#262223";
        ctx.fillRect(IX, 210, IW, 8);
        ctx.fillRect(IX, 314, IW, 8);

        // Bright slanted shaft of light falling across floor onto the cushion
        ctx.fillStyle = "#faf0d838";
        ctx.beginPath();
        ctx.moveTo(104, 128); ctx.lineTo(196, 128); ctx.lineTo(222, 306); ctx.lineTo(78, 306);
        ctx.closePath(); ctx.fill();

        // Plump quilted Zabuton cushion sent by Takafumi Horie (堀江贵文寄来座垫)
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(96, 260);
          c.quadraticCurveTo(ICX, 246, 204, 260);
          c.quadraticCurveTo(212, 278, 206, 294);
          c.quadraticCurveTo(ICX, 308, 94, 294);
          c.quadraticCurveTo(88, 278, 96, 260);
          c.closePath();
        }, {
          fill: vGrad(ctx, 248, 306, [0, "#8d3436", 0.55, "#6b2326", 1, "#441719"]),
          stroke: P.ink, lw: 1.3,
          hatch: { x: 88, y: 248, w: 124, h: 60, angle: 45, step: 5.5, color: P.ink, alpha: 0.28, cross: true }
        });
        // Quilted center button & corner gold tassels
        ctx.fillStyle = gilt;
        ctx.beginPath(); ctx.arc(ICX, 276, 3.2, 0, TAU); ctx.fill();
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.2;
        for (const [tx, ty] of [[95, 262], [205, 262], [93, 294], [207, 294]]) {
          ctx.beginPath(); ctx.arc(tx, ty, 3, 0, TAU); ctx.stroke();
        }
        stipple(ctx, ICX, 198, 42, 46, 30, P.paper, rng, 0.7, 0.35);
      }
    },
    // 3: 三亿保释铁箱
    {
      title: "保释金",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, IH, [0, "#241d20", 0.52, "#4a4f54", 1, "#251f21"], P.ink, 0.32);

        // Stamped Bail Warrant Scroll hanging behind (保釈 3億)
        engraveShape(ctx, c => { c.beginPath(); c.rect(96, 86, 108, 106); }, {
          fill: P.paper, stroke: P.ink, lw: 1.15
        });
        ctx.strokeStyle = gilt; ctx.lineWidth = 0.8; ctx.strokeRect(101, 91, 98, 96);
        ctx.fillStyle = P.ink;
        ctx.font = 'bold 12px "Noto Serif SC","Songti SC",Georgia,serif';
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("保釈許可", ICX, 112);
        ctx.fillStyle = P.mid;
        ctx.font = 'bold 13px "Noto Serif SC","Songti SC",Georgia,serif';
        ctx.fillText("金 参億円", ICX, 138);
        // Official crimson court seal
        ctx.strokeStyle = P.accent; ctx.lineWidth = 1.4;
        ctx.strokeRect(172, 152, 20, 20);
        ctx.fillStyle = P.accent;
        ctx.font = 'bold 10px "Noto Serif SC","Songti SC",serif';
        ctx.fillText("裁", 182, 162);

        // Two heavy stacked steel-and-leather 300M cash valises
        for (const [vx, vy, vw, vh] of [[80, 196, 134, 58], [76, 258, 148, 62]]) {
          engraveShape(ctx, c => { c.beginPath(); c.rect(vx, vy, vw, vh); }, {
            fill: "#30282b", stroke: P.ink, lw: 1.3,
            hatch: { x: vx, y: vy, w: vw, h: vh, angle: 45, step: 4.5, color: P.ink, alpha: 0.35 }
          });
          // Brass reinforced corners & leather straps
          ctx.fillStyle = gilt;
          ctx.fillRect(vx, vy, 10, 10);
          ctx.fillRect(vx + vw - 10, vy, 10, 10);
          ctx.fillRect(vx, vy + vh - 10, 10, 10);
          ctx.fillRect(vx + vw - 10, vy + vh - 10, 10, 10);
          ctx.fillStyle = "#5c2528";
          ctx.fillRect(vx + 26, vy, 9, vh);
          ctx.fillRect(vx + vw - 35, vy, 9, vh);
          ctx.strokeStyle = gilt; ctx.lineWidth = 0.85;
          ctx.strokeRect(vx + 26, vy, 9, vh);
          ctx.strokeRect(vx + vw - 35, vy, 9, vh);
          // Carry handle on top case
          if (vy < 220) {
            ctx.strokeStyle = gilt; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.moveTo(132, vy); ctx.lineTo(132, vy - 11); ctx.lineTo(168, vy - 11); ctx.lineTo(168, vy); ctx.stroke();
          }
        }

        // Heavy brass padlock centerpiece on lower valise
        ctx.save();
        ctx.translate(ICX, 278);
        ctx.strokeStyle = gilt; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(0, -10, 9, Math.PI, 0); ctx.stroke();
        ctx.fillStyle = gilt;
        ctx.fillRect(-13, -10, 26, 24);
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1; ctx.strokeRect(-13, -10, 26, 24);
        ctx.fillStyle = P.ink;
        ctx.beginPath(); ctx.arc(0, 0, 2.8, 0, TAU); ctx.fill();
        ctx.fillRect(-1.3, 1, 2.6, 7);
        ctx.restore();
        stipple(ctx, ICX, 158, 52, 26, 20, P.g4, rng, 0.65, 0.3);
      }
    },
    // 4: 地裁四年法槌
    {
      title: "判决",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, IH, [0, "#24191c", 0.52, "#4e282d", 1, "#211c1e"], P.ink, 0.32);

        // Engraved Roman numeral "IV" (4-year prison sentence) in radiant laurel wreath at top
        sunburst(ctx, ICX, 118, 16, 56, 28, P.g4, 0.55, 0.34);
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.arc(ICX, 118, 26, 0, TAU); ctx.stroke();
        ctx.lineWidth = 0.65;
        ctx.beginPath(); ctx.arc(ICX, 118, 21, 0, TAU); ctx.stroke();
        ctx.fillStyle = P.g4;
        ctx.font = "bold 20px Georgia, serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("IV", ICX, 119);

        // Thick open Japanese Criminal Code volume at bottom
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(74, 270); c.quadraticCurveTo(112, 258, ICX, 272);
          c.quadraticCurveTo(188, 258, 226, 270);
          c.lineTo(222, 326); c.quadraticCurveTo(186, 314, ICX, 328);
          c.quadraticCurveTo(114, 314, 78, 326);
          c.closePath();
        }, { fill: P.paper, stroke: P.ink, lw: 1.2 });
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(ICX, 272); ctx.lineTo(ICX, 328); ctx.stroke();

        // Turned hardwood sounding block
        engraveShape(ctx, c => {
          c.beginPath(); c.ellipse(128, 250, 32, 9, 0, 0, TAU);
        }, { fill: "#5a2b25", stroke: P.ink, lw: 1.1 });
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(96, 250); c.lineTo(96, 264);
          c.ellipse(128, 264, 32, 9, 0, Math.PI, 0, true);
          c.lineTo(160, 250);
          c.ellipse(128, 250, 32, 9, 0, 0, Math.PI);
          c.closePath();
        }, { fill: "#3e1c1a", stroke: P.ink, lw: 1.1 });

        // Judge's gavel mid-strike diagonally across the center
        ctx.save();
        ctx.translate(148, 206);
        ctx.rotate(-0.48);
        // Handle
        engraveShape(ctx, c => { c.beginPath(); c.rect(-4, -5, 92, 10); }, {
          fill: "#6b3328", stroke: P.ink, lw: 1.1
        });
        ctx.fillStyle = gilt;
        ctx.fillRect(28, -5.5, 6, 11);
        ctx.fillRect(78, -6, 9, 12);
        // Mallet head
        engraveShape(ctx, c => { c.beginPath(); c.rect(-34, -26, 30, 52); }, {
          fill: vGrad(ctx, -26, 26, [0, "#7c3b2e", 0.5, "#4c221d", 1, "#2a1312"]),
          stroke: P.ink, lw: 1.25
        });
        // Brass end-caps on mallet head
        ctx.fillStyle = gilt;
        ctx.fillRect(-36, -28, 34, 6);
        ctx.fillRect(-36, 22, 34, 6);
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.8;
        ctx.strokeRect(-36, -28, 34, 6);
        ctx.strokeRect(-36, 22, 34, 6);
        ctx.restore();

        // Impact shockwave rays at sounding block
        ctx.strokeStyle = P.g4; ctx.lineWidth = 0.9;
        for (const a of [-2.5, -2.0, -1.2, -0.6]) {
          ctx.beginPath();
          ctx.moveTo(126 + Math.cos(a) * 18, 242 + Math.sin(a) * 12);
          ctx.lineTo(126 + Math.cos(a) * 32, 242 + Math.sin(a) * 22);
          ctx.stroke();
        }
        stipple(ctx, ICX, 184, 52, 46, 22, P.g4, rng, 0.7, 0.3);
      }
    },
    // 5: 囚号二八一五
    {
      title: "囚号2815",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        // Stark concrete cell wall with fine vertical masonry cracks & tally scratches
        skyPlate(ctx, IX, IY, IW, IH, [0, "#3a4045", 0.55, "#5a6267", 1, "#30353a"], P.ink, 0.34);
        crossHatch(ctx, IX, IY, IW, IH, 20, -70, 6.5, P.ink, 0.4, 0.2);

        // Hanging hemp cord from top iron nail
        ctx.fillStyle = P.ink;
        ctx.beginPath(); ctx.arc(ICX, 92, 4, 0, TAU); ctx.fill();
        ctx.strokeStyle = P.paperDim; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(ICX, 92); ctx.lineTo(108, 152);
        ctx.moveTo(ICX, 92); ctx.lineTo(192, 152);
        ctx.stroke();

        // Engraved wooden/metal prison chest placard bearing "2815"
        engraveShape(ctx, c => { c.beginPath(); c.rect(86, 150, 128, 74); }, {
          fill: P.paper, stroke: P.ink, lw: 1.4,
          hatch: { x: 86, y: 150, w: 128, h: 74, angle: 0, step: 5.5, color: P.g3, alpha: 0.22 }
        });
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.85;
        ctx.strokeRect(91, 155, 118, 64);
        // Corner brass eyelets
        for (const [ex, ey] of [[108, 160], [192, 160]]) {
          ctx.fillStyle = gilt;
          ctx.beginPath(); ctx.arc(ex, ey, 3.2, 0, TAU); ctx.fill();
          ctx.strokeStyle = P.ink; ctx.stroke();
        }
        // Bold stencil prisoner number 2815
        ctx.fillStyle = P.ink;
        ctx.font = "bold 34px Georgia, serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("2815", ICX, 190);

        // Subtle engraved baccarat arithmetic note below placard: 2+8+1+5 = 6 (Natural reflex!)
        ctx.fillStyle = "#261f22";
        ctx.fillRect(92, 242, 116, 36);
        ctx.strokeStyle = gilt; ctx.lineWidth = 0.9; ctx.strokeRect(92, 242, 116, 36);
        ctx.fillStyle = P.g4;
        ctx.font = "italic 10px Georgia, serif";
        ctx.fillText("2 + 8 + 1 + 5  →  6", ICX, 260);

        // Scratched prisoner tally marks (正 / 5-bar gates) etched on lower concrete wall
        ctx.strokeStyle = P.paper; ctx.lineWidth = 1.1; ctx.globalAlpha = 0.72;
        for (let g = 0; g < 4; g++) {
          const gx = 84 + g * 34;
          for (let k = 0; k < 4; k++) {
            ctx.beginPath(); ctx.moveTo(gx + k * 5, 296); ctx.lineTo(gx + k * 5, 320); ctx.stroke();
          }
          ctx.beginPath(); ctx.moveTo(gx - 3, 316); ctx.lineTo(gx + 18, 300); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        stipple(ctx, ICX, 128, 56, 22, 22, P.ink, rng, 0.7, 0.3);
      }
    },
    // 6: 图书工场检页
    {
      title: "图书工场",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, IH, [0, "#242226", 0.55, "#4a4e52", 1, "#26201f"], P.ink, 0.3);

        // Overhead prison workshop pendant lamp
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(ICX, IY); ctx.lineTo(ICX, 96); ctx.stroke();
        ctx.fillStyle = "#3a4045";
        ctx.beginPath(); ctx.moveTo(126, 110); ctx.quadraticCurveTo(ICX, 88, 174, 110); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = gilt; ctx.lineWidth = 0.9; ctx.stroke();
        ctx.fillStyle = vGrad(ctx, 110, 292, [0, "#fff0c448", 1, "#fff0c400"]);
        ctx.beginPath(); ctx.moveTo(126, 110); ctx.lineTo(174, 110); ctx.lineTo(228, 292); ctx.lineTo(72, 292); ctx.closePath(); ctx.fill();

        // Wooden inspection table
        ctx.fillStyle = "#3b2c25";
        ctx.fillRect(IX, 266, IW, 74);
        hatchBox(ctx, IX, 266, IW, 74, 0, 4.2, P.ink, 0.55, 0.35);

        // Stack of inspected paperback books on left
        for (let i = 0; i < 4; i++) {
          const by = 250 - i * 16;
          engraveShape(ctx, c => { c.beginPath(); c.rect(74, by, 54, 15); }, {
            fill: i % 2 ? "#5e2b2b" : "#3b4c52", stroke: P.ink, lw: 1
          });
          ctx.fillStyle = P.paper; ctx.fillRect(77, by + 3, 46, 9);
        }

        // Fanned-out paperback book in center-right being riffled by hand!
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(116, 268); c.lineTo(156, 286); c.lineTo(222, 256); c.lineTo(182, 240);
          c.closePath();
        }, { fill: "#4f2528", stroke: P.ink, lw: 1.1 });

        // Riffled fanned pages arcing upward from spine
        for (let p = 0; p < 11; p++) {
          const t = p / 10;
          const a = -Math.PI * 0.88 + t * Math.PI * 0.72;
          ctx.fillStyle = p % 2 ? P.paper : P.paperDim;
          ctx.strokeStyle = P.ink; ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.moveTo(156, 262);
          ctx.quadraticCurveTo(156 + Math.cos(a) * 42, 262 + Math.sin(a) * 52, 156 + Math.cos(a) * 66, 262 + Math.sin(a) * 74);
          ctx.lineTo(156 + Math.cos(a + 0.08) * 62, 262 + Math.sin(a + 0.08) * 70);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        }

        // Secret forgotten 10,000-yen banknote peeking out from between the pages (SECOM 漏查钞票!)
        ctx.save();
        ctx.translate(176, 184);
        ctx.rotate(0.3);
        engraveShape(ctx, c => { c.beginPath(); c.rect(-16, -30, 32, 56); }, {
          fill: "#cfb074", stroke: P.ink, lw: 1.1
        });
        ctx.strokeStyle = P.accent; ctx.lineWidth = 0.8; ctx.strokeRect(-12.5, -26.5, 25, 49);
        ctx.fillStyle = P.ink;
        ctx.font = 'bold 10px "Noto Serif SC","Songti SC",Georgia,serif';
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("壱", 0, -14);
        ctx.fillText("万", 0, -2);
        ctx.fillText("円", 0, 10);
        ctx.restore();
        drawStar(ctx, 188, 158, 5.5, P.g4, 0.95);
      }
    },
    // 7: 惩戒湿巾铁门
    {
      title: "禁闭室",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        // Heavy riveted steel solitary confinement door filling the plate
        engraveShape(ctx, c => { c.beginPath(); c.rect(IX, IY, IW, IH); }, {
          fill: vGrad(ctx, IY, IY + IH, [0, "#474f54", 0.5, "#343b40", 1, "#222629"]),
          stroke: P.ink, lw: 1.2,
          hatch: { x: IX, y: IY, w: IW, h: IH, angle: 90, step: 6, color: P.ink, alpha: 0.25 }
        });

        // Inner steel door recessed panel & rivets
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1.4;
        ctx.strokeRect(76, 76, 148, 250);
        for (let ry = 84; ry <= 318; ry += 26) {
          for (const rx of [70, 230]) {
            ctx.fillStyle = gilt;
            ctx.beginPath(); ctx.arc(rx, ry, 2.2, 0, TAU); ctx.fill();
            ctx.strokeStyle = P.ink; ctx.lineWidth = 0.6; ctx.stroke();
          }
        }

        // Eye-level sliding brass observation peephole slot (glowing dimly)
        engraveShape(ctx, c => { c.beginPath(); c.rect(104, 114, 92, 26); }, {
          fill: "#1a1719", stroke: gilt, lw: 1.4
        });
        // Slit opening with watchful shadow
        ctx.fillStyle = "#f2dfb8";
        ctx.fillRect(114, 121, 72, 12);
        ctx.fillStyle = "#191517";
        ctx.beginPath(); ctx.ellipse(ICX, 127, 13, 5.5, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = P.g4;
        ctx.beginPath(); ctx.arc(ICX, 127, 2.4, 0, TAU); ctx.fill();

        // Heavy horizontal steel deadbolt bar
        ctx.fillStyle = "#262b2e";
        ctx.fillRect(76, 166, 148, 12);
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1; ctx.strokeRect(76, 166, 148, 12);

        // Damp folded white prison towel hanging on iron wall hook (洗毛巾挨罚!)
        ctx.fillStyle = gilt;
        ctx.beginPath(); ctx.arc(ICX, 204, 4.5, 0, TAU); ctx.fill();
        ctx.strokeStyle = P.ink; ctx.stroke();
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(ICX, 206);
          c.quadraticCurveTo(126, 218, 116, 242);
          c.lineTo(122, 308);
          c.quadraticCurveTo(138, 314, 150, 304);
          c.quadraticCurveTo(164, 314, 180, 306);
          c.lineTo(184, 242);
          c.quadraticCurveTo(174, 218, ICX, 206);
          c.closePath();
        }, {
          fill: vGrad(ctx, 206, 312, [0, "#f5ebd2", 0.65, "#dfd0b2", 1, "#9aa5ab"]),
          stroke: P.ink, lw: 1.15,
          hatch: { x: 116, y: 206, w: 70, h: 108, angle: 90, step: 4.5, color: P.mid, alpha: 0.24 }
        });
        // Vertical cloth fold shadows
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(148, 214); ctx.lineTo(146, 304);
        ctx.moveTo(162, 224); ctx.lineTo(166, 306);
        ctx.stroke();

        // Three glistening water droplets falling from the wet hem
        for (const [dx, dy] of [[134, 320], [154, 326], [170, 318]]) {
          ctx.fillStyle = P.paper;
          ctx.beginPath();
          ctx.moveTo(dx, dy - 5);
          ctx.quadraticCurveTo(dx + 3.5, dy + 1, dx, dy + 4);
          ctx.quadraticCurveTo(dx - 3.5, dy + 1, dx, dy - 5);
          ctx.fill();
          ctx.strokeStyle = P.ink; ctx.lineWidth = 0.6; ctx.stroke();
        }
        stipple(ctx, ICX, 290, 48, 22, 20, P.paper, rng, 0.65, 0.25);
      }
    },
    // 8: 寒冬铁盘冷膳
    {
      title: "冬日餐盘",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, 165, [0, "#232a30", 0.6, "#4d5961", 1, "#7b878e"], P.ink, 0.3);

        // High frosted iron vent grating at top
        engraveShape(ctx, c => { c.beginPath(); c.rect(96, 84, 108, 42); }, {
          fill: "#1a2024", stroke: P.paperDim, lw: 1.1
        });
        ctx.strokeStyle = "#8a98a0"; ctx.lineWidth = 1.6;
        for (let gx = 110; gx <= 190; gx += 16) {
          ctx.beginPath(); ctx.moveTo(gx, 84); ctx.lineTo(gx, 126); ctx.stroke();
        }
        for (let gy = 98; gy <= 112; gy += 14) {
          ctx.beginPath(); ctx.moveTo(96, gy); ctx.lineTo(204, gy); ctx.stroke();
        }

        // Delicate winter frost crystals drifting downward
        for (const [fx, fy, fr] of [[92, 152, 7], [154, 146, 9], [208, 164, 6.5], [122, 178, 5.5], [184, 186, 6]]) {
          ctx.save();
          ctx.translate(fx, fy);
          ctx.strokeStyle = P.paper; ctx.lineWidth = 0.8; ctx.globalAlpha = 0.8;
          for (let k = 0; k < 3; k++) {
            const a = (k * Math.PI) / 3;
            ctx.beginPath();
            ctx.moveTo(-Math.cos(a) * fr, -Math.sin(a) * fr);
            ctx.lineTo(Math.cos(a) * fr, Math.sin(a) * fr);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Cold gray steel cell desk below
        ctx.fillStyle = "#2b3237";
        ctx.fillRect(IX, 212, IW, 128);
        hatchBox(ctx, IX, 212, IW, 128, 0, 4.5, P.ink, 0.5, 0.34);

        // Austere aluminum prison meal tray (3/4 oblique perspective)
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(86, 224); c.lineTo(214, 224);
          c.lineTo(228, 316); c.lineTo(72, 316);
          c.closePath();
        }, { fill: "#a2aaae", stroke: P.ink, lw: 1.3, hatch: { x: 72, y: 224, w: 156, h: 92, angle: 0, step: 5, color: P.ink, alpha: 0.2 } });
        ctx.strokeStyle = P.paper; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(92, 230); ctx.lineTo(208, 230); ctx.lineTo(220, 310); ctx.lineTo(80, 310); ctx.closePath(); ctx.stroke();

        // Barley-rice bowl (left) & thin miso soup bowl (right)
        for (const [bx, by, col] of [[118, 266, P.paper], [182, 262, "#5b4834"]]) {
          // Bowl body
          ctx.fillStyle = "#353c40";
          ctx.beginPath(); ctx.arc(bx, by, 21, 0, Math.PI); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = P.ink; ctx.lineWidth = 1; ctx.stroke();
          // Rim & contents
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.ellipse(bx, by, 21, 8.5, 0, 0, TAU); ctx.fill();
          ctx.strokeStyle = P.ink; ctx.stroke();
        }
        // Small side dish ("greenish liver" reference muted olive-slate) & wooden chopsticks
        ctx.fillStyle = "#5c674f";
        ctx.beginPath(); ctx.ellipse(152, 242, 16, 6, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.85; ctx.stroke();
        // Wooden chopsticks resting across bottom edge of tray
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(94, 300); ctx.lineTo(206, 298);
        ctx.moveTo(94, 305); ctx.lineTo(206, 304);
        ctx.stroke();
        stipple(ctx, ICX, 174, 62, 28, 30, P.paper, rng, 0.8, 0.45);
      }
    },
    // 9: 喜连川高墙雪
    {
      title: "喜连川的雪",
      draw(ctx, P, rng) {
        skyPlate(ctx, IX, IY, IW, 198, [0, "#23282d", 0.55, "#4e585f", 1, "#8c969c"], P.ink, 0.3);

        // Stark Kitsuregawa concrete guard watchtower silhouetted against winter sky
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(156, 218); c.lineTo(164, 134); c.lineTo(194, 134); c.lineTo(202, 218);
          c.closePath();
        }, { fill: "#383f44", stroke: P.ink, lw: 1.2, hatch: { angle: 45, step: 4.5, color: P.ink, alpha: 0.35 } });
        // Watchtower cab & roof
        ctx.fillStyle = "#262b2f";
        ctx.fillRect(154, 108, 50, 26);
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1.1; ctx.strokeRect(154, 108, 50, 26);
        // Glowing amber slit window & searchlight cone
        ctx.fillStyle = "#f2cf7c";
        ctx.fillRect(160, 116, 38, 8);
        ctx.fillStyle = vGrad(ctx, 118, 224, [0, "#f5dfa644", 1, "#f5dfa600"]);
        ctx.beginPath(); ctx.moveTo(160, 120); ctx.lineTo(IX, 152); ctx.lineTo(IX, 216); ctx.lineTo(160, 124); ctx.closePath(); ctx.fill();

        // High concrete prison perimeter wall stretching across full width
        engraveShape(ctx, c => { c.beginPath(); c.rect(IX, 214, IW, 126); }, {
          fill: vGrad(ctx, 214, 340, [0, "#757d82", 0.45, "#50575c", 1, "#2a2e32"]),
          stroke: P.ink, lw: 1.2,
          hatch: { x: IX, y: 214, w: IW, h: 126, angle: 90, step: 5.5, color: P.ink, alpha: 0.25 }
        });
        // Concrete expansion joints
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.85;
        for (const jx of [96, 144, 192]) {
          ctx.beginPath(); ctx.moveTo(jx, 214); ctx.lineTo(jx, 340); ctx.stroke();
        }
        // Coiled razor-wire loops along wall crest
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.8;
        for (let wx = IX + 6; wx < IX + IW; wx += 9) {
          ctx.beginPath(); ctx.arc(wx, 208, 6.5, 0, TAU); ctx.stroke();
        }

        // Bare gnarled winter cedar branch reaching in from left
        ctx.strokeStyle = P.ink; ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(IX, 166); ctx.quadraticCurveTo(96, 152, 124, 124);
        ctx.moveTo(92, 156); ctx.lineTo(118, 170);
        ctx.stroke();

        // Snowdrifts & swirling diagonal winter sleet
        ctx.fillStyle = P.paper;
        ctx.beginPath();
        ctx.moveTo(IX, 318); ctx.quadraticCurveTo(116, 304, 162, 316);
        ctx.quadraticCurveTo(204, 326, IX + IW, 312);
        ctx.lineTo(IX + IW, 340); ctx.lineTo(IX, 340); ctx.closePath(); ctx.fill();
        rainLines(ctx, IX, IY, IW, IH, 68, -0.26, P.paper, rng, 0.55);
        stipple(ctx, ICX, 178, 82, 110, 55, P.paper, rng, 1.35, 0.72);
      }
    },
    // 10: 假释倒数撕历
    {
      title: "假释日历",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, IH, [0, "#241d20", 0.55, "#4d5459", 1, "#262022"], P.ink, 0.3);

        // Wall nail & vintage red-top daily tear-off calendar (日めくり)
        ctx.fillStyle = gilt;
        ctx.beginPath(); ctx.arc(ICX, 90, 3.8, 0, TAU); ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(ICX, 90); ctx.lineTo(ICX, 104); ctx.stroke();

        // Calendar wooden backing & thick block of remaining sheets
        ctx.fillStyle = "#2b1c1c";
        ctx.fillRect(102, 102, 96, 134);
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.1; ctx.strokeRect(102, 102, 96, 134);

        // Crimson header clamp ("2016")
        ctx.fillStyle = P.mid;
        ctx.fillRect(102, 102, 96, 26);
        ctx.strokeStyle = P.ink; ctx.strokeRect(102, 102, 96, 26);
        ctx.fillStyle = P.g4;
        ctx.font = "bold 11px Georgia, serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("2016  DEC", ICX, 115);

        // Crisp ivory calendar page showing Release Day "14" (2016.12.14!)
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(106, 128); c.lineTo(194, 128);
          c.lineTo(194, 218); c.quadraticCurveTo(186, 232, 174, 230);
          c.lineTo(106, 230); c.closePath();
        }, { fill: P.paper, stroke: P.ink, lw: 1.1 });
        // Perforated tear line
        ctx.strokeStyle = P.accent; ctx.lineWidth = 0.7; ctx.setLineDash([2.5, 2.5]);
        ctx.beginPath(); ctx.moveTo(108, 133); ctx.lineTo(192, 133); ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = P.mid;
        ctx.font = "bold 52px Georgia, serif";
        ctx.fillText("14", ICX, 182);
        // Subtle engraved crossed-out red ring
        ctx.strokeStyle = P.accent; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(ICX, 180, 34, 0, TAU); ctx.stroke();

        // Fluttering torn calendar pages drifting downward like falling leaves (11, 12, 13)
        const fallen = [
          [94, 272, -0.35, "11"],
          [156, 286, 0.24, "12"],
          [202, 260, 0.42, "13"]
        ];
        for (const [fx, fy, rot, num] of fallen) {
          ctx.save();
          ctx.translate(fx, fy);
          ctx.rotate(rot);
          engraveShape(ctx, c => {
            c.beginPath();
            c.moveTo(-18, -20); c.quadraticCurveTo(0, -16, 18, -20);
            c.lineTo(20, 20); c.quadraticCurveTo(0, 16, -20, 20);
            c.closePath();
          }, { fill: P.paperDim, stroke: P.ink, lw: 0.9 });
          ctx.fillStyle = P.ink;
          ctx.font = "bold 14px Georgia, serif";
          ctx.fillText(num, 0, 2);
          // Red diagonal slash crossing off the past day
          ctx.strokeStyle = P.accent; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(-12, -12); ctx.lineTo(12, 12); ctx.stroke();
          ctx.restore();
        }
        stipple(ctx, ICX, 262, 62, 34, 24, P.g4, rng, 0.7, 0.3);
      }
    },
    // J: 停摆怀表链环
    {
      title: "怀表",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, IH, [0, "#21191c", 0.5, "#464d52", 1, "#1c1719"], P.ink, 0.34);

        // Diamond filigree lattice background
        crossHatch(ctx, IX, IY, IW, IH, 45, -45, 16, P.g3, 0.45, 0.24);

        // Snapped brass watch chain hanging from top & dangling broken links
        ctx.strokeStyle = gilt; ctx.lineWidth = 1.5;
        for (let i = 0; i < 6; i++) {
          ctx.beginPath(); ctx.ellipse(ICX, 88 + i * 9, 3.8, 6, 0, 0, TAU); ctx.stroke();
        }
        // Broken chain tail whipping right
        for (let i = 0; i < 5; i++) {
          ctx.beginPath(); ctx.ellipse(196 + i * 7, 294 + i * 6, 5, 3, 0.5, 0, TAU); ctx.stroke();
        }

        // Open hunter-case antique pocket watch (lid opened upward)
        ctx.fillStyle = gilt;
        ctx.beginPath(); ctx.arc(ICX, 142, 11, 0, TAU); ctx.stroke();
        // Watch body case
        engraveShape(ctx, c => { c.beginPath(); c.arc(ICX, 224, 56, 0, TAU); }, {
          fill: gilt, stroke: P.ink, lw: 1.4
        });
        // Half-exposed skeletal clockwork gears inside right half of dial!
        ctx.fillStyle = P.paper;
        ctx.beginPath(); ctx.arc(ICX, 224, 48, 0, TAU); ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9; ctx.stroke();

        // Cutaway dark chamber showing brass balance wheel & gears on lower right
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(ICX, 224); ctx.arc(ICX, 224, 46, -0.1, Math.PI * 0.72); ctx.closePath();
        ctx.fillStyle = "#221b1d"; ctx.fill();
        ctx.clip();
        for (const [gx, gy, gr] of [[168, 240, 15], [148, 256, 11], [182, 224, 9]]) {
          ctx.strokeStyle = gilt; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(gx, gy, gr, 0, TAU); ctx.stroke();
          for (let t = 0; t < 10; t++) {
            const a = (t / 10) * TAU;
            ctx.beginPath();
            ctx.moveTo(gx + Math.cos(a) * (gr - 2), gy + Math.sin(a) * (gr - 2));
            ctx.lineTo(gx + Math.cos(a) * (gr + 3), gy + Math.sin(a) * (gr + 3));
            ctx.stroke();
          }
        }
        ctx.restore();

        // Roman hour ticks around outer ring
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1.1;
        for (let h = 0; h < 12; h++) {
          const a = (h / 12) * TAU - Math.PI / 2;
          ctx.beginPath();
          ctx.moveTo(ICX + Math.cos(a) * 38, 224 + Math.sin(a) * 38);
          ctx.lineTo(ICX + Math.cos(a) * 45, 224 + Math.sin(a) * 45);
          ctx.stroke();
        }
        // Frozen ornate spade hands stopped at midnight (12:00)
        ctx.strokeStyle = P.ink; ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(ICX, 224); ctx.lineTo(ICX, 186);
        ctx.moveTo(ICX, 224); ctx.lineTo(ICX - 18, 200);
        ctx.stroke();
        ctx.fillStyle = P.accent;
        ctx.beginPath(); ctx.arc(ICX, 224, 4, 0, TAU); ctx.fill();
        stipple(ctx, ICX, 224, 64, 64, 24, P.g4, rng, 0.7, 0.3);
      }
    },
    // Q: 铁栅斜阳沙漏
    {
      title: "夕阳与沙漏",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        // Late-afternoon amber-rust slanting sunset sky behind cell grating
        skyPlate(ctx, IX, IY, IW, 204, [0, "#2f2224", 0.5, "#7d3d2f", 1, "#d8a55d"], P.ink, 0.3);

        // Tall arched iron window grille in background
        ctx.strokeStyle = P.ink; ctx.lineWidth = 2.6;
        for (let bx = 92; bx <= 208; bx += 29) {
          ctx.beginPath(); ctx.moveTo(bx, IY); ctx.lineTo(bx, 224); ctx.stroke();
        }
        for (const by of [122, 174]) {
          ctx.beginPath(); ctx.moveTo(IX, by); ctx.lineTo(IX + IW, by); ctx.stroke();
        }

        // Stone window sill & engraved sundial floor with long diagonal bar shadows
        engraveShape(ctx, c => { c.beginPath(); c.rect(IX, 224, IW, 116); }, {
          fill: vGrad(ctx, 224, 340, [0, "#b89f79", 0.5, "#7b6c5c", 1, "#352e2e"]),
          stroke: P.ink, lw: 1.2
        });
        // Slanted parallel shadows of the prison bars slicing across the sill
        ctx.fillStyle = "#1d181a88";
        for (let bx = 78; bx <= 208; bx += 29) {
          ctx.beginPath();
          ctx.moveTo(bx, 224); ctx.lineTo(bx + 7, 224);
          ctx.lineTo(bx - 36, 340); ctx.lineTo(bx - 46, 340);
          ctx.closePath(); ctx.fill();
        }
        // Engraved brass sundial arc on floor
        ctx.strokeStyle = gilt; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.arc(ICX, 336, 68, -Math.PI * 0.85, -Math.PI * 0.15); ctx.stroke();

        // Gothic pillared tall brass hourglass standing on the sunlit sill
        ctx.fillStyle = gilt;
        ctx.fillRect(114, 134, 72, 7);
        ctx.fillRect(114, 282, 72, 7);
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9;
        ctx.strokeRect(114, 134, 72, 7);
        ctx.strokeRect(114, 282, 72, 7);
        // Ornate spiral side pillars
        ctx.strokeStyle = gilt; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(122, 141); ctx.lineTo(122, 282);
        ctx.moveTo(178, 141); ctx.lineTo(178, 282);
        ctx.stroke();

        // Hourglass blown glass chambers
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(128, 141); c.lineTo(172, 141);
          c.bezierCurveTo(172, 186, 152, 204, 152, 211);
          c.bezierCurveTo(152, 218, 172, 236, 172, 282);
          c.lineTo(128, 282);
          c.bezierCurveTo(128, 236, 148, 218, 148, 211);
          c.bezierCurveTo(148, 204, 128, 186, 128, 141);
          c.closePath();
        }, { fill: "#f7ecd22a", stroke: P.paper, lw: 1.15 });

        // Last remaining grains of gold sand almost spent (nearing release)
        ctx.fillStyle = P.g2;
        ctx.beginPath(); ctx.moveTo(144, 198); ctx.lineTo(156, 198); ctx.lineTo(150, 210); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(150, 236); ctx.lineTo(170, 281); ctx.lineTo(130, 281); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = P.g4; ctx.lineWidth = 0.85;
        ctx.beginPath(); ctx.moveTo(150, 210); ctx.lineTo(150, 240); ctx.stroke();
        stipple(ctx, ICX, 260, 16, 14, 22, P.g4, rng, 0.8, 0.65);
      }
    },
    // K: 熔烬铭心之镜
    {
      title: "镜中人",
      draw(ctx, P, rng) {
        const gilt = goldGrad(ctx, P, IX, IY, IX + IW, IY + IH);
        skyPlate(ctx, IX, IY, IW, IH, [0, "#1c1517", 0.5, "#3d2226", 1, "#181416"], P.ink, 0.34);
        sunburst(ctx, ICX, 182, 46, 126, 44, P.g3, 0.55, 0.28);

        // Ornate baroque oval hand-mirror frame & handle
        engraveShape(ctx, c => {
          c.beginPath();
          c.moveTo(143, 254); c.lineTo(157, 254);
          c.lineTo(154, 326); c.quadraticCurveTo(ICX, 334, 146, 326);
          c.closePath();
        }, { fill: gilt, stroke: P.ink, lw: 1.1 });
        // Outer gilded oval bezel
        engraveShape(ctx, c => { c.beginPath(); c.ellipse(ICX, 182, 54, 72, 0, 0, TAU); }, {
          fill: gilt, stroke: P.ink, lw: 1.4
        });
        // Recessed silvered antique mirror glass
        engraveShape(ctx, c => { c.beginPath(); c.ellipse(ICX, 182, 45, 62, 0, 0, TAU); }, {
          fill: rGrad(ctx, ICX - 10, 162, 4, 64, [0, "#e9e6dc", 0.55, "#8f989e", 1, "#2f363c"]),
          stroke: P.ink, lw: 1.1,
          hatch: { x: 105, y: 120, w: 90, h: 124, angle: -42, step: 4.5, color: P.ink, alpha: 0.2 }
        });

        // Calm watchful engraved eye reflected at center of mirror ("最不能信任的就是自己")
        ctx.save();
        ctx.translate(ICX, 174);
        ctx.fillStyle = P.paper;
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-28, 0);
        ctx.quadraticCurveTo(0, -18, 28, 0);
        ctx.quadraticCurveTo(0, 18, -28, 0);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Iris & pupil with diamond highlight
        ctx.fillStyle = "#3f2428";
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.8; ctx.stroke();
        ctx.fillStyle = P.ink;
        ctx.beginPath(); ctx.arc(0, 0, 4.8, 0, TAU); ctx.fill();
        ctx.fillStyle = P.paper;
        ctx.beginPath(); ctx.arc(-3, -3, 1.8, 0, TAU); ctx.fill();
        ctx.restore();

        // Swaying clockwork pendulum reflected below the eye
        ctx.strokeStyle = P.g4; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(ICX, 196); ctx.lineTo(ICX + 12, 224); ctx.stroke();
        ctx.fillStyle = gilt;
        ctx.beginPath(); ctx.arc(ICX + 12, 226, 6.5, 0, TAU); ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.8; ctx.stroke();

        // Fine hairline crack radiating across upper right mirror glass
        ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(186, 144); ctx.lineTo(166, 162); ctx.lineTo(182, 180);
        ctx.moveTo(166, 162); ctx.lineTo(154, 150);
        ctx.stroke();

        // Crown diamond finial & drifting engraved ash embers around mirror
        drawSuit(ctx, 3, ICX, 106, 9, P.accent, gilt, 1);
        for (let i = 0; i < 24; i++) {
          const ax = IX + 12 + rng() * (IW - 24);
          const ay = IY + 14 + rng() * (IH - 28);
          if (Math.hypot((ax - ICX) / 56, (ay - 182) / 74) > 1.02) {
            ctx.fillStyle = i % 3 === 0 ? P.g4 : P.paperDim;
            ctx.globalAlpha = 0.65;
            ctx.beginPath();
            ctx.ellipse(ax, ay, 2.2 + rng() * 2, 0.9, rng() * Math.PI, 0, TAU);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      }
    }
  ];

  const DECK = [SPADES, HEARTS, CLUBS, DIAMONDS];

  // Public API: window.archiveArt(ctx, suit, rank) -> Chinese imagery name string
  window.archiveArt = function archiveArt(ctx, suit, rank) {
    const s = ((suit | 0) % 4 + 4) % 4;
    const r = ((rank | 0) % 13 + 13) % 13;
    const card = DECK[s][r];
    if (!ctx) return card.title;

    const P = PALETTES[s];
    const rng = mkRng((s + 1) * 9973 + (r + 1) * 313 + 2011);

    ctx.save();
    // Strictly confine all drawing to center x=51..249, y=48..372
    ctx.beginPath();
    ctx.rect(X0, Y0, W, H);
    ctx.clip();

    drawFrameBase(ctx, s, r, P);

    // Clip to varied ornamental inner plate aperture and draw the bespoke engraving
    ctx.save();
    aperturePath(ctx, r);
    ctx.clip();
    card.draw(ctx, P, rng);

    // Subtle copperplate vignette & engraved print registration sheen
    const vig = ctx.createRadialGradient(ICX, ICY, IW * 0.34, ICX, ICY, IH * 0.64);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(18,12,8,0.22)");
    ctx.fillStyle = vig;
    ctx.fillRect(IX, IY, IW, IH);
    ctx.restore();

    drawFrameOverlay(ctx, s, r, P, card.title);
    ctx.restore();

    return card.title;
  };
})();
