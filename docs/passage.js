(() => {
  "use strict";
  const doc=document.documentElement;
  const reduce=matchMedia("(prefers-reduced-motion:reduce)");
  const here=new URL(location.href);
  const key="dr-transit:"+new URL(".",document.currentScript.src).pathname;
  function sitePage(link) {
    if (!link || link.hasAttribute("download") || (link.target && link.target!=="_self")) return;
    const url=new URL(link.href,location.href);
    if (url.origin!==here.origin || url.pathname===here.pathname ||
        !/\/(?:ep\d\d|index|bookshelf|offline)\.html$/.test(url.pathname)) return;
    return url;
  }
  function direction(from,to) {
    const home=url=>/\/(?:index\.html)?$/.test(url) && !/\/mizuhara\//.test(url);
    if (home(to)) return "home";
    if (home(from)) return "open";
    const ep=url=>Number(url.match(/\/ep(\d\d)\.html$/)?.[1]||0);
    return ep(to)===ep(from)?"fade":ep(to)>ep(from)?"next":"prev";
  }
  function setArrival(from) {
    doc.dataset.arrival=direction(from,here.pathname);
    if (doc.dataset.arrival==="home") {
      // The return snapshot should include the study. Do not capture its
      // initial opacity-zero fade as a solid black replacement for the reader.
      if (document.body?.dataset.scene) document.body.classList.add("is-developed");
    }
  }
  try {
    const saved=JSON.parse(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
    if (saved?.to===here.pathname && Date.now()-saved.time<15000 && !reduce.matches) {
      setArrival(saved.from);
      if (!("onpagereveal" in window) || !window.navigation) {
        doc.dataset.plainArrival="";
        setTimeout(()=>delete doc.dataset.plainArrival,260);
      }
    }
  } catch (_) {}
  // A destination may be ready to paint before the room photograph has
  // decoded or a saved chapter has its final layout. Retain the previous
  // view only while that work is pending, with a bounded failure path.
  let mounted = doc.readyState==="complete";
  document.addEventListener("DOMContentLoaded",()=>{mounted=true;},{once:true});
  function holdArrival(fx) {
    let ready;
    if (document.body?.dataset.scene) {
      if (document.querySelector(".scene-bg.is-shown")?.naturalWidth) return;
      ready="study-room-ready";
    } else {
      if (mounted || here.hash || !document.body?.dataset.epUrl) return;
      const ep = here.pathname.match(/\/(ep\d\d)\.html$/)?.[1];
      if (!ep) return;
      const prefix = here.pathname.includes("/mizuhara/") ? "b2-" : "";
      try {
        const saved = JSON.parse(localStorage.getItem(prefix+"mag-pos-"+ep) || localStorage.getItem(prefix+"mag-last-read-v2"));
        if (saved?.epKey!==ep || !(saved.pct>=1 && saved.pct<=92)) return;
      } catch (_) {return;}
      ready="DOMContentLoaded";
    }
    doc.dataset.resuming="";
    function release() {
      clearTimeout(timeout);
      window.removeEventListener(ready,release);
      delete doc.dataset.resuming;
    }
    const timeout=setTimeout(release,1400);
    window.addEventListener(ready,release,{once:true});
    fx.finished.then(release,release);
  }
  function observeTransition(event) {
    const fx=event.viewTransition;
    if (!fx) return;
    // A second navigation or a change to reduced motion can cancel the
    // snapshot. The browser still navigates, but rejects the ready promise.
    fx.ready.catch(error=>{
      if (!["AbortError","InvalidStateError","TimeoutError"].includes(error.name)) throw error;
    });
    if (reduce.matches) {fx.skipTransition();return;}
    return fx;
  }
  addEventListener("pagereveal",e=>{
    const fx=observeTransition(e);
    if (!fx) return;
    holdArrival(fx);
    const from=window.navigation?.activation?.from?.url;
    if (from) setArrival(new URL(from).pathname);
    // Let the native view transition handle the incoming frame only once.
    delete doc.dataset.plainArrival;
    fx.finished.finally(()=>delete doc.dataset.arrival).catch(()=>{});
  });
  addEventListener("pageswap",observeTransition);
  const warmed=new Set([...document.querySelectorAll('link[rel="prefetch"]')].map(l=>l.href));
  function warm(url){
    if (!url || document.hidden || warmed.size>9 || warmed.has(url.href) ||
        navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType||"") ||
        !/^https?:$/.test(url.protocol)) return;
    warmed.add(url.href);
    const link=document.createElement("link");
    link.rel="prefetch";link.href=url.href;link.fetchPriority="low";
    document.head.append(link);
  }
  for (const type of ["focusin","pointerover","pointerdown"]) document.addEventListener(type,e=>{
    if(e.target instanceof Element) warm(sitePage(e.target.closest("a[href]")));
  },{passive:true});
  function remember(href){
    const url=new URL(href,location.href);
    if (url.origin!==location.origin) return;
    try {sessionStorage.setItem(key,JSON.stringify({from:here.pathname,to:url.pathname,time:Date.now()}));} catch (_) {}
    warm(url);
  }
  window.StudyPassage={remember};
  document.addEventListener("click",e=>{
    if (e.button!==0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.defaultPrevented) return;
    const url=sitePage(e.target.closest("a[href]"));
    if (!url) return;
    remember(url.href);
    if (!document.body.dataset.scene) document.dispatchEvent(new CustomEvent("desk-sound",{detail:{type:"page",rate:1.18}}));
  },true);
  const idle=window.requestIdleCallback || (fn=>setTimeout(fn,700));
  idle(()=>{
    if (document.body.dataset.scene) {
      warm(sitePage(document.getElementById("shelfAction")));
      return;
    }
    const scope=document.querySelector(".mobile-bottom-bar");
    const link=scope?.querySelector("a.primary[href]") || document.querySelector("a.episode-card[href]");
    warm(sitePage(link));
    const study=document.querySelector('a[href="../index.html"],a.mb-study-btn[href],a[href="index.html"][aria-label*=书房]');
    warm(sitePage(study));
  },{timeout:2000});
})();
