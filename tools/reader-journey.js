/* Keep a lookup separate from the reader's place. Quotes never go in a URL. */
(() => {
  "use strict";
  const A = window.ReaderAnchor;
  const key = "deepread-lookup:" + new URL(".", location.href).pathname;
  const page = location.pathname.split("/").pop() || "index.html";
  const allowed = /^(?:ep\d{2}|index|bookshelf)\.html(?:#[\w-]+)?$/;
  const activeBook = document.body.getAttribute("data-stat-key")?.startsWith("b2_") ? "b2" : "b1";
  const chapter = name => /^ep\d{2}\.html$/.test(name);
  let pending = null;
  try {
    const record = JSON.parse(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
    if (record && allowed.test(record.to) && record.to.split("#")[0] === page &&
        Date.now() - record.time < 120000) pending = record;
  } catch (_) {}
  let origin = null, restoring = Boolean(pending), bar, serial = 0;
  const here = () => ({
    page, y:window.scrollY, width:innerWidth, height:document.documentElement.scrollHeight, anchor:A.here(),
    tab:activeTab()
  });
  function activeTab() {
    const box = [...document.querySelectorAll("figure.exhibit")].find(el => {
      const r = el.getBoundingClientRect();
      return r.top <= innerHeight / 2 && r.bottom >= 75;
    });
    return box?.querySelector('[aria-selected="true"]')?.id || "";
  }
  function chooseTab(id) {
    const button = id && document.getElementById(id);
    if (button?.matches?.('figure.exhibit [role="tab"]') && button.getAttribute("aria-selected") !== "true") {
      button.click();
    }
  }
  function closeBar() {
    if (bar) bar.remove();
    bar = null;
  }
  function remember() {
    origin = null;
    closeBar();
    window.dispatchEvent(new Event("reader-keep-place"));
  }
  function showReturn(found) {
    closeBar();
    bar = document.createElement("div");
    bar.className = "reader-return";
    bar.setAttribute("role","region");
    bar.setAttribute("aria-label","查阅原文");
    const back = document.createElement("button"), keep = document.createElement("button");
    back.type = keep.type = "button";
    if (!found) {
      const msg = document.createElement("span");
      msg.textContent = "未找到原句，已打开所在章节";
      bar.append(msg);
    }
    back.textContent = chapter(origin.page) ? "← 回到刚才读的地方" : "← 回到目录";
    keep.textContent = "从这里继续";
    back.onclick = () => navigate({to:origin.page, back:origin}, true);
    keep.onclick = remember;
    bar.append(back,keep);
    document.body.append(bar);
  }
  function jump(r) {
    const hash = r.to.includes("#") ? "#" + r.to.split("#")[1] : "";
    if (r.back) {
      chooseTab(r.back.tab);
      const matched = r.back.anchor && A.jump(r.back.anchor, "", "");
      if (!matched || (r.back.width === innerWidth && r.back.height === document.documentElement.scrollHeight &&
          Math.abs(window.scrollY - r.back.y) < 96)) {
        window.scrollTo({top:r.back.y || 0, behavior:"instant"});
      }
      return true;
    }
    chooseTab(r.tab);
    const text = r.text || "";
    if (r.anchor && A.jump(r.anchor, "", hash)) return true;
    if (text && A.jump(null, text, hash)) return true;
    // A secondary tab in the evidence comparison may hold the only match.
    if (text) {
      const hidden = [...document.querySelectorAll("figure.exhibit [role=tabpanel][hidden]")].find(p =>
        p.textContent.toLowerCase().replace(/\s+/g,"").includes(text.toLowerCase().replace(/\s+/g,"")));
      if (hidden) {
        chooseTab(hidden.getAttribute("aria-labelledby"));
        if (A.jump(null, text, hash)) return true;
      }
    }
    if (hash && A.jump(null,"",hash)) return !text;
    window.scrollTo({top:0, behavior:"instant"});
    return !text;
  }
  function position(r) {
    const id = ++serial;
    closeBar();
    restoring = true;
    origin = r.back ? null : r.origin;
    const apply = () => {
      if (serial !== id) return;
      const found = jump(r);
      if (origin) showReturn(found);
      restoring = false;
      if (r.back) window.dispatchEvent(new Event("reader-keep-place"));
    };
    // Other scripts populate exhibits and labs during DOMContentLoaded.
    requestAnimationFrame(() => requestAnimationFrame(apply));
  }
  function navigate(r, replace) {
    if (!allowed.test(r.to)) return false;
    document.querySelector("#sidebar.open #sidebarClose")?.click();
    if (r.to.split("#")[0] === page) position(r);
    else {
      try {sessionStorage.setItem(key, JSON.stringify({...r, time:Date.now()}));}
      catch (_) { /* Readers with storage disabled can still follow the section link. */ }
      if (replace) location.replace(r.to);
      else location.assign(r.to);
    }
    return true;
  }
  function open(to, text, anchor, tab) {
    // Remember the original reading position across consecutive lookups.
    return navigate({to, text:String(text || "").slice(0,650), anchor, tab, origin:origin || here()}, false);
  }
  function init() {
    if (pending) position(pending);
    window.addEventListener("pageshow", e => {
      if (e.persisted && restoring) restoring = false;
    });
  }
  window.DeepReadJourney = Object.freeze({open, init, activeTab, activeBook,
    looking:() => Boolean(origin || restoring), pending:() => Boolean(pending)});
})();
