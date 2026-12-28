(() => {
  "use strict";
  const stage=document.getElementById("stageWorld");
  const sound=detail=>document.dispatchEvent(new CustomEvent("desk-sound",{detail}));
  function toy(id,label) {
    const el=document.createElement("button");
    el.type="button";
    el.id=id;
    el.className="desk-toy";
    el.dataset.label=label;
    el.setAttribute("aria-label",label);
    stage.append(el);
    return el;
  }
  function canvas(w,h,parent) {
    const el=document.createElement("canvas");
    el.width=w;
    el.height=h;
    el.setAttribute("aria-hidden","true");
    parent?.append(el);
    return el.getContext("2d");
  }

  // A shuffled pack, dealt without replacement. The bottom card stays on the desk.
  const cards=toy("deskCards","发两张牌");
  cards.innerHTML='<span class="pack"></span><span class="leaf"></span>';
  const leaf=cards.lastElementChild;
  // Draw the print in 300 × 420 units at double resolution. Reuse the
  // same linen grain on both sides so it stays still when the card turns.
  const stock=canvas(600,840);
  let seed=131;
  function noise(){seed=(seed*16807)%2147483647;return seed/2147483647}
  const grain=stock.createImageData(600,840);
  for(let i=0;i<grain.data.length;i+=4){
    const v=noise()>.5?255:0;
    grain.data[i]=grain.data[i+1]=grain.data[i+2]=v;
    grain.data[i+3]=noise()*18+(i%16===0?4:0);
  }
  stock.putImageData(grain,0,0);
  function print(parent){
    const c=canvas(600,840,parent);
    c.scale(2,2);
    c.textAlign="center";c.textBaseline="middle";
    return c;
  }
  function foil(c) {
    const g=c.createLinearGradient(0,0,288,414);
    ["#77542d","#f0d99f","#a47d45","#d4b77b","#765733"].forEach((v,i)=>g.addColorStop(i/4,v));
    return g;
  }
  function border(c,d,w,colour) {
    c.strokeStyle=colour;c.lineWidth=w;c.beginPath();
    c.roundRect(d,d,300-2*d,420-2*d,Math.max(2,16-d*.44));c.stroke();
  }
  function paper(c) {
    const g=c.createLinearGradient(0,0,300,420);
    g.addColorStop(0,"#fff7de");g.addColorStop(.52,"#f4e7cb");g.addColorStop(1,"#ceaf84");
    c.fillStyle=g;c.fillRect(0,0,300,420);
    border(c,7,1.3,"#8e6d4080");
    border(c,11,.65,"#b89b6b");
    c.drawImage(stock.canvas,0,0,300,420);
  }
  const back=print();
  const gilt=foil(back);
  const ink=back.createLinearGradient(0,0,300,420);
  ink.addColorStop(0,"#283943");ink.addColorStop(.65,"#10212a");ink.addColorStop(1,"#091219");
  back.fillStyle=ink;back.fillRect(0,0,300,420);
  for(const [d,w] of [[3,5],[12,1.5],[19,3],[26,1]]) border(back,d,w,gilt);
  back.strokeStyle=gilt;
  for(let side=0;side<2;side++){
    back.save();
    if(side){back.translate(300,420);back.rotate(Math.PI)}
    for(let i=0;i<18;i++){
      back.lineWidth=.72;
      back.beginPath();
      back.moveTo(29,36+i*9);
      back.bezierCurveTo(100,40+i*6,193,188-i*7,271,33+i*9);
      back.stroke();
    }
    for(const x of [47,253]){
      back.save();back.translate(x,47);back.fillStyle="#14222b";
      back.beginPath();back.arc(0,0,19,0,Math.PI*2);back.fill();back.stroke();
      back.fillStyle=gilt;back.font="26px Georgia,serif";back.fillText("♦",0,1);back.restore();
    }
    back.restore();
  }
  back.save();back.translate(150,210);
  for(let j=0;j<64;j++){
    back.rotate(Math.PI/32);back.lineWidth=1;
    back.beginPath();back.ellipse(0,-57,14,52,0,0,Math.PI*2);back.stroke();
  }
  back.restore();
  for(const [r,w] of [[80,3],[75,1],[57,2],[52,1]]){
    back.fillStyle="#0e1e25";back.lineWidth=w;back.beginPath();
    back.arc(150,210,r,0,Math.PI*2);back.fill();back.stroke();
  }
  back.font="76px Georgia,serif";back.fillStyle=gilt;back.fillText("♠",150,211);
  back.drawImage(stock.canvas,0,0,300,420);
  // Downsample before perspective projection. A flat card on the desk
  // only occupies a few dozen vertical pixels on a phone.
  const underside=canvas(200,280,cards.firstElementChild);
  const topCard=canvas(200,280,leaf);
  function transfer(from,to) {
    to.imageSmoothingQuality="high";
    to.drawImage(from.canvas,0,0,to.canvas.width,to.canvas.height);
  }
  transfer(back,underside);
  transfer(back,topCard);
  const suits=["东京夜色","贵宾牌桌","造纸家业","铁窗岁月"];
  function illustration(id) {
    const suit=id%4,rank=Math.floor(id/4);
    const face=print();
    paper(face);
    const title=window.archiveArt(face,suit,rank);
    const mark="♠♥♣♦"[suit],value="A23456789TJQK"[rank].replace("T","10");
    face.fillStyle=suit%2?"#812a2f":"#192832";
    for(let i=0;i<2;i++){
      face.save();
      if(i){face.translate(300,420);face.rotate(Math.PI)}
      face.font="bold 40px Georgia,serif";face.fillText(value,32,37,38);
      face.font="37px Georgia,serif";face.fillText(mark,32,78);
      face.restore();
    }
    return {id,title,name:mark+value+" · "+title,image:face.canvas,points:rank>=9?0:rank+1};
  }

  // Reflect the part below a moving crease. The corner opens first, then
  // the crease levels out and the remainder of the card rolls onto its face.
  function squeeze(c,image,p) {
    c.setTransform(2,0,0,2,140,60);
    c.clearRect(-70,-30,440,480);
    const angle=.48*Math.max(0,1-p*2.35)**2;
    const nx=Math.sin(angle),ny=-Math.cos(angle);
    const k=p*420, x=nx*k,y=420+ny*k;
    c.save();
    c.translate(0,Math.max(0,2*k-420));
    c.beginPath();
    c.moveTo(x+ny*900,y-nx*900);
    c.lineTo(x-ny*900,y+nx*900);
    c.lineTo(x-ny*900+nx*900,y+nx*900+ny*900);
    c.lineTo(x+ny*900+nx*900,y-nx*900+ny*900);
    c.clip();
    function surface(source) {
      c.beginPath();c.roundRect(0,0,300,420,16);c.clip();
      c.drawImage(source,0,0,300,420);
    }
    c.save();surface(back.canvas);c.restore();
    if(p>0){
      c.translate(x,y);
      c.transform(1-2*nx*nx,-2*nx*ny,-2*nx*ny,1-2*ny*ny,0,0);
      c.translate(-x,420-y);c.scale(1,-1);
      c.shadowColor="#140900b0";c.shadowBlur=18;c.shadowOffsetY=-7;
      c.beginPath();c.roundRect(0,0,300,420,16);c.fillStyle="#d8bc94";c.fill();
      c.shadowColor="transparent";
      surface(image);
      const curl=c.createLinearGradient(x,420-y,x-nx*46,420-y+ny*46);
      curl.addColorStop(0,"#46250890");curl.addColorStop(.18,"#fff9d86b");
      curl.addColorStop(.55,"#97623626");curl.addColorStop(1,"#53320e00");
      c.globalAlpha=Math.min(1,(1-p)*8);c.fillStyle=curl;c.fillRect(0,0,300,420);
    }
    c.restore();
  }

  const table=document.createElement("dialog");
  table.id="squeezeTable";
  table.setAttribute("aria-label","熔ける · 两张牌");
  table.innerHTML='<div class="hand"><div class="pair"></div><output aria-live="polite"></output></div>'+
    '<section class="folio" hidden><h2>熔ける · 藏牌册</h2><div class="plates"></div></section>'+
    '<section class="enlarged" hidden></section><nav><button class="collect" hidden></button>'+
    '<button class="again">一起翻开</button><button class="putaway">收牌</button></nav>';
  document.body.append(table);
  const find=sel=>table.querySelector(sel);
  const pair=find(".pair"), status=find("output"),again=find(".again"),collect=find(".collect");
  const folio=find(".folio"),zoom=find(".enlarged"),hand=find(".hand");
  const key="dr-tokeru-plates-v1";
  let seen=new Set(),pending=[],round=[],showing=false;
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if(Array.isArray(saved))seen=new Set(saved.filter(n=>Number.isInteger(n)&&n>=0&&n<52));
  } catch(_){}
  function nextId(exclude){
    if(!pending.length){
      pending=Array.from({length:52},(_,i)=>i).filter(i=>seen.size===52||!seen.has(i));
      // A reload can leave just one unseen plate. Complete that hand
      // from a fresh pack, without dealing the same card twice.
      if(pending.length===1&&pending[0]===exclude){
        pending=Array.from({length:52},(_,i)=>i).filter(i=>i!==exclude);
      }
      for(let i=pending.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [pending[i],pending[j]]=[pending[j],pending[i]];
      }
    }
    return pending.pop();
  }
  function update(){
    showing=round.every(card=>card.p===1);
    const total=round.reduce((s,a)=>s+a.points,0)%10;
    status.textContent=showing?round.map(a=>a.name).join("　")+"　·　"+total+" 点":
      round.some(a=>a.p===1)?"再搓开另一张":"按住牌角向上搓，松手可停";
    again.textContent=showing?"再发两张":"一起翻开";
    collect.hidden=seen.size<6;
    collect.textContent=seen.size===52?"全套藏牌 · 52/52":"藏牌册 · "+seen.size+"/52";
  }
  function reveal(card,p){
    if(card.p===1)return;
    card.p=Math.max(0,Math.min(1,p));
    squeeze(card.c,card.image,card.p);
    if(card.p===1){
      seen.add(card.id);
      try{localStorage.setItem(key,JSON.stringify([...seen]))}catch(_){}
      card.el.setAttribute("aria-label",card.name+"，查看大图");
      card.el.classList.add("turned");
      sound({type:"card",gain:.7,rate:1.07});
      update();
    }
  }
  function finish(card){
    if(card.p===1||card.anim)return;
    const from=card.p,start=performance.now();
    function turn(now){
      const t=reduced.matches?1:Math.max(0,Math.min(1,(now-start)/440));
      reveal(card,from+(1-from)*(1-(1-t)**2));
      card.anim=t<1?requestAnimationFrame(turn):0;
    }
    turn(start);
  }
  function makeCard(id,index){
    const card=illustration(id);
    const el=document.createElement("button");
    el.type="button";el.className="covered";
    el.setAttribute("aria-label","第"+(index+1)+"张，向上搓牌");
    pair.append(el);
    Object.assign(card,{el,c:canvas(880,960,el),p:0,anim:0});
    squeeze(card.c,card.image,0);
    let drag,wasOpen;
    el.onpointerdown=e=>{
      wasOpen=card.p===1;
      if(card.anim||card.p===1||e.button!==0||!e.isPrimary)return;
      el.setPointerCapture(e.pointerId);
      drag={y:e.clientY,start:card.p,id:e.pointerId,moved:false};
    };
    el.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId||card.anim)return;
      const delta=drag.y-e.clientY;
      if(!drag.moved&&Math.abs(delta)<3)return;
      if(!drag.moved)sound({type:"card",rate:.75,gain:.42});
      drag.moved=true;
      const distance=delta/el.clientHeight;
      reveal(card,Math.min(.99,drag.start+distance*.87));
      if(card.p>.52){drag=null;finish(card)}
    };
    el.onpointerup=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      if(!drag.moved)finish(card);
      drag=null;
    };
    el.onpointercancel=()=>{drag=null};
    el.onclick=e=>{
      if(card.p===1&&(wasOpen||!e.detail))enlarge(card);
      else if(!e.detail)finish(card);
    };
    return card;
  }
  function deal(){
    pair.replaceChildren();
    const first=nextId();
    round=[makeCard(first,0),makeCard(nextId(first),1)];
    sound({type:"card",gain:.9,rate:1.04});update();
  }
  function enlarge(card){
    zoom.replaceChildren(card.image);
    const title=document.createElement("p");title.textContent=card.name;zoom.append(title);
    hand.hidden=folio.hidden=again.hidden=collect.hidden=true;
    zoom.hidden=false;find(".putaway").textContent="返回";
  }
  function album(){
    hand.hidden=again.hidden=collect.hidden=true;
    folio.hidden=false;find(".putaway").textContent="返回";
    const plates=find(".plates");plates.replaceChildren();
    for(let suit=0;suit<4;suit++){
      const heading=document.createElement("h3");
      heading.textContent="♠♥♣♦"[suit]+"　"+suits[suit];plates.append(heading);
      for(let i=0;i<13;i++){
        const id=i*4+suit,el=document.createElement("button");
        el.type="button";el.disabled=!seen.has(id);
        const thumb=canvas(180,252,el);
        if(el.disabled){transfer(back,thumb);el.setAttribute("aria-label","尚未翻开")}
        else {
          const art=illustration(id);
          thumb.drawImage(art.image,0,0,180,252);
          el.setAttribute("aria-label",art.name);
          el.onclick=()=>enlarge(illustration(id));
        }
        plates.append(el);
      }
    }
  }
  function resume(){
    zoom.hidden=folio.hidden=true;
    hand.hidden=again.hidden=false;find(".putaway").textContent="收牌";update();
  }
  function leave(){
    if(!zoom.hidden){zoom.hidden=true;if(table.dataset.album){folio.hidden=false;return}resume();return}
    if(!folio.hidden){delete table.dataset.album;resume();return}
    table.close();
    cards.setAttribute("aria-expanded","false");
    sound({type:"card",gain:.66,rate:.89});
  }
  collect.onclick=()=>{table.dataset.album="1";album()};
  again.onclick=()=>{if(showing)deal();else round.forEach(finish)};
  find(".putaway").onclick=leave;
  // Some touch browsers suppress the first synthetic click after a drag.
  // Activate once on release inside the same button, retaining keyboard clicks.
  find("nav").addEventListener("touchend",e=>{
    const target=e.target.closest("button");
    if(!target||e.touches.length||!e.cancelable)return;
    e.preventDefault();
    const t=e.changedTouches[0];
    if(target.contains(document.elementFromPoint(t.clientX,t.clientY)))target.click();
  },{passive:false});
  table.oncancel=e=>{e.preventDefault();leave()};
  table.onclick=e=>{if(e.target===table)leave()};
  zoom.onclick=leave;
  cards.setAttribute("aria-expanded","false");
  cards.onclick=()=>{
    if(table.open)return;
    if(!round.length||showing)deal();
    resume();table.showModal();cards.setAttribute("aria-expanded","true");
  };

  // Fixed mahogany bowl, moving single-zero rotor, and an independent ball.
  const wheel=toy("deskWheel","轻拨轮盘");
  const out=canvas(840,386);
  const display=canvas(280,129,wheel);
  display.imageSmoothingQuality="high";
  const rotor=canvas(800,800);
  const tau=Math.PI*2, step=tau/37;
  const slots=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
  function gradient(c,colors,radial=false) {
    const g=radial?c.createRadialGradient(0,0,0,0,0,400):c.createLinearGradient(-390,-50,390,60);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  const gold=["#6a3818","#dfb56b","#fff0bb","#a66826","#502913","#c98c45","#f7d384","#72411a"];
  const wood=["#1b0b06","#5b2815","#964722","#48200e","#311209","#6b2d15","#260f08","#100905"];
  function disc(c,r,fill,x=0,y=0) {
    c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  rotor.translate(400,400);
  disc(rotor,320,"#27170d");
  rotor.textAlign="center";rotor.textBaseline="middle";
  rotor.font="bold 31px Georgia,serif";
  for(let i=0;i<37;i++) {
    rotor.save();rotor.rotate(i*step);
    rotor.beginPath();rotor.moveTo(0,0);
    rotor.arc(0,0,313,-Math.PI/2-step/2,-Math.PI/2+step/2);
    rotor.closePath();
    rotor.fillStyle=i===0?"#165238":i%2?"#862424":"#151515";rotor.fill();
    rotor.strokeStyle="#cc995b";rotor.lineWidth=3;rotor.stroke();
    rotor.fillStyle="#ffefc8";rotor.fillText(slots[i],0,-282);
    rotor.restore();
  }
  disc(rotor,210,gradient(rotor,gold));
  disc(rotor,200,gradient(rotor,["#1d0e07","#ab6b35","#3b180c","#9a4e23","#381509","#1c0a05","#24100b"],true));
  disc(rotor,111,gradient(rotor,gold));
  disc(rotor,90,"#311606");
  for(let i=0;i<4;i++){
    rotor.rotate(Math.PI/2);rotor.fillStyle="#ac814d";rotor.fillRect(-7,-160,14,160);
    disc(rotor,18,"#cead78",0,-153);
  }
  const bowl=canvas(840,386);
  bowl.setTransform(1,0,0,.36,420,164);
  const brass=gradient(bowl,gold);
  const veneer=gradient(bowl,wood);
  for(let d=146;d>=0;d-=1)disc(bowl,392+d*.04,d>128?"#1c0e07":d>123||d<5?brass:veneer,0,d);
  disc(bowl,393,brass);
  disc(bowl,388,veneer);
  disc(bowl,362,brass);
  disc(bowl,356,"#24110b");
  disc(bowl,344,gradient(bowl,["#2c1209","#ba8448","#492510","#281307","#502311","#150905"]));
  disc(bowl,322,brass);
  const cap=canvas(840,386);
  cap.translate(420,164);
  const metal=cap.createLinearGradient(-40,0,40,0);
  gold.forEach((v,i)=>metal.addColorStop(i/7,v));
  cap.fillStyle=metal;
  cap.beginPath();cap.moveTo(-42,1);cap.lineTo(-17,-29);cap.lineTo(-15,-67);
  cap.lineTo(15,-67);cap.lineTo(17,-29);cap.lineTo(42,1);cap.closePath();cap.fill();
  const knob=cap.createRadialGradient(-8,-83,1,0,-73,25);
  knob.addColorStop(0,"#fff7ca");knob.addColorStop(.33,"#efc079");knob.addColorStop(1,"#5e3010");
  disc(cap,24,knob,0,-74);
  let angle=0,ball=0,rad=238,lift=0;
  function draw() {
    out.resetTransform();out.clearRect(0,0,840,386);
    out.drawImage(bowl.canvas,0,0);
    out.setTransform(1,0,0,.36,420,164);
    out.rotate(angle);out.drawImage(rotor.canvas,-400,-400);
    out.resetTransform();out.drawImage(cap.canvas,0,0);
    const x=420+rad*Math.sin(ball), y=164-.36*rad*Math.cos(ball);
    disc(out,17+lift*.17,"#190d0970",x+4,y+3);
    disc(out,15,"#bc9e7c",x,y-6-lift);
    disc(out,12,"#f9edd1",x-2,y-9-lift);
    disc(out,5,"#fff",x-5,y-12-lift);
    display.clearRect(0,0,280,129);
    transfer(out,display);
  }
  draw();
  const reduced=matchMedia("(prefers-reduced-motion:reduce)");
  let raf, drag, hide;
  function brake() {
    cancelAnimationFrame(raf);
    clearTimeout(hide);
    sound({type:"roll",stop:true});
    wheel.classList.remove("stopped");
    wheel.dataset.label="轻拨轮盘";
  }
  function spin(speed) {
    brake();
    const a=angle,b=ball,r=rad;
    const duration=1.75+Math.abs(speed)*.21;
    if(!reduced.matches)sound({type:"roll",duration:duration*.65,gain:.46+.023*Math.abs(speed)});
    const travel=speed*duration/3;
    const counter=-Math.sign(speed)*(tau*1.6+Math.abs(travel)*.74);
    const pocket=Math.round((b+counter-a-travel)/step);
    // The ball joins the rotor while the latter is still decelerating.
    const land=.76;
    const end=a+travel*(1-(1-land)**3)+pocket*step;
    const start=performance.now();
    let lastFall=0;
    function frame(now) {
      const t=reduced.matches?1:Math.max(0,Math.min(1,(now-start)/(1000*duration)));
      angle=a+travel*(1-(1-t)**3);
      const catchUp=Math.min(1,t/land);
      ball=b+(end-b)*(1-(1-catchUp)**2.2);
      const fall=Math.min(1,Math.max(0,(t-.47)/.29));
      rad=r+(337-r)*Math.min(1,t*8)-99*fall*fall*(3-2*fall);
      lift=0;
      if(t>=land)ball=angle+pocket*step;
      // Three increasingly short bounces on the dividers before the pocket.
      for(const [lo,hi,h] of [[.56,.66,17],[.66,.725,9],[.725,land,4]]) {
        if(t>=lo&&t<hi) {
          const u=(t-lo)/(hi-lo);
          lift=h*4*u*(1-u);
          rad+=lift*.62;
        }
        if(lastFall<lo&&t>=lo&&t-lo<.055)
          sound({type:"tick",gain:.23+h*.035,rate:.96+Math.random()*.13});
      }
      if(lastFall<land&&t>=land)sound({type:"tick",gain:.5,rate:.79});
      lastFall=t;
      draw();
      if(t<1){raf=requestAnimationFrame(frame);return}
      const n=(pocket%37+37)%37;
      const result=(n===0?"绿":n%2?"红":"黑")+" "+slots[n];
      wheel.dataset.label=result;
      wheel.setAttribute("aria-label",result+"，再拨一次");
      wheel.classList.add("stopped");
      angle%=tau;ball%=tau;
      hide=setTimeout(()=>{wheel.classList.remove("stopped");wheel.dataset.label="轻拨轮盘"},2200);
    }
    frame(start);
  }
  function bearing(e) {
    const rect=wheel.getBoundingClientRect();
    return Math.atan2(((e.clientY-rect.top)/rect.height-.43)*1.28,(e.clientX-rect.left)/rect.width-.5);
  }
  wheel.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    brake();
    wheel.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,a:bearing(e),time:e.timeStamp,v:0,moved:false};
  };
  wheel.onpointermove=e=>{
    if(!drag||!e.isPrimary)return;
    if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
    drag.moved=true;
    const a=bearing(e),delta=Math.atan2(Math.sin(a-drag.a),Math.cos(a-drag.a));
    drag.v=drag.v*.45+.55*delta*1000/Math.max(8,e.timeStamp-drag.time);
    drag.time=e.timeStamp;drag.a=a;
    if(!reduced.matches){angle+=delta;ball+=delta;draw()}
  };
  wheel.onpointerup=e=>{
    if(!drag||!e.isPrimary)return;
    const v=drag.moved?drag.v:9+Math.random()*4;
    drag=null;
    spin((Math.sign(v)||1)*Math.max(4,Math.min(20,Math.abs(v))));
  };
  function settle() {
    brake();
    drag=null;
    lift=0;rad=238;
    ball=angle+Math.round((ball-angle)/step)*step;
    wheel.setAttribute("aria-label","轻拨轮盘");
    draw();
  }
  wheel.onpointercancel=settle;
  wheel.onclick=e=>{if(!e.detail)spin(9+Math.random()*4)};
  document.addEventListener("visibilitychange",()=>{if(document.hidden)settle()});
  window.addEventListener("pagehide",settle);
  reduced.addEventListener("change",()=>{if(reduced.matches)settle()});
})();
