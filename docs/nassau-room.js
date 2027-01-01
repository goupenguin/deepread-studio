import "./nassau-flaps.js";
import {mountObjects} from "./nassau-objects.js";

const TAU=Math.PI*2;
const dateFmt=zone=>new Intl.DateTimeFormat("en-GB",{hour:"2-digit",minute:"2-digit",hourCycle:"h23",timeZone:zone});
const nasa=dateFmt("America/Nassau"),tokyo=dateFmt("Asia/Tokyo");
const mobile=matchMedia("(max-aspect-ratio: 1/1)");
const facts=[
  {w:1672,h:941,water:525,windows:[[30,0,363,0,363,143,307,151,228,97,170,126,92,230,30,225],
    [407,0,1325,0,1310,521,407,521],[1398,0,1672,0,1672,170,1398,268]],
    glass:[[1326,306,1520,246,1500,497,1315,478],[1540,245,1672,188,1672,520,1518,501]],
    lights:[[445,457,"#ffce93"],[563,463,"#ffc683"],[607,461,"#fe583d"],[746,450,"#fb4735"],[1220,434,"#2ad7ee"]]},
  {w:941,h:1672,water:668,windows:[[116,0,844,0,844,497,733,533,722,661,219,661,219,399,116,391],[907,0,941,0,941,463,907,474]],
    glass:[[746,541,849,515,837,648,738,636],[868,515,941,485,941,660,852,648]],
    lights:[[179,567,"#fdce8f"],[281,571,"#ffb867"],[317,571,"#f15233"],[427,558,"#ef5333"],[685,544,"#71d2e8"]]}
];

// Project generated screens into their four glass corners. Local affine strips
// also work where nested perspective transforms are flattened by the browser.
function displayLayer(el) {
  const src=document.createElement("canvas");
  src.width=512;src.height=576;
  const dst=el.getContext("2d");
  let quad;
  function fit(points,spec,w,h) {
    const xs=points.filter((_,i)=>i%2===0),ys=points.filter((_,i)=>i%2);
    const x=Math.min(...xs),y=Math.min(...ys);
    const width=Math.max(...xs)-x,height=Math.max(...ys)-y;
    const px=w*width/spec.w,py=h*height/spec.h;
    Object.assign(el.style,{left:x/spec.w*100+"%",top:y/spec.h*100+"%",width:px+"px",height:py+"px"});
    el.width=Math.max(1,Math.round(px*devicePixelRatio));
    el.height=Math.max(1,Math.round(py*devicePixelRatio));
    quad=xs.map((a,i)=>[(a-x)*el.width/width,(ys[i]-y)*el.height/height]);
  }
  function project(mode) {
    if(!quad)return;
    const [a,b,c,d]=quad;
    dst.clearRect(0,0,el.width,el.height);
    if(!mode)return;
    dst.save();dst.beginPath();
    for(const [x,y] of quad)dst.lineTo(x,y);
    dst.closePath();dst.clip();
    // Top and bottom edges vary with horizontal position. Additional rows keep
    // disagreement at a strip edge comfortably below a physical pixel.
    const rows=6,cols=16;
    const sw=src.width/cols,sh=src.height/rows;
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const u=(i+.5)/cols,v=(j+.5)/rows;
      const dx=(b[0]-a[0])*(1-v)+(c[0]-d[0])*v,dy=(b[1]-a[1])*(1-v)+(c[1]-d[1])*v;
      const vx=(d[0]-a[0])*(1-u)+(c[0]-b[0])*u,vy=(d[1]-a[1])*(1-u)+(c[1]-b[1])*u;
      const mx=a[0]+u*(b[0]-a[0])+v*vx,my=a[1]+u*(b[1]-a[1])+v*vy;
      dst.setTransform(dx/cols,dy/cols,vx/rows,vy/rows,mx,my);
      const pad=1.1*cols/el.width,extra=1.1*rows/el.height;
      dst.drawImage(src,i*sw,j*sh,sw,sh,-.5-pad/2,-.5-extra/2,1+pad,1+extra);
    }
    dst.restore();
  }
  return {fit,project,ctx:src.getContext("2d")};
}

