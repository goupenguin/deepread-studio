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
  button.append(layer);
  world.append(button);

  // Centres in decoded image pixels. Tall photographs include extra floor and ceiling.
  const centres = {
    ginza: [[[1132,620],[1178,631]], [[865.5,1020],[899.5,1028.5]]],
    tokyo: [[[1183,633],[1223.5,623.5]], [[907,996],[938,989]]]
  };
  const ivory = {
    bgGinzaWarm:[255,224,186], bgGinzaDim:[222,199,170],
    bgTokyoWarm:[247,196,139], bgTokyoNeon:[176,156,137]
  };
  let photo, points, tint, patch, start, rolling = false;
  let values, flights, raf;
  let poses = [4,5].map((value,i) => ({value, x:0, y:0, angle:i ? -.44 : -.5}));
  function align() {
    photo = room.querySelector(".scene-bg.is-shown");
    tint = ivory[photo?.id];
    button.hidden = !tint || !photo.naturalWidth;
    if (button.hidden) { finish(); return; }
    const tokyo = photo.id.startsWith("bgTokyo");
    const tall = photo.naturalHeight > photo.naturalWidth;
    const pair = centres[tokyo ? "tokyo" : "ginza"][+tall];
    const x = (pair[0][0]+pair[1][0])/2, y = (pair[0][1]+pair[1][1])/2;
    const scale = 1344/photo.naturalWidth;
    points = pair.map(([a,b]) => [(a-x)*scale, (b-y)*scale]);
    const top = tall ? .890625 + (tokyo ? 0 : .0228*8/3) : 0;
    Object.assign(button.style, {
      left: x*scale/13.44+"%", top: (y*scale/756-top)*100+"%",
      transform:"translate(-50%,-50%)", width:"7.15%", height:"max(24px,7.4%)"
    });
    layer.style.width = 160/13.44/7.15*100+"%";
    layer.style.height = "auto";
    layer.style.filter = "blur(min(.36px,.027vw))";
    // Sample the wood below the dice. Feather each edge without covering the chips.
    patch = document.createElement("canvas");
    patch.width = patch.height = 320;
    const p = patch.getContext("2d");
    p.setTransform(2,0,0,2,160,160);
    for (const [a,b] of points) {
      p.save();
      p.translate(a,b);
      p.scale(27,24);
      const mask = p.createRadialGradient(0,0,.79,0,0,1);
      mask.addColorStop(0,"black");
      mask.addColorStop(1,"transparent");
      p.fillStyle = mask;
      p.fillRect(-1,-1,2,2);
      p.restore();
    }
    p.globalCompositeOperation = "source-in";
    p.drawImage(photo,x-80/scale,y+33/scale,160/scale,23/scale,-80,-40,160,80);
    p.globalCompositeOperation = "source-atop";
    const ambient = p.createLinearGradient(0,-24,0,24);
    ambient.addColorStop(0,tokyo ? "rgba(12,7,6,.12)" : "rgba(15,7,3,.54)");
    ambient.addColorStop(1,tokyo ? "rgba(12,7,6,.27)" : "rgba(15,7,3,.18)");
    p.fillStyle = ambient;
    p.fillRect(-80,-40,160,80);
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
  function die(basis) {
    // Tilt the camera down towards the desk.
    for (const v of basis) {
      const [,y,z] = v;
      v[1] = y*Math.cos(.34)+z*Math.sin(.34);
      v[2] = z*Math.cos(.34)-y*Math.sin(.34);
    }
    const color = f => "rgb("+tint.map(n => Math.round(n*Math.max(.22,f))).join(",")+")";
    const faces = basis.map((v,i) => ({
      n:v[2]>0 ? [3,5,1][i] : [4,2,6][i],
      normal:v.map(x => x*Math.sign(v[2])), u:basis[(i+1)%3], v:basis[(i+2)%3]
    })).sort((a,b) => a.normal[2]-b.normal[2]);
    // Rounded edges are a constant radius in screen space, including edge-on views.
    c.lineJoin = "round";
    c.lineWidth = 9;
    for (const {normal:[x,y,z],u,v} of faces) {
      const light = .47+.37*z-.35*x-.57*y;
      c.beginPath();
      for (const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
        c.lineTo(10*(x+a*u[0]+b*v[0]),10*(y+a*u[1]+b*v[1]));
      }
      c.closePath();
      c.strokeStyle = c.fillStyle = color(light*.89);
      c.stroke();
      c.fill();
    }
    for (const {n,normal:[x,y,z],u,v} of faces) {
      if (z < .015) continue;
      c.save();
      c.transform(u[0],u[1],v[0],v[1],14.5*x,14.5*y);
      const light = .47+.37*z-.35*x-.57*y;
      // Keep the reflected light aligned with the room.
      const du = 12*(u[0]+u[1]), dv = 12*(v[0]+v[1]);
      const shade = c.createLinearGradient(-du,-dv,du,dv);
      shade.addColorStop(0,color(light*1.08));
      shade.addColorStop(1,color(light*.86));
      c.fillStyle = shade;
      c.beginPath();
      c.roundRect(-13,-13,26,26,5);
      c.fill();
      const gloss = Math.max(0,.88*z-.32*x-.35*y)**12;
      c.strokeStyle = "rgba(255,241,210,"+(.04+.48*gloss)+")";
      c.lineWidth = .85;
      c.stroke();
      const dots = n%2 ? [[0,0]] : [];
      if (n>=2) dots.push([-6,-6],[6,6]);
      if (n>=4) dots.push([6,-6],[-6,6]);
      if (n===6) dots.push([-6,0],[6,0]);
      for (const [a,b] of dots) {
        c.beginPath();
        c.arc(a,b,2.35,0,Math.PI*2);
        const pit = c.createLinearGradient(a-du*.14,b-dv*.14,a+du*.14,b+dv*.14);
        pit.addColorStop(0,"#100b09");
        pit.addColorStop(.72,"#261911");
        pit.addColorStop(1,color(.47));
        c.fillStyle = pit;
        c.fill();
        c.strokeStyle = "rgba(70,42,23,.4)";
        c.lineWidth = .6;
        c.stroke();
      }
      c.restore();
    }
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
    // Rounded cube = half-size 10 plus a radius 4.5 bevel.
    const extent = j => 4.5+basis.reduce((r,v) => r+10*Math.abs(v[j]),0);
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
      c.scale(26+height*.19,9+height*.13);
      const shadow = c.createRadialGradient(0,0,0,0,0,1);
      shadow.addColorStop(0,"rgba(8,3,1,"+(.94/(1+height*.11))+")");
      shadow.addColorStop(.46,"rgba(9,4,1,"+(.71/(1+lift*.15))+")");
      shadow.addColorStop(1,"transparent");
      c.fillStyle = shadow;
      c.fillRect(-1,-1,2,2);
      c.restore();
    }
    for (const {basis,x,y,lift} of pair) {
      c.save();
      c.translate(x,y-lift);
      die(basis);
      c.restore();
    }
  }

  function impact(speed,i) {
    const gain = Math.min(1,.2+speed*2.4);
    document.dispatchEvent(new CustomEvent("desk-sound",{detail:{
      type:"dice",gain,pan:i ? .65 : .46,rate:random(.9,1.12)
    }}));
  }
  function finish() {
    if (!rolling) return;
    cancelAnimationFrame(raf);
    rolling = false;
    poses = flights.map(f => f.to);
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
    rolling = true;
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
