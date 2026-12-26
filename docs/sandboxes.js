/* Interactive Reading Experiments (Zero external dependencies) */
(function () {
  "use strict";

  var FX_USD_PER_JPY = 1 / 80;
  var FX_CNY_PER_JPY = 6.8 / 80;

  function fmt(n, digits) {
    var d = digits === undefined ? 2 : digits;
    return Number(n.toFixed(d)).toString();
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

  function themeColors() {
    var isDark = document.documentElement.getAttribute("data-theme") === "dark";
    return {
      grid: isDark ? "rgba(255,255,255,0.10)" : "rgba(31,28,24,0.10)",
      zero: isDark ? "rgba(255,255,255,0.30)" : "rgba(31,28,24,0.32)",
      text: isDark ? "#b8becb" : "#5e574e",
      accent: isDark ? "#e06c58" : "#b33a2b",
      amber: isDark ? "#f59e0b" : "#b45309",
      emerald: isDark ? "#34d399" : "#15803d",
      blue: isDark ? "#60a5fa" : "#1d4ed8",
      purple: isDark ? "#c084fc" : "#7e22ce"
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

  /* 1. EP01: 筹码脱敏与参照点模拟器 */
  function initEp01(el) {
    el.innerHTML =
      '<div class="sb-btn-row">' +
      '  <button type="button" class="sb-btn active" data-p="20,0">刚赢到 20 亿</button>' +
      '  <button type="button" class="sb-btn" data-p="20,40">回吐四成（剩 12 亿）</button>' +
      '  <button type="button" class="sb-btn" data-p="20,85">跌回本金边缘（剩 3 亿）</button>' +
      '</div>' +
      '<div class="sb-grid">' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>曾摸到的赢钱峰值</span><span class="sb-val" id="ep01PeakLbl">20 亿日元</span></div>' +
      '    <input class="sb-range" id="ep01Peak" type="range" min="2" max="40" step="1" value="20">' +
      '  </div>' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>从峰值回撤幅度</span><span class="sb-val" id="ep01DropLbl">0%</span></div>' +
      '    <input class="sb-range" id="ep01Drop" type="range" min="0" max="95" step="5" value="0">' +
      '  </div>' +
      '</div>' +
      '<div class="sb-kpi-grid">' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">手里实剩筹码</div><div class="sb-kpi-v" id="ep01Now">-</div><div class="sb-kpi-sub" id="ep01NowFx"></div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">大脑记账的“亏损”</div><div class="sb-kpi-v" id="ep01Loss">-</div><div class="sb-kpi-sub" id="ep01LossFx"></div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">追损加倍冲动</div><div class="sb-kpi-v" id="ep01Urge">-</div><div class="sb-kpi-sub" id="ep01Mult"></div></div>' +
      '</div>' +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>筹码脱敏与“赢回最高点”执念</span><span id="ep01Pct">12%</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep01Bar" style="width:12%"></div></div>' +
      '</div>' +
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

  /* 2. EP02: “魔法时刻”与大数吞噬实验台 */
  function initEp02(el) {
    el.innerHTML =
      '<div class="sb-btn-row">' +
      '  <button type="button" class="sb-btn primary" data-run="20">连打 20 把</button>' +
      '  <button type="button" class="sb-btn" data-run="100">连打 100 把</button>' +
      '  <button type="button" class="sb-btn" data-run="500">连打 500 把</button>' +
      '  <button type="button" class="sb-btn" id="ep02Reset">重置清零</button>' +
      '</div>' +
      '<div class="sb-canvas-wrap"><canvas class="sb-canvas" id="ep02Canvas"></canvas></div>' +
      '<div class="sb-kpi-grid">' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">累计局数</div><div class="sb-kpi-v" id="ep02Hands">0 把</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">途中最高盈利（魔法时刻）</div><div class="sb-kpi-v" id="ep02Peak">+0 万日元</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">当前净盈亏（每把 1000 万）</div><div class="sb-kpi-v" id="ep02Now">0 万日元</div></div>' +
      '</div>' +
      '<div class="sb-note" id="ep02Note">点击上方按钮，按百家乐真实庄家概率（胜 45.86% 扣 5% 水、负 44.62%、和 9.52%，长期庄家优势 1.06%）模拟实战曲线。</div>';

    var canvas = el.querySelector("#ep02Canvas");
    var history = [0];
    var stakeWan = 1000; // 每把 1000 万日元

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

      function sx(idx) {
        return pad.l + (n <= 1 ? 0 : (idx / (n - 1)) * (w - pad.l - pad.r));
      }
      function sy(val) {
        return pad.t + ((maxV - val) / (maxV - minV)) * (h - pad.t - pad.b);
      }

      // Grid & zero line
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

      // Expected drift line (-1.06% per hand)
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = col.amber;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(sx(0), sy(0));
      ctx.lineTo(sx(n - 1), sy(-(n - 1) * stakeWan * 0.0106));
      ctx.stroke();
      ctx.restore();

      // Actual path
      ctx.strokeStyle = col.accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (var j = 0; j < n; j++) {
        var px = sx(j), py = sy(history[j]);
        if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Peak dot
      if (peakV > 0) {
        ctx.fillStyle = col.emerald;
        ctx.beginPath();
        ctx.arc(sx(peakIdx), sy(peakV), 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Labels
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

  /* 3. EP05: 控制错觉小测试 */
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

  /* 4. EP06: 多巴胺阈值爬升演示器 */
  function initEp06(el) {
    el.innerHTML =
      '<div class="sb-grid">' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>累计下注总流水</span><span class="sb-val" id="ep06VolLbl">1 亿日元</span></div>' +
      '    <input class="sb-range" id="ep06Vol" type="range" min="1" max="100" step="1" value="1">' +
      '  </div>' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>大额刺激/连赢轮次</span><span class="sb-val" id="ep06StreakLbl">2 次</span></div>' +
      '    <input class="sb-range" id="ep06Streak" type="range" min="1" max="30" step="1" value="2">' +
      '  </div>' +
      '</div>' +
      '<div class="sb-kpi-grid">' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">重现首次心跳所需单把筹码</div><div class="sb-kpi-v" id="ep06Need">-</div><div class="sb-kpi-sub" id="ep06NeedFx"></div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">“想要”冲动 vs “快乐”实感剪刀差</div><div class="sb-kpi-v" id="ep06Gap">-</div><div class="sb-kpi-sub">差值越大，越停不下来</div></div>' +
      '</div>' +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>🔥 “想要”（追逐下注的渴求强度）</span><span id="ep06WantLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep06WantBar"></div></div>' +
      '</div>' +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>🙂 “快乐”（赢钱瞬间的真实愉悦）</span><span id="ep06LikeLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep06LikeBar"></div></div>' +
      '</div>' +
      '<div class="sb-note" id="ep06Note"></div>';

    var volIn = el.querySelector("#ep06Vol");
    var stIn = el.querySelector("#ep06Streak");

    function render() {
      var vol = Number(volIn.value);
      var st = Number(stIn.value);
      var baseWan = 10; // 初次 10 万日元心跳
      var needWan = Math.round(baseWan * Math.pow(1.22, st) * (1 + vol * 0.28));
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
      wb.style.width = want + "%";
      wb.style.background = "var(--accent)";
      lb.style.width = like + "%";
      lb.style.background = "var(--emerald)";

      el.querySelector("#ep06Note").innerHTML =
        gap < 20
          ? "<strong>早期蜜月期：</strong>小额筹码还能换来真切的兴奋，大脑里的“想要”和“快乐”基本同步。"
          : "<strong>神经耐受与脱钩：</strong>同样是一把 100 万，已经激不起任何波澜。单把胃口被迫推到 <strong>" +
            (cappedWan >= 10000 ? fmt(cappedWan / 10000, 2) + " 亿日元" : cappedWan + " 万日元") +
            "</strong>——嘴上说不觉得快乐了，身体却比任何时候都更“想要”再押一把。";
    }

    volIn.addEventListener("input", render);
    stIn.addEventListener("input", render);
    render();
  }

  /* 5. EP07: 7 家子公司 106.8 亿抽血交互账本 */
  function initEp07(el) {
    var subs = [
      { id: "s1", name: "エリエールペーパーテック（爱璐儿 PaperTech）", amt: 27.5, month: 4, note: "7 家子公司中被违规拆借额最高的一家，单独承担 27.5 亿日元。" },
      { id: "s2", name: "ダイオーペーパーコンバーティング（纸尿裤加工）", amt: 24.5, month: 7, note: "井川年轻时亲手打赢对手的拳头业务，最终反被用来填赌洞。" },
      { id: "s3", name: "大宮製紙（家庭用纸子公司）", amt: 22.8, month: 10, note: "前三家子公司合计抽走 74.8 亿日元，占 106.8 亿总额的 70.0%。" },
      { id: "s4", name: "いわき大王製紙（福岛磐城·经爱璐儿商工迂回）", amt: 22.5, month: 12, note: "部分资金经家族关联公司“爱璐儿商工”迂回划转，规避常规审计。" },
      { id: "s5", name: "エリエールテクセル（不干胶特种纸）", amt: 5.5, month: 14, note: "连体量较小的特种纸子公司也被直接打电话抽血，内控形同虚设。" },
      { id: "s6", name: "赤平製紙（北海道·9月7日事发引爆点）", amt: 3.0, month: 16, note: "2011 年 9 月 6 日最后一笔落地后，次日赤平制纸出纳异常引爆全案。" },
      { id: "s7", name: "富士ペーパーサプライ（家庭纸加工）", amt: 1.0, month: 15, note: "7 家中拆借额最小的一家；七项相加恰好等于 106.8 亿日元，分毫不差。" }
    ];
    var months = [
      "2010.05", "2010.06", "2010.07", "2010.08", "2010.09", "2010.10",
      "2010.11", "2010.12", "2011.01", "2011.02", "2011.03", "2011.04",
      "2011.05", "2011.06", "2011.07", "2011.08", "2011.09"
    ];
    var selectedId = "all";

    el.innerHTML =
      '<div class="sb-box" style="margin-bottom:12px;">' +
      '  <div class="sb-label"><span>时间轴回放（2010.05.12 → 2011.09.06，共 26 次）</span><span class="sb-val" id="ep07DateLbl">截至 2011.09（全案引爆）</span></div>' +
      '  <input class="sb-range" id="ep07Time" type="range" min="1" max="16" step="1" value="16">' +
      '</div>' +
      '<div class="sb-btn-row" id="ep07Filters"></div>' +
      '<div class="sb-ledger-list" id="ep07List"></div>' +
      '<div class="sb-kpi-grid">' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">① 26 次累计拆借</div><div class="sb-kpi-v">106.8 亿日元</div><div class="sb-kpi-sub">=1.335 亿美元=9.08 亿人民币</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">② 公司刑事告发额</div><div class="sb-kpi-v">85.8 亿日元</div><div class="sb-kpi-sub">=1.073 亿美元=7.29 亿人民币</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">③ 事发确认未还残高</div><div class="sb-kpi-v">59.3 亿日元</div><div class="sb-kpi-sub">已还 47.5 亿（含 29 亿抵股）</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">④ 特搜部正式起诉额</div><div class="sb-kpi-v">55.3 亿日元</div><div class="sb-kpi-sub">=6912.5 万美元=4.70 亿人民币</div></div>' +
      '</div>' +
      '<div class="sb-note" id="ep07Note"></div>';

    var timeIn = el.querySelector("#ep07Time");
    var filtersEl = el.querySelector("#ep07Filters");
    var listEl = el.querySelector("#ep07List");
    var noteEl = el.querySelector("#ep07Note");

    function renderFilters() {
      var html = '<button type="button" class="sb-btn' + (selectedId === "all" ? " active" : "") + '" data-f="all">全部 7 家（106.8 亿）</button>';
      subs.forEach(function (s, idx) {
        html += '<button type="button" class="sb-btn' + (selectedId === s.id ? " active" : "") + '" data-f="' + s.id + '">#' + (idx + 1) + " " + s.amt + "亿</button>";
      });
      filtersEl.innerHTML = html;
      filtersEl.querySelectorAll("[data-f]").forEach(function (b) {
        b.addEventListener("click", function () {
          selectedId = b.getAttribute("data-f");
          render();
        });
      });
    }

    function render() {
      renderFilters();
      var mIdx = Number(timeIn.value);
      el.querySelector("#ep07DateLbl").textContent = "截至 " + months[mIdx] + (mIdx === 16 ? "（全案引爆）" : "");
      var activeSum = 0;
      var html = "";
      subs.forEach(function (s) {
        var unlocked = s.month <= mIdx;
        var ratio = unlocked ? 1 : Math.max(0.15, mIdx / s.month);
        var shownAmt = mIdx === 16 ? s.amt : Math.round(s.amt * (unlocked ? 1 : Math.max(0, (mIdx - 1) / s.month)) * 10) / 10;
        activeSum += shownAmt;
        var isSel = selectedId === s.id;
        var isDim = selectedId !== "all" && !isSel;
        var barW = Math.min(100, (shownAmt / 27.5) * 100);
        html +=
          '<button type="button" class="sb-ledger-item' + (isSel ? " selected" : "") + (isDim ? " dimmed" : "") + '" data-sub="' + s.id + '">' +
          '  <div class="sb-ledger-top"><span>' + s.name + '</span><span style="color:var(--accent);">' + fmt(shownAmt, 1) + " 亿日元</span></div>" +
          '  <div class="sb-track" style="height:7px;margin-bottom:5px;"><div class="sb-fill" style="width:' + barW.toFixed(1) + '%;background:' + (s.id === "s6" ? "var(--amber)" : "var(--accent)") + ';"></div></div>' +
          '  <div style="font-size:12px;color:var(--muted);">' + triFromOku(shownAmt) + "</div>" +
          "</button>";
      });
      listEl.innerHTML = html;
      listEl.querySelectorAll("[data-sub]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-sub");
          selectedId = selectedId === id ? "all" : id;
          render();
        });
      });

      var chosen = subs.find(function (x) { return x.id === selectedId; });
      if (chosen) {
        noteEl.innerHTML = "<strong>" + chosen.name + "：</strong>" + triFromOku(chosen.amt) + "（占总额 " + fmt((chosen.amt / 106.8) * 100, 1) + "%）。" + chosen.note;
      } else {
        noteEl.innerHTML = "当前时间节点累计推演拆借约 <strong>" + triFromOku(activeSum) + "</strong>。点击上方任意一家子公司，可单独查看其占比与调查报告档案说明。";
      }
    }

    timeIn.addEventListener("input", render);
    render();
  }

  /* 6. EP09: 四大博彩隐形抽水对比器 */
  function initEp09(el) {
    el.innerHTML =
      '<div class="sb-grid">' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>初始投入本金</span><span class="sb-val" id="ep09CapLbl">100 万日元</span></div>' +
      '    <input class="sb-range" id="ep09Cap" type="range" min="10" max="1000" step="10" value="100">' +
      '  </div>' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>反复投入轮次</span><span class="sb-val" id="ep09RndLbl">10 轮</span></div>' +
      '    <input class="sb-range" id="ep09Rnd" type="range" min="1" max="50" step="1" value="10">' +
      '  </div>' +
      '</div>' +
      '<div class="sb-canvas-wrap"><canvas class="sb-canvas" id="ep09Canvas"></canvas></div>' +
      '<div class="sb-kpi-grid" id="ep09Kpis"></div>' +
      '<div class="sb-note" id="ep09Note"></div>';

    var capIn = el.querySelector("#ep09Cap");
    var rndIn = el.querySelector("#ep09Rnd");
    var canvas = el.querySelector("#ep09Canvas");
    var games = [
      { name: "日本彩票（抽水 55%）", retain: 0.45, colorKey: "accent" },
      { name: "日本赛马（抽水 25%）", retain: 0.75, colorKey: "amber" },
      { name: "柏青哥（抽水 15%）", retain: 0.85, colorKey: "purple" },
      { name: "赌场百家乐（抽水 1.06%）", retain: 0.9894, colorKey: "blue" }
    ];

    function render() {
      var cap = Number(capIn.value);
      var rounds = Number(rndIn.value);
      el.querySelector("#ep09CapLbl").textContent = cap + " 万日元";
      el.querySelector("#ep09RndLbl").textContent = rounds + " 轮";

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

      el.querySelector("#ep09Kpis").innerHTML = kpiHtml;
      var bacAfter = cap * Math.pow(0.9894, rounds);
      el.querySelector("#ep09Note").innerHTML =
        "本金 <strong>" + triFromWan(cap) + "</strong> 循环押注 <strong>" + rounds + " 轮</strong> 后：彩票和赛马几轮就会见底，" +
        "而百家乐表面还剩 <strong>" + fmt(bacAfter, 1) + " 万日元</strong>。正因为 1.06% 看起来最“温和”，赌场才敢让你一小时打 60 把，用超高周转速度把温水煮成沸水。";
    }

    capIn.addEventListener("input", render);
    rndIn.addEventListener("input", render);
    redrawCallbacks.push(render);
    render();
  }

  /* 7. EP10: 华克山庄 30 天过山车与冷热共情仪表盘 */
  function initEp10(el) {
    // 30-day stylized trajectory anchored on real milestones: Day 1 (0.3亿) -> Day 4 (9.0亿) -> Day 30 (0亿)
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
      '</div>' +
      '<div class="sb-box" style="margin-bottom:12px;">' +
      '  <div class="sb-label"><span>华克山庄驻场天数</span><span class="sb-val" id="ep10DayLbl">Day 1</span></div>' +
      '  <input class="sb-range" id="ep10Day" type="range" min="1" max="30" step="1" value="1">' +
      '</div>' +
      '<div class="sb-canvas-wrap"><canvas class="sb-canvas" id="ep10Canvas"></canvas></div>' +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>❄️ 出狱前的“冷静誓言”约束力</span><span id="ep10ColdLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep10ColdBar"></div></div>' +
      '</div>' +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>🔥 牌桌现场的“热态脉冲”</span><span id="ep10HotLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep10HotBar"></div></div>' +
      '</div>' +
      '<div class="sb-note" id="ep10Note"></div>';

    var dayIn = el.querySelector("#ep10Day");
    var canvas = el.querySelector("#ep10Canvas");
    var btns = el.querySelectorAll("[data-day]");

    function render() {
      var day = Number(dayIn.value);
      var bal = curve[day - 1];
      el.querySelector("#ep10DayLbl").textContent = "Day " + day + " · 账面 " + fmt(bal, 1) + " 亿日元";

      var cold = day === 1 ? 82 : day <= 4 ? Math.max(12, 82 - (day - 1) * 23) : day < 28 ? 8 : 65;
      var hot = day === 1 ? 38 : day <= 4 ? Math.min(97, 45 + day * 13) : day < 28 ? Math.max(70, 96 - (day - 4) * 1.1) : 15;

      el.querySelector("#ep10ColdLbl").textContent = Math.round(cold) + "%";
      el.querySelector("#ep10HotLbl").textContent = Math.round(hot) + "%";
      var cb = el.querySelector("#ep10ColdBar");
      var hb = el.querySelector("#ep10HotBar");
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

      // Full ghost curve
      ctx.strokeStyle = col.grid;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (var i = 0; i < 30; i++) {
        if (i === 0) ctx.moveTo(sx(i), sy(curve[i])); else ctx.lineTo(sx(i), sy(curve[i]));
      }
      ctx.stroke();

      // Active curve up to current day
      ctx.strokeStyle = col.accent;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (var j = 0; j < day; j++) {
        if (j === 0) ctx.moveTo(sx(j), sy(curve[j])); else ctx.lineTo(sx(j), sy(curve[j]));
      }
      ctx.stroke();

      // Current marker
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

      var note = el.querySelector("#ep10Note");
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

  /* 8. EP11: 熬夜＋连胜大脑驾驶舱 */
  function initEp11(el) {
    el.innerHTML =
      '<div class="sb-grid">' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>连续清醒小时数</span><span class="sb-val" id="ep11HrLbl">12 小时</span></div>' +
      '    <input class="sb-range" id="ep11Hr" type="range" min="0" max="48" step="2" value="12">' +
      '  </div>' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>连赢把数</span><span class="sb-val" id="ep11WinLbl">2 把</span></div>' +
      '    <input class="sb-range" id="ep11Win" type="range" min="0" max="12" step="1" value="2">' +
      '  </div>' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>累计已亏金额</span><span class="sb-val" id="ep11LossLbl">0 亿日元</span></div>' +
      '    <input class="sb-range" id="ep11Loss" type="range" min="0" max="50" step="2" value="0">' +
      '  </div>' +
      '</div>' +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>🛑 理性刹车（前额叶自控力）</span><span id="ep11BrakeLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep11BrakeBar"></div></div>' +
      '</div>' +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>⚡ 损失痛感（对风险的警觉）</span><span id="ep11PainLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep11PainBar"></div></div>' +
      '</div>' +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>🚀 冲动油门（加注与翻盘冲动）</span><span id="ep11GasLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep11GasBar"></div></div>' +
      '</div>' +
      '<div class="sb-note" id="ep11Note"></div>';

    var hrIn = el.querySelector("#ep11Hr");
    var winIn = el.querySelector("#ep11Win");
    var lossIn = el.querySelector("#ep11Loss");

    function render() {
      var hr = Number(hrIn.value);
      var win = Number(winIn.value);
      var loss = Number(lossIn.value);

      var brake = Math.max(5, Math.round(96 - hr * 1.55 - win * 1.8 - loss * 0.55));
      var pain = Math.max(6, Math.round(92 - hr * 1.15 - win * 3.0 - loss * 0.85));
      var gas = Math.min(99, Math.round(18 + hr * 0.95 + win * 4.2 + loss * 1.05));

      el.querySelector("#ep11HrLbl").textContent = hr + " 小时";
      el.querySelector("#ep11WinLbl").textContent = win + " 把";
      el.querySelector("#ep11LossLbl").textContent = loss + " 亿日元";

      el.querySelector("#ep11BrakeLbl").textContent = brake + "%";
      el.querySelector("#ep11PainLbl").textContent = pain + "%";
      el.querySelector("#ep11GasLbl").textContent = gas + "%";

      var bBar = el.querySelector("#ep11BrakeBar");
      var pBar = el.querySelector("#ep11PainBar");
      var gBar = el.querySelector("#ep11GasBar");
      bBar.style.width = brake + "%"; bBar.style.background = brake > 55 ? "var(--emerald)" : brake > 30 ? "var(--amber)" : "var(--accent)";
      pBar.style.width = pain + "%"; pBar.style.background = pain > 50 ? "var(--blue)" : "var(--amber)";
      gBar.style.width = gas + "%"; gBar.style.background = gas < 45 ? "var(--emerald)" : gas < 72 ? "var(--amber)" : "var(--accent)";

      var note = el.querySelector("#ep11Note");
      if (brake >= 60 && gas < 50) {
        note.innerHTML = "🟢 <strong>驾驶舱状态：安全巡航。</strong>睡眠充足且情绪平稳，前额叶还能按住冲动，可以做出正常风控判断。";
      } else if (brake >= 30) {
        note.innerHTML = "🟡 <strong>驾驶舱状态：黄灯失真。</strong>疲劳与连胜激素正在联手调低风险警觉度——此时最容易把“加一把试试”当成理性决策。";
      } else {
        note.innerHTML = "🔴 <strong>驾驶舱状态：刹车失灵。</strong>连续清醒 " + hr + " 小时叠加 " + (loss > 0 ? triFromOku(loss) + " 亏损压力" : "高亢连胜激素") +
          "，刹车只剩 " + brake + "%，油门却飙到 " + gas + "%。此刻绝不能靠“再咬牙冷静一下”，唯一有效动作是物理离场去睡觉。";
      }
    }

    hrIn.addEventListener("input", render);
    winIn.addEventListener("input", render);
    lossIn.addEventListener("input", render);
    render();
  }

  /* 9. EP12: 普通人防失控 6 道“笨规矩”自检清单 */
  function initEp12(el) {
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
      '  <div class="sb-kpi"><div class="sb-kpi-k">当前防失控防线得分</div><div class="sb-kpi-v" id="ep12Score">0 / 100 分</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">风险等级判断</div><div class="sb-kpi-v" id="ep12Tier">裸奔状态</div></div>' +
      "</div>" +
      '<div class="sb-btn-row">' +
      '  <button type="button" class="sb-btn primary" id="ep12Copy">一键复制我的防失控契约</button>' +
      '  <button type="button" class="sb-btn" id="ep12All">全部勾选</button>' +
      "</div>" +
      '<div class="sb-note" id="ep12Note"></div>';

    el.innerHTML = html;
    var checks = el.querySelectorAll('input[type="checkbox"]');
    var copyBtn = el.querySelector("#ep12Copy");
    var allBtn = el.querySelector("#ep12All");

    function update() {
      var done = 0;
      checks.forEach(function (cb) {
        var wrap = el.querySelector('[data-wrap="' + cb.value + '"]');
        if (wrap) wrap.classList.toggle("checked", cb.checked);
        if (cb.checked) done++;
      });
      var score = Math.round((done / rules.length) * 100);
      el.querySelector("#ep12Score").textContent = score + " / 100 分";
      var tier = done <= 1 ? "🔴 高度裸奔" : done <= 3 ? "🟡 防线有缺口" : done <= 5 ? "🟢 稳健护栏" : "🛡️ 六道锁全开";
      el.querySelector("#ep12Tier").textContent = tier;
      el.querySelector("#ep12Note").innerHTML =
        done === 0
          ? "还没勾上任何一道规矩。真正管用的防线从来不是“到时候我一定克制”，而是趁现在清醒先把退路焊死。"
          : done < 6
            ? "已启用 <strong>" + done + " / 6</strong> 道防线。建议优先补上“物理隔离资金”和“外部见证人”这两道不靠意志力的硬锁。"
            : "6 道“笨规矩”全部就位！点击上方按钮可把契约复制到备忘录或发给信任的人共同见证。";
    }

    checks.forEach(function (cb) { cb.addEventListener("change", update); });
    allBtn.addEventListener("click", function () {
      var target = Array.prototype.some.call(checks, function (c) { return !c.checked; });
      checks.forEach(function (c) { c.checked = target; });
      allBtn.textContent = target ? "取消全选" : "全部勾选";
      update();
    });

    copyBtn.addEventListener("click", function () {
      var lines = ["【个人防失控契约 · 6 道笨规矩】"];
      rules.forEach(function (r, idx) {
        var checked = checks[idx].checked;
        lines.push((checked ? "[✓] " : "[ ] ") + r.title + " — " + r.desc);
      });
      var text = lines.join("\n");
      function doneToast() {
        var old = copyBtn.textContent;
        copyBtn.textContent = "✓ 已复制到剪贴板";
        setTimeout(function () { copyBtn.textContent = old; }, 2200);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(doneToast).catch(function () {
          fallbackCopy(text);
          doneToast();
        });
      } else {
        fallbackCopy(text);
        doneToast();
      }
    });

    function fallbackCopy(txt) {
      var ta = document.createElement("textarea");
      ta.value = txt;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
    }

    update();
  }

  var REGISTRY = {
    ep01: initEp01,
    ep02: initEp02,
    ep05: initEp05,
    ep06: initEp06,
    ep07: initEp07,
    ep09: initEp09,
    ep10: initEp10,
    ep11: initEp11,
    ep12: initEp12
  };

  function boot() {
    Object.keys(REGISTRY).forEach(function (key) {
      var mount = document.getElementById("sandbox-" + key);
      if (mount) REGISTRY[key](mount);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
