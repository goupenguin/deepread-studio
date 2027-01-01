/* Editorial Reading Platform Runtime: Search, Progress, Bookmarks, War Room & 12 Experiments */
(function () {
  "use strict";

  var FX_USD_PER_JPY = 1 / 80;
  var FX_CNY_PER_JPY = 6.8 / 80;
  var STORAGE_READ = "b2-mag-read-eps-v1";
  var STORAGE_BM = "b2-mag-bookmarks-v1";
  var STORAGE_LAST = "b2-mag-last-read-v2";

  function fmt(n, digits) {
    var d = digits === undefined ? 2 : digits;
    return Number(n.toFixed(d)).toString();
  }

  function escHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function triFromOku(oku) {
    var sign = oku < 0 ? "-" : "";
    var abs = Math.abs(oku);
    var usdWan = abs * 10000 * FX_USD_PER_JPY;
    var cnyOku = abs * FX_CNY_PER_JPY;
    var usdStr = usdWan >= 10000 ? fmt(usdWan / 10000, 3) + "亿美元" : fmt(usdWan, 1) + "万美元";
    var cnyStr = cnyOku >= 1 ? fmt(cnyOku, 2) + "亿人民币" : fmt(cnyOku * 10000, 0) + "万人民币";
    return sign + fmt(abs, 1) + "亿日元（=" + sign + usdStr + "=" + sign + cnyStr + "）";
  }

  function triFromWan(wan) {
    var usd = wan * 10000 * FX_USD_PER_JPY;
    var cnyWan = wan * FX_CNY_PER_JPY;
    var usdStr = usd >= 10000 ? fmt(usd / 10000, 2) + "万美元" : fmt(usd, 0) + "美元";
    return fmt(wan, 0) + "万日元（=" + usdStr + "=" + fmt(cnyWan, 1) + "万人民币）";
  }

  function copyText(text, onDone) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      if (onDone) onDone();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (onDone) onDone();
      }).catch(fallback);
    } else {
      fallback();
    }
  }

  function themeColors() {
    var t = document.documentElement.getAttribute("data-theme") || "dark";
    var isDark = t === "dark" || t === "oled";
    return {
      grid: isDark ? "rgba(240,230,212,0.10)" : "rgba(31,28,24,0.10)",
      zero: isDark ? "rgba(240,230,212,0.28)" : "rgba(31,28,24,0.32)",
      text: isDark ? "#d5c7b0" : (t === "sepia" ? "#6d5f4d" : "#5e574e"),
      accent: isDark ? "#d7b27a" : (t === "sepia" ? "#9f2f22" : "#b33a2b"),
      amber: isDark ? "#e0b15a" : "#b45309",
      emerald: isDark ? "#7dbea2" : "#15803d",
      blue: isDark ? "#8eb4d8" : "#1d4ed8",
      purple: isDark ? "#c4a4de" : "#7e22ce"
    };
  }

  function prepCanvas(canvas) {
    var dpr = window.devicePixelRatio || 1;
    var w = Math.max(260, canvas.clientWidth || 620);
    var h = Math.max(180, canvas.clientHeight || 220);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx: ctx, w: w, h: h };
  }

  var redrawCallbacks = [];
  window.addEventListener("mag-theme-change", function () {
    redrawCallbacks.forEach(function (fn) { fn(); });
  });
  window.addEventListener("resize", function () {
    redrawCallbacks.forEach(function (fn) { fn(); });
  });

  /* =========================================================
   * GLOBAL SHELL: Collapsible Sidebar, Mobile Auto-Hide Bars,
   * Right Section Rail Scrollspy, Scroll Progress, Lightbox
   * ========================================================= */
  function initShell() {
    var root = document.documentElement;
    var bar = document.getElementById("progressBar");
    var pctEl = document.getElementById("desktopPct");
    var sidebar = document.getElementById("sidebar");
    var backdrop = document.getElementById("sidebarBackdrop");
    var deskToggle = document.getElementById("desktopSidebarToggle");
    var deskLbl = document.getElementById("desktopSidebarLabel");

    function syncDesktopSidebarLabel() {
      var collapsed = root.classList.contains("sidebar-collapsed");
      if (deskLbl) deskLbl.textContent = collapsed ? "展开目录" : "收起目录";
    }
    if (deskToggle) {
      deskToggle.addEventListener("click", function () {
        var nowCollapsed = root.classList.toggle("sidebar-collapsed");
        try { localStorage.setItem("b2-mag-sidebar-collapsed", nowCollapsed ? "1" : "0"); } catch (e) {}
        syncDesktopSidebarLabel();
        setTimeout(function () {
          redrawCallbacks.forEach(function (fn) { fn(); });
        }, 250);
      });
    }
    syncDesktopSidebarLabel();

    function openMobileSidebar() {
      if (sidebar) sidebar.classList.add("open");
      if (backdrop) backdrop.classList.add("open");
    }
    function closeSidebar() {
      if (sidebar) sidebar.classList.remove("open");
      if (backdrop) backdrop.classList.remove("open");
    }
    var menuBtn = document.getElementById("menuToggle");
    var mbMenuBtn = document.getElementById("mobileBottomMenu");
    var closeBtn = document.getElementById("sidebarClose");
    if (menuBtn) menuBtn.addEventListener("click", openMobileSidebar);
    if (mbMenuBtn) mbMenuBtn.addEventListener("click", openMobileSidebar);
    if (closeBtn) closeBtn.addEventListener("click", closeSidebar);
    if (backdrop) backdrop.addEventListener("click", closeSidebar);
    if (sidebar) {
      sidebar.querySelectorAll("a").forEach(function (a) {
        a.addEventListener("click", closeSidebar);
      });
    }

    // Mobile auto-hide top & bottom bars when reading downward
    var mobileBar = document.getElementById("mobileBar");
    var mobileBottom = document.getElementById("mobileBottomBar");
    var lastY = window.scrollY || 0;
    var navHidden = false;
    function setMobileBarsHidden(hide) {
      navHidden = hide;
      if (mobileBar) mobileBar.classList.toggle("nav-hidden", hide);
      if (mobileBottom) mobileBottom.classList.toggle("nav-hidden", hide);
    }
    window.addEventListener("scroll", function () {
      if (window.innerWidth > 1024) return;
      var y = window.scrollY || 0;
      var delta = y - lastY;
      if (y < 64) {
        if (navHidden) setMobileBarsHidden(false);
      } else if (delta > 14 && !navHidden) {
        setMobileBarsHidden(true);
      } else if (delta < -14 && navHidden) {
        setMobileBarsHidden(false);
      }
      lastY = y;
    }, { passive: true });

    // Tap article body on mobile to toggle reading bars like Kindle/WeRead
    var articleBody = document.getElementById("articleBody");
    if (articleBody) {
      articleBody.addEventListener("click", function (e) {
        if (window.innerWidth > 1024) return;
        if (e.target.closest("a, button, input, select, .entity-ref, .tri-amt, .sandbox-card, figure")) return;
        var sel = window.getSelection ? window.getSelection().toString() : "";
        if (sel && sel.trim().length > 0) return;
        setMobileBarsHidden(!navHidden);
      });
    }

    // Ambient Right Section Rail Scrollspy
    var railLinks = Array.prototype.slice.call(document.querySelectorAll(".rail-link[data-rail-target]"));
    if (railLinks.length) {
      var headings = railLinks.map(function (a) {
        return document.getElementById(a.getAttribute("data-rail-target"));
      }).filter(Boolean);

      function updateRail() {
        var curId = headings[0] ? headings[0].id : "";
        var y = (window.scrollY || 0) + 120;
        for (var i = 0; i < headings.length; i++) {
          if (headings[i].offsetTop <= y) curId = headings[i].id;
        }
        railLinks.forEach(function (a) {
          a.classList.toggle("active", a.getAttribute("data-rail-target") === curId);
        });
      }
      window.addEventListener("scroll", updateRail, { passive: true });
      updateRail();
    }

    // Lightbox
    var lb = document.getElementById("lightbox");
    var lbImg = document.getElementById("lightboxImg");
    var lbCap = document.getElementById("lightboxCaption");
    var lbClose = document.getElementById("lightboxClose");

    function openLightbox(src, caption) {
      if (!lb) return;
      lbImg.src = src;
      lbImg.alt = caption || "";
      lbCap.textContent = caption || "";
      lb.classList.add("open");
      lb.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    }
    function closeLightbox() {
      if (!lb) return;
      lb.classList.remove("open");
      lb.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }
    document.querySelectorAll(".figure-trigger").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openLightbox(btn.getAttribute("data-lightbox-src"), btn.getAttribute("data-lightbox-caption"));
      });
    });
    if (lbClose) lbClose.addEventListener("click", closeLightbox);
    if (lb) lb.addEventListener("click", function (e) {
      if (e.target === lb) closeLightbox();
    });

    function updateProgress() {
      var doc = document.documentElement;
      var scrollTop = doc.scrollTop || document.body.scrollTop;
      var maxScroll = doc.scrollHeight - doc.clientHeight;
      var pct = maxScroll > 0 ? Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100)) : 0;
      if (bar) bar.style.width = pct.toFixed(2) + "%";
      if (pctEl && document.body.getAttribute("data-page") === "episode") {
        const r = Math.round(pct);
        pctEl.textContent = r ? r + "%" : "";
        pctEl.classList.toggle("is-zero", !r);
      }
      return pct;
    }
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    updateProgress();

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeLightbox();
        closeSidebar();
      }
    });
  }

  /* =========================================================
   * Aa READING COMFORT PANEL (Theme, Font, Size, Line-Height, Currency)
   * ========================================================= */
  var onCurrencyUpdated = null;

  function initAaPanel() {
    var root = document.documentElement;
    var panel = document.getElementById("aaPanel");
    var backdrop = document.getElementById("aaBackdrop");
    var closeBtn = document.getElementById("aaClose");

    function syncActiveStates() {
      var curTheme = root.getAttribute("data-theme") || "dark";
      var curFont = root.getAttribute("data-font") || "serif";
      var curSize = root.getAttribute("data-size") || "17";
      var curLh = root.getAttribute("data-lh") || "1.88";
      var curCurrency = root.getAttribute("data-currency") || "USD";

      document.querySelectorAll("[data-set-theme]").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-set-theme") === curTheme);
      });
      document.querySelectorAll("[data-set-font]").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-set-font") === curFont);
      });
      document.querySelectorAll("[data-set-size]").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-set-size") === curSize);
      });
      document.querySelectorAll("[data-set-lh]").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-set-lh") === curLh);
      });
      document.querySelectorAll("[data-set-currency]").forEach(function (b) {
        const active = b.dataset.setCurrency === curCurrency;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed",String(active));
      });
    }

    function setCurrency(nextCur) {
      root.setAttribute("data-currency", nextCur);
      try { localStorage.setItem("b2-mag-currency", nextCur); } catch (e) {}
      syncActiveStates();
      if (onCurrencyUpdated) onCurrencyUpdated(nextCur);
    }

    function openAa() {
      syncActiveStates();
      if (panel) { panel.classList.add("open"); panel.setAttribute("aria-hidden", "false"); }
      if (backdrop) { backdrop.classList.add("open"); backdrop.setAttribute("aria-hidden", "false"); }
    }
    function closeAa() {
      if (panel) { panel.classList.remove("open"); panel.setAttribute("aria-hidden", "true"); }
      if (backdrop) { backdrop.classList.remove("open"); backdrop.setAttribute("aria-hidden", "true"); }
    }

    document.querySelectorAll("[data-open-aa]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (panel && panel.classList.contains("open")) closeAa(); else openAa();
      });
    });
    if (closeBtn) closeBtn.addEventListener("click", closeAa);
    if (backdrop) backdrop.addEventListener("click", closeAa);

    document.querySelectorAll("[data-set-theme]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var next = btn.getAttribute("data-set-theme");
        root.setAttribute("data-theme", next);
        try {
          localStorage.setItem("b2-mag-theme", next);
          localStorage.setItem("b2-mag-theme-gen", "night");
        } catch (e) {}
        syncActiveStates();
        window.dispatchEvent(new CustomEvent("mag-theme-change", { detail: { theme: next } }));
      });
    });

    document.querySelectorAll("[data-set-font]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var next = btn.getAttribute("data-set-font");
        root.setAttribute("data-font", next);
        try { localStorage.setItem("b2-mag-font", next); } catch (e) {}
        syncActiveStates();
      });
    });

    document.querySelectorAll("[data-set-size]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var next = btn.getAttribute("data-set-size");
        root.setAttribute("data-size", next);
        try { localStorage.setItem("b2-mag-size", next); } catch (e) {}
        syncActiveStates();
      });
    });

    document.querySelectorAll("[data-set-lh]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var next = btn.getAttribute("data-set-lh");
        root.setAttribute("data-lh", next);
        try { localStorage.setItem("b2-mag-lh", next); } catch (e) {}
        syncActiveStates();
      });
    });

    document.querySelectorAll("[data-set-currency]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setCurrency(btn.getAttribute("data-set-currency"));
      });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeAa();
    });

    syncActiveStates();
    return setCurrency;
  }

  /* =========================================================
   * TRI-CURRENCY VISUAL DE-NOISING & ONE-CLICK SWITCHER (JPY/USD/CNY)
   * ========================================================= */
  function initTriCurrencySwitcher(setCurrency) {
    const body = document.getElementById("articleBody");
    if (!body) return;

    // Only collapse amounts with all three values already supplied by the author.
    // Leave the original SGD/HKD sum, rate notes, and partial conversions intact.
    const number = String.raw`\d[\d,]*(?:\.\d+)?\s*(?:多)?(?:万亿|[万亿])?`;
    const sum = "(?:约\\s*)?" + number + "(?:\\s*[至到～]\\s*" + number + ")?\\s*";
    const pair = "(" + sum + "(?:日元|美元))";
    const yuan = "(" + sum + "元?人民币)";
    const triplet = new RegExp(pair + "\\s*(?:[（(]\\s*(=|约合)\\s*" + pair +
      "\\s*[、=]\\s*" + yuan + "\\s*[）)]|，?\\s*=\\s*" + pair + "\\s*=\\s*" + yuan + ")", "g");
    const order = ["JPY", "USD", "CNY"];
    const names = {JPY:"日元", USD:"美元", CNY:"人民币"};
    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    const nodes = [], amounts = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.data.includes("人民币") || !node.data.includes("美元")) continue;
      if (!node.parentElement.closest("a, button, input, textarea, code, pre, script, style, .sandbox-card, .brain-ppt-lab, .tri-amt, .entity-ref, [contenteditable]"))
        nodes.push(node);
    }
    for (const node of nodes) {
      const frag = document.createDocumentFragment();
      let offset = 0;
      for (const m of node.data.matchAll(triplet)) {
        const first = m[1], second = m[3] || m[5], yuanText = m[4] || m[6];
        const yenFirst = first.endsWith("日元");
        if (yenFirst === second.endsWith("日元") || (!m[2] && !yenFirst)) continue;
        const values = {JPY:yenFirst ? first : second, USD:yenFirst ? second : first, CNY:yuanText};
        // Preserve the manuscript's qualifications when the source sum is hidden.
        const prefix = first.includes("多") ? "超过 " : first.startsWith("约") || m[2] === "约合" ? "约 " : "";
        for (const k of order) {
          if (values[k] !== first && !values[k].startsWith("约")) values[k] = prefix + values[k];
        }
        const span = document.createElement("span");
        span.className = "tri-amt";
        span.setAttribute("role", "button");
        span.tabIndex = 0;
        for (const k of order) span.dataset[k.toLowerCase()] = values[k];
        span.title = "切换币种 · " + order.map(k=>values[k]).join(" / ");
        const main = document.createElement("span"), other = document.createElement("span");
        main.className = "amt-main";
        other.className = "amt-sub";
        span.append(main, other);
        frag.append(node.data.slice(offset,m.index), span);
        amounts.push({span, main, other, values});
        offset = m.index + m[0].length;
      }
      if (offset) {
        frag.append(node.data.slice(offset));
        node.replaceWith(frag);
      }
    }

    const pop = document.getElementById("currencyPop");
    let popTimer, popY;
    const next = mode => order[(order.indexOf(mode)+1) % order.length];
    const selected = () => document.documentElement.dataset.currency;
    function applyCurrency(mode) {
      for (const {span, main, other, values} of amounts) {
        main.textContent = values[mode];
        // Keep the other amounts searchable by legacy bookmarks and quote links.
        other.textContent = "（" + order.filter(k=>k!==mode).map(k=>values[k]).join(" · ") + "）";
        span.setAttribute("aria-label", values[mode] + "，切换为" + names[next(mode)]);
      }
    }
    function dismiss() {
      clearTimeout(popTimer);
      pop?.classList.remove("show");
    }
    function cycle(target) {
      const top = target.getBoundingClientRect().top;
      const mode = next(selected());
      setCurrency(mode);
      // A different number of lines above must not move the sum under the finger.
      const shift = target.getBoundingClientRect().top - top;
      if (Math.abs(shift) > .5) window.scrollBy({top:shift,behavior:"instant"});
      if (!pop) return;
      const rect = target.getBoundingClientRect();
      pop.textContent = names[mode] + " · " + order.filter(k=>k!==mode).map(k=>target.dataset[k.toLowerCase()]).join(" / ");
      const w = pop.offsetWidth, h = pop.offsetHeight;
      const cx = Math.min(document.documentElement.clientWidth - w/2 - 10, Math.max(w/2 + 10, rect.left + rect.width/2));
      pop.style.left = cx + "px";
      pop.style.top = (rect.top > h + 66 ? rect.top - h - 9 : rect.bottom + 9) + "px";
      popY = window.scrollY;
      pop.classList.add("show");
      clearTimeout(popTimer);
      popTimer = setTimeout(dismiss,2400);
    }
    body.addEventListener("click", e=>{
      const target = e.target.closest(".tri-amt");
      if (!target || e.defaultPrevented || (e.detail && !window.getSelection()?.isCollapsed)) return;
      cycle(target);
    });
    body.addEventListener("keydown", e=>{
      if (e.key !== "Enter" && e.key !== " ") return;
      const target = e.target.closest(".tri-amt");
      if (!target) return;
      e.preventDefault();
      if (!e.repeat) cycle(target);
    });
    window.addEventListener("scroll", ()=>{ if (Math.abs(window.scrollY-popY)>1) dismiss(); }, {passive:true});
    window.addEventListener("resize",dismiss,{passive:true});
    window.addEventListener("pagehide",dismiss);
    onCurrencyUpdated = applyCurrency;
    applyCurrency(selected());
  }

  /* =========================================================
   * INLINE CHARACTER & ENTITY MINI-DOSSIER POPOVERS
   * ========================================================= */
  var ENTITY_PROFILES = [];

  function initInlineEntities() {
    var body = document.getElementById("articleBody");
    var pop = document.getElementById("entityPopover");
    if (!body || !pop) return;

    // Prefer per-book entities injected from `book.json`, fall back to built-in list
    var profiles = ENTITY_PROFILES;
    var dataEl = document.getElementById("bookEntitiesData");
    if (dataEl && dataEl.textContent) {
      try {
        var parsed = JSON.parse(dataEl.textContent);
        if (Array.isArray(parsed) && parsed.length) profiles = parsed;
      } catch (e) {}
    }

    var nameMap = {};
    var allNames = [];
    profiles.forEach(function (prof, idx) {
      prof.names.forEach(function (n) {
        nameMap[n] = idx;
        allNames.push(n);
      });
    });
    allNames.sort(function (a, b) { return b.length - a.length; });
    var pat = new RegExp("(" + allNames.map(function (s) {
      return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }).join("|") + ")", "g");

    var seenCounts = {};
    var walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    var node;
    while ((node = walker.nextNode())) {
      if (!node.nodeValue || node.nodeValue.trim().length < 2) continue;
      var p = node.parentNode;
      if (!p || p.closest("h1, h2, h3, h4, a, button, code, pre, figcaption, .sandbox-card, .tri-amt, .entity-ref")) continue;
      nodes.push(node);
    }

    nodes.forEach(function (textNode) {
      var val = textNode.nodeValue;
      pat.lastIndex = 0;
      if (!pat.test(val)) return;
      pat.lastIndex = 0;
      var frag = document.createDocumentFragment();
      var lastIdx = 0;
      var matchedAny = false;
      var m;
      while ((m = pat.exec(val)) !== null) {
        var term = m[1];
        var pidx = nameMap[term];
        var count = seenCounts[pidx] || 0;
        if (count >= 2) continue; // Keep reading clean: annotate first 2 mentions per episode
        seenCounts[pidx] = count + 1;
        matchedAny = true;
        if (m.index > lastIdx) {
          frag.appendChild(document.createTextNode(val.slice(lastIdx, m.index)));
        }
        var sp = document.createElement("span");
        sp.className = "entity-ref";
        sp.setAttribute("tabindex", "0");
        sp.setAttribute("role", "button");
        sp.setAttribute("data-entity-idx", String(pidx));
        sp.textContent = term;
        frag.appendChild(sp);
        lastIdx = m.index + term.length;
      }
      if (!matchedAny) return;
      if (lastIdx < val.length) {
        frag.appendChild(document.createTextNode(val.slice(lastIdx)));
      }
      textNode.parentNode.replaceChild(frag, textNode);
    });

    var nameEl = document.getElementById("epopName");
    var roleEl = document.getElementById("epopRole");
    var bioEl = document.getElementById("epopBio");
    var linksEl = document.getElementById("epopLinks");
    var closeBtn = document.getElementById("epopClose");

    function closePop() {
      pop.classList.remove("open");
      pop.setAttribute("aria-hidden", "true");
    }

    function openPop(target) {
      var idx = Number(target.getAttribute("data-entity-idx"));
      var prof = profiles[idx];
      if (!prof) return;
      nameEl.textContent = prof.title;
      roleEl.textContent = prof.role;
      bioEl.textContent = prof.bio;
      linksEl.innerHTML = prof.links.map(function (lk) {
        return '<a class="epop-link" href="' + escHtml(lk.href) + '">' + escHtml(lk.label) + " →</a>";
      }).join("");

      pop.classList.add("open");
      pop.setAttribute("aria-hidden", "false");
      var rect = target.getBoundingClientRect();
      var pw = Math.min(330, window.innerWidth - 24);
      var ph = pop.offsetHeight || 190;
      var left = Math.min(window.innerWidth - pw - 12, Math.max(12, rect.left + rect.width / 2 - pw / 2));
      var top = rect.bottom + 10;
      if (top + ph > window.innerHeight - 16) {
        top = Math.max(12, rect.top - ph - 10);
      }
      pop.style.left = left + "px";
      pop.style.top = top + "px";
    }

    body.addEventListener("click", function (e) {
      var ref = e.target.closest(".entity-ref");
      if (ref) {
        e.stopPropagation();
        openPop(ref);
      }
    });
    if (closeBtn) closeBtn.addEventListener("click", closePop);
    document.addEventListener("click", function (e) {
      if (!pop.contains(e.target) && !e.target.closest(".entity-ref")) closePop();
    });
    window.addEventListener("scroll", closePop, { passive: true });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closePop();
    });
  }

  /* =========================================================
   * READING PROGRESS TRACKER (localStorage)
   * ========================================================= */
  function initReadingProgress() {
    var body = document.body;
    var totalEps = Number(body.getAttribute("data-total-eps") || "8") || 8;
    var currentEp = body.getAttribute("data-ep-key") || "";
    var validKeys = [];
    try {
      validKeys = JSON.parse(body.getAttribute("data-ep-keys") || "[]");
    } catch (e) { validKeys = []; }

    function loadReadSet() {
      try {
        var raw = localStorage.getItem(STORAGE_READ);
        var arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
      } catch (e) { return []; }
    }

    function saveReadSet(arr) {
      try { localStorage.setItem(STORAGE_READ, JSON.stringify(arr)); } catch (e) {}
    }

    function isRead(key) {
      return loadReadSet().indexOf(key) !== -1;
    }

    function setRead(key, flag) {
      var arr = loadReadSet().filter(function (x) { return x !== key; });
      if (flag) arr.push(key);
      saveReadSet(arr);
      syncUI();
      window.dispatchEvent(new Event("reader-read-change"));
    }

    function syncUI() {
      var arr = loadReadSet();
      var validRead = validKeys.length > 0
        ? arr.filter(function (k) { return validKeys.indexOf(k) !== -1; })
        : arr;
      var count = validRead.length;
      var pct = totalEps > 0 ? Math.min(100, Math.round((count / totalEps) * 100)) : 0;

      document.querySelectorAll("[data-read-summary]").forEach(function (el) {
        el.textContent = "已读 " + count + " / " + totalEps + " 章";
      });
      document.querySelectorAll("[data-read-bar]").forEach(function (el) {
        el.style.width = pct + "%";
      });
      document.querySelectorAll("[data-ep-nav]").forEach(function (el) {
        el.classList.toggle("is-read", arr.indexOf(el.getAttribute("data-ep-nav")) !== -1);
      });
      document.querySelectorAll("[data-ep-card]").forEach(function (el) {
        el.classList.toggle("is-read", arr.indexOf(el.getAttribute("data-ep-card")) !== -1);
      });

      if (currentEp) {
        var done = arr.indexOf(currentEp) !== -1;
        document.querySelectorAll("[data-toggle-read]").forEach(function (btn) {
          btn.classList.toggle("is-read", done);
          var ic = btn.querySelector(".read-chip-icon");
          var tx = btn.querySelector(".read-chip-text");
          if (ic) ic.textContent = done ? "✓" : "○";
          if (tx) tx.textContent = done ? "本章已读" : "标记本章已读";
        });
        var ft = document.getElementById("epFinishTitle");
        var fs = document.getElementById("epFinishSub");
        if (ft && fs) {
          ft.textContent = done ? "✓ 本集已收入你的阅读进度" : "读完本集了吗？";
          fs.textContent = done
            ? "左侧目录与首页卡片已同步打勾，当前总进度：" + count + " / " + totalEps + " 集。"
            : "滚动至文末会自动打勾，也可以随时点击右侧按钮手动切换状态。";
        }
      }
    }

    document.querySelectorAll("[data-toggle-read]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-toggle-read");
        if (!key) return;
        setRead(key, !isRead(key));
      });
    });

    // Auto-mark episode as read & save paragraph-level seamless resume position
    var pageKind = body.getAttribute("data-page") || "";

    function loadLastRead() {
      try {
        var raw = localStorage.getItem(STORAGE_LAST);
        return raw ? JSON.parse(raw) : null;
      } catch (e) { return null; }
    }

    var journey = window.DeepReadJourney;
    if (pageKind === "index") {
      var last = loadLastRead();
      var heroCta = document.getElementById("heroPrimaryCta");
      var heroBox = document.getElementById("heroProgressBox");
      var heroHint = document.getElementById("heroResumeHint");
      var readCount = loadReadSet().length;
      if (heroBox && (readCount > 0 || (last && last.epUrl))) {
        heroBox.classList.remove("is-hidden");
      }
      if (last && /^ep\d{2}\.html$/.test(last.epUrl) && heroCta) {
        var shortNum = (last.epKey || "").toUpperCase().replace("EP", "第 ") + (journey.activeBook === "b2" ? " 章" : " 集");
        var pctBadge = last.pct >= 1 && last.pct <= 92 ? " · 读至 " + last.pct + "%" : "";
        heroCta.href = last.epUrl + "?resume=1";
        heroCta.textContent = "继续阅读：" + shortNum + pctBadge + " →";
        if (heroHint) heroHint.textContent = "上次读到：" + (last.epLabel || shortNum);
      }
    }

    if (currentEp) {
      var epLabel = body.getAttribute("data-ep-label") || currentEp;
      var epUrl = body.getAttribute("data-ep-url") || (currentEp + ".html");
      var autoMarked = false;
      var dwellTimer = null;
      var savePosTimer = null;

      // A shared link can scroll by itself while a lab or an evidence page
      // expands. Treat that first jump as a lookup, not new reading progress.
      var protectLink = !!location.hash;
      var restoredY = null;
      var interacted = false;
      function takeControl() {
        protectLink = false;
        restoredY = null;
        interacted = true;
      }
      ["wheel", "pointerdown", "touchstart", "keydown"].forEach(function (type) {
        window.addEventListener(type, takeControl, {passive:true, once:true});
      });

      function saveScrollPos() {
        savePosTimer = null;
        if (document.prerendering || journey.looking() || protectLink || restoredY !== null && Math.abs(scrollY-restoredY)<2) return;
        var doc = document.documentElement;
        var scrollTop = doc.scrollTop || document.body.scrollTop;
        var maxScroll = doc.scrollHeight - doc.clientHeight;
        if (maxScroll <= 120) return;
        var pct = Math.min(100, Math.max(0, Math.round((scrollTop / maxScroll) * 100)));
        var place = journey.place();
        var payload = {
          epKey: currentEp,
          epUrl: epUrl,
          epLabel: epLabel,
          pct: pct,
          scrollTop: Math.round(scrollTop),
          anchor: place.anchor,
          block: place.block,
          tab: place.tab,
          width: place.width,
          height: place.height,
          range: place.range,
          updatedAt: Date.now()
        };
        try {
          localStorage.setItem(STORAGE_LAST, JSON.stringify(payload));
          localStorage.setItem("b2-mag-pos-" + currentEp, JSON.stringify(payload));
        } catch (e) {}
      }

      // Run after the document listeners that populate figures, lab slides
      // and currency spans, before allowing a native transition to fade in.
      function returnToPlace() {
        if (location.hash || journey.pending() || journey.looking() || interacted) return;
        var saved, pin;
        try {
          if (new URLSearchParams(location.search).get("bookmark") === "1") {
            pin = JSON.parse(localStorage.getItem("dr-cover-pin-" + journey.activeBook));
          }
          saved = pin?.epKey === currentEp ? pin : JSON.parse(localStorage.getItem("b2-mag-pos-" + currentEp)) || loadLastRead();
        } catch (e) { return; }
        if (!saved || saved.epKey !== currentEp || !Number.isFinite(saved.pct) ||
            saved.pct < 0 || saved.pct > 100 || saved !== pin && (saved.pct < 1 || saved.pct > 92)) return;
        function restore() {
          journey.restore(saved);
          restoredY = scrollY;
        }
        restore();
        var height = document.documentElement.scrollHeight;
        // A late font may change the line breaks. Never pull a reader back
        // once they have started navigating, selecting or scrolling.
        if (document.fonts) document.fonts.ready.then(function () {
          if (!interacted && !journey.looking() && !location.hash && height !== document.documentElement.scrollHeight) restore();
        });
        var toast = document.getElementById("resumeToast");
        var msg = document.getElementById("resumeToastMsg");
        var topBtn = document.getElementById("resumeToastTop");
        if (!toast || !msg) return;
        msg.textContent = (saved === pin ? "回到封面书签处 · " : "上次读到 ") + Math.round(saved.pct) + "%";
        toast.classList.add("show");
        if (topBtn) topBtn.onclick = function () {
          window.scrollTo({ top:0, behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
          toast.classList.remove("show");
        };
        setTimeout(function () { toast.classList.remove("show"); }, 4200);
      }
      if (document.prerendering) document.addEventListener("prerenderingchange",returnToPlace,{once:true});
      else if (document.readyState === "complete") returnToPlace();
      else window.addEventListener("DOMContentLoaded", returnToPlace, {once:true});

      window.addEventListener("reader-keep-place", function () {
        clearTimeout(savePosTimer);
        takeControl();
        saveScrollPos();
      });
      window.addEventListener("pagehide", function () {
        clearTimeout(dwellTimer);
        dwellTimer = null;
        if (savePosTimer !== null) { clearTimeout(savePosTimer); saveScrollPos(); }
      });
      window.addEventListener("scroll", function () {
        clearTimeout(savePosTimer);
        savePosTimer = null;
        if (journey.looking() || protectLink || restoredY !== null && Math.abs(scrollY-restoredY)<2) {
          clearTimeout(dwellTimer);
          dwellTimer = null;
          return;
        }
        savePosTimer = setTimeout(saveScrollPos, 320);

        if (autoMarked || isRead(currentEp)) return;
        var doc = document.documentElement;
        var maxScroll = doc.scrollHeight - doc.clientHeight;
        if (maxScroll <= 120) return;
        var ratio = (doc.scrollTop || document.body.scrollTop) / maxScroll;
        if (ratio >= 0.88 && document.visibilityState === "visible") {
          if (!dwellTimer) {
            dwellTimer = setTimeout(function () {
              dwellTimer = null;
              if (document.visibilityState !== "visible" || journey.looking()) return;
              autoMarked = true;
              setRead(currentEp, true);
              window.dispatchEvent(new CustomEvent("mag-ep-finished", { detail: { epKey: currentEp } }));
            }, 900);
          }
        } else {
          clearTimeout(dwellTimer);
          dwellTimer = null;
        }
      }, { passive: true });
    }

    syncUI();
  }

  // The keyboard can move and shrink the visual viewport without changing 100vh.
  function readerDialog(modal, label) {
    var viewport = window.visualViewport;
    var opener;
    modal.setAttribute("aria-label", label);
    function fit() {
      var height = viewport ? viewport.height : window.innerHeight;
      modal.classList.toggle("compact", height < 480);
      if (viewport) {
        modal.style.top = viewport.offsetTop + "px";
        modal.style.height = height + "px";
      }
    }
    function resize() {
      fit();
      var field = document.activeElement;
      if (modal.contains(field)) field.scrollIntoView({block: "nearest", behavior: "instant"});
    }
    modal.addEventListener("keydown", function (e) {
      if (e.key !== "Tab" || e.ctrlKey || e.metaKey || e.altKey) return;
      var items = Array.from(modal.querySelectorAll("input, textarea, button, a[href]"))
        .filter(function (el) { return !el.disabled && el.tabIndex >= 0 && el.getClientRects().length; });
      if (!items.length) return;
      e.preventDefault();
      var i = items.indexOf(document.activeElement);
      items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length].focus();
    });
    return {
      open: function (field, trigger) {
        opener = trigger || document.activeElement;
        modal.classList.add("open");
        modal.setAttribute("aria-hidden", "false");
        modal.scrollTop = 0;
        fit();
        (viewport || window).addEventListener("resize", resize);
        if (viewport) viewport.addEventListener("scroll", fit);
        field.focus({preventScroll: true});
        field.scrollIntoView({block: "nearest", behavior: "instant"});
      },
      close: function () {
        if (!modal.classList.contains("open")) return;
        (viewport || window).removeEventListener("resize", resize);
        if (viewport) viewport.removeEventListener("scroll", fit);
        modal.classList.remove("open");
        if (opener && opener.isConnected) opener.focus({preventScroll: true});
        opener = null;
        modal.setAttribute("aria-hidden", "true");
      }
    };
  }

  /* =========================================================
   * PERSONAL BOOKMARKS & QUOTE CLIPPER (localStorage + MD Export)
   * ========================================================= */
  function initBookmarks() {
    var drawer = document.getElementById("bookmarksDrawer");
    var backdrop = document.getElementById("bookmarksBackdrop");
    var listEl = document.getElementById("bookmarksList");
    var closeBtn = document.getElementById("bookmarksClose");
    var copyBtn = document.getElementById("bmCopyMd");
    var dlBtn = document.getElementById("bmDownloadMd");
    var clearBtn = document.getElementById("bmClearAll");

    var selPop = document.getElementById("selectionPop");
    var noteModal = document.getElementById("noteModal");
    var noteDialog = noteModal && readerDialog(noteModal, "保存摘录与笔记");
    var noteQuoteIn = document.getElementById("noteQuoteInput");
    var noteCommentIn = document.getElementById("noteCommentInput");
    var noteClose = document.getElementById("noteClose");
    var noteCancel = document.getElementById("noteCancel");
    var noteSave = document.getElementById("noteSave");

    // Reading pages only load the inspection renderer when the bookplate is requested.
    var actions = drawer?.querySelector(".drawer-actions");
    if (actions) {
      var inspect = document.createElement("button");
      inspect.type = "button";
      inspect.className = "sb-btn";
      inspect.id = "inspectCover";
      inspect.setAttribute("aria-haspopup", "dialog");
      inspect.textContent = "封面书签";
      var volume = window.DeepReadJourney.activeBook === "b2" ? 2 : 1;
      actions.prepend(inspect);
      inspect.addEventListener("click", function () {
        if (window.Bookplate) return window.Bookplate.open(volume, inspect);
        inspect.disabled = true;
        var script = document.createElement("script");
        script.src = (volume === 2 ? "../" : "./") + "bookplate.js";
        script.onload = function () {
          inspect.disabled = false;
          if (drawer.classList.contains("open")) window.Bookplate.open(volume, inspect);
        };
        script.onerror = function () {
          inspect.disabled = false;
          inspect.textContent = "重试打开书签";
          script.remove();
        };
        document.head.append(script);
      });
    }

    var share = window.DeepReadShare;
    var pendingQuote = "";
    var selectionAnchor = null, noteAnchor = null, noteTab = "";
    var currentEpLabel = document.body.getAttribute("data-ep-label") || "全案阅读笔记";
    var currentEpUrl = document.body.getAttribute("data-ep-url") || "index.html";

    function loadBookmarks() {
      try {
        var raw = localStorage.getItem(STORAGE_BM);
        var arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
      } catch (e) { return []; }
    }

    function saveBookmarks(arr) {
      try { localStorage.setItem(STORAGE_BM, JSON.stringify(arr)); } catch (e) {}
      renderDrawer();
    }

    function buildMarkdown(arr) {
      var lines = ["# 《本垒失守：大谷翔平如何被最信任的贴身翻译从私人账户掏空 1,697 万美元》个人阅读摘录与笔记", "出品：挖矿小企鹅（https://x.com/goupenguin） · https://goupenguin.github.io/deepread-studio/mizuhara/", ""];
      if (!arr.length) {
        lines.push("（暂无摘录）");
        return lines.join("\n");
      }
      arr.forEach(function (item, idx) {
        lines.push("## " + (idx + 1) + ". " + item.epLabel);
        lines.push("> " + item.quote.replace(/\n+/g, "\n> "));
        if (item.note) {
          lines.push("");
          lines.push("**批注**：" + item.note);
        }
        lines.push("");
        lines.push("记录时间：" + item.createdAt);
        lines.push("");
      });
      return lines.join("\n");
    }

    function renderDrawer() {
      var arr = loadBookmarks();
      document.querySelectorAll("[data-bm-count]").forEach(function (el) {
        el.textContent = arr.length ? String(arr.length) : "";
        el.setAttribute("data-empty", arr.length ? "0" : "1");
      });
      if (!listEl) return;
      if (!arr.length) {
        listEl.innerHTML =
          '<div class="empty-state" style="padding:26px 16px;">' +
          '  <p style="margin:0 0 8px;font-weight:700;color:var(--ink);">还没有收藏任何摘录</p>' +
          '  <p style="margin:0;font-size:13px;">在任意正文页面，用鼠标划选一段打动你的句子，或点击引用块下方的“＋ 摘录金句”，即可收藏到这里并一键导出 Markdown 笔记。</p>' +
          "</div>";
        return;
      }
      var html = "";
      arr.forEach(function (item) {
        html +=
          '<div class="bm-card">' +
          '  <div class="bm-card-top">' +
          '    <a class="bm-src" href="' + escHtml(item.epUrl) + '">' + escHtml(item.epLabel) + "</a>" +
          '    <button type="button" class="bm-del" data-bm-del="' + escHtml(item.id) + '">删除</button>' +
          "  </div>" +
          '  <p class="bm-quote">“' + escHtml(item.quote) + '”</p>' +
          (item.note ? '<div class="bm-note">批注：' + escHtml(item.note) + "</div>" : "") +
          '  <div class="bm-time">' + escHtml(item.createdAt) +
          (share ? '<button type="button" class="bm-share" aria-haspopup="dialog">分享摘录</button>' : "") + "</div>" +
          "</div>";
      });
      listEl.innerHTML = html;
      listEl.querySelectorAll(".bm-card").forEach(function (card, index) {
        var entry = arr[index];
        var src = card.querySelector(".bm-src");
        if (!/^ep\d{2}\.html$/.test(entry.epUrl)) { src.removeAttribute("href"); return; }
        var jump = document.createElement("button");
        jump.className = "bm-jump";
        jump.type = "button";
        jump.textContent = "查看原句";
        card.querySelector(".bm-time").appendChild(jump);
        card.addEventListener("click", function (e) {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.target.closest(".bm-del,.bm-share") ||
              (!e.target.closest(".bm-src,.bm-jump") && window.getSelection()?.toString())) return;
          e.preventDefault();
          closeDrawer();
          window.DeepReadJourney.open(entry.epUrl,entry.quote,entry.anchor,entry.tab);
        });
      });
      listEl.querySelectorAll(".bm-share").forEach(function (btn, index) {
        btn.addEventListener("click", function () {
          var entry = arr[index];
          share.open(entry.quote, entry.epLabel, entry.epUrl);
        });
      });
      listEl.querySelectorAll("[data-bm-del]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-bm-del");
          saveBookmarks(loadBookmarks().filter(function (x) { return x.id !== id; }));
        });
      });
    }

    function openDrawer() {
      renderDrawer();
      if (drawer) {
        drawer.classList.add("open");
        drawer.setAttribute("aria-hidden", "false");
      }
      if (backdrop) {
        backdrop.classList.add("open");
        backdrop.setAttribute("aria-hidden", "false");
      }
    }

    function closeDrawer() {
      if (drawer) {
        drawer.classList.remove("open");
        drawer.setAttribute("aria-hidden", "true");
      }
      if (backdrop) {
        backdrop.classList.remove("open");
        backdrop.setAttribute("aria-hidden", "true");
      }
    }

    function openNoteModal(quoteText, anchor, trigger) {
      noteAnchor = anchor || null;
      noteTab = window.DeepReadJourney.activeTab();
      if (!noteModal) return;
      noteQuoteIn.value = quoteText || "";
      noteCommentIn.value = "";
      noteDialog.open(quoteText ? noteCommentIn : noteQuoteIn, trigger);
    }

    function closeNoteModal() {
      if (noteDialog) noteDialog.close();
    }

    document.querySelectorAll("[data-open-bookmarks]").forEach(function (btn) {
      btn.addEventListener("click", openDrawer);
    });
    if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
    if (backdrop) backdrop.addEventListener("click", closeDrawer);

    document.querySelectorAll("[data-quick-note]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openNoteModal("", null, btn);
      });
    });

    if (noteClose) noteClose.addEventListener("click", closeNoteModal);
    if (noteCancel) noteCancel.addEventListener("click", closeNoteModal);
    if (noteModal) noteModal.addEventListener("click", function (e) {
      if (e.target === noteModal) closeNoteModal();
    });

    if (noteSave) {
      noteSave.addEventListener("click", function () {
        var q = (noteQuoteIn.value || "").trim();
        var n = (noteCommentIn.value || "").trim();
        if (!q) {
          noteQuoteIn.focus();
          return;
        }
        var now = new Date();
        var ts = now.getFullYear() + "-" +
          String(now.getMonth() + 1).padStart(2, "0") + "-" +
          String(now.getDate()).padStart(2, "0") + " " +
          String(now.getHours()).padStart(2, "0") + ":" +
          String(now.getMinutes()).padStart(2, "0");
        var arr = loadBookmarks();
        arr.unshift({
          id: "bm_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
          epLabel: currentEpLabel,
          epUrl: currentEpUrl,
          quote: Array.from(q).slice(0, 600).join(""),
          anchor: noteAnchor,
          tab: noteTab,
          note: n.slice(0, 400),
          createdAt: ts
        });
        saveBookmarks(arr);
        closeNoteModal();
        openDrawer();
      });
    }

    // Museum Ex Libris Quote Share Card Generator (3 Collector 2x PNG Skins!)
    var qModal = document.getElementById("quoteCardModal");
    var qCanvas = document.getElementById("qcardCanvas");
    var qClose = document.getElementById("qcardClose");
    var qDl = document.getElementById("qcardDownload");
    var qCopy = document.getElementById("qcardCopyText");
    var qShare = document.getElementById("qcardShare");
    if (qShare && share) qShare.addEventListener("click", function () {
      share.open(qText, currentEpLabel, currentEpUrl);
    });
    var qStyle = "ivory";
    var qText = "";

    function wrapCjkLines(ctx, text, maxW, maxLines) {
      var paras = String(text || "").replace(/\r/g, "").split(/\n+/);
      var lines = [];
      for (var p = 0; p < paras.length; p++) {
        var chars = Array.from(paras[p].trim());
        var line = "";
        for (var i = 0; i < chars.length; i++) {
          var test = line + chars[i];
          if (ctx.measureText(test).width > maxW && line.length > 0) {
            lines.push(line);
            line = chars[i];
            if (lines.length >= maxLines) break;
          } else {
            line = test;
          }
        }
        if (line && lines.length < maxLines) lines.push(line);
        if (lines.length >= maxLines) break;
      }
      if (lines.length === maxLines) {
        var last = lines[maxLines - 1];
        if (last.length > 2) lines[maxLines - 1] = last.slice(0, -1) + "…";
      }
      return lines;
    }

    function drawQuoteCard() {
      if (!qCanvas) return;
      var ctx = qCanvas.getContext("2d");
      var W = 1080;
      var H = 1350;
      qCanvas.width = W;
      qCanvas.height = H;

      var isIvory = qStyle === "ivory";
      var isGinza = qStyle === "ginza";
      var isTokyo = qStyle === "tokyo";

      // 1. Collector Skin Background
      if (isIvory) {
        var ig = ctx.createLinearGradient(0, 0, W, H);
        ig.addColorStop(0, "#faf6ee");
        ig.addColorStop(0.55, "#f5eee0");
        ig.addColorStop(1, "#ece2cf");
        ctx.fillStyle = ig;
        ctx.fillRect(0, 0, W, H);
        // Subtle fine handmade paper fibers
        ctx.fillStyle = "rgba(110, 88, 60, 0.032)";
        for (var k = 0; k < 280; k++) {
          var px = (k * 173.7) % W;
          var py = (k * 293.3) % H;
          ctx.fillRect(px, py, 2 + (k % 5), 1);
        }
      } else if (isGinza) {
        var gg = ctx.createRadialGradient(W * 0.5, H * 0.14, 40, W * 0.5, H * 0.35, 920);
        gg.addColorStop(0, "#2b1f16");
        gg.addColorStop(0.45, "#16100c");
        gg.addColorStop(1, "#090706");
        ctx.fillStyle = gg;
        ctx.fillRect(0, 0, W, H);
      } else {
        // Tokyo 45F Winter Rainy Night
        var tg = ctx.createLinearGradient(0, 0, W, H);
        tg.addColorStop(0, "#0c1420");
        tg.addColorStop(0.55, "#111b2a");
        tg.addColorStop(1, "#080d14");
        ctx.fillStyle = tg;
        ctx.fillRect(0, 0, W, H);
        // Distant warm Tokyo Tower bokeh orb + cool city glow
        var orb1 = ctx.createRadialGradient(W * 0.80, H * 0.20, 12, W * 0.80, H * 0.20, 340);
        orb1.addColorStop(0, "rgba(235, 112, 52, 0.26)");
        orb1.addColorStop(1, "rgba(235, 112, 52, 0)");
        ctx.fillStyle = orb1;
        ctx.fillRect(0, 0, W, H);
        var orb2 = ctx.createRadialGradient(W * 0.18, H * 0.72, 16, W * 0.18, H * 0.72, 360);
        orb2.addColorStop(0, "rgba(110, 162, 224, 0.18)");
        orb2.addColorStop(1, "rgba(110, 162, 224, 0)");
        ctx.fillStyle = orb2;
        ctx.fillRect(0, 0, W, H);
        // Subtle raindrop trails on card glass
        ctx.strokeStyle = "rgba(215, 232, 255, 0.08)";
        ctx.lineWidth = 1.5;
        for (var r = 0; r < 14; r++) {
          var rx = 95 + (r * 73) % (W - 190);
          var ry = 80 + (r * 137) % (H - 360);
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 4, ry + 78);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(rx - 4, ry + 82, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(240, 248, 255, 0.26)";
          ctx.fill();
        }
      }

      // 2. Museum Double Hairline Frame (Ex Libris Bookplate Border)
      var frameCol = isIvory ? "rgba(154, 118, 66, 0.44)" : (isGinza ? "rgba(216, 178, 112, 0.42)" : "rgba(182, 208, 238, 0.30)");
      var frameColIn = isIvory ? "rgba(154, 118, 66, 0.22)" : (isGinza ? "rgba(216, 178, 112, 0.20)" : "rgba(182, 208, 238, 0.15)");
      ctx.strokeStyle = frameCol;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(52, 52, W - 104, H - 104);
      ctx.strokeStyle = frameColIn;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(66, 66, W - 132, H - 132);

      // 3. Top Bookplate Folio Header
      var accentCol = isIvory ? "#9b2b22" : (isGinza ? "#d8ae66" : "#e3955a");
      ctx.font = '600 22px ui-monospace, Menlo, monospace';
      ctx.fillStyle = accentCol;
      ctx.fillText("EX LIBRIS  ·  天价赌局  ·  VOL. II", 112, 144);

      ctx.strokeStyle = frameCol;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(112, 168);
      ctx.lineTo(W - 112, 168);
      ctx.stroke();

      // Oversized literary quotation mark
      ctx.font = '700 138px Georgia, serif';
      ctx.fillStyle = isIvory ? "rgba(155, 43, 34, 0.16)" : (isGinza ? "rgba(216, 174, 102, 0.24)" : "rgba(227, 149, 90, 0.22)");
      ctx.fillText("“", 98, 314);

      // 4. Quote Body Typography (Noto Serif SC)
      var len = qText.length;
      var fSize = len > 165 ? 36 : (len > 95 ? 42 : 48);
      var lineH = Math.round(fSize * 1.68);
      ctx.font = '500 ' + fSize + 'px "Noto Serif SC", "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = isIvory ? "#1e1a16" : (isGinza ? "#f5ede0" : "#eef4fb");
      var lines = wrapCjkLines(ctx, qText, W - 224, 10);
      var startY = 368;
      lines.forEach(function (ln, idx) {
        ctx.fillText(ln, 112, startY + idx * lineH);
      });

      // 5. Bottom Colophon & Authentic Stamp / Wax Seal Emblem
      ctx.strokeStyle = frameCol;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(112, H - 274);
      ctx.lineTo(W - 112, H - 274);
      ctx.stroke();

      ctx.font = '700 32px "Noto Serif SC", "Songti SC", serif';
      ctx.fillStyle = isIvory ? "#1c1814" : (isGinza ? "#f6e7c8" : "#f2f6fb");
      ctx.fillText((share ? share.book : "") + "   ·   挖矿小企鹅 @goupenguin", 112, H - 210, 525);

      ctx.font = '500 23px "Inter", "PingFang SC", sans-serif';
      ctx.fillStyle = isIvory ? "#6d6255" : (isGinza ? "#b09d84" : "#98acc4");
      var epTxt = currentEpLabel.length > 32 ? currentEpLabel.slice(0, 32) + "…" : currentEpLabel;
      ctx.fillText(epTxt, 112, H - 162, 525);

      ctx.font = '600 20px ui-monospace, Menlo, monospace';
      ctx.fillStyle = accentCol;
      if (share) {
        var source = share.urlFor(currentEpUrl);
        ctx.fillText(source.replace("https://", ""), 112, H - 114, 630);
        share.drawCode(ctx, source, W - 278, H - 248, 4);
      }

      // Authentic Collector Stamp / Wax Medallion at Bottom-Right!
      if (isIvory) {
        // Traditional Vermilion Square Chop Seal「熔」
        var sx = W - 414, sy = H - 238, ss = 82;
        ctx.save();
        ctx.fillStyle = "#a62922";
        ctx.fillRect(sx, sy, ss, ss);
        ctx.strokeStyle = "#f5eee0";
        ctx.lineWidth = 3;
        ctx.strokeRect(sx + 6, sy + 6, ss - 12, ss - 12);
        ctx.fillStyle = "#faf6ee";
        ctx.font = '700 44px "Noto Serif SC", "Songti SC", serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("守", sx + ss / 2, sy + ss / 2 + 2);
        ctx.restore();
      } else if (isGinza) {
        // Sculpted Glossy Crimson Wax Seal Medallion
        var wx = W - 374, wy = H - 196, wr = 44;
        ctx.save();
        var wg = ctx.createRadialGradient(wx - 12, wy - 14, 6, wx, wy, wr + 6);
        wg.addColorStop(0, "#b82924");
        wg.addColorStop(0.55, "#7e1512");
        wg.addColorStop(1, "#440807");
        ctx.beginPath();
        ctx.arc(wx, wy, wr + 4, 0, Math.PI * 2);
        ctx.fillStyle = wg;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(wx, wy, wr - 7, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255, 212, 188, 0.35)";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "rgba(248, 224, 198, 0.78)";
        ctx.font = '700 28px "Noto Serif SC", serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("守", wx, wy + 1);
        ctx.restore();
      } else {
        // Minimalist Tokyo Architectural Emblem Seal
        var tx = W - 374, ty = H - 196;
        ctx.save();
        ctx.strokeStyle = "rgba(227, 149, 90, 0.62)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(tx, ty, 38, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#e3955a";
        ctx.font = '600 18px ui-monospace, Menlo, monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("45F", tx, ty - 7);
        ctx.fillStyle = "#b8cde4";
        ctx.font = '500 13px ui-monospace, Menlo, monospace';
        ctx.fillText("TOKYO", tx, ty + 12);
        ctx.restore();
      }
    }

    function openQuoteCard(text) {
      if (!qModal) return;
      qText = (text || "").trim().slice(0, 260);
      if (!qText) return;
      drawQuoteCard();
      qModal.classList.add("open");
      qModal.setAttribute("aria-hidden", "false");
    }
    function closeQuoteCard() {
      if (!qModal) return;
      qModal.classList.remove("open");
      qModal.setAttribute("aria-hidden", "true");
    }
    if (qClose) qClose.addEventListener("click", closeQuoteCard);
    if (qModal) qModal.addEventListener("click", function (e) {
      if (e.target === qModal) closeQuoteCard();
    });
    document.querySelectorAll("[data-qcard-style]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        qStyle = btn.getAttribute("data-qcard-style") || "dark";
        document.querySelectorAll("[data-qcard-style]").forEach(function (b) {
          b.classList.toggle("active", b === btn);
        });
        drawQuoteCard();
      });
    });
    if (qDl) {
      qDl.addEventListener("click", function () {
        if (!qCanvas) return;
        var a = document.createElement("a");
        a.href = qCanvas.toDataURL("image/png");
        a.download = "benlei-shishou-quote-card.png";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      });
    }
    if (qCopy) {
      qCopy.addEventListener("click", function () {
        var str = qText;
        if (share) {
          var info = share.payload(qText, currentEpLabel, currentEpUrl);
          str = info.full + "\n出品：挖矿小企鹅 https://x.com/goupenguin\n" + info.url;
        }
        copyText(str, function () {
          var old = qCopy.textContent;
          qCopy.textContent = "✓ 已复制";
          setTimeout(function () { qCopy.textContent = old; }, 1800);
        });
      });
    }

    // Add quick-clip & card buttons to every blockquote in article
    var articleBody = document.getElementById("articleBody");
    // Living Woven Crimson Silk Bookmark Ribbon (Desktop >= 1120px only!)
    var ribbon = document.getElementById("silkRibbon");
    if (articleBody && ribbon) {
      var updateRibbonLen = function () {
        if (window.innerWidth < 1120) return;
        var docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        var pct = Math.max(0, Math.min(1, (window.scrollY || 0) / docH));
        ribbon.style.height = Math.round(68 + pct * 124) + "px";
      };
      updateRibbonLen();
      window.addEventListener("scroll", updateRibbonLen, { passive: true });
      window.addEventListener("resize", updateRibbonLen);
      ribbon.addEventListener("click", function () {
        ribbon.classList.add("is-pulled");
        setTimeout(function () { ribbon.classList.remove("is-pulled"); }, 320);

        // Take the prose crossing the reading line, skipping controls and hidden panels.
        var line = window.innerHeight * 0.28;
        var best, distance = Infinity;
        articleBody.querySelectorAll(":scope > p").forEach(function (paragraph) {
          var box = paragraph.getBoundingClientRect();
          if (!box.height || !paragraph.textContent.trim()) return;
          var gap = Math.max(box.top - line, line - box.bottom, 0);
          if (gap < distance) { best = paragraph; distance = gap; }
        });
        if (!best) return openNoteModal("", null, ribbon);
        var range = document.createRange();
        range.selectNodeContents(best);
        openNoteModal(best.innerText.trim(), window.ReaderAnchor.capture(range), ribbon);
      });
    }

    if (articleBody) {
      articleBody.querySelectorAll("blockquote").forEach(function (bq) {
        var txt = (bq.textContent || "").trim();
        if (txt.length < 14 || txt.indexOf("汇率说明") !== -1) return;
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "bq-clip-btn";
        btn.textContent = "＋ 摘录金句";
        btn.addEventListener("click", function () {
          openNoteModal(txt, null, btn);
        });
        bq.appendChild(btn);

        var cbtn = document.createElement("button");
        cbtn.type = "button";
        cbtn.className = "bq-clip-btn";
        cbtn.style.marginLeft = "6px";
        cbtn.textContent = "生成分享卡";
        cbtn.addEventListener("click", function () {
          openQuoteCard(txt);
        });
        bq.appendChild(cbtn);
      });

      // Selection actions stay out of sight until the reader chooses text.
      var selNoteBtn = document.getElementById("selPopNote");
      var selCardBtn = document.getElementById("selPopCard");
      var selShareBtn = document.getElementById("selPopShare");
      if (selShareBtn && share) selShareBtn.addEventListener("click", function () {
        hideSelectionPop();
        if (pendingQuote) share.open(pendingQuote, currentEpLabel, currentEpUrl);
      });

      function hideSelectionPop() {
        if (selPop) {
          selPop.classList.remove("visible");
          selPop.setAttribute("aria-hidden", "true");
        }
      }

      function checkSelection() {
        if (!selPop) return;
        var sel = window.getSelection ? window.getSelection() : null;
        if (!sel || sel.isCollapsed || !sel.rangeCount) {
          hideSelectionPop();
          return;
        }
        var txt = sel.toString().trim();
        if (txt.length < 8 || !articleBody.contains(sel.getRangeAt(0).commonAncestorContainer)) {
          hideSelectionPop();
          return;
        }
        pendingQuote = Array.from(txt).slice(0, 600).join("");
        selectionAnchor = window.ReaderAnchor.capture();
        var rect = sel.getRangeAt(0).getBoundingClientRect();
        selPop.classList.add("visible");
        var width = selPop.offsetWidth, height = selPop.offsetHeight;
        var top = rect.top - height - 8;
        if (top < 8) top = Math.min(rect.bottom + 8, window.innerHeight - height - 8);
        var left = Math.min(window.innerWidth - width - 8, rect.left + (rect.width - width) / 2);
        selPop.style.top = Math.max(8, top) + "px";
        selPop.style.left = Math.max(8, left) + "px";
        selPop.setAttribute("aria-hidden", "false");
      }

      document.addEventListener("mouseup", function (e) {
        if (!selPop || !selPop.contains(e.target)) checkSelection();
      });
      document.addEventListener("touchend", function (e) {
        if (!articleBody.contains(e.target)) return;
        setTimeout(checkSelection, 120);
      });
      document.addEventListener("selectionchange", function () {
        if (window.getSelection().isCollapsed) hideSelectionPop();
      });

      if (selPop) {
        selPop.addEventListener("mousedown", function (e) { e.preventDefault(); });
      }
      if (selNoteBtn) {
        selNoteBtn.addEventListener("click", function () {
          hideSelectionPop();
          if (pendingQuote) openNoteModal(pendingQuote, selectionAnchor);
        });
      }
      if (selCardBtn) {
        selCardBtn.addEventListener("click", function () {
          hideSelectionPop();
          if (pendingQuote) openQuoteCard(pendingQuote);
        });
      }
      window.addEventListener("scroll", hideSelectionPop, { passive: true });
    }

    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        var md = buildMarkdown(loadBookmarks());
        copyText(md, function () {
          var old = copyBtn.textContent;
          copyBtn.textContent = "✓ 已复制 Markdown";
          setTimeout(function () { copyBtn.textContent = old; }, 2000);
        });
      });
    }

    if (dlBtn) {
      dlBtn.addEventListener("click", function () {
        var md = buildMarkdown(loadBookmarks());
        var blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "benlei-shishou-notes.md";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        if (!loadBookmarks().length) return;
        if (window.confirm("确定清空所有本地保存的书签与笔记吗？")) {
          saveBookmarks([]);
        }
      });
    }

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !e.isComposing && e.keyCode !== 229) {
        closeDrawer();
        closeNoteModal();
        closeQuoteCard();
      }
    });

    renderDrawer();
  }

  /* =========================================================
   * STATIC FULL-TEXT SEARCH MODAL (search_index.json + Ctrl/Cmd+K)
   * ========================================================= */
  function initSearch() {
    var modal = document.getElementById("searchModal");
    var input = document.getElementById("searchInput");
    var meta = document.getElementById("searchMeta");
    var resultsEl = document.getElementById("searchResults");
    var closeBtn = document.getElementById("searchClose");
    if (!modal || !input) return;

    var dialog = readerDialog(modal, "全文搜索");
    input.setAttribute("aria-label", "搜索本书");
    var indexCache = null;
    var activeIdx = 0;
    var lastHits = [];

    // Match the original text once. Never search inside markup or HTML entities.
    function highlighter(terms) {
      if (!terms.length) return escHtml;
      var pattern = new RegExp(terms.slice().sort(function (a, b) {
        return b.length - a.length;
      }).map(function (term) {
        return term.replace(/[.*+?^$()|[\]{}\\]/g, "\\$&");
      }).join("|"), "gi");
      return function (text) {
        var html = "", start = 0;
        for (var match of text.matchAll(pattern)) {
          html += escHtml(text.slice(start, match.index)) + "<mark>" + escHtml(match[0]) + "</mark>";
          start = match.index + match[0].length;
        }
        return html + escHtml(text.slice(start));
      };
    }

    function makeSnippet(text, terms, highlight) {
      if (!text) return "";
      var low = text.toLowerCase();
      var pos = -1;
      for (var i = 0; i < terms.length; i++) {
        var idx = low.indexOf(terms[i].toLowerCase());
        if (idx !== -1 && (pos === -1 || idx < pos)) pos = idx;
      }
      var start = pos > 40 ? pos - 38 : 0;
      var slice = text.slice(start, start + 150);
      return (start > 0 ? "…" : "") + highlight(slice) + (start + 150 < text.length ? "…" : "");
    }

    var loading = null;
    var querySeq = 0;
    meta.setAttribute("role", "status");
    function ensureIndex() {
      if (!loading) {
        loading = fetch("./search_index.json").then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json();
        }).then(function (data) {
          if (!Array.isArray(data?.entries) || !data.entries.every(function (entry) {
            return entry && ["title", "heading", "text", "url"].every(function (key) {
              return typeof entry[key] === "string";
            });
          })) throw new Error("invalid index");
          indexCache = data.entries;
        }).finally(function () {
          loading = null;
        });
      }
      return loading;
    }

    function showIndexError(error) {
      if (location.protocol === "file:") {
        meta.textContent = "直接打开本地文件时无法读取索引，请从书房网址打开本书。";
      } else if (navigator.onLine === false) {
        meta.textContent = "当前离线，未能读取本书索引。请联网后重试。";
      } else if (/^HTTP \d+$/.test(error.message)) {
        meta.textContent = "暂时无法加载本书索引（" + error.message + "），请稍后重试。";
      } else if (error instanceof TypeError) {
        meta.textContent = "未能连接到书房，请检查网络后重试。";
      } else {
        meta.textContent = "本书索引无法读取，请重新加载。";
      }
      var retry = document.createElement("button");
      retry.type = "button";
      retry.className = "sb-btn";
      retry.textContent = "重新加载";
      retry.addEventListener("click", function () {
        input.focus();
        runQuery();
      });
      resultsEl.replaceChildren(retry);
    }

    async function runQuery() {
      var seq = ++querySeq;
      var q = input.value.trim();
      if (!indexCache) {
        lastHits = [];
        resultsEl.replaceChildren();
        meta.textContent = "正在加载本书索引…";
        try {
          await ensureIndex();
        } catch (error) {
          if (seq === querySeq) showIndexError(error);
          return;
        }
        if (seq !== querySeq) return;
      }
      var entries = indexCache;
      if (!q) {
        lastHits = entries.slice(0, 8);
        meta.textContent = "已索引 " + entries.length + " 个小节 · 试试搜索“5848”“0373”“Jay Min”“195,113”“鲍耶”";
        renderHits(lastHits, []);
        return;
      }
      var terms = Array.from(new Set(q.split(/\s+/)));
      var scored = [];
      entries.forEach(function (item) {
        var hayTitle = (item.title + " " + item.heading + " " + (item.badge || "")).toLowerCase();
        var hayText = (item.text || "").toLowerCase();
        var score = 0;
        var matchedAll = true;
        for (var i = 0; i < terms.length; i++) {
          var t = terms[i].toLowerCase();
          var inTitle = hayTitle.indexOf(t) !== -1;
          var inText = hayText.indexOf(t) !== -1;
          if (!inTitle && !inText) {
            matchedAll = false;
            break;
          }
          if (inTitle) score += 8;
          if (inText) score += 3;
        }
        if (matchedAll && score > 0) scored.push({ item: item, score: score });
      });
      scored.sort(function (a, b) { return b.score - a.score; });
      lastHits = scored.slice(0, 24).map(function (x) { return x.item; });
      activeIdx = 0;
      meta.textContent = "找到 " + scored.length + " 处相关匹配" + (scored.length > 24 ? "（展示前 24 条）" : "");
      renderHits(lastHits, terms);
    }

    function visitHit(item, terms) {
      closeModal();
      if (!item) return;
      var snippet = (item.text || "").toLowerCase();
      var first = terms.filter(function(t) {return snippet.includes(t.toLowerCase());})
        .sort(function(a,b) {return snippet.indexOf(a.toLowerCase()) - snippet.indexOf(b.toLowerCase());})[0];
      window.DeepReadJourney.open(item.url, first || (terms.length && item.url.includes("#") ? terms[0] : ""));
    }

    function renderHits(list, terms) {
      activeIdx = 0;
      resultsEl.scrollTop = 0;
      if (!list.length) {
        resultsEl.innerHTML = '<div style="padding:28px;text-align:center;color:var(--muted);font-size:14px;">没有找到匹配内容，换个关键词试试。</div>';
        return;
      }
      var highlight = highlighter(terms);
      var html = "";
      list.forEach(function (it, idx) {
        html +=
          '<a class="search-item' + (idx === activeIdx ? " active" : "") + '" href="' + escHtml(it.url) + '" data-sidx="' + idx + '">' +
          '  <div class="search-item-top">' +
          '    <span class="search-badge">' + escHtml(it.badge) + "</span>" +
          '    <span class="search-item-title">' + highlight(it.title) + "</span>" +
          "  </div>" +
          '  <div class="search-item-sub">' + escHtml(it.volume) + " · " + highlight(it.heading) + "</div>" +
          '  <div class="search-item-snip">' + makeSnippet(it.text, terms, highlight) + "</div>" +
          "</a>";
      });
      resultsEl.innerHTML = html;
      resultsEl.querySelectorAll(".search-item").forEach(function (a, idx) {
        a.addEventListener("focus", function () {
          activeIdx = idx;
          syncActive();
        });
        a.addEventListener("click", function (e) {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          visitHit(list[idx], terms);
        });
      });
    }

    function openModal(event) {
      dialog.open(input, event && event.currentTarget);
      input.select();
      runQuery();
    }

    function closeModal() {
      ++querySeq;
      dialog.close();
    }

    document.querySelectorAll("[data-open-search]").forEach(function (btn) {
      btn.addEventListener("click", openModal);
    });
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeModal();
    });
    input.addEventListener("input", runQuery);

    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (modal.classList.contains("open")) closeModal();
        else if (!document.querySelector('dialog[open], [aria-modal="true"][aria-hidden="false"]')) openModal();
        return;
      }
      if (!modal.classList.contains("open") || e.isComposing || e.keyCode === 229) return;
      if (e.key === "Escape") {
        e.preventDefault(); // A search field's native Escape would clear the query after closing.
        closeModal();
      } else if (e.target !== input) {
        return; // Tabbed links, the close button and retry use their native Enter action.
      } else if (e.key === "ArrowDown" && lastHits.length) {
        e.preventDefault();
        activeIdx = (activeIdx + 1) % lastHits.length;
        syncActive(true);
      } else if (e.key === "ArrowUp" && lastHits.length) {
        e.preventDefault();
        activeIdx = (activeIdx - 1 + lastHits.length) % lastHits.length;
        syncActive(true);
      } else if (e.key === "Enter" && lastHits[activeIdx]) {
        e.preventDefault();
        visitHit(lastHits[activeIdx], input.value.trim().split(/\s+/).filter(Boolean));
      }
    });

    function syncActive(reveal) {
      resultsEl.querySelectorAll(".search-item").forEach(function (el, idx) {
        el.classList.toggle("active", idx === activeIdx);
        if (reveal && idx === activeIdx) el.scrollIntoView({ block: "nearest" });
      });
    }
  }

  /* =========================================================
   * WAR ROOM DASHBOARD (docs/dashboard.html)
   * ========================================================= */
  /* =========================================================
   * BOOK 2 INTERACTIVE EXHIBITS (对读 Tab Switcher)
   * ========================================================= */
  function initDashboard() {}
  var SANDBOX_REGISTRY = {};

  function initExhibits() {
    document.querySelectorAll("[data-exhibit]").forEach(function (box) {
      var tabs = Array.prototype.slice.call(box.querySelectorAll('[role="tab"]'));
      var panels = Array.prototype.slice.call(box.querySelectorAll('[role="tabpanel"]'));
      if (!tabs.length) return;
      function activate(idx) {
        tabs.forEach(function (btn, i) {
          var on = i === idx;
          btn.setAttribute("aria-selected", on ? "true" : "false");
          btn.setAttribute("tabindex", on ? "0" : "-1");
        });
        panels.forEach(function (pan, i) { pan.hidden = i !== idx; });
      }
      tabs.forEach(function (btn, idx) {
        btn.addEventListener("click", function () { activate(idx); });
        btn.addEventListener("keydown", function (e) {
          if (e.key === "ArrowRight") { e.preventDefault(); var n = (idx + 1) % tabs.length; activate(n); tabs[n].focus(); }
          else if (e.key === "ArrowLeft") { e.preventDefault(); var pr = (idx - 1 + tabs.length) % tabs.length; activate(pr); tabs[pr].focus(); }
        });
      });
      activate(0);
    });
  }

  function initVisitorStats() {
    var body = document.body;
    var badge = document.getElementById("pageStatBadge");
    var pvEl = document.getElementById("statPageViews");
    var onlineWrap = document.getElementById("statOnlineWrap");
    var onlineEl = document.getElementById("statOnlineNow");
    var siteStatEl = document.getElementById("footerSiteStat");
    var sitePvEl = document.getElementById("statSiteViews");
    var apiUrl = (body.getAttribute("data-stats-api") || "").trim();
    var statKey = body.getAttribute("data-stat-key") || "index";

    function fmtNum(n) {
      var num = Number(n);
      if (!isFinite(num) || num <= 0) return "";
      return num.toLocaleString("en-US");
    }

    function showStats(pageViews, siteViews, onlineNow) {
      if (!badge || !pvEl) return;
      var pvTxt = fmtNum(pageViews);
      if (pvTxt) {
        pvEl.textContent = pvTxt;
        badge.classList.remove("is-hidden");
      }
      var svTxt = fmtNum(siteViews);
      if (svTxt && siteStatEl && sitePvEl) {
        sitePvEl.textContent = svTxt;
        siteStatEl.classList.remove("is-hidden");
      }
      var onTxt = fmtNum(onlineNow);
      if (onlineWrap) onlineWrap.classList.toggle("is-hidden", !onTxt);
      if (onTxt && onlineWrap && onlineEl) {
        onlineEl.textContent = onTxt;
        onlineWrap.classList.remove("is-hidden");
        badge.classList.remove("is-hidden");
      }
    }

    if (apiUrl) {
      if (window.DeepReadClock) {
        window.DeepReadClock.start(apiUrl, statKey, function (d) {
          showStats(d.pageViews, d.siteViews, d.onlineNow);
        }, window.DeepReadDiary?.tick);
      }
      return;
    }

    // Mode 2: Busuanzi Zero-Config Fallback (Real Cumulative Per-Page & Site PV)
    if (window.location.protocol !== "http:" && window.location.protocol !== "https:") return;

    var sink = document.createElement("div");
    sink.style.display = "none";
    sink.setAttribute("aria-hidden", "true");
    sink.innerHTML =
      '<span id="busuanzi_value_page_pv"></span>' +
      '<span id="busuanzi_value_site_pv"></span>';
    document.body.appendChild(sink);

    var tries = 0;
    var poll = setInterval(function () {
      tries += 1;
      var pEl = document.getElementById("busuanzi_value_page_pv");
      var sEl = document.getElementById("busuanzi_value_site_pv");
      var pv = pEl ? Number((pEl.textContent || "").replace(/,/g, "").trim()) : 0;
      var sv = sEl ? Number((sEl.textContent || "").replace(/,/g, "").trim()) : 0;
      if (pv > 0 || sv > 0) {
        showStats(pv, sv, 0);
        clearInterval(poll);
      } else if (tries >= 30) {
        clearInterval(poll);
      }
    }, 300);

    var sc = document.createElement("script");
    sc.async = true;
    sc.src = "https://busuanzi.ibruce.info/busuanzi/2.3/busuanzi.pure.mini.js";
    sc.onerror = function () { clearInterval(poll); };
    document.head.appendChild(sc);
  }

  /* =========================================================
   * LUXURY SKEUOMORPHIC WALNUT BOOKSHELF & 60FPS SPRING PHYSICS
   * ========================================================= */
  function initStudyBookshelf() {}

  function initReaderAtmosphereAndPageTurn() {
    var root = document.documentElement;
    var modes = ["pure", "warm", "rain"];
    var prefersReduced = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false;

    var cur = root.getAttribute("data-ambient") || "pure";
    if (modes.indexOf(cur) < 0) cur = "pure";

    function syncAmbButtons() {
      document.querySelectorAll("[data-set-ambient]").forEach(function (btn) {
        const active = btn.dataset.setAmbient === cur;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-pressed",String(active));
      });
    }
    // Only a wide window in winter-rain mode needs a renderer. A late decode
    // after a theme change, a fold or a slow connection cannot reopen the pane.
    const glassHost = document.getElementById("readerAmbientRain");
    const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
    let rendererLoad, rainSurface, rainImage, generation = 0;
    function loadGlass() {
      if (window.StudyRain) return Promise.resolve(window.StudyRain);
      if (!rendererLoad) rendererLoad = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "rain-glass.js";
        script.onload = () => resolve(window.StudyRain);
        script.onerror = () => { script.remove(); rendererLoad = null; reject(); };
        document.head.appendChild(script);
      });
      return rendererLoad;
    }
    function syncGlass(active) {
      const key = ++generation;
      if (!active || !glassHost || motionQuery.matches) {
        rainSurface?.configure(null);
        return;
      }
      if (!rainImage) {
        rainImage = new Image();
        rainImage.src = "../assets/study/bg_tokyo_neon.jpg";
      }
      Promise.all([loadGlass(), rainImage.decode()]).then(([api]) => {
        if (key !== generation || !api) return;
        rainSurface ||= api.makeSurface(glassHost, true);
        rainSurface.configure(rainImage, false);
      }).catch(() => {
        if (key === generation) { rainImage = null; rainSurface?.configure(null); }
      });
    }
    function syncRoomPlate() {
      var theme = root.getAttribute("data-theme");
      var scene = root.getAttribute("data-room") || "tokyo";
      var light = root.getAttribute("data-room-light") || "on";
      var amb = root.getAttribute("data-ambient") || "warm";
      var wide = window.innerWidth > 960;
      var save = navigator.connection && navigator.connection.saveData;
      if (!wide || save || amb === "pure" || (amb !== "rain" && theme !== "dark" && theme !== "oled")) {
        syncGlass(false);
        root.removeAttribute("data-room-photo");
        return;
      }
      var file = "bg_tokyo_warm.jpg";
      if (amb === "rain") file = "bg_tokyo_neon.jpg";
      else if (scene === "locker" || scene === "ginza") file = light === "off" ? "bg_locker_dim.jpg" : "bg_locker_warm.jpg";
      else if (scene === "mayfair") file = light === "off" ? "bg_mayfair_dim.jpg" : "bg_mayfair_warm.jpg";
      else if (scene === "manhattan") file = light === "off" ? "bg_manhattan_dim.jpg" : "bg_manhattan_warm.jpg";
      else file = light === "off" ? "bg_tokyo_neon.jpg" : "bg_tokyo_warm.jpg";
      root.style.setProperty("--room-plate", "url('../assets/study/" + file + "')");
      root.setAttribute("data-room-photo", "1");
      syncGlass(amb === "rain");
    }
    syncAmbButtons();
    syncRoomPlate();
    window.addEventListener("mag-theme-change", syncRoomPlate);
    let resizeFrame = 0;
    window.addEventListener("resize", () => {
      if (resizeFrame) return;
      resizeFrame = requestAnimationFrame(() => { resizeFrame = 0; syncRoomPlate(); });
    }, {passive:true});
    navigator.connection?.addEventListener?.("change", syncRoomPlate);
    motionQuery.addEventListener?.("change", () => {
      prefersReduced = motionQuery.matches;
      syncRoomPlate();
    });
    {
      var roomPlate = document.getElementById("roomPlate");
      var roomTick = false;
      window.addEventListener("scroll", function () {
        if (prefersReduced || !roomPlate || root.getAttribute("data-room-photo") !== "1" || roomTick) return;
        roomTick = true;
        requestAnimationFrame(function () {
          roomTick = false;
          if (document.hidden) return;
          var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
          var p = Math.max(0, Math.min(1, (window.scrollY || 0) / max));
          roomPlate.style.setProperty("--room-y", (36 + p * 10).toFixed(2) + "%");
        });
      }, { passive: true });
    }

    var ICO_MUTE = '<svg class="ed-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.2h2.4L8.6 3.5v9L5.4 9.8H3V6.2Z"/><path d="M11.2 6.2l2.5 3.6M13.7 6.2l-2.5 3.6"/></svg>';
    var ICO_SOUND = '<svg class="ed-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.2h2.4L8.6 3.5v9L5.4 9.8H3V6.2Z"/><path d="M11 5.8a3.2 3.2 0 0 1 0 4.4"/><path d="M12.7 4.2a5.4 5.4 0 0 1 0 7.6"/></svg>';

    const readingSound = window.StudySound?.attach(document.getElementById("readerAudioToggle"), ICO_SOUND, ICO_MUTE);

    document.querySelectorAll("[data-set-ambient]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const next = btn.dataset.setAmbient;
        if (!modes.includes(next) || cur === next) return;
        cur = next;
        root.setAttribute("data-ambient", cur);
        try { localStorage.setItem("b2-mag-ambient", cur); } catch (e) {}
        syncAmbButtons();
        syncRoomPlate();
        readingSound?.scene();
      });
    });

  }

  function boot() {
    initShell();
    const setCurrency = initAaPanel();
    initTriCurrencySwitcher(setCurrency);
    initInlineEntities();
    window.DeepReadJourney.init();
    initReadingProgress();
    initBookmarks();
    initSearch();
    initDashboard();
    if (document.prerendering) document.addEventListener("prerenderingchange",initVisitorStats,{once:true});
    else initVisitorStats();
    initStudyBookshelf();
    initExhibits();
    initReaderAtmosphereAndPageTurn();

    Object.keys(SANDBOX_REGISTRY).forEach(function (key) {
      var mount = document.getElementById("sandbox-" + key);
      if (mount) SANDBOX_REGISTRY[key](mount);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();

document.addEventListener("click",function(e){var a=e.target.closest("a[href='../index.html']");if(a){try{localStorage.setItem("dr-study-scene","locker");}catch(_){}}});
