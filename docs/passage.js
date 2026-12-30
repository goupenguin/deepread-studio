(() => {
  "use strict";
  const doc=document.documentElement;
  const reduce=matchMedia("(prefers-reduced-motion:reduce)");
  const here=new URL(location.href);
  const base=new URL(".",document.currentScript.src);
  const key="dr-transit:"+base.pathname;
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
  function readArrival() {
    let saved;
    try {
      saved=JSON.parse(sessionStorage.getItem(key));
      sessionStorage.removeItem(key);
    } catch (_) {return;}
    if (saved?.to===here.pathname && Date.now()-saved.time<15000 && !reduce.matches) {
      setArrival(saved.from);
      if (!("onpagereveal" in window) || !window.navigation) {
        doc.dataset.plainArrival="";
        setTimeout(()=>delete doc.dataset.plainArrival,260);
      }
    }
  }
  // A prerender has a snapshot of the old tab's session storage. The
  // current handoff becomes available when the new page is activated.
  if (document.prerendering) document.addEventListener("prerenderingchange",readArrival,{once:true});
  else readArrival();
  // A destination may be ready to paint before the room photograph has
  // decoded or a saved chapter has its final layout. Retain the previous
  // view only while that work is pending, with a bounded failure path.
  let mounted = doc.readyState==="complete";
  document.addEventListener("DOMContentLoaded",()=>{mounted=true;},{once:true});
  function needsPosition() {
    if (here.hash || window.DeepReadJourney?.positioning?.()) return true;
    if (mounted) return false;
    const ep=here.pathname.match(/\/(ep\d\d)\.html$/)?.[1];
    if (!ep) return false;
    try {
      // The deferred journey script may not have consumed a return request
      // yet. A plain turn to an unread chapter should paint immediately.
      if (sessionStorage.getItem("deepread-lookup:"+new URL(".",here).pathname)) return true;
      const prefix=here.pathname.includes("/mizuhara/") ? "b2-" : "";
      const saved=JSON.parse(localStorage.getItem(prefix+"mag-pos-"+ep) || localStorage.getItem(prefix+"mag-last-read-v2"));
      return saved?.epKey===ep && saved.pct>=1 && saved.pct<=92;
    } catch (_) {return false;}
  }
  function holdArrival(fx) {
    const study=!!document.body?.dataset.scene;
    if (study) {
      if (document.querySelector(".scene-bg.is-shown")?.naturalWidth) return;
    } else if (!document.body?.dataset.epUrl || !needsPosition()) return;

    // The first volume defers its reader scripts. On a slow connection the
    // browser can reveal a chapter before the browser fragment, the quote or
    // the return position has been applied. Keep the previous frame until
    // the reader has finished positioning, even when there is no saved place.
    const ready=study ? "study-room-ready" : "DOMContentLoaded";
    function release() {
      clearTimeout(timeout);
      window.removeEventListener(ready,onReady);
      window.removeEventListener("reader-positioned",release);
      delete doc.dataset.resuming;
    }
    function onReady() {
      if (!study && window.DeepReadJourney?.positioning?.()) {
        window.addEventListener("reader-positioned",release,{once:true});
      } else if (!study && here.hash) {
        // Native fragment scrolling follows the document's load handlers.
        requestAnimationFrame(()=>requestAnimationFrame(release));
      } else release();
    }
    doc.dataset.resuming="";
    const timeout=setTimeout(()=>{
      // Even if the reader scripts stall, a heading in the static HTML
      // is a better fallback than the chapter title. Full lookup can follow.
      if (!study && here.hash && !scrollY) {
        document.getElementById(here.hash.slice(1))?.scrollIntoView({behavior:"instant"});
      }
      release();
    },1400);
    if (!study && mounted) onReady();
    else window.addEventListener(ready,onReady,{once:true});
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
    if (!url || document.prerendering || document.hidden || warmed.size>9 || warmed.has(url.href) ||
        navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType||"") ||
        !/^https?:$/.test(url.protocol)) return;
    warmed.add(url.href);
    const link=document.createElement("link");
    link.rel="prefetch";link.href=url.href;link.fetchPriority="low";
    document.head.append(link);
  }
  // One same-site destination at a time. Use the cover turn to lay out the
  // contents, or the reader's pause on a chapter link to typeset an unread
  // chapter. Never delay a click, predict a private lookup or load a chain.
  let candidate, intent, expiry;
  function cancel() {
    clearTimeout(intent);
    clearTimeout(expiry);
    candidate?.remove();
    candidate=null;
  }
  function prepare(href, contents=false) {
    if (document.hidden || document.prerendering || navigator.onLine===false ||
        navigator.connection?.saveData || /(?:2|3)g/.test(navigator.connection?.effectiveType||"") ||
        navigator.deviceMemory<=4 || !window.HTMLScriptElement?.supports?.("speculationrules")) return;
    const url=new URL(href,here);
    if (!/^https?:$/.test(url.protocol) || url.origin!==base.origin || url.search || url.hash ||
        !url.pathname.startsWith(base.pathname)) return;
    const path=url.pathname.slice(base.pathname.length);
    if (contents) {
      if (!document.body.dataset.scene || !["bookshelf.html","mizuhara/index.html"].includes(path)) return;
    } else {
      const ep=path.match(/^(mizuhara\/)?(ep\d\d)\.html$/);
      if (!ep || new URL(".",url).pathname!==new URL(".",here).pathname) return;
      try {
        const prefix=ep[1]?"b2-":"";
        if (localStorage.getItem(prefix+"mag-pos-"+ep[2]) ||
            JSON.parse(localStorage.getItem(prefix+"mag-last-read-v2"))?.epKey===ep[2]) return;
      } catch (_) {return;}
    }
    cancel();
    try {
      candidate=document.createElement("script");
      candidate.type="speculationrules";
      candidate.textContent=JSON.stringify({prerender:[{urls:[url.href],eagerness:"immediate"}]});
      document.head.append(candidate);
      expiry=setTimeout(cancel,8000);
    } catch (_) {cancel();}
  }
  const within=(link,other)=>other instanceof Node && link.contains(other);
  const choice="a#heroPrimaryCta,a.episode-card,a.hero-cta,a.footer-btn.primary,a.mb-btn.primary";
  for (const type of ["focusin","pointerover","pointerdown"]) document.addEventListener(type,e=>{
    if (!(e.target instanceof Element)) return;
    const link=e.target.closest("a[href]");
    const url=sitePage(link);
    warm(url);
    if (!url || !link.matches(choice) || e.pointerType==="touch" || type==="pointerdown" ||
        within(link,e.relatedTarget)) return;
    clearTimeout(intent);
    intent=setTimeout(()=>prepare(url.href),110);
  },{passive:true});
  for (const type of ["focusout","pointerout"]) document.addEventListener(type,e=>{
    const link=e.target instanceof Element && e.target.closest(choice);
    if (link && !within(link,e.relatedTarget)) cancel();
  },{passive:true});
  window.addEventListener("pagehide",cancel);
  // A clock heartbeat from a different tab does not change the reader.
  window.addEventListener("storage",e=>{
    if (e.key===null || /^(?:(?:b2-)?mag-(?!stat-clock-lock|diary-v1)|dr-study-(?:scene|light)$)/.test(e.key)) cancel();
  });
  window.addEventListener("mag-theme-change",cancel);
  function remember(href){
    const url=new URL(href,location.href);
    if (url.origin!==location.origin) return;
    try {sessionStorage.setItem(key,JSON.stringify({from:here.pathname,to:url.pathname,time:Date.now()}));} catch (_) {}
    warm(url);
  }
  window.StudyPassage={remember,prepare,cancel};
  document.addEventListener("click",e=>{
    if (e.button!==0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.defaultPrevented) return;
    const url=sitePage(e.target.closest("a[href]"));
    if (!url) return;
    remember(url.href);
    if (!document.body.dataset.scene) {
      document.dispatchEvent(new CustomEvent("desk-sound",{detail:{type:"page",rate:1.18,to:url.pathname}}));
    }
  },true);
  const idle=window.requestIdleCallback || (fn=>setTimeout(fn,700));
  function warmLinks() {
    if (document.body.dataset.scene) {
      warm(sitePage(document.getElementById("shelfAction")));
      return;
    }
    const scope=document.querySelector(".mobile-bottom-bar");
    const link=scope?.querySelector("a.primary[href]") || document.querySelector("a.episode-card[href]");
    warm(sitePage(link));
    const study=document.querySelector('a[href="../index.html"],a.mb-study-btn[href],a[href="index.html"][aria-label*=书房]');
    warm(sitePage(study));
  }
  const scheduleWarm=()=>idle(warmLinks,{timeout:2000});
  if (document.prerendering) document.addEventListener("prerenderingchange",scheduleWarm,{once:true});
  else scheduleWarm();
})();
