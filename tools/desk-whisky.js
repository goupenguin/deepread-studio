(() => {
  "use strict";
  const room = document.querySelector(".room-art");
  const glass = document.getElementById("hsWhisky");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  // Centre of the liquid, inside radius, and ice silhouette on each exposure.
  const profiles = {
    tokyo:     [[1071.5,534,42],[821,920,32]],
    ginza:     [[975,549,52],[747,967,40]],
    mayfair:   [[971,551,52],[740,933,40]],
    manhattan: [[1072,532,42],[817,918,32]]
  };
  const motions = ["tap","double","swirl","shake"];
  let current;
  function sound(type,gain,rate) {
    document.dispatchEvent(new CustomEvent("desk-sound",{detail:{type,gain,pan:.46,rate}}));
  }
  function stop() { current?.stop(); }
  document.addEventListener("visibilitychange",stop);
  window.addEventListener("pagehide",stop);
  reduced.addEventListener("change",stop);
  glass.addEventListener("click", event => {
    const photo = room.querySelector(".scene-bg.is-shown");
    if (document.hidden) return;
    if (reduced.matches) {
      glass.dataset.motion="tap";
      sound("ice",.25,1.08);
      return;
    }
    if (!photo?.naturalWidth || room.querySelector(".is-under")) return;
    const choices=motions.filter(name => name!==glass.dataset.motion);
    const motion=choices[Math.floor(Math.random()*choices.length)];
    const kind = photo.id.startsWith("bgTokyo") ? "tokyo" :
      photo.id.startsWith("bgManhattan") ? "manhattan" :
      photo.id.startsWith("bgMayfair") ? "mayfair" : "ginza";
    const tokyo = kind === "tokyo" || kind === "manhattan";
    const w = photo.naturalWidth, h = photo.naturalHeight;
    const [x,y,r] = profiles[kind][Number(h>w)];
    const rect = photo.getBoundingClientRect();
    const impulse = event.detail && event.clientX > rect.left + rect.width*x/w ? -1 : 1;
    if (current?.valid()) {
      current.kick(impulse,motion);
      return;
    }
    stop();
    const layer = document.createElement("canvas");
    const c = layer.getContext("2d");
    if (!c) return;
    const source=photo.currentSrc;
    const style=getComputedStyle(photo);
    const top=(parseFloat(style.top)||0)/parseFloat(style.height) || 0;
    layer.width = layer.height = Math.ceil(2*r*4);
    layer.className = "whisky-motion";
    layer.setAttribute("aria-hidden","true");
    layer.style.cssText = 'position:absolute;pointer-events:none;z-index:2;' +
      'left:'+(x-r)*100/w+'%;top:'+((y-r)/h+top)*100+'%;opacity:0;'+
      'width:'+200*r/w+'%;height:'+200*r/h+'%';
    room.append(layer);
    const u = layer.width/2;
    const ice = new Path2D(tokyo ?
      "M-.58 -.18 Q-.48 -.53 .02 -.59 Q.3 -.62 .53 -.42 L.57 -.29 .51 .03 Q.34 .15 .04 .08 L-.52 -.07Z" :
      "M-.6 -.43 L-.39 -.61 .08 -.59 .64 -.46 .71 -.22 .64 .02 .13 .1 -.47 .04 -.64 -.09Z");
    // Slosh, translation and heave have different natural frequencies.
    // Integrate in small steps so impacts remain stable on slower devices.
    let wave=0, speed=0, drift=0, vx=0, rise=0, vy=0, last=performance.now(), begin=last;
    let action, direction, second, raf, orbit=0, phase=0, lastHit=-Infinity;
    // Project the outer corners of the photographed ice onto the glass wall.
    const corners=tokyo ? [[-.58,-.18],[-.52,.15],[.53,-.42],[.57,-.07]] :
      [[-.64,-.09],[-.6,-.43],[-.64,.13],[.64,-.46],[.71,-.22],[.71,0]];
    const angle=()=>wave*.54+drift*.24+.13*orbit*Math.sin(phase);
    function kick(dir,name) {
      action=glass.dataset.motion=name;
      direction=dir;
      begin=last=performance.now();
      second=action==="double";
      const [slosh,push,lift,volume,rate]={
        tap:[1.65,1.25,.28,.4,1.13], double:[3,2.95,.48,.6,1.05],
        swirl:[1.2,1.6,.25,.49,.81], shake:[5.15,4.7,1.1,.74,.96]
      }[action];
      // Keep displacement continuous on re-entry, with bounded residual momentum.
      speed=dir*slosh+.14*speed;
      vx=dir*push+.14*vx;
      vy=-lift+.2*vy;
      sound("slosh",volume,rate);
    }
    function valid() {
      return photo.isConnected && photo.classList.contains("is-shown") &&
        photo.currentSrc===source && !room.querySelector(".is-under");
    }
    current={valid,kick,stop() {
      cancelAnimationFrame(raf);
      layer.remove();
      current=null;
    }};
    kick(impulse,motion);
    function frame(now) {
      const age=Math.max(0,(now-begin)/1000);
      const duration=action==="swirl"?3.2:action==="tap"?1.65:2.65;
      if (age>=duration || !valid() || document.hidden || reduced.matches) {
        stop();
        return;
      }
      let dt=Math.min(.08,(now-last)/1000);
      last=now;
      while (dt>0) {
        const d=Math.min(.006,dt);
        const t=age-dt+d;
        if (second && t>=.29) {
          speed=-direction*3.6;
          vx=-direction*3.5;
          sound("slosh",.53,.94);
          second=false;
        }
        // Drive a decaying circular current. The ice trails the rotating slope.
        orbit=action==="swirl"?Math.min(1,t*6)*Math.exp(-1.8*Math.max(0,t-1.12)):0;
        phase=direction*8*t;
        const spin=orbit*Math.sin(phase), depth=orbit*Math.cos(phase);
        speed+=d*(23*spin-210*wave-4.2*speed);
        wave+=speed*d;
        vx+=d*(8*depth-62*drift-3.8*vx-18*wave);
        drift+=vx*d;
        const side=Math.sign(drift), tilt=angle();
        const cos=Math.cos(tilt), sin=Math.sin(tilt);
        let wall=.95;
        for (const [cx,cy] of corners) wall=Math.min(wall,.95-side*(cx*cos-cy*sin));
        if (Math.abs(drift)>wall) {
          const impact=side*vx;
          drift=side*wall;
          if (impact>0) {
            vx*=-.55;
            speed+=vx*.42;
            if (impact>.65 && now-lastHit>140) {
              lastHit=now;
              sound("ice",Math.min(1,.2+impact*.19),Math.min(1.12,.9+impact*.05));
            }
          }
        }
        vy+=d*(155*(wave*drift+.06*depth-rise)-4*vy);
        rise+=vy*d;
        dt-=d;
      }
      const tilt=angle();
      const offset=a => wave*a+.008*speed*Math.sin(4*a)+
        orbit*(.07*(.5-a*a)+.04*Math.cos(phase)*(1-a*a));
      const edge=a => .14*Math.sqrt(1-a*a)+.04*a+offset(a);
      layer.style.opacity=Math.min(1,Math.max(+layer.style.opacity,age*18),(duration-age)*1.25);
      c.setTransform(u,0,0,u,u,u);
      c.clearRect(-1,-1,2,2);
      c.save();
      c.beginPath();
      c.roundRect(-.98,-.82,1.96,1.63,.14);
      c.clip();
      // Preserve the vertical glass fluting. Fill the space behind the moving
      // ice with clear glass above the meniscus and amber below it.
      const tint=c.createLinearGradient(0,-.6,0,.4);
      tint.addColorStop(0,"rgba(30,18,10,.15)");
      tint.addColorStop(.57,"rgba(114,52,9,.26)");
      tint.addColorStop(1,"rgba(200,105,23,0)");
      for (let i=-u;i<u;i+=2) {
        const a=i/u, surface=edge(a);
        const px=x+r*a, step=2*r/u;
        const clear=-.81, base=.8;
        const seam=-.69+.58*Math.max(0,(Math.abs(a)-.71)/.29);
        c.drawImage(photo,px,y+r*clear,step,r*(seam-clear),a,clear,2.1/u,surface-clear);
        c.drawImage(photo,px,y+r*.19,step,r*(base-.19),a,surface,2.1/u,base-surface);
      }
      c.fillStyle=tint;
      c.fillRect(-1,-.64,2,1.2);
      c.save();
      // The rear lip sits behind the ice. Submerged facets extend
      // below the front lip and take on the colour of the drink.
      c.beginPath();
      for (let i=0;i<=96;i++) {
        const angle=i*Math.PI/48, a=.96*Math.cos(angle);
        c.lineTo(a,.14*Math.sin(angle)+.04*a+offset(a));
      }
      c.fillStyle="rgba(156,78,12,.28)";
      c.fill();
      c.strokeStyle="rgba(252,184,96,.18)";
      c.lineWidth=.012;
      c.stroke();
      c.restore();
      c.save();
      c.translate(drift,rise+.025);
      c.rotate(tilt);
      for (let j=14;j>0;j--) {
        c.save();
        c.translate(0,j*.016);
        c.clip(ice);
        c.drawImage(photo,x-r,y-r,2*r,2*r,-1,-1,2,2);
        c.fillStyle="rgba(103,47,4,"+(.12+j*.026)+")";
        c.fillRect(-1,-1,2,2);
        c.restore();
      }
      c.restore();
      c.save();
      c.translate(drift,rise+.025);
      c.rotate(tilt);
      c.clip(ice);
      c.drawImage(photo,x-r,y-r,2*r,2*r,-1,-1,2,2);
      const shine=c.createLinearGradient(-.5+drift,-.5,.6+drift,.1);
      shine.addColorStop(0,"transparent");
      shine.addColorStop(.53,"rgba(255,239,201,"+Math.min(.34,Math.abs(speed)*.1+Math.abs(drift))+")");
      shine.addColorStop(.65,"transparent");
      c.fillStyle=shine;
      c.fillRect(-1,-1,2,2);
      c.strokeStyle="rgba(255,219,154,.22)";
      c.lineWidth=.018;
      c.stroke(ice);
      c.restore();
      c.beginPath();
      for (let i=-48;i<=48;i++) {
        const a=i/50;
        c.lineTo(a,edge(a));
      }
      c.save();
      c.lineTo(.96,.59);
      c.lineTo(-.96,.59);
      c.closePath();
      c.clip();
      const amber=c.createLinearGradient(0,-.1,0,.48);
      amber.addColorStop(0,"rgba(98,43,6,.55)");
      amber.addColorStop(1,"rgba(96,41,5,0)");
      c.fillStyle=amber;
      c.fillRect(-1,-.3,2,1);
      c.restore();
      c.beginPath();
      for (let i=-48;i<=48;i++) {
        const a=i/50;
        c.lineTo(a,edge(a));
      }
      c.lineWidth=.012;
      c.strokeStyle="rgba(255,191,97,.52)";
      c.stroke();
      c.restore();
      raf=requestAnimationFrame(frame);
    }
    raf=requestAnimationFrame(frame);
  });
})();
