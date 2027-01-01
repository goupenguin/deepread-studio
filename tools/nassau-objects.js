import {Cradle,Token,R,L,AXLE,SPAN,baseX,clamp} from "./nassau-physics.js";

const TAU=2*Math.PI;
const makeCanvas=(w=1,h=w)=>Object.assign(document.createElement("canvas"),{width:w,height:h});
const shade=(ctx,x1,y1,x2,y2,colors)=>{
  const g=ctx.createLinearGradient(x1,y1,x2,y2);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
  return g;
};
const alloy=["#573617","#b77b3f","#ffe6a2","#915020","#f9d388","#7d5028","#42281a"];
function printToken(reverse) {
  const canvas=makeCanvas(1024),c=canvas.getContext("2d");
  c.translate(512,512);
  const gold=shade(c,-305,-345,280,410,alloy);
  const field=c.createRadialGradient(-144,-200,14,0,0,480);
  field.addColorStop(0,reverse?"#624135":"#285658");
  field.addColorStop(.85,reverse?"#201514":"#081d27");
  field.addColorStop(1,"#21180e");
  function ring(r,w,color,fill=false) {
    c.beginPath();c.arc(0,0,r,0,TAU);
    if(fill){c.fillStyle=color;c.fill();}
    else{c.lineWidth=w;c.strokeStyle=color;c.stroke();}
  }
  ring(512,1,gold,true);ring(467,1,field,true);
  ring(476,5,"#e4bc79");ring(460,3,gold);
  for(let i=0;i<180;i++){
    c.rotate(TAU/180);
    c.fillStyle=i%5===0?"#f1daac":"#b79559";
    c.fillRect(-2,481,4,i%5===0?22:12);
  }
  function legend(text,r,arc,flip=false) {
    c.save();
    c.fillStyle="#ffe1a4";c.font="bold 49px Georgia";c.textAlign="center";c.textBaseline="middle";
    for(let i=0;i<text.length;i++){
      c.save();c.rotate((i/(text.length-1)-.5)*arc*(flip?-1:1));
      c.fillText(text[i],0,flip?r:-r);c.restore();
    }
    c.restore();
  }
  legend(reverse?"P R I V A T E   A R C H I V E":"N A S S A U",412,reverse?2.42:1.62);
  legend(reverse?"N A S S A U":"S B F   •   V I I",413,1.76,true);
  ring(366,4,gold);ring(353,3,"#f4d49a");
  c.lineWidth=2;c.strokeStyle="#d9af6c88";
  for(let k=0;k<16;k++){
    c.beginPath();
    for(let j=0;j<=960;j++){
      const a=j*TAU/960,r=286+44*Math.cos(24*a+k*.20)+k*.36;
      c.lineTo(Math.cos(a)*r,Math.sin(a)*r);
    }
    c.closePath();c.stroke();
  }
  for(let i=0;i<8;i++){
    c.rotate(TAU/8);
    c.fillStyle=gold;c.beginPath();c.moveTo(0,343);c.lineTo(17,269);c.lineTo(0,246);c.lineTo(-17,269);c.fill();
  }
  ring(232,7,gold);ring(214,2,"#d3ad71");
  c.fillStyle=gold;c.textAlign="center";
  if(!reverse){
    c.font="bold 182px Georgia";c.shadowColor="#000";c.shadowBlur=7;c.shadowOffsetY=9;
    c.fillText("VII",0,62);c.shadowBlur=0;c.shadowOffsetY=0;
    c.fillRect(-93,96,186,5);c.fillRect(-93,-110,186,5);
  } else {
    for(let i=0;i<8;i++){
      c.rotate(TAU/8);
      const h=i%2?199:122;
      c.fillStyle="#f8dea5";c.beginPath();c.moveTo(0,h);c.lineTo(0,0);c.lineTo(-34,38);c.fill();
      c.fillStyle="#b77a3a";c.beginPath();c.moveTo(0,h);c.lineTo(34,38);c.lineTo(0,0);c.fill();
    }
    ring(40,1,gold,true);ring(27,1,"#112537",true);
  }
  let seed=731;
  for(let i=0;i<4000;i++){
    seed=Math.imul(48271,seed)>>>0;const x=seed%1024;
    seed=Math.imul(16807,seed+123)>>>0;
    c.fillStyle=i%2?"#fff4d520":"#1f090829";c.fillRect(x-512,(seed%1024)-512,1+seed%6,1);
  }
  return canvas;
}

