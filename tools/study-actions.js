(() => {
  "use strict";
  const file=document.getElementById("caseFile");
  const open=document.getElementById("openCaseFile");
  const close=document.getElementById("closeCase");
  let handle=open;
  for (const trigger of [open,document.getElementById("deskPull")]) {
    trigger.addEventListener("click",()=>{
      if (file.open) return;
      handle=trigger;
      file.showModal();
      document.dispatchEvent(new CustomEvent("desk-sound",{detail:{type:"page",rate:.83}}));
      file.scrollTop=0;
    });
  }
  close.addEventListener("click",()=>file.close());
  file.addEventListener("click",e=>{if(e.target===file)file.close()});
  file.addEventListener("close",()=>handle.focus({preventScroll:true}));
  const button=document.getElementById("audioToggle"), cue=document.getElementById("listenCue");
  const cueHome=cue.parentElement;
  let shown=false, timer;
  try {shown=!!sessionStorage.getItem("dr-sound-hint");} catch (_) {}
  function dismiss() {
    clearTimeout(timer);
    cue.hidden=true;
    if (cue.parentElement!==cueHome) cueHome.append(cue);
    shown=true;
    try {sessionStorage.setItem("dr-sound-hint","seen");} catch (_) {}
  }
  function suggest(){
    if (document.getElementById("caseFile").open) return;
    if (shown || button.disabled || button.getAttribute("aria-pressed")==="true") return;
    dismiss();
    cue.hidden=false;
    // A modal's background is inert. Keep this one invitation reachable if
    // the very first gesture was to pick up the cards.
    requestAnimationFrame(()=>{
      const cards=document.querySelector("#squeezeTable[open]");
      if (!cue.hidden && cards) cards.append(cue);
    });
    timer=setTimeout(dismiss,3000);
  }
  cue.onclick=()=>{if(button.getAttribute("aria-pressed")!=="true")button.click();};
  button.addEventListener("click",dismiss);
  document.getElementById("squeezeTable")?.addEventListener("close",()=>{
    if (!cue.hidden) dismiss();
  });
  document.addEventListener("click",e=>{
    if (e.target.closest(".room-hotspot,.locker-toy,#hsDice,#hsBall,#hsPhone,#hsLockerLamp,#deskCards,#deskWheel,#lockerCoin,#lockerCards")) suggest();
  },true);
  document.addEventListener("study-toy-discovery",suggest);
  // Bring the actual desk under the hand. Match the place the cards came
  // from and ease back to the same books when the reader puts them down.
  const stage=document.getElementById("stageWorld");
  const table=document.getElementById("squeezeTable");
  let returnTimer;
  function placeHand(){
    if (!table?.open) return;
    const deck=document.querySelector(document.body.dataset.scene==="locker"?"#lockerCards":"#deskCards");
    if (!deck) return;
    const box=table.querySelector(".squeeze-wrap").getBoundingClientRect();
    if (!box.height) return;
    const scale=innerWidth<680 ? 2.08 : 1.6;
    const dx=deck.offsetLeft-stage.offsetWidth/2;
    const dy=deck.offsetTop-stage.offsetHeight/2;
    const target=Math.min(innerHeight*.78,box.y+box.height*.57);
    const x=innerWidth*.5-stage.offsetLeft-dx*scale;
    const y=target-stage.offsetTop-dy*scale;
    stage.style.setProperty("--peek-x",x+"px");
    stage.style.setProperty("--peek-y",y+"px");
    stage.style.setProperty("--peek-scale",scale);
    clearTimeout(returnTimer);
    stage.classList.remove("is-returning");
    document.body.classList.add("is-hand-view");
  }
  table?.addEventListener("close",()=>{
    // A quick reopen can precede the previous hand's queued close event.
    if (table.open) return;
    stage.classList.add("is-returning");
    document.body.classList.remove("is-hand-view");
    returnTimer=setTimeout(()=>stage.classList.remove("is-returning"),500);
  });
  document.addEventListener("study-toy-discovery",event=>{
    if (["cards","lockerCards"].includes(event.detail?.toy)) placeHand();
  });
  addEventListener("resize",placeHand,{passive:true});
  // A single short tap per physical contact. Respect silent/unsupported devices.
  const reduce=matchMedia("(prefers-reduced-motion:reduce)");
  let lastImpact=-Infinity;
  document.addEventListener("study-contact",e=>{
    if (!navigator.vibrate || reduce.matches || document.hidden ||
        navigator.userActivation?.hasBeenActive===false || performance.now()-lastImpact<140) return;
    lastImpact=performance.now();
    try {navigator.vibrate(({dice:12,coin:10,glove:14,corner:8})[e.detail]||8);} catch (_) {}
  });
})();
