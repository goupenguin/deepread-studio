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
  const cards = toy("deskCards", "发两张牌 · 慢搓左上角");
  cards.innerHTML = '<span class="pack"></span><span class="leaf"></span>';
  const leaf = cards.lastElementChild;

  // Draw the print in 300 × 420 units at 2x resolution.
  const stock = canvas(600, 840);
  let seed = 131;
  function noise() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  const grain = stock.createImageData(600, 840);
  for (let i = 0; i < grain.data.length; i += 4) {
    const v = noise() > 0.5 ? 255 : 0;
    grain.data[i] = grain.data[i + 1] = grain.data[i + 2] = v;
    grain.data[i + 3] = noise() * 18 + (i % 16 === 0 ? 4 : 0);
  }
  stock.putImageData(grain, 0, 0);

  function print(parent) {
    const c = canvas(600, 840, parent);
    c.scale(2, 2);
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
  transfer(back, topCard);

  const suits = ["东京夜色", "贵宾牌桌", "造纸家业", "铁窗岁月"];
  function illustration(id) {
    const suit = id % 4, rank = Math.floor(id / 4);
    const face = print();
    paper(face);
    const title = window.archiveArt(face, suit, rank);
    const mark = "♠♥♣♦"[suit], value = "A23456789TJQK"[rank].replace("T", "10");
    face.fillStyle = suit % 2 ? "#8b242a" : "#16242e";
    // Authentic Macau VIP Baccarat 4-corner indices so peeling any corner reveals upright rank + suit!
    for (let flip = 0; flip < 2; flip++) {
      face.save();
      if (flip) { face.translate(300, 420); face.rotate(Math.PI); }
      for (const cx of [31, 269]) {
        face.font = "bold 38px Georgia,serif";
        face.fillText(value, cx, 38, 36);
        face.font = "34px Georgia,serif";
        face.fillText(mark, cx, 75);
      }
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

  // True 3D Top-Left Corner Fold Reflection (det = (-1)*(-1) = +1, upright un-mirrored pips!)
  function drawStackedCard(c, faceImage, q, idleDogEar) {
    // Card space is 300 x 420; (0, 0) is the TOP-LEFT corner being peeled toward bottom-right.
    const d = idleDogEar + q * 184;
    const theta = 0.70 - 0.14 * q; // ~40 deg -> ~32 deg natural thumb peel angle
    const nx = Math.cos(theta), ny = Math.sin(theta);
    const px = d * nx, py = d * ny;

    // 1. Soft drop-shadow of the entire card onto the table / underlying card
    c.save();
    c.shadowColor = "rgba(4, 3, 2, 0.74)";
    c.shadowBlur = 24;
    c.shadowOffsetX = 6;
    c.shadowOffsetY = 12;
    c.beginPath();
    // Clip out the peeled top-left triangle so the card's outer shadow reflects the missing corner!
    c.moveTo(px - ny * 900, py + nx * 900);
    c.lineTo(px + ny * 900, py - nx * 900);
    c.lineTo(px + ny * 900 + nx * 900, py - nx * 900 + ny * 900);
    c.lineTo(px - ny * 900 + nx * 900, py + nx * 900 + ny * 900);
    c.closePath();
    c.clip();
    c.beginPath();
    c.roundRect(0, 0, 300, 420, 16);
    c.fillStyle = "#0e1d24";
    c.fill();
    c.restore();

    // 2. Unpeeled face-down card back ((u,v)·n >= d)
    c.save();
    c.beginPath();
    c.moveTo(px - ny * 900, py + nx * 900);
    c.lineTo(px + ny * 900, py - nx * 900);
    c.lineTo(px + ny * 900 + nx * 900, py - nx * 900 + ny * 900);
    c.lineTo(px - ny * 900 + nx * 900, py + nx * 900 + ny * 900);
    c.closePath();
    c.clip();
    c.beginPath();
    c.roundRect(0, 0, 300, 420, 16);
    c.clip();
    c.drawImage(back.canvas, 0, 0, 300, 420);

    // Ambient crease shadow cast by the curled flap onto the navy-gold back
    const shLen = 18 + q * 46;
    const cast = c.createLinearGradient(px, py, px + nx * shLen, py + ny * shLen);
    cast.addColorStop(0, "rgba(3, 2, 1, 0.78)");
    cast.addColorStop(0.42, "rgba(5, 3, 2, 0.30)");
    cast.addColorStop(1, "rgba(5, 3, 2, 0)");
    c.fillStyle = cast;
    c.fillRect(0, 0, 300, 420);
    c.restore();

    // 3. Curled-over Top-Left Triangular Flap (reflected across crease line (u-px)nx + (v-py)ny = 0)
    c.save();
    c.translate(px, py);
    c.transform(1 - 2 * nx * nx, -2 * nx * ny, -2 * nx * ny, 1 - 2 * ny * ny, 0, 0);
    c.translate(-px, -py);

    // Clip to the peeled top-left triangle ((u,v)·n <= d) AND rounded card contour
    c.beginPath();
    c.moveTo(px - ny * 900, py + nx * 900);
    c.lineTo(px + ny * 900, py - nx * 900);
    c.lineTo(px + ny * 900 - nx * 900, py - nx * 900 - ny * 900);
    c.lineTo(px - ny * 900 - nx * 900, py + nx * 900 - ny * 900);
    c.closePath();
    c.clip();
    c.beginPath();
    c.roundRect(0, 0, 300, 420, 16);
    c.clip();

    // Draw underside card face (horizontally flipped in card coords so reflection restores +1 orientation!)
    c.save();
    c.translate(300, 0);
    c.scale(-1, 1);
    c.drawImage(faceImage, 0, 0, 300, 420);
    c.restore();

    // 3D cylindrical paper-arch highlight & shadow along the crease roll
    const span = Math.max(22, 24 + q * 38);
    const curl = c.createLinearGradient(px, py, px - nx * span, py - ny * span);
    curl.addColorStop(0.0, "rgba(44, 24, 8, 0.56)");
    curl.addColorStop(0.20, "rgba(255, 251, 232, 0.58)");
    curl.addColorStop(0.54, "rgba(155, 110, 58, 0.16)");
    curl.addColorStop(1.0, "rgba(50, 28, 8, 0)");
    c.fillStyle = curl;
    c.fillRect(0, 0, 300, 420);

    c.strokeStyle = "rgba(255, 243, 212, 0.72)";
    c.lineWidth = 1.6;
    c.beginPath();
    c.roundRect(0.8, 0.8, 298.4, 418.4, 16);
    c.stroke();
    c.restore();
  }

  // Modal DOM: Phase 1 (Zoomed Stacked Top-Left Squeeze Lens) -> Phase 2 (Full Dual-Card Showcase + VIP Verdict)
  const table = document.createElement("dialog");
  table.id = "squeezeTable";
  table.setAttribute("aria-label", "百亿深渊 · 百家乐咪牌台");
  table.innerHTML =
    '<div class="hand">' +
      '<div class="squeeze-wrap" id="squeezeWrap">' +
        '<div class="squeeze-head">' +
          '<span class="squeeze-badge">VIP 叠牌特写 · 露左上角</span>' +
          '<span id="squeezePctHint">轻按左上角往右下慢搓</span>' +
        '</div>' +
        '<canvas id="squeezeLens" width="960" height="740"></canvas>' +
      '</div>' +
      '<div class="pair" hidden></div>' +
      '<div class="verdict-box" id="verdictBox" hidden>' +
        '<div class="verdict-pts" id="verdictPts"></div>' +
        '<div class="verdict-note" id="verdictNote"></div>' +
        '<div class="verdict-progress" id="verdictProg"></div>' +
      '</div>' +
      '<output aria-live="polite"></output>' +
    '</div>' +
    '<section class="folio" hidden><h2>百亿深渊 · 藏牌册</h2><div class="plates"></div></section>' +
    '<section class="enlarged" hidden></section>' +
    '<nav>' +
      '<button class="collect" hidden></button>' +
      '<button class="again">直接开牌</button>' +
      '<button class="putaway">收牌</button>' +
    '</nav>';
  document.body.append(table);

  const find = sel => table.querySelector(sel);
  const squeezeWrap = find("#squeezeWrap");
  const lensCanvas = find("#squeezeLens");
  const lensCtx = lensCanvas.getContext("2d");
  const pctHint = find("#squeezePctHint");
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

  const key = "dr-tokeru-plates-v1";
  let seen = new Set(), pending = [], round = [], showing = false;
  let prog = 0; // Unified slow top-left peel progress in [0, 1]
  let animId = 0;
  let lastRubSound = 0;

  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved)) seen = new Set(saved.filter(n => Number.isInteger(n) && n >= 0 && n < 52));
  } catch (_) {}

  function nextId(exclude) {
    if (!pending.length) {
      pending = Array.from({ length: 52 }, (_, i) => i).filter(i => seen.size === 52 || !seen.has(i));
      if (pending.length === 1 && pending[0] === exclude) {
        pending = Array.from({ length: 52 }, (_, i) => i).filter(i => i !== exclude);
      }
      for (let i = pending.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pending[i], pending[j]] = [pending[j], pending[i]];
      }
    }
    return pending.pop();
  }

  function needHint(pts) {
    const win9 = (9 - pts + 10) % 10;
    const bust0 = (10 - pts) % 10;
    if (pts === 8 || pts === 9) return "首张已是天生高点，底牌见公仔/10 即稳坐例牌";
    if (pts === 0) return "首张公仔 0 点，输赢全押在底牌这一角";
    return "底牌配 " + win9 + " 即天牌九点，配 " + bust0 + " 则瞬间归零";
  }

  function verdictCopy(c1, c2, total) {
    const isPair = c1.rank === c2.rank;
    const pairTag = isPair ? " · 同点对子" : "";
    if (total === 9) {
      return {
        head: "9 点 · 天牌例牌" + pairTag,
        note: "百家乐最高例牌，无需补牌即定胜负。贵宾厅里连摸几把天牌，大脑最容易把随机方差错当成自己的“牌运”。"
      };
    }
    if (total === 8) {
      return {
        head: "8 点 · 天生例牌" + pairTag,
        note: "仅次于九点的天生例牌。慢搓到底牌角标浮现的那半秒，正是多巴胺分泌冲上峰值的时刻。"
      };
    }
    if (total === 0) {
      return {
        head: "0 点 · 百家乐归零（Bacarà）" + pairTag,
        note: "两张加总凑十瞬间化零——“百家乐”一词原意就是零，也是高额赌桌最常引爆翻倍追损的一手。"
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
      note: "点数悬在半空，按例进入第三张补牌博弈——差一点就能翻盘的悬念，最容易勾着人押上“最后一把”。"
    };
  }

  function renderMacroSqueeze() {
    if (!lensCtx || !round.length) return;
    const W = 960, H = 740;
    lensCtx.setTransform(1, 0, 0, 1, 0, 0);
    lensCtx.clearRect(0, 0, W, H);

    // Subtle casino baize spotlight + gold corner guide ring when idle
    const spot = lensCtx.createRadialGradient(350, 260, 30, 420, 340, 560);
    spot.addColorStop(0, "rgba(255, 224, 158, 0.14)");
    spot.addColorStop(0.55, "rgba(20, 36, 28, 0.05)");
    spot.addColorStop(1, "rgba(4, 7, 5, 0.46)");
    lensCtx.fillStyle = spot;
    lensCtx.fillRect(0, 0, W, H);

    // Progressive macro zoom (1.76x -> 1.94x) centered right on the two stacked top-left corners!
    const q1 = Math.max(0, Math.min(1, prog / 0.52));
    const q2 = Math.max(0, Math.min(1, (prog - 0.34) / 0.54));
    const zoomScale = 1.76 + 0.18 * Math.sin(Math.min(1, prog) * Math.PI * 0.65);

    lensCtx.save();
    lensCtx.translate(86, 78);
    lensCtx.scale(zoomScale, zoomScale);

    // Bottom Card (Card 2 — protruding cleanly at the upper-left so BOTH top-left corners are exposed!)
    lensCtx.save();
    lensCtx.translate(0, 0);
    lensCtx.rotate(-0.032);
    drawStackedCard(lensCtx, round[1].image, q2, 14);
    lensCtx.restore();

    // Top Card (Card 1 — stacked directly on top of Card 2 with thumb-fan stagger (+86, +34) in card units!)
    lensCtx.save();
    lensCtx.translate(86, 34);
    lensCtx.rotate(0.022);
    drawStackedCard(lensCtx, round[0].image, q1, 21);
    lensCtx.restore();

    // Subtle warm tactile corner cue before user starts dragging
    if (prog < 0.04) {
      const cue = lensCtx.createRadialGradient(96, 44, 4, 96, 44, 54);
      cue.addColorStop(0, "rgba(255, 236, 184, 0.42)");
      cue.addColorStop(0.55, "rgba(244, 198, 114, 0.14)");
      cue.addColorStop(1, "rgba(244, 198, 114, 0)");
      lensCtx.fillStyle = cue;
      lensCtx.beginPath();
      lensCtx.arc(96, 44, 54, 0, Math.PI * 2);
      lensCtx.fill();
    }

    lensCtx.restore();
  }

  function updateUI() {
    if (!round.length) return;
    const total = (round[0].points + round[1].points) % 10;
    if (showing) {
      squeezeWrap.hidden = true;
      pair.hidden = false;
      verdictBox.hidden = false;
      const v = verdictCopy(round[0], round[1], total);
      verdictPts.textContent = v.head;
      verdictNote.textContent = v.note;
      verdictProg.textContent = seen.size < 6
        ? "已收录 " + seen.size + " / 52 张剧情牌面（集满 6 张开启藏牌册）"
        : "已收录 " + seen.size + " / 52 张剧情牌面 · 点击任意牌面可放大细看";
      status.textContent = round[0].name + "　＋　" + round[1].name;
      again.textContent = "再发两张";
    } else {
      squeezeWrap.hidden = false;
      pair.hidden = true;
      verdictBox.hidden = true;
      again.textContent = "直接开牌";
      if (prog <= 0.01) {
        pctHint.textContent = "按住左上角往右下慢搓";
        status.textContent = "两张牌已叠好 · 按住左上角一点一点搓开（松手可随时停住）";
      } else if (prog < 0.22) {
        pctHint.textContent = "第一张露白边…";
        status.textContent = "左上角刚露净边……稳住手指，继续一点点往右下搓";
      } else if (prog < 0.36) {
        pctHint.textContent = "首张角标渐露…";
        status.textContent = "第一张牌角正在翻起……再搓一点看清首张点数";
      } else if (prog < 0.68) {
        pctHint.textContent = "首张 " + round[0].short + " · 搓底牌";
        status.textContent = "首张露角：" + round[0].short + "（" + round[0].points + " 点）· " + needHint(round[0].points);
      } else {
        pctHint.textContent = "底牌角标已露 · 即将开牌";
        status.textContent = "两张左上角都已露点……再往前推一点即可亮开双牌！";
      }
    }
    collect.hidden = seen.size < 6;
    collect.textContent = seen.size === 52 ? "全套藏牌 · 52/52" : "藏牌册 · " + seen.size + "/52";
  }

  function completeShow() {
    if (showing) return;
    if (animId) { cancelAnimationFrame(animId); animId = 0; }
    prog = 1;
    showing = true;
    round.forEach(card => {
      seen.add(card.id);
      card.el.classList.add("turned");
      card.el.setAttribute("aria-label", card.name + "，查看大图");
    });
    try { localStorage.setItem(key, JSON.stringify([...seen])); } catch (_) {}
    sound({ type: "card", gain: 0.78, rate: 1.06 });
    updateUI();
  }

  function finishAll() {
    if (showing || animId) return;
    if (reduced.matches) {
      completeShow();
      return;
    }
    const from = prog;
    const start = performance.now();
    const dur = Math.max(220, (1 - from) * 440);
    function stepAnim(now) {
      const t = Math.min(1, (now - start) / dur);
      prog = from + (0.94 - from) * (1 - (1 - t) * (1 - t));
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

  function makeShowcaseCard(id) {
    const card = illustration(id);
    const el = document.createElement("button");
    el.type = "button";
    el.className = "covered";
    el.setAttribute("aria-label", card.name);
    const faceOut = canvas(600, 840, el);
    faceOut.drawImage(card.image, 0, 0);
    const cap = document.createElement("span");
    cap.className = "card-cap";
    cap.textContent = card.name;
    el.append(cap);
    el.onclick = () => {
      if (showing) enlarge(card);
    };
    pair.append(el);
    card.el = el;
    return card;
  }

  // Interactive 1:1 Pointer Drag on the Stacked Top-Left Macro Squeeze Lens
  let dragState = null;
  squeezeWrap.onpointerdown = e => {
    if (showing || animId || e.button !== 0 || !e.isPrimary) return;
    squeezeWrap.setPointerCapture(e.pointerId);
    dragState = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      startProg: prog,
      moved: false
    };
  };
  squeezeWrap.onpointermove = e => {
    if (!dragState || dragState.id !== e.pointerId || showing || animId) return;
    const dx = e.clientX - dragState.x;
    const dy = e.clientY - dragState.y;
    if (!dragState.moved && Math.hypot(dx, dy) < 3) return;
    dragState.moved = true;

    const rect = squeezeWrap.getBoundingClientRect();
    const norm = Math.max(150, Math.hypot(rect.width, rect.height) * 0.48);
    // Natural peel vector: dragging from top-left toward bottom-right (or downward / rightward) opens;
    // dragging back toward top-left lets you flex the corner back slightly like real card stock!
    const proj = (dx * 0.64 + dy * 0.77) / norm;
    const next = Math.max(0, Math.min(0.95, dragState.startProg + proj));

    if (Math.abs(next - prog) > 0.09 && performance.now() - lastRubSound > 110) {
      lastRubSound = performance.now();
      sound({ type: "slide", gain: 0.24, rate: 0.92 + next * 0.35 });
    }
    prog = next;
    renderMacroSqueeze();
    updateUI();

    // Only transition into full dual-card showcase once both corners are genuinely peeled open (>= 87%)!
    if (prog >= 0.87) {
      dragState = null;
      completeShow();
    }
  };
  squeezeWrap.onpointerup = e => {
    if (!dragState || dragState.id !== e.pointerId) return;
    // If user simply tapped without dragging, nudge the corner open by +22% per tap so tap-only users can also inch it open!
    if (!dragState.moved) {
      prog = Math.min(0.92, prog + 0.24);
      sound({ type: "card", gain: 0.36, rate: 0.85 + prog * 0.25 });
      if (prog >= 0.90) {
        dragState = null;
        completeShow();
        return;
      }
      renderMacroSqueeze();
      updateUI();
    }
    dragState = null;
  };
  squeezeWrap.onpointercancel = () => { dragState = null; };

  function deal() {
    if (animId) { cancelAnimationFrame(animId); animId = 0; }
    pair.replaceChildren();
    const first = nextId();
    round = [makeShowcaseCard(first), makeShowcaseCard(nextId(first))];
    prog = 0;
    showing = false;
    renderMacroSqueeze();
    sound({ type: "card", gain: 0.9, rate: 1.04 });
    updateUI();
  }

  function enlarge(card) {
    const cClone = document.createElement("canvas");
    cClone.width = 600;
    cClone.height = 840;
    cClone.getContext("2d").drawImage(card.image, 0, 0);
    zoom.replaceChildren(cClone);
    const title = document.createElement("p");
    title.textContent = card.name;
    zoom.append(title);
    hand.hidden = folio.hidden = again.hidden = collect.hidden = true;
    zoom.hidden = false;
    find(".putaway").textContent = "返回";
  }

  function album() {
    hand.hidden = again.hidden = collect.hidden = true;
    folio.hidden = false;
    find(".putaway").textContent = "返回";
    const plates = find(".plates");
    plates.replaceChildren();
    for (let suit = 0; suit < 4; suit++) {
      const heading = document.createElement("h3");
      heading.textContent = "♠♥♣♦"[suit] + "　" + suits[suit];
      plates.append(heading);
      for (let i = 0; i < 13; i++) {
        const id = i * 4 + suit, el = document.createElement("button");
        el.type = "button";
        el.disabled = !seen.has(id);
        const thumb = canvas(180, 252, el);
        if (el.disabled) {
          transfer(back, thumb);
          el.setAttribute("aria-label", "尚未翻开");
        } else {
          const art = illustration(id);
          thumb.drawImage(art.image, 0, 0, 180, 252);
          el.setAttribute("aria-label", art.name);
          el.onclick = () => enlarge(illustration(id));
        }
        plates.append(el);
      }
    }
  }

  function resume() {
    zoom.hidden = folio.hidden = true;
    hand.hidden = again.hidden = false;
    find(".putaway").textContent = "收牌";
    if (!showing) renderMacroSqueeze();
    updateUI();
  }

  function leave() {
    if (!zoom.hidden) {
      zoom.hidden = true;
      if (table.dataset.album) { folio.hidden = false; return; }
      resume();
      return;
    }
    if (!folio.hidden) {
      delete table.dataset.album;
      resume();
      return;
    }
    table.close();
    cards.setAttribute("aria-expanded", "false");
    sound({ type: "card", gain: 0.66, rate: 0.89 });
  }

  collect.onclick = () => { table.dataset.album = "1"; album(); };
  again.onclick = () => { if (showing) deal(); else finishAll(); };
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
  cards.onclick = () => {
    if (table.open) return;
    if (!round.length || showing) deal();
    resume();
    table.showModal();
    cards.setAttribute("aria-expanded", "true");
  };

  // Fixed mahogany bowl, moving single-zero rotor, and an independent ball.
  const wheel = toy("deskWheel", "轻拨轮盘");
  const out = canvas(840, 386);
  const display = canvas(280, 129, wheel);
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
  for (let d = 146; d >= 0; d -= 1) disc(bowl, 392 + d * 0.04, d > 128 ? "#1c0e07" : d > 123 || d < 5 ? brass : veneer, 0, d);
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
    display.clearRect(0, 0, 280, 129);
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
  document.addEventListener("visibilitychange", () => { if (document.hidden) settle(); });
  window.addEventListener("pagehide", settle);
  reduced.addEventListener("change", () => { if (reduced.matches) settle(); });
})();