// Also used for the first frame while the GPU module loads, with the same pivot coordinates.
function fallback(canvas,prints) {
  const ctx=canvas.getContext("2d");
  let regions=[];
  function section(index,w,h) {
    const box=regions[index];ctx.save();
    const vh=index===1?box.w:box.h;
    ctx.translate(box.x+box.w/2,box.y+box.h-vh/2);
    ctx.scale(box.w/w,vh/h);
  }
  function bar(x,y,w,h,r,color) {
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill();
  }
  function line(x,y,u,v,color,width) {
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  function ellipse(x,y,w,h,color) {
    ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,TAU);ctx.fillStyle=color;ctx.fill();
  }
  return {
    resize(w,h,rects){canvas.width=w;canvas.height=h;regions=rects;},
    paint(machine,token,warm){
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.globalAlpha=warm?1:.83;
      section(0,SPAN,SPAN/1.86);
      const gold=shade(ctx,-2,-1,1,1,alloy);
      ellipse(.15,1.56,3.32,.39,"#01020078");
      bar(-2.94,1.06,5.88,.65,.13,"#151515");
      bar(-2.93,1.35,5.86,.17,.04,gold);
      bar(-2.89,.92,5.78,.43,.15,"#443427");
      bar(-2.67,.96,5.34,.33,.11,"#092728");
      for(const s of [-1,1]){
        const x=s*2.41;
        bar(x-.1,-1.55,.2,2.72,.065,shade(ctx,x-.1,0,x+.1,0,alloy));
        bar(x-.17,1.04,.34,.16,.05,gold);
      }
      bar(-2.47,-1.6,4.94,.165,.065,shade(ctx,0,-1.6,0,-1.435,alloy));
      for(const b of machine.balls) {
        const x=b.x+Math.sin(b.a)*L, y=1.55-AXLE+L*Math.cos(b.a);
        line(b.x,-1.56,x,y,"#bda984",.019);
        ellipse(x,1.12,R*1.3,.12,"#0007");
        const steel=ctx.createRadialGradient(x-.13,y-.16,.01,x,y,R);
        ["#fffbe0","#a19b8a","#324453","#101921","#b7cad9","#292e32"]
          .forEach((color,i)=>steel.addColorStop(i/5,color));
        ellipse(x,y,R,R,steel);
        ellipse(x-.10,y-.19,.092,.043,"#fffad8bc");
      }
      ctx.restore();
      section(1,3.58,3.58);
      ellipse(.03,.83,1.06,.39,"#02020090");
      const angle=token.pitch+token.lean+.495;
      ctx.translate(0,.36-token.height*2.12);
      ctx.scale(1,Math.max(.08,Math.abs(Math.sin(angle))));
      ellipse(0,.12,1.03,1.06,shade(ctx,-1,0,1,0,alloy));
      ctx.rotate(token.azimuth);
      ctx.drawImage(prints[Math.sin(angle)<0?1:0],-1,-1,2,2);ctx.restore();
    },
    destroy(){}
  };
}