function monitors(left,right) {
  const screens=[left,right].map(displayLayer);
  const radarStep=navigator.deviceMemory<=4||navigator.connection?.saveData?1/30:1/60;
  let mode=0,lastMinute="",lastRadar=0;
  function render(time,force=false) {
    if(!force && (mode===0||mode===2&&time-lastRadar<radarStep))return;
    const local=mode===1 ? Math.floor(Date.now()/60000) : 0;
    if(!force && mode===1&&local===lastMinute)return;
    lastMinute=local;lastRadar=time;
    screens.forEach(({ctx:c,project},i)=>{
      const w=c.canvas.width,h=c.canvas.height;
      c.clearRect(0,0,w,h);
      if(!mode){project(mode);return;}
      c.fillStyle="#03161bf7";c.fillRect(0,0,w,h);c.lineWidth=1.8;
      c.strokeStyle="#1c737c44";c.beginPath();
      for(let x=0;x<w;x+=32){c.moveTo(x,0);c.lineTo(x,h);}
      for(let y=0;y<h;y+=32){c.moveTo(0,y);c.lineTo(w,y);}
      c.stroke();c.textAlign="center";c.fillStyle="#9ee8dc";
      c.shadowColor="#80fff3";c.shadowBlur=6;
      if(mode===1) {
        c.font="bold 42px monospace";c.fillText(i?"TOKYO":"NASSAU",256,155);
        c.font="bold 134px monospace";c.fillText((i?tokyo:nasa).format(new Date()),256,330);
        c.fillStyle="#f1ba72";c.font="33px monospace";c.fillText(i?"JAPAN":"BAHAMAS",256,430);
      } else {
        c.save();c.translate(w/2,h/2);
        c.shadowBlur=0;c.strokeStyle="#53cfc380";c.lineWidth=2;
        for(let r=44;r<=222;r+=44){c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();}
        const v=(time*.87+i*1.4)%TAU;
        c.beginPath();c.moveTo(-225,0);c.lineTo(225,0);c.moveTo(0,-225);c.lineTo(0,225);c.stroke();
        c.rotate(v);
        for(let j=0;j<28;j++){
          c.strokeStyle="rgba(92,249,205,"+(.57*Math.exp(-j*.12))+")";
          c.beginPath();c.moveTo(0,0);c.lineTo(220,0);c.stroke();c.rotate(-.017);
        }
        c.restore();
        for(let p=0;p<7;p++){
          const a=(p*3.68+i+Math.sin(time*.053+p)*.3+TAU)%TAU;
          const r=42+(p*31+i*53)%146;
          c.globalAlpha=.15+.85*Math.exp(-((v-a+TAU)%TAU));
          c.fillStyle=p%3?"#61ffcf":"#ffc989";c.beginPath();
          c.arc(256+Math.cos(a)*r,288+Math.sin(a)*r,6,0,TAU);c.fill();
        }
        c.globalAlpha=1;
      }
      c.shadowBlur=0;project(mode);
    });
  }
  return {render,fit(spec,w,h) {
    screens.forEach((el,i)=>el.fit(spec.glass[i],spec,w,h));
  },set(n){mode=n;render(0,true);},next(){mode=(mode+1)%3;render(0,true);return mode;},mode:()=>mode};
}

function harbour(canvas,stage,view,motion) {
  const c=canvas.getContext("2d");
  let spec,clip,frame=0,last=0,t=0,paused=false,lag=0;
  const low=navigator.deviceMemory<=4||navigator.connection?.saveData;
  let drops=[],ripples=[];
  const rnd=(lo,hi)=>lo+Math.random()*(hi-lo);
  function setup() {
    spec=facts[mobile.matches?1:0];
    const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return;
    const scale=Math.min(3840/spec.w,Math.sqrt((low?850000:4750000)/(spec.w*spec.water)),w*devicePixelRatio/spec.w);
    canvas.width=Math.round(spec.w*scale);canvas.height=Math.round(spec.water*scale);
    c.setTransform(canvas.width/spec.w,0,0,canvas.height/spec.water,0,0);
    clip=new Path2D();
    for(const pane of spec.windows) {
      clip.moveTo(pane[0],pane[1]);
      for(let j=2;j<pane.length;j+=2)clip.lineTo(pane[j],pane[j+1]);
      clip.closePath();
    }
    drops=Array.from({length:low?172:495},()=>({
      x:rnd(0,spec.w),y:rnd(0,spec.water+65),v:rnd(285,658),l:rnd(5,18),phase:rnd(0,TAU)
    }));
    ripples=spec.lights.flatMap(([x,y,color])=>Array.from({length:24},()=>({
      x:x+rnd(-11,11),y:rnd(y+4,spec.water-6),color,w:rnd(1,11),phi:rnd(0,TAU),speed:rnd(1.1,3.8)
    })));
    view.fit(spec,w,h);view.render(t,true);resume();
  }
  function paint(now) {
    frame=0;
    if(paused||document.hidden||motion.matches||navigator.connection?.saveData)return;
    frame=requestAnimationFrame(paint);
    // Keep the radar responsive on capable displays even when the heavier
    // harbour rain layer drops a weather frame after a slow sample.
    if(!low&&view.mode()===2)view.render(now*.001);
    if((low||lag>12)&&last&&now-last<32)return;
    const dt=last?Math.min(.055,(now-last)*.001):1/60;
    if(lag<=12)lag=dt>.029?lag+1:Math.max(0,lag-.25);
    last=now;t+=dt;
    c.clearRect(0,0,spec.w,spec.water);
    c.save();c.clip(clip);
    c.globalCompositeOperation="lighter";
    for(const m of ripples) {
      const z=t*m.speed+m.phi;
      c.fillStyle=m.color;c.globalAlpha=.16+.14*Math.sin(z);
      c.fillRect(m.x+Math.cos(z*.65)*4,m.y+Math.sin(z)*1.8,m.w*(1+Math.cos(z*.87)*.52),.95);
    }
    const wind=-.19+Math.sin(.48*t)*.065;
    for(let group=0;group<3;group++){
      c.lineWidth=.48+.23*group;c.globalAlpha=.115-.025*group;c.strokeStyle="#b2d1d7";c.beginPath();
      for(let j=group;j<drops.length;j+=3){
        const d=drops[j];
        d.x+=d.v*wind*dt;d.y+=d.v*dt;
        if(d.y>spec.water+24){d.x=rnd(0,spec.w+70);d.y=-rnd(1,38);}
        c.moveTo(d.x,d.y);c.lineTo(d.x-d.l*wind,d.y-d.l);
      }
      c.stroke();
    }
    c.restore();view.render(t);
  }
  function stop(){cancelAnimationFrame(frame);frame=last=0;}
  function resume(){
    stop();
    if(paused||document.hidden||motion.matches||navigator.connection?.saveData) {
      if(spec)c.clearRect(0,0,spec.w,spec.water);return;
    }
    if(spec)frame=requestAnimationFrame(paint);
  }
  const observer=new ResizeObserver(setup);
  observer.observe(stage);setup();
  return {pause(value){paused=value;resume();},resize:setup,destroy(){stop();observer.disconnect();}};
}

