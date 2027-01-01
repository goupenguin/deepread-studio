/* Editorial Reading Platform Runtime: Search, Progress, Bookmarks, War Room & 12 Experiments */
(function () {
  "use strict";

  var FX_USD_PER_JPY = 1 / 80;
  var FX_CNY_PER_JPY = 6.8 / 80;
  var STORAGE_READ = "mag-read-eps-v1";
  var STORAGE_BM = "mag-bookmarks-v1";
  var STORAGE_LAST = "mag-last-read-v2";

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
        try { localStorage.setItem("mag-sidebar-collapsed", nowCollapsed ? "1" : "0"); } catch (e) {}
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
      var curCurrency = root.getAttribute("data-currency") || "JPY";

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
      try { localStorage.setItem("mag-currency", nextCur); } catch (e) {}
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
          localStorage.setItem("mag-theme", next);
          localStorage.setItem("mag-theme-gen", "night");
        } catch (e) {}
        syncActiveStates();
        window.dispatchEvent(new CustomEvent("mag-theme-change", { detail: { theme: next } }));
      });
    });

    document.querySelectorAll("[data-set-font]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var next = btn.getAttribute("data-set-font");
        root.setAttribute("data-font", next);
        try { localStorage.setItem("mag-font", next); } catch (e) {}
        syncActiveStates();
      });
    });

    document.querySelectorAll("[data-set-size]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var next = btn.getAttribute("data-set-size");
        root.setAttribute("data-size", next);
        try { localStorage.setItem("mag-size", next); } catch (e) {}
        syncActiveStates();
      });
    });

    document.querySelectorAll("[data-set-lh]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var next = btn.getAttribute("data-set-lh");
        root.setAttribute("data-lh", next);
        try { localStorage.setItem("mag-lh", next); } catch (e) {}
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
  var ENTITY_PROFILES = [
    {
      names: ["井川髙雄", "井川高雄"],
      title: "井川髙雄（通用写作井川高雄）",
      role: "大王制纸二代掌门 · 井川意高之父",
      bio: "铁腕家长与造纸实业家。2011 年 3 月最早察觉儿子借出 20 亿日元；2019 年 9 月离世，三回忌后书房现绝笔字条，痛斥继任管理层夺走家族基业。",
      links: [{ label: "EP 03 爱媛家风", href: "ep03.html" }, { label: "EP 17 老父绝笔", href: "ep17.html" }]
    },
    {
      names: ["井川俊高"],
      title: "井川俊高",
      role: "老父井川高雄亲弟 · 意高亲叔父",
      bio: "大王制纸家族内部倒戈的关键人物。事发后与职业经理人佐光正义结盟，成为家族失去控股权的内部裂口。",
      links: [{ label: "EP 15 股权暗战", href: "ep15.html" }, { label: "全案作战室", href: "dashboard.html" }]
    },
    {
      names: ["佐光正义"],
      title: "佐光正义",
      role: "继任大王制纸社长 · 职业经理人派核心",
      bio: "井川意高离任后掌舵公司。2015 年 9 月主导突袭发行 300 亿日元可转债，一举稀释对手持股，彻底改写大王制纸权力版图。",
      links: [{ label: "EP 15–16 政变暗战", href: "ep16.html" }, { label: "全案作战室", href: "dashboard.html" }]
    },
    {
      names: ["北越纪州", "北越制纸"],
      title: "北越纪州制纸（现北越集团）",
      role: "同业劲敌 · 21% 持股大股东",
      bio: "2012 年联合井川家族吃进大王制纸逾 20% 股份并跻身权益法适用公司；2015 年遭 300 亿可转债突袭后，起诉大王 13 名董事索赔 88 亿日元，2018 年一审败诉。",
      links: [{ label: "EP 15 上篇", href: "ep15.html" }, { label: "EP 16 可转债战", href: "ep16.html" }]
    },
    {
      names: ["叠码仔 K 氏", "K 氏"],
      title: "叠码仔 K 氏（澳门贵宾厅中介）",
      role: "澳门银河顶层套房操盘人",
      bio: "以 800 万港币预存门槛、1% 洗码返点与无息复写纸借条为井川提供超高额度赊账，甚至无视他填写的空银行账户，打造零痛感信用陷阱。",
      links: [{ label: "EP 02 叠码江湖", href: "ep02.html" }]
    },
    {
      names: ["堀江贵文"],
      title: "堀江贵文（Livedoor 前社长）",
      role: "昔日狱友兼商业红人 · 2025 公开决裂",
      bio: "井川入狱时第一时间寄去东京拘置所厚坐垫；出狱后合写《东大から刑务所へ》并一起打剃光头麻将。2025 年 10 月因线上言论冲突与井川公开断交。",
      links: [{ label: "EP 12 出狱夜", href: "ep12.html" }, { label: "EP 22 公开决裂", href: "ep22.html" }]
    },
    {
      names: ["佐野真一"],
      title: "佐野真一",
      role: "日本著名非虚构作家",
      bio: "在丑闻爆发后抢先出版追踪报道书，却被井川意高在《熔ける》中逐条抓出“水蒸气烟囱”“写错父亲正字”“智利谣言”等多处硬伤。",
      links: [{ label: "EP 10 打假实录", href: "ep10.html" }]
    },
    {
      names: ["水原一平"],
      title: "水原一平",
      role: "大谷翔平前贴身翻译 · 跨案对照①",
      bio: "非法体育博彩累计下注约 19,000 次、净亏约 4,070 万美元，盗转近 1,700 万美元。2025 年 2 月被判 57 个月联邦实刑，与井川形成跨越十三年的镜像。",
      links: [{ label: "EP 19 跨案对照", href: "ep19.html" }, { label: "EP 20 四大案", href: "ep20.html" }]
    },
    {
      names: ["尼克·里森", "巴林银行"],
      title: "尼克·里森 × 巴林银行",
      role: "1995 年金融爆仓经典样本",
      bio: "借 88888 错误账户隐藏亏损、不断加仓翻本，1995 年阪神大地震后亏空 8.27 亿英镑（约 13 亿美元），击垮 233 年老牌投行。",
      links: [{ label: "EP 20 华尔街对照", href: "ep20.html" }]
    },
    {
      names: ["比尔·黄", "Archegos"],
      title: "比尔·黄 × Archegos",
      role: "2021 年百亿美元家族基金爆仓案",
      bio: "通过总收益互换（TRS）暗堆约 1,600 亿美元超高杠杆头寸，连胜时不停加仓，2021 年爆仓导致多家华尔街投行坏账超 90–100 亿美元，2024 年被判 18 年重刑。",
      links: [{ label: "EP 20 华尔街对照", href: "ep20.html" }]
    },
    {
      names: ["德勤"],
      title: "德勤审计法人（Deloitte Tohmatsu）",
      role: "大王制纸外部法定审计机构",
      bio: "2010–2011 年间三次对涉案财报与季报出具放行意见，未能穿透 7 家子公司的短期借贷资金流向，后成为日本公司治理改革的经典反面教材。",
      links: [{ label: "EP 08 审计失守", href: "ep08.html" }]
    },
    {
      names: ["大椿裕子"],
      title: "大椿裕子",
      role: "日本社民党参议员 · 2025 名誉侵权案原告",
      bio: "因井川意高在 X 平台的过激言论提起民事诉讼；2025 年 6 月法院判井川败诉并赔偿 55 万日元，成为流量时代“炎上失控”的标志节点。",
      links: [{ label: "EP 22 炎上代价", href: "ep22.html" }]
    }
  ];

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
    var totalEps = Number(body.getAttribute("data-total-eps") || "24") || 24;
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
        el.textContent = "已读 " + count + " / " + totalEps + " 集";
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
          if (tx) tx.textContent = done ? "本集已读" : "标记本集已读";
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
          localStorage.setItem("mag-pos-" + currentEp, JSON.stringify(payload));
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
          saved = pin?.epKey === currentEp ? pin : JSON.parse(localStorage.getItem("mag-pos-" + currentEp)) || loadLastRead();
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
    var currentEpUrl = document.body.getAttribute("data-ep-url") || "bookshelf.html";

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
      var lines = ["# 《百亿深渊》个人阅读摘录与笔记", "出品：挖矿小企鹅（https://x.com/goupenguin） · https://goupenguin.github.io/deepread-studio/", ""];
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
      ctx.fillText("EX LIBRIS  ·  天价赌局  ·  VOL. I", 112, 144);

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
        ctx.fillText("渊", sx + ss / 2, sy + ss / 2 + 2);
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
        ctx.fillText("渊", wx, wy + 1);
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
        a.download = "tokeru-quote-card.png";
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
        a.download = "tokeru-reading-notes.md";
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
        meta.textContent = "已索引 " + entries.length + " 个小节 · 试试搜索“赤平制纸”“可转债”“水原一平”“华克山庄”";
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
  function initDashboard() {
    var root = document.getElementById("dashboard-app");
    if (!root) return;

    var chars = [
      {
        id: "mototaka", name: "井川意高", short: "井川意高", role: "核心当事人 · 大王制纸前会长",
        x: 340, y: 215, r: 34, color: "#b33a2b",
        money: "累计拆借 106.8 亿日元（=1.335 亿美元=9.08 亿人民币）；起诉 55.3 亿日元（=6912.5 万美元=4.70 亿人民币）",
        turn: "东大法学部毕业，亲手带队打赢 900 亿赤字翻身仗；却在 16 个月内把 7 家子公司拖进澳门与新加坡牌桌，获实刑 4 年，出狱后华克山庄 30 天燃尽执念，最终转战自媒体。",
        relations: "井川髙雄（父子高压）、佐光正义（权力反噬）、澳门叠码仔 K 氏（信贷通道）、堀江贵文（长野狱友）",
        eps: [
          { label: "EP 01 · 新加坡 48 小时", url: "ep01.html" },
          { label: "EP 07 · 106.8 亿账本", url: "ep07.html" },
          { label: "EP 14 · 华克山庄 30 天", url: "ep14.html" },
          { label: "EP 22 · 自媒体下半场", url: "ep22.html" }
        ]
      },
      {
        id: "takao", name: "井川髙雄", short: "井川髙雄", role: "父亲 · 创业二代掌门",
        x: 170, y: 92, r: 26, color: "#b45309",
        money: "家族抵股还债约 29 亿日元（=3625 万美元=2.47 亿人民币），另筹措现金合计偿还 47.5 亿日元",
        turn: "大王制纸长期最高实权者。铁腕家风塑造了儿子的高压紧绷，也留下“家族一声令下、内控形同虚设”的公司文化；事发后被迫让出三代经营权。",
        relations: "井川意高（父子）、井川俊高（兄弟派系）、北越纪州制纸（股权出售对手方）",
        eps: [
          { label: "EP 03 · 爱媛铁腕家风", url: "ep03.html" },
          { label: "EP 04 · 翻身仗与接班", url: "ep04.html" },
          { label: "EP 15 · 股权裂变", url: "ep15.html" }
        ]
      },
      {
        id: "toshitaka", name: "井川俊高", short: "井川俊高", role: "叔父 · 大王制纸前社长",
        x: 110, y: 230, r: 24, color: "#9a3412",
        money: "家族派系持股分散，为北越收购超 20% 股份打开缺口",
        turn: "与兄长髙雄围绕经营权和接班人长期存在分歧。家族内部裂痕让外部资本和职业经理人各自找到借力点，彻底改写公司归属。",
        relations: "井川髙雄（兄弟博弈）、井川意高（叔侄）、佐光正义（管理层改组）",
        eps: [
          { label: "EP 03 · 家族权力格局", url: "ep03.html" },
          { label: "EP 15 · 十年商战序幕", url: "ep15.html" },
          { label: "EP 16 · 可转债攻防", url: "ep16.html" }
        ]
      },
      {
        id: "sako", name: "佐光正义", short: "佐光正义", role: "继任社长 · 职业经理人派",
        x: 525, y: 100, r: 26, color: "#15803d",
        money: "主导发行 300 亿日元（=3.75 亿美元=25.5 亿人民币）可转债，精准击穿北越 20% 红线",
        turn: "井川辞职后接手残局，一方面配合调查切割创始家族，另一方面在资本市场上与北越打响十年攻防战，把大王制纸彻底改造成无实控家族的现代上市公司。",
        relations: "井川意高（继任与切割）、北越纪州制纸（商战死敌）",
        eps: [
          { label: "EP 08 · 内控重建", url: "ep08.html" },
          { label: "EP 15 · 去家族化路线", url: "ep15.html" },
          { label: "EP 16 · 300 亿可转债", url: "ep16.html" },
          { label: "EP 17 · 股权清洗终局", url: "ep17.html" }
        ]
      },
      {
        id: "hokuetsu", name: "北越纪州制纸", short: "北越纪州", role: "战略股东 · 十年商战对手",
        x: 585, y: 240, r: 26, color: "#1d4ed8",
        money: "斥资承接井川家族股份一度持股超 21%，受 300 亿可转债稀释后跌穿 20% 权益法红线",
        turn: "本想借井川丑闻抄底大王制纸、推动日本制纸业大合并，却遭遇管理层强硬反击，在股东大会与金融工程博弈中陷入长达十年的股权僵局。",
        relations: "井川髙雄（受让家族股）、佐光正义（可转债稀释博弈）",
        eps: [
          { label: "EP 15 · 门口的野蛮人", url: "ep15.html" },
          { label: "EP 16 · 20% 权益法红线", url: "ep16.html" },
          { label: "EP 17 · 十年僵局收尾", url: "ep17.html" }
        ]
      },
      {
        id: "junket_k", name: "澳门叠码仔 K 氏", short: "叠码仔 K 氏", role: "贵宾厅中介 · 信用放水推手",
        x: 180, y: 365, r: 24, color: "#7e22ce",
        money: "单次电话即可调度数亿日元级泥码授信，让筹码彻底脱离银行卡痛感",
        turn: "以顶级私人服务和无上限信用授信将井川引入澳门贵宾厅核心圈，把赌局从“带多少玩多少”改写为“先赊筹码、回东京再填窟窿”的无底洞。",
        relations: "井川意高（贵宾厅信用绑架）",
        eps: [
          { label: "EP 02 · 澳门叠码与魔法时刻", url: "ep02.html" },
          { label: "EP 06 · 阈值爬升", url: "ep06.html" },
          { label: "EP 07 · 跨境填洞", url: "ep07.html" }
        ]
      },
      {
        id: "horie", name: "堀江贵文", short: "堀江贵文", role: "长野狱友 · 互联网风云人物",
        x: 345, y: 390, r: 23, color: "#0f766e",
        money: "因活力门事件入狱，与井川同处长野刑务所，出狱后共同成为日本自媒体顶流话题人物",
        turn: "在铁窗里与井川意高近距离交流，成为观察日本检方特搜制度、监狱改造日常与前商业精英重返舆论场的关键见证者。",
        relations: "井川意高（长野刑务所狱友与出狱对谈）",
        eps: [
          { label: "EP 10 · 庭审与入狱", url: "ep10.html" },
          { label: "EP 11 · 长野刑务所日常", url: "ep11.html" },
          { label: "EP 21 · 出狱后的舆论场", url: "ep21.html" }
        ]
      },
      {
        id: "mizuhara", name: "水原一平", short: "水原一平", role: "跨时代对照 · 大谷翔平前翻译",
        x: 520, y: 372, r: 24, color: "#be123c",
        money: "挪用约 1,700 万美元（按全书基准折算约 13.6 亿日元 / 1.156 亿人民币），判处联邦监禁 57 个月",
        turn: "2024 年爆发的跨国镜像案：同样依托单一信任黑箱与庄家赊账信用，在体育博彩中越陷越深，印证失控机制跨越国界与阶层。",
        relations: "井川意高（跨时代心理学与风控镜像对照）",
        eps: [
          { label: "EP 19 · 全球精英失控图谱", url: "ep19.html" },
          { label: "EP 20 · 四大爆仓案对照", url: "ep20.html" }
        ]
      }
    ];

    var edges = [
      { from: "mototaka", to: "takao", label: "父子/接班" },
      { from: "mototaka", to: "toshitaka", label: "叔侄/派系" },
      { from: "takao", to: "toshitaka", label: "家族裂痕" },
      { from: "mototaka", to: "sako", label: "辞职/去家族化" },
      { from: "sako", to: "hokuetsu", label: "300亿可转债攻防" },
      { from: "takao", to: "hokuetsu", label: "家族股权转让" },
      { from: "mototaka", to: "junket_k", label: "贵宾厅赊账信贷" },
      { from: "mototaka", to: "horie", label: "长野狱友" },
      { from: "mototaka", to: "mizuhara", label: "跨时代对照" }
    ];

    var selectedChar = "mototaka";
    var svgWrap = document.getElementById("warNetworkSvgWrap");
    var pillsWrap = document.getElementById("warNetworkPills");
    var dossierEl = document.getElementById("warCharDossier");

    function renderNetwork() {
      var byId = {};
      chars.forEach(function (c) { byId[c.id] = c; });

      var svgParts = ['<svg viewBox="0 0 680 450" role="img" aria-label="大王制纸案 8 位核心人物与机构关系图谱">'];
      edges.forEach(function (e) {
        var a = byId[e.from], b = byId[e.to];
        var active = e.from === selectedChar || e.to === selectedChar;
        var cls = "net-edge" + (active ? " active" : " dim");
        var mx = (a.x + b.x) / 2;
        var my = (a.y + b.y) / 2 - 6;
        svgParts.push('<line class="' + cls + '" x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"></line>');
        if (active) {
          svgParts.push('<text class="net-edge-lbl" x="' + mx + '" y="' + my + '">' + escHtml(e.label) + "</text>");
        }
      });

      chars.forEach(function (c) {
        var sel = c.id === selectedChar;
        svgParts.push(
          '<g class="net-node' + (sel ? " selected" : "") + '" data-char="' + c.id + '" tabindex="0" role="button" aria-label="查看' + escHtml(c.name) + '">' +
          '  <circle cx="' + c.x + '" cy="' + c.y + '" r="' + c.r + '" fill="' + c.color + '" stroke="' + (sel ? "#fbbf24" : "#ffffff") + '" stroke-width="' + (sel ? 3.5 : 2) + '"></circle>' +
          '  <text x="' + c.x + '" y="' + (c.y + 4) + '" fill="#ffffff">' + escHtml(c.short) + "</text>" +
          "</g>"
        );
      });
      svgParts.push("</svg>");
      svgWrap.innerHTML = svgParts.join("");

      pillsWrap.innerHTML = chars.map(function (c) {
        return '<button type="button" class="sb-btn' + (c.id === selectedChar ? " active" : "") + '" data-char="' + c.id + '">' + escHtml(c.name) + "</button>";
      }).join("");

      root.querySelectorAll("[data-char]").forEach(function (el) {
        el.addEventListener("click", function () {
          selectedChar = el.getAttribute("data-char");
          renderNetwork();
        });
      });

      var cur = byId[selectedChar];
      dossierEl.innerHTML =
        '<div class="dossier-head">' +
        '  <h3 class="dossier-name">' + escHtml(cur.name) + "</h3>" +
        '  <span class="dossier-role">' + escHtml(cur.role) + "</span>" +
        "</div>" +
        '<div class="dossier-block"><div class="dossier-block-k">关键资金与数据档案</div>' + escHtml(cur.money) + "</div>" +
        '<div class="dossier-block"><div class="dossier-block-k">命运转折与关键作用</div>' + escHtml(cur.turn) + "</div>" +
        '<div class="dossier-block"><div class="dossier-block-k">核心关系网</div>' + escHtml(cur.relations) + "</div>" +
        '<div class="dossier-block-k" style="margin-top:14px;">直达主要出场集数</div>' +
        '<div class="dossier-eps">' +
        cur.eps.map(function (ep) {
          return '<a class="ep-jump-chip" href="' + escHtml(ep.url) + '">' + escHtml(ep.label) + " →</a>";
        }).join("") +
        "</div>";
    }

    /* Module 2: 2010-2026 Timeline */
    var timelineData = [
      { date: "2010.05", cat: "casino", catLabel: "🎰 牌桌赌局", title: "澳门与新加坡贵宾厅首笔子公司资金入场", desc: "2010 年 5 月 12 日，首笔违规拆借落地。叠码授信叠加连赢“魔法时刻”，让筹码迅速脱离现金痛感。", money: "首阶段单笔突破数亿日元", ep: "ep01.html", epLbl: "EP 01" },
      { date: "2010.10", cat: "casino", catLabel: "🎰 牌桌赌局", title: "新加坡金沙 48 小时百亿豪赌", desc: "一度把筹码堆上 20 亿日元（=2500 万美元=1.70 亿人民币）峰值，随即大幅回撤，大脑参照点彻底锁死在最高点。", money: "峰值 20 亿日元（=2500 万美元=1.70 亿人民币）", ep: "ep01.html", epLbl: "EP 01" },
      { date: "2011.03", cat: "casino", catLabel: "🎰 牌桌赌局", title: "震后抽血提速：向 7 家子公司密集打电话调款", desc: "仅凭会长口头指令，26 次无担保汇款穿过公司财务，部分经由家族关联公司“爱璐儿商工”迂回划转。", money: "累计滑向 106.8 亿日元（=1.335 亿美元=9.08 亿人民币）", ep: "ep07.html", epLbl: "EP 07" },
      { date: "2011.09.07", cat: "justice", catLabel: "⚖️ 司法铁窗", title: "北海道赤平制纸出纳异常，全案引爆", desc: "9 月 6 日最后一笔汇款落地次日，赤平制纸财务汇报异常，大王制纸高层紧急成立特别调查委员会。", money: "未还残高 59.3 亿日元（=7412.5 万美元=5.04 亿人民币）", ep: "ep08.html", epLbl: "EP 08" },
      { date: "2011.09.16", cat: "corporate", catLabel: "🏛️ 股权商战", title: "井川意高辞去会长职务，佐光正义接掌局势", desc: "辞任后公司启动全面自查，并由职业经理人团队主导“去家族化”治理改革。", money: "调查核定未还本金 59.3 亿日元（=7412.5 万美元=5.04 亿人民币）", ep: "ep09.html", epLbl: "EP 09" },
      { date: "2011.11.22", cat: "justice", catLabel: "⚖️ 司法铁窗", title: "东京地检特搜部正式逮捕并提起公诉", desc: "以违反《公司法》（特别背任罪）正式起诉，成为当年震动东京资本市场的最大企业丑闻。", money: "起诉额 55.3 亿日元（=6912.5 万美元=4.70 亿人民币）", ep: "ep09.html", epLbl: "EP 09" },
      { date: "2012.06", cat: "corporate", catLabel: "🏛️ 股权商战", title: "北越纪州制纸大举接盘井川家族持股", desc: "井川家族为清偿债务与套现出让股份，北越持股突破 20% 成为大王制纸第一大股东，引发十年控制权大战。", money: "持股跃升至约 21%（跨过权益法门槛）", ep: "ep15.html", epLbl: "EP 15" },
      { date: "2012.10", cat: "justice", catLabel: "⚖️ 司法铁窗", title: "东京地方法院一审判处实刑 4 年", desc: "次年二审及最高裁维持原判，井川意高于 2013 年进入长野刑务所服刑，与堀江贵文成为狱友。", money: "最终实刑 4 年（未获缓刑）", ep: "ep10.html", epLbl: "EP 10" },
      { date: "2013.11", cat: "media", catLabel: "📱 自媒体与对照", title: "自传《熔ける》出版大卖，引发社会热议", desc: "入狱前夕出版的赤裸自白迅速成为畅销书，把贵宾厅赌局细节与精英失控心理第一次摊在公众眼前。", money: "累计发行数十万册", ep: "ep11.html", epLbl: "EP 11" },
      { date: "2015.09", cat: "corporate", catLabel: "🏛️ 股权商战", title: "大王制纸祭出 300 亿日元可转债稀释防线", desc: "若全部按初始价格转股，潜在新增股份约为原有股份的 14.20%。", money: "发债规模 300 亿日元（=3.75 亿美元=25.5 亿人民币）", ep: "ep16.html", epLbl: "EP 16" },
      { date: "2016.12", cat: "justice", catLabel: "⚖️ 司法铁窗", title: "假释出狱，结束三年多铁窗生活", desc: "离开长野刑务所时立下远离牌桌的誓言，却很快直面“冷热共情鸿沟”的残酷考验。", money: "服刑约 3 年 2 个月", ep: "ep13.html", epLbl: "EP 13" },
      { date: "2017–2018", cat: "casino", catLabel: "🎰 牌桌赌局", title: "首尔华克山庄 30 天复赌：3000 万 → 9 亿 → 归零", desc: "出狱后重返牌桌，4 天翻 30 倍站上 9 亿日元巅峰，随后 26 天回吐归零，终于在情绪彻底燃尽后告别赌场。", money: "3000 万日元 → 9 亿日元（=1125 万美元=7650 万人民币）→ 0", ep: "ep14.html", epLbl: "EP 14" },
      { date: "2022.06", cat: "media", catLabel: "📱 自媒体与对照", title: "续篇《熔ける 再び》问世，复盘出狱与复赌", desc: "十年回望，坦白出狱后的二次坠落与家族彻底切割的余波，补齐前后十年的完整脉络。", money: "双册纪实完整拼图", ep: "ep17.html", epLbl: "EP 17" },
      { date: "2023–2024", cat: "media", catLabel: "📱 自媒体与对照", title: "转战 YouTube 与 X，化身百万人气毒舌博主", desc: "以“百亿败家会长”的稀缺经历切入流量经济，高频输出犀利时评，完成从豪门继承人到流量网红的剧烈转身。", money: "多平台订阅与播放破亿级", ep: "ep22.html", epLbl: "EP 22" },
      { date: "2024.03–2025", cat: "media", catLabel: "📱 自媒体与对照", title: "全球镜像：水原一平赌球案与比尔·黄宣判", desc: "大谷翔平前翻译挪用近 1700 万美元获刑 57 个月，Archegos 创始人比尔·黄获刑 18 年，为井川案写下跨国注脚。", money: "水原 1700 万美元 / Archegos 200 亿美元爆仓", ep: "ep20.html", epLbl: "EP 20" },
      { date: "2025–2026", cat: "corporate", catLabel: "🏛️ 股权商战", title: "大王制纸彻底去家族化，普通人护身符沉淀", desc: "大王制纸走出十年股权纠葛；十五年全案留给普通读者的，不是猎奇谈资，而是 6 道可执行的防失控硬规矩。", money: "三代祖业终章与 6 道防线", ep: "ep24.html", epLbl: "EP 24" }
    ];

    var activeCat = "all";
    var tlList = document.getElementById("warTimelineList");
    var tlCount = document.getElementById("warTimelineCount");

    function renderTimeline() {
      var filtered = activeCat === "all"
        ? timelineData
        : timelineData.filter(function (x) { return x.cat === activeCat; });
      tlCount.textContent = "显示 " + filtered.length + " / " + timelineData.length + " 个节点";
      tlList.innerHTML = filtered.map(function (it) {
        return (
          '<div class="tl-item">' +
          '  <div class="tl-top">' +
          '    <span class="tl-date">' + escHtml(it.date) + "</span>" +
          '    <span class="tl-cat">' + escHtml(it.catLabel) + "</span>" +
          "  </div>" +
          '  <h3 class="tl-title">' + escHtml(it.title) + "</h3>" +
          '  <p class="tl-desc">' + escHtml(it.desc) + "</p>" +
          '  <div class="tl-foot">' +
          '    <span class="tl-money">' + escHtml(it.money) + "</span>" +
          '    <a class="read-more" href="' + escHtml(it.ep) + '">前往 ' + escHtml(it.epLbl) + " →</a>" +
          "  </div>" +
          "</div>"
        );
      }).join("");
    }

    root.querySelectorAll("[data-tl-cat]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeCat = btn.getAttribute("data-tl-cat");
        root.querySelectorAll("[data-tl-cat]").forEach(function (b) {
          b.classList.toggle("active", b === btn);
        });
        renderTimeline();
      });
    });

    /* Module 3: 7 Statutory Subsidiaries Fund Flow */
    var flowMount = document.getElementById("warFlowMount");
    var subsFlow = [
      { name: "爱璐儿纸业科技（エリエールペーパーテック）", amt: 27.5, note: "7 家中拆借额最高，单家占比超四分之一。" },
      { name: "大王纸品加工（ダイオーペーパーコンバーティング）", amt: 24.5, note: "井川年轻时亲手打赢的纸尿裤拳头业务，最终沦为最大提款机之一。" },
      { name: "大宫制纸（大宮製紙）", amt: 22.8, note: "前 3 家子公司合计被抽走 74.8 亿日元，占 106.8 亿总额的 70.0%。" },
      { name: "磐城大王制纸（いわき大王製紙）", amt: 22.5, note: "两笔进井川本人账户，一笔汇给他指定的 LVS 账户。经爱璐儿商工的四笔出自上面三家公司。" },
      { name: "爱璐儿特克赛尔（エリエールテクセル）", amt: 5.5, note: "特种纸子公司同样一通电话即放款，内控完全失灵。" },
      { name: "赤平制纸（赤平製紙）", amt: 3.0, note: "2011 年 9 月 7 日最先上报出纳异常，成为全案引爆点。" },
      { name: "富士纸业供应（富士ペーパーサプライ）", amt: 1.0, note: "拆借额最小，但 7 家精确加总恰好为 106.8 亿日元。" }
    ];
    var selFlowIdx = 0;

    function renderFlow() {
      var barsHtml = subsFlow.map(function (s, idx) {
        var pct = (s.amt / 106.8) * 100;
        var w = (s.amt / 27.5) * 100;
        return (
          '<button type="button" class="sb-ledger-item' + (idx === selFlowIdx ? " selected" : "") + '" data-flow-idx="' + idx + '">' +
          '  <div class="sb-ledger-top"><span>' + (idx + 1) + ". " + escHtml(s.name) + '</span><span style="color:var(--accent);">' + fmt(s.amt, 1) + " 亿日元（" + fmt(pct, 1) + "%）</span></div>" +
          '  <div class="sb-track" style="height:8px;margin-bottom:5px;"><div class="sb-fill" style="width:' + w.toFixed(1) + '%;background:' + (idx === 5 ? "var(--amber)" : "var(--accent)") + ';"></div></div>' +
          '  <div style="font-size:12px;color:var(--muted);">' + triFromOku(s.amt) + "</div>" +
          "</button>"
        );
      }).join("");

      var cur = subsFlow[selFlowIdx];
      flowMount.innerHTML =
        '<div class="sb-kpi-grid">' +
        '  <div class="sb-kpi"><div class="sb-kpi-k">① 26 次累计违规拆借</div><div class="sb-kpi-v">106.8 亿日元</div><div class="sb-kpi-sub">=1.335 亿美元=9.08 亿人民币</div></div>' +
        '  <div class="sb-kpi"><div class="sb-kpi-k">② 归还本金</div><div class="sb-kpi-v">47.5 亿日元</div><div class="sb-kpi-sub">=5937.5 万美元=4.04 亿人民币</div></div>' +
        '  <div class="sb-kpi"><div class="sb-kpi-k">③ 事发确认未还残高</div><div class="sb-kpi-v">59.3 亿日元</div><div class="sb-kpi-sub">已还 47.5 亿（含 29 亿抵股）</div></div>' +
        '  <div class="sb-kpi"><div class="sb-kpi-k">④ 特搜部正式起诉额</div><div class="sb-kpi-v">55.3 亿日元</div><div class="sb-kpi-sub">=6912.5 万美元=4.70 亿人民币</div></div>' +
        "</div>" +
        '<div class="sb-ledger-list">' + barsHtml + "</div>" +
        '<div class="sb-note"><strong>' + escHtml(cur.name) + "：</strong>" + triFromOku(cur.amt) + "（占比 " + fmt((cur.amt / 106.8) * 100, 1) + "%）。" + escHtml(cur.note) + "</div>";

      flowMount.querySelectorAll("[data-flow-idx]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          selFlowIdx = Number(btn.getAttribute("data-flow-idx"));
          renderFlow();
        });
      });
    }

    renderNetwork();
    renderTimeline();
    renderFlow();
  }

  /* =========================================================
   * 12 INTERACTIVE READING EXPERIMENTS
   * ========================================================= */

  /* 1. EP01: 筹码脱敏与参照点锁定模拟器 */
  function initEp01(el) {
    el.innerHTML =
      '<div class="sb-btn-row">' +
      '  <button type="button" class="sb-btn active" data-p="20,0">刚赢到 20 亿</button>' +
      '  <button type="button" class="sb-btn" data-p="20,40">回吐四成（剩 12 亿）</button>' +
      '  <button type="button" class="sb-btn" data-p="20,85">跌回本金边缘（剩 3 亿）</button>' +
      "</div>" +
      '<div class="sb-grid">' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>曾摸到的赢钱峰值</span><span class="sb-val" id="ep01PeakLbl">20 亿日元</span></div>' +
      '    <input class="sb-range" id="ep01Peak" type="range" min="2" max="40" step="1" value="20">' +
      "  </div>" +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>从峰值回撤幅度</span><span class="sb-val" id="ep01DropLbl">0%</span></div>' +
      '    <input class="sb-range" id="ep01Drop" type="range" min="0" max="95" step="5" value="0">' +
      "  </div>" +
      "</div>" +
      '<div class="sb-kpi-grid">' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">手里实剩筹码</div><div class="sb-kpi-v" id="ep01Now">-</div><div class="sb-kpi-sub" id="ep01NowFx"></div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">大脑记账的“亏损”</div><div class="sb-kpi-v" id="ep01Loss">-</div><div class="sb-kpi-sub" id="ep01LossFx"></div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">追损加倍冲动</div><div class="sb-kpi-v" id="ep01Urge">-</div><div class="sb-kpi-sub" id="ep01Mult"></div></div>' +
      "</div>" +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>筹码脱敏与“赢回最高点”执念</span><span id="ep01Pct">12%</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep01Bar" style="width:12%"></div></div>' +
      "</div>" +
      '<div class="sb-note" id="ep01Note"></div>';

    var peakIn = el.querySelector("#ep01Peak");
    var dropIn = el.querySelector("#ep01Drop");
    var btns = el.querySelectorAll("[data-p]");

    function render() {
      var peak = Number(peakIn.value);
      var dropPct = Number(dropIn.value);
      var lost = peak * (dropPct / 100);
      var remain = peak - lost;
      var urge = Math.min(99, Math.round(12 + dropPct * 0.85 + Math.min(12, peak * 0.3)));
      var suggestMult = dropPct < 20 ? "1x（正常下注）" : dropPct < 55 ? "2x～4x（试图一把捞回）" : "5x～10x（押上全部信用）";

      el.querySelector("#ep01PeakLbl").textContent = peak + " 亿日元";
      el.querySelector("#ep01DropLbl").textContent = dropPct + "%";
      el.querySelector("#ep01Now").textContent = fmt(remain, 1) + " 亿日元";
      el.querySelector("#ep01NowFx").textContent = triFromOku(remain).replace(/^[^（]+/, "");
      el.querySelector("#ep01Loss").textContent = lost > 0 ? "-" + fmt(lost, 1) + " 亿日元" : "0 亿日元";
      el.querySelector("#ep01LossFx").textContent = lost > 0 ? "参照点已钉死在 " + peak + " 亿" : "尚未产生回撤痛感";
      el.querySelector("#ep01Urge").textContent = urge + " / 100";
      el.querySelector("#ep01Mult").textContent = "典型加注倾向：" + suggestMult;
      el.querySelector("#ep01Pct").textContent = urge + "%";

      var bar = el.querySelector("#ep01Bar");
      bar.style.width = urge + "%";
      bar.style.background = urge < 35 ? "var(--emerald)" : urge < 68 ? "var(--amber)" : "var(--accent)";

      var note = el.querySelector("#ep01Note");
      if (dropPct === 0) {
        note.innerHTML = "<strong>当前状态：</strong>账面停在最高点 " + triFromOku(peak) + "。筹码叠成塑料砖块后，大脑对亿级现金已经开始麻木，但还没有触发追损开关。";
      } else if (dropPct < 50) {
        note.innerHTML = "<strong>参照点漂移：</strong>虽然手里还剩 " + triFromOku(remain) + "，但大脑早把峰值 " + peak + " 亿当成了“本来就属于我的钱”。眼下少掉的 " + fmt(lost, 1) + " 亿被算成实打实的割肉，停手等于认赔。";
      } else {
        note.innerHTML = "<strong>追损红灯：</strong>从 " + peak + " 亿跌到 " + fmt(remain, 1) + " 亿，大脑的疼痛感远高于当年白手起家赚到这笔钱的喜悦。此时最危险的念头出现：“只要再连赢两把回到 " + peak + " 亿，我就彻底收手。”";
      }
    }

    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        var parts = b.getAttribute("data-p").split(",");
        peakIn.value = parts[0];
        dropIn.value = parts[1];
        btns.forEach(function (x) { x.classList.toggle("active", x === b); });
        render();
      });
    });
    peakIn.addEventListener("input", render);
    dropIn.addEventListener("input", render);
    render();
  }

  /* 2. EP02: “魔法时刻”与大数吞噬 500 把实验台 */
  function initEp02(el) {
    el.innerHTML =
      '<div class="sb-btn-row">' +
      '  <button type="button" class="sb-btn primary" data-run="20">连打 20 把</button>' +
      '  <button type="button" class="sb-btn" data-run="100">连打 100 把</button>' +
      '  <button type="button" class="sb-btn" data-run="500">连打 500 把</button>' +
      '  <button type="button" class="sb-btn" id="ep02Reset">重置清零</button>' +
      "</div>" +
      '<div class="sb-canvas-wrap"><canvas class="sb-canvas" id="ep02Canvas"></canvas></div>' +
      '<div class="sb-kpi-grid">' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">累计局数</div><div class="sb-kpi-v" id="ep02Hands">0 把</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">途中最高盈利（魔法时刻）</div><div class="sb-kpi-v" id="ep02Peak">+0 亿日元</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">当前净盈亏（每把 1000 万）</div><div class="sb-kpi-v" id="ep02Now">0 亿日元</div></div>' +
      "</div>" +
      '<div class="sb-note" id="ep02Note">点击上方按钮，按百家乐真实庄家概率（胜 45.86% 扣 5% 水、负 44.62%、和 9.52%，长期庄家优势 1.06%）模拟实战曲线。</div>';

    var canvas = el.querySelector("#ep02Canvas");
    var history = [0];
    var stakeWan = 1000;

    function stepOnce() {
      var r = Math.random();
      var prev = history[history.length - 1];
      if (r < 0.458597) return prev + stakeWan * 0.95;
      if (r < 0.458597 + 0.446247) return prev - stakeWan;
      return prev;
    }

    function draw() {
      var c = prepCanvas(canvas);
      var ctx = c.ctx, w = c.w, h = c.h;
      var col = themeColors();
      var pad = { l: 54, r: 16, t: 16, b: 26 };
      var n = history.length;

      var minV = 0, maxV = 0, peakV = 0, peakIdx = 0;
      for (var i = 0; i < n; i++) {
        var expV = -i * stakeWan * 0.0106;
        if (history[i] > maxV) maxV = history[i];
        if (history[i] < minV) minV = history[i];
        if (expV < minV) minV = expV;
        if (history[i] > peakV) { peakV = history[i]; peakIdx = i; }
      }
      var span = Math.max(4000, maxV - minV);
      maxV += span * 0.12;
      minV -= span * 0.12;

      function sx(idx) { return pad.l + (n <= 1 ? 0 : (idx / (n - 1)) * (w - pad.l - pad.r)); }
      function sy(val) { return pad.t + ((maxV - val) / (maxV - minV)) * (h - pad.t - pad.b); }

      ctx.strokeStyle = col.grid;
      ctx.lineWidth = 1;
      for (var g = 0; g <= 4; g++) {
        var gy = pad.t + (g / 4) * (h - pad.t - pad.b);
        ctx.beginPath(); ctx.moveTo(pad.l, gy); ctx.lineTo(w - pad.r, gy); ctx.stroke();
      }
      var y0 = sy(0);
      ctx.strokeStyle = col.zero;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(pad.l, y0); ctx.lineTo(w - pad.r, y0); ctx.stroke();

      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = col.amber;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(sx(0), sy(0));
      ctx.lineTo(sx(n - 1), sy(-(n - 1) * stakeWan * 0.0106));
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = col.accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (var j = 0; j < n; j++) {
        var px = sx(j), py = sy(history[j]);
        if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      if (peakV > 0) {
        ctx.fillStyle = col.emerald;
        ctx.beginPath();
        ctx.arc(sx(peakIdx), sy(peakV), 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = col.text;
      ctx.font = "11px sans-serif";
      ctx.fillText("0 基准", 6, Math.min(h - 30, Math.max(16, y0 + 4)));
      ctx.fillText("+" + Math.round(maxV / 100) / 100 + "亿", 6, pad.t + 10);
      ctx.fillText(Math.round(minV / 100) / 100 + "亿", 6, h - pad.b);
      ctx.fillText("实线：实际手气  |  虚线：1.06% 抽水理论线", pad.l, h - 7);

      var hands = n - 1;
      var cur = history[n - 1];
      var expLoss = hands * stakeWan * 0.0106;
      el.querySelector("#ep02Hands").textContent = hands + " 把";
      el.querySelector("#ep02Peak").textContent = "+" + fmt(peakV / 10000, 2) + " 亿日元";
      el.querySelector("#ep02Now").textContent = (cur >= 0 ? "+" : "") + fmt(cur / 10000, 2) + " 亿日元";

      if (hands > 0) {
        el.querySelector("#ep02Note").innerHTML =
          "已模拟 <strong>" + hands + " 把</strong>（累计流水 " + fmt((hands * stakeWan) / 10000, 1) + " 亿日元）。" +
          "理论上赌场仅靠 1.06% 抽水就会安静吸走 <strong>" + triFromWan(expLoss) + "</strong>。" +
          (hands <= 40
            ? "前几十把里波动远大于抽水，极容易撞上让人误以为“找到手气规律”的魔法时刻。"
            : "把数一拉长，短期好运的毛刺会被那条斜向下的虚线一点点拖向零线以下。");
      }
    }

    el.querySelectorAll("[data-run]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cnt = Number(btn.getAttribute("data-run"));
        for (var k = 0; k < cnt; k++) history.push(stepOnce());
        if (history.length > 2500) history = history.slice(history.length - 2500);
        draw();
      });
    });
    el.querySelector("#ep02Reset").addEventListener("click", function () {
      history = [0];
      draw();
      el.querySelector("#ep02Note").textContent = "已重置。试着先连打 20 把看短期运气，再连打 500 把看大数规律。";
    });
    redrawCallbacks.push(draw);
    draw();
  }

  /* 3. EP05: 控制错觉小测试（技能盘 vs 随机盘） */
  function initEp05(el) {
    var questions = [
      {
        q: "场景 1（随机盘）：在澳门贵宾厅，发牌荷官允许你亲手把牌角慢慢掰开“咪牌”。你觉得亲手咪牌 vs 荷官直接翻牌，哪边赢面更大？",
        opts: [
          { t: "亲手咪牌感觉能“把好牌吹出来”，胜率至少多一成", score: 2, fb: "这是典型的控制错觉：牌从牌靴滑出的那一毫秒，点数已经锁死。慢动作仪式感只改变心跳，不改变 1% 的概率。" },
          { t: "理智知道概率一样，但真坐上桌还是想自己动手才踏实", score: 1, fb: "绝大多数高智商赢家都卡在这一档：脑子懂概率，身体却把“参与动作”误认成“施加影响”。" },
          { t: "完全一样，谁翻都是既定结果", score: 0, fb: "你守住了第一道清醒边界：没有把动作参与当成因果控制。" }
        ]
      },
      {
        q: "场景 2（技能盘迁移）：你刚靠精细算账和谈判打赢一场 900 亿赤字翻身仗。晚上走进赌场，桌上连开 6 把“庄”。此时你更偏向？",
        opts: [
          { t: "“我直觉准，这波明显要断龙”，直接重注反买闲", score: 2, fb: "商战里靠经验识破对手确实管用，但每副新牌没有记忆。把技能盘的自信平移到随机盘，正是成功者最容易中招的盲点。" },
          { t: "看看大路单走势，小注试探顺着押一把", score: 1, fb: "路单纸是赌场最精明的心理道具：它把纯随机序列画成看似有规律的红蓝图谱，诱惑你去“找趋势”。" },
          { t: "前面 6 把不影响第 7 把概率，不看路单也不加注", score: 0, fb: "清醒判断：能把“有反馈的商业能力”和“无记忆的随机事件”严格分开。" }
        ]
      },
      {
        q: "场景 3（运气归因）：同样投入 1000 万，你连续两晚赢了 3 亿。回酒店路上，你心里冒出的第一句话更接近？",
        opts: [
          { t: "“我摸到这套节奏了，比普通赌客冷静得多”", score: 2, fb: "心理学把这叫做“结果偏见”：把小概率好运错记到个人能力账上，接下来往往就是加码失控的前奏。" },
          { t: "“运气占大头，但我止盈点抓得也不错”", score: 1, fb: "半清醒状态最容易埋下隐患——只要有一半功劳归给自己，下次连输时就想证明自己没看走眼。" },
          { t: "“纯属落在正态分布右侧的运气，今天不走明天就得还回去”", score: 0, fb: "极佳的概率自觉：你把短期结果和决策质量彻底剥离了。" }
        ]
      }
    ];
    var answers = [null, null, null];

    function render() {
      var answered = answers.filter(function (x) { return x !== null; }).length;
      var html = "";
      questions.forEach(function (item, qi) {
        html += '<div class="sb-box" style="margin-bottom:10px;">';
        html += '<div style="font-weight:700;font-size:14px;margin-bottom:8px;">' + item.q + "</div>";
        html += '<div class="sb-quiz-opts">';
        item.opts.forEach(function (op, oi) {
          var picked = answers[qi] === oi;
          html += '<button type="button" class="sb-quiz-opt' + (picked ? " picked" : "") + '" data-q="' + qi + '" data-o="' + oi + '">' + op.t + "</button>";
        });
        html += "</div>";
        if (answers[qi] !== null) {
          html += '<div class="sb-note" style="margin-top:6px;">' + item.opts[answers[qi]].fb + "</div>";
        }
        html += "</div>";
      });

      if (answered === questions.length) {
        var total = answers.reduce(function (acc, oi, qi) { return acc + questions[qi].opts[oi].score; }, 0);
        var verdict = total <= 1
          ? "🟢 <strong>边界清醒型（" + total + "/6 分）：</strong>你能把现实世界里的专业能力与牌桌随机性切开，不易被仪式感和连胜冲昏头。"
          : total <= 3
            ? "🟡 <strong>半清醒易滑坡型（" + total + "/6 分）：</strong>平时很懂概率，但一旦进入真实情绪场或刚刚大胜过，身体依然容易被“掌控感”牵着走。"
            : "🔴 <strong>高危“技能迁移”型（" + total + "/6 分）：</strong>现实中越习惯靠自己扭转局势的人，越容易在纯随机游戏里产生强烈控制错觉——这正是井川意高跌落的心理起点。";
        html += '<div class="sb-note" style="border-left-color:var(--accent);">' + verdict +
          ' <button type="button" class="sb-btn" id="ep05Retry" style="margin-left:10px;">重测一次</button></div>';
      } else {
        html += '<div class="sb-note">已完成 ' + answered + " / " + questions.length + " 题：选完 3 题即时生成心理画像。</div>";
      }

      el.innerHTML = html;
      el.querySelectorAll("[data-q]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          answers[Number(btn.getAttribute("data-q"))] = Number(btn.getAttribute("data-o"));
          render();
        });
      });
      var retry = el.querySelector("#ep05Retry");
      if (retry) retry.addEventListener("click", function () { answers = [null, null, null]; render(); });
    }
    render();
  }

  /* 4. EP06: 多巴胺阈值爬升与“想要/喜欢”剪刀差演示器 */
  function initEp06(el) {
    el.innerHTML =
      '<div class="sb-grid">' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>累计下注总流水</span><span class="sb-val" id="ep06VolLbl">1 亿日元</span></div>' +
      '    <input class="sb-range" id="ep06Vol" type="range" min="1" max="100" step="1" value="1">' +
      "  </div>" +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>大额刺激/连赢轮次</span><span class="sb-val" id="ep06StreakLbl">2 次</span></div>' +
      '    <input class="sb-range" id="ep06Streak" type="range" min="1" max="30" step="1" value="2">' +
      "  </div>" +
      "</div>" +
      '<div class="sb-kpi-grid">' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">重现首次心跳所需单把筹码</div><div class="sb-kpi-v" id="ep06Need">-</div><div class="sb-kpi-sub" id="ep06NeedFx"></div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">“想要”冲动 vs “喜欢”实感剪刀差</div><div class="sb-kpi-v" id="ep06Gap">-</div><div class="sb-kpi-sub">差值越大，越停不下来</div></div>' +
      "</div>" +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>🔥 “想要”（追逐下注的渴求强度）</span><span id="ep06WantLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep06WantBar"></div></div>' +
      "</div>" +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>🙂 “喜欢”（赢钱瞬间的真实愉悦）</span><span id="ep06LikeLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep06LikeBar"></div></div>' +
      "</div>" +
      '<div class="sb-note" id="ep06Note"></div>';

    var volIn = el.querySelector("#ep06Vol");
    var stIn = el.querySelector("#ep06Streak");

    function render() {
      var vol = Number(volIn.value);
      var st = Number(stIn.value);
      var needWan = Math.round(10 * Math.pow(1.22, st) * (1 + vol * 0.28));
      var cappedWan = Math.min(20000, needWan);
      var want = Math.min(98, Math.round(35 + st * 1.9 + vol * 0.25));
      var like = Math.max(12, Math.round(86 - st * 2.1 - vol * 0.35));
      var gap = Math.max(0, want - like);

      el.querySelector("#ep06VolLbl").textContent = vol + " 亿日元";
      el.querySelector("#ep06StreakLbl").textContent = st + " 次";
      el.querySelector("#ep06Need").textContent = cappedWan >= 10000 ? fmt(cappedWan / 10000, 2) + " 亿日元 / 把" : cappedWan + " 万日元 / 把";
      el.querySelector("#ep06NeedFx").textContent = triFromWan(cappedWan).replace(/^[^（]+/, "");
      el.querySelector("#ep06Gap").textContent = gap + " 点剪刀差";

      el.querySelector("#ep06WantLbl").textContent = want + "%";
      el.querySelector("#ep06LikeLbl").textContent = like + "%";
      var wb = el.querySelector("#ep06WantBar");
      var lb = el.querySelector("#ep06LikeBar");
      wb.style.width = want + "%"; wb.style.background = "var(--accent)";
      lb.style.width = like + "%"; lb.style.background = "var(--emerald)";

      el.querySelector("#ep06Note").innerHTML =
        gap < 20
          ? "<strong>早期蜜月期：</strong>小额筹码还能换来真切的兴奋，大脑里的“想要”和“喜欢”基本同步。"
          : "<strong>神经耐受与脱钩：</strong>同样是一把 100 万，已经激不起任何波澜。单把胃口被迫推到 <strong>" +
            (cappedWan >= 10000 ? fmt(cappedWan / 10000, 2) + " 亿日元" : cappedWan + " 万日元") +
            "</strong>——嘴上说不觉得快乐了，身体却比任何时候都更“想要”再押一把。";
    }
    volIn.addEventListener("input", render);
    stIn.addEventListener("input", render);
    render();
  }

  /* 5. EP07: 7 家公司的借款账本 */
  function initEp07(el) {
    var data = document.getElementById("daioLedger");
    if (!data) return;
    // Appendix 3. Keep principal flows in integer millions of yen, excluding
    // interest. Company IDs follow this book's display order, not the PDF rows.
    var rows = JSON.parse(data.dataset.rows);
    var names = ["爱璐儿纸业科技", "大王纸品加工", "大宫制纸", "磐城大王制纸", "爱璐儿特克赛尔", "赤平制纸", "富士纸业供应"];
    var paths = {direct:"井川本人账户", via:"经爱璐儿商工", lvs:"LVS 名义账户", cash:"现金归还", stock:"购股款抵偿"};
    var months = Array.from({length:17}, function (_, i) {
      return new Date(Date.UTC(2010, 4 + i, 1)).toISOString().slice(0, 7);
    });
    var selected = 0;
    el.innerHTML =
      '<div class="sb-box" style="margin-bottom:12px;">' +
      '  <label for="ep07Time" class="sb-label"><span>借款与归还 · 按月查账</span><span class="sb-val" id="ep07DateLbl"></span></label>' +
      '  <input class="sb-range" id="ep07Time" type="range" min="0" max="16" step="1" value="16">' +
      '  <div id="ep07LedgerVal" aria-live="polite"></div></div>' +
      '<div class="sb-btn-row" id="ep07Filters"></div>' +
      '<div class="sb-ledger-list" id="ep07List"></div>' +
      '<div class="sb-note" id="ep07Note"></div>' +
      '<details id="ep07Lines"><summary></summary><div id="ep07Events" tabindex="0" role="region" aria-label="放款与还本流水"></div></details>' +
      '<div class="sb-kpi-grid">' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">全期累计放款</div><div class="sb-kpi-v">106.8 亿日元</div><div class="sb-kpi-sub">=1.335 亿美元=9.08 亿人民币</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">其中经爱璐儿商工</div><div class="sb-kpi-v">22.5 亿日元</div><div class="sb-kpi-sub">=2812.5 万美元=1.91 亿人民币</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">全期归还本金</div><div class="sb-kpi-v">47.5 亿日元</div><div class="sb-kpi-sub">=5937.5 万美元=4.04 亿人民币</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">期末未还本金</div><div class="sb-kpi-v">59.3 亿日元</div><div class="sb-kpi-sub">=7412.5 万美元=5.04 亿人民币</div></div>' +
      '</div><div class="sb-note">本金不含利息。1 美元 = 80 日元 = 6.8 人民币。<a href="#daio-loans">核对调查报告原表 ↑</a></div>';
    var timeIn = el.querySelector("#ep07Time");
    var filters = el.querySelector("#ep07Filters");
    var list = el.querySelector("#ep07List");
    var lines = el.querySelector("#ep07Lines");
    var events = el.querySelector("#ep07Events");
    filters.innerHTML = ["全部 7 家"].concat(names).map(function (name, i) {
      return '<button type="button" class="sb-btn" data-f="' + (i ? "s" + i : "all") +
        '" aria-label="' + name + '">' + (i ? "#" + i : name) + '</button>';
    }).join("");
    list.innerHTML = names.map(function (name, i) {
      return '<button type="button" class="sb-ledger-item" data-sub="s' + (i + 1) + '">' +
        '<span class="sb-ledger-top"><span>' + (i + 1) + '. ' + name + '</span><span></span></span>' +
        '<span class="sb-track" style="display:block;height:6px;margin-bottom:5px"><span class="sb-fill" style="display:block;background:var(--accent)"></span></span>' +
        '<span class="sb-kpi-sub"></span></button>';
    }).join("");
    function money(millions) {
      // Repayments such as 643 and 207 million require two decimal places.
      return triFromOku(millions / 100).replace(/^[\d.,]+/, String(millions / 100));
    }
    function render() {
      var month = months[Number(timeIn.value)];
      var until = rows.filter(function (row) { return row[0].slice(0, 7) <= month; });
      var focus = until.filter(function (row) { return !selected || row[1] === selected; });
      var lent = focus.filter(function (row) {return row[2] > 0;});
      var total = lent.reduce(function (sum, r) {return sum + r[2];}, 0);
      var balance = focus.reduce(function (sum, r) {return sum + r[2];}, 0);
      timeIn.setAttribute("aria-valuetext", "截至 " + month);
      el.querySelector("#ep07DateLbl").textContent = "截至 " + month.replace("-", ".");
      el.querySelector("#ep07LedgerVal").textContent = (names[selected - 1] || "全部公司") +
        " · 累计 " + lent.length + " 笔，放款 " + (total / 100) + " 亿，已还 " +
        ((total - balance) / 100) + " 亿，未还 " + (balance / 100) + " 亿日元";
      Array.from(filters.children).forEach(function (b, i) {
        b.classList.toggle("active", i === selected);
        b.setAttribute("aria-pressed", String(i === selected));
      });
      Array.from(list.children).forEach(function (b, i) {
        var entries = until.filter(function (row) { return row[1] === i + 1 && row[2] > 0; });
        var amount = entries.reduce(function (sum, r) {return sum + r[2];}, 0);
        var via = entries.reduce(function (sum, r) {return sum + (r[3] === "via" ? r[2] : 0);}, 0);
        b.dataset.amount = amount;
        b.dataset.via = via;
        b.classList.toggle("selected", i + 1 === selected);
        b.classList.toggle("dimmed", selected > 0 && i + 1 !== selected);
        b.setAttribute("aria-pressed", String(i + 1 === selected));
        b.querySelector(".sb-ledger-top span:last-child").textContent = fmt(amount / 100, 1) + " 亿日元";
        b.querySelector(".sb-fill").style.width = (amount / 2750 * 100) + "%";
        b.querySelector(".sb-kpi-sub").textContent = entries.length ?
          entries.length + " 笔 · " + money(amount).split("（=")[1].slice(0,-1).replace("=", " · ") : "尚未放款";
      });
      var routed = lent.filter(function (row) {return row[3] === "via";});
      var routeSum = routed.reduce(function (sum, row) {return sum + row[2];}, 0);
      el.querySelector("#ep07Note").textContent = total ?
        "累计放款 " + money(total) + "。其中 " + routed.length + " 笔经爱璐儿商工" +
        (routeSum ? "，合计 " + money(routeSum) : "") + "。汇款去向仅指收款账户。" :
        "截至这个月，调查表里还没有这家公司的放款记录。";
      lines.querySelector("summary").textContent = "查逐笔流水 · 放款 " + lent.length + " 笔，归还本金 " + (focus.length - lent.length) + " 笔";
      events.innerHTML = focus.map(function (r) {
        return '<div class="loan-entry"><time>' + r[0] + '</time><span>' + names[r[1] - 1] +
          '<small>' + paths[r[3]] + (r[2] > 0 ? (r[4] ? " · 事后批准" : " · 未获批准") : "") + '</small></span>' +
          '<span>' + (r[2] > 0 ? "放款 " : "还本 ") + (Math.abs(r[2])/100) + ' 亿日元<small>' +
          money(Math.abs(r[2])).split("（")[1].slice(0,-1) + '</small></span></div>';
      }).join("") || "本月及以前没有记录。";
      events.scrollTop = 0;
    }
    filters.addEventListener("click", function (event) {
      var button = event.target.closest("[data-f]");
      if (!button) return;
      selected = Number(button.dataset.f.slice(1)) || 0;
      render();
    });
    list.addEventListener("click", function (event) {
      var button = event.target.closest("[data-sub]");
      if (!button) return;
      var index = Number(button.dataset.sub.slice(1));
      selected = index === selected ? 0 : index;
      render();
    });
    timeIn.addEventListener("input", render);
    render();
  }


  /* 6. EP08 (NEW): 企业内控与审计失守模拟器 */
  function initEp08(el) {
    var defenses = [
      { id: "d1", name: "① 独立印章与网银双人复核", cut: 5.5, desc: "子公司公章、付款 U 盾与审批权限彻底分离，大额非经营转账必须经集团财务部双人复核。" },
      { id: "d2", name: "② 关联方穿透审计", cut: 4.0, desc: "季度审计强制穿透核查“爱璐儿商工”等家族关联实体往来款，堵死迂回过桥通道。" },
      { id: "d3", name: "③ 独立董事与监事会实权否决", cut: 2.8, desc: "向实控人或关联方提供任何资金拆借，必须事先召开董事会并获独立董事书面同意。" },
      { id: "d4", name: "④ 子公司财务负责人强制轮岗", cut: 1.9, desc: "子公司出纳与财务主管由总部垂直派遣并定期轮换，打破“只听会长一个人电话”的人情绑架。" },
      { id: "d5", name: "⑤ 独立外部匿名举报通道", cut: 1.3, desc: "一线会计发现异常凭条时，可直接向独立审计委员会与外部律师事务所匿名触发红灯。" }
    ];

    var html =
      '<div class="sb-btn-row">' +
      '  <button type="button" class="sb-btn active" data-preset="0">大王制纸 2010 真实状态（0/5）</button>' +
      '  <button type="button" class="sb-btn" data-preset="3">常规上市公司及格线（3/5）</button>' +
      '  <button type="button" class="sb-btn" data-preset="5">满配硬隔离防线（5/5）</button>' +
      "</div>" +
      '<div class="sb-check-list">';
    defenses.forEach(function (d) {
      html +=
        '<label class="sb-check-item" data-dwrap="' + d.id + '">' +
        '  <input type="checkbox" value="' + d.id + '" data-cut="' + d.cut + '">' +
        '  <div><strong>' + d.name + '</strong><div style="font-size:12.6px;color:var(--muted);margin-top:2px;">' + d.desc + "</div></div>" +
        "</label>";
    });
    html +=
      "</div>" +
      '<div class="sb-kpi-grid">' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">违规拆借最长可藏匿时长</div><div class="sb-kpi-v" id="ep08Months">16.0 个月</div><div class="sb-kpi-sub" id="ep08Detect">直到资金链耗尽才意外暴露</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">暴露前预计最高资金敞口</div><div class="sb-kpi-v" id="ep08Risk">106.8 亿日元</div><div class="sb-kpi-sub" id="ep08RiskFx"></div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">内控有效拦截率</div><div class="sb-kpi-v" id="ep08Rate">0%</div><div class="sb-kpi-sub" id="ep08Tier">防线全面失守</div></div>' +
      "</div>" +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>🛡️ 公司治理防御完整度</span><span id="ep08BarLbl">0%</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep08Bar" style="width:0%"></div></div>' +
      "</div>" +
      '<div class="sb-note" id="ep08Note"></div>';

    el.innerHTML = html;
    var checks = el.querySelectorAll('input[type="checkbox"]');
    var presets = el.querySelectorAll("[data-preset]");

    function render() {
      var cutSum = 0;
      var activeCount = 0;
      var activeNames = [];
      checks.forEach(function (cb, idx) {
        var wrap = el.querySelector('[data-dwrap="' + cb.value + '"]');
        if (wrap) wrap.classList.toggle("checked", cb.checked);
        if (cb.checked) {
          activeCount++;
          cutSum += Number(cb.getAttribute("data-cut"));
          activeNames.push(defenses[idx].name);
        }
      });

      var hideMonths = Math.max(0.5, 16.0 - cutSum);
      var leakOku = activeCount === 0 ? 106.8 : Math.max(1.5, Number((106.8 * Math.pow(hideMonths / 16.0, 1.35)).toFixed(1)));
      var rate = Math.round(((16.0 - hideMonths) / 15.5) * 100);

      el.querySelector("#ep08Months").textContent = fmt(hideMonths, 1) + " 个月";
      el.querySelector("#ep08Risk").textContent = fmt(leakOku, 1) + " 亿日元";
      el.querySelector("#ep08RiskFx").textContent = triFromOku(leakOku).replace(/^[^（]+/, "");
      el.querySelector("#ep08Rate").textContent = rate + "%";
      el.querySelector("#ep08BarLbl").textContent = rate + "%";

      var bar = el.querySelector("#ep08Bar");
      bar.style.width = rate + "%";
      bar.style.background = rate < 35 ? "var(--accent)" : rate < 75 ? "var(--amber)" : "var(--emerald)";

      var detectEl = el.querySelector("#ep08Detect");
      var tierEl = el.querySelector("#ep08Tier");
      var noteEl = el.querySelector("#ep08Note");

      if (activeCount === 0) {
        detectEl.textContent = "复现 2010.05 → 2011.09 真实失控周期";
        tierEl.textContent = "🔴 5 道防线全部形同虚设";
        noteEl.innerHTML = "<strong>大王制纸真实病灶：</strong>当 5 道制度开关全关时，子公司财务不敢质疑创始家族会长的口头电话，资金还能绕道家族关联公司，106.8 亿日元就这样在眼皮底下流走了整整 16 个月，直到赤平制纸出纳纸包不住火。";
      } else if (activeCount <= 2) {
        detectEl.textContent = "约 " + fmt(hideMonths, 1) + " 个月内触发首轮财务警报";
        tierEl.textContent = "🟡 局部设防，仍存绕行漏洞";
        noteEl.innerHTML = "已开启 <strong>" + activeCount + " / 5</strong> 道防线，藏匿周期被压缩至 <strong>" + fmt(hideMonths, 1) + " 个月</strong>，潜在资金敞口降至约 " + triFromOku(leakOku) + "。但单靠一两条规定，仍可能被实控人通过关联公司或亲信绕过。";
      } else if (activeCount < 5) {
        detectEl.textContent = "大概率在首笔或首个季报前被截停";
        tierEl.textContent = "🟢 有效纵深防御";
        noteEl.innerHTML = "已开启 <strong>" + activeCount + " / 5</strong> 道防线，违规拆借很难熬过第一个季度复核（预计 <strong>" + fmt(hideMonths, 1) + " 个月</strong>内曝光），风险被锁在 " + triFromOku(leakOku) + " 以内。";
      } else {
        detectEl.textContent = "首笔转账即在银行审批端当场拦截";
        tierEl.textContent = "🛡️ 5 道硬隔离全部就位";
        noteEl.innerHTML = "<strong>铁律结论：</strong>哪怕当事人手握最高头衔，只要独立印章复核、穿透审计、独董否决、轮岗与匿名举报同时在线，挪用款项连 2 周都藏不住——靠制度拦住人性，比事后指望个人自律可靠一万倍。";
      }
    }

    checks.forEach(function (cb) { cb.addEventListener("change", render); });
    presets.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cnt = Number(btn.getAttribute("data-preset"));
        presets.forEach(function (b) { b.classList.toggle("active", b === btn); });
        checks.forEach(function (cb, idx) { cb.checked = idx < cnt; });
        render();
      });
    });
    render();
  }

  /* 7. EP12: 四大博彩隐形抽水对比器 */
  function initEp12(el) {
    el.innerHTML =
      '<div class="sb-grid">' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>初始投入本金</span><span class="sb-val" id="ep12CapLbl">100 万日元</span></div>' +
      '    <input class="sb-range" id="ep12Cap" type="range" min="10" max="1000" step="10" value="100">' +
      "  </div>" +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>反复投入轮次</span><span class="sb-val" id="ep12RndLbl">10 轮</span></div>' +
      '    <input class="sb-range" id="ep12Rnd" type="range" min="1" max="50" step="1" value="10">' +
      "  </div>" +
      "</div>" +
      '<div class="sb-canvas-wrap"><canvas class="sb-canvas" id="ep12Canvas"></canvas></div>' +
      '<div class="sb-kpi-grid" id="ep12Kpis"></div>' +
      '<div class="sb-note" id="ep12Note"></div>';

    var capIn = el.querySelector("#ep12Cap");
    var rndIn = el.querySelector("#ep12Rnd");
    var canvas = el.querySelector("#ep12Canvas");
    var games = [
      { name: "日本彩票（抽水 55%）", retain: 0.45, colorKey: "accent" },
      { name: "日本赛马（抽水 25%）", retain: 0.75, colorKey: "amber" },
      { name: "柏青哥（抽水 15%）", retain: 0.85, colorKey: "purple" },
      { name: "赌场百家乐（抽水 1.06%）", retain: 0.9894, colorKey: "blue" }
    ];

    function render() {
      var cap = Number(capIn.value);
      var rounds = Number(rndIn.value);
      el.querySelector("#ep12CapLbl").textContent = cap + " 万日元";
      el.querySelector("#ep12RndLbl").textContent = rounds + " 轮";

      var c = prepCanvas(canvas);
      var ctx = c.ctx, w = c.w, h = c.h;
      var col = themeColors();
      var pad = { l: 48, r: 16, t: 16, b: 26 };

      ctx.strokeStyle = col.grid;
      ctx.lineWidth = 1;
      for (var g = 0; g <= 4; g++) {
        var gy = pad.t + (g / 4) * (h - pad.t - pad.b);
        ctx.beginPath(); ctx.moveTo(pad.l, gy); ctx.lineTo(w - pad.r, gy); ctx.stroke();
      }

      var kpiHtml = "";
      games.forEach(function (gm) {
        ctx.strokeStyle = col[gm.colorKey];
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (var r = 0; r <= rounds; r++) {
          var rem = cap * Math.pow(gm.retain, r);
          var x = pad.l + (r / rounds) * (w - pad.l - pad.r);
          var y = pad.t + (1 - rem / cap) * (h - pad.t - pad.b);
          if (r === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        var finalRem = cap * Math.pow(gm.retain, rounds);
        var pct = (finalRem / cap) * 100;
        kpiHtml +=
          '<div class="sb-kpi">' +
          '  <div class="sb-kpi-k" style="color:' + col[gm.colorKey] + ';font-weight:700;">' + gm.name + "</div>" +
          '  <div class="sb-kpi-v">' + fmt(finalRem, 1) + " 万日元</div>" +
          '  <div class="sb-kpi-sub">剩余 ' + fmt(pct, 1) + "% 本金</div>" +
          "</div>";
      });

      ctx.fillStyle = col.text;
      ctx.font = "11px sans-serif";
      ctx.fillText("100%", 8, pad.t + 10);
      ctx.fillText("50%", 12, pad.t + (h - pad.t - pad.b) / 2 + 4);
      ctx.fillText("0%", 18, h - pad.b);
      ctx.fillText("横轴：资金循环投入 0 → " + rounds + " 轮（按期望返还率复利衰减）", pad.l, h - 7);

      el.querySelector("#ep12Kpis").innerHTML = kpiHtml;
      var bacAfter = cap * Math.pow(0.9894, rounds);
      el.querySelector("#ep12Note").innerHTML =
        "本金 <strong>" + triFromWan(cap) + "</strong> 循环押注 <strong>" + rounds + " 轮</strong> 后：彩票和赛马几轮就会见底，" +
        "而百家乐表面还剩 <strong>" + fmt(bacAfter, 1) + " 万日元</strong>。正因为 1.06% 看起来最“温和”，赌场才敢让你一小时打 60 把，用超高周转速度把温水煮成沸水。";
    }
    capIn.addEventListener("input", render);
    rndIn.addEventListener("input", render);
    redrawCallbacks.push(render);
    render();
  }

  /* 8. EP14: 华克山庄 30 天过山车与冷热共情仪表盘 */
  function initEp14(el) {
    var curve = [
      0.3, 1.4, 4.6, 9.0, 8.2, 6.8, 7.5, 5.9, 6.4, 4.8,
      5.1, 3.9, 4.3, 3.1, 2.7, 3.4, 2.2, 1.9, 2.4, 1.5,
      1.3, 1.7, 1.0, 0.8, 1.1, 0.5, 0.4, 0.2, 0.1, 0.0
    ];

    el.innerHTML =
      '<div class="sb-btn-row">' +
      '  <button type="button" class="sb-btn active" data-day="1">Day 1 · 3000 万入场</button>' +
      '  <button type="button" class="sb-btn" data-day="4">Day 4 · 飙至 9 亿巅峰</button>' +
      '  <button type="button" class="sb-btn" data-day="15">Day 15 · 剧烈回吐</button>' +
      '  <button type="button" class="sb-btn" data-day="30">Day 30 · 归零燃尽</button>' +
      "</div>" +
      '<div class="sb-box" style="margin-bottom:12px;">' +
      '  <div class="sb-label"><span>华克山庄驻场天数</span><span class="sb-val" id="ep14DayLbl">Day 1</span></div>' +
      '  <input class="sb-range" id="ep14Day" type="range" min="1" max="30" step="1" value="1">' +
      "</div>" +
      '<div class="sb-canvas-wrap"><canvas class="sb-canvas" id="ep14Canvas"></canvas></div>' +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>❄️ 出狱前的“冷静誓言”约束力</span><span id="ep14ColdLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep14ColdBar"></div></div>' +
      "</div>" +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>🔥 牌桌现场的“热态脉冲”</span><span id="ep14HotLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep14HotBar"></div></div>' +
      "</div>" +
      '<div class="sb-note" id="ep14Note"></div>';

    var dayIn = el.querySelector("#ep14Day");
    var canvas = el.querySelector("#ep14Canvas");
    var btns = el.querySelectorAll("[data-day]");

    function render() {
      var day = Number(dayIn.value);
      var bal = curve[day - 1];
      el.querySelector("#ep14DayLbl").textContent = "Day " + day + " · 账面 " + fmt(bal, 1) + " 亿日元";

      var cold = day === 1 ? 82 : day <= 4 ? Math.max(12, 82 - (day - 1) * 23) : day < 28 ? 8 : 65;
      var hot = day === 1 ? 38 : day <= 4 ? Math.min(97, 45 + day * 13) : day < 28 ? Math.max(70, 96 - (day - 4) * 1.1) : 15;

      el.querySelector("#ep14ColdLbl").textContent = Math.round(cold) + "%";
      el.querySelector("#ep14HotLbl").textContent = Math.round(hot) + "%";
      var cb = el.querySelector("#ep14ColdBar");
      var hb = el.querySelector("#ep14HotBar");
      cb.style.width = cold + "%"; cb.style.background = "var(--blue)";
      hb.style.width = hot + "%"; hb.style.background = "var(--accent)";

      var c = prepCanvas(canvas);
      var ctx = c.ctx, w = c.w, h = c.h;
      var col = themeColors();
      var pad = { l: 44, r: 16, t: 16, b: 26 };

      ctx.strokeStyle = col.grid;
      for (var g = 0; g <= 3; g++) {
        var gy = pad.t + (g / 3) * (h - pad.t - pad.b);
        ctx.beginPath(); ctx.moveTo(pad.l, gy); ctx.lineTo(w - pad.r, gy); ctx.stroke();
      }
      function sx(i) { return pad.l + (i / 29) * (w - pad.l - pad.r); }
      function sy(v) { return pad.t + (1 - v / 9.5) * (h - pad.t - pad.b); }

      ctx.strokeStyle = col.grid;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (var i = 0; i < 30; i++) {
        if (i === 0) ctx.moveTo(sx(i), sy(curve[i])); else ctx.lineTo(sx(i), sy(curve[i]));
      }
      ctx.stroke();

      ctx.strokeStyle = col.accent;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (var j = 0; j < day; j++) {
        if (j === 0) ctx.moveTo(sx(j), sy(curve[j])); else ctx.lineTo(sx(j), sy(curve[j]));
      }
      ctx.stroke();

      ctx.fillStyle = day === 4 ? col.emerald : col.accent;
      ctx.beginPath();
      ctx.arc(sx(day - 1), sy(bal), 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = col.text;
      ctx.font = "11px sans-serif";
      ctx.fillText("9亿", 10, pad.t + 10);
      ctx.fillText("0亿", 10, h - pad.b);
      ctx.fillText("Day 1", pad.l, h - 7);
      ctx.fillText("Day 4 (9亿)", sx(3) - 22, h - 7);
      ctx.fillText("Day 30", w - pad.r - 36, h - 7);

      var note = el.querySelector("#ep14Note");
      if (day === 1) {
        note.innerHTML = "<strong>Day 1：</strong>仅带 " + triFromOku(0.3) + " 入场。刚坐完三年多牢，理智上还记得“只玩小一点”，但脚已经踏进了熟悉的灯光与筹码声里。";
      } else if (day <= 4) {
        note.innerHTML = "<strong>Day " + day + " 狂飙期（" + triFromOku(bal) + "）：</strong>3000 万在 4 天内翻到 9 亿（30 倍）。热态情绪瞬间碾碎冷静誓言——大脑觉得自己回到了人生巅峰。";
      } else if (day < 28) {
        note.innerHTML = "<strong>Day " + day + " 拉锯回吐（" + triFromOku(bal) + "）：</strong>距离 9 亿高点已经回撤 " + fmt(9.0 - bal, 1) + " 亿。冷热共情鸿沟彻底撕裂：冷静时发过的毒誓，在牌桌热态下毫无防卫力。";
      } else {
        note.innerHTML = "<strong>Day " + day + " 燃尽归零：</strong>一个月的过山车回到原点，却意外把盘踞十年的执念烧成了灰。靠意志力硬扛没能停下，直到情绪彻底枯竭才走出牌桌。";
      }
    }

    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        dayIn.value = b.getAttribute("data-day");
        btns.forEach(function (x) { x.classList.toggle("active", x === b); });
        render();
      });
    });
    dayIn.addEventListener("input", render);
    redrawCallbacks.push(render);
    render();
  }

  /* 9. EP16 (NEW): 300 亿可转债股权稀释模拟器 */
  function initEp16(el) {
    // Approximate pre-issue denominator implied by the issuer's 14.20% disclosure.
    // The 21.2% stake is a scenario, not an audited ownership figure.
    var baseSharesWan = (300 * 10000 / 1443) / 0.142;
    var hokuetsuSharesWan = baseSharesWan * 0.212;
    el.dataset.baseSharesWan = baseSharesWan;
    el.dataset.holderSharesWan = hokuetsuSharesWan;

    el.innerHTML =
      '<div class="sb-btn-row">' +
      '  <button type="button" class="sb-btn" data-cb="300,1443,0">未转股（假设持股 21.2%）</button>' +
      '  <button type="button" class="sb-btn active" data-cb="300,1443,100">公告初始价格 · 全部转股</button>' +
      '  <button type="button" class="sb-btn" data-cb="300,1600,50">高转股价＋半数转股</button>' +
      "</div>" +
      '<div class="sb-grid">' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>可转债发行规模</span><span class="sb-val" id="ep16SizeLbl">300 亿日元</span></div>' +
      '    <input class="sb-range" id="ep16Size" type="range" min="100" max="500" step="20" value="300">' +
      "  </div>" +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>转股价格（日元/股）</span><span class="sb-val" id="ep16PriceLbl">1,443 日元</span></div>' +
      '    <input class="sb-range" id="ep16Price" type="range" min="750" max="1800" step="1" value="1443">' +
      "  </div>" +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>假设转股比例</span><span class="sb-val" id="ep16ConvLbl">100%</span></div>' +
      '    <input class="sb-range" id="ep16Conv" type="range" min="0" max="100" step="5" value="100">' +
      "  </div>" +
      "</div>" +
      '<div class="sb-canvas-wrap"><canvas class="sb-canvas" id="ep16Canvas" style="height:175px;"></canvas></div>' +
      '<div class="sb-kpi-grid">' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">新增发行股数</div><div class="sb-kpi-v" id="ep16New">-</div><div class="sb-kpi-sub" id="ep16Total"></div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">北越稀释后持股比例</div><div class="sb-kpi-v" id="ep16Stake">-</div><div class="sb-kpi-sub">假设初始持股 21.20%</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">与 20% 比较</div><div class="sb-kpi-v" id="ep16Verdict">-</div><div class="sb-kpi-sub" id="ep16VerdictSub"></div></div>' +
      "</div>" +
      '<div class="sb-note" id="ep16Note"></div>';

    var sizeIn = el.querySelector("#ep16Size");
    var priceIn = el.querySelector("#ep16Price");
    var convIn = el.querySelector("#ep16Conv");
    var canvas = el.querySelector("#ep16Canvas");
    var btns = el.querySelectorAll("[data-cb]");

    function render() {
      var sizeOku = Number(sizeIn.value);
      var price = Number(priceIn.value);
      var convPct = Number(convIn.value);

      // 1 亿日元 = 10000 万日元; shares (万股) = (sizeOku * 10000) / price
      var newSharesWan = (sizeOku * 10000 / price) * (convPct / 100);
      var totalSharesWan = baseSharesWan + newSharesWan;
      var beforePct = (hokuetsuSharesWan / baseSharesWan) * 100;
      var afterPct = (hokuetsuSharesWan / totalSharesWan) * 100;
      var breached = afterPct < 20.0;

      el.querySelector("#ep16SizeLbl").textContent = sizeOku + " 亿日元";
      el.querySelector("#ep16PriceLbl").textContent = price.toLocaleString() + " 日元";
      el.querySelector("#ep16ConvLbl").textContent = convPct + "%";
      el.querySelector("#ep16New").textContent = "+" + fmt(newSharesWan, 0) + " 万股";
      el.querySelector("#ep16Total").textContent = "总股本扩至 " + fmt(totalSharesWan / 10000, 2) + " 亿股";
      el.querySelector("#ep16Stake").textContent = fmt(afterPct, 2) + "%";
      el.querySelector("#ep16Verdict").textContent = breached ? "低于 20%" : "达到 20%";
      el.querySelector("#ep16Verdict").style.color = breached ? "var(--accent)" : "var(--emerald)";
      el.querySelector("#ep16VerdictSub").textContent = breached
        ? "低于参考线 " + fmt(20.0 - afterPct, 2) + " 个百分点"
        : "高出参考线 " + fmt(afterPct - 20.0, 2) + " 个百分点";

      // Draw visual horizontal bar chart with 20% red threshold
      var c = prepCanvas(canvas);
      var ctx = c.ctx, w = c.w, h = c.h;
      var col = themeColors();
      var pad = { l: w < 410 ? 73 : 96, r: 48, t: 26, b: 30 };
      var maxPct = 26;
      function sx(p) { return pad.l + (p / maxPct) * (w - pad.l - pad.r); }

      // Grid
      ctx.strokeStyle = col.grid;
      ctx.lineWidth = 1;
      [0, 5, 10, 15, 20, 25].forEach(function (tick) {
        var x = sx(tick);
        ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, h - pad.b); ctx.stroke();
        ctx.fillStyle = col.text;
        ctx.font = "11px sans-serif";
        ctx.fillText(tick + "%", x - 9, h - 10);
      });

      // Bars
      var y1 = pad.t + 16;
      var y2 = pad.t + 68;
      var bh = 28;

      ctx.fillStyle = col.blue;
      ctx.fillRect(pad.l, y1, sx(beforePct) - pad.l, bh);
      ctx.fillStyle = breached ? col.accent : col.emerald;
      ctx.fillRect(pad.l, y2, sx(afterPct) - pad.l, bh);

      // 20% Threshold vertical dashed line
      var x20 = sx(20);
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = col.amber;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x20, pad.t - 8); ctx.lineTo(x20, h - pad.b); ctx.stroke();
      ctx.restore();

      ctx.fillStyle = col.amber;
      ctx.font = "bold 11.5px sans-serif";
      ctx.fillText("20% 参考线", x20 - 44, pad.t - 10);

      ctx.fillStyle = col.text;
      ctx.font = "bold 12px sans-serif";
      ctx.fillText("稀释前持股", 10, y1 + 18);
      ctx.fillText("稀释后持股", 10, y2 + 18);

      ctx.fillStyle = col.text;
      ctx.font = "bold 12px monospace";
      ctx.fillText(fmt(beforePct, 2) + "%", sx(beforePct) + 6, y1 + 18);
      ctx.fillText(fmt(afterPct, 2) + "%", sx(afterPct) + 6, y2 + 18);

      var dilution = newSharesWan / baseSharesWan * 100;
      el.querySelector("#ep16Note").innerHTML = "按 " + triFromOku(sizeOku) +
        " 的发行规模估算，新增股份相当于原股数的 <strong>" + fmt(dilution, 2) +
        "%</strong>。假设这位股东不增持，持股比例从 21.20% 变为 " + fmt(afterPct, 2) +
        "%。原股数按公告 14.20% 反推，结果为近似值。能否继续适用权益法，还要看实际影响力。" +
        ' <a href="#daio-bond">核对发行公告 ↑</a>';
      btns.forEach(function (b) {
        b.classList.toggle("active", b.dataset.cb === [sizeOku, price, convPct].join(","));
      });
    }

    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        var p = b.getAttribute("data-cb").split(",");
        sizeIn.value = p[0]; priceIn.value = p[1]; convIn.value = p[2];
        btns.forEach(function (x) { x.classList.toggle("active", x === b); });
        render();
      });
    });
    sizeIn.addEventListener("input", render);
    priceIn.addEventListener("input", render);
    convIn.addEventListener("input", render);
    redrawCallbacks.push(render);
    render();
  }

  /* 10. EP18: 熬夜＋连胜大脑三区与双激素驾驶舱 */
  function initEp18(el) {
    el.innerHTML =
      '<div class="sb-grid">' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>连续清醒小时数</span><span class="sb-val" id="ep18HrLbl">12 小时</span></div>' +
      '    <input class="sb-range" id="ep18Hr" type="range" min="0" max="48" step="2" value="12">' +
      "  </div>" +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>连赢把数（睾酮＋多巴胺叠加）</span><span class="sb-val" id="ep18WinLbl">2 把</span></div>' +
      '    <input class="sb-range" id="ep18Win" type="range" min="0" max="12" step="1" value="2">' +
      "  </div>" +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>累计已亏金额</span><span class="sb-val" id="ep18LossLbl">0 亿日元</span></div>' +
      '    <input class="sb-range" id="ep18Loss" type="range" min="0" max="50" step="2" value="0">' +
      "  </div>" +
      "</div>" +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>🛑 前额叶理性刹车（自我控制与冷静核算）</span><span id="ep18BrakeLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep18BrakeBar"></div></div>' +
      "</div>" +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>⚡ 脑岛损失警报（对亏损与风险的痛感）</span><span id="ep18PainLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep18PainBar"></div></div>' +
      "</div>" +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>🚀 纹状体冲动油门（多巴胺＋睾酮驱动加注）</span><span id="ep18GasLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep18GasBar"></div></div>' +
      "</div>" +
      '<div class="sb-note" id="ep18Note"></div>';

    var hrIn = el.querySelector("#ep18Hr");
    var winIn = el.querySelector("#ep18Win");
    var lossIn = el.querySelector("#ep18Loss");

    function render() {
      var hr = Number(hrIn.value);
      var win = Number(winIn.value);
      var loss = Number(lossIn.value);

      var brake = Math.max(5, Math.round(96 - hr * 1.55 - win * 1.8 - loss * 0.55));
      var pain = Math.max(6, Math.round(92 - hr * 1.15 - win * 3.0 - loss * 0.85));
      var gas = Math.min(99, Math.round(18 + hr * 0.95 + win * 4.2 + loss * 1.05));

      el.querySelector("#ep18HrLbl").textContent = hr + " 小时";
      el.querySelector("#ep18WinLbl").textContent = win + " 把";
      el.querySelector("#ep18LossLbl").textContent = loss + " 亿日元";

      el.querySelector("#ep18BrakeLbl").textContent = brake + "%";
      el.querySelector("#ep18PainLbl").textContent = pain + "%";
      el.querySelector("#ep18GasLbl").textContent = gas + "%";

      var bBar = el.querySelector("#ep18BrakeBar");
      var pBar = el.querySelector("#ep18PainBar");
      var gBar = el.querySelector("#ep18GasBar");
      bBar.style.width = brake + "%"; bBar.style.background = brake > 55 ? "var(--emerald)" : brake > 30 ? "var(--amber)" : "var(--accent)";
      pBar.style.width = pain + "%"; pBar.style.background = pain > 50 ? "var(--blue)" : "var(--amber)";
      gBar.style.width = gas + "%"; gBar.style.background = gas < 45 ? "var(--emerald)" : gas < 72 ? "var(--amber)" : "var(--accent)";

      var note = el.querySelector("#ep18Note");
      if (brake >= 60 && gas < 50) {
        note.innerHTML = "🟢 <strong>大脑驾驶舱：安全巡航。</strong>睡眠充足且情绪平稳，前额叶还能按住纹状体冲动，脑岛风险警报灵敏在线。";
      } else if (brake >= 30) {
        note.innerHTML = "🟡 <strong>大脑驾驶舱：黄灯失真。</strong>疲劳与连胜带来的双激素上升正在调低脑岛痛感——此时极易把“加一把翻盘”误判为理性决策。";
      } else {
        note.innerHTML = "🔴 <strong>大脑驾驶舱：刹车失灵。</strong>连续清醒 " + hr + " 小时叠加 " + (loss > 0 ? triFromOku(loss) + " 亏损压力" : "高亢双激素") +
          "，前额叶刹车仅剩 " + brake + "%，纹状体油门却飙到 " + gas + "%。此刻绝不能靠“再咬牙冷静一下”，唯一有效动作是立刻物理离场去睡觉。";
      }
    }
    hrIn.addEventListener("input", render);
    winIn.addEventListener("input", render);
    lossIn.addEventListener("input", render);
    render();
  }

  /* 11. EP20 (NEW): 四大爆仓案交互对照台 */
  function initEp20(el) {
    var cases = [
      {
        id: "ikawa",
        name: "井川意高",
        org: "日本 · 大王制纸前会长（2010–2011）",
        amount: "106.8 亿日元（=1.335 亿美元=9.08 亿人民币）",
        source: "7 家法定子公司无担保电话拆借＋关联公司迂回＋贵宾厅泥码赊账",
        flaw: "家族创始实控人权威凌驾公司财务审核，缺乏独立印章与关联穿透审计",
        sentence: "日本东京地院实刑 4 年（服刑约 3 年 2 个月后假释）",
        psych: "高位参照点锁定＋商战“技能盘”自信误迁入随机盘＋多巴胺阈值失控",
        scores: { leverage: 78, blindspot: 92, concealMonths: 16 }
      },
      {
        id: "mizuhara",
        name: "水原一平",
        org: "美国 · 大谷翔平前随行翻译（2021–2024）",
        amount: "约 1,700 万美元（按全书基准折算 ≈13.6 亿日元≈1.156 亿人民币）",
        source: "非法体育庄家高额赊账信用＋冒充雇主致电银行更改安全联络方式",
        flaw: "跨语言与高度私交形成的单人信息黑箱，银行与财务团队无交叉核验",
        sentence: "美国联邦法院判处监禁 57 个月（近 5 年）并责令全额赔偿",
        psych: "赊账数字脱敏＋双轨隐瞒焦虑＋“赢一把就填回账户”的追损循环",
        scores: { leverage: 72, blindspot: 96, concealMonths: 28 }
      },
      {
        id: "leeson",
        name: "尼克·里森",
        org: "新加坡 · 巴林银行交易部主管（1992–1995）",
        amount: "约 8.27 亿英镑（≈13 亿美元≈1040 亿日元≈88.4 亿人民币）",
        source: "新加坡与大阪交易所日经 225 期货及跨式期权高杠杆保证金",
        flaw: "交易前台下单与清算后台记账（88888 误差账户）竟由同一人兼任",
        sentence: "新加坡法院判处有期徒刑 6 年半（服刑约 3 年半获释），百年巴林银行倒闭",
        psych: "掩盖初期小错→加倍对赌企图翻盘→被沉没成本彻底绑架",
        scores: { leverage: 94, blindspot: 98, concealMonths: 31 }
      },
      {
        id: "hwang",
        name: "比尔·黄（Bill Hwang）",
        org: "美国 · Archegos 家族办公室（2020–2021）",
        amount: "数日蒸发约 200 亿美元（≈1.6 万亿日元≈1360 亿人民币），多家投行巨亏超 100 亿美元",
        source: "同时向瑞信、野村、摩根士丹利等投行签订总收益互换（TRS）叠加 5 倍以上隐形杠杆",
        flaw: "家族办公室免于常规持仓公开披露，各投行彼此看不见同一客户的叠加杠杆",
        sentence: "美国联邦法院以欺诈与操纵市场罪判处 18 年监禁",
        psych: "暴涨峰值锚定＋极度集中押注＋把市场流动性幻觉当成个人洞见",
        scores: { leverage: 99, blindspot: 90, concealMonths: 12 }
      }
    ];
    var activeId = "ikawa";
    var showMatrix = false;

    function render() {
      var navHtml = '<div class="sb-btn-row">';
      cases.forEach(function (c) {
        navHtml += '<button type="button" class="sb-btn' + (!showMatrix && activeId === c.id ? " active" : "") + '" data-case="' + c.id + '">' + c.name + "</button>";
      });
      navHtml += '<button type="button" class="sb-btn' + (showMatrix ? " active" : "") + '" id="ep20MatrixBtn">📊 四案横向总览表</button>';
      navHtml += "</div>";

      var bodyHtml = "";
      if (showMatrix) {
        bodyHtml =
          '<div class="table-wrap" style="margin:8px 0;"><table>' +
          "<thead><tr><th>当事人</th><th>涉案规模</th><th>单点风控漏洞</th><th>获刑结果</th></tr></thead><tbody>" +
          cases.map(function (c) {
            return "<tr><td><strong>" + c.name + '</strong><div style="font-size:11.5px;color:var(--muted);">' + c.org + "</div></td>" +
              "<td>" + c.amount + "</td><td>" + c.flaw + "</td><td>" + c.sentence + "</td></tr>";
          }).join("") +
          "</tbody></table></div>";
      } else {
        var cur = cases.find(function (x) { return x.id === activeId; }) || cases[0];
        var monthsBar = Math.min(100, Math.round((cur.scores.concealMonths / 36) * 100));
        bodyHtml =
          '<div class="sb-case-card">' +
          '  <div class="dossier-head"><h4 class="dossier-name" style="font-size:19px;">' + cur.name + '</h4><span class="dossier-role">' + cur.org + "</span></div>" +
          '  <div class="sb-case-meta">' +
          '    <div class="sb-kpi"><div class="sb-kpi-k">涉案与爆仓规模</div><div class="sb-kpi-v" style="font-size:14.2px;">' + cur.amount + "</div></div>" +
          '    <div class="sb-kpi"><div class="sb-kpi-k">司法终局</div><div class="sb-kpi-v" style="font-size:14.2px;">' + cur.sentence + "</div></div>" +
          "  </div>" +
          '  <div class="dossier-block"><div class="dossier-block-k">杠杆 / 赊账资金来源</div>' + cur.source + "</div>" +
          '  <div class="dossier-block"><div class="dossier-block-k">单点风控失守漏洞</div>' + cur.flaw + "</div>" +
          '  <div class="dossier-block"><div class="dossier-block-k">核心心理失控机制</div>' + cur.psych + "</div>" +
          '  <div class="sb-meter-row"><div class="sb-meter-head"><span>杠杆 / 赊账放大倍数</span><span>' + cur.scores.leverage + ' / 100</span></div><div class="sb-track"><div class="sb-fill" style="width:' + cur.scores.leverage + '%;background:var(--accent);"></div></div></div>' +
          '  <div class="sb-meter-row"><div class="sb-meter-head"><span>风控单点盲区严重度</span><span>' + cur.scores.blindspot + ' / 100</span></div><div class="sb-track"><div class="sb-fill" style="width:' + cur.scores.blindspot + '%;background:var(--amber);"></div></div></div>' +
          '  <div class="sb-meter-row"><div class="sb-meter-head"><span>暗箱隐藏持续周期</span><span>约 ' + cur.scores.concealMonths + ' 个月</span></div><div class="sb-track"><div class="sb-fill" style="width:' + monthsBar + '%;background:var(--blue);"></div></div></div>' +
          "</div>";
      }

      bodyHtml +=
        '<div class="sb-note"><strong>四案共同公式：</strong>无论是东京上市公司会长、洛杉矶明星翻译、新加坡银行主管还是华尔街基金大鳄，崩塌前都凑齐了同一组零件——<strong>无痛赊账/隐形杠杆 + 无人核查的信任暗箱 + 亏损后的翻盘执念</strong>。</div>';

      el.innerHTML = navHtml + bodyHtml;
      el.querySelectorAll("[data-case]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          showMatrix = false;
          activeId = btn.getAttribute("data-case");
          render();
        });
      });
      var mBtn = el.querySelector("#ep20MatrixBtn");
      if (mBtn) mBtn.addEventListener("click", function () { showMatrix = !showMatrix; render(); });
    }
    render();
  }

  /* 12. EP24: 普通人防失控 6 道“笨规矩”自检清单 */
  function initEp24(el) {
    var rules = [
      { id: "r1", title: "1. 物理隔离资金账户", desc: "家庭生活费、长期储蓄与可波动资金分属不同银行卡，关闭一键信用透支与高额临时提额。" },
      { id: "r2", title: "2. 进场前写死单日硬上限", desc: "任何带概率波动的投入，事前写明“亏到多少自动停手、赢到多少立刻落袋”，绝不临时改线。" },
      { id: "r3", title: "3. 熬夜、酒后、大喜大悲禁做大额决定", desc: "连续清醒超过 16 小时或情绪剧烈波动时，一律锁死交易与大额转账权限。" },
      { id: "r4", title: "4. 大额支出强制 24 小时冷却期", desc: "超过个人月收入 30% 的临时决策，必须隔夜睡一觉再执行，拒绝在热态下拍板。" },
      { id: "r5", title: "5. 引入外部双签或透明见证人", desc: "关键资产变动让配偶、合伙人或财务伙伴同步收到提醒，拆掉“独自瞒着所有人翻盘”的暗室。" },
      { id: "r6", title: "6. 把“蒙赢了”当成警报而不是奖状", desc: "定期复盘结果与过程：凡是靠违背纪律侥幸赚到的钱，第一时间减仓降杠杆，不把它算作稳定能力。" }
    ];

    var html = '<div class="sb-check-list">';
    rules.forEach(function (r) {
      html +=
        '<label class="sb-check-item" data-wrap="' + r.id + '">' +
        '  <input type="checkbox" value="' + r.id + '">' +
        '  <div><strong>' + r.title + '</strong><div style="font-size:12.8px;color:var(--muted);margin-top:2px;">' + r.desc + "</div></div>" +
        "</label>";
    });
    html +=
      "</div>" +
      '<div class="sb-kpi-grid">' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">当前防熔断防线得分</div><div class="sb-kpi-v" id="ep24Score">0 / 100 分</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">风险等级判断</div><div class="sb-kpi-v" id="ep24Tier">裸奔状态</div></div>' +
      "</div>" +
      '<div class="sb-btn-row">' +
      '  <button type="button" class="sb-btn primary" id="ep24Copy">一键复制我的防熔断契约</button>' +
      '  <button type="button" class="sb-btn" id="ep24All">全部勾选</button>' +
      "</div>" +
      '<div class="sb-note" id="ep24Note"></div>';

    el.innerHTML = html;
    var checks = el.querySelectorAll('input[type="checkbox"]');
    var copyBtn = el.querySelector("#ep24Copy");
    var allBtn = el.querySelector("#ep24All");

    function update() {
      var done = 0;
      checks.forEach(function (cb) {
        var wrap = el.querySelector('[data-wrap="' + cb.value + '"]');
        if (wrap) wrap.classList.toggle("checked", cb.checked);
        if (cb.checked) done++;
      });
      var score = Math.round((done / rules.length) * 100);
      el.querySelector("#ep24Score").textContent = score + " / 100 分";
      var tier = done <= 1 ? "🔴 高度裸奔" : done <= 3 ? "🟡 防线有缺口" : done <= 5 ? "🟢 稳健防线" : "🛡️ 六道锁全开";
      el.querySelector("#ep24Tier").textContent = tier;
      el.querySelector("#ep24Note").innerHTML =
        done === 0
          ? "还没勾上任何一道规矩。真正管用的防线从来不是“到时候我一定克制”，而是趁现在清醒先把退路焊死。"
          : done < 6
            ? "已启用 <strong>" + done + " / 6</strong> 道防线。建议优先补上“物理隔离资金”和“外部见证人”这两道不靠意志力的硬锁。"
            : "6 道“笨规矩”全部就位！点击上方按钮可把个人防熔断契约复制到备忘录，或发给信任的人共同见证。";
    }

    checks.forEach(function (cb) { cb.addEventListener("change", update); });
    allBtn.addEventListener("click", function () {
      var target = Array.prototype.some.call(checks, function (c) { return !c.checked; });
      checks.forEach(function (c) { c.checked = target; });
      allBtn.textContent = target ? "取消全选" : "全部勾选";
      update();
    });

    copyBtn.addEventListener("click", function () {
      var lines = ["【个人防熔断契约 · 6 道笨规矩】"];
      rules.forEach(function (r, idx) {
        var checked = checks[idx].checked;
        lines.push((checked ? "[✓] " : "[ ] ") + r.title + " — " + r.desc);
      });
      copyText(lines.join("\n"), function () {
        var old = copyBtn.textContent;
        copyBtn.textContent = "✓ 已复制到剪贴板";
        setTimeout(function () { copyBtn.textContent = old; }, 2200);
      });
    });

    update();
  }

  var SANDBOX_REGISTRY = {
    ep01: initEp01,
    ep02: initEp02,
    ep05: initEp05,
    ep06: initEp06,
    ep07: initEp07,
    ep08: initEp08,
    ep12: initEp12,
    ep14: initEp14,
    ep16: initEp16,
    ep18: initEp18,
    ep20: initEp20,
    ep24: initEp24
  };

  /* =========================================================
   * DUAL-MODE VISITOR & LIVE ONLINE READER STATS
   * Mode 1: Cloudflare Worker (Real PV + Real 90s Live Online Readers)
   * Mode 2: Busuanzi Zero-Config Fallback (Real Per-Page & Site PV)
   * ========================================================= */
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
  function initStudyBookshelf() {
    var page = document.getElementById("studyPage");
    var cabinet = document.getElementById("studyCabinet");
    if (!page || !cabinet) return;

    var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var toastEl = document.getElementById("propToast");
    function setDeskNote(msg) {
      if (toastEl) toastEl.textContent = msg;
    }

    // 1. Mouse-tracked warm gallery spotlight
    cabinet.addEventListener("mousemove", function (e) {
      var rect = cabinet.getBoundingClientRect();
      var x = ((e.clientX - rect.left) / rect.width) * 100;
      var y = ((e.clientY - rect.top) / rect.height) * 100;
      cabinet.style.setProperty("--spot-x", x.toFixed(1) + "%");
      cabinet.style.setProperty("--spot-y", y.toFixed(1) + "%");
    });

    // 2. Hanging Brass Pull-Chain Lamp Switch (Night Warm Lamp <-> Afternoon Daylight)
    var lampPull = document.getElementById("lampPull");
    var lampTip = document.getElementById("lampTip");
    function applyLamp(mode) {
      page.setAttribute("data-lamp", mode);
      if (lampTip) lampTip.textContent = mode === "warm" ? "拉绳切午后光" : "拉绳切暖灯";
    }
    try {
      var savedLamp = localStorage.getItem("mag-study-lamp");
      if (savedLamp === "warm" || savedLamp === "daylight") applyLamp(savedLamp);
    } catch (e) {}
    if (lampPull) {
      lampPull.addEventListener("click", function () {
        lampPull.classList.add("pulled");
        setTimeout(function () { lampPull.classList.remove("pulled"); }, 180);
        var next = page.getAttribute("data-lamp") === "warm" ? "daylight" : "warm";
        applyLamp(next);
        try { localStorage.setItem("mag-study-lamp", next); } catch (e) {}
        setDeskNote(next === "warm" ? "💡 深夜暖灯已开：银座书房暗房光影。" : "☀️ 午后窗光已开：原木层板自然光影。");
      });
    }

    // 3. Hooke's-Law Spring Physics for 3D Hardcover Books + Inspector Drawer
    var books = Array.prototype.slice.call(cabinet.querySelectorAll(".sb3d-book"));
    var insIssue = document.getElementById("insIssue");
    var insTitle = document.getElementById("insTitle");
    var insDesc = document.getElementById("insDesc");
    var insNeuro = document.getElementById("insNeuro");
    var insActions = document.getElementById("insActions");

    var springStates = books.map(function (el) {
      return {
        el: el,
        lift: 0, vLift: 0, tLift: 0,
        rotY: 0, vRotY: 0, tRotY: 0,
        rotX: 0, vRotX: 0, tRotX: 0,
        shake: 0, vShake: 0
      };
    });

    function selectBook(el) {
      if (!insTitle) return;
      var isLive = el.getAttribute("data-live") === "1";
      var href = el.getAttribute("data-href") || "bookshelf.html";
      insIssue.textContent = (el.getAttribute("data-issue") || "") + " · " + (el.getAttribute("data-protag") || "");
      insTitle.textContent = el.getAttribute("data-title") || "";
      insDesc.textContent = el.getAttribute("data-desc") || "";
      insNeuro.innerHTML = "<strong>🧠 脑科学主线：</strong>" + escHtml(el.getAttribute("data-neuro") || "");
      if (isLive) {
        insActions.innerHTML =
          '<a class="hero-cta" href="' + escHtml(href) + '">翻开阅读 →</a>' +
          '<a class="sb-btn" href="https://x.com/goupenguin" target="_blank" rel="noopener noreferrer">@goupenguin</a>';
      } else {
        insActions.innerHTML =
          '<a class="hero-cta" href="https://x.com/goupenguin" target="_blank" rel="noopener noreferrer">关注 @goupenguin 等启封 →</a>';
      }
    }

    springStates.forEach(function (st) {
      st.el.addEventListener("mouseenter", function () {
        st.tLift = -14;
        st.tRotY = -12;
        st.tRotX = 4;
        st.el.style.setProperty("--sheen-x", "120%");
      });
      st.el.addEventListener("mousemove", function (e) {
        var r = st.el.getBoundingClientRect();
        var nx = ((e.clientX - r.left) / r.width) * 2 - 1;
        var ny = ((e.clientY - r.top) / r.height) * 2 - 1;
        st.tRotY = -nx * 14;
        st.tRotX = ny * 7;
        st.el.style.setProperty("--sheen-x", Math.round(nx * 95) + "%");
      });
      st.el.addEventListener("mouseleave", function () {
        st.tLift = 0;
        st.tRotY = 0;
        st.tRotX = 0;
        st.el.style.setProperty("--sheen-x", "-120%");
      });
      st.el.addEventListener("click", function () {
        selectBook(st.el);
        var isLive = st.el.getAttribute("data-live") === "1";
        if (isLive) {
          var href = st.el.getAttribute("data-href");
          if (href) window.location.href = href;
        } else {
          // Sealed wax recoil spring impulse
          st.vShake = 280;
          st.vLift = -180;
          setDeskNote("🔒 " + (st.el.getAttribute("data-protag") || "神秘档案") + " 尚在封蜡保密中，关注 @goupenguin 第一时间启封。");
        }
      });
    });

    // 4. Interactive Clay Casino Chip Stack (Spring Scatter & Restack)
    var chipsBtn = document.getElementById("propChips");
    var chipNodes = chipsBtn ? Array.prototype.slice.call(chipsBtn.querySelectorAll(".chip")) : [];
    var chipSprings = chipNodes.map(function (el) {
      return { el: el, x: 0, vx: 0, y: 0, vy: 0, r: 0, vr: 0 };
    });
    var chipQuotes = [
      "🎰 100M 筹码脱敏效应：塑料片抹掉了掏现金时大脑脑岛的疼痛警报。",
      "🎰 桌面筹码只要还没离开赌场，在数学上只是庄家暂借给你的道具。",
      "🎰 拨开这三枚筹码很容易，但在牌桌上把赢来的筹码收进兜里极难。"
    ];
    var chipClickCount = 0;
    if (chipsBtn) {
      chipsBtn.addEventListener("click", function () {
        chipClickCount += 1;
        chipSprings.forEach(function (cs, idx) {
          var dir = idx === 0 ? -1 : (idx === 1 ? 1 : -0.4);
          cs.vx += dir * (160 + Math.random() * 140);
          cs.vy -= 140 + idx * 55;
          cs.vr += dir * (140 + Math.random() * 110);
        });
        setDeskNote(chipQuotes[chipClickCount % chipQuotes.length]);
      });
    }

    // 5. Physics-Thrown Ivory Die (Gravity + Bounce Restitution + Spin)
    var dieBtn = document.getElementById("propDie");
    var dieBody = document.getElementById("dieBody");
    var diePhys = { y: 0, vy: 0, x: 0, vx: 0, rot: 0, vrot: 0, active: false };
    var dieNotes = [
      "独立随机事件，上一把的结果不会改变下一把的概率。",
      "骰子没有记忆，但赌徒的大脑总爱在随机里脑补规律。",
      "连出三次大，下一次出小的概率依然是 50%。"
    ];
    if (dieBtn && dieBody) {
      dieBtn.addEventListener("click", function () {
        diePhys.active = true;
        diePhys.vy = -340;
        diePhys.vx = (Math.random() - 0.5) * 90;
        diePhys.vrot = (Math.random() > 0.5 ? 1 : -1) * (540 + Math.random() * 240);
        var nextFace = Math.floor(Math.random() * 6) + 1;
        setTimeout(function () {
          dieBtn.setAttribute("data-face", String(nextFace));
          setDeskNote("🎲 掷出 " + nextFace + " 点 · " + dieNotes[nextFace % dieNotes.length]);
        }, 220);
      });
    }

    // 6. Vintage Linen Playing Card Flip
    var cardBtn = document.getElementById("propCard");
    if (cardBtn) {
      cardBtn.addEventListener("click", function () {
        var flipped = cardBtn.classList.toggle("flipped");
        setDeskNote(flipped
          ? "🃏 翻出红桃 9 点（Natural 9）：百家乐里最容易触发“魔法时刻”错觉的一张牌。"
          : "🃏 黑桃 A 盖回桌面：所有暴富幻觉，最后都要还给大数定律。");
      });
    }

    // Unified 60fps spring & physics loop
    if (!reducedMotion) {
      var lastTs = performance.now();
      function step(ts) {
        var dt = Math.min(0.032, Math.max(0.004, (ts - lastTs) / 1000));
        lastTs = ts;

        // Books spring update
        var k = 190, d = 17;
        for (var i = 0; i < springStates.length; i++) {
          var s = springStates[i];
          s.vLift += ((s.tLift - s.lift) * k - s.vLift * d) * dt;
          s.lift += s.vLift * dt;
          s.vRotY += ((s.tRotY - s.rotY) * k - s.vRotY * d) * dt;
          s.rotY += s.vRotY * dt;
          s.vRotX += ((s.tRotX - s.rotX) * k - s.vRotX * d) * dt;
          s.rotX += s.vRotX * dt;
          s.vShake += (-s.shake * 420 - s.vShake * 18) * dt;
          s.shake += s.vShake * dt;

          if (Math.abs(s.lift) > 0.02 || Math.abs(s.rotY) > 0.02 || Math.abs(s.shake) > 0.02 || Math.abs(s.vLift) > 0.02) {
            s.el.style.transform =
              "translate3d(" + s.shake.toFixed(2) + "px," + s.lift.toFixed(2) + "px,0) " +
              "rotateY(" + s.rotY.toFixed(2) + "deg) rotateX(" + s.rotX.toFixed(2) + "deg)";
          }
        }

        // Clay chips spring scatter & return
        for (var c = 0; c < chipSprings.length; c++) {
          var cs = chipSprings[c];
          cs.vx += (-cs.x * 110 - cs.vx * 9) * dt;
          cs.vy += (-cs.y * 140 - cs.vy * 10) * dt;
          cs.vr += (-cs.r * 95 - cs.vr * 8) * dt;
          cs.x += cs.vx * dt;
          cs.y += cs.vy * dt;
          cs.r += cs.vr * dt;
          if (Math.abs(cs.x) > 0.05 || Math.abs(cs.y) > 0.05 || Math.abs(cs.r) > 0.05) {
            cs.el.style.transform = "translate3d(" + cs.x.toFixed(1) + "px," + cs.y.toFixed(1) + "px,0) rotate(" + cs.r.toFixed(1) + "deg)";
          }
        }

        // Die bounce gravity physics
        if (diePhys.active && dieBody) {
          diePhys.vy += 1280 * dt;
          diePhys.y += diePhys.vy * dt;
          diePhys.x += diePhys.vx * dt;
          diePhys.vx *= 0.94;
          diePhys.rot += diePhys.vrot * dt;
          diePhys.vrot *= 0.95;
          if (diePhys.y > 0) {
            diePhys.y = 0;
            if (Math.abs(diePhys.vy) > 45) {
              diePhys.vy = -diePhys.vy * 0.48;
            } else {
              diePhys.vy = 0;
              diePhys.vrot = 0;
              diePhys.rot = Math.round(diePhys.rot / 90) * 90;
              diePhys.x *= 0.7;
              if (Math.abs(diePhys.x) < 0.4) {
                diePhys.x = 0;
                diePhys.active = false;
              }
            }
          }
          dieBody.style.transform = "translate3d(" + diePhys.x.toFixed(1) + "px," + diePhys.y.toFixed(1) + "px,0) rotate(" + diePhys.rot.toFixed(1) + "deg)";
        }

        requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
  }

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
        rainImage.src = "./assets/study/bg_tokyo_neon.jpg";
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
      root.style.setProperty("--room-plate", "url('./assets/study/" + file + "')");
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
        try { localStorage.setItem("mag-ambient", cur); } catch (e) {}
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
