/* Book 2 Midnight Baseball Locker Room — Diegetic Interactive Props
 * Smartphone court-docket intercepts, physical baseball glove-toss, and locker breaker switch.
 * Active strictly when body[data-scene="locker"]. Zero whisky/casino props.
 */
(() => {
  "use strict";

  const body = document.body;
  const stage = document.getElementById("stageWorld");
  const roomArt = document.querySelector(".room-art");
  if (!stage || !roomArt) return;

  const INTERCEPTS = [
    {
      tag: "BANK ALERT · 5848",
      time: "2021–2024 · 第 24 通冒名通话",
      text: "电汇 500,000.00 USD 已放行（语音核验：账户本人）。"
    },
    {
      tag: "SMS · 庄家马修·鲍耶",
      time: "2023.11.17 · 14:00",
      text: "“我现在就在纽波特比奇，看见翔平正在遛狗。你一直不回我电话。”"
    },
    {
      tag: "SMS · 水原一平",
      time: "2023.06.22–24 · 连续三天",
      text: "“last, last one, I promise.”"
    },
    {
      tag: "包裹签收 · 道奇更衣室",
      time: "2024.01–03",
      text: "收件人：Jay Min · eBay / Whatnot 球员卡累计 32.5 万美元。"
    },
    {
      tag: "庭审速记 · 第 10 页",
      time: "2024.06.04 · 加州圣安娜",
      text: "法官：“尽管如此，您需要翻译吗？”　水原：“不用了，先生。”"
    }
  ];

  // Lightweight opt-in WebAudio synthesis for locker-room foley (only fires when sound is unmuted)
  let lockerCtx = null;
  function getAudioCtx() {
    if (!document.getElementById("audioToggle")?.classList.contains("is-playing")) return null;
    try {
      if (!lockerCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        lockerCtx = new AC();
      }
      if (lockerCtx.state === "suspended") lockerCtx.resume().catch(() => {});
      return lockerCtx;
    } catch (_) {
      return null;
    }
  }

  function playPhonePing() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Soft table vibrate buzz + subtle glass chime
    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(118, now);
    osc1.frequency.exponentialRampToValueAtTime(92, now + 0.12);
    g1.gain.setValueAtTime(0.001, now);
    g1.gain.linearRampToValueAtTime(0.09, now + 0.015);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc1.connect(g1).connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.15);

    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(1046.5, now + 0.04);
    osc2.frequency.exponentialRampToValueAtTime(1318.5, now + 0.18);
    g2.gain.setValueAtTime(0.001, now + 0.04);
    g2.gain.linearRampToValueAtTime(0.045, now + 0.06);
    g2.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);
    osc2.connect(g2).connect(ctx.destination);
    osc2.start(now + 0.04);
    osc2.stop(now + 0.36);
  }

  function playGloveThud() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Dull leather pocket impact
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.11);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);

    // Brief leather scuff noise burst
    const len = Math.floor(ctx.sampleRate * 0.06);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.3));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.value = 620;
    flt.Q.value = 1.4;
    const gn = ctx.createGain();
    gn.gain.value = 0.16;
    src.connect(flt).connect(gn).connect(ctx.destination);
    src.start(now);
  }

  // Mount interactive locker-room layer inside roomArt so tall/wide coordinates map 1:1 with the photo!
  const layer = document.createElement("div");
  layer.className = "locker-props";
  layer.setAttribute("aria-label", "更衣室桌面物件");
  layer.innerHTML =
    // 1. Overhead stall lamp switch hotspot
    '<button type="button" class="locker-hs locker-lamp" id="hsLockerLamp" aria-label="轻触熄灭或打开更衣室顶灯">' +
      '<span class="locker-glint" aria-hidden="true"></span>' +
    "</button>" +
    // 2. Smartphone screen wake glow & clickable hotspot
    '<button type="button" class="locker-hs locker-phone" id="hsPhone" aria-label="轻触查看更衣室手机短信与银行提醒">' +
      '<span class="phone-screen-glow" id="phoneGlow" aria-hidden="true"></span>' +
      '<span class="phone-pulse-dot" aria-hidden="true"></span>' +
    "</button>" +
    // 3. Scuffed baseball inside worn leather glove
    '<button type="button" class="locker-hs locker-ball" id="hsBall" aria-label="轻抛手套里的棒球">' +
      '<span class="ball-pocket-shadow" id="ballShadow" aria-hidden="true"></span>' +
      '<img class="ball-sprite" id="ballSprite" src="./assets/study/locker_ball.png?v=b21" alt="" draggable="false">' +
    "</button>";
  roomArt.appendChild(layer);

  // Floating diegetic phone intercept card (positioned gracefully over the bench)
  const interceptCard = document.createElement("div");
  interceptCard.className = "locker-intercept";
  interceptCard.id = "lockerIntercept";
  interceptCard.setAttribute("role", "status");
  interceptCard.setAttribute("aria-live", "polite");
  stage.appendChild(interceptCard);

  // Sync tall vs wide geometry automatically
  function syncLockerCoords() {
    const isTall = roomArt.dataset.plate === "tall";
    layer.classList.toggle("is-tall", isTall);
  }
  const obs = new MutationObserver(syncLockerCoords);
  obs.observe(roomArt, { attributes: true, attributeFilter: ["data-plate"] });
  syncLockerCoords();

  // 1. Overhead locker light toggle (reuses existing global light switch via custom event or direct hook)
  const hsLockerLamp = document.getElementById("hsLockerLamp");
  try {
    if (localStorage.getItem("b2-lamp-discovered") === "1") body.classList.add("lamp-discovered");
  } catch (_) {}

  if (hsLockerLamp) {
    hsLockerLamp.addEventListener("click", () => {
      body.classList.add("lamp-discovered");
      try { localStorage.setItem("b2-lamp-discovered", "1"); } catch (_) {}
      const mainLamp = document.getElementById("hsLamp");
      if (mainLamp) mainLamp.click();
    });
  }

  // 2. Smartphone tap -> wake screen + cycle real federal docket intercepts
  const hsPhone = document.getElementById("hsPhone");
  const phoneGlow = document.getElementById("phoneGlow");
  let interceptIdx = 0;
  let interceptTimer = null;

  if (hsPhone) {
    hsPhone.addEventListener("click", () => {
      body.classList.add("phone-discovered");
      const item = INTERCEPTS[interceptIdx % INTERCEPTS.length];
      interceptIdx += 1;
      playPhonePing();

      if (phoneGlow) {
        phoneGlow.classList.remove("is-awake");
        void phoneGlow.offsetWidth;
        phoneGlow.classList.add("is-awake");
      }
      interceptCard.innerHTML =
        '<div class="li-top"><span class="li-tag">' + item.tag + '</span><span class="li-time">' + item.time + "</span></div>" +
        '<div class="li-body">' + item.text + "</div>";
      interceptCard.classList.add("is-show");
      clearTimeout(interceptTimer);
      interceptTimer = setTimeout(() => {
        interceptCard.classList.remove("is-show");
      }, 4800);
    });
  }

  // 3. Baseball glove toss physics (60fps gravity parabola + seam rotation + leather thud)
  const hsBall = document.getElementById("hsBall");
  const ballSprite = document.getElementById("ballSprite");
  const ballShadow = document.getElementById("ballShadow");
  let tossAnim = 0;
  let tossCount = 0;

  if (hsBall && ballSprite && ballShadow) {
    hsBall.addEventListener("click", () => {
      if (tossAnim) cancelAnimationFrame(tossAnim);
      tossCount += 1;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) {
        playGloveThud();
        return;
      }

      // 3 natural player glove-toss heights/spins so repeated taps never feel mechanical
      const styles = [
        { peak: 92, dur: 540, spin: 210, drift: -6 },
        { peak: 138, dur: 680, spin: -340, drift: 8 },
        { peak: 66, dur: 440, spin: 145, drift: -3 }
      ];
      const st = styles[tossCount % styles.length];
      const start = performance.now();
      hsBall.classList.add("is-tossing");
      ballSprite.classList.add("is-airborne");
      ballShadow.classList.add("is-airborne");

      function frame(now) {
        const t = Math.min(1, (now - start) / st.dur);
        // Smooth physical parabola: 4t(1-t) peaks at 1.0 when t=0.5
        const arc = 4 * t * (1 - t);
        const y = -arc * st.peak;
        const x = Math.sin(t * Math.PI) * st.drift;
        const rot = t * st.spin;
        const sc = 1 + arc * 0.09;
        ballSprite.style.transform =
          "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) rotate(" + rot.toFixed(1) + "deg) scale(" + sc.toFixed(3) + ")";

        if (t < 1) {
          tossAnim = requestAnimationFrame(frame);
        } else {
          // Catch thud & brief pocket settle
          playGloveThud();
          ballSprite.style.transform = "translate3d(0,3px,0) scale(1.03,0.96)";
          setTimeout(() => {
            ballSprite.style.transform = "";
            ballSprite.classList.remove("is-airborne");
            ballShadow.classList.remove("is-airborne");
            hsBall.classList.remove("is-tossing");
            tossAnim = 0;
          }, 110);
        }
      }
      tossAnim = requestAnimationFrame(frame);
    });
  }
})();
