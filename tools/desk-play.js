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
  const cards=toy("deskCards","翻一张牌");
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
  const face=print();
  const front=canvas(300,420,leaf);
  front.canvas.className="face";
  function transfer(from,to) {
    to.imageSmoothingQuality="high";
    to.drawImage(from.canvas,0,0,to.canvas.width,to.canvas.height);
  }
  transfer(back,underside);
  transfer(back,topCard);
  // Engraved, double-ended court figures with a different headdress for each rank.
  function court(rank,mark,colour) {
    const gold="#b48b4f", dark="#192832", red="#812a2f", cream="#ecdbbb";
    function shape(path,fill,stroke=dark,w=1.8){
      const p=new Path2D(path);
      face.fillStyle=fill;face.fill(p);
      face.strokeStyle=stroke;face.lineWidth=w;face.stroke(p);
    }
    face.save();
    face.strokeStyle=gold;face.lineWidth=2;face.strokeRect(62,43,176,334);
    for(let i=0;i<2;i++){
      face.save();if(i){face.translate(300,420);face.rotate(Math.PI)}
      face.beginPath();face.rect(64,45,172,165);face.clip();
      face.fillStyle=dark;face.fillRect(65,46,170,164);
      for(let j=0;j<17;j++){
        face.beginPath();face.moveTo(150,178);face.lineTo(60+j*11,44);face.lineWidth=1;face.strokeStyle="#846b43";face.stroke();
      }
      shape("M74 218L76 176Q92 155 128 150L164 151Q201 156 226 189L230 216Z",colour===red?red:"#344350",gold);
      shape("M91 158Q95 67 157 80Q208 81 200 168L174 156L120 177Z",gold);
      shape("M121 93L181 98L180 116L190 130L178 133L174 151L155 156L155 168L123 151L140 126Z",cream);
      shape("M145 109L172 113L157 116ZM165 139L177 138L168 141Z",dark,dark,1);
      shape("M136 94Q145 130 112 154L98 146Q124 127 111 100Z",dark);
      if(rank===12)shape("M136 122Q163 147 180 132L177 161L157 178L139 154Z",dark,gold);
      if(rank===10)shape("M100 105Q80 70 150 62Q220 54 190 94L120 99Z",red,gold,3);
      else shape(rank===11?"M104 95L113 67L138 80L151 52L166 81L188 67L183 98Z":"M101 95L90 56L121 77L147 49L169 77L197 56L188 99Z",gold);
      shape("M103 91L191 92L186 102L106 101Z",red,gold);
      shape("M85 169L104 158L197 216L154 218Z",gold);
      shape("M183 157L211 171L153 217L122 210Z",dark,gold,3);
      face.fillStyle=cream;face.font="29px Georgia,serif";face.fillText(mark,205,190);
      face.restore();
    }
    face.restore();
  }
  const pack=[];
  function deal() {
    if(!pack.length) {
      for(let i=0;i<52;i++){
        const j=Math.floor(Math.random()*(i+1));
        pack[i]=pack[j];pack[j]=i;
      }
    }
    const id=pack.pop(), suit=id%4, rank=Math.floor(id/4);
    const mark="♠♥♣♦"[suit], value="A23456789TJQK"[rank].replace("T","10");
    paper(face);
    face.textAlign="center";face.textBaseline="middle";
    const colour=suit%2?"#812a2f":"#192832";
    face.fillStyle=colour;
    for(let i=0;i<2;i++) {
      face.save();
      if(i){face.translate(300,420);face.rotate(Math.PI)}
      face.font="bold 47px Georgia,serif";face.fillText(value,36,39);
      face.font="44px Georgia,serif";face.fillText(mark,36,85);
      face.restore();
    }
    if(rank>=10 || !rank) {
      if(rank) court(rank,mark,colour);
      else {
        face.save();face.translate(150,210);face.strokeStyle="#b89960";
        for(let i=0;i<72;i++){
          face.rotate(Math.PI/36);
          face.beginPath();face.moveTo(0,65);face.lineTo(0,i%3?80:90);face.stroke();
        }
        face.font="130px Georgia,serif";face.fillText(mark,0,6);face.restore();
      }
    } else {
      const count=rank+1;
      const rows=count<=3 ? count : count<=5 ? 2 : count<=8 ? 3 : 4;
      function pip(x,y) {
        face.save();face.translate(x,y);if(y>210)face.rotate(Math.PI);
        face.font="52px Georgia,serif";face.fillText(mark,0,0);face.restore();
      }
      for(let i=0;i<rows;i++){
        const y=78+i*264/(rows-1);
        if(count<=3)pip(150,y);else {pip(93,y);pip(207,y)}
      }
      if([5,9].includes(count))pip(150,210);
      if([7,8,10].includes(count))pip(150,count===10?122:144);
      if([8,10].includes(count))pip(150,count===10?298:276);
    }
    transfer(face,front);
    return ["黑桃","红桃","梅花","方块"][suit]+value;
  }
  function closeCard() {
    const open=cards.classList.contains("open");
    cards.classList.remove("open");
    cards.setAttribute("aria-label","翻一张牌");
    cards.setAttribute("aria-expanded","false");
    if(open)sound({type:"card",gain:.66,rate:.89});
  }
  closeCard();
  cards.onclick=()=>{
    if(cards.classList.contains("open")) return closeCard();
    sound({type:"card",gain:.9,rate:1.04});
    cards.setAttribute("aria-label",deal()+"，点击收牌");
    cards.setAttribute("aria-expanded","true");
    cards.classList.add("open");
  };
  document.addEventListener("pointerdown",e=>{if(!cards.contains(e.target))closeCard()});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")closeCard()});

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
