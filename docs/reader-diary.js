/* Local only. Reuse the focused-tab clock. Never copy notes into the artwork or telemetry. */
(() => {
  "use strict";
  const body=document.body, J=window.DeepReadJourney;
  const b2=J.activeBook==="b2", prefix=b2?"b2-mag-":"mag-";
  const title=b2?"本垒失守":"百亿深渊", unit=b2?"章":"集";
  const keys=JSON.parse(body.dataset.epKeys || "[]");
  const key=prefix+"diary-v1", chapter=body.dataset.epKey;
  const dialog=document.createElement("dialog");
  dialog.id="readerDiary";
  dialog.className="pocket-dialog";
  dialog.setAttribute("aria-labelledby","diaryTitle");
  const $=s=>dialog.querySelector(s);
  let blocked=false, memory, pendingMs=0, pendingDay="";
  const json=(k, fallback)=>{
    try {return JSON.parse(localStorage.getItem(k)) || fallback;}
    catch (_) {return fallback;}
  };
  const array=k=>{const a=json(prefix+k,[]);return Array.isArray(a)?a:[];};
  function finished() {
    const read=new Set(array("read-eps-v1"));
    return keys.filter(k=>read.has(k));
  }
  const pad=n=>String(n).padStart(2,"0");
  function day(ms=Date.now()) {
    const d=new Date(ms);
    return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
  }
  function fmt(ms) {
    const secs=Math.floor(ms/1000), mins=Math.floor(secs/60);
    if (secs<60) return secs+" 秒";
    return (mins>=60?Math.floor(mins/60)+" 小时 ":"")+(mins%60)+" 分钟";
  }
  function load() {
    const a=blocked && memory || json(key,{});
    return {days:a.days && typeof a.days==="object"?a.days:{}, labs:a.labs && typeof a.labs==="object"?a.labs:{},
      ended:a.ended||"", initial:a.initial??finished().length};
  }
  function save(a) {
    memory=a;
    try {localStorage.setItem(key,JSON.stringify(a));blocked=false;}
    catch (_) {blocked=true;}
  }
  function flush() {
    if (!pendingMs || !pendingDay) return;
    const a=load();
    a.days[pendingDay]=Math.max(0,Number(a.days[pendingDay])||0)+Math.round(pendingMs);
    pendingMs=0;
    save(a);
  }
  function tick(ms, wall) {
    if (!chapter || ms<=0) return;
    const date=day(wall);
    const midnight=new Date(wall);
    midnight.setHours(0,0,0,0);
    const before=ms-(wall-midnight.getTime());
    if (before>0) {
      const prev=day(wall-ms);
      if (pendingDay!==prev) flush();
      pendingDay=prev;
      pendingMs+=before;
      ms-=before;
    }
    if (pendingDay!==date) flush();
    pendingDay=date;
    pendingMs+=ms;
    // Save whole seconds on a normal tick and shorter intervals on a page exit.
    if (pendingMs>=990 || document.hidden || !document.hasFocus()) flush();
  }
  function finish() {
    if (!keys.length) return;
    flush();
    const done=finished().length, a=load();
    if (done===keys.length && !a.ended) {
      a.ended=day();
      save(a);
    }
    label();
  }
  function summary() {
    flush();
    const a=load(), read=finished(), dates=Object.keys(a.days).sort();
    const notes=array("bookmarks-v1").filter(x=>x && typeof x.quote==="string");
    const labs=Object.values(a.labs).filter(x=>x && keys.includes(x.ep) && typeof x.title==="string");
    const total=dates.reduce((sum,d)=>sum+a.days[d],0);
    const complete=read.length===keys.length && keys.length>0;
    const end=complete?a.ended:"";
    const count=end && dates.length && dates[0]<=end ? 1+Math.round((Date.parse(end)-Date.parse(dates[0]))/86400000):0;
    return {read,notes,labs,total,dates,end,count,complete,partial:a.initial>0};
  }
  function experiment(event) {
    const fromCanvas=event.type==="reader-lab-action";
    if (!chapter || !(fromCanvas ? event.detail?.isTrusted : event.isTrusted)) return;
    const target=fromCanvas ? event.target : event.target.closest("button,input,select,[role=button],[role=tab],[data-bp-region],[data-bp-node],[data-bp-go]");
    const el=target?.closest("[data-sandbox],[data-brain-lab],[data-exhibit]");
    if (!el || target.closest(".evidence-share,[data-evidence-share]")) return;
    const lab=el.dataset.sandbox, brain=el.dataset.brainLab;
    const id=lab?"sandbox-"+lab:el.id;
    if (!id) return;
    const a=load();
    if (a.labs[id]) return;
    const label=el.querySelector(".sandbox-title,.bp-title,figcaption")?.textContent.trim().replace(/\s+/g," ");
    a.labs[id]={ep:chapter,id,title:label || (brain?"脑科学课件":lab?"互动实验":"案卷对读"),day:day()};
    save(a);
  }
  if (chapter) {
    const start=()=>{if (!json(key,null)) save(load());};
    if (document.prerendering) document.addEventListener("prerenderingchange",start,{once:true});
    else start();
    for (const evt of ["input","change","click","reader-lab-action"]) document.addEventListener(evt,experiment,true);
    // Register after the clock so the final partial second is included.
    window.addEventListener("DOMContentLoaded",()=>window.addEventListener("pagehide",flush));
  }
  function label() {
    const complete=keys.length>0 && finished().length===keys.length;
    document.querySelectorAll("[data-diary-end]").forEach(button=>{
      button.textContent=complete?"领取《"+title+"》完读藏书票 →":"查看我的阅读档案 →";
    });
  }
  window.addEventListener("reader-read-change",finish);
  window.addEventListener("pageshow",label);
  window.DeepReadDiary=Object.freeze({tick});
  dialog.innerHTML='<div class="pocket-bar"><div><small></small><h2 id="diaryTitle">我的阅读档案</h2></div>'+
    '<button type="button" data-dismiss aria-label="关闭阅读档案">×</button></div>'+
    '<div class="pocket-content"><div class="diary-top"><div class="diary-record">'+
    '<p class="diary-summary"></p><div class="diary-stats"></div><div class="diary-marks"></div>'+
    '<p class="diary-span"></p><button type="button" data-plate></button></div>'+
    '<button type="button" class="plate-preview" aria-label="预览藏书票"><img alt=""></button></div>'+
    '<div class="diary-cards"><details class="diary-notes"><summary></summary><div></div></details>'+
    '<details class="diary-labs"><summary></summary><div></div></details></div>'+
    '<p class="diary-info"></p></div>';
  body.append(dialog);
  $(".pocket-bar small").textContent="天价赌局　/　"+title;
  const viewer=document.createElement("dialog");
  viewer.className="pocket-dialog plate-viewer";
  viewer.id="plateViewer";
  viewer.setAttribute("aria-label","个人藏书票");
  viewer.innerHTML='<div class="pocket-bar"><a class="diary-save" download>保存 PNG 图片 ↓</a><button type="button" data-dismiss aria-label="关闭藏书票">×</button></div>'+
    '<img alt="个人阅读藏书票"><p>手机上也可以长按图片保存。图片不会包含摘录或私人批注。</p>';
  body.append(viewer);
  for (const box of [dialog,viewer]) {
    box.querySelector("[data-dismiss]").onclick=()=>box.close();
    box.addEventListener("click",e=>{if(e.target===box)box.close();});
  }
  function textNode(tag,str) {
    const t=document.createElement(tag);
    t.textContent=str;
    return t;
  }
  function renderList(cls,name,items,empty,renderItem) {
    const holder=$("."+cls+" > div");
    holder.replaceChildren();
    $("."+cls+" summary").textContent=name+"　"+items.length;
    if (!items.length) holder.append(textNode("p",empty));
    items.forEach(x=>{
      const b=document.createElement("button");
      b.type="button";
      renderItem(b,x);
      holder.append(b);
    });
  }
  function show() {
    document.querySelector("#sidebar.open #sidebarClose")?.click();
    const s=summary(), n=s.read.length;
    $(".diary-summary").textContent=(s.complete?"已读完":"已读")+"　"+n+" / "+keys.length+" "+unit;
    const marks=$(".diary-marks");
    marks.replaceChildren();
    marks.setAttribute("aria-label","章节进度");
    keys.forEach((k,i)=>{
      const a=textNode("a",String(i+1));
      a.href=k+".html";
      const done=s.read.includes(k);
      a.className=done?"read":"";
      a.setAttribute("aria-label","第 "+(i+1)+" "+unit+(done?"，已读":"，未读"));
      if (k===chapter) a.setAttribute("aria-current","page");
      a.onclick=e=>{
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        dialog.close();
        if(k===chapter) e.preventDefault();
      };
      marks.append(a);
    });
    const stats=$(".diary-stats");
    stats.replaceChildren();
    for (const [label,value] of [["阅读时长",fmt(s.total)],["阅读天数",s.dates.length+" 天"]]) {
      const group=document.createElement("div");
      group.append(textNode("small",label),textNode("b",value));
      stats.append(group);
    }
    $(".diary-span").textContent=s.complete && s.end && s.count && !s.partial
      ? "从 "+s.dates[0]+" 到 "+s.end+"，历时 "+s.count+" 天读完。"
      : s.dates.length ? "从 "+s.dates[0]+" 起记录"+(s.end?"，"+s.end+" 读完":"")+"。" : "打开正文开始计时。";
    $(".diary-info").textContent=blocked ? "当前浏览器无法长期保存档案，请检查存储权限。":
      "档案和笔记只保存在这个浏览器。阅读时长从功能启用后开始记录，切到后台或连续 2 分钟没有操作会暂停。已有的已读标记和摘录继续保留。";
    renderList("diary-notes","摘录与批注",s.notes,"划选正文，点「摘录笔记」就能保存在这里。",(b,x)=>{
      b.append(textNode("small",x.epLabel || title),textNode("span",x.quote));
      if (x.note) b.append(textNode("em",x.note));
      if (/^ep\d{2}\.html$/.test(x.epUrl)) b.onclick=()=>{dialog.close();J.open(x.epUrl,x.quote,x.anchor,x.tab);};
      else b.disabled=true;
    });
    renderList("diary-labs","体验过的互动",s.labs,"试着拖动实验滑块、翻一页脑科学课件，或点开案卷对读。",(b,x)=>{
      b.append(textNode("small","第 "+Number(x.ep.slice(2))+" "+unit+"　·　"+x.day),textNode("span",x.title));
      b.onclick=()=>{dialog.close();J.open(x.ep+".html#"+x.id,"");};
    });
    const label=s.complete?"完读藏书票":"阅读纪念卡";
    $("[data-plate]").textContent="打开"+label+" →";
    const image=plate(s);
    $(".plate-preview img").src=image;
    $(".plate-preview img").alt=title+" · "+label;
    const see=()=>{
      viewer.querySelector("img").src=image;
      const link=viewer.querySelector("a");
      link.download=title+"-"+label+".png"; link.href=image;
      viewer.showModal();
    };
    $("[data-plate]").onclick=see;
    $(".plate-preview").onclick=see;
    dialog.showModal();
    dialog.scrollTop=0;
  }
  document.querySelectorAll("[data-diary]").forEach(b=>b.addEventListener("click",show));
  label();
  // A graphic bookplate, independent of remote fonts, images, and share links.
  function plate(s) {
    const canvas=document.createElement("canvas");
    canvas.width=1200; canvas.height=1500;
    const ctx=canvas.getContext("2d");
    ctx.scale(2,2);
    const gold="#dbb47a", paper="#f8ebd0", muted="#d5c6ae";
    const serif='"Songti SC","Noto Serif SC","SimSun",serif';
    const tint=ctx.createRadialGradient(300,240,36,300,310,460);
    tint.addColorStop(0,b2?"#632d2b":"#234846");
    tint.addColorStop(1,b2?"#25161a":"#0d1a1d");
    ctx.fillStyle=tint;
    ctx.fillRect(0,0,600,750);
    function txt(value,x,y,size,color=paper,font=serif,weight=500,max=505) {
      ctx.fillStyle=color;ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.font=weight+" "+size+"px "+font;
      ctx.fillText(value,x,y,max);
    }
    function rule(x,y,x2,y2,color=gold,w=1) {
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);
      ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke();
    }
    function ring(r,color=gold,w=1) {
      ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
    }
    ctx.strokeStyle=gold;ctx.lineWidth=1;
    ctx.strokeRect(22,22,556,706);
    ctx.lineWidth=.5;ctx.strokeRect(28,28,544,694);
    for (const x of [41,559]) for(const y of [41,709]) {
      ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);ctx.fillStyle=gold;ctx.fillRect(-3,-3,6,6);ctx.restore();
    }
    txt("E X   L I B R I S     /     V O L .  "+(b2?"I I":"I"),300,68,13,gold,"Georgia,serif");
    rule(100,98,214,98,gold,.6);rule(386,98,500,98,gold,.6);
    txt("天  价  赌  局",300,99,17,paper);
    ctx.save();
    ctx.translate(300,245);
    ring(109,gold,.7);ring(104,gold,1.4);
    for (let i=0;i<72;i++) {
      ctx.rotate(Math.PI/36);
      rule(0,99,0,i%6?96:90,gold,i%6?.65:1.3);
    }
    if (b2) {
      // Baseball seam curves and a home plate.
      ring(82,paper,1.2);
      for (const sign of [-1,1]) {
        const pt=t=>[sign*(39+20*t*t),57*t];
        ctx.beginPath();
        for(let j=-50;j<=50;j++) ctx.lineTo(...pt(j/50));
        ctx.strokeStyle=gold;ctx.stroke();
        for (let i=-8;i<=8;i++) {
          const [x,y]=pt(i/9);
          rule(x-5,y-3,x,y+1,paper,1.15);
          rule(x+5,y-3,x,y+1,paper,1.15);
        }
      }
      ctx.beginPath();ctx.moveTo(-21,-20);ctx.lineTo(21,-20);ctx.lineTo(21,4);
      ctx.lineTo(0,24);ctx.lineTo(-21,4);ctx.closePath();ctx.lineWidth=1.8;ctx.strokeStyle=gold;ctx.stroke();
      txt("Ⅱ",0,-2,21,paper,"Georgia,serif");
    } else {
      // A roulette wheel with an offset ball.
      ring(83,paper,1.1);ring(62,gold);ring(43,gold,1.5);ring(35,gold,.6);
      ctx.save();ctx.rotate(-.14);
      for(let i=0;i<37;i++) {
        const a=Math.PI*2/37;
        ctx.rotate(a);
        rule(0,62,0,83,paper,.65);
        if (i%2) {
          ctx.beginPath();ctx.arc(0,0,81,Math.PI/2+.017,Math.PI/2+a-.017);
          ctx.arc(0,0,64,Math.PI/2+a-.017,Math.PI/2+.017,true);
          ctx.fillStyle="#d59b685e";ctx.fill();
        }
      }
      ctx.restore();
      ctx.beginPath();ctx.arc(43,-30,5,0,Math.PI*2);ctx.fillStyle=paper;ctx.fill();
      txt("Ⅰ",0,1,30,paper,"Georgia,serif");
    }
    ctx.restore();
    txt(title.split("").join(" "),300,420,57,paper,serif,650);
    txt(s.complete?"完 读 藏 书 票":"阅 读 纪 念 卡",300,482,19,gold);
    rule(65,520,535,520,gold,.7);
    const cells=[["已读",s.read.length+" / "+keys.length+" "+unit],["阅读时长",fmt(s.total)],["互动",s.labs.length+" 处"]];
    cells.forEach(([label,v],i)=>{
      const x=136+164*i;
      txt(label,x,551,13,muted);
      txt(v,x,583,22,paper,serif,550,142);
      if(i<2)rule(x+82,545,x+82,590,gold,.5);
    });
    rule(65,614,535,614,gold,.7);
    const when=s.end && s.count && !s.partial ? "历时 "+s.count+" 天读完　·　"+s.end.replaceAll("-",".") :
      "阅读 "+s.dates.length+" 天　·　"+day().replaceAll("-",".");
    txt(when,300,648,16,muted);
    txt("挖矿小企鹅   @goupenguin",300,690,14,gold);
    return canvas.toDataURL("image/png");
  }
})();