export function mount(section,signal,reduced) {
  const get=id=>section.querySelector("#na"+id);
  const bind=(el,type,fn)=>el.addEventListener(type,fn,{signal});
  const photo=get("Photo"),lamp=get("Lamp"),flaps=get("Flaps"),guide=get("Guide");
  window.StudyDetail?.mount(get("Set"),photo,signal);
  const effect=(type,gain=.58,rate=1)=>document.dispatchEvent(new CustomEvent("desk-sound",{detail:{type,gain,rate}}));
  const notice=text=>{if(guide.textContent!==text)guide.textContent=text;};
  const objects=mountObjects({section,photo,notify:notice,effect,reduced,signal});
  const counter=window.NassauFlaps.mount(flaps,{sound:()=>{effect("tick",.46,.8);notice("来回拨动铜柄，试着翻到第七版");}});
  const view=monitors(get("Left"),get("Right"));
  const sky=harbour(get("Harbour"),get("Set"),view,reduced);
  function light(on) {
    section.toggleAttribute("data-dim",!on);
    lamp.setAttribute("aria-pressed",String(on));
    objects.light(on);
  }
  bind(lamp,"click",()=>{
    const on=section.hasAttribute("data-dim");
    light(on);effect("lamp",.87);notice(on?"台灯亮了":"只剩下窗外的灯光和屏幕的倒影");
  });
  bind(get("Screens"),"click",()=>{
    const m=view.next();effect("tick",.38,1.32);
    notice(["点一下屏幕，看看两地的时间","拿骚与东京的当地时间","海港雷达"][m]);
    get("Screens").dataset.mode=String(m);
  });
  bind(get("Reset"),"click",()=>{
    objects.reset();counter.reset();view.set(0);get("Screens").dataset.mode="0";
    light(true);effect("slide");notice("拖开一颗钢球，再松手");
  });
  let timer,storm;
  function time(){
    clearTimeout(timer);
    if(document.hidden)return;
    get("Time").textContent="NASSAU　/　"+nasa.format(new Date());
    timer=setTimeout(time,60050-Date.now()%60000);
  }
  function lightning(){
    clearTimeout(storm);
    if(reduced.matches||document.hidden||navigator.connection?.saveData)return;
    storm=setTimeout(()=>{
      if(signal.aborted||reduced.matches||document.hidden)return;
      get("Glow").animate?.([{opacity:0},{opacity:.56,offset:.17},{opacity:.19,offset:.36},{opacity:.32,offset:.47},{opacity:0}],{duration:1260});
      document.dispatchEvent(new CustomEvent("nassau-thunder"));
      lightning();
    },18000+Math.random()*34000);
  }
  function visibility() {
    sky.pause(document.hidden);objects.pause(document.hidden);counter.pause(document.hidden);
    time();lightning();
  }
  bind(document,"visibilitychange",visibility);
  bind(reduced,"change",()=>{objects.reset();visibility();});
  bind(mobile,"change",sky.resize);
  bind(photo,"load",sky.resize);
  get("Screens").dataset.mode="0";
  notice("拖开一颗钢球，再松手");
  if(photo.complete&&!photo.naturalWidth)notice("背景暂时不可用，道具仍然可以玩");
  time();lightning();
  section.dataset.ready="true";
  return {destroy(){
    clearTimeout(storm);clearTimeout(timer);sky.destroy();objects.destroy();counter.destroy();
  }};
}
