(() => {
  "use strict";
  const world = document.getElementById("stageWorld");
  const room = world?.querySelector(".room-art");
  if (!room || document.getElementById("hsDice")) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const button = document.createElement("button");
  button.type = "button";
  button.id = "hsDice";
  button.setAttribute("aria-label", "掷两颗骰子");
  button.style.cssText = "position:absolute;z-index:20;background:transparent;border:0;padding:0;cursor:grab;touch-action:none;overflow:visible";
  const layer = document.createElement("canvas");
  layer.width = 480;
  layer.height = 480;
  layer.style.cssText = "position:absolute;pointer-events:none;left:50%;top:50%;transform:translate(-50%,-50%)";
  layer.setAttribute("aria-hidden", "true");
  const c = layer.getContext("2d");
  if (!c) return;
  if (!document.getElementById("deskDiceGleamCss")) {
    const st = document.createElement("style");
    st.id = "deskDiceGleamCss";
    st.textContent =
      "@keyframes diceHaloPulse{0%,100%{opacity:.22;transform:translate(-50%,-50%) rotate(-24deg) scale(.92)}45%{opacity:.88;transform:translate(-50%,-50%) rotate(-24deg) scale(1.04)}70%{opacity:.28;transform:translate(-50%,-50%) rotate(-24deg) scale(.95)}}" +
      "#hsDice .dice-gleam{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);aspect-ratio:1;pointer-events:none;transition:opacity .2s ease}" +
      "#hsDice.is-rolling .dice-gleam{opacity:0!important}" +
      "#hsDice .dice-gleam i{position:absolute;width:21.5%;height:21.5%;border-radius:34%;transform:translate(-50%,-50%) rotate(-24deg);pointer-events:none;mix-blend-mode:screen;filter:blur(2px);" +
      "background:radial-gradient(circle at 44% 36%,rgba(255,248,224,.92) 0%,rgba(252,212,136,.44) 34%,rgba(240,186,98,.10) 58%,transparent 74%);" +
      "animation:diceHaloPulse 5.2s ease-in-out -4.15s infinite;transition:opacity .22s ease,transform .22s ease}" +
      "#hsDice .dice-gleam i:last-child{animation-delay:-3.92s}" +
      "body[data-light='off'] #hsDice .dice-gleam i{background:radial-gradient(circle at 44% 36%,rgba(226,242,255,.86) 0%,rgba(168,208,252,.38) 36%,rgba(128,176,232,.08) 60%,transparent 74%)}" +
      "#hsDice:hover .dice-gleam i,#hsDice:focus-visible .dice-gleam i{animation:none;opacity:.98;transform:translate(-50%,-50%) rotate(-24deg) scale(1.10)}" +
      "@media(prefers-reduced-motion:reduce){#hsDice .dice-gleam i{animation:none;opacity:.44}}";
    document.head.appendChild(st);
  }
  const gleam = document.createElement("span");
  gleam.className = "dice-gleam";
  gleam.setAttribute("aria-hidden", "true");
  const halos = [document.createElement("i"), document.createElement("i")];
  gleam.append(halos[0], halos[1]);
  button.append(layer, gleam);
  world.append(button);

  // Centres in decoded image pixels. Tall photographs include extra floor and ceiling.
  const centres = {
    ginza:     [[[1132,620],[1178,631]],     [[865.5,1020],[899.5,1028.5]]],
    tokyo:     [[[1183,633],[1223.5,623.5]], [[907,996],[938,989]]],
    mayfair:   [[[1130,621],[1179,626]],     [[861,986],[898,990]]],
    manhattan: [[[1183,630],[1223,621]],     [[901,993],[932,986]]]
  };
  const ivory = {
    bgGinzaWarm:[249,227,194],     bgGinzaDim:[222,199,170],
    bgTokyoWarm:[235,175,112],     bgTokyoNeon:[176,156,137],
    bgMayfairWarm:[242,216,178],   bgMayfairDim:[172,178,166],
    bgManhattanWarm:[242,202,154], bgManhattanDim:[166,178,186]
  };
  const LOCK_OWNER = "dice";
  let photo, points, tint, patch, start, rolling = false, rollMode = "preset";
  let backingScale = 3;
  let values, flights, bodies, raf = 0, lastFrame = 0;
  let drag = null, suppressClickUntil = 0;
  let poses = [4,5].map((value,i) => ({value, x:0, y:0, angle:i ? -.44 : -.5}));
  const diceKey = "dr-dice-v1";
  let contacted = false;

  try {
    const saved = JSON.parse(localStorage.getItem(diceKey));
    if (Array.isArray(saved) && saved.length === 2 && saved.every(p =>
        Number.isInteger(p?.value) && p.value >= 1 && p.value <= 6 &&
        Number.isFinite(p.x) && Math.abs(p.x) <= 24 && Number.isFinite(p.y) && Math.abs(p.y) <= 18 &&
        Number.isFinite(p.angle) && Math.abs(p.angle) <= 1.2)) {
      poses = saved;
      values = poses.map(p => p.value);
      flights = poses.map(p => ({from:p,to:p,arcs:[{time:0,end:1,speed:0}],delay:0,end:1,spin:0,flip:0}));
      button.setAttribute("aria-label", "再掷两颗骰子，正面点数为" + values.join(" 和 "));
    }
  } catch (_) {}

  function hasOtherLock() {
    const lk = room._deskPropLock;
    return !!(lk && lk.owner !== LOCK_OWNER);
  }
  function acquireLock(pointerId) {
    room._deskPropLock = { owner: LOCK_OWNER, pointerId };
  }
  function releaseLock(pointerId) {
    if (room._deskPropLock?.owner === LOCK_OWNER &&
        (pointerId == null || room._deskPropLock.pointerId === pointerId)) {
      room._deskPropLock = null;
    }
  }
  function roomBlocked() {
    return document.hidden ||
      document.body.dataset.scene === "locker" ||
      document.body.classList.contains("is-unbinding") ||
      !!document.querySelector("dialog[open]");
  }

  function align() {
    photo = room.querySelector(".scene-bg.is-shown");
    const isLocker = document.body.dataset.scene === "locker";
    tint = isLocker ? null : ivory[photo?.id];
    button.hidden = !tint || !photo?.naturalWidth;
    if (button.hidden) {
      cancelDrag();
      finish();
      return;
    }
    const kind = photo.id.startsWith("bgTokyo") ? "tokyo" :
      photo.id.startsWith("bgManhattan") ? "manhattan" :
      photo.id.startsWith("bgMayfair") ? "mayfair" : "ginza";
    const tokyo = kind === "tokyo" || kind === "manhattan";
    const tall = photo.naturalHeight > photo.naturalWidth;
    const pair = centres[kind][+tall];
    const x = (pair[0][0]+pair[1][0])/2, y = (pair[0][1]+pair[1][1])/2;
    const scale = 1344/photo.naturalWidth;
    points = pair.map(([a,b]) => [(a-x)*scale, (b-y)*scale]);
    const top = tall ? .890625 + (kind === "ginza" ? .0228*8/3 : 0) : 0;
    Object.assign(button.style, {
      left: x*scale/13.44+"%", top: (y*scale/756-top)*100+"%",
      transform:"translate(-50%,-50%)", width:"7.15%", height:"max(24px,7.4%)"
    });
    layer.style.width = 160/13.44/7.15*100+"%";
    layer.style.height = "auto";
    layer.style.filter = "blur(min(.32px,.023vw))";
    gleam.style.width = layer.style.width;

    // Scale backing canvas cleanly for 4K / high-DPI displays without blurring.
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const layerCss = layer.getBoundingClientRect().width || (button.clientWidth * 160 / 13.44 / 7.15) || 160;
    const superSample = dpr > 1.25 ? 1.25 : 1;
    backingScale = Math.min(6, Math.max(3, Math.ceil((layerCss * dpr * superSample) / 160)));
    const targetDim = 160 * backingScale;
    if (layer.width !== targetDim) {
      layer.width = layer.height = targetDim;
    }

    function syncHalos() {
      if (!points) return;
      points.forEach(([px, py], idx) => {
        const dx = values ? (poses[idx]?.x || 0) : 0;
        const dy = values ? (poses[idx]?.y || 0) : 0;
        halos[idx].style.left = ((80 + px + dx) / 160 * 100).toFixed(2) + "%";
        halos[idx].style.top = ((80 + py + dy) / 160 * 100).toFixed(2) + "%";
      });
    }
    button._syncHalos = syncHalos;
    syncHalos();

    // Sample neighbouring wood. Feather each edge without covering the chips.
    const patchScale = Math.min(4, Math.max(2, Math.ceil(backingScale * .75)));
    patch = document.createElement("canvas");
    patch.width = patch.height = 160 * patchScale;
    const p = patch.getContext("2d");
    p.imageSmoothingEnabled = true;
    p.imageSmoothingQuality = "high";
    p.setTransform(patchScale, 0, 0, patchScale, patch.width / 2, patch.height / 2);
    for (const [a,b] of points) {
      p.save();
      p.translate(a,b);
      // Keep the entire silhouette opaque, including its upper corners.
      const pad = tokyo ? 0 : 2;
      for (let r=0; r<6; r++) {
        p.fillStyle = r ? "rgba(0,0,0,.25)" : "black";
        p.beginPath();
        const half = 20+pad+r;
        p.roundRect(-half,2-half,2*half,2*half-4,11+r);
        p.fill();
      }
      p.restore();
    }
    p.globalCompositeOperation = "source-in";
    if (tokyo) {
      p.drawImage(photo,x+52/scale,y-30/scale,64/scale,65/scale,-54,-30,108,65);
    } else {
      p.drawImage(photo,x-80/scale,y+43/scale,160/scale,20/scale,-80,-40,160,80);
    }
    p.globalCompositeOperation = "source-atop";
    const ambient = p.createLinearGradient(0,-24,0,24);
    ambient.addColorStop(0,tokyo ? "rgba(12,7,6,.12)" : "rgba(15,7,3,.54)");
    ambient.addColorStop(1,tokyo ? "rgba(12,7,6,.27)" : "rgba(15,7,3,.18)");
    p.fillStyle = ambient;
    p.fillRect(-80,-40,160,80);
    if (tokyo) {
      const reflection = p.createLinearGradient(0,0,0,23);
      reflection.addColorStop(0,"transparent");
      reflection.addColorStop(1,(photo.id === "bgTokyoWarm" || photo.id === "bgManhattanWarm") ? "rgba(52,23,8,.85)" : "rgba(26,16,14,.79)");
      p.fillStyle = reflection;
      p.fillRect(-54,0,108,28);
    }
    if (rolling && rollMode === "physics" && bodies) paintPair(bodiesToPair(bodies));
    else if (drag?.moved && bodies) paintPair(bodiesToPair(bodies));
    else if (values) paint(rolling ? performance.now()-start : Infinity);
  }
  new MutationObserver(align).observe(room,{subtree:true,attributes:true,attributeFilter:["class","data-plate"]});
  new MutationObserver(align).observe(document.body,{attributes:true,attributeFilter:["data-scene","data-light"]});
  room.addEventListener("load", e => { if (e.target.matches(".scene-bg.is-shown")) align(); }, true);
  window.addEventListener("resize", () => { if (!button.hidden && !rolling && !drag) align(); }, { passive: true });

  // Front, top, right and their opposites. Rotate the same solid throughout the throw.
  const turns = [null,[0,0],[-1,0],[0,-1],[0,1],[1,0],[0,2]];
  const axes = [[1,0,0],[0,1,0],[0,0,1]];
  function orientation(pitch, yaw, angle) {
    function rotate([x,y,z]) {
      const a = x*Math.cos(yaw)+z*Math.sin(yaw);
      const b = z*Math.cos(yaw)-x*Math.sin(yaw);
      const d = y*Math.cos(pitch)-b*Math.sin(pitch);
      const e = b*Math.cos(pitch)+y*Math.sin(pitch);
      return [a*Math.cos(angle)+e*Math.sin(angle), d, e*Math.cos(angle)-a*Math.sin(angle)];
    }
    const basis = axes.map(rotate);
    return basis;
  }

  // Incremental 3D Rodrigues rotation + Gram-Schmidt orthonormalization for real-time physics tumbling.
  function rotVec(v, ux, uy, uz, ang) {
    const co = Math.cos(ang), si = Math.sin(ang);
    const dot = ux*v[0] + uy*v[1] + uz*v[2];
    const cx = uy*v[2] - uz*v[1];
    const cy = uz*v[0] - ux*v[2];
    const cz = ux*v[1] - uy*v[0];
    return [
      v[0]*co + cx*si + ux*dot*(1-co),
      v[1]*co + cy*si + uy*dot*(1-co),
      v[2]*co + cz*si + uz*dot*(1-co)
    ];
  }
  function orthonormalize(basis) {
    const [a, b] = basis;
    const la = Math.hypot(a[0], a[1], a[2]) || 1;
    const na = [a[0]/la, a[1]/la, a[2]/la];
    const dab = b[0]*na[0] + b[1]*na[1] + b[2]*na[2];
    const tb = [b[0]-dab*na[0], b[1]-dab*na[1], b[2]-dab*na[2]];
    const lb = Math.hypot(tb[0], tb[1], tb[2]) || 1;
    const nb = [tb[0]/lb, tb[1]/lb, tb[2]/lb];
    const nc = [
      na[1]*nb[2] - na[2]*nb[1],
      na[2]*nb[0] - na[0]*nb[2],
      na[0]*nb[1] - na[1]*nb[0]
    ];
    return [na, nb, nc];
  }
  function stepBasis(basis, wx, wy, wz, dt) {
    const mag = Math.hypot(wx, wy, wz);
    if (mag < 1e-5) return basis;
    const ang = mag * dt;
    const ux = wx / mag, uy = wy / mag, uz = wz / mag;
    return orthonormalize(basis.map(v => rotVec(v, ux, uy, uz, ang)));
  }
  function blendBasis(cur, target, alpha) {
    const mixed = cur.map((v, j) => [
      v[0] + (target[j][0] - v[0]) * alpha,
      v[1] + (target[j][1] - v[1]) * alpha,
      v[2] + (target[j][2] - v[2]) * alpha
    ]);
    return orthonormalize(mixed);
  }
  function frontFaceOf(basis) {
    // Compare each local axis against camera-front (+Z) to read the settled front pip face.
    let bestIdx = 2, bestAbs = -1;
    for (let i = 0; i < 3; i++) {
      const av = Math.abs(basis[i][2]);
      if (av > bestAbs) { bestAbs = av; bestIdx = i; }
    }
    const pos = basis[bestIdx][2] >= 0;
    const value = bestIdx === 0 ? (pos ? 3 : 4) : bestIdx === 1 ? (pos ? 5 : 2) : (pos ? 1 : 6);
    const v = basis[bestIdx];
    const sign = pos ? 1 : -1;
    const rawYaw = Math.atan2(v[0] * sign, v[2] * sign);
    const angle = Math.max(-.68, Math.min(-.26, rawYaw < -.1 ? rawYaw : -.48 + (rawYaw - .2) * .25));
    return { value, angle };
  }
  function poseToBasis(p) {
    const [pitch, yaw] = turns[p.value];
    return orientation(pitch * Math.PI / 2, yaw * Math.PI / 2, p.angle);
  }

  // Ray march only a small tile around each die. Reuse the buffers across frames.
  function tile(size) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    return {canvas,ctx,size,pixels:ctx.createImageData(size,size)};
  }
  const fine = tile(132), fast = tile(44), medium = tile(66);
  let fineHi = null, mediumHi = null;
  let movingTile;
  function pickTiles() {
    const constrained = navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4;
    const dpr = window.devicePixelRatio || 1;
    const hi = dpr > 1.25 && !constrained && button.clientWidth >= 80;
    const rest = hi ? (fineHi ||= tile(176)) : fine;
    const move = constrained || button.clientWidth < 80 ? fast : (hi ? (mediumHi ||= tile(84)) : medium);
    return { rest, move };
  }

  const square = x => x*x;
  const outside = x => x-Math.max(-7.5,Math.min(7.5,x));
  // Distance to the nearest recessed pip on this face.
  function pit(n,u,v) {
    const a = Math.abs(u)-5.8, b = Math.abs(v)-5.8;
    let d = n%2 ? u*u+v*v : Infinity;
    if (n>=4 || (n>=2 && u*v>0)) d = Math.min(d,a*a+b*b);
    if (n===6) d = Math.min(d,a*a+v*v);
    return d;
  }
  function die(basis,buffer) {
    for (const axis of basis) {
      const [,y,z] = axis;
      axis[1] = y*Math.cos(.34)+z*Math.sin(.34);
      axis[2] = z*Math.cos(.34)-y*Math.sin(.34);
    }
    const [a,b,d] = basis;
    const {canvas,ctx,size,pixels} = buffer;
    const data = pixels.data;
    data.fill(0);
    for (let j=0; j<size; j++) {
      const y = (j+.5)*44/size-22;
      for (let i=0; i<size; i++) {
        const x = (i+.5)*44/size-22;
        if (x*x+y*y>405) continue;
        const ax = a[0]*x+a[1]*y, bx = b[0]*x+b[1]*y, dx = d[0]*x+d[1]*y;
        let z=20, u,v,w, l,m,h, distance;
        // A box expanded by a sphere. The offset from the inner box gives the normal.
        for (let step=0; step<18; step++) {
          u=ax+a[2]*z; v=bx+b[2]*z; w=dx+d[2]*z;
          l=outside(u); m=outside(v); h=outside(w);
          distance = Math.sqrt(l*l+m*m+h*h)-7;
          if (distance<.035 || z< -10) break;
          z-=distance;
        }
        if (distance>=.035) continue;
        const nx=(a[0]*l+b[0]*m+d[0]*h)/7;
        const ny=(a[1]*l+b[1]*m+d[1]*h)/7;
        const nz=(a[2]*l+b[2]*m+d[2]*h)/7;
        const r2 = Math.abs(u)>14 ? pit(u>0?3:4,v,w) :
          Math.abs(v)>14 ? pit(v>0?5:2,w,u) : pit(w>0?1:6,u,v);
        const lamp = Math.max(0,-.57*nx-.49*ny+.59*nz);
        let light = .285+.73*lamp-.004*x-.001*y;
        // Mild surface variation fixed in object space, so it turns with the die.
        const seed = 83*Math.round(u*2)+137*Math.round(v*2)+41*Math.round(w*2);
        const grain = Math.sin(seed*seed);
        light += .035*grain;
        let shine = 12*Math.max(0,-.33*nx-.46*ny+.824*nz)**32;
        if (r2<6.25) {
          const rim = clamp((r2-4.1)/2.15);
          light *= .135+.5*rim;
          shine = 2+47*Math.max(0,1-square(r2-2.1)/2)*lamp;
        }
        const k = 4*(j*size+i);
        data[k] = tint[0]*light+shine;
        data[k+1] = tint[1]*light+shine-9*(1-light);
        data[k+2] = tint[2]*light+shine-17*(1-light);
        data[k+3] = 255;
      }
    }
    ctx.putImageData(pixels,0,0);
    c.drawImage(canvas,-22,-22,44,44);
  }

  const motions = {
    roll:    {height:5,  bounce:.32, coast:205, flips:0, spins:0},
    bounce:  {height:31, bounce:.49, coast:95,  flips:1, spins:0},
    stagger: {height:16, bounce:.40, coast:135, flips:1, spins:0},
    spin:    {height:8,  bounce:.29, coast:360, flips:0, spins:1}
  };
  const gravity = .00165;
  const random = (lo,hi) => lo+(hi-lo)*Math.random();
  const clamp = t => Math.max(0,Math.min(1,t));
  const clampRange = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function plan(from,i,kind,lead) {
    const m = motions[kind], side = i ? 1 : -1;
    const delay = kind === "stagger" && i !== lead ? random(225,295) : random(0,24);
    const to = {
      value:values[i], x:side*random(2,kind === "roll" ? 6 : 12),
      y:random(-5,8), angle:random(-.68,-.28)
    };
    // Rebounds lose speed, reducing both flight time (ms) and height.
    const arcs = [];
    let time = delay, speed = Math.sqrt(2*gravity*m.height*random(.88,1.09));
    while (speed > .03) {
      const end = time+2*speed/gravity;
      arcs.push({time,end,speed});
      time = end;
      speed *= m.bounce;
    }
    return {from,to,delay,arcs,hit:0,end:time+m.coast,
      flip:m.flips*side*4, spin:m.spins*side*2*Math.PI};
  }

  function sample(f,elapsed,i) {
    const {from,to,delay,end,arcs} = f;
    const t = clamp((elapsed-delay)/(end-delay));
    const travel = 1-(1-t)**2;
    const arc = arcs.find(a => elapsed >= a.time && elapsed < a.end);
    const height = arc ? gravity*(elapsed-arc.time)*(arc.end-elapsed)/2 : 0;
    const k = 1-(1-clamp((elapsed-delay)/(arcs.at(-1).end-delay)))**2;
    const mix = key => from[key]+(to[key]-from[key])*travel;
    function turn(j) {
      const a = turns[from.value][j], b = turns[to.value][j];
      const delta = (b-a+6)%4-2;
      return (a+(delta+(j ? 0 : f.flip))*k)*Math.PI/2;
    }
    const rock = .19*Math.sin(3*Math.PI*t)*(1-t);
    const basis = orientation(turn(0)+rock,turn(1),mix("angle")+f.spin*travel);
    // Rounded cube = half-size 7.5 plus a radius 7 bevel.
    const extent = j => 7+basis.reduce((r,v) => r+7.5*Math.abs(v[j]),0);
    const [x,y] = points[i];
    return {basis,x:x+mix("x"),y:y+mix("y"),width:extent(0),
      lift:height+(extent(1)-14.5)*Math.cos(.34),height};
  }

  function bodiesToPair(list) {
    return list.map((b, i) => {
      const extent = j => 7 + b.basis.reduce((r, v) => r + 7.5 * Math.abs(v[j]), 0);
      return {
        basis: b.basis.map(v => [v[0], v[1], v[2]]),
        x: points[i][0] + b.x,
        y: points[i][1] + b.y,
        width: extent(0),
        lift: b.h + Math.max(0, extent(1) - 14.5) * Math.cos(.34),
        height: b.h
      };
    });
  }

  function paintPair(pair, useFine) {
    if (button.hidden || !points || !patch) return;
    const half = layer.width / 2;
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "high";
    c.setTransform(backingScale, 0, 0, backingScale, half, half);
    c.clearRect(-80,-80,160,160);
    c.drawImage(patch,-80,-80,160,160);
    const [left,right] = pair;
    const dx = right.x - left.x, dy = right.y - left.y;
    const dist = Math.hypot(dx, dy);
    const minGap = left.width + right.width + 1;
    if (dist < minGap && dist > 1e-4) {
      const push = (minGap - dist) / 2;
      const nx = dx / dist, ny = dy / dist;
      left.x -= nx * push; left.y -= ny * push;
      right.x += nx * push; right.y += ny * push;
    } else if (dist <= 1e-4) {
      left.x -= minGap / 2;
      right.x += minGap / 2;
    }
    const dim = document.body.dataset.light === "off";
    const lampOffset = dim ? 1.5 : 3;
    for (const {x,y,height,lift} of pair) {
      c.save();
      c.translate(x + lampOffset + lift * (dim ? .09 : .16), y + 14);
      c.scale(23+height*.19,6+height*.13);
      const shadow = c.createRadialGradient(0,0,0,0,0,1);
      shadow.addColorStop(0,"rgba(8,3,1,"+(.94/(1+height*.11))+")");
      shadow.addColorStop(.46,"rgba(9,4,1,"+(.71/(1+lift*.15))+")");
      shadow.addColorStop(1,"transparent");
      c.fillStyle = shadow;
      c.fillRect(-1,-1,2,2);
      c.restore();
      if (lift<6) {
        c.save();
        c.translate(x,y+15);
        c.scale(15,3.4);
        const contact = c.createRadialGradient(0,0,0,0,0,1);
        contact.addColorStop(0,"rgba(8,3,1,"+(.93*(1-lift/6))+")");
        contact.addColorStop(1,"transparent");
        c.fillStyle = contact;
        c.fillRect(-1,-1,2,2);
        c.restore();
      }
    }
    const { rest } = pickTiles();
    const buffer = (!useFine && (rolling || drag?.moved)) ? (movingTile || medium) : rest;
    // Draw back-to-front by Y during 3D physics flight; preserve [0,1] order at rest.
    const order = (!useFine && rollMode === "physics" && pair[0].y > pair[1].y) ? [pair[1], pair[0]] : pair;
    for (const {basis,x,y,lift} of order) {
      c.save();
      c.translate(x,y-lift);
      die(basis,buffer);
      c.restore();
    }
  }

  function paint(elapsed) {
    if (button.hidden || !flights) return;
    const pair = flights.map((f,i) => sample(f,elapsed,i));
    paintPair(pair, !rolling);
  }

  function impact(speed,i,rateOverride) {
    if (!contacted) {
      contacted=true;
      document.dispatchEvent(new CustomEvent("study-contact",{detail:"dice"}));
    }
    const gain = Math.min(1,.2+speed*2.4);
    document.dispatchEvent(new CustomEvent("desk-sound",{detail:{
      type:"dice",gain,pan:i ? .65 : .46,rate:rateOverride || random(.9,1.12)
    }}));
  }

  function commitPoses(nextPoses, silent) {
    poses = nextPoses.map(p => ({
      value: p.value,
      x: clampRange(p.x, -22, 22),
      y: clampRange(p.y, -16, 16),
      angle: clampRange(p.angle, -1.1, 1.1)
    }));
    values = poses.map(p => p.value);
    flights = poses.map(p => ({from:p,to:p,arcs:[{time:0,end:1,speed:0}],delay:0,end:1,spin:0,flip:0}));
    try { localStorage.setItem(diceKey, JSON.stringify(poses)); } catch (_) {}
    button._syncHalos?.();
    if (!silent) paint(Infinity);
    button.setAttribute("aria-label", "再掷两颗骰子，正面点数为" + values.join(" 和 "));
  }

  function cancelDrag() {
    if (!drag) return;
    const d = drag;
    drag = null;
    releaseLock(d.id);
    button.style.cursor = "grab";
    if (button.hasPointerCapture?.(d.id)) {
      try { button.releasePointerCapture(d.id); } catch (_) {}
    }
    if (d.moved) {
      cancelAnimationFrame(raf);
      raf = 0;
      bodies = null;
      button.classList.remove("is-rolling");
      if (values) paint(Infinity);
      else if (c) {
        c.setTransform(1,0,0,1,0,0);
        c.clearRect(0,0,layer.width,layer.height);
      }
    }
  }

  function finish() {
    if (!rolling) return;
    cancelAnimationFrame(raf);
    raf = 0;
    rolling = false;
    button.classList.remove("is-rolling");
    if (rollMode === "physics" && bodies) {
      const landed = bodies.map(b => {
        const face = b.targetFace || frontFaceOf(b.basis);
        return { value: face.value, x: b.x, y: b.y, angle: face.angle };
      });
      bodies = null;
      commitPoses(landed, button.hidden);
      return;
    }
    bodies = null;
    commitPoses(flights.map(f => f.to), button.hidden);
  }

  function frame(now) {
    if (!rolling) return;
    if (document.hidden || reduced.matches || button.hidden) return finish();
    if (rollMode === "preset") {
      const elapsed = now-start;
      flights.forEach((f,i) => {
        while (f.hit < f.arcs.length && elapsed >= f.arcs[f.hit].end) {
          const a = f.arcs[f.hit++];
          if (elapsed-a.end < 100) impact(a.speed,i);
        }
      });
      if (flights.every(f => elapsed >= f.end)) return finish();
      paint(elapsed);
      raf = requestAnimationFrame(frame);
      return;
    }

    // Real-time dt-integrated 3D physics toss driven by gesture direction & velocity.
    let dt = Math.min(.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    const elapsedSec = (now - start) / 1000;
    const G = 1650; // logical units / s^2 (matches gravity .00165 / ms^2)
    while (dt > 0) {
      const d = Math.min(.005, dt);
      for (let i = 0; i < 2; i++) {
        const b = bodies[i];
        if (elapsedSec < b.delay) continue;
        if (!b.settling) {
          b.vz -= G * d;
          b.h += b.vz * d;
          b.x += b.vx * d;
          b.y += b.vy * d;
          b.basis = stepBasis(b.basis, b.wx, b.wy, b.wz, d);

          // Desk bounce with velocity-dependent restitution and tangential spin coupling.
          if (b.h <= 0) {
            b.h = 0;
            const impactSpd = -b.vz / 1000; // convert back to units/ms scale for sound
            if (impactSpd > .034) {
              b.vz = -b.vz * b.restitution;
              b.vx *= .78;
              b.vy *= .78;
              b.wx = b.wx * .72 - b.vy * .055;
              b.wy = b.wy * .76 + (b.vx * .02 - b.vy * .015);
              b.wz = b.wz * .72 + b.vx * .055;
              b.bounces++;
              if (now - b.lastHit > 55) {
                b.lastHit = now;
                impact(Math.min(.33, impactSpd * .86), i);
              }
            } else {
              b.vz = 0;
              b.settling = true;
              b.settleT = 0;
              b.targetFace = frontFaceOf(b.basis);
              const [tp, ty] = turns[b.targetFace.value];
              b.targetBasis = orientation(tp * Math.PI / 2, ty * Math.PI / 2, b.targetFace.angle);
              if (b.bounces === 0 && now - b.lastHit > 55) {
                b.lastHit = now;
                impact(.09, i);
              }
            }
          }
        } else {
          // Table roll-out friction & smooth alignment onto the flat landed face.
          b.settleT += d;
          const spd = Math.hypot(b.vx, b.vy);
          if (spd > 1e-3) {
            const nextSpd = Math.max(0, spd - (140 + spd * 5.2) * d);
            const r = nextSpd / spd;
            b.vx *= r; b.vy *= r;
          } else {
            b.vx = b.vy = 0;
          }
          b.x += b.vx * d;
          b.y += b.vy * d;
          // Gently keep settled rest within reachable persistence bounds.
          if (Math.abs(b.x) > 20) b.x += (Math.sign(b.x) * 20 - b.x) * Math.min(1, d * 5.5);
          if (Math.abs(b.y) > 14) b.y += (Math.sign(b.y) * 14 - b.y) * Math.min(1, d * 5.5);
          b.basis = blendBasis(b.basis, b.targetBasis, Math.min(1, d * 14));
        }

        // Soft invisible pocket containment inside the 160x160 canvas (avoiding chip stack & edges).
        const gx = points[i][0] + b.x, gy = points[i][1] + b.y;
        const minX = -46, maxX = 48, minY = -36, maxY = 32;
        if (gx < minX) { b.x = minX - points[i][0]; if (b.vx < 0) b.vx *= -.45; }
        else if (gx > maxX) { b.x = maxX - points[i][0]; if (b.vx > 0) b.vx *= -.45; }
        if (gy < minY) { b.y = minY - points[i][1]; if (b.vy < 0) b.vy *= -.45; }
        else if (gy > maxY) { b.y = maxY - points[i][1]; if (b.vy > 0) b.vy *= -.45; }
      }

      // Die-to-die elastic collision in 3D space.
      const b0 = bodies[0], b1 = bodies[1];
      const dx = (points[1][0] + b1.x) - (points[0][0] + b0.x);
      const dy = (points[1][1] + b1.y) - (points[0][1] + b0.y);
      const dz = b1.h - b0.h;
      const dist = Math.hypot(dx, dy, dz);
      const minD = 30;
      if (dist < minD && dist > 1e-4) {
        const nx = dx / dist, ny = dy / dist, nz = dz / dist;
        const overlap = (minD - dist) * .52;
        b0.x -= nx * overlap; b0.y -= ny * overlap; b0.h = Math.max(0, b0.h - nz * overlap);
        b1.x += nx * overlap; b1.y += ny * overlap; b1.h = Math.max(0, b1.h + nz * overlap);
        const rvx = b1.vx - b0.vx, rvy = b1.vy - b0.vy, rvz = b1.vz - b0.vz;
        const vn = rvx * nx + rvy * ny + rvz * nz;
        if (vn < 0) {
          const imp = -.82 * vn;
          b0.vx -= imp * nx; b0.vy -= imp * ny; b0.vz -= imp * nz * .5;
          b1.vx += imp * nx; b1.vy += imp * ny; b1.vz += imp * nz * .5;
          b0.wy += imp * .03; b1.wy -= imp * .03;
          if (-vn > 32 && now - Math.max(b0.lastHit, b1.lastHit) > 95) {
            b0.lastHit = b1.lastHit = now;
            impact(clampRange(-vn / 750, .06, .26), 1, random(1.02, 1.12));
          }
        }
      }
      dt -= d;
    }

    const done = elapsedSec > 2.4 || bodies.every(b =>
      b.settling && b.settleT >= .24 && Math.hypot(b.vx, b.vy) < 4
    );
    if (done) return finish();
    paintPair(bodiesToPair(bodies), false);
    raf = requestAnimationFrame(frame);
  }

  function launchPhysicsThrow(vxUnits, vyUnits) {
    const speed = Math.hypot(vxUnits, vyUnits);
    const dirX = speed > 1 ? vxUnits / speed : (Math.random() < .5 ? -1 : 1);
    const dirY = speed > 1 ? vyUnits / speed : -.35;
    const clampedSpd = clampRange(speed, 40, 1400);
    const power = Math.pow(clamp((clampedSpd - 50) / 1180), .85); // 0 = gentle flick, 1 = hard toss
    const { move } = pickTiles();
    movingTile = move;
    rollMode = "physics";
    button.dataset.motion = power > .62 ? "bounce" : power > .28 ? "stagger" : "roll";
    contacted = false;
    rolling = true;
    button.classList.add("is-rolling");
    button.setAttribute("aria-label", "正在掷两颗骰子");

    const curBodies = bodies || poses.map(p => ({ x: p.x, y: p.y, h: 0, basis: poseToBasis(p) }));
    bodies = curBodies.map((src, i) => {
      const side = i ? 1 : -1;
      const spread = side * (.12 + .16 * Math.random());
      const cs = Math.cos(spread), sn = Math.sin(spread);
      const rdx = dirX * cs - dirY * sn;
      const rdy = dirX * sn + dirY * cs;
      const vScale = (.75 + .30 * Math.random()) * (28 + power * 155);
      const vx = rdx * vScale;
      const vy = rdy * vScale;
      const launchH = 4.5 + power * 36 + Math.random() * (2 + power * 4);
      const vz = Math.sqrt(2 * 1650 * launchH) * (.94 + .12 * Math.random());
      const spinMag = 5.5 + power * 19;
      // Tumble axis perpendicular to throw direction plus natural Y-spin.
      const wx = -rdy * spinMag + random(-3, 3);
      const wz = rdx * spinMag + random(-3, 3);
      const wy = side * (3 + power * 9) + random(-2, 2);
      return {
        x: src.x, y: src.y, h: Math.max(0, src.h || 0),
        vx, vy, vz, wx, wy, wz,
        basis: src.basis || poseToBasis(poses[i]),
        restitution: .36 + power * .15,
        delay: i === 1 ? random(.015, .055) : 0,
        bounces: 0,
        lastHit: -Infinity,
        settling: false,
        settleT: 0,
        targetFace: null,
        targetBasis: null
      };
    });

    start = lastFrame = performance.now();
    paintPair(bodiesToPair(bodies), false);
    raf = requestAnimationFrame(frame);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { cancelDrag(); finish(); }
  });
  window.addEventListener("pagehide", () => { cancelDrag(); finish(); });
  window.addEventListener("blur", () => { cancelDrag(); finish(); });
  reduced.addEventListener("change", () => {
    if (reduced.matches) { cancelDrag(); finish(); }
  });

  button.addEventListener("keydown", () => { suppressClickUntil = 0; });
  button.addEventListener("click", event => {
    if (event.isTrusted && performance.now() < suppressClickUntil) {
      suppressClickUntil = 0;
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  button.addEventListener("pointerdown", event => {
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    if (rolling || button.hidden || roomBlocked() || reduced.matches || hasOtherLock()) return;
    event.stopPropagation();
    const layerRect = layer.getBoundingClientRect();
    const pxPerUnit = Math.max(.4, (layerRect.width || 160) / 160);
    acquireLock(event.pointerId);
    try { button.setPointerCapture(event.pointerId); } catch (_) {}
    drag = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      lastT: performance.now(),
      pxPerUnit,
      samples: [{ x: event.clientX, y: event.clientY, t: performance.now() }],
      moved: false,
      lastShakeSound: -Infinity
    };
  });

  button.addEventListener("pointermove", event => {
    if (!drag || drag.id !== event.pointerId || !event.isPrimary) return;
    if (roomBlocked() || reduced.matches || button.hidden) {
      cancelDrag();
      return;
    }
    const now = performance.now();
    const totalDx = event.clientX - drag.startX;
    const totalDy = event.clientY - drag.startY;
    if (!drag.moved) {
      if (Math.hypot(totalDx, totalDy) < 5) return;
      drag.moved = true;
      button.style.cursor = "grabbing";
      button.classList.add("is-rolling");
      const { move } = pickTiles();
      movingTile = move;
      bodies = poses.map(p => ({ x: p.x, y: p.y, h: 0, basis: poseToBasis(p) }));
      document.dispatchEvent(new CustomEvent("study-toy-discovery", { detail: { toy: "dice" } }));
    }
    drag.samples.push({ x: event.clientX, y: event.clientY, t: now });
    while (drag.samples.length > 2 && now - drag.samples[0].t > 90) drag.samples.shift();

    const dxU = (event.clientX - drag.lastX) / drag.pxPerUnit;
    const dyU = (event.clientY - drag.lastY) / drag.pxPerUnit;
    const dt = clampRange((now - drag.lastT) / 1000, .004, .06);
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.lastT = now;

    // Cradle & tilt the two dice responsively under the user's hand before release.
    const pullU = Math.hypot(totalDx, totalDy) / drag.pxPerUnit;
    const liftTarget = clampRange(3.5 + pullU * .22, 3.5, 13);
    const shiftX = clampRange((totalDx / drag.pxPerUnit) * .28, -14, 14);
    const shiftY = clampRange((totalDy / drag.pxPerUnit) * .28, -11, 11);
    bodies.forEach((b, i) => {
      const side = i ? 1 : -1;
      b.x = poses[i].x + shiftX + side * Math.min(3, pullU * .04);
      b.y = poses[i].y + shiftY;
      b.h += (liftTarget - b.h) * .45;
      b.basis = stepBasis(b.basis, -dyU * .08, (dxU - dyU) * .04 * side, dxU * .08, 1);
    });
    const instSpd = Math.hypot(dxU, dyU) / dt;
    if (instSpd > 210 && now - drag.lastShakeSound > 240) {
      drag.lastShakeSound = now;
      impact(.07, 1, random(1.02, 1.12));
    }
    if (!raf) {
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (drag?.moved && bodies) paintPair(bodiesToPair(bodies), false);
      });
    }
  });

  function onPointerEnd(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const d = drag;
    drag = null;
    releaseLock(d.id);
    button.style.cursor = "grab";
    if (button.hasPointerCapture?.(d.id)) {
      try { button.releasePointerCapture(d.id); } catch (_) {}
    }
    const canceled = event.type !== "pointerup";
    if (!d.moved) return;
    event.stopPropagation();
    suppressClickUntil = performance.now() + 450;
    cancelAnimationFrame(raf);
    raf = 0;
    if (canceled || roomBlocked() || reduced.matches || button.hidden) {
      bodies = null;
      button.classList.remove("is-rolling");
      if (values && !button.hidden) paint(Infinity);
      else if (c) { c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,layer.width,layer.height); }
      return;
    }
    const now = performance.now();
    const prevS = d.samples[d.samples.length - 1];
    if (event.clientX !== prevS.x || event.clientY !== prevS.y) {
      d.samples.push({ x: event.clientX, y: event.clientY, t: now });
      while (d.samples.length > 2 && now - d.samples[0].t > 90) d.samples.shift();
    }
    const first = d.samples[0];
    const lastS = d.samples[d.samples.length - 1];
    const span = Math.max(.016, (lastS.t - first.t) / 1000);
    let vx = ((lastS.x - first.x) / d.pxPerUnit) / span;
    let vy = ((lastS.y - first.y) / d.pxPerUnit) / span;
    const stale = (now - lastS.t) / 1000;
    if (stale > .05) {
      const decay = Math.exp(-(stale - .05) * 14);
      vx *= decay;
      vy *= decay;
    }
    // If user pulled back and paused before releasing, gently drop-roll along the drag direction.
    if (Math.hypot(vx, vy) < 22) {
      const tx = (event.clientX - d.startX) / d.pxPerUnit;
      const ty = (event.clientY - d.startY) / d.pxPerUnit;
      const tLen = Math.hypot(tx, ty) || 1;
      vx = (tx / tLen) * 42;
      vy = (ty / tLen) * 42;
    }
    launchPhysicsThrow(vx, vy);
  }
  button.addEventListener("pointerup", onPointerEnd);
  button.addEventListener("pointercancel", onPointerEnd);
  button.addEventListener("lostpointercapture", onPointerEnd);

  button.addEventListener("click", event => {
    event.stopPropagation();
    if (rolling || button.hidden || roomBlocked() || hasOtherLock()) return;
    const choices = Object.keys(motions).filter(k => k !== button.dataset.motion);
    const kind = button.dataset.motion = choices[Math.floor(Math.random()*choices.length)];
    const lead = Math.floor(Math.random()*2);
    values = [1,2].map(() => 1+Math.floor(Math.random()*6));
    flights = poses.map((p,i) => plan(p,i,kind,lead));
    const { move } = pickTiles();
    movingTile = move;
    rollMode = "preset";
    bodies = null;
    contacted = false;
    rolling = true;
    button.classList.add("is-rolling");
    button.setAttribute("aria-label","正在掷两颗骰子");
    if (reduced.matches) {
      finish();
      impact(.18,1);
      return;
    }
    start = performance.now();
    frame(start);
  });
  align();
})();
