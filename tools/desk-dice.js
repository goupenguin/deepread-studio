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
  let values = null, previous;
  function align() {
    photo = room.querySelector(".scene-bg.is-shown");
    tint = ivory[photo?.id];
    button.hidden = !tint || !photo.naturalWidth;
    if (button.hidden) return;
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
    if (values && !rolling) paint(1);
  }
  new MutationObserver(align).observe(room,{subtree:true,attributes:true,attributeFilter:["class","data-plate"]});
  align();

  // Front, top, right and their opposites. Rotate the same solid throughout the throw.
  const turns = [null,[0,0],[-1,0],[0,-1],[0,1],[1,0],[0,2]];
  const axes = [[1,0,0],[0,1,0],[0,0,1]];
  function die(pitch, yaw, angle) {
    function rotate([x,y,z]) {
      const a = x*Math.cos(yaw)+z*Math.sin(yaw);
      const b = z*Math.cos(yaw)-x*Math.sin(yaw);
      const d = y*Math.cos(pitch)-b*Math.sin(pitch);
      const e = b*Math.cos(pitch)+y*Math.sin(pitch);
      return [a*Math.cos(angle)+e*Math.sin(angle), d, e*Math.cos(angle)-a*Math.sin(angle)];
    }
    const basis = axes.map(rotate);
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
      const shade = c.createLinearGradient(-12,-12,12,12);
      shade.addColorStop(0,color(light*1.08));
      shade.addColorStop(1,color(light*.86));
      c.fillStyle = shade;
      c.beginPath();
      c.roundRect(-13,-13,26,26,5);
      c.fill();
      const dots = n%2 ? [[0,0]] : [];
      if (n>=2) dots.push([-6,-6],[6,6]);
      if (n>=4) dots.push([6,-6],[-6,6]);
      if (n===6) dots.push([-6,0],[6,0]);
      for (const [a,b] of dots) {
        c.beginPath();
        c.arc(a,b,2.35,0,Math.PI*2);
        c.fillStyle = "#201610";
        c.fill();
        c.strokeStyle = "rgba(70,42,23,.4)";
        c.lineWidth = .6;
        c.stroke();
      }
      c.restore();
    }
  }

  function paint(t) {
    if (button.hidden) return;
    c.setTransform(3,0,0,3,240,240);
    c.clearRect(-80,-80,160,160);
    c.drawImage(patch,-80,-80,160,160);
    points.forEach(([x,y],i) => {
      const s = Math.min(1,t*(i ? 1 : 1.1));
      const k = 1-(1-s)**2;
      const side = i ? 1 : -1;
      const jump = Math.abs(Math.sin(3*Math.PI*s))*(1-s)**2*48;
      const drift = Math.sin(Math.PI*s);
      c.save();
      c.translate(x+side*11*drift,y+(i ? 19 : 25)*drift);
      c.save();
      c.translate(3,15);
      c.scale(29,11);
      const shadow = c.createRadialGradient(0,0,.28,0,0,1);
      shadow.addColorStop(0,"rgba(0,0,0,"+(.88-jump*.015)+")");
      shadow.addColorStop(1,"transparent");
      c.fillStyle = shadow;
      c.fillRect(-1,-1,2,2);
      c.restore();
      c.translate(0,-jump);
      const from = turns[previous[i]], to = turns[values[i]];
      const spin = j => (from[j]*(1-k)+(to[j]+(j ? side*4 : 8))*k)*Math.PI/2;
      die(spin(0),spin(1),i ? -.44 : -.5);
      c.restore();
    });
  }

  function frame(now) {
    const t = reduced.matches ? 1 : Math.min(1,Math.max(0,(now-start)/940));
    paint(t);
    if (t<1) requestAnimationFrame(frame);
    else {
      rolling = false;
      button.setAttribute("aria-label","再掷两颗骰子，正面点数为"+values.join(" 和 "));
    }
  }
  button.addEventListener("click", event => {
    event.stopPropagation();
    if (rolling || button.hidden) return;
    previous = values || [4,5];
    values = [1,2].map(() => 1+Math.floor(Math.random()*6));
    rolling = true;
    document.dispatchEvent(new CustomEvent("desk-sound",{detail:"chip"}));
    start = performance.now();
    frame(start);
  });
})();
