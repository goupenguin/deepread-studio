(() => {
  "use strict";
  const stage = document.getElementById("stageWorld");
  const sound = detail => document.dispatchEvent(new CustomEvent("desk-sound", { detail }));
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");

  function toy(id, label) {
    const el = document.createElement("button");
    el.type = "button";
    el.id = id;
    el.className = "desk-toy";
    el.dataset.label = label;
    el.setAttribute("aria-label", label);
    stage.append(el);
    return el;
  }
  function canvas(w, h, parent) {
    const el = document.createElement("canvas");
    el.width = w;
    el.height = h;
    el.setAttribute("aria-hidden", "true");
    parent?.append(el);
    return el.getContext("2d");
  }

  // A shuffled 52-card archive pack dealt without replacement.
  const cards = toy("deskCards", "发两张牌 · 掀起左上角咪牌");
  cards.innerHTML = '<span class="pack"></span><span class="leaf"></span>';
  const leaf = cards.lastElementChild;

  // Draw the print in 300 × 420 units at 2x resolution.
  const stock = canvas(600, 840);
  // Repeat a fine paper fibre tile instead of generating a half-million
  // random samples synchronously on the first frame of every room visit.
  const tile = canvas(156, 156);
  let seed = 131;
  const grain = tile.createImageData(156, 156);
  for (let i = 0; i < grain.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    grain.data[i] = grain.data[i+1] = grain.data[i+2] = seed >>> 31 ? 255 : 0;
    grain.data[i+3] = (seed >>> 24) * 0.07 + (i % 16 === 0 ? 4 : 0);
  }
  tile.putImageData(grain,0,0);
  stock.fillStyle=stock.createPattern(tile.canvas,"repeat");
  stock.fillRect(0,0,600,840);

  function print(parent,scale=2) {
    const c = canvas(300*scale, 420*scale, parent);
    c.scale(scale,scale);
    c.textAlign = "center";
    c.textBaseline = "middle";
    return c;
  }
  function foil(c) {
    const g = c.createLinearGradient(0, 0, 288, 414);
    ["#77542d", "#f0d99f", "#a47d45", "#d4b77b", "#765733"].forEach((v, i) => g.addColorStop(i / 4, v));
    return g;
  }
  function border(c, d, w, colour) {
    c.strokeStyle = colour;
    c.lineWidth = w;
    c.beginPath();
    c.roundRect(d, d, 300 - 2 * d, 420 - 2 * d, Math.max(2, 16 - d * 0.44));
    c.stroke();
  }
  function paper(c) {
    const g = c.createLinearGradient(0, 0, 300, 420);
    g.addColorStop(0, "#fff8e4");
    g.addColorStop(0.52, "#f4e7cb");
    g.addColorStop(1, "#ceaf84");
    c.fillStyle = g;
    c.fillRect(0, 0, 300, 420);
    border(c, 7, 1.3, "#8e6d4080");
    border(c, 11, 0.65, "#b89b6b");
    c.drawImage(stock.canvas, 0, 0, 300, 420);
  }

  const back = print();
  back.beginPath();
  back.roundRect(0, 0, 300, 420, 16);
  back.clip();
  const gilt = foil(back);
  const ink = back.createLinearGradient(0, 0, 300, 420);
  ink.addColorStop(0, "#283943");
  ink.addColorStop(0.65, "#10212a");
  ink.addColorStop(1, "#091219");
  back.fillStyle = ink;
  back.fillRect(0, 0, 300, 420);
  for (const [d, w] of [[3, 5], [12, 1.5], [19, 3], [26, 1]]) border(back, d, w, gilt);
  back.strokeStyle = gilt;
  for (let side = 0; side < 2; side++) {
    back.save();
    if (side) { back.translate(300, 420); back.rotate(Math.PI); }
    for (let i = 0; i < 18; i++) {
      back.lineWidth = 0.72;
      back.beginPath();
      back.moveTo(29, 36 + i * 9);
      back.bezierCurveTo(100, 40 + i * 6, 193, 188 - i * 7, 271, 33 + i * 9);
      back.stroke();
    }
    for (const x of [47, 253]) {
      back.save();
      back.translate(x, 47);
      back.fillStyle = "#14222b";
      back.beginPath();
      back.arc(0, 0, 19, 0, Math.PI * 2);
      back.fill();
      back.stroke();
      back.fillStyle = gilt;
      back.font = "26px Georgia,serif";
      back.fillText("♦", 0, 1);
      back.restore();
    }
    back.restore();
  }
  back.save();
  back.translate(150, 210);
  for (let j = 0; j < 64; j++) {
    back.rotate(Math.PI / 32);
    back.lineWidth = 1;
    back.beginPath();
    back.ellipse(0, -57, 14, 52, 0, 0, Math.PI * 2);
    back.stroke();
  }
  back.restore();
  for (const [r, w] of [[80, 3], [75, 1], [57, 2], [52, 1]]) {
    back.fillStyle = "#0e1e25";
    back.lineWidth = w;
    back.beginPath();
    back.arc(150, 210, r, 0, Math.PI * 2);
    back.fill();
    back.stroke();
  }
  back.font = "76px Georgia,serif";
  back.fillStyle = gilt;
  back.fillText("♠", 150, 211);
  back.drawImage(stock.canvas, 0, 0, 300, 420);

  const underside = canvas(200, 280, cards.firstElementChild);
  const topCard = canvas(200, 280, leaf);
  function transfer(from, to) {
    to.imageSmoothingQuality = "high";
    to.drawImage(from.canvas, 0, 0, to.canvas.width, to.canvas.height);
  }
  transfer(back, underside);
  topCard.drawImage(underside.canvas, 0, 0);

  const suits = ["东京夜色", "贵宾牌桌", "造纸家业", "铁窗岁月"];
  function illustration(id,scale=2) {
    const suit = id % 4, rank = Math.floor(id / 4);
    const mark = "♠♥♣♦"[suit], value = "A23456789TJQK"[rank].replace("T", "10");
    const inkCol = suit % 2 ? "#8b242a" : "#16242e";

    const face = print(null,scale);
    face.beginPath();
    face.roundRect(0, 0, 300, 420, 16);
    face.clip();
    paper(face);
    const title = window.archiveArt(face, suit, rank);
    face.fillStyle = inkCol;
    for (let flip = 0; flip < 2; flip++) {
      face.save();
      if (flip) { face.translate(300, 420); face.rotate(Math.PI); }
      face.font = "bold 38px Georgia,serif";
      face.fillText(value, 31, 38, 36);
      face.font = "34px Georgia,serif";
      face.fillText(mark, 31, 75);
      face.restore();
    }

    return {
      id,
      rank,
      suit,
      title,
      short: mark + " " + value,
      name: mark + value + " · " + title,
      image: face.canvas,
      points: rank >= 9 ? 0 : rank + 1
    };
  }

  /* =========================================================================
   * AUTHENTIC LIVE TEXAS HOLD'EM 3D HOLE-CARD PEEK ("护牌微掀看双角")
   * - Both hole cards start 100% FLAT FACE-DOWN on the green felt (先扣着),
   *   with a slight pure-horizontal offset (STACK_DX = 62, ~1 index column).
   * - Far ends stay anchored to the felt while the player lifts/arches the
   *   near-left edge UPWARD off the table in true 3D elastic perspective,
   *   peeking underneath the curved arch to read BOTH upright top-left
   *   corner symbols ([Card 1] [Card 2]) side-by-side inside the shadowed gap!
   * ========================================================================= */
  const STACK_DX = 62;
  const COLS = 5;
  const ROWS = 36;

  function drawTexTri(ctx, img, x0, y0, x1, y1, x2, y2, u0, v0, u1, v1, u2, v2) {
    const du1 = u1 - u0, dv1 = v1 - v0, du2 = u2 - u0, dv2 = v2 - v0;
    const det = du1 * dv2 - du2 * dv1;
    if (Math.abs(det) < 1e-4) return;
    const dx1 = x1 - x0, dy1 = y1 - y0, dx2 = x2 - x0, dy2 = y2 - y0;
    const a = (dx1 * dv2 - dx2 * dv1) / det;
    const c = (du1 * dx2 - du2 * dx1) / det;
    const e = x0 - a * u0 - c * v0;
    const b = (dy1 * dv2 - dy2 * dv1) / det;
    const d = (du1 * dy2 - du2 * dy1) / det;
    const f = y0 - b * u0 - d * v0;

    const cx = (x0 + x1 + x2) / 3, cy = (y0 + y1 + y2) / 3;
    const pad = 0.30;
    const expand = (px, py) => {
      const vx = px - cx, vy = py - cy;
      const len = Math.hypot(vx, vy) || 1;
      return [px + (vx / len) * pad, py + (vy / len) * pad];
    };
    const [p0x, p0y] = expand(x0, y0);
    const [p1x, p1y] = expand(x1, y1);
    const [p2x, p2y] = expand(x2, y2);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p0x, p0y);
    ctx.lineTo(p1x, p1y);
    ctx.lineTo(p2x, p2y);
    ctx.closePath();
    ctx.clip();
    ctx.setTransform(a, b, c, d, e, f);
    // Limit sampling to this patch plus a small gutter for edge filtering.
    const left = Math.min(u0, u1, u2) - 3, top = Math.min(v0, v1, v2) - 3;
    const width = Math.max(u0, u1, u2) - left + 3, height = Math.max(v0, v1, v2) - top + 3;
    ctx.drawImage(img, left, top, width, height, left, top, width, height);
    ctx.restore();
  }

  function buildCardGrid3D(ox, hOffset, uLift, project, cols, rows) {
    const totalW = 300 + STACK_DX;
    const xMid = totalW * 0.5;
    const liftCurve = uLift > 0 ? Math.pow(uLift, 0.82) : 0;
    const L = 180 + 112 * liftCurve;
    const alphaBase = liftCurve * 1.56; // Responsive elastic bend so first tug immediately opens a peek slit
    const dv = 420 / rows;
    const grid = Array.from({ length: cols + 1 }, () => new Array(rows + 1));

    for (let ci = 0; ci <= cols; ci++) {
      const u = (ci / cols) * 300;
      const worldX = ox + u - xMid;
      const xNorm = (ox + u) / totalW;
      // Thumb lifts near-left noticeably higher first while fingers anchor the right/far side on the felt
      const skew = 1.20 - 0.36 * xNorm;

      let y = 0, z = 420;
      for (let ri = rows; ri >= 0; ri--) {
        const v = ri * dv;
        let alpha = 0;
        if (v < L && uLift > 0.0005) {
          alpha = alphaBase * skew * Math.pow(1 - v / L, 1.16);
        }
        // Surface normal pointing toward CARD BACK: (0, cos(alpha), sin(alpha))
        const ny = Math.cos(alpha), nz = Math.sin(alpha);
        const px = worldX;
        const py = y + hOffset * ny;
        const pz = z + hOffset * nz;
        const pr = project(px, py, pz);
        grid[ci][ri] = {
          sx: pr.sx,
          sy: pr.sy,
          depth: pr.depth,
          u2x: u * 2,
          v2x: v * 2,
          v,
          y,
          alpha,
          ny,
          nz
        };
        if (ri > 0) {
          const vMid = (ri - 0.5) * dv;
          const aStep = (vMid < L && uLift > 0.0005)
            ? alphaBase * skew * Math.pow(1 - vMid / L, 1.16)
            : 0;
          z -= Math.cos(aStep) * dv;
          y += Math.sin(aStep) * dv;
        }
      }
    }
    return grid;
  }

  // Frameless In-World Desk Overlay: Phase 1 (3D Flat Face-Down Pair on Desk -> Thumb-Lift Peek) -> Phase 2 (Dual Showcase)
  const table = document.createElement("dialog");
  table.id = "squeezeTable";
  table.setAttribute("aria-label", "桌面看底牌");
  table.innerHTML =
    '<div class="hand">' +
      '<div class="squeeze-wrap" id="squeezeWrap" role="button" tabindex="0" aria-label="掀牌角，按回车或上方向键逐步掀开，按下方向键放低">' +
        '<canvas id="squeezeLens" width="960" height="700"></canvas>' +
      '</div>' +
      '<div class="pair" hidden></div>' +
      '<div class="verdict-box" id="verdictBox" hidden>' +
        '<div class="verdict-pts" id="verdictPts"></div>' +
        '<div class="verdict-note" id="verdictNote"></div>' +
        '<div class="verdict-progress" id="verdictProg"></div>' +
      '</div>' +
      '<output aria-live="polite"></output>' +
    '</div>' +
    '<section class="folio" hidden><h2 id="folioHeading">百亿深渊 · 藏牌册</h2><div class="plates"></div></section>' +
    '<section class="enlarged" hidden></section>' +
    '<nav>' +
      '<button class="collect" hidden></button>' +
      '<button class="again">直接亮牌</button>' +
      '<button class="putaway">收牌</button>' +
    '</nav>';
  document.body.append(table);

  const find = sel => table.querySelector(sel);
  const squeezeWrap = find("#squeezeWrap");
  const lensCanvas = find("#squeezeLens");
  const lensCtx = lensCanvas.getContext("2d");
  // Compile only when someone actually lifts a pair of cards.
  let mesh;
  function initMesh() {
    mesh=null;
    if(navigator.connection?.saveData||navigator.deviceMemory<=2)return;
    try {
      mesh=window.StudySqueeze?.create(lensCanvas,()=>{
        mesh=null;
        if(table.open&&!activeDeck.showing)renderMacroSqueeze();
      }) || null;
    } catch (_) { /* Keep the original 2D paper on this device. */ }
  }
  window.addEventListener("resize",()=>{
    if(table.open && !activeDeck.showing)renderMacroSqueeze();
  },{passive:true});
  const folioHeading = find("#folioHeading");
  const pair = find(".pair");
  const verdictBox = find("#verdictBox");
  const verdictPts = find("#verdictPts");
  const verdictNote = find("#verdictNote");
  const verdictProg = find("#verdictProg");
  const status = find("output");
  const again = find(".again");
  const collect = find(".collect");
  const folio = find(".folio");
  const zoom = find(".enlarged");
  const hand = find(".hand");

  function casinoVerdict(c1, c2) {
    const total = (c1.points + c2.points) % 10;
    const isPair = c1.rank === c2.rank;
    const pairTag = isPair ? " · 口袋对子" : "";
    if (isPair && (c1.rank === 0 || c1.rank >= 10)) {
      return {
        head: "顶级口袋大对 · " + c1.short + " / " + c2.short + "（百家乐 " + total + " 点）",
        note: "掀角扫见两张同点大牌的那半秒，正是牌桌上心跳与多巴胺同时飙到顶峰的瞬间。"
      };
    }
    if (total === 9) {
      return {
        head: "9 点 · 天牌例牌" + pairTag,
        note: "最高例牌，无需补牌即定胜负。连摸几把顺牌后，大脑最容易把随机方差错当成自己的“牌感”。"
      };
    }
    if (total === 8) {
      return {
        head: "8 点 · 天生例牌" + pairTag,
        note: "仅次于九点的天生例牌。微掀牌缝瞄见第二个角标的那半秒，正是多巴胺分泌冲上峰值的时刻。"
      };
    }
    if (total === 0) {
      return {
        head: "0 点 · 百家乐归零（Bacarà）" + pairTag,
        note: "两张加总凑十瞬间化零——“百家乐”原意就是零，也是高额牌桌最常引爆翻倍追损的一手。"
      };
    }
    if (total >= 6) {
      return {
        head: total + " 点 · 稳立成牌" + pairTag,
        note: "按例无需补牌。牌桌上的每一把稳牌都在拉长停留时间，让筹码慢慢麻痹对真实金额的痛感。"
      };
    }
    return {
      head: total + " 点 · 补牌博弈区" + pairTag,
      note: "点数悬在半空，按例进入补牌博弈——差一点就能翻盘的悬念，最容易勾着人押上“最后一把”。"
    };
  }

  // Pluggable Multi-Deck Registry so BOTH Casino Study Rooms (52-card pack) and Locker Room (12-card Jay Min Baseball Dossier pack)
  // share the exact same frameless in-world 3D desk peek!
  const decks = {};
  function registerDeck(cfg) {
    let seenSet = new Set();
    try {
      const saved = JSON.parse(localStorage.getItem(cfg.storageKey));
      if (Array.isArray(saved)) seenSet = new Set(saved.filter(n => Number.isInteger(n) && n >= 0 && n < cfg.total));
    } catch (_) {}
    decks[cfg.id] = {
      ...cfg,
      seen: seenSet,
      pending: [],
      round: [],
      prog: 0,
      showing: false
    };
    return decks[cfg.id];
  }

  registerDeck({
    id: "casino",
    total: 52,
    unlockAt: 6,
    storageKey: "dr-tokeru-plates-v1",
    albumHeading: "百亿深渊 · 藏牌册",
    unitLabel: "剧情牌面",
    collectAllLabel: "全套藏牌 · 52/52",
    collectPrefix: "藏牌册",
    backCanvas: back.canvas,
    renderCard: illustration,
    verdict: casinoVerdict,
    firstPeekHint: c1 => c1.short + "　·　再掀一点，看看另一张",
    triggerEl: cards,
    buildAlbum: (plates, dk, openCard) => {
      for (let suit = 0; suit < 4; suit++) {
        const heading = document.createElement("h3");
        heading.textContent = "♠♥♣♦"[suit] + "　" + suits[suit];
        plates.append(heading);
        for (let i = 0; i < 13; i++) {
          const id = i * 4 + suit, el = document.createElement("button");
          el.type = "button";
          el.disabled = !dk.seen.has(id);
          const thumb = canvas(180, 252, el);
          if (el.disabled) {
            thumb.imageSmoothingQuality = "high";
            thumb.drawImage(dk.backCanvas, 0, 0, 180, 252);
            el.setAttribute("aria-label", "尚未翻开");
          } else {
            const art = dk.renderCard(id);
            thumb.drawImage(art.image, 0, 0, 180, 252);
            el.setAttribute("aria-label", art.name);
            el.onclick = () => openCard(dk.renderCard(id));
          }
          plates.append(el);
        }
      }
    }
  });

  let activeDeck = decks.casino;
  let animId = 0;
  let lastRubSound = 0;

  function nextId(dk, exclude) {
    if (!dk.pending.length) {
      dk.pending = Array.from({ length: dk.total }, (_, i) => i).filter(i => dk.seen.size === dk.total || !dk.seen.has(i));
      if (dk.pending.length === 1 && dk.pending[0] === exclude) {
        dk.pending = Array.from({ length: dk.total }, (_, i) => i).filter(i => i !== exclude);
      }
      for (let i = dk.pending.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [dk.pending[i], dk.pending[j]] = [dk.pending[j], dk.pending[i]];
      }
    }
    return dk.pending.pop();
  }

  function renderMacroSqueeze() {
    const round = activeDeck.round;
    if (!lensCtx || !round.length) return;
    if(mesh===undefined)initMesh();
    const W = 960, H = 700;
    lensCtx.setTransform(1, 0, 0, 1, 0, 0);
    lensCtx.clearRect(0, 0, W, H);
    lensCtx.imageSmoothingEnabled = true;
    lensCtx.imageSmoothingQuality = "low";

    if (activeDeck.prog>=.29 && !activeDeck.peekFelt) {
      activeDeck.peekFelt=true;
      document.dispatchEvent(new CustomEvent("study-contact",{detail:"corner"}));
    }
    const uLift = Math.max(0, Math.min(1, activeDeck.prog / 0.88));
    const isLightOff = document.body.dataset.light === "off";

    // Transparent Canvas: NO opaque green box! Cards sit directly on the room's desk surface!
    const camX = -2 - 4 * uLift;
    const camY = 232 - 90 * uLift;
    const camZ = -216 + 26 * uLift;
    const tgtX = camX;
    const tgtY = 64 * uLift;
    const tgtZ = 184 - 66 * uLift;
    // Leave a paper-width margin even at the widest point of the bend.
    const focal = 617 - 11 * uLift;

    let fx = tgtX - camX, fy = tgtY - camY, fz = tgtZ - camZ;
    const fLen = Math.hypot(fx, fy, fz);
    fx /= fLen; fy /= fLen; fz /= fLen;
    let rx = fz, ry = 0, rz = -fx;
    const rLen = Math.hypot(rx, rz) || 1;
    rx /= rLen; rz /= rLen;
    const ux = fy * rz;
    const uy = fz * rx - fx * rz;
    const uz = -fy * rx;

    function project(wx, wy, wz) {
      const dx = wx - camX, dy = wy - camY, dz = wz - camZ;
      const zc = Math.max(40, dx * fx + dy * fy + dz * fz);
      const xc = dx * rx + dy * ry + dz * rz;
      const yc = dx * ux + dy * uy + dz * uz;
      return {
        sx: W * (0.5 - .030*uLift) + (xc / zc) * focal,
        sy: H * (0.56 + .105*uLift) - (yc / zc) * focal,
        depth: zc
      };
    }

    const cols=mesh?.cols||COLS, rows=mesh?.rows||ROWS;
    const grid2 = buildCardGrid3D(STACK_DX, 0.0, uLift, project,cols,rows);
    const grid1 = buildCardGrid3D(0, 2.5, uLift, project,cols,rows);

    // Keep the physical contact layer under the GPU cards. The WebGL surface
    // owns the paper and depth, while this backing canvas supplies the soft
    // desk contact, lifted hollow and the small lamp bounce that sells weight.
    let gpuBounceWarm, gpuBounceDim, gpuBounceWarmReady = false, gpuBounceDimReady = false;
    function paintGpuShadows() {
      const fl0 = project(-186, 0, -4), fr0 = project(188, 0, -4);
      const fr1 = project(188, 0, 424), fl1 = project(-186, 0, 424);
      lensCtx.save();
      const bounce = isLightOff ? (gpuBounceDim ||= lensCtx.createRadialGradient(W * 0.46, H * 0.62, 18, W * 0.48, H * 0.62, 340)) : (gpuBounceWarm ||= lensCtx.createRadialGradient(W * 0.46, H * 0.62, 18, W * 0.48, H * 0.62, 340));
      if (isLightOff ? !gpuBounceDimReady : !gpuBounceWarmReady) {
        bounce.addColorStop(0, isLightOff ? "rgba(136, 184, 240, 0.10)" : "rgba(255, 206, 132, 0.13)");
        bounce.addColorStop(0.65, "rgba(0, 0, 0, 0.18)");
        bounce.addColorStop(1, "rgba(0, 0, 0, 0)");
        if (isLightOff) gpuBounceDimReady = true; else gpuBounceWarmReady = true;
      }
      lensCtx.fillStyle = bounce;
      lensCtx.fillRect(60, 140, W - 120, H - 150);
      lensCtx.fillStyle = "rgba(3, 2, 1, " + (0.30 + 0.12 * uLift).toFixed(2) + ")";
      lensCtx.beginPath();
      lensCtx.moveTo(fl0.sx - 8, fl0.sy + 9 + uLift * 14);
      lensCtx.lineTo(fr0.sx + 10, fr0.sy + 9 + uLift * 10);
      lensCtx.lineTo(fr1.sx + 6, fr1.sy + 5);
      lensCtx.lineTo(fl1.sx - 6, fl1.sy + 5);
      lensCtx.closePath();
      lensCtx.fill();
      if (uLift > 0.02) {
        const cavGrad = lensCtx.createLinearGradient(0, grid1[0][0].sy, 0, fl0.sy + 12);
        cavGrad.addColorStop(0, "rgba(2, 2, 2, " + Math.min(0.48, 0.14 + uLift * 0.34).toFixed(2) + ")");
        cavGrad.addColorStop(1, "rgba(2, 2, 2, 0.04)");
        lensCtx.fillStyle = cavGrad;
        lensCtx.beginPath();
        lensCtx.moveTo(grid1[0][0].sx + 8, grid1[0][0].sy + 6);
        for (let ci = 1; ci <= cols; ci++) lensCtx.lineTo(grid2[ci][0].sx - 4, grid2[ci][0].sy + 6);
        lensCtx.lineTo(fr0.sx - 6, fr0.sy + 4);
        lensCtx.lineTo(fl0.sx + 6, fl0.sy + 4);
        lensCtx.closePath();
        lensCtx.fill();
      }
      lensCtx.restore();
    }

    // The WebGL surface includes its own paper edge and depth. Return before
    // drawing the software edge so transparent pixels never reveal a doubled
    // outline underneath the GPU layer.
    if(mesh){
      paintGpuShadows();
      mesh.paint(round,activeDeck.backCanvas,[grid1,grid2],uLift,isLightOff);
      return;
    }

    // 1. Grounded Desk-Surface Contact Shadow + Subtle Ambient Lamp Bounce directly onto the room's desk!
    const fl0 = project(-186, 0, -4), fr0 = project(188, 0, -4);
    const fr1 = project(188, 0, 424), fl1 = project(-186, 0, 424);
    lensCtx.save();
    const bounce = lensCtx.createRadialGradient(W * 0.46, H * 0.62, 18, W * 0.48, H * 0.62, 340);
    bounce.addColorStop(0, isLightOff ? "rgba(136, 184, 240, 0.10)" : "rgba(255, 206, 132, 0.13)");
    bounce.addColorStop(0.65, "rgba(0, 0, 0, 0.18)");
    bounce.addColorStop(1, "rgba(0, 0, 0, 0)");
    lensCtx.fillStyle = bounce;
    lensCtx.fillRect(60, 140, W - 120, H - 150);

    lensCtx.filter = "blur(" + (14 + Math.round(uLift * 14)) + "px)";
    lensCtx.fillStyle = "rgba(3, 2, 1, " + (0.42 + 0.14 * uLift).toFixed(2) + ")";
    lensCtx.beginPath();
    lensCtx.moveTo(fl0.sx - 8, fl0.sy + 9 + uLift * 14);
    lensCtx.lineTo(fr0.sx + 10, fr0.sy + 9 + uLift * 10);
    lensCtx.lineTo(fr1.sx + 6, fr1.sy + 5);
    lensCtx.lineTo(fl1.sx - 6, fl1.sy + 5);
    lensCtx.closePath();
    lensCtx.fill();
    lensCtx.restore();

    // 1b. Soft Translucent Hollow Shadow directly under the lifted front gap (keeps desk/books softly visible!)
    if (uLift > 0.02) {
      lensCtx.save();
      lensCtx.filter = "blur(16px)";
      const cavGrad = lensCtx.createLinearGradient(0, grid1[0][0].sy, 0, fl0.sy + 12);
      cavGrad.addColorStop(0, "rgba(2, 2, 2, " + Math.min(0.56, 0.18 + uLift * 0.42).toFixed(2) + ")");
      cavGrad.addColorStop(1, "rgba(2, 2, 2, 0.06)");
      lensCtx.fillStyle = cavGrad;
      lensCtx.beginPath();
      lensCtx.moveTo(grid1[0][0].sx + 8, grid1[0][0].sy + 6);
      for (let ci = 1; ci <= cols; ci++) lensCtx.lineTo(grid2[ci][0].sx - 4, grid2[ci][0].sy + 6);
      lensCtx.lineTo(fr0.sx - 6, fr0.sy + 4);
      lensCtx.lineTo(fl0.sx + 6, fl0.sy + 4);
      lensCtx.closePath();
      lensCtx.fill();
      lensCtx.restore();
    }

    // Software fallback for both cards, sorted from back to front.
    const quads = [];
    const specs = [
      { grid: grid2, face: round[1].image, orderBias: 0 },
      { grid: grid1, face: round[0].image, orderBias: 1 }
    ];

    for (const sp of specs) {
      const g = sp.grid;
      for (let ci = 0; ci < COLS; ci++) {
        for (let ri = 0; ri < ROWS; ri++) {
          const p00 = g[ci][ri];
          const p10 = g[ci + 1][ri];
          const p11 = g[ci + 1][ri + 1];
          const p01 = g[ci][ri + 1];

          const cross = (p10.sx - p00.sx) * (p01.sy - p00.sy) - (p10.sy - p00.sy) * (p01.sx - p00.sx);
          const isUnderside = cross > 0;
          const avgDepth = (p00.depth + p10.depth + p11.depth + p01.depth) * 0.25;
          const sortDepth = avgDepth + (isUnderside ? (sp.orderBias ? 0.9 : -0.9) : (sp.orderBias ? -0.9 : 0.9));

          quads.push({
            p00, p10, p11, p01,
            isUnderside,
            crossAbs: Math.abs(cross),
            tex: isUnderside ? sp.face : activeDeck.backCanvas,
            cardOrder: sp.orderBias,
            ci,
            ri,
            vMid: (p00.v + p01.v) * 0.5,
            alphaMid: (p00.alpha + p01.alpha) * 0.5,
            sortDepth
          });
        }
      }
    }

    quads.sort((a, b) => b.sortDepth - a.sortDepth);

    // 3. Render depth-sorted perspective strips with realistic 3D lighting & tent shadow!
    for (const q of quads) {
      const { p00, p10, p11, p01, tex, isUnderside } = q;
      if (q.crossAbs < 0.6) continue;

      drawTexTri(
        lensCtx, tex,
        p00.sx, p00.sy, p10.sx, p10.sy, p11.sx, p11.sy,
        p00.u2x, p00.v2x, p10.u2x, p10.v2x, p11.u2x, p11.v2x
      );
      drawTexTri(
        lensCtx, tex,
        p00.sx, p00.sy, p11.sx, p11.sy, p01.sx, p01.sy,
        p00.u2x, p00.v2x, p11.u2x, p11.v2x, p01.u2x, p01.v2x
      );

      let darkAlpha = 0;
      let sheenAlpha = 0;
      if (isUnderside) {
        const deepT = Math.max(0, Math.min(1, (q.vMid - 82) / 78));
        const lowLiftDim = Math.max(0, 0.42 - uLift * 0.45);
        darkAlpha = Math.min(0.94, lowLiftDim + deepT * 0.88);
        if (q.cardOrder === 1 && q.ci === 1) {
          darkAlpha = Math.min(0.94, darkAlpha + 0.16);
        }
      } else {
        const crest = Math.sin(Math.min(Math.PI, q.alphaMid * 1.8));
        sheenAlpha = crest * (isLightOff ? 0.13 : 0.19) * uLift;
        if (isLightOff) darkAlpha = 0.22;
        if (q.cardOrder === 0 && q.ci < 4) {
          darkAlpha = Math.min(0.88, darkAlpha + 0.28);
        }
      }

      if (darkAlpha > 0.01 || sheenAlpha > 0.01) {
        lensCtx.beginPath();
        lensCtx.moveTo(p00.sx, p00.sy);
        lensCtx.lineTo(p10.sx, p10.sy);
        lensCtx.lineTo(p11.sx, p11.sy);
        lensCtx.lineTo(p01.sx, p01.sy);
        lensCtx.closePath();
        if (darkAlpha > 0.01) {
          lensCtx.fillStyle = "rgba(4, 5, 6, " + darkAlpha.toFixed(3) + ")";
          lensCtx.fill();
        }
        if (sheenAlpha > 0.01) {
          lensCtx.fillStyle = isLightOff
            ? "rgba(196, 224, 255, " + sheenAlpha.toFixed(3) + ")"
            : "rgba(255, 236, 192, " + sheenAlpha.toFixed(3) + ")";
          lensCtx.fill();
        }
      }
    }

    // 4. Crisp ivory card-stock thickness rim strictly within rounded corners (u = 16..284)
    if (uLift > 0.015) {
      const lerpPt = (a, b, t) => ({ sx: a.sx + (b.sx - a.sx) * t, sy: a.sy + (b.sy - a.sy) * t });
      const insetT = 16 / (300 / COLS);
      for (const g of [grid1, grid2]) {
        lensCtx.save();
        lensCtx.strokeStyle = "rgba(248, 235, 204, " + Math.min(0.86, 0.28 + uLift * 0.68).toFixed(2) + ")";
        lensCtx.lineWidth = 2.0;
        lensCtx.lineCap = "round";
        lensCtx.beginPath();
        const pStart = lerpPt(g[0][0], g[1][0], insetT);
        const pEnd = lerpPt(g[COLS][0], g[COLS - 1][0], insetT);
        lensCtx.moveTo(pStart.sx, pStart.sy);
        for (let ci = 1; ci < COLS; ci++) {
          lensCtx.lineTo(g[ci][0].sx, g[ci][0].sy);
        }
        lensCtx.lineTo(pEnd.sx, pEnd.sy);
        lensCtx.stroke();
        lensCtx.restore();
      }
    } else {
      const pCue = grid1[0][0];
      const cue = lensCtx.createRadialGradient(pCue.sx + 34, pCue.sy - 8, 2, pCue.sx + 34, pCue.sy - 8, 66);
      cue.addColorStop(0, isLightOff ? "rgba(196, 224, 255, 0.34)" : "rgba(255, 234, 182, 0.36)");
      cue.addColorStop(0.55, isLightOff ? "rgba(148, 192, 246, 0.12)" : "rgba(244, 198, 114, 0.12)");
      cue.addColorStop(1, "rgba(244, 198, 114, 0)");
      lensCtx.fillStyle = cue;
      lensCtx.beginPath();
      lensCtx.arc(pCue.sx + 34, pCue.sy - 8, 66, 0, Math.PI * 2);
      lensCtx.fill();
    }
  }

  function updateUI() {
    const dk = activeDeck;
    const round = dk.round;
    if (!round.length) return;
    if (dk.showing) {
      squeezeWrap.hidden = true;
      pair.hidden = false;
      verdictBox.hidden = false;
      const v = dk.verdict(round[0], round[1]);
      verdictPts.textContent = v.head;
      verdictNote.textContent = v.note;
      verdictProg.textContent = dk.seen.size < dk.unlockAt
        ? "已收录 " + dk.seen.size + " / " + dk.total + " 张" + dk.unitLabel + "（集满 " + dk.unlockAt + " 张开启" + dk.collectPrefix + "）"
        : "已收录 " + dk.seen.size + " / " + dk.total + " 张" + dk.unitLabel + " · 点击任意牌面可放大细看";
      status.textContent = round[0].name + "　＋　" + round[1].name;
      again.textContent = "再发两张";
    } else {
      squeezeWrap.hidden = false;
      pair.hidden = true;
      verdictBox.hidden = true;
      again.textContent = "直接亮牌";
      updateHint();
    }
    collect.hidden = dk.seen.size < dk.unlockAt;
    collect.textContent = dk.seen.size === dk.total ? dk.collectAllLabel : dk.collectPrefix + " · " + dk.seen.size + "/" + dk.total;
  }

  function updateHint() {
    const dk = activeDeck;
    const [first, second] = dk.round;
    const marks = first.no ? "#" + first.no + "　＋　#" + second.no : first.short + "　＋　" + second.short;
    const hint = dk.prog <= 0.008 ? "按住近侧牌角往上掀，松手就停"
      : dk.prog < 0.29 ? "再掀一点，看看左边那张"
      : dk.prog < 0.44 ? "左边的角标露出来了"
      : dk.prog < 0.56 ? dk.firstPeekHint(first)
      : marks + "　·　再往上掀就摊开";
    if (status.textContent !== hint) status.textContent = hint;
  }

  function completeShow() {
    const dk = activeDeck;
    if (dk.showing || !table.open) return;
    stopPeek();
    const keyboard = document.activeElement === squeezeWrap;
    dk.prog = 1;
    dk.showing = true;
    dk.round.forEach(card => {
      dk.seen.add(card.id);
      card.el.classList.add("turned");
      card.el.setAttribute("aria-label", card.name + "，查看大图");
    });
    try { localStorage.setItem(dk.storageKey, JSON.stringify([...dk.seen])); } catch (_) {}
    sound({ type: "card", gain: 0.78, rate: 1.06 });
    updateUI();
    if (keyboard) dk.round[0].el.focus({ preventScroll: true });
  }

  function finishAll() {
    const dk = activeDeck;
    if (dk.showing || animId) return;
    stopPeek();
    if (reduced.matches) {
      completeShow();
      return;
    }
    const from = dk.prog;
    const start = performance.now();
    const dur = Math.max(220, (1 - from) * 440);
    function stepAnim(now) {
      if (!table.open || dk !== activeDeck) return;
      const t = Math.max(0, Math.min(1, (now - start) / dur));
      dk.prog = from + (0.94 - from) * (1 - (1 - t) * (1 - t));
      renderMacroSqueeze();
      if (t < 1) {
        animId = requestAnimationFrame(stepAnim);
      } else {
        animId = 0;
        completeShow();
      }
    }
    animId = requestAnimationFrame(stepAnim);
  }

  function makeShowcaseCard(dk, id) {
    const card = { ...dk.renderCard(id) };
    const el = document.createElement("button");
    el.type = "button";
    el.className = "covered";
    if (dk.showing) el.classList.add("turned");
    el.setAttribute("aria-label", dk.showing ? card.name + "，查看大图" : card.name);
    card.image.setAttribute("aria-hidden", "true");
    el.append(card.image);
    const cap = document.createElement("span");
    cap.className = "card-cap";
    cap.textContent = card.name;
    el.append(cap);
    el.onclick = () => {
      if (dk.showing) enlarge(card);
    };
    pair.append(el);
    card.el = el;
    return card;
  }

  let dragState = null;
  let dragFrame = 0;
  function stopPeek() {
    if (animId) cancelAnimationFrame(animId);
    if (dragFrame) cancelAnimationFrame(dragFrame);
    animId = dragFrame = 0;
    const pointer = dragState?.id;
    dragState = null;
    if (pointer != null && squeezeWrap.hasPointerCapture(pointer)) squeezeWrap.releasePointerCapture(pointer);
  }

  function paintPeek() {
    dragFrame = 0;
    renderMacroSqueeze();
    updateHint();
  }

  function nudge(amount) {
    if (activeDeck.showing || animId || dragState) return;
    const next = Math.max(0, Math.min(1, activeDeck.prog + amount));
    if (next === activeDeck.prog) return;
    activeDeck.prog = next;
    if (next >= 0.88) return completeShow();
    sound({ type: "card", gain: 0.36, rate: 0.85 + next * 0.25 });
    paintPeek();
  }

  squeezeWrap.onkeydown = e => {
    if (!["ArrowUp", "ArrowDown", "Enter", " "].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) nudge(e.key === "ArrowDown" ? -0.12 : e.key === "ArrowUp" ? 0.12 : 0.24);
  };
  squeezeWrap.onclick = e => { if (!e.detail) nudge(0.24); };
  squeezeWrap.onpointerdown = e => {
    if (activeDeck.showing || animId || dragState || e.button !== 0 || !e.isPrimary) return;
    squeezeWrap.setPointerCapture(e.pointerId);
    dragState = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      range: Math.max(130, squeezeWrap.getBoundingClientRect().height * 0.56),
      startProg: activeDeck.prog,
      moved: false
    };
  };
  squeezeWrap.onpointermove = e => {
    if (!dragState || dragState.id !== e.pointerId || activeDeck.showing || animId) return;
    const dx = e.clientX - dragState.x;
    const dy = e.clientY - dragState.y;
    if (!dragState.moved && Math.hypot(dx, dy) < 3) return;
    dragState.moved = true;
    const proj = (-dy * 0.96 + dx * 0.26) / dragState.range;
    const next = Math.max(0, Math.min(0.95, dragState.startProg + proj));
    if (next === activeDeck.prog) return;
    if (Math.abs(next - activeDeck.prog) > 0.09 && performance.now() - lastRubSound > 110) {
      lastRubSound = performance.now();
      sound({ type: "slide", gain: 0.24, rate: 0.92 + next * 0.35 });
    }
    activeDeck.prog = next;
    if (next >= 0.88) return completeShow();
    if (!dragFrame) dragFrame = requestAnimationFrame(paintPeek);
  };
  function endDrag(e) {
    if (!dragState || dragState.id !== e.pointerId) return;
    const tap = !dragState.moved && e.type === "pointerup";
    dragState = null;
    if (tap) nudge(0.24);
    if (dragFrame) {
      cancelAnimationFrame(dragFrame);
      paintPeek();
    }
  }
  squeezeWrap.onpointerup = squeezeWrap.onpointercancel = squeezeWrap.onlostpointercapture = endDrag;

  function deal() {
    stopPeek();
    pair.replaceChildren();
    const dk = activeDeck;
    dk.prog = 0;
    dk.peekFelt = false;
    dk.showing = false;
    const first = nextId(dk);
    dk.round = [makeShowcaseCard(dk, first), makeShowcaseCard(dk, nextId(dk, first))];
    sound({ type: "card", gain: 0.9, rate: 1.04 });
    resume();
  }

  function enlarge(card) {
    // Redraw the original line art, type and borders at inspection resolution.
    // Only the single enlarged card incurs the cost of the larger texture.
    const width=Math.min(innerWidth*.82,innerHeight*.52,780);
    const scale=Math.min(6,Math.max(3,Math.ceil(width*devicePixelRatio/300*1.25)));
    const cClone = activeDeck.renderCard(card.id,scale).image;
    cClone.setAttribute("role","img");
    cClone.setAttribute("aria-label",card.name);
    zoom.replaceChildren(cClone);
    const title = document.createElement("p");
    title.textContent = card.name;
    zoom.append(title);
    hand.hidden = folio.hidden = again.hidden = collect.hidden = true;
    zoom.hidden = false;
    find(".putaway").textContent = "返回";
  }

  function album() {
    stopPeek();
    hand.hidden = again.hidden = collect.hidden = true;
    folio.hidden = false;
    folioHeading.textContent = activeDeck.albumHeading;
    find(".putaway").textContent = "返回";
    const plates = find(".plates");
    plates.replaceChildren();
    activeDeck.buildAlbum(plates, activeDeck, enlarge);
  }

  function resume() {
    zoom.hidden = folio.hidden = true;
    hand.hidden = again.hidden = false;
    find(".putaway").textContent = "收牌";
    if (!activeDeck.showing) renderMacroSqueeze();
    updateUI();
  }

  function leave() {
    if (!zoom.hidden) {
      zoom.hidden = true;
      zoom.replaceChildren();
      if (table.dataset.album) { folio.hidden = false; return; }
      resume();
      return;
    }
    if (!folio.hidden) {
      delete table.dataset.album;
      resume();
      return;
    }
    stopPeek();
    table.close();
    mesh?.park();
    if (activeDeck.triggerEl) activeDeck.triggerEl.setAttribute("aria-expanded", "false");
    sound({ type: "card", gain: 0.66, rate: 0.89 });
  }

  function openDeck(deckId) {
    if (table.open) return;
    const dk = decks[deckId] || decks.casino;
    const switched = activeDeck !== dk;
    activeDeck = dk;
    delete table.dataset.album;
    if (!dk.round.length || dk.showing) {
      deal();
    } else {
      if (switched) pair.replaceChildren(...dk.round.map(card => card.el));
      resume();
    }
    table.showModal();
    if (dk.triggerEl) dk.triggerEl.setAttribute("aria-expanded", "true");
    document.dispatchEvent(new CustomEvent("study-toy-discovery", { detail: { toy: deckId === "locker" ? "lockerCards" : "cards" } }));
  }

  window.StudyCardPeek = {
    registerDeck,
    openDeck,
    stockCanvas: stock.canvas
  };

  collect.onclick = () => { table.dataset.album = "1"; album(); };
  again.onclick = () => { if (activeDeck.showing) deal(); else finishAll(); };
  find(".putaway").onclick = leave;
  find("nav").addEventListener("touchend", e => {
    const target = e.target.closest("button");
    if (!target || e.touches.length || !e.cancelable) return;
    e.preventDefault();
    const t = e.changedTouches[0];
    if (target.contains(document.elementFromPoint(t.clientX, t.clientY))) target.click();
  }, { passive: false });
  table.oncancel = e => { e.preventDefault(); leave(); };
  table.onclick = e => { if (e.target === table) leave(); };
  zoom.onclick = leave;
  cards.setAttribute("aria-expanded", "false");
  cards.onclick = () => openDeck("casino");

  // Fixed mahogany bowl, moving single-zero rotor, and an independent ball.
  const wheel = toy("deskWheel", "轻拨轮盘");
  const out = canvas(840, 386);
  const display = canvas(560, 258, wheel);
  display.imageSmoothingQuality = "high";
  const rotor = canvas(800, 800);
  const tau = Math.PI * 2, step = tau / 37;
  const slots = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  function gradient(c, colors, radial = false) {
    const g = radial ? c.createRadialGradient(0, 0, 0, 0, 0, 400) : c.createLinearGradient(-390, -50, 390, 60);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  const gold = ["#6a3818", "#dfb56b", "#fff0bb", "#a66826", "#502913", "#c98c45", "#f7d384", "#72411a"];
  const wood = ["#1b0b06", "#5b2815", "#964722", "#48200e", "#311209", "#6b2d15", "#260f08", "#100905"];
  function disc(c, r, fill, x = 0, y = 0) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
  }
  rotor.translate(400, 400);
  disc(rotor, 320, "#27170d");
  rotor.textAlign = "center";
  rotor.textBaseline = "middle";
  rotor.font = "bold 31px Georgia,serif";
  for (let i = 0; i < 37; i++) {
    rotor.save();
    rotor.rotate(i * step);
    rotor.beginPath();
    rotor.moveTo(0, 0);
    rotor.arc(0, 0, 313, -Math.PI / 2 - step / 2, -Math.PI / 2 + step / 2);
    rotor.closePath();
    rotor.fillStyle = i === 0 ? "#165238" : i % 2 ? "#862424" : "#151515";
    rotor.fill();
    rotor.strokeStyle = "#cc995b";
    rotor.lineWidth = 3;
    rotor.stroke();
    rotor.fillStyle = "#ffefc8";
    rotor.fillText(slots[i], 0, -282);
    rotor.restore();
  }
  disc(rotor, 210, gradient(rotor, gold));
  disc(rotor, 200, gradient(rotor, ["#1d0e07", "#ab6b35", "#3b180c", "#9a4e23", "#381509", "#1c0a05", "#24100b"], true));
  disc(rotor, 111, gradient(rotor, gold));
  disc(rotor, 90, "#311606");
  for (let i = 0; i < 4; i++) {
    rotor.rotate(Math.PI / 2);
    rotor.fillStyle = "#ac814d";
    rotor.fillRect(-7, -160, 14, 160);
    disc(rotor, 18, "#cead78", 0, -153);
  }
  const bowl = canvas(840, 386);
  bowl.setTransform(1, 0, 0, 0.36, 420, 164);
  const brass = gradient(bowl, gold);
  const veneer = gradient(bowl, wood);
  // Draw the four continuous bands of the turned base. Only the front
  // half of each ellipse is visible below the lip of the next band.
  for (const [depth, fill] of [[146, "#1c0e07"], [128, brass], [123, veneer], [4, brass]]) {
    bowl.fillStyle = fill;
    bowl.beginPath();
    bowl.arc(0, 0, 392, Math.PI, tau);
    bowl.arc(0, depth, 392 + depth * 0.04, 0, Math.PI);
    bowl.closePath();
    bowl.fill();
  }
  disc(bowl, 393, brass);
  disc(bowl, 388, veneer);
  disc(bowl, 362, brass);
  disc(bowl, 356, "#24110b");
  disc(bowl, 344, gradient(bowl, ["#2c1209", "#ba8448", "#492510", "#281307", "#502311", "#150905"]));
  disc(bowl, 322, brass);
  const cap = canvas(840, 386);
  cap.translate(420, 164);
  const metal = cap.createLinearGradient(-40, 0, 40, 0);
  gold.forEach((v, i) => metal.addColorStop(i / 7, v));
  cap.fillStyle = metal;
  cap.beginPath();
  cap.moveTo(-42, 1);
  cap.lineTo(-17, -29);
  cap.lineTo(-15, -67);
  cap.lineTo(15, -67);
  cap.lineTo(17, -29);
  cap.lineTo(42, 1);
  cap.closePath();
  cap.fill();
  const knob = cap.createRadialGradient(-8, -83, 1, 0, -73, 25);
  knob.addColorStop(0, "#fff7ca");
  knob.addColorStop(0.33, "#efc079");
  knob.addColorStop(1, "#5e3010");
  disc(cap, 24, knob, 0, -74);

  let angle = 0, ball = 0, rad = 238, lift = 0;
  function draw() {
    out.resetTransform();
    out.clearRect(0, 0, 840, 386);
    out.drawImage(bowl.canvas, 0, 0);
    out.setTransform(1, 0, 0, 0.36, 420, 164);
    out.rotate(angle);
    out.drawImage(rotor.canvas, -400, -400);
    out.resetTransform();
    out.drawImage(cap.canvas, 0, 0);
    const x = 420 + rad * Math.sin(ball), y = 164 - 0.36 * rad * Math.cos(ball);
    disc(out, 17 + lift * 0.17, "#190d0970", x + 4, y + 3);
    disc(out, 15, "#bc9e7c", x, y - 6 - lift);
    disc(out, 12, "#f9edd1", x - 2, y - 9 - lift);
    disc(out, 5, "#fff", x - 5, y - 12 - lift);
    display.clearRect(0, 0, display.canvas.width, display.canvas.height);
    transfer(out, display);
  }
  draw();

  let raf, drag, hide;
  function brake() {
    cancelAnimationFrame(raf);
    clearTimeout(hide);
    sound({ type: "roll", stop: true });
    wheel.classList.remove("stopped");
    wheel.dataset.label = "轻拨轮盘";
  }
  function spin(speed) {
    document.dispatchEvent(new CustomEvent("study-toy-discovery", { detail: { toy: "wheel" } }));
    brake();
    const a = angle, b = ball, r = rad;
    const duration = 1.75 + Math.abs(speed) * 0.21;
    if (!reduced.matches) sound({ type: "roll", duration: duration * 0.65, gain: 0.46 + 0.023 * Math.abs(speed) });
    const travel = speed * duration / 3;
    const counter = -Math.sign(speed) * (tau * 1.6 + Math.abs(travel) * 0.74);
    const pocket = Math.round((b + counter - a - travel) / step);
    const land = 0.76;
    const end = a + travel * (1 - (1 - land) ** 3) + pocket * step;
    const start = performance.now();
    let lastFall = 0;
    function frame(now) {
      const t = reduced.matches ? 1 : Math.max(0, Math.min(1, (now - start) / (1000 * duration)));
      angle = a + travel * (1 - (1 - t) ** 3);
      const catchUp = Math.min(1, t / land);
      ball = b + (end - b) * (1 - (1 - catchUp) ** 2.2);
      const fall = Math.min(1, Math.max(0, (t - 0.47) / 0.29));
      rad = r + (337 - r) * Math.min(1, t * 8) - 99 * fall * fall * (3 - 2 * fall);
      lift = 0;
      if (t >= land) ball = angle + pocket * step;
      for (const [lo, hi, h] of [[0.56, 0.66, 17], [0.66, 0.725, 9], [0.725, land, 4]]) {
        if (t >= lo && t < hi) {
          const u = (t - lo) / (hi - lo);
          lift = h * 4 * u * (1 - u);
          rad += lift * 0.62;
        }
        if (lastFall < lo && t >= lo && t - lo < 0.055)
          sound({ type: "tick", gain: 0.23 + h * 0.035, rate: 0.96 + Math.random() * 0.13 });
      }
      if (lastFall < land && t >= land) sound({ type: "tick", gain: 0.5, rate: 0.79 });
      lastFall = t;
      draw();
      if (t < 1) { raf = requestAnimationFrame(frame); return; }
      const n = (pocket % 37 + 37) % 37;
      const result = (n === 0 ? "绿" : n % 2 ? "红" : "黑") + " " + slots[n];
      wheel.dataset.label = result;
      wheel.setAttribute("aria-label", result + "，再拨一次");
      wheel.classList.add("stopped");
      angle %= tau;
      ball %= tau;
      hide = setTimeout(() => { wheel.classList.remove("stopped"); wheel.dataset.label = "轻拨轮盘"; }, 2200);
    }
    frame(start);
  }
  function bearing(e) {
    const rect = wheel.getBoundingClientRect();
    return Math.atan2(((e.clientY - rect.top) / rect.height - 0.43) * 1.28, (e.clientX - rect.left) / rect.width - 0.5);
  }
  wheel.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    brake();
    wheel.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, a: bearing(e), time: e.timeStamp, v: 0, moved: false };
  };
  wheel.onpointermove = e => {
    if (!drag || !e.isPrimary) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
    drag.moved = true;
    const a = bearing(e), delta = Math.atan2(Math.sin(a - drag.a), Math.cos(a - drag.a));
    drag.v = drag.v * 0.45 + 0.55 * delta * 1000 / Math.max(8, e.timeStamp - drag.time);
    drag.time = e.timeStamp;
    drag.a = a;
    if (!reduced.matches) { angle += delta; ball += delta; draw(); }
  };
  wheel.onpointerup = e => {
    if (!drag || !e.isPrimary) return;
    const v = drag.moved ? drag.v : 9 + Math.random() * 4;
    drag = null;
    spin((Math.sign(v) || 1) * Math.max(4, Math.min(20, Math.abs(v))));
  };
  function settle() {
    brake();
    drag = null;
    lift = 0;
    rad = 238;
    ball = angle + Math.round((ball - angle) / step) * step;
    wheel.setAttribute("aria-label", "轻拨轮盘");
    draw();
  }
  wheel.onpointercancel = settle;
  wheel.onclick = e => { if (!e.detail) spin(9 + Math.random() * 4); };
  document.addEventListener("visibilitychange", () => { if (document.hidden) { stopPeek(); settle(); } });
  window.addEventListener("pagehide", settle);
  reduced.addEventListener("change", () => {
    if (reduced.matches) {
      settle();
      if (animId && table.open) completeShow();
    }
  });
})();
