/* Book 2 Midnight Baseball Locker Room — Five Diegetic Interactive Props
 * 1. Banker's lamp pull-chain (#hsLockerLamp)
 * 2. Clubhouse brass flip coin (#lockerCoin — directional swipe flip + rotational inertia + streak whisper)
 * 3. "Jay Min" 12-card vintage baseball dossier pack (#lockerCards — frameless 3D desk peek)
 * 4. Vibrating smartphone with 8 federal court-docket intercepts (#hsPhone — click & swipe browser)
 * 5. Scuffed baseball in leather glove (#hsBall — hold-to-lift, drag/flick arc throw, pocket rebound)
 * Active strictly when body[data-scene="locker"]. Zero whisky/casino props.
 */
(() => {
  "use strict";

  const body = document.body;
  const stage = document.getElementById("stageWorld");
  const roomArt = document.querySelector(".room-art");
  if (!stage || !roomArt) return;

  const reducedMotion = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  const isReduced = () => Boolean(reducedMotion.matches);
  const isConstrained = () => Boolean(navigator.connection?.saveData) || body.hasAttribute("data-light-render");
  const isLockerActive = () => body.dataset.scene === "locker";
  const isModalOpen = () => Boolean(
    body.classList.contains("is-hand-view") ||
    body.classList.contains("is-unbinding") ||
    document.querySelector("dialog[open]")
  );
  const canInteract = () => isLockerActive() && !isModalOpen() && !document.hidden;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function createVelocityTracker() {
    const samples = [];
    return {
      push(x, y, t) {
        samples.push({ x, y, t });
        while (samples.length > 8 || (samples.length > 2 && t - samples[0].t > 95)) {
          samples.shift();
        }
      },
      velocity(now) {
        if (samples.length < 2) return { vx: 0, vy: 0 };
        const last = samples[samples.length - 1];
        if (now - last.t > 110) return { vx: 0, vy: 0 };
        let ref = samples[0];
        for (let i = samples.length - 2; i >= 0; i--) {
          ref = samples[i];
          if (last.t - ref.t >= 24) break;
        }
        const dt = Math.max(0.012, (last.t - ref.t) / 1000);
        return {
          vx: clamp((last.x - ref.x) / dt, -3600, 3600),
          vy: clamp((last.y - ref.y) / dt, -3600, 3600)
        };
      }
    };
  }

  const notifyDiscovery = toy => {
    document.dispatchEvent(new CustomEvent("study-toy-discovery", { detail: { scene: "locker", toy } }));
  };

  const INTERCEPTS = [
    {
      tag: "BANK ALERT · 5848",
      time: "2021–2024 · 第 24 通冒名通话",
      text: "电汇 500,000.00 USD 已放行（语音核验记录：账户本人）。"
    },
    {
      tag: "SMS · 庄家马修·鲍耶",
      time: "2023.11.17 · 14:00",
      text: "“我现在就在纽波特比奇，看见翔平正在遛狗。你一直不回我电话。”"
    },
    {
      tag: "SMS · 水原一平",
      time: "2023.06.22–24 · 连续三天",
      text: "“last, last one, I promise.”（再给我最后一次额度，我发誓。）"
    },
    {
      tag: "包裹签收 · 道奇更衣室",
      time: "2024.01–03",
      text: "收件人：Jay Min · eBay / Whatnot 棒球球星卡累计 32.5 万美元。"
    },
    {
      tag: "验证码改绑 · 尾号 0373",
      time: "2021.10 · 网银后台记录",
      text: "5848 薪资户六位短信验证码已转入翻译个人号码 0373。"
    },
    {
      tag: "支票异动 · $60,000.00",
      time: "2023 · 牙医账单双账本",
      text: "大谷已垫付牙医费；同额 60,000 美元支票悄然存入水原个人户头。"
    },
    {
      tag: "网银追踪 · DeviceID 647519282",
      time: "2022–2024 · 联邦取证报告",
      text: "全部 1,697.5 万美元外流电汇，均与同一台随身设备指纹吻合。"
    },
    {
      tag: "庭审速记 · 第 10 页",
      time: "2024.06.04 · 加州圣安娜",
      text: "法官：“尽管如此，您需要翻译吗？”　水原：“不用了，先生。”"
    }
  ];

  const DOSSIER_CARDS = [
    { no: "01", badge: "★", ink: "#142638", title: "5848 薪资户", sub: "凤凰城孤岛账户", kind: "vault",
      verdict: "零监控盲区", note: "六年未设网银、对经纪与会计全封闭的工资户，成了唯一无人对账的暗门。" },
    { no: "02", badge: "◆", ink: "#912329", title: "Jay Min 球星卡", sub: "32.5 万美元化名包裹", kind: "slab",
      verdict: "套现备用金", note: "用盗转资金在 eBay 与 Whatnot 拍下上千张球星卡，化名寄往道奇俱乐部。" },
    { no: "03", badge: "◆", ink: "#912329", title: "六万美元牙医费", sub: "同一笔账收了两次", kind: "check",
      verdict: "私账试探", note: "牙医早已收到大谷信用卡付款，另一张六万美元支票却进了翻译自己的口袋。" },
    { no: "04", badge: "★", ink: "#142638", title: "首尔更衣室", sub: "高尺巨蛋赛后对质", kind: "bench",
      verdict: "谎言崩口", note: "向全队坦白赌债散会后，他仍站在储物柜前替毫不知情的大谷翻完了三句提问。" },
    { no: "05", badge: "◆", ink: "#912329", title: "纽波特比奇盯梢", sub: "庄家路边看见遛狗", kind: "lamp",
      verdict: "催债升级", note: "失联数日后庄家把电话追到球星住处街角，信用赊账彻底变成现实威胁。" },
    { no: "06", badge: "◆", ink: "#912329", title: "最后一次额度", sub: "连发三天 Last One", kind: "sms",
      verdict: "追损失控", note: "连续三天，他都把这次追加说成最后一次。把三条消息按日期排在一起看。" },
    { no: "07", badge: "★", ink: "#142638", title: "第 24 通录音", sub: "银行电话里的假本人", kind: "wave",
      verdict: "声纹铁证", note: "二十四次致电银行自称账户本人，连球星私人背景问答都能对答如流。" },
    { no: "08", badge: "★", ink: "#142638", title: "0373 验证码", sub: "改绑手机与私人邮箱", kind: "otp",
      verdict: "权限劫持", note: "把银行风控最关键的二次核验短码接进自己口袋，彻底绕开本人确认。" },
    { no: "09", badge: "◆", ink: "#912329", title: "1911 维加斯电汇", sub: "单笔五十万洗码通道", kind: "wire",
      verdict: "赌场结算链", note: "从 5848 划出的五十万美元整笔汇入庄家关联户 1911，转眼化作维加斯贵宾厅筹码。" },
    { no: "10", badge: "★", ink: "#142638", title: "四页求情信", sub: "哭穷与检方六份铁证", kind: "letter",
      verdict: "叙事破产", note: "辩称全天候待命且收入拮据，却被检方调出的银行余额与头等舱账单逐条戳穿。" },
    { no: "11", badge: "★", ink: "#142638", title: "法庭第 10 页", sub: "“您需要翻译吗？”", kind: "gavel",
      verdict: "身份反讽", note: "替别人开口六年的人站在认罪席上，听见联邦法官按程序问他需不需要一名翻译。" },
    { no: "12", badge: "◆", ink: "#912329", title: "57 个月联邦实刑", sub: "1,697 万美元追偿令", kind: "bars",
      verdict: "终局落槌", note: "一万九千次下注净亏四千零六十八万美元，最终化作四年九个月刑期与天价追偿。" }
  ];

  // Lightweight opt-in WebAudio synthesis for locker-room foley (only fires when sound is unmuted)
  function playPhonePing() {
    const output = window.StudySound?.deskOutput?.();
    if (!output) return;
    const ctx = output.context;
    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(122, now);
    osc1.frequency.exponentialRampToValueAtTime(90, now + 0.14);
    g1.gain.setValueAtTime(0.001, now);
    g1.gain.linearRampToValueAtTime(0.095, now + 0.015);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc1.connect(g1).connect(output);
    osc1.start(now);
    osc1.stop(now + 0.17);

    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(1046.5, now + 0.045);
    osc2.frequency.exponentialRampToValueAtTime(1318.5, now + 0.19);
    g2.gain.setValueAtTime(0.001, now + 0.045);
    g2.gain.linearRampToValueAtTime(0.045, now + 0.065);
    g2.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);
    osc2.connect(g2).connect(output);
    osc2.start(now + 0.045);
    osc2.stop(now + 0.36);
  }

  function playGloveThud(gainScale = 1, pitch = 155) {
    const output = window.StudySound?.deskOutput?.();
    if (!output) return;
    const ctx = output.context;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.11);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24 * gainScale, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g).connect(output);
    osc.start(now);
    osc.stop(now + 0.15);

    const len = Math.floor(ctx.sampleRate * 0.065);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.32));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.value = 640;
    flt.Q.value = 1.4;
    const gn = ctx.createGain();
    gn.gain.value = 0.15 * gainScale;
    src.connect(flt).connect(gn).connect(output);
    src.start(now);
  }

  function playLeatherRub() {
    const output = window.StudySound?.deskOutput?.();
    if (!output) return;
    const ctx = output.context;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.24);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.65;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.value = 820;
    flt.Q.value = 1.9;
    const gn = ctx.createGain();
    gn.gain.value = 0.11;
    src.connect(flt).connect(gn).connect(output);
    src.start(now);
  }

  function playPhoneSlide(dir = 1) {
    const output = window.StudySound?.deskOutput?.();
    if (!output) return;
    const ctx = output.context;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(dir >= 0 ? 540 : 660, now);
    osc.frequency.exponentialRampToValueAtTime(dir >= 0 ? 720 : 490, now + 0.05);
    g.gain.setValueAtTime(0.0008, now);
    g.gain.linearRampToValueAtTime(0.024, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.065);
    osc.connect(g).connect(output);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  function playBallPick() {
    const output = window.StudySound?.deskOutput?.();
    if (!output) return;
    const ctx = output.context;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.055);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.45;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.value = 720;
    flt.Q.value = 1.6;
    const gn = ctx.createGain();
    gn.gain.value = 0.065;
    src.connect(flt).connect(gn).connect(output);
    src.start(now);
  }

  function playCoinRing(isSettle, power = 0.6) {
    const output = window.StudySound?.deskOutput?.();
    if (!output) return;
    const ctx = output.context;
    const now = ctx.currentTime;
    const pScale = clamp(0.88 + power * 0.24, 0.85, 1.18);
    const freqs = isSettle ? [1820, 3140] : [2460 * pScale, 3980 * pScale, 5620 * pScale];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.985, now + (isSettle ? 0.14 : 0.36));
      g.gain.setValueAtTime(0.0008, now);
      g.gain.linearRampToValueAtTime((isSettle ? 0.032 : (0.036 + 0.018 * power)) / (idx + 1), now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0005, now + (isSettle ? 0.15 : 0.38));
      osc.connect(g).connect(output);
      osc.start(now);
      osc.stop(now + (isSettle ? 0.16 : 0.40));
    });
    if (isSettle) playGloveThud(0.45, 195);
  }

  // Inject self-contained CSS for the new Locker Room foreground toys (#lockerCoin, #lockerCards, phone buzz & swipe, baseball lift)
  if (!document.getElementById("lockerToysCss")) {
    const st = document.createElement("style");
    st.id = "lockerToysCss";
    st.textContent =
      "body:not([data-scene='locker']) .locker-toy{display:none!important;pointer-events:none!important}" +
      ".locker-toy{position:absolute;z-index:21;padding:0;border:0;background:none;cursor:pointer;transform:translate(-50%,-50%);touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none}" +
      ".locker-toy:focus-visible{outline:1.5px solid rgba(228,194,130,.72);outline-offset:4px;border-radius:8px}" +
      ".locker-toy::after{content:attr(data-label);position:absolute;bottom:108%;left:50%;transform:translateX(-50%);white-space:nowrap;font:12px/1.5 system-ui;background:#10141ced;color:#e8d0a2;border:1px solid rgba(214,174,108,.32);padding:4px 10px;border-radius:14px;opacity:0;pointer-events:none;transition:opacity .18s}" +
      "@media(hover:hover){.locker-toy:hover::after{opacity:1}}" +
      ".locker-toy.is-result::after,.locker-toy:focus-visible::after{opacity:1}" +
      "#lockerCoin{left:12.2%;top:86.0%;width:5.6%;aspect-ratio:1.6;overflow:visible;touch-action:none;cursor:grab}" +
      "#lockerCoin.is-dragging{cursor:grabbing}" +
      "#lockerCoin canvas{position:absolute;left:-35%;bottom:-10%;width:170%;height:220%;display:block;pointer-events:none;transition:filter .24s ease}" +
      "body[data-light='on'] #lockerCoin canvas{animation:wheelGleam 5.2s ease-in-out -1.3s infinite}" +
      "body[data-light='off'] #lockerCoin canvas{filter:brightness(.72) saturate(.78);animation:wheelGleamDim 5.2s ease-in-out -1.3s infinite}" +
      "#lockerCoin:hover canvas,#lockerCoin.is-nudging canvas,#lockerCoin.is-dragging canvas{animation:none!important;filter:brightness(1.16) drop-shadow(0 0 12px rgba(255,222,154,.68))}" +
      "#lockerCards{left:44.4%;top:88.8%;width:7.5%;aspect-ratio:3.45;perspective:900px;--tilt:73deg;--turn:-79deg;transition:opacity .26s ease,transform .28s cubic-bezier(.22,1,.36,1)}" +
      "#lockerCards[aria-expanded='true']{opacity:0;pointer-events:none;transform:translate(-50%,-66%) scale(1.14)}" +
      "#lockerCards .pack,#lockerCards .leaf{position:absolute;left:50%;top:50%;width:63%;aspect-ratio:5/7;transform-style:preserve-3d;transform:translate(-50%,-50%) rotateX(var(--tilt)) rotateZ(var(--turn))}" +
      "#lockerCards .pack{border-radius:5%;background:#6e563a;box-shadow:-1px 0 #a8875e,-3px 0 #4a301e,-5px 0 #b3a182,-7px 0 #5b4733,-9px 0 #362617,-12px 2px 7px 2px rgba(8,5,3,.72),-16px 5px 18px 6px rgba(5,3,2,.64)}" +
      "#lockerCards .pack canvas,#lockerCards .leaf canvas{width:100%;height:100%;display:block;border-radius:5%;pointer-events:none}" +
      "#lockerCards .leaf{transform:translate(-54%,-53%) rotateX(var(--tilt)) rotateZ(-71deg);transition:transform .56s cubic-bezier(.23,.74,.19,1)}" +
      "#lockerCards.is-nudging .leaf{transform:translate(-62%,-57%) rotateX(var(--tilt)) rotateZ(-62deg)}" +
      "#lockerCards .leaf::after{content:'';position:absolute;inset:-4%;border-radius:6%;pointer-events:none;mix-blend-mode:screen;background:radial-gradient(ellipse at 46% 38%,rgba(255,240,198,.72) 0%,rgba(232,184,106,.26) 46%,transparent 74%);opacity:.26;animation:cardsGleam 5.2s ease-in-out -2.2s infinite;transition:opacity .24s ease}" +
      "#lockerCards:hover .leaf::after,#lockerCards.is-nudging .leaf::after{animation:none;opacity:.94}" +
      "body[data-light='off'] #lockerCards canvas{filter:brightness(.76) saturate(.84)}" +
      "body[data-light='off'] #lockerCards .leaf::after{background:radial-gradient(ellipse at 46% 38%,rgba(198,226,255,.64) 0%,rgba(146,192,246,.24) 48%,transparent 76%)}" +
      "body[data-light-render] #lockerCoin canvas,body[data-light-render] #lockerCards .leaf::after{animation:none!important}" +
      ".locker-props .locker-ball{z-index:1;touch-action:none;cursor:grab}" +
      ".locker-props .locker-ball.is-holding{cursor:grabbing}" +
      ".locker-props .locker-ball.is-holding::after{opacity:0!important}" +
      ".locker-props .locker-phone{z-index:2;touch-action:none}" +
      ".locker-props .locker-lamp{z-index:2}" +
      "@keyframes phoneTableBuzz{0%,100%{transform:translate3d(0,0,0)}20%{transform:translate3d(-1.6px,.8px,0)}40%{transform:translate3d(1.6px,-.8px,0)}60%{transform:translate3d(-1.3px,-.5px,0)}80%{transform:translate3d(1.2px,.6px,0)}}" +
      ".locker-phone.is-buzzing{animation:phoneTableBuzz .22s linear}" +
      ".locker-phone.is-nudging .phone-screen-glow{opacity:.62!important;transition:opacity .45s ease}" +
      ".locker-intercept.is-show{pointer-events:auto;touch-action:none;cursor:grab}" +
      ".locker-intercept.is-dragging{cursor:grabbing}" +
      ".locker-intercept .li-viewport{overflow:hidden}" +
      ".locker-intercept .li-slide{will-change:transform,opacity}" +
      ".locker-intercept .li-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:9px;padding-top:7px;border-top:1px solid rgba(154,200,245,.15)}" +
      ".locker-intercept .li-dots{display:inline-flex;align-items:center;gap:5px}" +
      ".locker-intercept .li-dot{width:6px;height:6px;padding:0;border:0;border-radius:50%;background:rgba(164,204,244,.28);cursor:pointer;transition:transform .16s ease,background-color .16s ease}" +
      ".locker-intercept .li-dot:hover,.locker-intercept .li-dot:focus-visible{background:rgba(164,204,244,.68);outline:none}" +
      ".locker-intercept .li-dot.is-active{background:#8ec5f8;transform:scale(1.32)}" +
      ".locker-intercept .li-nav{display:inline-flex;align-items:center;gap:4px}" +
      ".locker-intercept .li-btn{min-width:24px;height:24px;padding:0 5px;border:1px solid rgba(154,200,245,.20);border-radius:6px;background:rgba(18,28,42,.56);color:rgba(226,238,250,.86);font:500 13px/1 system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;transition:border-color .16s ease,background-color .16s ease,color .16s ease}" +
      ".locker-intercept .li-btn:hover,.locker-intercept .li-btn:focus-visible{border-color:rgba(154,200,245,.58);background:rgba(32,50,74,.78);color:#fff;outline:none}" +
      ".locker-intercept .li-count{font:500 10.5px/1 'Inter',ui-monospace,monospace;letter-spacing:.06em;color:rgba(196,218,240,.68);margin:0 3px;font-variant-numeric:tabular-nums}" +
      "body[data-light-render] .locker-intercept{backdrop-filter:none;background:rgba(11,15,22,.94)}" +
      "@media(prefers-reduced-motion:reduce){.locker-intercept .li-dot,.locker-intercept .li-btn{transition:none!important}}" +
      "@media(max-aspect-ratio:6/5),(max-width:820px){#lockerCoin{left:10.5%;top:85.6%;width:8.6%}#lockerCoin::after{left:0;transform:translateX(-4%)}#lockerCards{left:44.8%;top:88.4%;width:9.8%;--tilt:75deg}#lockerCards::before{content:'';position:absolute;inset:-7px -4px}}";
    document.head.appendChild(st);
  }

  // Mount interactive locker-room photo hotspots inside roomArt
  const layer = document.createElement("div");
  layer.className = "locker-props";
  layer.setAttribute("aria-label", "更衣室桌面物件");
  layer.innerHTML =
    '<button type="button" class="locker-hs locker-lamp" id="hsLockerLamp" aria-label="轻触熄灭或打开更衣室台灯">' +
      '<span class="locker-glint" aria-hidden="true"></span>' +
    "</button>" +
    '<button type="button" class="locker-hs locker-phone" id="hsPhone" aria-label="轻触查看更衣室手机短信与银行提醒">' +
      '<span class="phone-screen-glow" id="phoneGlow" aria-hidden="true"></span>' +
      '<span class="phone-pulse-dot" aria-hidden="true"></span>' +
    "</button>" +
    '<button type="button" class="locker-hs locker-ball" id="hsBall" aria-label="轻触抛接或慢搓手套里的棒球">' +
      '<span class="ball-pocket-shadow" id="ballShadow" aria-hidden="true"></span>' +
      '<img class="ball-sprite" id="ballSprite" src="./assets/study/locker_ball.png?v=b25" alt="" draggable="false">' +
    "</button>";
  roomArt.appendChild(layer);

  // Floating diegetic phone intercept card
  const interceptCard = document.createElement("div");
  interceptCard.className = "locker-intercept";
  interceptCard.id = "lockerIntercept";
  interceptCard.setAttribute("role", "status");
  interceptCard.setAttribute("aria-live", "polite");
  stage.appendChild(interceptCard);

  function syncLockerCoords() {
    const isTall = roomArt.dataset.plate === "tall";
    layer.classList.toggle("is-tall", isTall);
  }
  const obs = new MutationObserver(syncLockerCoords);
  obs.observe(roomArt, { attributes: true, attributeFilter: ["data-plate"] });
  syncLockerCoords();

  // ---------- TOY 1: BANKER'S LAMP PULL-CHAIN ----------
  const hsLockerLamp = document.getElementById("hsLockerLamp");
  try {
    if (localStorage.getItem("b2-lamp-discovered") === "1") body.classList.add("lamp-discovered");
  } catch (_) {}

  if (hsLockerLamp) {
    hsLockerLamp.addEventListener("click", () => {
      body.classList.add("lamp-discovered");
      try { localStorage.setItem("b2-lamp-discovered", "1"); } catch (_) {}
      notifyDiscovery("lockerLamp");
      const mainLamp = document.getElementById("hsLamp");
      if (mainLamp) mainLamp.click();
    });
  }

  // ---------- TOY 2: CLUBHOUSE BRASS FLIP COIN (#lockerCoin) ----------
  const coinBtn = document.createElement("button");
  coinBtn.type = "button";
  coinBtn.id = "lockerCoin";
  coinBtn.className = "locker-toy";
  coinBtn.dataset.label = "轻弹开赛铜币";
  coinBtn.setAttribute("aria-label", "轻弹或划动翻转更衣室开赛黄铜纪念币");
  const coinCanvas = document.createElement("canvas");
  const COIN_W = 408;
  const COIN_H = 330;
  const COIN_CX = 204;
  const COIN_BASE_Y = 269;
  const COIN_RX = 56;
  let coinScale = 1;
  coinCanvas.setAttribute("aria-hidden", "true");
  coinBtn.appendChild(coinCanvas);
  stage.appendChild(coinBtn);
  const cc = coinCanvas.getContext("2d");

  function syncCoinCanvasDpr() {
    const dpr = clamp(window.devicePixelRatio || 1, 1, isConstrained() ? 1.25 : 2.25);
    const nextScale = Math.round(dpr * 4) / 4;
    const targetW = Math.round(COIN_W * nextScale);
    const targetH = Math.round(COIN_H * nextScale);
    if (coinCanvas.width !== targetW || coinCanvas.height !== targetH) {
      coinScale = nextScale;
      coinCanvas.width = targetW;
      coinCanvas.height = targetH;
    }
  }

  let coinState = {
    side: 0,
    startSide: 0,
    lift: 0,
    vy: 0,
    driftX: 0,
    vx: 0,
    spinAngle: 0,
    omega: 0,
    yawAngle: 0,
    yawVel: 0,
    rollTilt: 0,
    wobbleAmp: 0,
    wobblePhase: 0,
    tiltX: 0.42,
    bounces: 0,
    settledThisFlip: false,
    phase: "idle",
    streakSide: -1,
    streakCount: 0,
    lastDir: 0
  };
  let coinAnim = 0;
  let coinPreviewRaf = 0;
  let coinHideTimer = 0;
  let coinDrag = null;
  let coinLastPointerHandledAt = -Infinity;
  let lastCoinStyle = -1;

  const coinKey = "dr-coin-v1";
  try {
    if (localStorage.getItem(coinKey) === "1") coinState.side = 1;
  } catch (_) {}
  coinBtn.dataset.side = String(coinState.side);
  coinBtn.dataset.phase = "idle";

  function settleCoin(side, silent = false) {
    try { localStorage.setItem(coinKey, String(side)); } catch (_) {}
    coinBtn.dataset.side = String(side);
    if (!silent) {
      document.dispatchEvent(new CustomEvent("study-contact", { detail: "coin" }));
      playCoinRing(true);
    }
  }

  function showCoinResult(side) {
    const baseLbl = side === 0 ? "正面 · 本垒守住" : "反面 · 5848 赊账线";
    const fullLbl = coinState.streakCount >= 2
      ? baseLbl + " · 连出 " + coinState.streakCount + " 次"
      : baseLbl + " · 再抛一次";
    coinBtn.dataset.label = fullLbl;
    coinBtn.setAttribute("aria-label", fullLbl);
    coinBtn.classList.add("is-result");
    clearTimeout(coinHideTimer);
    coinHideTimer = setTimeout(() => {
      coinBtn.classList.remove("is-result");
      coinBtn.dataset.label = "轻弹开赛铜币";
    }, 2800);
  }

  function drawBrassCoin() {
    if (!cc) return;
    cc.setTransform(coinScale, 0, 0, coinScale, 0, 0);
    cc.clearRect(0, 0, COIN_W, COIN_H);
    const cx = COIN_CX + coinState.driftX;
    const baseY = COIN_BASE_Y;
    const cy = baseY - coinState.lift;
    const rx = COIN_RX;
    const airborne = coinState.lift > 0.6;
    const wobble = coinState.wobbleAmp * Math.cos(coinState.wobblePhase);
    const cosSpin = Math.cos(coinState.spinAngle);
    const ry = airborne
      ? Math.max(4.5, rx * (Math.abs(cosSpin) * 0.80 + 0.12))
      : Math.max(8, rx * (coinState.tiltX + Math.abs(wobble) * 0.24));
    const showSide = airborne
      ? (cosSpin >= 0 ? coinState.startSide : 1 - coinState.startSide)
      : coinState.side;
    const planeTilt = coinState.rollTilt + wobble * 0.38;

    // 1. Oak wood contact / drop shadow
    cc.save();
    const shScale = 1 + coinState.lift * 0.0032;
    const shAlpha = Math.max(0.14, 0.62 - coinState.lift * 0.0034);
    const shGrad = cc.createRadialGradient(cx + 4, baseY + 6, 4, cx + 5, baseY + 7, rx * 1.18 * shScale);
    shGrad.addColorStop(0, "rgba(6, 3, 1, " + shAlpha.toFixed(2) + ")");
    shGrad.addColorStop(0.65, "rgba(8, 4, 2, " + (shAlpha * 0.45).toFixed(2) + ")");
    shGrad.addColorStop(1, "rgba(8, 4, 2, 0)");
    cc.fillStyle = shGrad;
    cc.beginPath();
    cc.ellipse(cx + 5, baseY + 7, rx * 1.12 * shScale, rx * 0.46 * shScale, 0, 0, Math.PI * 2);
    cc.fill();
    cc.restore();

    // 2. Coin body rotated gently by directional roll tilt / landing wobble
    cc.save();
    cc.translate(cx, cy);
    if (Math.abs(planeTilt) > 0.001) cc.rotate(planeTilt);

    // Milled brass rim thickness
    const rimH = Math.max(3, 8 * (1 - Math.min(0.62, coinState.lift / 140)));
    const rimGrad = cc.createLinearGradient(-rx, 0, rx, 0);
    ["#3c210d", "#9f6c2e", "#f4d28a", "#78491a", "#3c210d", "#c79248", "#4b2910"].forEach((col, i) => rimGrad.addColorStop(i / 6, col));
    cc.fillStyle = rimGrad;
    cc.beginPath();
    cc.ellipse(0, rimH, rx, ry, 0, 0, Math.PI);
    cc.lineTo(-rx, 0);
    cc.ellipse(0, 0, rx, ry, 0, Math.PI, 0, true);
    cc.closePath();
    cc.fill();

    // Subtle vertical serration ticks along rim
    cc.strokeStyle = "rgba(42, 22, 8, 0.48)";
    cc.lineWidth = 1;
    for (let i = -11; i <= 11; i++) {
      const tx = (i / 12) * (rx - 3);
      const ty = Math.sqrt(Math.max(0, 1 - Math.pow(tx / rx, 2))) * ry;
      cc.beginPath();
      cc.moveTo(tx, ty);
      cc.lineTo(tx, ty + rimH - 0.5);
      cc.stroke();
    }

    // 3. Coin top face with engraved baseball / ledger emblem
    const glintShift = Math.sin(coinState.spinAngle) * rx * 0.25;
    const faceGrad = cc.createLinearGradient(-rx + glintShift, -ry, rx + glintShift, ry);
    faceGrad.addColorStop(0, "#fbe2a4");
    faceGrad.addColorStop(0.32, "#cfa054");
    faceGrad.addColorStop(0.68, "#8c5922");
    faceGrad.addColorStop(1, "#e8be74");
    cc.fillStyle = faceGrad;
    cc.beginPath();
    cc.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    cc.fill();

    cc.save();
    cc.scale(1, ry / rx);
    if (Math.abs(coinState.yawAngle) > 0.001) cc.rotate(coinState.yawAngle);
    cc.strokeStyle = "#5a3412";
    cc.lineWidth = 2.2;
    cc.beginPath();
    cc.arc(0, 0, rx - 5, 0, Math.PI * 2);
    cc.stroke();
    cc.strokeStyle = "rgba(255, 244, 206, 0.62)";
    cc.lineWidth = 1.1;
    cc.beginPath();
    cc.arc(0, 0, rx - 9, 0, Math.PI * 2);
    cc.stroke();

    if (showSide === 0) {
      // HEADS: Home Plate Pentagon
      cc.fillStyle = "rgba(68, 38, 12, 0.34)";
      cc.strokeStyle = "#fff1c2";
      cc.lineWidth = 2.2;
      cc.beginPath();
      cc.moveTo(-18, -16);
      cc.lineTo(18, -16);
      cc.lineTo(18, 4);
      cc.lineTo(0, 21);
      cc.lineTo(-18, 4);
      cc.closePath();
      cc.fill();
      cc.stroke();
      cc.fillStyle = "#47270c";
      cc.font = "bold 16px Georgia, serif";
      cc.textAlign = "center";
      cc.textBaseline = "middle";
      cc.fillText("HOME", 0, -3);
    } else {
      // TAILS: 5848 Credit Line Emblem
      cc.strokeStyle = "#47270c";
      cc.lineWidth = 2.4;
      cc.beginPath();
      cc.arc(0, 0, 21, 0, Math.PI * 2);
      cc.stroke();
      cc.fillStyle = "#47270c";
      cc.font = "bold 17px Georgia, serif";
      cc.textAlign = "center";
      cc.textBaseline = "middle";
      cc.fillText("5848", 0, 1);
    }
    cc.restore();
    cc.restore();
  }

  syncCoinCanvasDpr();
  drawBrassCoin();

  function cancelCoinDrag() {
    if (!coinDrag) return;
    const pid = coinDrag.id;
    coinDrag = null;
    coinBtn.classList.remove("is-dragging");
    try {
      if (coinBtn.hasPointerCapture(pid)) coinBtn.releasePointerCapture(pid);
    } catch (_) {}
  }

  function stopCoinToRest({ silent = true, hideResult = false } = {}) {
    if (coinAnim) cancelAnimationFrame(coinAnim);
    if (coinPreviewRaf) cancelAnimationFrame(coinPreviewRaf);
    coinAnim = 0;
    coinPreviewRaf = 0;
    cancelCoinDrag();
    if (hideResult) {
      clearTimeout(coinHideTimer);
      coinBtn.classList.remove("is-result");
      coinBtn.dataset.label = "轻弹开赛铜币";
    }
    coinState.lift = 0;
    coinState.vy = 0;
    coinState.driftX = 0;
    coinState.vx = 0;
    coinState.spinAngle = 0;
    coinState.omega = 0;
    coinState.yawAngle = 0;
    coinState.yawVel = 0;
    coinState.rollTilt = 0;
    coinState.wobbleAmp = 0;
    coinState.wobblePhase = 0;
    coinState.phase = "idle";
    coinBtn.dataset.phase = "idle";
    coinBtn.dataset.side = String(coinState.side);
    drawBrassCoin();
    if (!silent && !coinState.settledThisFlip) {
      coinState.settledThisFlip = true;
      settleCoin(coinState.side);
    }
  }

  function launchCoinFlip({ isSwipe = false, vx = 0, vy = 0, dirX = 0 } = {}) {
    if (!canInteract()) return;
    notifyDiscovery("lockerCoin");
    if (coinAnim) cancelAnimationFrame(coinAnim);
    if (coinPreviewRaf) cancelAnimationFrame(coinPreviewRaf);
    coinAnim = 0;
    coinPreviewRaf = 0;
    clearTimeout(coinHideTimer);
    coinBtn.classList.remove("is-result");

    const nextSide = Math.random() < 0.5 ? 0 : 1;
    if (coinState.streakSide === nextSide) coinState.streakCount += 1;
    else { coinState.streakSide = nextSide; coinState.streakCount = 1; }

    if (isReduced()) {
      coinState.side = nextSide;
      coinState.settledThisFlip = true;
      stopCoinToRest({ silent: true, hideResult: false });
      settleCoin(nextSide);
      showCoinResult(nextSide);
      return;
    }

    syncCoinCanvasDpr();
    const startSide = coinState.side;
    coinState.startSide = startSide;
    coinState.settledThisFlip = false;
    coinState.phase = "air";
    coinBtn.dataset.phase = "air";

    const gravity = 1580; // logical px/s^2
    let peak, driftSpeed, spinDir, power, targetHalfTurns, initRoll, initYawVel;

    if (isSwipe) {
      const speed = Math.hypot(vx, vy);
      power = clamp(speed / 980, 0.25, 1.0);
      const horizDom = Math.abs(vx) >= Math.abs(vy) * 0.55;
      spinDir = horizDom ? (vx >= 0 ? 1 : -1) : (vy <= 0 ? 1 : -1);
      const upBoost = vy < -40 ? clamp(-vy / 920, 0, 1) : 0.18;
      peak = clamp(44 + power * 74 + upBoost * 36, 46, 148);
      driftSpeed = clamp((vx || dirX * 260) * 0.22, -165, 165);
      targetHalfTurns = Math.round(4 + power * 7);
      initRoll = clamp((vx || dirX * 200) / 1400, -0.44, 0.44);
      initYawVel = clamp((vx || dirX * 180) * 0.0085, -7.5, 7.5);
      coinState.lastDir = Math.sign(vx || dirX || spinDir);
    } else {
      const styles = [
        { peak: 110, halfTurns: 7, drift: -58, roll: -0.18, yaw: -2.2, power: 0.78 },
        { peak: 76,  halfTurns: 5, drift:  66, roll:  0.22, yaw:  2.8, power: 0.56 },
        { peak: 52,  halfTurns: 7, drift: -32, roll: -0.12, yaw: -3.6, power: 0.48 },
        { peak: 94,  halfTurns: 6, drift:  46, roll:  0.15, yaw:  1.9, power: 0.68 }
      ];
      let idx = Math.floor(Math.random() * styles.length);
      if (idx === lastCoinStyle) idx = (idx + 1) % styles.length;
      lastCoinStyle = idx;
      const st = styles[idx];
      peak = st.peak;
      driftSpeed = st.drift;
      spinDir = st.drift >= 0 ? 1 : -1;
      power = st.power;
      targetHalfTurns = st.halfTurns;
      initRoll = st.roll;
      initYawVel = st.yaw;
      coinState.lastDir = spinDir;
    }

    const parity = startSide !== nextSide ? 1 : 0;
    const exactHalfTurns = (targetHalfTurns % 2 === parity) ? targetHalfTurns : targetHalfTurns + 1;
    const launchVy = Math.sqrt(2 * gravity * peak);
    const flightTime = (2 * launchVy) / gravity;
    // Pick initial angular velocity with mild aerodynamic decay so landing parity matches nextSide naturally
    const dragRate = 0.65;
    const decayIntegral = (1 - Math.exp(-dragRate * flightTime)) / dragRate;
    const initOmega = spinDir * (exactHalfTurns * Math.PI) / Math.max(0.2, decayIntegral);

    coinState.lift = Math.max(2, coinState.lift);
    coinState.vy = launchVy;
    coinState.vx = driftSpeed;
    coinState.spinAngle = 0;
    coinState.omega = initOmega;
    coinState.rollTilt = initRoll;
    coinState.yawVel = initYawVel;
    coinState.wobbleAmp = 0;
    coinState.wobblePhase = 0;
    coinState.bounces = power > 0.52 ? 2 : 1;

    playCoinRing(false, power);
    let lastNow = performance.now();

    function stepCoin(now) {
      if (!canInteract()) {
        stopCoinToRest({ silent: true, hideResult: true });
        return;
      }
      const rawDt = clamp((now - lastNow) / 1000, 0.001, 0.036);
      lastNow = now;
      const subSteps = rawDt > 0.014 ? 2 : 1;
      const dt = rawDt / subSteps;

      for (let s = 0; s < subSteps; s++) {
        if (coinState.phase === "air") {
          coinState.vy -= gravity * dt;
          coinState.lift += coinState.vy * dt;
          coinState.spinAngle += coinState.omega * dt;
          coinState.omega *= Math.exp(-dragRate * dt);
          coinState.yawAngle += coinState.yawVel * dt;
          coinState.yawVel *= Math.exp(-1.5 * dt);

          // Gentle horizontal arc that drifts in swipe direction then softly pulls back toward center
          coinState.driftX += coinState.vx * dt;
          coinState.vx -= coinState.driftX * 7.2 * dt;
          coinState.vx *= Math.exp(-1.8 * dt);
          coinState.driftX = clamp(coinState.driftX, -66, 66);
          coinState.rollTilt *= Math.exp(-2.2 * dt);

          if (coinState.lift <= 0 && coinState.vy < 0) {
            coinState.lift = 0;
            if (!coinState.settledThisFlip) {
              coinState.settledThisFlip = true;
              coinState.side = nextSide;
              settleCoin(nextSide);
            }
            if (coinState.bounces > 0 && Math.abs(coinState.vy) > 125) {
              coinState.bounces -= 1;
              coinState.vy = Math.abs(coinState.vy) * (0.28 + 0.06 * power);
              coinState.omega = 0;
              coinState.spinAngle = 0;
              coinState.startSide = nextSide;
              coinState.vx *= 0.32;
              coinState.yawVel *= 0.4;
              coinState.rollTilt *= 0.45;
              if (coinState.bounces === 0) playGloveThud(0.24, 215);
            } else {
              coinState.vy = 0;
              coinState.omega = 0;
              coinState.spinAngle = 0;
              coinState.startSide = nextSide;
              coinState.phase = "wobble";
              coinBtn.dataset.phase = "wobble";
              coinState.wobbleAmp = 0.11 + 0.10 * power;
              coinState.wobblePhase = 0;
            }
          }
        } else if (coinState.phase === "wobble") {
          coinState.wobblePhase += 28 * dt;
          coinState.wobbleAmp *= Math.exp(-8.8 * dt);
          coinState.driftX *= Math.exp(-11.5 * dt);
          coinState.rollTilt *= Math.exp(-11 * dt);
          // Shortest angular return of engraved face back to upright
          const remYaw = ((coinState.yawAngle + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
          coinState.yawAngle = remYaw * Math.exp(-10 * dt);
        }
      }

      drawBrassCoin();

      if (
        coinState.phase === "wobble" &&
        coinState.wobbleAmp < 0.006 &&
        Math.abs(coinState.driftX) < 0.35 &&
        Math.abs(coinState.yawAngle) < 0.02
      ) {
        coinAnim = 0;
        coinState.lift = 0;
        coinState.driftX = 0;
        coinState.spinAngle = 0;
        coinState.yawAngle = 0;
        coinState.rollTilt = 0;
        coinState.wobbleAmp = 0;
        coinState.phase = "idle";
        coinBtn.dataset.phase = "idle";
        drawBrassCoin();
        showCoinResult(nextSide);
        return;
      }

      coinAnim = requestAnimationFrame(stepCoin);
    }

    coinAnim = requestAnimationFrame(stepCoin);
  }

  coinBtn.addEventListener("pointerdown", e => {
    if (!canInteract() || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
    if (coinDrag) return;
    if (coinAnim) {
      cancelAnimationFrame(coinAnim);
      coinAnim = 0;
      coinState.lift = 0;
      coinState.spinAngle = 0;
      coinState.wobbleAmp = 0;
      coinState.phase = "idle";
    }
    try { coinBtn.setPointerCapture(e.pointerId); } catch (_) {}
    const tracker = createVelocityTracker();
    tracker.push(e.clientX, e.clientY, performance.now());
    coinDrag = { id: e.pointerId, startX: e.clientX, startY: e.clientY, moved: false, tracker };
    coinBtn.classList.add("is-dragging");
  });

  coinBtn.addEventListener("pointermove", e => {
    if (!coinDrag || coinDrag.id !== e.pointerId) return;
    if (!canInteract()) {
      stopCoinToRest({ silent: true, hideResult: false });
      return;
    }
    const now = performance.now();
    coinDrag.tracker.push(e.clientX, e.clientY, now);
    const dx = e.clientX - coinDrag.startX;
    const dy = e.clientY - coinDrag.startY;
    if (!coinDrag.moved && Math.hypot(dx, dy) < 5) return;
    coinDrag.moved = true;
    if (!isReduced()) {
      coinState.driftX = clamp(dx * 0.28, -14, 14);
      coinState.lift = clamp(-dy * 0.16, 0, 12);
      coinState.rollTilt = clamp(dx * 0.0045, -0.22, 0.22);
      if (!coinPreviewRaf) {
        coinPreviewRaf = requestAnimationFrame(() => {
          coinPreviewRaf = 0;
          drawBrassCoin();
        });
      }
    }
  });

  function finishCoinPointer(e) {
    if (!coinDrag || coinDrag.id !== e.pointerId) return;
    const drag = coinDrag;
    cancelCoinDrag();
    if (e.type !== "pointerup" || !canInteract()) {
      stopCoinToRest({ silent: true, hideResult: false });
      return;
    }
    coinLastPointerHandledAt = performance.now();
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const v = drag.tracker.velocity(coinLastPointerHandledAt);
    if (drag.moved && (Math.hypot(dx, dy) >= 12 || Math.hypot(v.vx, v.vy) >= 110)) {
      const vxUse = Math.abs(v.vx) > 35 ? v.vx : dx * 7;
      const vyUse = Math.abs(v.vy) > 35 ? v.vy : dy * 7;
      launchCoinFlip({ isSwipe: true, vx: vxUse, vy: vyUse, dirX: Math.sign(dx) });
    } else {
      coinState.driftX = 0;
      coinState.lift = 0;
      coinState.rollTilt = 0;
      launchCoinFlip({ isSwipe: false });
    }
  }
  coinBtn.addEventListener("pointerup", finishCoinPointer);
  coinBtn.addEventListener("pointercancel", finishCoinPointer);
  coinBtn.addEventListener("lostpointercapture", finishCoinPointer);

  coinBtn.addEventListener("click", e => {
    if (e.detail > 0 && performance.now() - coinLastPointerHandledAt < 450) return;
    launchCoinFlip({ isSwipe: false });
  });

  coinBtn.addEventListener("keydown", e => {
    if (!canInteract()) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      launchCoinFlip({ isSwipe: true, vx: -520, vy: -360, dirX: -1 });
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      launchCoinFlip({ isSwipe: true, vx: 520, vy: -360, dirX: 1 });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      launchCoinFlip({ isSwipe: true, vx: 0, vy: -760, dirX: 0 });
    }
  });

  // ---------- TOY 3: "JAY MIN" 12-CARD VINTAGE BASEBALL DOSSIER PACK (#lockerCards) ----------
  function makeCanvas(w, h, parent) {
    const el = document.createElement("canvas");
    el.width = w;
    el.height = h;
    el.setAttribute("aria-hidden", "true");
    parent?.appendChild(el);
    return el.getContext("2d");
  }

  // Draw bespoke Midnight Clubhouse Baseball Card Back (600x840 2x Retina)
  const lockerBack = makeCanvas(600, 840);
  lockerBack.scale(2, 2);
  lockerBack.beginPath();
  lockerBack.roundRect(0, 0, 300, 420, 16);
  lockerBack.clip();
  const lbBg = lockerBack.createLinearGradient(0, 0, 300, 420);
  lbBg.addColorStop(0, "#19283a");
  lbBg.addColorStop(0.58, "#0f1a28");
  lbBg.addColorStop(1, "#080e16");
  lockerBack.fillStyle = lbBg;
  lockerBack.fillRect(0, 0, 300, 420);
  const lbGold = lockerBack.createLinearGradient(0, 0, 290, 410);
  ["#7d5a30", "#f2daa2", "#b08448", "#e5c88a", "#78572e"].forEach((c, i) => lbGold.addColorStop(i / 4, c));
  for (const [d, w, col] of [[4, 4.5, lbGold], [13, 1.4, "#9e2a2f"], [19, 2.2, lbGold], [25, 0.9, "rgba(242,218,162,0.45)"]]) {
    lockerBack.strokeStyle = col;
    lockerBack.lineWidth = w;
    lockerBack.beginPath();
    lockerBack.roundRect(d, d, 300 - 2 * d, 420 - 2 * d, Math.max(3, 16 - d * 0.45));
    lockerBack.stroke();
  }
  // Subtle baseball diamond & red stitching arcs in center of back
  lockerBack.save();
  lockerBack.translate(150, 210);
  lockerBack.strokeStyle = "rgba(242, 218, 162, 0.22)";
  lockerBack.lineWidth = 1;
  for (let r = 34; r <= 94; r += 20) {
    lockerBack.beginPath();
    lockerBack.arc(0, 0, r, 0, Math.PI * 2);
    lockerBack.stroke();
  }
  // Home plate shield
  lockerBack.fillStyle = "#111e2e";
  lockerBack.strokeStyle = lbGold;
  lockerBack.lineWidth = 2.6;
  lockerBack.beginPath();
  lockerBack.moveTo(-42, -38);
  lockerBack.lineTo(42, -38);
  lockerBack.lineTo(42, 10);
  lockerBack.lineTo(0, 48);
  lockerBack.lineTo(-42, 10);
  lockerBack.closePath();
  lockerBack.fill();
  lockerBack.stroke();
  // Red baseball seam arcs inside shield
  lockerBack.strokeStyle = "#a83236";
  lockerBack.lineWidth = 1.8;
  lockerBack.setLineDash([4, 3]);
  lockerBack.beginPath();
  lockerBack.arc(-34, -4, 28, -0.7, 0.7);
  lockerBack.stroke();
  lockerBack.beginPath();
  lockerBack.arc(34, -4, 28, Math.PI - 0.7, Math.PI + 0.7);
  lockerBack.stroke();
  lockerBack.setLineDash([]);
  lockerBack.fillStyle = lbGold;
  lockerBack.font = "600 11px Georgia, serif";
  lockerBack.textAlign = "center";
  lockerBack.textBaseline = "middle";
  lockerBack.fillText("JAY MIN", 0, -14);
  lockerBack.font = "bold 16px Georgia, serif";
  lockerBack.fillText("NO. 02", 0, 8);
  lockerBack.restore();
  if (window.StudyCardPeek?.stockCanvas) {
    lockerBack.drawImage(window.StudyCardPeek.stockCanvas, 0, 0, 300, 420);
  }

  function drawDossierArtwork(c, item) {
    // Symmetric Vintage Topps-style baseball card stadium arch window
    c.save();
    c.fillStyle = "#121d2b";
    c.beginPath();
    c.roundRect(56, 66, 188, 252, [38, 38, 6, 6]);
    c.fill();
    c.strokeStyle = "#b89254";
    c.lineWidth = 2.2;
    c.stroke();
    c.clip();

    const sky = c.createLinearGradient(56, 62, 56, 318);
    sky.addColorStop(0, "#1c2f44");
    sky.addColorStop(0.6, "#101b28");
    sky.addColorStop(1, "#0b1119");
    c.fillStyle = sky;
    c.fillRect(56, 56, 188, 266);

    // Stadium floodlight glow dots
    c.fillStyle = "rgba(232, 242, 255, 0.48)";
    for (const lx of [84, 94, 104, 196, 206, 216]) {
      c.beginPath();
      c.arc(lx, 94, 2.4, 0, Math.PI * 2);
      c.fill();
    }

    c.translate(150, 196);
    if (item.kind === "vault" || item.kind === "otp") {
      c.strokeStyle = "#dfb978";
      c.lineWidth = 2.6;
      c.strokeRect(-52, -46, 104, 88);
      c.fillStyle = "#18283a";
      c.fillRect(-46, -40, 92, 76);
      c.fillStyle = "#f4dca8";
      c.font = "bold 15px ui-monospace, Georgia, serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(item.kind === "vault" ? "•••• 5848" : "OTP · 0373", 0, -10);
      c.textBaseline = "alphabetic";
      c.strokeStyle = "#b63a3e";
      c.lineWidth = 2;
      c.beginPath();
      c.arc(0, 20, 10, 0, Math.PI * 2);
      c.stroke();
    } else if (item.kind === "slab") {
      c.fillStyle = "#223449";
      c.strokeStyle = "#e4be7a";
      c.lineWidth = 2.4;
      c.beginPath();
      c.roundRect(-44, -64, 88, 124, 6);
      c.fill();
      c.stroke();
      c.fillStyle = "#98292e";
      c.fillRect(-38, -56, 76, 18);
      c.fillStyle = "#fff3d6";
      c.font = "bold 10px Inter, sans-serif";
      c.textAlign = "center";
      c.fillText("GEM MT · JAY MIN", 0, -44);
      c.strokeStyle = "#f0cf8e";
      c.beginPath();
      c.arc(0, 10, 24, 0, Math.PI * 2);
      c.stroke();
      c.fillText("$325,000", 0, 14);
    } else if (item.kind === "check" || item.kind === "letter") {
      for (const [dx, dy, col] of [[-8, -10, "#d6c5a3"], [8, 8, "#f7eed8"]]) {
        c.fillStyle = col;
        c.strokeStyle = "#7a5e38";
        c.lineWidth = 1.4;
        c.fillRect(-56 + dx, -38 + dy, 112, 72);
        c.strokeRect(-56 + dx, -38 + dy, 112, 72);
      }
      c.fillStyle = "#8f2429";
      c.font = item.kind === "check" ? "bold 14px Georgia, serif" : "bold 12px Georgia, serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(item.kind === "check" ? "$60,000 × 2" : "EXHIBIT · 4 PP", 8, 6);
      c.textBaseline = "alphabetic";
    } else if (item.kind === "wave") {
      c.strokeStyle = "#e4be78";
      c.lineWidth = 2.2;
      c.beginPath();
      for (let x = -64; x <= 64; x += 4) {
        const h = Math.sin(x * 0.22) * Math.cos(x * 0.05) * 34;
        if (x === -64) c.moveTo(x, h);
        else c.lineTo(x, h);
      }
      c.stroke();
      c.fillStyle = "#b83539";
      c.font = "bold 11px ui-monospace, monospace";
      c.textAlign = "center";
      c.fillText("CALL #24 · VERIFIED", 0, 52);
    } else if (item.kind === "sms") {
      c.fillStyle = "#1d3147";
      c.strokeStyle = "#d9b472";
      c.lineWidth = 1.8;
      for (let i = 0; i < 3; i++) {
        const y = -46 + i * 32;
        c.beginPath();
        c.roundRect(-56, y, 112, 24, 8);
        c.fill();
        c.stroke();
        c.fillStyle = "#f7e5be";
        c.font = "italic 11px Georgia, serif";
        c.textAlign = "center";
        c.fillText("last, last one...", 0, y + 15);
        c.fillStyle = "#1d3147";
      }
    } else {
      // Baseball diamond / courtroom emblem with exact per-card exhibit badge
      const tagMap = {
        bench: "SEOUL · 03.20",
        lamp: "NEWPORT · 14:00",
        wire: "WIRE · $500K",
        gavel: "LINE 1–3 · P.10",
        bars: "57 MONTHS"
      };
      c.strokeStyle = "#e5c17e";
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(0, -52);
      c.lineTo(38, -14);
      c.lineTo(0, 24);
      c.lineTo(-38, -14);
      c.closePath();
      c.stroke();
      c.strokeStyle = "rgba(182, 54, 58, 0.72)";
      c.lineWidth = 1.3;
      c.beginPath();
      c.arc(0, -14, 20, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = "rgba(246, 229, 192, 0.88)";
      c.font = "bold 13px Georgia, serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("★", 0, -14);
      c.textBaseline = "alphabetic";
      c.fillStyle = "#f6e5c0";
      c.font = "bold 12.5px ui-monospace, Georgia, serif";
      c.fillText(tagMap[item.kind] || "EXHIBIT", 0, 48);
    }
    c.restore();

    // Bottom vintage baseball ribbon nameplate
    c.fillStyle = "#f5ead2";
    c.strokeStyle = "#8e6d40";
    c.lineWidth = 1.3;
    c.fillRect(56, 326, 188, 36);
    c.strokeRect(56, 326, 188, 36);
    c.fillStyle = "#162434";
    c.font = "700 14px 'Noto Serif SC', Georgia, serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(item.title, 150, 339);
    c.fillStyle = "#7a5c36";
    c.font = "500 9.5px 'Noto Serif SC', sans-serif";
    c.fillText(item.sub, 150, 354);
  }

  const dossierCache = new Map();
  function renderDossierCard(id,scale=2) {
    if (scale===2 && dossierCache.has(id)) return dossierCache.get(id);
    const item = DOSSIER_CARDS[id % DOSSIER_CARDS.length];
    const fc = makeCanvas(300*scale,420*scale);
    fc.scale(scale,scale);
    fc.beginPath();
    fc.roundRect(0, 0, 300, 420, 16);
    fc.clip();
    const g = fc.createLinearGradient(0, 0, 300, 420);
    g.addColorStop(0, "#fff9e8");
    g.addColorStop(0.55, "#f3e5c8");
    g.addColorStop(1, "#cfb184");
    fc.fillStyle = g;
    fc.fillRect(0, 0, 300, 420);

    fc.strokeStyle = "#91232988";
    fc.lineWidth = 1.5;
    fc.beginPath();
    fc.roundRect(7, 7, 286, 406, 12);
    fc.stroke();
    fc.strokeStyle = "#8e6d4099";
    fc.lineWidth = 0.8;
    fc.beginPath();
    fc.roundRect(11, 11, 278, 398, 10);
    fc.stroke();

    drawDossierArtwork(fc, item);
    if (window.StudyCardPeek?.stockCanvas) {
      fc.drawImage(window.StudyCardPeek.stockCanvas, 0, 0, 300, 420);
    }

    // Top-left & bottom-right upright indices so 3D thumb-lift reveals BOTH numbers side-by-side!
    fc.fillStyle = item.ink;
    fc.textAlign = "center";
    fc.textBaseline = "middle";
    for (let flip = 0; flip < 2; flip++) {
      fc.save();
      if (flip) { fc.translate(300, 420); fc.rotate(Math.PI); }
      fc.font = "bold 32px Georgia, serif";
      fc.fillText(item.no, 31, 38, 38);
      fc.font = "26px Georgia, serif";
      fc.fillText(item.badge, 31, 73);
      fc.restore();
    }

    const built = {
      id,
      no: item.no,
      short: "#" + item.no + " " + item.badge,
      name: "证物 #" + item.no + " · " + item.title,
      verdictHead: item.verdict,
      verdictNote: item.note,
      image: fc.canvas
    };
    if(scale===2)dossierCache.set(id, built);
    return built;
  }

  const lockerCardsBtn = document.createElement("button");
  lockerCardsBtn.type = "button";
  lockerCardsBtn.id = "lockerCards";
  lockerCardsBtn.className = "locker-toy";
  lockerCardsBtn.dataset.label = "拆看 Jay Min 球星证物卡";
  lockerCardsBtn.setAttribute("aria-label", "拆看更衣室桌面上的 Jay Min 球星证物卡叠");
  lockerCardsBtn.setAttribute("aria-expanded", "false");
  lockerCardsBtn.innerHTML = '<span class="pack"></span><span class="leaf"></span>';
  const packC = makeCanvas(200, 280, lockerCardsBtn.firstElementChild);
  const leafC = makeCanvas(200, 280, lockerCardsBtn.lastElementChild);
  packC.imageSmoothingQuality = "high";
  packC.drawImage(lockerBack.canvas, 0, 0, 200, 280);
  leafC.drawImage(packC.canvas, 0, 0);
  stage.appendChild(lockerCardsBtn);

  if (window.StudyCardPeek?.registerDeck) {
    window.StudyCardPeek.registerDeck({
      id: "locker",
      total: 12,
      unlockAt: 4,
      storageKey: "dr-locker-dossier-v1",
      albumHeading: "本垒失守 · Jay Min 十二张证物卡册",
      unitLabel: "案卷证物卡",
      collectAllLabel: "全套证物卡 · 12/12",
      collectPrefix: "证物卡册",
      backCanvas: lockerBack.canvas,
      renderCard: renderDossierCard,
      verdict: (c1, c2) => ({
        head: c1.verdictHead + " × " + c2.verdictHead,
        note: c1.verdictNote + " " + c2.verdictNote
      }),
      firstPeekHint: c1 => "证物 #" + c1.no + "　·　再掀一点，看看另一张",
      triggerEl: lockerCardsBtn,
      buildAlbum: (plates, dk, openCard) => {
        const heading = document.createElement("h3");
        heading.textContent = "⚾　美国联邦案卷 · 十二件关键证物卡";
        plates.appendChild(heading);
        for (let id = 0; id < 12; id++) {
          const el = document.createElement("button");
          el.type = "button";
          el.disabled = !dk.seen.has(id);
          const thumb = makeCanvas(180, 252, el);
          thumb.imageSmoothingQuality = "high";
          if (el.disabled) {
            thumb.drawImage(dk.backCanvas, 0, 0, 180, 252);
            el.setAttribute("aria-label", "尚未翻开");
          } else {
            const art = renderDossierCard(id);
            thumb.drawImage(art.image, 0, 0, 180, 252);
            el.setAttribute("aria-label", art.name);
            el.onclick = () => openCard(art);
          }
          plates.appendChild(el);
        }
      }
    });
    lockerCardsBtn.addEventListener("click", () => {
      window.StudyCardPeek.openDeck("locker");
    });
  }

  // ---------- TOY 4: VIBRATING SMARTPHONE WITH 8 SWIPEABLE DOCKET INTERCEPTS ----------
  const hsPhone = document.getElementById("hsPhone");
  const phoneGlow = document.getElementById("phoneGlow");
  let phoneCurrentIdx = -1;
  let phoneOpen = false;
  let interceptTimer = 0;
  let phoneSlideRaf = 0;
  let phoneSlideOffset = 0;
  let phoneCardDrag = null;
  let phoneHotspotDrag = null;
  let phoneLastPointerHandledAt = -Infinity;
  let phoneHovering = false;

  interceptCard.dataset.total = String(INTERCEPTS.length);
  interceptCard.innerHTML =
    '<div class="li-viewport"><div class="li-slide" id="liSlide">' +
      '<div class="li-top"><span class="li-tag" id="liTag"></span><span class="li-time" id="liTime"></span></div>' +
      '<div class="li-body" id="liBody"></div>' +
    '</div></div>' +
    '<div class="li-foot">' +
      '<div class="li-nav">' +
        '<button type="button" class="li-btn" data-phone-act="prev" aria-label="上一条手机提醒">‹</button>' +
        '<span class="li-count" id="liCount">1 / ' + INTERCEPTS.length + '</span>' +
        '<button type="button" class="li-btn" data-phone-act="next" aria-label="下一条手机提醒">›</button>' +
      '</div>' +
      '<div class="li-dots" id="liDots" role="tablist" aria-label="手机条目">' +
        INTERCEPTS.map((_, i) =>
          '<button type="button" class="li-dot" data-phone-idx="' + i + '" aria-label="第 ' + (i + 1) + ' 条"></button>'
        ).join("") +
      '</div>' +
      '<button type="button" class="li-btn" data-phone-act="close" aria-label="收起手机提醒">×</button>' +
    '</div>';

  const liSlide = interceptCard.querySelector("#liSlide");
  const liTag = interceptCard.querySelector("#liTag");
  const liTime = interceptCard.querySelector("#liTime");
  const liBody = interceptCard.querySelector("#liBody");
  const liCount = interceptCard.querySelector("#liCount");
  const liDots = Array.from(interceptCard.querySelectorAll(".li-dot"));

  function setPhoneSlideTransform(dx, opacity = 1) {
    phoneSlideOffset = dx;
    if (!liSlide) return;
    if (Math.abs(dx) < 0.1 && opacity > 0.995) {
      liSlide.style.transform = "";
      liSlide.style.opacity = "";
    } else {
      liSlide.style.transform = "translate3d(" + dx.toFixed(2) + "px,0,0)";
      liSlide.style.opacity = opacity.toFixed(3);
    }
  }

  function stopPhoneSlideAnim() {
    if (phoneSlideRaf) cancelAnimationFrame(phoneSlideRaf);
    phoneSlideRaf = 0;
  }

  function schedulePhoneAutoHide(ms = 6200) {
    clearTimeout(interceptTimer);
    if (!phoneOpen || phoneHovering || phoneCardDrag) return;
    interceptTimer = setTimeout(() => {
      hidePhoneIntercept();
    }, ms);
  }

  function cancelPhoneDrags() {
    if (phoneCardDrag) {
      const pid = phoneCardDrag.id;
      phoneCardDrag = null;
      interceptCard.classList.remove("is-dragging");
      try {
        if (interceptCard.hasPointerCapture(pid)) interceptCard.releasePointerCapture(pid);
      } catch (_) {}
    }
    if (phoneHotspotDrag && hsPhone) {
      const pid = phoneHotspotDrag.id;
      phoneHotspotDrag = null;
      try {
        if (hsPhone.hasPointerCapture(pid)) hsPhone.releasePointerCapture(pid);
      } catch (_) {}
    }
  }

  function hidePhoneIntercept() {
    stopPhoneSlideAnim();
    cancelPhoneDrags();
    clearTimeout(interceptTimer);
    interceptTimer = 0;
    phoneOpen = false;
    setPhoneSlideTransform(0, 1);
    interceptCard.classList.remove("is-show");
  }

  function animatePhoneSlideToZero(startX, durMs = 210) {
    stopPhoneSlideAnim();
    if (isReduced() || Math.abs(startX) < 0.5) {
      setPhoneSlideTransform(0, 1);
      return;
    }
    const t0 = performance.now();
    function step(now) {
      if (!phoneOpen || !canInteract()) {
        stopPhoneSlideAnim();
        setPhoneSlideTransform(0, 1);
        return;
      }
      const t = clamp((now - t0) / durMs, 0, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      const curX = startX * (1 - ease);
      const op = 1 - Math.min(0.45, Math.abs(curX) / 220);
      setPhoneSlideTransform(curX, op);
      if (t < 1) {
        phoneSlideRaf = requestAnimationFrame(step);
      } else {
        phoneSlideRaf = 0;
        setPhoneSlideTransform(0, 1);
      }
    }
    phoneSlideRaf = requestAnimationFrame(step);
  }

  function renderPhoneEntry(idx) {
    const safeIdx = ((idx % INTERCEPTS.length) + INTERCEPTS.length) % INTERCEPTS.length;
    phoneCurrentIdx = safeIdx;
    const item = INTERCEPTS[safeIdx];
    liTag.textContent = item.tag;
    liTime.textContent = item.time;
    liBody.textContent = item.text;
    liCount.textContent = (safeIdx + 1) + " / " + INTERCEPTS.length;
    interceptCard.dataset.index = String(safeIdx);
    liDots.forEach((dot, i) => {
      dot.classList.toggle("is-active", i === safeIdx);
      dot.setAttribute("aria-pressed", String(i === safeIdx));
    });
  }

  function showPhoneIntercept(targetIdx, { dir = 0, fromWake = false, silent = false } = {}) {
    if (!canInteract()) return;
    body.classList.add("phone-discovered");
    notifyDiscovery("phone");

    const wasOpen = phoneOpen;
    renderPhoneEntry(targetIdx);
    phoneOpen = true;
    interceptCard.classList.add("is-show");

    if (!silent) {
      if (fromWake || !wasOpen) playPhonePing();
      else playPhoneSlide(dir || 1);
    }

    if ((fromWake || !wasOpen) && hsPhone) {
      if (!isReduced()) {
        hsPhone.classList.remove("is-buzzing");
        void hsPhone.offsetWidth;
        hsPhone.classList.add("is-buzzing");
      }
      if (phoneGlow) {
        phoneGlow.classList.remove("is-awake");
        void phoneGlow.offsetWidth;
        phoneGlow.classList.add("is-awake");
      }
    }

    if (!isReduced() && dir !== 0 && wasOpen) {
      animatePhoneSlideToZero(dir > 0 ? 54 : -54, 210);
    } else {
      stopPhoneSlideAnim();
      setPhoneSlideTransform(0, 1);
    }

    schedulePhoneAutoHide(6200);
  }

  function stepPhoneIntercept(delta, opts = {}) {
    const base = phoneCurrentIdx < 0 ? (delta >= 0 ? -1 : 0) : phoneCurrentIdx;
    showPhoneIntercept(base + delta, { dir: delta >= 0 ? 1 : -1, ...opts });
  }

  interceptCard.addEventListener("pointerenter", () => {
    phoneHovering = true;
    clearTimeout(interceptTimer);
  });
  interceptCard.addEventListener("pointerleave", () => {
    phoneHovering = false;
    schedulePhoneAutoHide(4200);
  });

  interceptCard.addEventListener("click", e => {
    const actBtn = e.target.closest("[data-phone-act]");
    if (actBtn) {
      const act = actBtn.dataset.phoneAct;
      if (act === "prev") stepPhoneIntercept(-1);
      else if (act === "next") stepPhoneIntercept(1);
      else if (act === "close") hidePhoneIntercept();
      return;
    }
    const dotBtn = e.target.closest("[data-phone-idx]");
    if (dotBtn) {
      const next = Number(dotBtn.dataset.phoneIdx);
      if (Number.isInteger(next) && next !== phoneCurrentIdx) {
        showPhoneIntercept(next, { dir: next > phoneCurrentIdx ? 1 : -1 });
      }
    }
  });

  interceptCard.addEventListener("pointerdown", e => {
    if (!phoneOpen || !canInteract() || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
    if (e.target.closest("button")) return;
    if (phoneCardDrag) return;
    stopPhoneSlideAnim();
    clearTimeout(interceptTimer);
    try { interceptCard.setPointerCapture(e.pointerId); } catch (_) {}
    const tracker = createVelocityTracker();
    tracker.push(e.clientX, e.clientY, performance.now());
    phoneCardDrag = { id: e.pointerId, startX: e.clientX, startY: e.clientY, moved: false, tracker };
    interceptCard.classList.add("is-dragging");
  });

  interceptCard.addEventListener("pointermove", e => {
    if (!phoneCardDrag || phoneCardDrag.id !== e.pointerId) return;
    if (!canInteract()) {
      hidePhoneIntercept();
      return;
    }
    const now = performance.now();
    phoneCardDrag.tracker.push(e.clientX, e.clientY, now);
    const dx = e.clientX - phoneCardDrag.startX;
    const dy = e.clientY - phoneCardDrag.startY;
    if (!phoneCardDrag.moved && Math.hypot(dx, dy) < 5) return;
    phoneCardDrag.moved = true;
    if (!isReduced()) {
      const damped = Math.abs(dx) <= 95 ? dx : Math.sign(dx) * (95 + (Math.abs(dx) - 95) * 0.32);
      const op = clamp(1 - Math.abs(damped) / 230, 0.38, 1);
      setPhoneSlideTransform(damped, op);
    }
  });

  function finishPhoneCardDrag(e) {
    if (!phoneCardDrag || phoneCardDrag.id !== e.pointerId) return;
    const drag = phoneCardDrag;
    cancelPhoneDrags();
    if (e.type !== "pointerup" || !phoneOpen || !canInteract()) {
      animatePhoneSlideToZero(phoneSlideOffset, 160);
      schedulePhoneAutoHide(5200);
      return;
    }
    const dx = e.clientX - drag.startX;
    const v = drag.tracker.velocity(performance.now());
    if (drag.moved && (Math.abs(dx) >= 32 || Math.abs(v.vx) >= 290)) {
      const delta = (Math.abs(v.vx) >= 290 ? v.vx : dx) < 0 ? 1 : -1;
      stepPhoneIntercept(delta);
    } else {
      animatePhoneSlideToZero(phoneSlideOffset, 180);
      schedulePhoneAutoHide(5200);
    }
  }
  interceptCard.addEventListener("pointerup", finishPhoneCardDrag);
  interceptCard.addEventListener("pointercancel", finishPhoneCardDrag);
  interceptCard.addEventListener("lostpointercapture", finishPhoneCardDrag);

  if (hsPhone) {
    hsPhone.addEventListener("pointerdown", e => {
      if (!canInteract() || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
      if (phoneHotspotDrag) return;
      try { hsPhone.setPointerCapture(e.pointerId); } catch (_) {}
      const tracker = createVelocityTracker();
      tracker.push(e.clientX, e.clientY, performance.now());
      phoneHotspotDrag = { id: e.pointerId, startX: e.clientX, startY: e.clientY, moved: false, tracker };
    });

    hsPhone.addEventListener("pointermove", e => {
      if (!phoneHotspotDrag || phoneHotspotDrag.id !== e.pointerId) return;
      const now = performance.now();
      phoneHotspotDrag.tracker.push(e.clientX, e.clientY, now);
      if (!phoneHotspotDrag.moved && Math.hypot(e.clientX - phoneHotspotDrag.startX, e.clientY - phoneHotspotDrag.startY) >= 8) {
        phoneHotspotDrag.moved = true;
      }
    });

    function finishPhoneHotspot(e) {
      if (!phoneHotspotDrag || phoneHotspotDrag.id !== e.pointerId) return;
      const drag = phoneHotspotDrag;
      cancelPhoneDrags();
      if (e.type !== "pointerup" || !canInteract()) return;
      phoneLastPointerHandledAt = performance.now();
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      const dist = Math.hypot(dx, dy);
      if (drag.moved && dist >= 16) {
        const horiz = Math.abs(dx) >= Math.abs(dy);
        const delta = horiz ? (dx < 0 ? 1 : -1) : (dy < 0 ? 1 : -1);
        stepPhoneIntercept(delta, { fromWake: !phoneOpen });
      } else {
        stepPhoneIntercept(1, { fromWake: true });
      }
    }
    hsPhone.addEventListener("pointerup", finishPhoneHotspot);
    hsPhone.addEventListener("pointercancel", finishPhoneHotspot);
    hsPhone.addEventListener("lostpointercapture", finishPhoneHotspot);

    hsPhone.addEventListener("click", e => {
      if (e.detail > 0 && performance.now() - phoneLastPointerHandledAt < 450) return;
      stepPhoneIntercept(1, { fromWake: true });
    });

    hsPhone.addEventListener("keydown", e => {
      if (!canInteract()) return;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        stepPhoneIntercept(1, { fromWake: !phoneOpen });
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        stepPhoneIntercept(-1, { fromWake: !phoneOpen });
      }
    });
  }

  // ---------- TOY 5: BASEBALL IN GLOVE (HOLD-TO-LIFT, DRAG/FLICK ARC THROW & POCKET REBOUND) ----------
  const hsBall = document.getElementById("hsBall");
  const ballSprite = document.getElementById("ballSprite");
  const ballShadow = document.getElementById("ballShadow");

  const ball = {
    phase: "idle",
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rot: 0,
    omega: 0,
    scaleX: 1,
    scaleY: 1,
    holdX: 0,
    holdY: 0,
    rebounds: 0,
    caughtOnce: false,
    gravity: 1100,
    bounds: null,
    settleT: 0,
    settleFromX: 0,
    settleFromY: 0,
    settleFromSx: 1,
    settleFromSy: 1,
    preset: null
  };
  let ballRaf = 0;
  let ballDrag = null;
  let ballLastPointerHandledAt = -Infinity;
  let lastBallStyle = -1;

  function computeBallBounds() {
    const ballRect = hsBall.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    const booksRect = document.querySelector(".books-stage")?.getBoundingClientRect();
    const phoneRect = hsPhone?.getBoundingClientRect();
    const navRect = document.querySelector(".study-nav")?.getBoundingClientRect();

    const size = Math.max(24, ballRect.width || 48);
    const visualR = (ballRect.width || size) * 0.5;
    const cx = ballRect.left + visualR;
    const cy = ballRect.top + (ballRect.height || size) * 0.5;

    const rightWall = Math.min(stageRect.right || window.innerWidth, window.innerWidth) - 8 - visualR;
    const maxX = Math.max(0, Math.min(size * 1.45, rightWall - cx));

    const leftClearBooks = booksRect ? (booksRect.right + 8 + visualR - cx) : -size * 2.2;
    const minXHigh = Math.min(0, Math.max(-size * 2.4, leftClearBooks));

    const leftClearPhone = phoneRect ? (phoneRect.right + 6 + visualR - cx) : minXHigh;
    const minXLow = Math.min(0, Math.max(minXHigh, leftClearPhone));

    const phoneTopY = phoneRect ? (phoneRect.top - 6 - visualR - cy) : -size * 0.4;
    const topWall = Math.max((stageRect.top || 0) + 8, (navRect ? navRect.bottom : 48) + 10) + visualR;
    const maxUp = Math.max(size * 1.45, Math.min(size * 4.3, cy - topWall));

    return {
      size,
      r: visualR,
      minXHigh,
      minXLow,
      phoneTopY,
      maxX,
      maxUp,
      minXAt(y) {
        if (y >= phoneTopY) return minXLow;
        const t = clamp((phoneTopY - y) / (size * 0.9), 0, 1);
        return minXLow + (minXHigh - minXLow) * t;
      }
    };
  }

  function renderBall() {
    if (!ballSprite) return;
    const size = ball.bounds ? ball.bounds.size : 48;
    const liftRatio = clamp(-ball.y / (size * 3.8), 0, 1);
    const depthScale = 1 + liftRatio * 0.13;
    const sx = (ball.scaleX * depthScale).toFixed(3);
    const sy = (ball.scaleY * depthScale).toFixed(3);
    ballSprite.style.transform =
      "translate3d(" + ball.x.toFixed(2) + "px," + ball.y.toFixed(2) + "px,0) rotate(" +
      ball.rot.toFixed(1) + "deg) scale(" + sx + "," + sy + ")";
  }

  function cancelBallDrag() {
    if (!ballDrag) return;
    const pid = ballDrag.id;
    ballDrag = null;
    hsBall?.classList.remove("is-holding");
    try {
      if (hsBall?.hasPointerCapture(pid)) hsBall.releasePointerCapture(pid);
    } catch (_) {}
  }

  function resetBallToRest() {
    if (ballRaf) cancelAnimationFrame(ballRaf);
    ballRaf = 0;
    cancelBallDrag();
    ball.phase = "idle";
    ball.x = 0;
    ball.y = 0;
    ball.vx = 0;
    ball.vy = 0;
    ball.rot = 0;
    ball.omega = 0;
    ball.scaleX = 1;
    ball.scaleY = 1;
    ball.preset = null;
    if (hsBall && ballSprite && ballShadow) {
      hsBall.dataset.phase = "idle";
      ballSprite.style.transform = "";
      ballSprite.classList.remove("is-airborne");
      ballShadow.classList.remove("is-airborne");
      hsBall.classList.remove("is-tossing", "is-holding");
    }
  }

  function startBallLoop() {
    if (ballRaf) return;
    let lastNow = performance.now();

    function stepBall(now) {
      if (!canInteract()) {
        resetBallToRest();
        return;
      }
      const rawDt = clamp((now - lastNow) / 1000, 0.001, 0.036);
      lastNow = now;
      const b = ball.bounds || (ball.bounds = computeBallBounds());

      if (ball.phase === "holding") {
        const k = 1 - Math.exp(-24 * rawDt);
        ball.x += (ball.holdX - ball.x) * k;
        ball.y += (ball.holdY - ball.y) * k;
        ball.scaleX += (1.04 - ball.scaleX) * k;
        ball.scaleY += (1.04 - ball.scaleY) * k;
        renderBall();
        if (Math.hypot(ball.holdX - ball.x, ball.holdY - ball.y) < 0.2 && Math.abs(ball.scaleX - 1.04) < 0.003) {
          ball.x = ball.holdX;
          ball.y = ball.holdY;
          ball.scaleX = 1.04;
          ball.scaleY = 1.04;
          renderBall();
          ballRaf = 0;
          return;
        }
        ballRaf = requestAnimationFrame(stepBall);
        return;
      }

      if (ball.phase === "preset" && ball.preset) {
        const p = ball.preset;
        p.elapsed += rawDt;
        const t = clamp(p.elapsed / p.dur, 0, 1);
        let x = 0, y = 0, rot = 0, sc = 1;
        if (p.kind === "toss") {
          const arc = 4 * t * (1 - t);
          y = -arc * p.peak;
          x = Math.sin(t * Math.PI) * p.drift;
          rot = t * p.spin;
          sc = 1 + arc * 0.06;
        } else if (p.kind === "double") {
          if (t < 0.72) {
            const u = t / 0.72;
            const arc = 4 * u * (1 - u);
            y = -arc * p.peak;
            x = Math.sin(u * Math.PI) * p.drift;
            rot = u * p.spin * 0.8;
            sc = 1 + arc * 0.05;
          } else {
            if (!p.secondHit) {
              p.secondHit = true;
              playGloveThud(0.62, 175);
            }
            const u = (t - 0.72) / 0.28;
            const arc = 4 * u * (1 - u);
            y = -arc * p.peak2;
            x = (1 - u) * p.drift * 0.2;
            rot = p.spin * (0.8 + 0.2 * u);
          }
        } else {
          const wave = Math.sin(t * Math.PI);
          x = Math.sin(t * Math.PI * 2) * 3.2;
          y = wave * -3.5;
          rot = Math.sin(t * Math.PI * 1.5) * p.spin;
          sc = 1 + wave * 0.025;
        }
        ball.x = clamp(x, b.minXAt(y), b.maxX);
        ball.y = clamp(y, -b.maxUp, 4);
        ball.rot = rot;
        ball.scaleX = sc;
        ball.scaleY = sc;
        renderBall();
        if (t < 1) {
          ballRaf = requestAnimationFrame(stepBall);
          return;
        }
        if (p.kind !== "rub") {
          playGloveThud(p.kind === "double" ? 0.85 : 1.0);
          document.dispatchEvent(new CustomEvent("study-contact", { detail: "glove" }));
        }
        ball.preset = null;
        ball.phase = "settle";
        hsBall.dataset.phase = "settle";
        ball.settleT = 0;
        ball.settleFromX = 0;
        ball.settleFromY = p.kind === "rub" ? 0 : 2.6;
        ball.settleFromSx = p.kind === "rub" ? 1 : 1.04;
        ball.settleFromSy = p.kind === "rub" ? 1 : 0.95;
        ballRaf = requestAnimationFrame(stepBall);
        return;
      }

      if (ball.phase === "air" || ball.phase === "rebound") {
        const subSteps = rawDt > 0.012 ? 3 : 2;
        const dt = rawDt / subSteps;
        const g = ball.gravity;

        for (let s = 0; s < subSteps; s++) {
          ball.vy += g * dt;
          ball.y += ball.vy * dt;

          // Keep below top ceiling softly
          if (ball.y < -b.maxUp) {
            ball.y = -b.maxUp;
            if (ball.vy < 0) ball.vy *= -0.15;
          }

          if (ball.vy < 0) {
            // Rising: follow throw horizontal momentum with mild air drag
            ball.x += ball.vx * dt;
            ball.vx *= Math.exp(-1.5 * dt);
          } else {
            // Descending: arc smoothly back into the leather glove pocket (x -> 0)
            const distY = Math.max(0, -ball.y);
            const tRem = Math.max(0.055, (-ball.vy + Math.sqrt(ball.vy * ball.vy + 2 * g * distY)) / g);
            const desiredVx = -ball.x / tRem;
            const guide = 1 - Math.exp(-(ball.phase === "rebound" ? 14 : 7.8) * dt);
            ball.vx += (desiredVx - ball.vx) * guide;
            ball.x += ball.vx * dt;
          }

          // Strict safe corridor: never overlap books or phone or leave stage right edge
          const minX = b.minXAt(ball.y);
          if (ball.x < minX) {
            ball.x = minX;
            if (ball.vx < 0) ball.vx = Math.abs(ball.vx) * 0.28;
          } else if (ball.x > b.maxX) {
            ball.x = b.maxX;
            if (ball.vx > 0) ball.vx = -Math.abs(ball.vx) * 0.28;
          }

          ball.rot += ball.omega * dt;
          ball.omega *= Math.exp(-0.55 * dt);
          const squashRelax = 1 - Math.exp(-18 * dt);
          ball.scaleX += (1 - ball.scaleX) * squashRelax;
          ball.scaleY += (1 - ball.scaleY) * squashRelax;

          if (ball.y >= 0 && ball.vy > 0) {
            const impact = clamp(ball.vy / (b.size * 11.2), 0.2, 1.0);
            if (!ball.caughtOnce) {
              ball.caughtOnce = true;
              playGloveThud(0.45 + 0.55 * impact, 142 + (1 - impact) * 44);
              document.dispatchEvent(new CustomEvent("study-contact", { detail: "glove" }));
            } else {
              playGloveThud(0.28 + 0.34 * impact, 178 + (1 - impact) * 32);
            }

            if (ball.rebounds > 0 && impact > 0.26) {
              ball.rebounds -= 1;
              ball.phase = "rebound";
              hsBall.dataset.phase = "rebound";
              ball.y = 0;
              ball.vy = -Math.min(b.size * 7.4, ball.vy * (0.26 + 0.10 * impact));
              ball.vx = -ball.x * 3.8 + ball.vx * 0.18;
              ball.omega *= 0.48;
              ball.scaleX = 1 + 0.065 * impact;
              ball.scaleY = 1 - 0.08 * impact;
            } else {
              ball.phase = "settle";
              hsBall.dataset.phase = "settle";
              ball.settleT = 0;
              ball.settleFromX = clamp(ball.x, -4, 4);
              ball.settleFromY = 2.0 + 3.0 * impact;
              ball.settleFromSx = 1 + 0.06 * impact;
              ball.settleFromSy = 1 - 0.075 * impact;
              ball.x = ball.settleFromX;
              ball.y = ball.settleFromY;
              ball.scaleX = ball.settleFromSx;
              ball.scaleY = ball.settleFromSy;
              break;
            }
          }
        }

        renderBall();
        ballRaf = requestAnimationFrame(stepBall);
        return;
      }

      if (ball.phase === "settle") {
        ball.settleT += rawDt;
        const u = clamp(ball.settleT / 0.115, 0, 1);
        const ease = 1 - Math.pow(1 - u, 3);
        ball.x = ball.settleFromX * (1 - ease);
        ball.y = ball.settleFromY * (1 - ease);
        ball.scaleX = ball.settleFromSx + (1 - ball.settleFromSx) * ease;
        ball.scaleY = ball.settleFromSy + (1 - ball.settleFromSy) * ease;
        renderBall();
        if (u < 1) {
          ballRaf = requestAnimationFrame(stepBall);
        } else {
          resetBallToRest();
        }
        return;
      }

      ballRaf = 0;
    }

    ballRaf = requestAnimationFrame(stepBall);
  }

  function launchPresetBall() {
    if (!canInteract() || !hsBall || !ballSprite || !ballShadow) return;
    notifyDiscovery("ball");
    if (isReduced()) {
      resetBallToRest();
      playGloveThud();
      document.dispatchEvent(new CustomEvent("study-contact", { detail: "glove" }));
      return;
    }
    const b = computeBallBounds();
    ball.bounds = b;
    const scaleK = clamp(b.size / 60, 0.52, 1.15);
    const styles = [
      { kind: "toss", peak: Math.min(b.maxUp * 0.82, 122 * scaleK), dur: 0.64, spin: -360, drift: 9 * scaleK },
      { kind: "double", peak: Math.min(b.maxUp * 0.55, 74 * scaleK), peak2: 20 * scaleK, dur: 0.62, spin: 195, drift: -7 * scaleK },
      { kind: "rub", dur: 0.54, spin: 82 },
      { kind: "toss", peak: Math.min(b.maxUp * 0.68, 94 * scaleK), dur: 0.54, spin: 240, drift: -15 * scaleK }
    ];
    let idx = Math.floor(Math.random() * styles.length);
    if (idx === lastBallStyle) idx = (idx + 1) % styles.length;
    lastBallStyle = idx;
    const st = styles[idx];

    ball.phase = "preset";
    ball.preset = { ...st, elapsed: 0, secondHit: false };
    ball.x = 0;
    ball.y = 0;
    ball.rot = 0;
    ball.scaleX = 1;
    ball.scaleY = 1;
    hsBall.dataset.phase = "preset";
    hsBall.classList.add("is-tossing");
    ballSprite.classList.add("is-airborne");
    ballShadow.classList.add("is-airborne");
    if (st.kind === "rub") playLeatherRub();
    renderBall();
    startBallLoop();
  }

  function launchDirectionalBall(rawVx, rawVy, isDrop = false, { discover = true } = {}) {
    if (!canInteract() || !hsBall || !ballSprite || !ballShadow) return;
    if (discover) notifyDiscovery("ball");
    if (isReduced()) {
      resetBallToRest();
      if (discover) {
        playGloveThud();
        document.dispatchEvent(new CustomEvent("study-contact", { detail: "glove" }));
      }
      return;
    }

    const b = ball.bounds || (ball.bounds = computeBallBounds());
    const g = Math.max(920, b.size * 23.5);
    ball.gravity = g;
    ball.caughtOnce = false;
    ball.preset = null;

    if (isDrop) {
      ball.vx = -ball.x * 2.2;
      ball.vy = 24;
      ball.omega = ball.vx * 0.6;
      ball.rebounds = 1;
    } else {
      const speed = Math.hypot(rawVx, rawVy);
      const upwardImpulse = Math.max(-rawVy, speed * 0.58);
      const forceRatio = clamp((upwardImpulse - 80) / 1380, 0, 1);
      const minPeak = Math.max(-ball.y + b.size * 0.35, b.size * 1.15);
      const targetPeak = clamp(
        b.size * 1.05 + forceRatio * (b.maxUp - b.size * 1.05),
        minPeak,
        b.maxUp
      );
      const riseDist = Math.max(10, targetPeak + ball.y);
      ball.vy = -Math.sqrt(2 * g * riseDist);
      ball.vx = clamp(rawVx * 0.54, -b.size * 6.2, b.size * 6.2);
      ball.omega = clamp(rawVx * 0.88 - Math.abs(ball.vy) * 0.68, -1080, 1080);
      ball.rebounds = forceRatio > 0.36 ? 2 : 1;
    }

    ball.phase = "air";
    hsBall.dataset.phase = "air";
    hsBall.classList.remove("is-holding");
    hsBall.classList.add("is-tossing");
    ballSprite.classList.add("is-airborne");
    ballShadow.classList.add("is-airborne");
    renderBall();
    startBallLoop();
  }

  if (hsBall && ballSprite && ballShadow) {
    hsBall.dataset.phase = "idle";

    hsBall.addEventListener("pointerdown", e => {
      if (!canInteract() || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
      if (ballDrag) return;
      if (ballRaf) {
        cancelAnimationFrame(ballRaf);
        ballRaf = 0;
      }
      try { hsBall.setPointerCapture(e.pointerId); } catch (_) {}

      const bounds = computeBallBounds();
      ball.bounds = bounds;
      const tracker = createVelocityTracker();
      const now = performance.now();
      tracker.push(e.clientX, e.clientY, now);
      ballDrag = {
        id: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        startTime: now,
        moved: false,
        bounds,
        tracker
      };

      if (!isReduced()) {
        ball.phase = "holding";
        ball.preset = null;
        ball.holdX = clamp(ball.x, bounds.minXLow, bounds.maxX);
        ball.holdY = -Math.max(10, bounds.size * 0.24);
        hsBall.dataset.phase = "holding";
        hsBall.classList.add("is-holding", "is-tossing");
        ballSprite.classList.add("is-airborne");
        ballShadow.classList.add("is-airborne");
        playBallPick();
        renderBall();
        startBallLoop();
      }
    });

    hsBall.addEventListener("pointermove", e => {
      if (!ballDrag || ballDrag.id !== e.pointerId) return;
      if (!canInteract()) {
        resetBallToRest();
        return;
      }
      const now = performance.now();
      ballDrag.tracker.push(e.clientX, e.clientY, now);
      const dx = e.clientX - ballDrag.startX;
      const dy = e.clientY - ballDrag.startY;
      if (!ballDrag.moved && Math.hypot(dx, dy) < 6) return;
      ballDrag.moved = true;

      if (!isReduced()) {
        const b = ballDrag.bounds;
        const rawY = -Math.max(10, b.size * 0.24) + dy;
        const minY = -b.maxUp * 0.68;
        const maxY = b.size * 0.18;
        const clampedY = rawY < minY
          ? minY + (rawY - minY) * 0.22
          : rawY > maxY
            ? maxY + (rawY - maxY) * 0.22
            : rawY;
        const finalY = clamp(clampedY, -b.maxUp * 0.78, b.size * 0.24);

        const minX = b.minXAt(finalY);
        const clampedX = dx < minX
          ? minX + (dx - minX) * 0.2
          : dx > b.maxX
            ? b.maxX + (dx - b.maxX) * 0.2
            : dx;
        const finalX = clamp(clampedX, minX, b.maxX);

        ball.rot += (finalX - ball.holdX) * 1.45;
        ball.holdX = finalX;
        ball.holdY = finalY;
        startBallLoop();
      }
    });

    function finishBallPointer(e) {
      if (!ballDrag || ballDrag.id !== e.pointerId) return;
      const drag = ballDrag;
      cancelBallDrag();

      if (e.type !== "pointerup" || !canInteract()) {
        if (ball.phase === "holding" && (Math.abs(ball.x) > 1 || Math.abs(ball.y) > 1) && canInteract() && !isReduced()) {
          launchDirectionalBall(0, 0, true, { discover: false });
        } else {
          resetBallToRest();
        }
        return;
      }

      const now = performance.now();
      ballLastPointerHandledAt = now;
      const holdMs = now - drag.startTime;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      const v = drag.tracker.velocity(now);
      const speed = Math.hypot(v.vx, v.vy);

      if (!drag.moved) {
        if (holdMs < 240) {
          launchPresetBall();
        } else {
          launchDirectionalBall(0, 0, true);
        }
        return;
      }

      if (v.vy < -65 || speed >= 145) {
        launchDirectionalBall(v.vx, v.vy, false);
      } else if (dy < -18) {
        launchDirectionalBall(dx * 2.4, Math.min(-180, dy * 4.5), false);
      } else {
        launchDirectionalBall(v.vx * 0.3, 0, true);
      }
    }
    hsBall.addEventListener("pointerup", finishBallPointer);
    hsBall.addEventListener("pointercancel", finishBallPointer);
    hsBall.addEventListener("lostpointercapture", finishBallPointer);

    hsBall.addEventListener("click", e => {
      if (e.detail > 0 && performance.now() - ballLastPointerHandledAt < 450) return;
      launchPresetBall();
    });

    hsBall.addEventListener("keydown", e => {
      if (!canInteract()) return;
      if (e.key === "ArrowUp") {
        e.preventDefault();
        ball.bounds = computeBallBounds();
        launchDirectionalBall(0, -860, false);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        ball.bounds = computeBallBounds();
        launchDirectionalBall(-420, -680, false);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        ball.bounds = computeBallBounds();
        launchDirectionalBall(340, -680, false);
      }
    });
  }

  // ---------- GLOBAL INTERRUPTIONS: MULTI-TOUCH, MODAL, SCENE SWITCH, VISIBILITY, REDUCED MOTION ----------
  function settleAllLockerToys({ hidePhone = true, silent = true } = {}) {
    resetBallToRest();
    stopCoinToRest({ silent, hideResult: hidePhone });
    if (hidePhone) {
      hidePhoneIntercept();
    } else {
      cancelPhoneDrags();
      if (phoneOpen && Math.abs(phoneSlideOffset) > 0.5) {
        animatePhoneSlideToZero(phoneSlideOffset, 150);
      }
    }
  }

  // Multi-touch guard: a second finger cancels any active single-finger toy drag cleanly
  document.addEventListener("touchstart", e => {
    if (e.touches.length <= 1) return;
    if (ballDrag) {
      cancelBallDrag();
      if (canInteract() && !isReduced() && (Math.abs(ball.x) > 1 || Math.abs(ball.y) > 1)) {
        launchDirectionalBall(0, 0, true, { discover: false });
      } else {
        resetBallToRest();
      }
    }
    if (coinDrag) stopCoinToRest({ silent: true, hideResult: false });
    if (phoneCardDrag || phoneHotspotDrag) {
      cancelPhoneDrags();
      if (phoneOpen) animatePhoneSlideToZero(phoneSlideOffset, 150);
    }
  }, { passive: true, capture: true });

  document.addEventListener("pointerdown", e => {
    if (ballDrag && e.pointerId !== ballDrag.id) {
      cancelBallDrag();
      if (canInteract() && !isReduced() && (Math.abs(ball.x) > 1 || Math.abs(ball.y) > 1)) {
        launchDirectionalBall(0, 0, true, { discover: false });
      } else {
        resetBallToRest();
      }
    }
    if (coinDrag && e.pointerId !== coinDrag.id) {
      stopCoinToRest({ silent: true, hideResult: false });
    }
    if (phoneCardDrag && e.pointerId !== phoneCardDrag.id) {
      cancelPhoneDrags();
      if (phoneOpen) animatePhoneSlideToZero(phoneSlideOffset, 150);
    }
    if (phoneHotspotDrag && e.pointerId !== phoneHotspotDrag.id) {
      cancelPhoneDrags();
    }
  }, true);

  // Scene switch, hand-view, book-opening, and light-render observer
  const stateObs = new MutationObserver(() => {
    if (!isLockerActive() || isModalOpen()) {
      settleAllLockerToys({ hidePhone: true, silent: true });
    } else {
      syncCoinCanvasDpr();
      if (coinState.phase === "idle") drawBrassCoin();
    }
  });
  stateObs.observe(body, { attributes: true, attributeFilter: ["data-scene", "class", "data-light-render"] });

  // Watch native modal dialogs (#squeezeTable, #caseFile)
  const dialogObs = new MutationObserver(() => {
    if (isModalOpen()) settleAllLockerToys({ hidePhone: true, silent: true });
  });
  for (const dlg of document.querySelectorAll("dialog")) {
    dialogObs.observe(dlg, { attributes: true, attributeFilter: ["open"] });
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) settleAllLockerToys({ hidePhone: true, silent: true });
  });
  window.addEventListener("pagehide", () => settleAllLockerToys({ hidePhone: true, silent: true }));
  window.addEventListener("blur", () => {
    if (ballDrag || coinDrag || phoneCardDrag || phoneHotspotDrag) {
      settleAllLockerToys({ hidePhone: false, silent: true });
    }
  });
  window.addEventListener("resize", () => {
    syncCoinCanvasDpr();
    if (ballDrag) resetBallToRest();
    if (coinDrag) stopCoinToRest({ silent: true, hideResult: false });
    if (coinState.phase === "idle") drawBrassCoin();
    if (ball.bounds) ball.bounds = computeBallBounds();
  }, { passive: true });
  window.addEventListener("keydown", e => {
    if (e.key === "Escape" && phoneOpen && !isModalOpen()) {
      hidePhoneIntercept();
      hsPhone?.focus({ preventScroll: true });
    }
  });
  reducedMotion.addEventListener?.("change", () => {
    if (isReduced()) {
      settleAllLockerToys({ hidePhone: false, silent: true });
    }
  });
})();
