/* Quiet-Luxury Diegetic Toy & Cross-Room Discovery Guide
 * - Brass dots and a one-line clue for each room
 * - Idle micro-life nudges on untouched desk props (retires per prop once discovered)
 * - Whisper-faint champagne ember on unvisited books/rooms to invite multi-room exploration
 */
(() => {
  "use strict";

  const body = document.body;
  const stage = document.getElementById("stageWorld");
  if (!stage) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  const STORAGE_KEY = "dr-toy-whisper-v2";
  const SCENES = ["tokyo", "locker", "mayfair", "manhattan"];

  const ROOM_TOYS = {
    tokyo: [
      { key: "cards",  sel: "#deskCards", clue: "桌沿露出了一角牌背" },
      { key: "watch",  sel: "#ksPocketWatch", clue: "桌垫右下的怀表可以上弦" },
      { key: "wheel",  sel: "#deskWheel", clue: "左前轮盘可随手轻拨一局" },
      { key: "whisky", sel: "#hsWhisky",  clue: "水晶杯里的冰球可轻晃听声" },
      { key: "dice",   sel: "#hsDice",    clue: "筹码旁两颗骰子有四种落点" },
      { key: "lamp",   sel: "#hsLamp",    clue: "点左侧台灯罩可切夜雨霓虹" }
    ],
    locker: [
      { key: "lockerCards", sel: "#lockerCards",  clue: "桌沿还压着两张球星卡" },
      { key: "umpire", sel: "#ksUmpireCounter", clue: "拨一拨裁判计数器的齿轮" },
      { key: "lockerCoin",  sel: "#lockerCoin",   clue: "灯下的铜币还有另一面" },
      { key: "phone",       sel: "#hsPhone",      clue: "那部手机刚刚亮了一下" },
      { key: "ball",        sel: "#hsBall",       clue: "旧皮手套里的棒球可抛可搓" },
      { key: "lockerLamp",  sel: "#hsLockerLamp", clue: "轻触绿罩银行灯可切球场微光" }
    ],
    mayfair: [
      { key: "cards",  sel: "#deskCards", clue: "雾夜绿灯下，两张底牌待微掀" },
      { key: "wheel",  sel: "#deskWheel", clue: "俱乐部桌角轮盘正待轻拨" },
      { key: "dice",   sel: "#hsDice",    clue: "轻触双骰或筹码听木桌落音" },
      { key: "whisky", sel: "#hsWhisky",  clue: "轻晃威士忌看冰球撞壁折光" },
      { key: "lamp",   sel: "#hsLamp",    clue: "点绿罩银行灯切换雾夜冷光" }
    ],
    manhattan: [
      { key: "cards",  sel: "#deskCards", clue: "雪夜窗前，按住底牌微掀看角" },
      { key: "wheel",  sel: "#deskWheel", clue: "轻拨左前轮盘看钢珠落槽" },
      { key: "whisky", sel: "#hsWhisky",  clue: "轻触酒杯摇晃琥珀冰球" },
      { key: "dice",   sel: "#hsDice",    clue: "掷出双骰试试今夜点数" },
      { key: "lamp",   sel: "#hsLamp",    clue: "点装饰台灯切入曼哈顿雪夜" }
    ]
  };

  const ROOM_INVITE = {
    tokyo:     { idx: 0, text: "第一本书里，东京还在下雨" },
    locker:    { idx: 1, text: "第二本书里，球场还亮着灯" },
    mayfair:   { idx: 2, text: "第三本书那边起雾了" },
    manhattan: { idx: 3, text: "第四本书窗外正在下雪" }
  };

  let state = { visited: {}, toys: {} };
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (raw && typeof raw === "object") {
      state.visited = raw.visited && typeof raw.visited === "object" ? raw.visited : {};
      state.toys = raw.toys && typeof raw.toys === "object" ? raw.toys : {};
    }
  } catch (_) {}

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function curScene() {
    const s = body.getAttribute("data-scene") || "tokyo";
    return ROOM_TOYS[s] ? s : "tokyo";
  }

  function markToy(scene, toyKey) {
    const sc = scene || curScene();
    if (!state.toys[sc]) state.toys[sc] = {};
    if (!state.toys[sc][toyKey]) {
      state.toys[sc][toyKey] = 1;
      saveState();
    }
    renderWhisper(toyKey);
  }

  // Inject understated quiet-luxury CSS for dots, unvisited room embers, and gentle spotlight nudge
  if (!document.getElementById("studyWhisperCss")) {
    const st = document.createElement("style");
    st.id = "studyWhisperCss";
    st.textContent =
      "@keyframes emberBreathe{0%,100%{opacity:.22;transform:translateX(-50%) scale(.88)}50%{opacity:.78;transform:translateX(-50%) scale(1.14)}}" +
      "@keyframes spotlightHalo{0%{box-shadow:0 0 0 0 rgba(248,214,142,0);filter:brightness(1)}38%{box-shadow:0 0 26px 6px rgba(248,214,142,.48);filter:brightness(1.22)}100%{box-shadow:0 0 0 0 rgba(248,214,142,0);filter:brightness(1)}}" +
      ".hint-pill{display:inline-flex;align-items:center;gap:9px;cursor:pointer;user-select:none;transition:border-color .24s ease,color .24s ease,opacity .3s ease}" +
      ".hint-pill:hover{border-color:rgba(236,200,134,.42);color:#f7e5c2}" +
      ".toy-dots{display:inline-flex;align-items:center;gap:4.5px}" +
      ".toy-dots i{display:inline-block;width:5px;height:5px;border-radius:50%;border:1px solid rgba(232,196,132,.52);background:transparent;transition:background-color .28s ease,transform .28s ease,box-shadow .28s ease}" +
      ".toy-dots i.is-lit{background:#f0c97d;border-color:#f6da9e;box-shadow:0 0 7px rgba(244,202,122,.72)}" +
      ".toy-dots i.is-just-lit{transform:scale(1.45)}" +
      ".toy-dots i.is-next{border-color:rgba(246,216,156,.88)}" +
      ".is-hint-ping{animation:spotlightHalo 1.05s cubic-bezier(.22,1,.36,1)!important}" +
      "#hsWhisky.is-nudging::after,#hsDice.is-nudging .dice-gleam i,#hsBall.is-nudging::after{opacity:.96!important;transform:scale(1.10)}" +
      "@media(prefers-reduced-motion:reduce){.book-slot[data-unvisited='1']::after,.is-hint-ping{animation:none!important}}";
    document.head.appendChild(st);
  }

  const pill=document.querySelector(".hint-pill");
  if (!pill) return;

  let currentTargetSel = "";

  function syncUnvisitedMarkers() {
    const sc = curScene();
    state.visited[sc] = 1;
    saveState();

    const bookSlots = document.querySelectorAll(".book-slot");
    const footPods = document.querySelectorAll(".footlight-pod");
    SCENES.forEach((s, idx) => {
      const slot = bookSlots[idx];
      if (!slot) return;
      if (state.visited[s]) {
        slot.removeAttribute("data-unvisited");
        footPods[idx]?.removeAttribute("data-unvisited");
      } else {
        slot.setAttribute("data-unvisited", "1");
        footPods[idx]?.setAttribute("data-unvisited", "1");
      }
    });
  }

  function pickClue(sc) {
    const list = ROOM_TOYS[sc] || ROOM_TOYS.tokyo;
    const seenMap = state.toys[sc] || {};
    const untouched = list.filter(t => !seenMap[t.key]);
    const touchedCount = list.length - untouched.length;
    const unvisitedScenes = SCENES.filter(s => s !== sc && !state.visited[s]);

    // Once user has enjoyed >= 2 toys here and hasn't visited another room yet, gently invite cross-room travel!
    if (touchedCount >= 2 && unvisitedScenes.length > 0 && (untouched.length === 0 || touchedCount % 2 === 0)) {
      const nextScene = unvisitedScenes[0];
      const inv = ROOM_INVITE[nextScene];
      return {
        text: inv.text,
        sel: '.book-slot[data-idx="' + inv.idx + '"]',
        nextToyKey: untouched[0]?.key || ""
      };
    }

    if (untouched.length > 0) {
      return {
        text: untouched[0].clue,
        sel: untouched[0].sel,
        nextToyKey: untouched[0].key
      };
    }

    if (unvisitedScenes.length > 0) {
      const inv = ROOM_INVITE[unvisitedScenes[0]];
      return { text: inv.text, sel: '.book-slot[data-idx="' + inv.idx + '"]', nextToyKey: "" };
    }

    return {
      text: "这张桌上的东西你都试过了",
      sel: "",
      nextToyKey: ""
    };
  }

  function renderWhisper(justLitKey) {
    if (!pill) return;
    const sc = curScene();
    const list = ROOM_TOYS[sc] || ROOM_TOYS.tokyo;
    const seenMap = state.toys[sc] || {};
    const clue = pickClue(sc);
    currentTargetSel = clue.sel;
    pill.setAttribute("aria-label",clue.text);

    const dotsHtml = list.map(t => {
      const lit = !!seenMap[t.key];
      const cls = lit
        ? (t.key === justLitKey ? "is-lit is-just-lit" : "is-lit")
        : (t.key === clue.nextToyKey ? "is-next" : "");
      return '<i class="' + cls + '"></i>';
    }).join("");

    pill.innerHTML =
      '<span class="toy-dots" aria-hidden="true">' + dotsHtml + "</span>" +
      '<span class="toy-clue">' + clue.text + "</span>";

    if (justLitKey) {
      setTimeout(() => {
        pill.querySelectorAll(".is-just-lit").forEach(el => el.classList.remove("is-just-lit"));
      }, 360);
    }
  }

  function pingHintTarget() {
    if (!currentTargetSel) return;
    const el = document.querySelector(currentTargetSel);
    if (!el) return;
    el.classList.remove("is-hint-ping", "is-nudging");
    void el.offsetWidth;
    el.classList.add("is-hint-ping", "is-nudging");
    setTimeout(() => {
      el.classList.remove("is-hint-ping", "is-nudging");
    }, 1080);
  }

  pill.addEventListener("click", pingHintTarget);
  pill.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pingHintTarget();
    }
  });

  // Wire direct listeners on built-in room hotspots + custom toy discovery events
  document.getElementById("hsLamp")?.addEventListener("click", () => markToy(curScene(), curScene()==="locker" ? "lockerLamp" : "lamp"));
  document.getElementById("hsWhisky")?.addEventListener("click", () => markToy(curScene(), "whisky"));
  document.getElementById("hsChips")?.addEventListener("click", () => markToy(curScene(), "dice"));
  document.getElementById("hsDice")?.addEventListener("click", () => markToy(curScene(), "dice"));
  document.addEventListener("study-toy-discovery", e => {
    const toy = e.detail?.toy;
    if (!toy) return;
    markToy(e.detail?.scene || curScene(), toy);
  });

  // Observe scene switches so dots, whispers, and unvisited embers update automatically!
  const sceneObs = new MutationObserver(() => {
    syncUnvisitedMarkers();
    renderWhisper("");
  });
  sceneObs.observe(body, { attributes: true, attributeFilter: ["data-scene"] });

  syncUnvisitedMarkers();
  renderWhisper("");

  // Idle Ambient Micro-Life Nudge: every 6.8s, gently breathe ONE untouched toy in the active scene!
  let nudgeCursor = 0;
  setInterval(() => {
    if (document.hidden || reduced.matches) return;
    if (document.querySelector("dialog[open]") || body.classList.contains("is-unbinding")) return;
    const sc = curScene();
    const list = ROOM_TOYS[sc] || ROOM_TOYS.tokyo;
    const seenMap = state.toys[sc] || {};
    const untouched = list.filter(t => !seenMap[t.key]);
    if (!untouched.length) return;

    const pick = untouched[nudgeCursor % untouched.length];
    nudgeCursor += 1;
    const el = document.querySelector(pick.sel);
    if (!el) return;
    el.classList.add("is-nudging");
    if (pick.key === "whisky") {
      const cp = document.getElementById("causticPulse");
      cp?.classList.add("is-clink");
      setTimeout(() => cp?.classList.remove("is-clink"), 620);
    }
    setTimeout(() => el.classList.remove("is-nudging"), 960);
  }, 6800);
})();
