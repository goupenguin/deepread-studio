// A separate room with a shareable address. Leave the chosen book and light untouched.
(() => {
  "use strict";
  const door=document.getElementById("enterNassau");
  if(!door)return;
  const motion=matchMedia("(prefers-reduced-motion:reduce)");
  const here=()=>new URL(location.href).searchParams.get("room")==="sbf";
  const entry=()=>new URL("./nassau-room.js",door.baseURI);
  const sound=document.getElementById("audioToggle");
  let active;
  function exitAddress() {
    const url=new URL(location.href);
    url.searchParams.delete("room");
    history.replaceState(history.state,"",url);
  }
  function returnHome() {
    if(here()&&history.state?.nassauEntry)history.back();
    else {
      if(here())exitAddress();
      dismiss();
    }
  }
  function dismiss() {
    if(!active)return;
    const room=active;
    active=null;
    room.controller.abort();
    room.observer.disconnect();
    room.game?.destroy();
    room.dialog.close();
    room.dialog.remove();
    delete document.body.dataset.excursion;
    document.dispatchEvent(new CustomEvent("study-gallery",{detail:false}));
    door.focus({preventScroll:true});
  }
  async function enter(push) {
    if(active||document.body.classList.contains("is-unbinding")||document.querySelector("dialog[open]"))return;
    if(push&&!here()) {
      const url=new URL(location.href);url.searchParams.set("room","sbf");
      history.pushState({...history.state,nassauEntry:true},"",url);
    }
    const dialog=document.createElement("dialog");
    dialog.id="nassau";
    dialog.setAttribute("aria-labelledby","naTitle");
    dialog.innerHTML=`
      <div id="naSet">
        <picture><source media="(max-aspect-ratio: 1/1)" srcset="assets/study/nassau_tall.webp">
          <img id="naPhoto" src="assets/study/nassau.webp" alt="" fetchpriority="high" draggable="false"></picture>
        <canvas id="naHarbour" aria-hidden="true"></canvas>
        <i id="naGlow" aria-hidden="true"></i>
        <i id="naShade" aria-hidden="true"></i>
        <div class="na-mast"><span>SBF　·　NASSAU</span><h1 id="naTitle">第七版</h1></div>
        <button id="naLamp" aria-pressed="true" aria-label="拿骚台灯"></button>
        <button id="naScreens" aria-label="切换双屏显示" title="切换双屏显示"></button>
        <canvas id="naLeft" aria-hidden="true" width="512" height="576"></canvas>
        <canvas id="naRight" aria-hidden="true" width="512" height="576"></canvas>
        <div id="naMachines" aria-hidden="true"></div>
        <button id="naCradle" aria-label="牛顿摆，左右拖球再松手，方向键摆一颗，配合 Shift 摆两颗"></button>
        <canvas id="naFlaps" width="900" height="400" tabindex="0" role="button" aria-label="机械翻字器，点击或拨动铜柄"></canvas>
        <button id="naToken" aria-label="纪念章，轻点抛起，左右划动旋转"></button>
        <div id="naHints" aria-hidden="true">
          <span>点灯罩</span><span>切换双屏</span><span>拨动铜柄</span><span>拉开钢球再松手</span><span>轻抛或划动</span>
        </div>
      </div>
      <div class="na-rail">
        <button id="naBack" autofocus><span aria-hidden="true">←</span> 返回书房</button>
        <time id="naTime"></time>
        <button id="naSound" aria-label="书房声音"></button>
      </div>
      <div class="na-foot">
        <button id="naHelp" aria-pressed="false">玩法</button>
        <div role="status" id="naGuide">拿骚的夜晚</div>
        <button id="naReset">归位</button>
      </div>`;
    const get=id=>dialog.querySelector("#na"+id);
    const button=get("Sound");
    function sync() {
      button.innerHTML=sound.innerHTML;
      button.setAttribute("aria-pressed",sound.getAttribute("aria-pressed")||"false");
      button.disabled=sound.disabled;
    }
    const observer=new MutationObserver(sync);
    observer.observe(sound,{attributes:true,attributeFilter:["aria-pressed","disabled"],childList:true});
    const controller=new AbortController(),{signal}=controller;
    const room={controller,dialog,observer};
    active=room;
    sync();
    button.onclick=()=>sound.click();
    get("Back").onclick=returnHome;
    get("Help").onclick=()=>{
      const on=dialog.toggleAttribute("data-hints");
      get("Help").setAttribute("aria-pressed",String(on));
      get("Help").textContent=on?"收起":"玩法";
    };
    dialog.onkeydown=e=>e.stopPropagation();
    dialog.oncancel=e=>{e.preventDefault();returnHome();};
    dialog.onclose=()=>{if(active===room)returnHome();};
    document.body.append(dialog);
    document.body.dataset.excursion="nassau";
    dialog.showModal();
    document.dispatchEvent(new CustomEvent("study-gallery",{detail:true}));
    if(!motion.matches)dialog.animate([{opacity:0},{opacity:1}],{duration:320,easing:"ease-out"});
    try {
      const module=await import(entry().href);
      if(signal.aborted)return;
      room.game=module.mount(dialog,signal,motion);
    } catch(error){
      if(signal.aborted)return;
      console.warn("Nassau unavailable",error);
      get("Guide").textContent="道具没能载入，请重新进入";
      get("Reset").disabled=true;
    }
  }
  door.addEventListener("click",e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.button>0)return;
    e.preventDefault();enter(true);
  });
  const route=()=>here()?enter(false):dismiss();
  addEventListener("popstate",route);
  addEventListener("pageshow",e=>{if(e.persisted)route();});
  addEventListener("pagehide",dismiss);
  route();
})();
