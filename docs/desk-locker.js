/* Book 2 Midnight Baseball Locker Room — Five Diegetic Interactive Props
 * 1. Banker's lamp pull-chain (#hsLockerLamp)
 * 2. Clubhouse brass flip coin (#lockerCoin — 4 randomized 3D flip physics + streak whisper)
 * 3. "Jay Min" 12-card vintage baseball dossier pack (#lockerCards — frameless 3D desk peek)
 * 4. Vibrating smartphone with 8 federal court-docket intercepts (#hsPhone)
 * 5. Scuffed baseball in leather glove (#hsBall — 4 non-repeating toss/pocket-rub motions)
 * Active strictly when body[data-scene="locker"]. Zero whisky/casino props.
 */
(() => {
  "use strict";

  const body = document.body;
  const stage = document.getElementById("stageWorld");
  const roomArt = document.querySelector(".room-art");
  if (!stage || !roomArt) return;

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

  function playCoinRing(isSettle) {
    const output = window.StudySound?.deskOutput?.();
    if (!output) return;
    const ctx = output.context;
    const now = ctx.currentTime;
    const freqs = isSettle ? [1820, 3140] : [2460, 3980, 5620];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.985, now + (isSettle ? 0.14 : 0.36));
      g.gain.setValueAtTime(0.0008, now);
      g.gain.linearRampToValueAtTime((isSettle ? 0.032 : 0.048) / (idx + 1), now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0005, now + (isSettle ? 0.15 : 0.38));
      osc.connect(g).connect(output);
      osc.start(now);
      osc.stop(now + (isSettle ? 0.16 : 0.40));
    });
    if (isSettle) playGloveThud(0.45, 195);
  }

  // Inject self-contained CSS for the new Locker Room foreground toys (#lockerCoin, #lockerCards, phone buzz)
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
      "#lockerCoin{left:12.2%;top:86.0%;width:5.6%;aspect-ratio:1.6}" +
      "#lockerCoin canvas{width:100%;height:100%;display:block;pointer-events:none;transition:filter .24s ease}" +
      "body[data-light='on'] #lockerCoin canvas{animation:wheelGleam 5.2s ease-in-out -1.3s infinite}" +
      "body[data-light='off'] #lockerCoin canvas{filter:brightness(.72) saturate(.78);animation:wheelGleamDim 5.2s ease-in-out -1.3s infinite}" +
      "#lockerCoin:hover canvas,#lockerCoin.is-nudging canvas{animation:none!important;filter:brightness(1.16) drop-shadow(0 0 12px rgba(255,222,154,.68))}" +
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
      "@keyframes phoneTableBuzz{0%,100%{transform:translate3d(0,0,0)}20%{transform:translate3d(-1.6px,.8px,0)}40%{transform:translate3d(1.6px,-.8px,0)}60%{transform:translate3d(-1.3px,-.5px,0)}80%{transform:translate3d(1.2px,.6px,0)}}" +
      ".locker-phone.is-buzzing{animation:phoneTableBuzz .22s linear}" +
      ".locker-phone.is-nudging .phone-screen-glow{opacity:.62!important;transition:opacity .45s ease}" +
      "@media(max-aspect-ratio:6/5),(max-width:820px){#lockerCoin{left:10.5%;top:85.6%;width:8.6%}#lockerCards{left:44.8%;top:88.4%;width:9.8%;--tilt:75deg}#lockerCards::before{content:'';position:absolute;inset:-7px -4px}}";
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
  coinBtn.setAttribute("aria-label", "轻弹更衣室开赛黄铜纪念币");
  const coinCanvas = document.createElement("canvas");
  coinCanvas.width = 240;
  coinCanvas.height = 150;
  coinCanvas.setAttribute("aria-hidden", "true");
  coinBtn.appendChild(coinCanvas);
  stage.appendChild(coinBtn);
  const cc = coinCanvas.getContext("2d");

  let coinState = { side: 0, lift: 0, spinAngle: 0, tiltX: 0.42, driftX: 0, streakSide: -1, streakCount: 0 };
  let coinAnim = 0, coinHideTimer = 0, lastCoinStyle = -1;

  const coinKey="dr-coin-v1";
  try {
    if (localStorage.getItem(coinKey)==="1") coinState.side=1;
  } catch (_) {}
  function settleCoin(side) {
    try {localStorage.setItem(coinKey,String(side));} catch (_) {}
    document.dispatchEvent(new CustomEvent("study-contact",{detail:"coin"}));
    playCoinRing(true);
  }
  function drawBrassCoin() {
    if (!cc) return;
    cc.setTransform(1, 0, 0, 1, 0, 0);
    cc.clearRect(0, 0, 240, 150);
    const cx = 120 + coinState.driftX;
    const baseY = 104;
    const cy = baseY - coinState.lift;
    const rx = 56;
    const cosSpin = Math.cos(coinState.spinAngle);
    const ry = Math.max(4.5, rx * (coinState.lift > 1 ? Math.abs(cosSpin) * 0.82 + 0.10 : coinState.tiltX));
    const showSide = coinState.lift > 1 ? (cosSpin >= 0 ? coinState.side : 1 - coinState.side) : coinState.side;

    // 1. Oak wood contact / drop shadow
    cc.save();
    const shScale = 1 + coinState.lift * 0.004;
    const shAlpha = Math.max(0.18, 0.62 - coinState.lift * 0.0045);
    const shGrad = cc.createRadialGradient(cx + 4, baseY + 6, 4, cx + 5, baseY + 7, rx * 1.18 * shScale);
    shGrad.addColorStop(0, "rgba(6, 3, 1, " + shAlpha.toFixed(2) + ")");
    shGrad.addColorStop(0.65, "rgba(8, 4, 2, " + (shAlpha * 0.45).toFixed(2) + ")");
    shGrad.addColorStop(1, "rgba(8, 4, 2, 0)");
    cc.fillStyle = shGrad;
    cc.beginPath();
    cc.ellipse(cx + 5, baseY + 7, rx * 1.12 * shScale, rx * 0.46 * shScale, 0, 0, Math.PI * 2);
    cc.fill();
    cc.restore();

    // 2. Milled brass rim thickness
    const rimH = Math.max(3, 8 * (1 - Math.min(0.65, coinState.lift / 110)));
    const rimGrad = cc.createLinearGradient(cx - rx, cy, cx + rx, cy);
    ["#3c210d", "#9f6c2e", "#f4d28a", "#78491a", "#3c210d", "#c79248", "#4b2910"].forEach((col, i) => rimGrad.addColorStop(i / 6, col));
    cc.fillStyle = rimGrad;
    cc.beginPath();
    cc.ellipse(cx, cy + rimH, rx, ry, 0, 0, Math.PI);
    cc.lineTo(cx - rx, cy);
    cc.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, true);
    cc.closePath();
    cc.fill();

    // Subtle vertical serration ticks along rim
    cc.strokeStyle = "rgba(42, 22, 8, 0.48)";
    cc.lineWidth = 1;
    for (let i = -11; i <= 11; i++) {
      const tx = cx + (i / 12) * (rx - 3);
      const ty = cy + Math.sqrt(Math.max(0, 1 - Math.pow((tx - cx) / rx, 2))) * ry;
      cc.beginPath();
      cc.moveTo(tx, ty);
      cc.lineTo(tx, ty + rimH - 0.5);
      cc.stroke();
    }

    // 3. Coin top face with engraved baseball / ledger emblem
    const faceGrad = cc.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
    faceGrad.addColorStop(0, "#fbe2a4");
    faceGrad.addColorStop(0.32, "#cfa054");
    faceGrad.addColorStop(0.68, "#8c5922");
    faceGrad.addColorStop(1, "#e8be74");
    cc.fillStyle = faceGrad;
    cc.beginPath();
    cc.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    cc.fill();

    cc.save();
    cc.translate(cx, cy);
    cc.scale(1, ry / rx);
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
      // HEADS: Home Plate Pentagon + #17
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
  }
  drawBrassCoin();

  coinBtn.addEventListener("click", () => {
    notifyDiscovery("lockerCoin");
    if (coinAnim) cancelAnimationFrame(coinAnim);
    clearTimeout(coinHideTimer);
    coinBtn.classList.remove("is-result");

    const nextSide = Math.random() < 0.5 ? 0 : 1;
    if (coinState.streakSide === nextSide) coinState.streakCount += 1;
    else { coinState.streakSide = nextSide; coinState.streakCount = 1; }

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      coinState.side = nextSide;
      coinState.lift = 0;
      coinState.driftX = 0;
      drawBrassCoin();
      settleCoin(nextSide);
      const lbl = nextSide === 0 ? "正面 · 本垒守住" : "反面 · 5848 赊账线";
      coinBtn.dataset.label = lbl + (coinState.streakCount > 1 ? "（连出 " + coinState.streakCount + " 次）" : "");
      coinBtn.classList.add("is-result");
      return;
    }

    // 4 non-repeating physical coin-flip motions
    const styles = [
      { dur: 660, peak: 88, halfTurns: 7, drift: -10, bounce: 14 },
      { dur: 560, peak: 62, halfTurns: 5, drift: 12, bounce: 19 },
      { dur: 720, peak: 26, halfTurns: 9, drift: -5, bounce: 6 },
      { dur: 610, peak: 76, halfTurns: 6, drift: 8, bounce: 11 }
    ];
    let idx = Math.floor(Math.random() * styles.length);
    if (idx === lastCoinStyle) idx = (idx + 1) % styles.length;
    lastCoinStyle = idx;
    const st = styles[idx];
    const startSide = coinState.side;
    const parity = (startSide !== nextSide) ? 1 : 0;
    const totalHalfTurns = (st.halfTurns % 2 === parity) ? st.halfTurns : st.halfTurns + 1;

    playCoinRing(false);
    let settledSound = false;
    const t0 = performance.now();

    function stepCoin(now) {
      const t = Math.min(1, (now - t0) / st.dur);
      if (t < 0.78) {
        const u = t / 0.78;
        coinState.lift = 4 * u * (1 - u) * st.peak;
        coinState.spinAngle = u * totalHalfTurns * Math.PI;
        coinState.driftX = Math.sin(u * Math.PI) * st.drift;
      } else {
        if (!settledSound) {
          settledSound = true;
          settleCoin(nextSide);
        }
        const b = (t - 0.78) / 0.22;
        coinState.side = nextSide;
        coinState.lift = 4 * b * (1 - b) * st.bounce;
        coinState.spinAngle = 0;
        coinState.driftX = (1 - b) * st.drift * 0.25;
      }
      drawBrassCoin();
      if (t < 1) {
        coinAnim = requestAnimationFrame(stepCoin);
      } else {
        coinAnim = 0;
        coinState.side = nextSide;
        coinState.lift = 0;
        coinState.spinAngle = 0;
        coinState.driftX = 0;
        drawBrassCoin();
        const baseLbl = nextSide === 0 ? "正面 · 本垒守住" : "反面 · 5848 赊账线";
        coinBtn.dataset.label = coinState.streakCount >= 2
          ? baseLbl + " · 连出 " + coinState.streakCount + " 次"
          : baseLbl + " · 再抛一次";
        coinBtn.classList.add("is-result");
        coinHideTimer = setTimeout(() => {
          coinBtn.classList.remove("is-result");
          coinBtn.dataset.label = "轻弹开赛铜币";
        }, 2800);
      }
    }
    coinAnim = requestAnimationFrame(stepCoin);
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
  function renderDossierCard(id) {
    if (dossierCache.has(id)) return dossierCache.get(id);
    const item = DOSSIER_CARDS[id % DOSSIER_CARDS.length];
    const fc = makeCanvas(600, 840);
    fc.scale(2, 2);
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
    dossierCache.set(id, built);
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
  leafC.imageSmoothingQuality = "high";
  packC.drawImage(lockerBack.canvas, 0, 0, 200, 280);
  leafC.drawImage(lockerBack.canvas, 0, 0, 200, 280);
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
      firstPeekHint: c1 => "已瞄见左首证物 " + c1.short + " · 再往上掀高一点看清紧挨着的第二张编号",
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

  // ---------- TOY 4: VIBRATING SMARTPHONE WITH 8 DOCKET INTERCEPTS ----------
  const hsPhone = document.getElementById("hsPhone");
  const phoneGlow = document.getElementById("phoneGlow");
  let interceptIdx = 0;
  let interceptTimer = null;

  if (hsPhone) {
    hsPhone.addEventListener("click", () => {
      body.classList.add("phone-discovered");
      notifyDiscovery("phone");
      const item = INTERCEPTS[interceptIdx % INTERCEPTS.length];
      interceptIdx += 1;
      playPhonePing();

      hsPhone.classList.remove("is-buzzing");
      void hsPhone.offsetWidth;
      hsPhone.classList.add("is-buzzing");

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
      }, 5000);
    });
  }

  // ---------- TOY 5: BASEBALL IN GLOVE (4 NON-REPEATING MOTIONS!) ----------
  const hsBall = document.getElementById("hsBall");
  const ballSprite = document.getElementById("ballSprite");
  const ballShadow = document.getElementById("ballShadow");
  let tossAnim = 0;
  let lastBallStyle = -1;

  if (hsBall && ballSprite && ballShadow) {
    hsBall.addEventListener("click", () => {
      notifyDiscovery("ball");
      if (tossAnim) cancelAnimationFrame(tossAnim);
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) {
        playGloveThud();
        return;
      }

      // 4 distinct physical baseball interactions (never repeating back-to-back!)
      const styles = [
        // 0: High curveball toss with fast backspin
        { kind: "toss", peak: 122, dur: 640, spin: -360, drift: 9 },
        // 1: Low splitter double-hop settle into leather pocket
        { kind: "double", peak: 74, peak2: 20, dur: 620, spin: 195, drift: -7 },
        // 2: In-pocket palm rub (slowly turns red seams inside the glove without leaving pocket!)
        { kind: "rub", dur: 540, spin: 82 },
        // 3: Leftward knuckle-toss & heavy pocket catch
        { kind: "toss", peak: 94, dur: 540, spin: 240, drift: -15 }
      ];
      let idx = Math.floor(Math.random() * styles.length);
      if (idx === lastBallStyle) idx = (idx + 1) % styles.length;
      lastBallStyle = idx;
      const st = styles[idx];
      const start = performance.now();
      hsBall.classList.add("is-tossing");
      ballSprite.classList.add("is-airborne");
      ballShadow.classList.add("is-airborne");
      if (st.kind === "rub") playLeatherRub();
      let secondHitPlayed = false;

      function frame(now) {
        const t = Math.min(1, (now - start) / st.dur);
        let x = 0, y = 0, rot = 0, sc = 1;

        if (st.kind === "toss") {
          const arc = 4 * t * (1 - t);
          y = -arc * st.peak;
          x = Math.sin(t * Math.PI) * st.drift;
          rot = t * st.spin;
          sc = 1 + arc * 0.09;
        } else if (st.kind === "double") {
          if (t < 0.72) {
            const u = t / 0.72;
            const arc = 4 * u * (1 - u);
            y = -arc * st.peak;
            x = Math.sin(u * Math.PI) * st.drift;
            rot = u * st.spin * 0.8;
            sc = 1 + arc * 0.07;
          } else {
            if (!secondHitPlayed) {
              secondHitPlayed = true;
              playGloveThud(0.62, 175);
            }
            const u = (t - 0.72) / 0.28;
            const arc = 4 * u * (1 - u);
            y = -arc * st.peak2;
            x = (1 - u) * st.drift * 0.2;
            rot = st.spin * (0.8 + 0.2 * u);
          }
        } else {
          // In-pocket palm rub
          const wave = Math.sin(t * Math.PI);
          x = Math.sin(t * Math.PI * 2) * 3.2;
          y = wave * -3.5;
          rot = Math.sin(t * Math.PI * 1.5) * st.spin;
          sc = 1 + wave * 0.025;
        }

        ballSprite.style.transform =
          "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) rotate(" + rot.toFixed(1) + "deg) scale(" + sc.toFixed(3) + ")";

        if (t < 1) {
          tossAnim = requestAnimationFrame(frame);
        } else {
          if (st.kind !== "rub") {
            playGloveThud(st.kind === "double" ? 0.85 : 1.0);
            document.dispatchEvent(new CustomEvent("study-contact",{detail:"glove"}));
          }
          ballSprite.style.transform = "translate3d(0,2.5px,0) scale(1.03,0.96)";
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
