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
  function readLookup() {
    try {
      const record = JSON.parse(sessionStorage.getItem(key));
      sessionStorage.removeItem(key);
      if (record && allowed.test(record.to) && record.to.split("#")[0] === page &&
          Date.now() - record.time < 120000) pending = record;
    } catch (_) {}
  }
  const prepared=document.prerendering;
  if (!prepared) readLookup();
  let origin = null, restoring = Boolean(pending), bar, serial = 0;
  // A long diagram or lab can occupy the whole viewport without a line
  // of searchable prose. Keep the position within that object on reflow.
  function place() {
    const {scrollHeight:height, clientHeight} = document.documentElement;
    const point = {y:scrollY, width:innerWidth, height, range:height-clientHeight, anchor:A.here(), tab:activeTab()};
    const body = document.getElementById("articleBody");
    if (!point.anchor && body) {
      const line = clientHeight * .28;
      for (const [index, node] of Array.from(body.children).entries()) {
        const box = node.getBoundingClientRect();
        if (box.top > line) break;
        if (box.bottom <= line || !box.height) continue;
        point.block = {index, id:node.id, tag:node.tagName, fraction:(line-box.top)/box.height};
        break;
      }
    }
    return point;
  }
  function restore(point) {
    chooseTab(point.tab);
    const root = document.documentElement;
    const y = point.y ?? point.scrollTop;
    const match = point.anchor && A.jump(point.anchor, "", "");
    const same = point.width === innerWidth && point.height === root.scrollHeight;
    if (match && !(same && Math.abs(scrollY-y)<96)) return;
    let target = y;
    if (!same) {
      const block = point.block;
      const body = document.getElementById("articleBody");
      const node = block && body && (block.id ? document.getElementById(block.id) : body.children[block.index]);
      const range = root.scrollHeight - root.clientHeight;
      if (node && node.parentElement === body && node.tagName === block.tag && node.offsetHeight &&
          Number.isFinite(block.fraction) && block.fraction>=0 && block.fraction<=1) {
        const box = node.getBoundingClientRect();
        target = scrollY + box.top + block.fraction * box.height - .28 * root.clientHeight;
      } else if (point.range > 0 && Number.isFinite(y)) {
        target = y / point.range * range;
      } else if (Number.isFinite(point.pct) && (!Number.isFinite(y) || Math.abs(y-range*point.pct/100) > range*.01)) {
        // Older bookmarks stored a rounded percentage but no scroll range.
        target = range * point.pct/100;
      }
    }
    if (Number.isFinite(target)) window.scrollTo({top:target,behavior:"instant"});
  }
  const here = () => ({page,...place()});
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
  // Keep the return button on reload or history traversal. Save only the
  // original page and geometry in this entry, never quotes or search terms.
  function returnPoint(point) {
    if (!point || typeof point.page !== "string" || !allowed.test(point.page) || !Number.isFinite(point.y)) return null;
    const {page, y, width, height, range, tab, block} = point;
    return {page, y, width, height, range, tab,
      ...(block ? {block:{index:block.index, id:block.id, tag:block.tag, fraction:block.fraction}} : {})};
  }
  function setOrigin(next) {
    origin = next;
    try {
      if (!next && !history.state?.deepReadReturn) return;
      const state = {...history.state};
      if (next) state.deepReadReturn = returnPoint(next);
      else delete state.deepReadReturn;
      history.replaceState(state, "");
    } catch (_) {}
  }
  function remember() {
    setOrigin(null);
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
      restore(r.back);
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
    setOrigin(r.back ? null : r.origin);
    const apply = () => {
      if (serial !== id) return;
      const found = jump(r);
      if (origin) showReturn(found);
      restoring = false;
      window.dispatchEvent(new Event("reader-positioned"));
      if (r.back) window.dispatchEvent(new Event("reader-keep-place"));
    };
    // Other scripts populate exhibits and labs during DOMContentLoaded.
    requestAnimationFrame(() => requestAnimationFrame(apply));
  }
  function navigate(r, replace) {
    if (!allowed.test(r.to)) return false;
    window.StudyPassage?.cancel?.();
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
    function start() {
      if (prepared) readLookup();
      if (pending) position(pending);
      else {
        const saved = returnPoint(history.state?.deepReadReturn);
        if (saved) {
          origin = saved;
          showReturn(true);
        }
      }
    }
    if (document.prerendering) document.addEventListener("prerenderingchange",start,{once:true});
    else start();
    window.addEventListener("pageshow", e => {
      if (e.persisted && restoring) restoring = false;
    });
  }
  window.DeepReadJourney = Object.freeze({open, init, activeTab, activeBook, place, restore,
    looking:() => Boolean(origin || restoring), pending:() => Boolean(pending), positioning:() => restoring});
})();
