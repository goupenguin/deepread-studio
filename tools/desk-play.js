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
  function paper(c) {
    const g=c.createLinearGradient(0,0,300,420);
    g.addColorStop(0,"#fff7e1");g.addColorStop(1,"#dcc59c");
    c.fillStyle=g;c.fillRect(0,0,300,420);
  }
  const back=canvas(300,420,leaf);
  paper(back);
  back.fillStyle="#671620";
  back.fillRect(12,12,276,396);
  back.lineWidth=2;
  back.strokeStyle="#d9ad70";
  back.strokeRect(20,20,260,380);
  back.strokeRect(26,26,248,368);
  for(let i=0;i<9;i++) for(let j=0;j<13;j++){
    back.beginPath();
    back.moveTo(38+i*28,28+j*28);
    back.lineTo(51+i*28,42+j*28);
    back.lineTo(38+i*28,56+j*28);
    back.lineTo(25+i*28,42+j*28);
    back.closePath();back.stroke();
  }
  back.fillStyle="#4d1218";back.beginPath();back.arc(150,210,64,0,Math.PI*2);back.fill();back.stroke();
  back.textAlign="center";back.fillStyle="#dcaf72";back.font="82px Georgia,serif";back.fillText("♠",150,238);
  canvas(300,420,cards.firstElementChild).drawImage(back.canvas,0,0);
  const face=canvas(300,420,leaf);
  face.canvas.className="face";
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
    face.fillStyle=suit%2?"#a51c21":"#211c1a";
    for(let i=0;i<2;i++) {
      face.save();
      if(i){face.translate(300,420);face.rotate(Math.PI)}
      face.font="bold 47px Georgia,serif";face.fillText(value,36,39);
      face.font="44px Georgia,serif";face.fillText(mark,36,85);
      face.restore();
    }
    if(rank>=10 || !rank) {
      face.font="bold 138px Georgia,serif";
      face.fillText(rank ? ["♞","♛","♚"][rank-10] : mark,150,196);
      if(rank){face.font="50px Georgia,serif";face.fillText(mark,150,292)}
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
    return ["黑桃","红桃","梅花","方块"][suit]+value;
  }
  function closeCard() {
    cards.classList.remove("open");
    cards.setAttribute("aria-label","翻一张牌");
    cards.setAttribute("aria-expanded","false");
  }
  cards.onclick=()=>{
    sound("page");
    if(cards.classList.contains("open")) return closeCard();
    cards.setAttribute("aria-label",deal()+"，点击收牌");
    cards.setAttribute("aria-expanded","true");
    cards.classList.add("open");
  };
  document.addEventListener("pointerdown",e=>{if(!cards.contains(e.target))closeCard()});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")closeCard()});

  // Fixed mahogany bowl, moving single-zero rotor, and an independent ball.
  const wheel=toy("deskWheel","轻拨轮盘");
  const out=canvas(840,386,wheel);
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
    rotor.fillStyle=i===0?"#165238":i%2?"#a01e13":"#151515";rotor.fill();
    rotor.strokeStyle="#cc995b";rotor.lineWidth=3;rotor.stroke();
    rotor.fillStyle="#ffefc8";rotor.fillText(slots[i],0,-282);
    rotor.restore();
  }
  disc(rotor,210,gradient(rotor,gold));
  disc(rotor,200,gradient(rotor,["#1d0e07","#ab6b35","#3b180c","#9a4e23","#381509","#1c0a05","#24100b"],true));
  disc(rotor,111,gradient(rotor,gold));
  disc(rotor,90,"#311606");
  for(let i=0;i<4;i++){
    rotor.rotate(Math.PI/2);rotor.fillStyle="#e6b469";rotor.fillRect(-7,-160,14,160);
    disc(rotor,18,"#f2d79b",0,-153);
  }
  const bowl=canvas(840,386);
  bowl.setTransform(1,0,0,.36,420,164);
  const brass=gradient(bowl,gold);
  const veneer=gradient(bowl,wood);
  for(let d=146;d>=0;d-=1)disc(bowl,392+d*.04,d>128?"#1c0e07":d>119||d<13?brass:veneer,0,d);
  disc(bowl,393,brass);
  disc(bowl,384,veneer);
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
  let angle=0,ball=0,rad=238;
  function draw() {
    out.resetTransform();out.clearRect(0,0,840,386);
    out.drawImage(bowl.canvas,0,0);
    out.setTransform(1,0,0,.36,420,164);
    out.rotate(angle);out.drawImage(rotor.canvas,-400,-400);
    out.resetTransform();out.drawImage(cap.canvas,0,0);
    const x=420+rad*Math.sin(ball), y=164-.36*rad*Math.cos(ball);
    disc(out,17,"#190d09a0",x+4,y+3);
    disc(out,15,"#bc9e7c",x,y-6);
    disc(out,12,"#f9edd1",x-2,y-9);
    disc(out,5,"#fff",x-5,y-12);
  }
  draw();
  const reduced=matchMedia("(prefers-reduced-motion:reduce)");
  let raf, drag, hide;
  function spin(speed) {
    cancelAnimationFrame(raf);clearTimeout(hide);
    wheel.classList.remove("stopped");
    sound("chip");
    const a=angle,b=ball,r=rad;
    const duration=1.75+Math.abs(speed)*.21;
    const travel=speed*duration/3;
    const counter=-Math.sign(speed)*(tau*1.6+Math.abs(travel)*.74);
    const pocket=Math.round((b+counter-a-travel)/step);
    const end=a+travel+pocket*step;
    const start=performance.now();
    function frame(now) {
      const t=reduced.matches?1:Math.max(0,Math.min(1,(now-start)/(1000*duration)));
      angle=a+travel*(1-(1-t)**3);
      const catchUp=Math.min(1,t/.76);
      ball=b+(end-b)*(1-(1-catchUp)**2.2);
      const fall=Math.min(1,Math.max(0,(t-.47)/.29));
      rad=r+(337-r)*Math.min(1,t*8)-99*fall*fall*(3-2*fall);
      if(t>=.76)ball=angle+pocket*step;
      draw();
      if(t<1){raf=requestAnimationFrame(frame);return}
      const n=(pocket%37+37)%37;
      const result=(n===0?"绿":n%2?"红":"黑")+" "+slots[n];
      wheel.dataset.label=result;
      wheel.setAttribute("aria-label",result+"，再拨一次");
      wheel.classList.add("stopped");
      if(!reduced.matches)sound("lamp");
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
    cancelAnimationFrame(raf);wheel.setPointerCapture(e.pointerId);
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
  wheel.onpointercancel=()=>{if(drag){drag=null;spin(4)}};
  wheel.onclick=e=>{if(!e.detail)spin(11)};
})();