export function mountObjects({section,photo,notify,effect,reduced,signal}) {
  const get=id=>section.querySelector("#na"+id);
  const cradle=get("Cradle"),coin=get("Token"),stage=get("Set"),surface=get("Machines");
  const prints=[printToken(false),printToken(true)];
  const machine=new Cradle(level=>effect("tick",.10+level*.62,1.12));
  const token=new Token(()=>effect("chip",.67,.91));
  const buttons=[cradle,coin];
  let warm=true,visible=true,raf=0,last=0,gpu=null,destroyed=false;
  const front=makeCanvas();
  surface.append(front);
  const flat=fallback(front,prints);
  let display=flat;
  let metrics=null;
  function measure() {
    if(destroyed)return;
    const parent=stage.getBoundingClientRect();
    const boxes=buttons.map(el=>el.getBoundingClientRect());
    // Extend only the render surface above the token. Its touch target stays
    // on the leather, clear of the monitors and the pendulum on a phone.
    const b=boxes[1], headroom=b.width*.35;
    boxes[1]={left:b.left,top:b.top-headroom,right:b.right,bottom:b.bottom,width:b.width,height:b.height+headroom};
    const x=Math.min(...boxes.map(b=>b.left)),y=Math.min(...boxes.map(b=>b.top));
    const w=Math.max(...boxes.map(b=>b.right))-x,h=Math.max(...boxes.map(b=>b.bottom))-y;
    if(!w||!h)return;
    const budget=navigator.deviceMemory<=4?2300000:5400000;
    const scale=Math.min(Math.sqrt(budget/(w*h)),3840/Math.max(w,h),Math.max(1,devicePixelRatio));
    Object.assign(surface.style,{left:x-parent.left+"px",top:y-parent.top+"px",width:w+"px",height:h+"px"});
    metrics=[Math.round(w*scale),Math.round(h*scale),boxes.map(b=>({
      x:Math.round((b.left-x)*scale),y:Math.round((b.top-y)*scale),
      w:Math.round(b.width*scale),h:Math.round(b.height*scale)
    }))];
    display.resize(...metrics);
    paint();
  }
  function cpu(){
    if(destroyed)return;
    gpu?.destroy();gpu=null;
    display=flat;surface.replaceChildren(front);
    surface.dataset.renderer="canvas";
    if(metrics)display.resize(...metrics);
    paint();
  }
  function paint() {
    if(!visible||destroyed||!metrics)return;
    display.paint(machine,token,warm);
    if (!token.air && !token.held && coin.dataset.face!==String(token.face)) coin.dataset.face=String(token.face);
    if (!machine.active && cradle.dataset.moving!=="false") cradle.dataset.moving="false";
    if (!token.active && coin.dataset.moving!=="false") coin.dataset.moving="false";
  }
  function tick(now) {
    raf=0;
    if(!visible || destroyed)return;
    let remaining=Math.min(.32,Math.max(0,(now-last)*.001));last=now;
    while(remaining>0) {
      const dt=Math.min(.06,remaining);
      machine.step(dt);token.step(dt);remaining-=dt;
    }
    paint();
    if((machine.active && !machine.balls.some(b=>b.held)) || (token.active&&!token.held))
      raf=requestAnimationFrame(tick);
  }
  function wake(){
    if(!visible||destroyed)return;
    if(machine.active)cradle.dataset.moving="true";
    if(token.active)coin.dataset.moving="true";
    if(!raf){last=performance.now();raf=requestAnimationFrame(tick);}
  }
  const bind=(el,type,fn)=>el.addEventListener(type,fn,{signal});
  const drags=new Map();
  function drop(side,count=1){
    if(reduced.matches){
      if(machine.balls.some(b=>b.held))machine.reset();
      else machine.hold(side||-1,count,.72);
      effect("tick",.32,1);paint();
    } else {machine.drop(side,count);wake();}
    notify(side===0?"两端同时松手":count===1?"拖住钢球，松手看它传到另一端":"试试只拉开最外面的一颗");
  }
  function toss(direction=1){
    token.toss(direction);
    if(reduced.matches){token.land();token.speed=0;token.active=false;paint();}
    else wake();
    notify("左右划动让代币转起来，按住就能停下");
  }
  for(const btn of buttons){
    const pendulum=btn===cradle;
    bind(btn,"pointerdown",e=>{
      if(e.button!==0||drags.has(btn))return;
      const r=btn.getBoundingClientRect(),x=(e.clientX-r.left)/r.width;
      const near=clamp(Math.round((x-.5)*SPAN/(2*R)+2),0,4);
      const side=near===2?0:near<2?-1:1;
      drags.set(btn,{id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,
        since:performance.now(),t:performance.now(),w:r.width,side,count:near===1||near===3?2:1,v:0,drag:false});
      btn.setPointerCapture(e.pointerId);
      if(pendulum)machine.reset();
      else token.grasp();
      paint();
    });
    bind(btn,"pointermove",e=>{
      const d=drags.get(btn);
      if(!d||e.pointerId!==d.id)return;
      const tx=e.clientX-d.x,ty=e.clientY-d.y,now=performance.now();
      if(!d.drag&&Math.hypot(tx,ty)<3)return;
      d.drag=true;
      const dx=(e.clientX-d.lastX)/d.w,dy=(e.clientY-d.lastY)/d.w;
      d.v=.53*d.v+.47*dx*1000/Math.max(5,now-d.t);
      d.t=now;d.lastX=e.clientX;d.lastY=e.clientY;
      if(pendulum){
        const side=d.side||Math.sign(tx)||1;
        const delta=Math.max(0,side*tx/d.w*SPAN);
        machine.hold(side,d.count,Math.asin(clamp(delta/L,0,.881)));
      } else token.turn(dx,dy);
      wake();
    });
    const up=e=>{
      const d=drags.get(btn);
      if(!d||e.pointerId!==d.id)return;
      drags.delete(btn);
      const now=performance.now(),v=now-d.t>115?0:d.v;
      if(e.type!=="pointerup") {
        if(pendulum)machine.reset();else {token.release(0);token.land(false);token.active=false;}
        paint();return;
      }
      if(pendulum) {
        if(!d.drag)drop(d.side,d.count);
        else if(!reduced.matches){machine.release(Math.max(0,-d.side*v*1.1));wake();notify("轻点中间，让两端一起摆动");}
        else {effect("tick",.32,1);paint();}
      } else if(!d.drag&&now-d.since<350)toss();
      else {
        token.release(reduced.matches?0:v*5.5);
        if(reduced.matches){token.land(false);token.active=false;paint();}
        else wake();
        effect("slide",.40,1.18);
        notify("轻点代币把它抛起来");
      }
    };
    for(const name of ["pointerup","pointercancel","lostpointercapture"])bind(btn,name,up);
    bind(btn,"click",e=>{
      if(!e.detail&&!e.pointerType)pendulum?drop(-1):toss();
    });
    bind(btn,"keydown",e=>{
      if(e.key==="ArrowLeft"||e.key==="ArrowRight") {
        const direction=e.key==="ArrowLeft"?-1:1;
        e.preventDefault();
        if(pendulum)drop(direction,e.shiftKey?2:1);else toss(direction);
      }
    });
  }
  const observer=new ResizeObserver(measure);
  observer.observe(stage);buttons.forEach(el=>observer.observe(el));
  surface.dataset.renderer="canvas";
  measure();

  // Import only on entering Nassau. Keep the mechanical model alive during a
  // shader warm-up or device reset, even in the middle of a two-finger gesture.
  if(window.WebGL2RenderingContext&&!navigator.connection?.saveData&&!(navigator.deviceMemory<=2)){
    import("./nassau-3d.js").then(async ({createStudio})=>{
      if(destroyed)return;
      await photo.decode().catch(()=>{});
      if(destroyed)return;
      const layer=makeCanvas();
      gpu=createStudio(layer,photo,prints,cpu);
      if(!gpu || destroyed)return;
      display=gpu;
      if(metrics)gpu.resize(...metrics);
      else measure();
      paint();
      surface.replaceChildren(layer);
      front.width=front.height=1;
      surface.dataset.renderer="webgl2";
    }).catch(error=>{console.warn("Nassau keeps 2D lighting",error);cpu();});
  }
  function reset() {
    drags.clear();machine.reset();token.reset();
    cancelAnimationFrame(raf);raf=0;paint();
  }
  return {
    light(on){warm=on;paint();},
    reset,
    pause(hidden){
      visible=!hidden;
      if(hidden) {
        cancelAnimationFrame(raf);raf=0;
        if(drags.size){drags.clear();machine.reset();token.reset();}
      } else {measure();wake();}
    },
    destroy(){
      destroyed=true;
      cancelAnimationFrame(raf);
      observer.disconnect();gpu?.destroy();flat.destroy();drags.clear();
      surface.replaceChildren();
      prints.forEach(pic=>{pic.width=pic.height=1;});
    }
  };
}
