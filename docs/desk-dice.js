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
  button.style.cssText = "position:absolute;z-index:20;background:transparent;border:0;padding:0;cursor:pointer;touch-action:manipulation;overflow:visible";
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
  let photo, points, tint, patch, start, rolling = false;
  let values, flights, raf;
  let poses = [4,5].map((value,i) => ({value, x:0, y:0, angle:i ? -.44 : -.5}));
  const diceKey="dr-dice-v1";
  let contacted=false;
  try {
    const saved=JSON.parse(localStorage.getItem(diceKey));
    if (Array.isArray(saved) && saved.length===2 && saved.every(p=>
        Number.isInteger(p?.value) && p.value>=1 && p.value<=6 &&
        Number.isFinite(p.x) && Math.abs(p.x)<=12 && Number.isFinite(p.y) && Math.abs(p.y)<=8 &&
        Number.isFinite(p.angle) && Math.abs(p.angle)<=1)) {
      poses=saved;
      values=poses.map(p=>p.value);
      flights=poses.map(p=>({from:p,to:p,arcs:[{time:0,end:1,speed:0}],delay:0,end:1,spin:0,flip:0}));
      button.setAttribute("aria-label","再掷两颗骰子，正面点数为"+values.join(" 和 "));
    }
  } catch (_) {}
  function align() {
    photo = room.querySelector(".scene-bg.is-shown");
    tint = ivory[photo?.id];
    button.hidden = !tint || !photo.naturalWidth;
    if (button.hidden) { finish(); return; }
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
    patch = document.createElement("canvas");
    patch.width = patch.height = 320;
    const p = patch.getContext("2d");
    p.setTransform(2,0,0,2,160,160);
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
    if (values) paint(rolling ? performance.now()-start : Infinity);
  }
  new MutationObserver(align).observe(room,{subtree:true,attributes:true,attributeFilter:["class","data-plate"]});
  room.addEventListener("load", e => { if (e.target.matches(".scene-bg.is-shown")) align(); }, true);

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
  // Ray march only a small tile around each die. Reuse the two buffers across frames.
  function tile(size) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    return {canvas,ctx,size,pixels:ctx.createImageData(size,size)};
  }
  const fine = tile(132), fast = tile(44), medium = tile(66);
  let movingTile;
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

  function paint(elapsed) {
    if (button.hidden) return;
    c.setTransform(3,0,0,3,240,240);
    c.clearRect(-80,-80,160,160);
    c.drawImage(patch,-80,-80,160,160);
    const pair = flights.map((f,i) => sample(f,elapsed,i));
    const [left,right] = pair;
    const gap = Math.max(0,left.width+right.width+1-(right.x-left.x))/2;
    left.x -= gap;
    right.x += gap;
    for (const {x,y,height,lift} of pair) {
      c.save();
      c.translate(x+3+lift*.16,y+14);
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
    const buffer = rolling ? movingTile : fine;
    for (const {basis,x,y,lift} of pair) {
      c.save();
      c.translate(x,y-lift);
      die(basis,buffer);
      c.restore();
    }
  }

  function impact(speed,i) {
    if (!contacted) {
      contacted=true;
      document.dispatchEvent(new CustomEvent("study-contact",{detail:"dice"}));
    }
    const gain = Math.min(1,.2+speed*2.4);
    document.dispatchEvent(new CustomEvent("desk-sound",{detail:{
      type:"dice",gain,pan:i ? .65 : .46,rate:random(.9,1.12)
    }}));
  }
  function finish() {
    if (!rolling) return;
    cancelAnimationFrame(raf);
    rolling = false;
    button.classList.remove("is-rolling");
    poses = flights.map(f => f.to);
    try {localStorage.setItem(diceKey,JSON.stringify(poses));} catch (_) {}
    button._syncHalos?.();
    paint(Infinity);
    button.setAttribute("aria-label","再掷两颗骰子，正面点数为"+values.join(" 和 "));
  }
  function frame(now) {
    if (!rolling) return;
    if (document.hidden || reduced.matches) return finish();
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
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) finish(); });
  window.addEventListener("pagehide",finish);
  reduced.addEventListener("change", () => { if (reduced.matches) finish(); });
  button.addEventListener("click", event => {
    event.stopPropagation();
    if (rolling || button.hidden || document.hidden) return;
    const choices = Object.keys(motions).filter(k => k !== button.dataset.motion);
    const kind = button.dataset.motion = choices[Math.floor(Math.random()*choices.length)];
    const lead = Math.floor(Math.random()*2);
    values = [1,2].map(() => 1+Math.floor(Math.random()*6));
    flights = poses.map((p,i) => plan(p,i,kind,lead));
    const constrained = navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4;
    movingTile = constrained || button.clientWidth<80 ? fast : medium;
    contacted=false;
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
