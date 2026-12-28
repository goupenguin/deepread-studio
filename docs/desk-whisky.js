(() => {
  "use strict";
  const room = document.querySelector(".room-art");
  const glass = document.getElementById("hsWhisky");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  // Centre of the liquid, inside radius, and ice silhouette on each exposure.
  const profiles = {
    tokyo: [[1071.5,534,42],[821,920,32]],
    ginza: [[975,549,52],[747,967,40]]
  };
  let current;
  glass.addEventListener("click", event => {
    const photo = room.querySelector(".scene-bg.is-shown");
    if (!photo || reduced.matches || room.querySelector(".is-under")) return;
    const tokyo = photo.id.startsWith("bgTokyo");
    const w = photo.naturalWidth, h = photo.naturalHeight;
    const [x,y,r] = profiles[tokyo ? "tokyo" : "ginza"][Number(h>w)];
    const rect = photo.getBoundingClientRect();
    const impulse = event.detail && event.clientX > rect.left + rect.width*x/w ? -1 : 1;
    if (current?.photo === photo) {
      current.kick(impulse);
      return;
    }
    const layer = document.createElement("canvas");
    const c = layer.getContext("2d");
    if (!c) return;
    const top = parseFloat(getComputedStyle(photo).top) || 0;
    layer.width = layer.height = Math.ceil(2*r*4);
    layer.className = "whisky-motion";
    layer.setAttribute("aria-hidden","true");
    layer.style.cssText = 'position:absolute;pointer-events:none;z-index:2;' +
      'left:'+(x-r)*100/w+'%;top:calc('+(y-r)*100/h+'% + '+top+'px);'+
      'width:'+200*r/w+'%;height:'+200*r/h+'%';
    room.append(layer);
    const u = layer.width/2;
    const ice = new Path2D(tokyo ?
      "M-.58 -.18 Q-.48 -.53 .02 -.59 Q.3 -.62 .53 -.42 L.57 -.29 .51 .03 Q.34 .15 .04 .08 L-.52 -.07Z" :
      "M-.6 -.43 L-.39 -.61 .08 -.59 .64 -.46 .71 -.22 .64 .02 .13 .1 -.47 .04 -.64 -.09Z");
    // Slosh, translation and heave have different natural frequencies.
    // Integrate in small steps so impacts remain stable on slower devices.
    let wave=0, speed=0, drift=0, vx=0, rise=0, vy=0, last=performance.now(), begin=last;
    function kick(dir) {
      begin=performance.now();
      speed=dir*3.7;
      vx=dir*2.9;
      vy=-.62;
    }
    current={photo,kick};
    kick(impulse);
    function frame(now) {
      const age=(now-begin)/1000;
      if (age>2.65 || reduced.matches || current?.photo!==photo ||
          !photo.isConnected || !photo.classList.contains("is-shown") ||
          top!==(parseFloat(getComputedStyle(photo).top)||0)) {
        if (current?.photo===photo) current=null;
        layer.remove();
        return;
      }
      let dt=Math.min(.08,(now-last)/1000);
      last=now;
      while (dt>0) {
        const d=Math.min(.006,dt);
        speed-=d*(210*wave+4.2*speed);
        wave+=speed*d;
        vx-=d*(62*drift+3.8*vx+18*wave);
        drift+=vx*d;
        if (Math.abs(drift)>.235) {
          drift=Math.sign(drift)*.235;
          vx*=-.55;
          speed+=vx*.42;
        }
        vy-=d*(155*(rise-wave*drift)+4*vy);
        rise+=vy*d;
        dt-=d;
      }
      layer.style.opacity=Math.min(1,Math.max(0,age*18),(2.65-age)*.58);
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
        const a=i/u, offset=wave*a+.032*speed*Math.sin(4*a)*.25;
        const edge=.14*Math.sqrt(Math.max(0,1-a*a))+.04*a+offset;
        const px=x+r*a, step=2*r/u;
        const clear=-.81, base=.8;
        const seam=-.69+.58*Math.max(0,(Math.abs(a)-.71)/.29);
        c.drawImage(photo,px,y+r*clear,step,r*(seam-clear),a,clear,2.1/u,edge-clear);
        c.drawImage(photo,px,y+r*.19,step,r*(base-.19),a,edge,2.1/u,base-edge);
      }
      c.fillStyle=tint;
      c.fillRect(-1,-.64,2,1.2);
      c.save();
      // The rear lip sits behind the ice. Submerged facets extend
      // below the front lip and take on the colour of the drink.
      c.rotate(Math.atan(wave+.04));
      c.beginPath();
      c.ellipse(0,0,.965,.16,0,0,2*Math.PI);
      c.fillStyle="rgba(156,78,12,.28)";
      c.fill();
      c.strokeStyle="rgba(252,184,96,.18)";
      c.lineWidth=.012;
      c.stroke();
      c.restore();
      c.save();
      c.translate(drift,rise+.025);
      c.rotate(wave*.54+drift*.24);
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
      c.rotate(wave*.54+drift*.24);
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
        c.lineTo(a,.14*Math.sqrt(1-a*a)+(.04+wave)*a+.008*speed*Math.sin(4*a));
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
        c.lineTo(a,.14*Math.sqrt(1-a*a)+(.04+wave)*a+.008*speed*Math.sin(4*a));
      }
      c.lineWidth=.012;
      c.strokeStyle="rgba(255,191,97,.52)";
      c.stroke();
      c.restore();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
})();
