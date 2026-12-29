/* =====================================================================
 * DeepRead Studio — Interactive Brain Anatomy & Keynote/PPT Lecture Labs
 * Zero dependencies · Theme-adaptive (dark/oled/sepia/light) · Responsive
 * ===================================================================== */
(function () {
  "use strict";

  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* High-precision medial sagittal human brain SVG with clickable anatomical hotspots
     and animated neural pathway tracts (VTA -> NAcc dopamine drive & PFC/ACC brake). */
  function buildBrainSVG(uid, cfg) {
    var r = cfg.regions || {};
    function regStyle(id) {
      var st = r[id] || { level: 0.25, color: "#7ba0c4", active: false };
      return st;
    }
    var pfc = regStyle("pfc");
    var acc = regStyle("acc");
    var ins = regStyle("insula");
    var nacc = regStyle("nacc");
    var vta = regStyle("vta");
    var amyg = regStyle("amygdala");
    var dopaSpeed = cfg.dopaSpeed || 2.4;
    var dopaOp = cfg.dopaOpacity != null ? cfg.dopaOpacity : 0.85;
    var brakeOp = cfg.brakeOpacity != null ? cfg.brakeOpacity : 0.65;
    var brakeBroken = !!cfg.brakeBroken;
    var modeBadge = cfg.modeBadge || "";

    return (
      '<div class="bp-svg-stage">' +
      (modeBadge ? '<div class="bp-mode-pill">' + esc(modeBadge) + "</div>" : "") +
      '<svg class="bp-brain-svg" viewBox="0 0 420 330" role="img" aria-label="大脑矢状面交互解剖图">' +
      "<defs>" +
      '<radialGradient id="g-pfc-' + uid + '" cx="50%" cy="50%" r="55%"><stop offset="0%" stop-color="' + pfc.color + '" stop-opacity="' + (0.28 + pfc.level * 0.62).toFixed(2) + '"/><stop offset="100%" stop-color="' + pfc.color + '" stop-opacity="0.04"/></radialGradient>' +
      '<radialGradient id="g-acc-' + uid + '" cx="50%" cy="50%" r="55%"><stop offset="0%" stop-color="' + acc.color + '" stop-opacity="' + (0.25 + acc.level * 0.65).toFixed(2) + '"/><stop offset="100%" stop-color="' + acc.color + '" stop-opacity="0.04"/></radialGradient>' +
      '<radialGradient id="g-ins-' + uid + '" cx="50%" cy="50%" r="55%"><stop offset="0%" stop-color="' + ins.color + '" stop-opacity="' + (0.25 + ins.level * 0.68).toFixed(2) + '"/><stop offset="100%" stop-color="' + ins.color + '" stop-opacity="0.05"/></radialGradient>' +
      '<radialGradient id="g-nacc-' + uid + '" cx="50%" cy="50%" r="55%"><stop offset="0%" stop-color="' + nacc.color + '" stop-opacity="' + (0.30 + nacc.level * 0.68).toFixed(2) + '"/><stop offset="100%" stop-color="' + nacc.color + '" stop-opacity="0.04"/></radialGradient>' +
      '<radialGradient id="g-vta-' + uid + '" cx="50%" cy="50%" r="55%"><stop offset="0%" stop-color="' + vta.color + '" stop-opacity="' + (0.30 + vta.level * 0.68).toFixed(2) + '"/><stop offset="100%" stop-color="' + vta.color + '" stop-opacity="0.04"/></radialGradient>' +
      '<radialGradient id="g-amyg-' + uid + '" cx="50%" cy="50%" r="55%"><stop offset="0%" stop-color="' + amyg.color + '" stop-opacity="' + (0.25 + amyg.level * 0.65).toFixed(2) + '"/><stop offset="100%" stop-color="' + amyg.color + '" stop-opacity="0.04"/></radialGradient>' +
      '<filter id="glow-' + uid + '" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      "</defs>" +

      /* Anatomical reference grid lines */
      '<g class="bp-grid" opacity="0.16">' +
      '<line x1="24" y1="168" x2="396" y2="168" stroke="currentColor" stroke-dasharray="3 5" stroke-width="0.75"/>' +
      '<line x1="205" y1="24" x2="205" y2="306" stroke="currentColor" stroke-dasharray="3 5" stroke-width="0.75"/>' +
      '<text x="30" y="162" fill="currentColor" font-size="9" letter-spacing="1.2">前（额叶）</text>' +
      '<text x="342" y="162" fill="currentColor" font-size="9" letter-spacing="1.2">后（枕叶）</text>' +
      "</g>" +

      /* Outer Cerebral Cortex Silhouette (Medial Sagittal View) */
      '<path class="bp-cortex-fill" d="M 68 182 C 50 156, 54 102, 86 72 C 122 38, 184 26, 248 34 C 312 42, 358 78, 366 128 C 372 164, 354 198, 326 212 C 306 220, 286 218, 268 210 C 254 218, 236 224, 214 222 C 186 220, 162 214, 144 206 C 118 206, 86 204, 68 182 Z"/>' +

      /* Subtle Gyri & Sulci Anatomical Folding Lines */
      '<g class="bp-sulci" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" opacity="0.24">' +
      '<path d="M 118 68 C 134 86, 128 110, 108 118"/>' +
      '<path d="M 176 44 C 182 68, 174 88, 162 98"/>' +
      '<path d="M 234 42 C 238 68, 224 94, 208 104"/>' +
      '<path d="M 294 58 C 282 82, 266 100, 250 110"/>' +
      '<path d="M 338 106 C 316 118, 294 128, 276 144"/>' +
      '<path d="M 332 168 C 308 172, 288 168, 272 162"/>' +
      "</g>" +

      /* Cerebellum (Posterior Fossa) with Arbor Vitae Lines */
      '<path class="bp-cerebellum" d="M 262 214 C 292 204, 336 212, 344 242 C 350 266, 324 288, 292 284 C 266 280, 252 260, 252 238 Z"/>' +
      '<path d="M 266 244 C 286 238, 314 238, 334 246 M 272 258 C 292 254, 314 256, 328 264 M 278 228 C 296 226, 316 228, 332 234" fill="none" stroke="currentColor" stroke-width="0.9" opacity="0.28"/>' +

      /* Brainstem (Midbrain -> Pons -> Medulla) */
      '<path class="bp-stem" d="M 214 202 C 228 198, 246 204, 252 218 C 258 238, 254 276, 258 312 L 222 312 C 222 282, 214 260, 206 246 C 198 232, 202 210, 214 202 Z"/>' +

      /* Corpus Callosum (Internal White Matter Arch) */
      '<path class="bp-callosum" d="M 136 146 C 138 112, 184 96, 242 104 C 272 108, 286 122, 280 134 C 274 144, 254 134, 232 130 C 192 124, 158 134, 152 154 C 148 164, 134 162, 136 146 Z"/>' +

      /* ===== CLICKABLE ANATOMICAL REGIONS ===== */

      /* 1. Prefrontal Cortex (PFC / vmPFC) */
      '<g class="bp-region' + (pfc.active ? " is-active" : "") + '" data-region="pfc" tabindex="0" role="button" aria-label="前额叶皮层 PFC">' +
      '<path d="M 68 182 C 52 154, 56 104, 88 74 C 106 58, 126 52, 136 62 C 142 88, 132 128, 126 156 C 122 178, 118 194, 106 198 C 88 198, 76 192, 68 182 Z" fill="url(#g-pfc-' + uid + ')" stroke="' + pfc.color + '" stroke-width="' + (pfc.active ? "2.2" : "1.1") + '" opacity="' + (0.48 + pfc.level * 0.52).toFixed(2) + '"/>' +
      '<circle cx="96" cy="128" r="' + (pfc.active ? "6.5" : "4.5") + '" fill="' + pfc.color + '" filter="url(#glow-' + uid + ')"/>' +
      "</g>" +

      /* 2. Anterior Cingulate Cortex (ACC — arching directly above Corpus Callosum) */
      '<g class="bp-region' + (acc.active ? " is-active" : "") + '" data-region="acc" tabindex="0" role="button" aria-label="前扣带回 ACC">' +
      '<path d="M 128 138 C 132 94, 180 74, 240 84 C 246 86, 244 100, 236 100 C 184 92, 144 106, 140 140 C 138 148, 128 146, 128 138 Z" fill="url(#g-acc-' + uid + ')" stroke="' + acc.color + '" stroke-width="' + (acc.active ? "2.2" : "1.1") + '" opacity="' + (0.44 + acc.level * 0.56).toFixed(2) + '"/>' +
      '<circle cx="176" cy="96" r="' + (acc.active ? "6" : "4.2") + '" fill="' + acc.color + '" filter="url(#glow-' + uid + ')"/>' +
      "</g>" +

      /* 3. Insula (Deep lateral projection — dashed anatomical depth indicator) */
      '<g class="bp-region' + (ins.active ? " is-active" : "") + '" data-region="insula" tabindex="0" role="button" aria-label="脑岛 Insula">' +
      '<ellipse cx="186" cy="152" rx="22" ry="15" transform="rotate(-14 186 152)" fill="url(#g-ins-' + uid + ')" stroke="' + ins.color + '" stroke-width="' + (ins.active ? "2.2" : "1.2") + '" stroke-dasharray="3 2" opacity="' + (0.42 + ins.level * 0.58).toFixed(2) + '"/>' +
      '<circle cx="186" cy="152" r="' + (ins.active ? "6" : "4.2") + '" fill="' + ins.color + '" filter="url(#glow-' + uid + ')"/>' +
      "</g>" +

      /* 4. Nucleus Accumbens / Ventral Striatum (NAcc) */
      '<g class="bp-region' + (nacc.active ? " is-active" : "") + '" data-region="nacc" tabindex="0" role="button" aria-label="伏隔核 NAcc">' +
      '<circle cx="152" cy="176" r="' + (13 + nacc.level * 5).toFixed(1) + '" fill="url(#g-nacc-' + uid + ')" stroke="' + nacc.color + '" stroke-width="' + (nacc.active ? "2.3" : "1.2") + '" opacity="' + (0.48 + nacc.level * 0.52).toFixed(2) + '"/>' +
      '<circle cx="152" cy="176" r="' + (nacc.active ? "6.2" : "4.5") + '" fill="' + nacc.color + '" filter="url(#glow-' + uid + ')"/>' +
      "</g>" +

      /* 5. Amygdala (Temporal-limbic emotional alarm) */
      '<g class="bp-region' + (amyg.active ? " is-active" : "") + '" data-region="amygdala" tabindex="0" role="button" aria-label="杏仁核 Amygdala">' +
      '<circle cx="186" cy="196" r="' + (10 + amyg.level * 4).toFixed(1) + '" fill="url(#g-amyg-' + uid + ')" stroke="' + amyg.color + '" stroke-width="' + (amyg.active ? "2.1" : "1.0") + '" opacity="' + (0.42 + amyg.level * 0.58).toFixed(2) + '"/>' +
      '<circle cx="186" cy="196" r="' + (amyg.active ? "5.2" : "3.8") + '" fill="' + amyg.color + '" filter="url(#glow-' + uid + ')"/>' +
      "</g>" +

      /* 6. Ventral Tegmental Area (VTA — Midbrain Dopamine Origin) */
      '<g class="bp-region' + (vta.active ? " is-active" : "") + '" data-region="vta" tabindex="0" role="button" aria-label="腹侧被盖区 VTA">' +
      '<circle cx="222" cy="214" r="' + (10 + vta.level * 4).toFixed(1) + '" fill="url(#g-vta-' + uid + ')" stroke="' + vta.color + '" stroke-width="' + (vta.active ? "2.2" : "1.1") + '" opacity="' + (0.48 + vta.level * 0.52).toFixed(2) + '"/>' +
      '<circle cx="222" cy="214" r="' + (vta.active ? "5.5" : "4") + '" fill="' + vta.color + '" filter="url(#glow-' + uid + ')"/>' +
      "</g>" +

      /* ===== ANIMATED NEURAL PATHWAYS ===== */

      /* Mesolimbic Dopamine Pathway: VTA -> NAcc -> PFC */
      '<path id="path-dopa-' + uid + '" class="bp-tract-dopa" d="M 222 214 C 198 206, 174 192, 152 176 C 132 162, 114 146, 98 132" fill="none" stroke="#ff5c44" stroke-width="2.2" stroke-dasharray="5 4" opacity="' + dopaOp.toFixed(2) + '" style="animation-duration:' + dopaSpeed.toFixed(2) + 's"/>' +

      /* Prefrontal / ACC Top-Down Inhibitory Brake: PFC & ACC -> NAcc */
      '<path class="bp-tract-brake' + (brakeBroken ? " is-broken" : "") + '" d="M 102 134 C 118 148, 134 162, 148 173 M 176 98 C 166 124, 158 150, 153 171" fill="none" stroke="#6cc4ff" stroke-width="' + (brakeBroken ? "1.2" : "2.1") + '" stroke-dasharray="' + (brakeBroken ? "2 6" : "4 3") + '" opacity="' + brakeOp.toFixed(2) + '"/>' +

      /* ===== CLEAN ANATOMICAL CALLOUT LABELS (ZERO OVERLAP) ===== */
      '<g class="bp-labels">' +
      /* PFC */
      '<line x1="88" y1="118" x2="36" y2="74" stroke="' + pfc.color + '" stroke-width="0.9" opacity="0.72"/>' +
      '<text x="12" y="64" fill="' + (pfc.active ? "#fff" : pfc.color) + '" font-size="11" font-weight="' + (pfc.active ? "700" : "600") + '">前额叶 PFC</text>' +
      '<text x="12" y="77" fill="currentColor" font-size="9" opacity="0.72">理性刹车</text>' +

      /* ACC */
      '<line x1="176" y1="90" x2="188" y2="22" stroke="' + acc.color + '" stroke-width="0.9" opacity="0.72"/>' +
      '<text x="194" y="19" fill="' + (acc.active ? "#fff" : acc.color) + '" font-size="11" font-weight="' + (acc.active ? "700" : "600") + '">前扣带回 ACC</text>' +
      '<text x="194" y="31" fill="currentColor" font-size="9" opacity="0.76">止损监测</text>' +

      /* Insula */
      '<line x1="202" y1="146" x2="324" y2="96" stroke="' + ins.color + '" stroke-width="0.9" opacity="0.72"/>' +
      '<text x="328" y="94" fill="' + (ins.active ? "#fff" : ins.color) + '" font-size="11" font-weight="' + (ins.active ? "700" : "600") + '">脑岛 Insula</text>' +
      '<text x="328" y="106" fill="currentColor" font-size="9" opacity="0.76">支付痛感</text>' +

      /* NAcc */
      '<line x1="140" y1="184" x2="72" y2="246" stroke="' + nacc.color + '" stroke-width="0.9" opacity="0.72"/>' +
      '<text x="12" y="248" fill="' + (nacc.active ? "#fff" : nacc.color) + '" font-size="11" font-weight="' + (nacc.active ? "700" : "600") + '">伏隔核 NAcc</text>' +
      '<text x="12" y="260" fill="currentColor" font-size="9" opacity="0.72">奖赏与渴望</text>' +

      /* Amygdala */
      '<line x1="184" y1="204" x2="146" y2="286" stroke="' + amyg.color + '" stroke-width="0.9" opacity="0.72"/>' +
      '<text x="92" y="298" fill="' + (amyg.active ? "#fff" : amyg.color) + '" font-size="11" font-weight="' + (amyg.active ? "700" : "600") + '">杏仁核</text>' +
      '<text x="92" y="310" fill="currentColor" font-size="9" opacity="0.72">焦虑应激</text>' +

      /* VTA */
      '<line x1="230" y1="218" x2="314" y2="296" stroke="' + vta.color + '" stroke-width="0.9" opacity="0.72"/>' +
      '<text x="318" y="298" fill="' + (vta.active ? "#fff" : vta.color) + '" font-size="11" font-weight="' + (vta.active ? "700" : "600") + '">中脑 VTA</text>' +
      '<text x="318" y="310" fill="currentColor" font-size="9" opacity="0.72">多巴胺源头</text>' +
      "</g>" +
      "</svg>" +
      '<div class="bp-svg-legend">' +
      '<span><i class="bp-dot dopa"></i>多巴胺驱动通路</span>' +
      '<span><i class="bp-dot brake"></i>前额叶抑制刹车</span>' +
      '<span class="bp-click-hint">点击任意脑区切到对应课件</span>' +
      "</div>" +
      "</div>"
    );
  }

  /* =====================================================================
   * LAB 1 (EP02): 热冷共情鸿沟 × 四人责任分散 · 交互大脑解剖课件
   * ===================================================================== */
  function mountEp02BrainLab(root) {
    var state = {
      slide: 0,
      heat: 18, // 0..100 emotional arousal / losing stress
      lockMode: "bookie", // 'bookie' | 'bank'
      gates: [true, true, true, true], // 4 advisors blocked by 1 interpreter
    };

    var REGION_TO_SLIDE = { pfc: 0, nacc: 0, vta: 0, acc: 1, insula: 1, amygdala: 0 };

    function render() {
      var h = state.heat / 100;
      var pfcLv = Math.max(0.14, 0.92 - h * 0.76);
      var dopaLv = Math.min(0.98, 0.22 + h * 0.76);
      var amygLv = Math.min(0.94, 0.20 + h * 0.72);
      var accLv = state.slide === 1 ? (state.lockMode === "bank" ? 0.88 : 0.24) : Math.max(0.18, 0.85 - h * 0.65);

      var brainCfg = {
        modeBadge: state.slide === 0
          ? (state.heat < 35 ? "当前状态：冷状态（3 月 10 日发短信前）" : state.heat < 70 ? "当前状态：升温期（连输追损启动）" : "当前状态：热状态（前额叶刹车掉线）")
          : state.slide === 1
          ? (state.lockMode === "bank" ? "外部硬锁生效 · 无需靠热状态自律" : "把钥匙交回庄家 · 热状态一秒撕毁")
          : "责任分散 · 四道外部防线全部经单点过滤",
        dopaSpeed: Math.max(0.55, 3.0 - dopaLv * 2.3),
        dopaOpacity: 0.35 + dopaLv * 0.62,
        brakeOpacity: 0.20 + pfcLv * 0.75,
        brakeBroken: pfcLv < 0.42,
        regions: {
          pfc:      { level: pfcLv,  color: pfcLv > 0.5 ? "#69c2ff" : "#5a7691", active: state.slide === 0 || state.slide === 1 },
          acc:      { level: accLv,  color: accLv > 0.5 ? "#69c2ff" : "#879bb0", active: state.slide === 1 },
          insula:   { level: 0.32,   color: "#9aa8ba", active: false },
          nacc:     { level: dopaLv, color: "#ff5a43", active: state.slide === 0 },
          vta:      { level: dopaLv, color: "#ff8847", active: state.slide === 0 },
          amygdala: { level: amygLv, color: "#e85d75", active: state.slide === 0 && state.heat >= 55 },
        },
      };

      var slideHtml = "";
      if (state.slide === 0) {
        var pfcPct = Math.round(pfcLv * 100);
        var urgePct = Math.round(dopaLv * 100);
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 01 / 03 · 机制演示</div>' +
          '<h4 class="bp-slide-title">热冷共情鸿沟：为什么清醒时的自己算不准上头后的自己？</h4>' +
          '<p class="bp-slide-text">2022 年 3 月 10 日，水原在冷静状态下发短信求庄家把周额度从 30 万美元砍到 10 万美元，承认“30 万我会太乱来”。拖动下方滑块，观察情绪升温如何把方向盘从<strong>前额叶（PFC）</strong>抢交给<strong>伏隔核（NAcc）</strong>：</p>' +
          '<div class="bp-ctrl-box">' +
          '  <label class="bp-slider-row"><span>当下状态压力 / 追损热度</span><strong>' + state.heat + '%</strong></label>' +
          '  <input type="range" min="0" max="100" value="' + state.heat + '" data-ep02-heat class="bp-range">' +
          '  <div class="bp-meters">' +
          '    <div class="bp-meter"><span>前额叶理性控制（PFC）</span><b>' + pfcPct + '%</b><div class="bp-bar"><i class="is-cool" style="width:' + pfcPct + '%"></i></div></div>' +
          '    <div class="bp-meter"><span>边缘追损冲动（VTA→NAcc）</span><b>' + urgePct + '%</b><div class="bp-bar"><i class="is-hot" style="width:' + urgePct + '%"></i></div></div>' +
          '  </div>' +
          '</div>' +
          '<div class="bp-cite">Loewenstein (2005), <em>Health Psychology</em> · Hot-Cold Empathy Gap</div>';
      } else if (state.slide === 1) {
        var isBank = state.lockMode === "bank";
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 02 / 03 · 锁笼子对照</div>' +
          '<h4 class="bp-slide-title">同一句“帮我限额”，钥匙交给谁决定结局</h4>' +
          '<p class="bp-slide-text">大脑在冷状态下知道要给自己上锁，但能否真正拦住热状态的自己，完全取决于锁扣有没有焊在外部硬规则里。</p>' +
          '<div class="bp-toggle-row">' +
          '  <button type="button" class="bp-chip' + (!isBank ? " is-on" : "") + '" data-ep02-lock="bookie">把钥匙交给庄家（本案实况）</button>' +
          '  <button type="button" class="bp-chip' + (isBank ? " is-on" : "") + '" data-ep02-lock="bank">银行端本人直连硬限额</button>' +
          '</div>' +
          '<div class="bp-callout ' + (isBank ? "is-safe" : "is-danger") + '">' +
          (isBank
            ? '<strong>物理隔离生效：</strong>即便深夜热状态下冲动飙升，账户绑定在资金本人手机上、单笔转账需要本人回拨核验，前额叶离线也无法划走 5848 账户里的一分钱。'
            : '<strong>防线一秒击穿：</strong>庄家靠水原持续下注赚钱。只要水原在热状态下发一句“再加一次”，庄家当天就回“办好了 ✓”，3 月 10 日的 10 万美元封顶形同虚设。') +
          '</div>' +
          '<div class="bp-cite">案卷实况 · 调查员宣誓书第 11–12 页（2022 年 3 月 10 日短信）</div>';
      } else {
        var names = ["首席经纪人（CAA）", "专业记账员", "投资理财顾问", "税务会计师"];
        var openCount = state.gates.filter(function (v) { return !v; }).length;
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 03 / 03 · 群体心理与黑箱</div>' +
          '<h4 class="bp-slide-title">责任分散：为什么四位顶级专业顾问都没看见 5848？</h4>' +
          '<p class="bp-slide-text">点击下方按钮，切换每位顾问是“只经水原转话”还是“直接和大谷核对银行原单”：</p>' +
          '<div class="bp-gate-grid">' +
          names.map(function (nm, idx) {
            var blocked = state.gates[idx];
            return '<button type="button" class="bp-gate-btn' + (blocked ? " is-blocked" : " is-direct") + '" data-ep02-gate="' + idx + '"><span>' + nm + '</span><em>' + (blocked ? "仅经水原传话" : "已直连本人对账") + "</em></button>";
          }).join("") +
          '</div>' +
          '<div class="bp-callout ' + (openCount > 0 ? "is-safe" : "is-danger") + '">' +
          (openCount === 0
            ? '<strong>独立校验通道 = 0 条：</strong>四位专家都在旁边，却默认“别人应该核过了”，再加上水原一句“那是私人账户”，四重防线退化成零。'
            : '<strong>已打通 ' + openCount + ' 条直连核验通道：</strong>只要任意一位专业顾问绕开中间人直接核对一次账户清单，2021 年 11 月第一笔 40,010 美元扣款就会暴露。') +
          '</div>' +
          '<div class="bp-cite">Darley &amp; Latané (1968), <em>JPSP</em> · 旁观者责任分散 × 宣誓书第 24–31 页</div>';
      }

      root.innerHTML =
        '<div class="bp-shell">' +
        '  <div class="bp-head">' +
        '    <div><span class="bp-badge">大脑解剖课件 · 可互动</span><h3 class="bp-title">从清醒限额到四重失守：热冷共情鸿沟演示台</h3></div>' +
        '    <div class="bp-dots">' + [0, 1, 2].map(function (i) {
          return '<button type="button" class="bp-dot-btn' + (i === state.slide ? " is-cur" : "") + '" data-bp-go="' + i + '" aria-label="第 ' + (i + 1) + ' 页"></button>';
        }).join("") + "</div>" +
        '  </div>' +
        '  <div class="bp-grid-2">' +
        buildBrainSVG("ep02", brainCfg) +
        '    <div class="bp-slide-pane">' +
        '      <div class="bp-slide-card">' + slideHtml + "</div>" +
        '      <div class="bp-nav-row">' +
        '        <button type="button" class="bp-nav-btn" data-bp-prev ' + (state.slide === 0 ? "disabled" : "") + '>← 上一页</button>' +
        '        <span class="bp-page-num">第 ' + (state.slide + 1) + ' / 3 页</span>' +
        '        <button type="button" class="bp-nav-btn is-primary" data-bp-next ' + (state.slide === 2 ? "disabled" : "") + '>下一页 →</button>' +
        '      </div>' +
        '    </div>' +
        '  </div>' +
        '</div>';

      bindCommon(root, 3, REGION_TO_SLIDE, state, render);
      var heatEl = root.querySelector("[data-ep02-heat]");
      if (heatEl) heatEl.addEventListener("input", function () { state.heat = Number(this.value); render(); });
      root.querySelectorAll("[data-ep02-lock]").forEach(function (b) {
        b.addEventListener("click", function () { state.lockMode = b.getAttribute("data-ep02-lock"); render(); });
      });
      root.querySelectorAll("[data-ep02-gate]").forEach(function (b) {
        b.addEventListener("click", function () {
          var idx = Number(b.getAttribute("data-ep02-gate"));
          state.gates[idx] = !state.gates[idx];
          render();
        });
      });
    }
    render();
  }

  /* =====================================================================
   * LAB 2 (EP03): 赌博成瘾四大核心神经机制 · 5 页交互大脑解剖课件
   * ===================================================================== */
  function mountEp03BrainLab(root) {
    var state = {
      slide: 0,
      payMode: "bump",     // 'cash' | 'bump'
      winProb: 50,         // 0..100
      betCount: 19000,     // 10..19000
      chaseMode: "chase",  // 'stop' | 'chase'
    };

    var REGION_TO_SLIDE = { insula: 0, vta: 1, nacc: 2, acc: 3, pfc: 3, amygdala: 4 };

    function render() {
      var insLv = 0.25, vtaLv = 0.45, naccLv = 0.55, accLv = 0.45, pfcLv = 0.45, amygLv = 0.35;
      var dopaSpeed = 1.6, dopaOp = 0.78, brakeOp = 0.65, brakeBroken = false;
      var badge = "";
      var activeMap = {};

      if (state.slide === 0) {
        var isCash = state.payMode === "cash";
        insLv = isCash ? 0.96 : 0.12;
        naccLv = isCash ? 0.38 : 0.84;
        pfcLv = isCash ? 0.80 : 0.34;
        brakeOp = isCash ? 0.85 : 0.32;
        brakeBroken = !isCash;
        dopaSpeed = isCash ? 2.5 : 1.05;
        badge = isCash ? "掏真现金：脑岛痛觉红灯亮起" : "电话喊 bump：脑岛几乎熄灭";
        activeMap = { insula: true, nacc: !isCash };
      } else if (state.slide === 1) {
        // Fiorillo 2003 inverted-U uncertainty curve: peaks at 50%
        var p = state.winProb / 100;
        var unc = 4 * p * (1 - p); // 0 at 0% & 100%, 1.0 at 50%
        vtaLv = 0.20 + unc * 0.80;
        naccLv = 0.24 + unc * 0.74;
        dopaSpeed = Math.max(0.42, 2.9 - unc * 2.45);
        dopaOp = 0.30 + unc * 0.70;
        badge = "胜率 " + state.winProb + "% · 悬念放电强度 " + Math.round(unc * 100) + "%";
        activeMap = { vta: true, nacc: true };
      } else if (state.slide === 2) {
        var ratio = Math.log10(Math.max(10, state.betCount)) / Math.log10(19000); // ~0.23..1.0
        naccLv = 0.30 + ratio * 0.68;
        vtaLv = 0.35 + ratio * 0.58;
        pfcLv = Math.max(0.18, 0.85 - ratio * 0.62);
        dopaSpeed = Math.max(0.55, 2.6 - ratio * 2.0);
        brakeBroken = ratio > 0.68;
        badge = "累计 " + state.betCount.toLocaleString("en-US") + " 笔 · 渴望与快感已彻底劈叉";
        activeMap = { nacc: true, vta: true };
      } else if (state.slide === 3) {
        var isChase = state.chaseMode === "chase";
        accLv = isChase ? 0.14 : 0.94;
        pfcLv = isChase ? 0.16 : 0.88;
        naccLv = isChase ? 0.96 : 0.30;
        amygLv = isChase ? 0.86 : 0.25;
        brakeOp = isChase ? 0.18 : 0.92;
        brakeBroken = isChase;
        dopaSpeed = isChase ? 0.48 : 2.6;
        badge = isChase ? "连输追损（last last last）：ACC 刹车失灵" : "正常止损：ACC 冲突监测灯亮起";
        activeMap = { acc: true, pfc: true, nacc: isChase };
      } else {
        insLv = 0.14; vtaLv = 0.92; naccLv = 0.95; accLv = 0.18; pfcLv = 0.20; amygLv = 0.78;
        dopaSpeed = 0.6; dopaOp = 0.95; brakeOp = 0.22; brakeBroken = true;
        badge = "全回路总览：四条神经机制叠加驱动 19,000 次下注";
        activeMap = { insula: true, vta: true, nacc: true, acc: true };
      }

      var brainCfg = {
        modeBadge: badge,
        dopaSpeed: dopaSpeed,
        dopaOpacity: dopaOp,
        brakeOpacity: brakeOp,
        brakeBroken: brakeBroken,
        regions: {
          pfc:      { level: pfcLv,  color: pfcLv > 0.5 ? "#69c2ff" : "#5a728a", active: !!activeMap.pfc },
          acc:      { level: accLv,  color: accLv > 0.5 ? "#57d1c9" : "#708599", active: !!activeMap.acc },
          insula:   { level: insLv,  color: insLv > 0.5 ? "#ff9f43" : "#64748b", active: !!activeMap.insula },
          nacc:     { level: naccLv, color: "#ff4d3d", active: !!activeMap.nacc },
          vta:      { level: vtaLv,  color: "#ff8c42", active: !!activeMap.vta },
          amygdala: { level: amygLv, color: "#e85d75", active: !!activeMap.amygdala },
        },
      };

      var slideHtml = "";
      if (state.slide === 0) {
        var cash = state.payMode === "cash";
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 01 / 05 · 支付痛感消音</div>' +
          '<h4 class="bp-slide-title">为什么电话里说一句“bump”，比掏现金容易一百倍？</h4>' +
          '<p class="bp-slide-text">fMRI 扫描发现：当你亲手交出真钞时，大脑深处的<strong>脑岛（Insula）</strong>会像碰到烫锅一样亮起痛觉预警；但“赊账额度”把付款推迟到周一，直接给脑岛打了麻药。</p>' +
          '<div class="bp-toggle-row">' +
          '  <button type="button" class="bp-chip' + (cash ? " is-on" : "") + '" data-ep03-pay="cash">桌边数出 50 万美元真钞</button>' +
          '  <button type="button" class="bp-chip' + (!cash ? " is-on" : "") + '" data-ep03-pay="bump">发一条短信喊庄家 bump</button>' +
          '</div>' +
          '<div class="bp-meters">' +
          '  <div class="bp-meter"><span>脑岛支付痛感（Insula）</span><b>' + (cash ? "94% 剧痛警报" : "12% 几乎无感") + '</b><div class="bp-bar"><i class="' + (cash ? "is-warn" : "is-muted") + '" style="width:' + (cash ? 94 : 12) + '%"></i></div></div>' +
          '  <div class="bp-meter"><span>单笔越界下注阻力</span><b>' + (cash ? "极高（肉眼看见钱离手）" : "极低（只剩屏幕数字）") + '</b><div class="bp-bar"><i class="' + (cash ? "is-cool" : "is-hot") + '" style="width:' + (cash ? 88 : 16) + '%"></i></div></div>' +
          '</div>' +
          '<div class="bp-cite">Knutson et al. (2007), <em>Neuron</em> · Neural Predictors of Purchases (PMID 17196537)</div>';
      } else if (state.slide === 1) {
        var prob = state.winProb;
        var uncPct = Math.round(4 * (prob / 100) * (1 - prob / 100) * 100);
        // Build live inverted-U mini SVG chart
        var pts = [];
        for (var x = 0; x <= 100; x += 5) {
          var px = 16 + x * 2.28;
          var py = 74 - (4 * (x / 100) * (1 - x / 100)) * 56;
          pts.push(px.toFixed(1) + "," + py.toFixed(1));
        }
        var curX = (16 + prob * 2.28).toFixed(1);
        var curY = (74 - (uncPct / 100) * 56).toFixed(1);
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 02 / 05 · 悬念倒 U 曲线</div>' +
          '<h4 class="bp-slide-title">大脑最上瘾的不是稳赢，而是“50% 可能赢、50% 可能输”</h4>' +
          '<p class="bp-slide-text">拖动胜率滑块看 <strong>VTA → NAcc</strong> 多巴胺持续放电变化：体育滚球盘天生把胜率压在 50% 附近，恰好卡在人类多巴胺分泌的最高峰。</p>' +
          '<div class="bp-ctrl-box">' +
          '  <label class="bp-slider-row"><span>当前比赛盘口胜率</span><strong>' + prob + '%（悬念放电 ' + uncPct + '%）</strong></label>' +
          '  <input type="range" min="0" max="100" step="5" value="' + prob + '" data-ep03-prob class="bp-range">' +
          '  <svg class="bp-mini-chart" viewBox="0 0 260 90" aria-hidden="true">' +
          '    <line x1="16" y1="74" x2="244" y2="74" stroke="currentColor" opacity="0.25"/>' +
          '    <line x1="130" y1="14" x2="130" y2="74" stroke="#ff6752" stroke-dasharray="3 3" opacity="0.5"/>' +
          '    <polyline fill="none" stroke="#ff6752" stroke-width="2.4" points="' + pts.join(" ") + '"/>' +
          '    <circle cx="' + curX + '" cy="' + curY + '" r="5" fill="#ffd07b" stroke="#ff3b2f" stroke-width="2"/>' +
          '    <text x="16" y="86" fill="currentColor" font-size="9" opacity="0.65">0% 必输</text>' +
          '    <text x="108" y="86" fill="#ff7864" font-size="9" font-weight="700">50% 峰值</text>' +
          '    <text x="208" y="86" fill="currentColor" font-size="9" opacity="0.65">100% 稳赢</text>' +
          '  </svg>' +
          '</div>' +
          '<div class="bp-cite">Fiorillo, Tobler &amp; Schultz (2003), <em>Science</em> · 离散多巴胺不确定性信号 (PMID 12649484)</div>';
      } else if (state.slide === 2) {
        var logR = (Math.log10(Math.max(10, state.betCount)) - 1) / (Math.log10(19000) - 1); // 0..1
        var wantPct = Math.round(28 + logR * 69);
        var likePct = Math.round(78 - logR * 62);
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 03 / 05 · 激励敏化剪刀差</div>' +
          '<h4 class="bp-slide-title">渴望（Wanting）越来越疯，快感（Liking）却跌成一条直线</h4>' +
          '<p class="bp-slide-text">拖动累计下注次数，看 35966 账号从第 10 笔走到第 19,000 笔时，两条神经曲线如何彻底劈叉：</p>' +
          '<div class="bp-ctrl-box">' +
          '  <label class="bp-slider-row"><span>累计下注笔数</span><strong>' + state.betCount.toLocaleString("en-US") + ' 笔</strong></label>' +
          '  <input type="range" min="10" max="19000" step="100" value="' + state.betCount + '" data-ep03-bets class="bp-range">' +
          '  <div class="bp-meters">' +
          '    <div class="bp-meter"><span>神经“想要”冲动（Wanting · 伏隔核敏化）</span><b>' + wantPct + '%</b><div class="bp-bar"><i class="is-hot" style="width:' + wantPct + '%"></i></div></div>' +
          '    <div class="bp-meter"><span>主观“开心”愉悦（Liking · 快感耗竭）</span><b>' + likePct + '%</b><div class="bp-bar"><i class="is-cool" style="width:' + likePct + '%"></i></div></div>' +
          '  </div>' +
          '</div>' +
          '<div class="bp-cite">Robinson &amp; Berridge (2008), <em>Phil. Trans. R. Soc. B</em> · Incentive-Sensitization Theory (PMID 18640920)</div>';
      } else if (state.slide === 3) {
        var chase = state.chaseMode === "chase";
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 04 / 05 · 连输追损失灵</div>' +
          '<h4 class="bp-slide-title">为什么连输三天，反而发出“最后、最后、最后一次”？</h4>' +
          '<p class="bp-slide-text">2023 年 6 月 22–24 日，水原 48 小时连讨三次加额。脑成像实验表明：选择“认赔离场”高度依赖<strong>前扣带回（ACC）与前额叶</strong>发出刹车信号；决定“翻本追损”时，这两块区域明显变暗。</p>' +
          '<div class="bp-toggle-row">' +
          '  <button type="button" class="bp-chip' + (!chase ? " is-on" : "") + '" data-ep03-chase="stop">正常止损离场</button>' +
          '  <button type="button" class="bp-chip' + (chase ? " is-on" : "") + '" data-ep03-chase="chase">6 月 24 日追损红眼模式</button>' +
          '</div>' +
          '<div class="bp-callout ' + (chase ? "is-danger" : "is-safe") + '">' +
          (chase
            ? '<strong>ACC 刹车灯熄灭：</strong>眼前每多亏一笔，“把亏的赢回来”反而盖过了理智算账，赢回 47,260 美元也没有拿去填大谷的 5848 坑，而是隔天继续加码。'
            : '<strong>ACC 正常报警：</strong>前扣带回捕捉到“继续下注会扩大不可承受损失”的冲突信号，协同前额叶终止下注动作。') +
          '</div>' +
          '<div class="bp-cite">Campbell-Meiklejohn et al. (2008), <em>Biological Psychiatry</em> · Neural Correlates of Loss-Chasing (PMID 17662257)</div>';
      } else {
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 05 / 05 · 全章课件总表</div>' +
          '<h4 class="bp-slide-title">一页看懂：35966 账号 19,000 笔下注背后的四块脑区</h4>' +
          '<div class="bp-table">' +
          '  <div class="bp-trow"><b>脑岛 Insula</b><span>赊账 bump 消掉掏钱痛感 → 单笔最高滚到 16 万美元</span></div>' +
          '  <div class="bp-trow"><b>中脑 VTA</b><span>滚球 50% 悬念卡死多巴胺峰值 → 日均下注 25 次停不下来</span></div>' +
          '  <div class="bp-trow"><b>伏隔核 NAcc</b><span>渴望狂飙而快感归零 → 嘴上喊“内心几乎死了”手还在点</span></div>' +
          '  <div class="bp-trow"><b>前扣带回 ACC</b><span>连输追损时刹车变弱 → 三天连发“最后、最后、最后一次”</span></div>' +
          '</div>' +
          '<div class="bp-cite">综合对照 · 宣誓书第 11–17 页 × 四篇神经科学原典</div>';
      }

      root.innerHTML =
        '<div class="bp-shell">' +
        '  <div class="bp-head">' +
        '    <div><span class="bp-badge">大脑解剖课件 · 5 页互动精讲</span><h3 class="bp-title">赊账下注时，大脑里亮起和熄灭的四块区域</h3></div>' +
        '    <div class="bp-dots">' + [0, 1, 2, 3, 4].map(function (i) {
          return '<button type="button" class="bp-dot-btn' + (i === state.slide ? " is-cur" : "") + '" data-bp-go="' + i + '" aria-label="第 ' + (i + 1) + ' 页"></button>';
        }).join("") + "</div>" +
        '  </div>' +
        '  <div class="bp-grid-2">' +
        buildBrainSVG("ep03", brainCfg) +
        '    <div class="bp-slide-pane">' +
        '      <div class="bp-slide-card">' + slideHtml + "</div>" +
        '      <div class="bp-nav-row">' +
        '        <button type="button" class="bp-nav-btn" data-bp-prev ' + (state.slide === 0 ? "disabled" : "") + '>← 上一页</button>' +
        '        <span class="bp-page-num">第 ' + (state.slide + 1) + ' / 5 页</span>' +
        '        <button type="button" class="bp-nav-btn is-primary" data-bp-next ' + (state.slide === 4 ? "disabled" : "") + '>下一页 →</button>' +
        '      </div>' +
        '    </div>' +
        '  </div>' +
        '</div>';

      bindCommon(root, 5, REGION_TO_SLIDE, state, render);
      root.querySelectorAll("[data-ep03-pay]").forEach(function (b) {
        b.addEventListener("click", function () { state.payMode = b.getAttribute("data-ep03-pay"); render(); });
      });
      var probEl = root.querySelector("[data-ep03-prob]");
      if (probEl) probEl.addEventListener("input", function () { state.winProb = Number(this.value); render(); });
      var betsEl = root.querySelector("[data-ep03-bets]");
      if (betsEl) betsEl.addEventListener("input", function () { state.betCount = Number(this.value); render(); });
      root.querySelectorAll("[data-ep03-chase]").forEach(function (b) {
        b.addEventListener("click", function () { state.chaseMode = b.getAttribute("data-ep03-chase"); render(); });
      });
    }
    render();
  }

  /* =====================================================================
   * LAB 3 (EP07): 成瘾大脑重塑 × 联邦量刑指南 25 级推演 · 4 页交互课件
   * ===================================================================== */
  function mountEp07BrainLab(root) {
    var state = {
      slide: 0,
      brainState: "addicted", // 'healthy' | 'addicted'
      cycleStep: 1,           // 0..3 Pathway 2 loop
      agonistOn: true,        // Parkinson's D2/D3 switch
      // U.S.S.G. Level 25 calculator toggles
      uLoss: true,            // +20 ($9.5M - $25M)
      uInst: true,            // +2 (>$1M gross receipts from financial institution)
      uGroup: true,           // +1 multiple counts
      uPlea: true,            // -3 acceptance of responsibility
      uZero: true,            // -2 zero-point offender
    };

    var REGION_TO_SLIDE = { nacc: 0, pfc: 0, amygdala: 1, vta: 2, acc: 3, insula: 0 };

    function render() {
      var isAdd = state.brainState === "addicted";
      var pfcLv = 0.35, accLv = 0.35, insLv = 0.25, naccLv = 0.45, vtaLv = 0.55, amygLv = 0.45;
      var dopaSpeed = 1.6, dopaOp = 0.72, brakeOp = 0.55, brakeBroken = false;
      var badge = "", activeMap = {};

      if (state.slide === 0) {
        naccLv = isAdd ? 0.22 : 0.86; // Reuter 2005: blunted ventral striatum response!
        pfcLv = isAdd ? 0.26 : 0.88;
        brakeOp = isAdd ? 0.28 : 0.86;
        brakeBroken = isAdd;
        dopaSpeed = isAdd ? 2.8 : 1.5;
        badge = isAdd ? "重度赌博重塑态：腹侧纹状体奖赏明显钝化" : "健康大脑基线：普通日常奖励即可激活纹状体";
        activeMap = { nacc: true, pfc: true };
      } else if (state.slide === 1) {
        amygLv = state.cycleStep === 1 || state.cycleStep === 3 ? 0.96 : 0.52;
        naccLv = state.cycleStep === 2 ? 0.92 : 0.38;
        pfcLv = 0.26;
        brakeBroken = true;
        dopaSpeed = state.cycleStep === 2 ? 0.55 : 1.9;
        badge = "情绪逃避路径（Pathway 2）：赌博变成焦虑止痛药";
        activeMap = { amygdala: true, nacc: state.cycleStep === 2 };
      } else if (state.slide === 2) {
        var on = state.agonistOn;
        vtaLv = on ? 0.96 : 0.34;
        naccLv = on ? 0.94 : 0.36;
        pfcLv = on ? 0.30 : 0.82;
        dopaSpeed = on ? 0.45 : 2.6;
        dopaOp = on ? 0.96 : 0.38;
        brakeBroken = on;
        badge = on ? "D2/D3 受体激动剂激活：无赌史患者突发强迫赌博" : "停用药物基线：强迫冲动随之回落";
        activeMap = { vta: true, nacc: true };
      } else {
        pfcLv = 0.72; accLv = 0.78; naccLv = 0.62; vtaLv = 0.60;
        badge = "法庭账本：医学归因 vs 联邦量刑指南 25 级计算";
        activeMap = { pfc: true, acc: true };
      }

      var brainCfg = {
        modeBadge: badge,
        dopaSpeed: dopaSpeed,
        dopaOpacity: dopaOp,
        brakeOpacity: brakeOp,
        brakeBroken: brakeBroken,
        regions: {
          pfc:      { level: pfcLv,  color: pfcLv > 0.5 ? "#69c2ff" : "#5e758d", active: !!activeMap.pfc },
          acc:      { level: accLv,  color: accLv > 0.5 ? "#57d1c9" : "#6c8296", active: !!activeMap.acc },
          insula:   { level: insLv,  color: "#8ea0b5", active: false },
          nacc:     { level: naccLv, color: state.slide === 0 && isAdd ? "#8a5a52" : "#ff4d3d", active: !!activeMap.nacc },
          vta:      { level: vtaLv,  color: "#ff8c42", active: !!activeMap.vta },
          amygdala: { level: amygLv, color: "#f05675", active: !!activeMap.amygdala },
        },
      };

      var slideHtml = "";
      if (state.slide === 0) {
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 01 / 04 · 神经重塑机制</div>' +
          '<h4 class="bp-slide-title">奖赏钝化：为什么赢几千块已经拉不动大脑？</h4>' +
          '<p class="bp-slide-text">Reuter 等人（2005, <em>Nature Neuroscience</em>）发现：重度病态赌徒在面对常规赢钱刺激时，<strong>腹侧纹状体（NAcc）与腹内侧前额叶（vmPFC）</strong>的激活幅度反而显著低于健康人——他们不是天生太兴奋，而是被高额赌注把日常阈值磨钝了。</p>' +
          '<div class="bp-toggle-row">' +
          '  <button type="button" class="bp-chip' + (!isAdd ? " is-on" : "") + '" data-ep07-brain="healthy">健康大脑基线</button>' +
          '  <button type="button" class="bp-chip' + (isAdd ? " is-on" : "") + '" data-ep07-brain="addicted">长期重度赌博重塑</button>' +
          '</div>' +
          '<div class="bp-meters">' +
          '  <div class="bp-meter"><span>日常刺激下的纹状体反应</span><b>' + (isAdd ? "24% 严重钝化" : "86% 灵敏响应") + '</b><div class="bp-bar"><i class="' + (isAdd ? "is-muted" : "is-cool") + '" style="width:' + (isAdd ? 24 : 86) + '%"></i></div></div>' +
          '  <div class="bp-meter"><span>拉回“正常感觉”所需赌注</span><b>' + (isAdd ? "必须成倍加码（最高 16 万/笔）" : "极小娱乐刺激即满足") + '</b><div class="bp-bar"><i class="' + (isAdd ? "is-hot" : "is-cool") + '" style="width:' + (isAdd ? 94 : 18) + '%"></i></div></div>' +
          '</div>' +
          '<div class="bp-cite">Reuter et al. (2005), <em>Nature Neuroscience</em> (PMID 15643429)</div>';
      } else if (state.slide === 1) {
        var steps = [
          { t: "1. 长期孤立高压", d: "一年只休 4 天、24 小时随叫随到、背负高度不对称的依附焦虑。" },
          { t: "2. 杏仁核警报飙升", d: "持续的羞耻、孤独与抑郁情绪让杏仁核长期紧绷，急需情绪出口。" },
          { t: "3. 下注充当麻醉剂", d: "手机端几秒一局的滚球盘把注意力全部吸走，换来短暂的情绪麻痹。" },
          { t: "4. 巨亏反噬羞耻", d: "账面亏空炸裂，焦虑更猛烈，只能回第 2 步继续赌更大的金额来逃避。" },
        ];
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 02 / 04 · 临床分型模型</div>' +
          '<h4 class="bp-slide-title">情绪逃避型赌徒（Pathway 2）：不是为了找刺激，而是为了止痛</h4>' +
          '<p class="bp-slide-text">点击下方四个节点，看惠廷博士报告背后的情绪逃避循环如何把焦虑变成强迫下注：</p>' +
          '<div class="bp-cycle-grid">' +
          steps.map(function (st, idx) {
            return '<button type="button" class="bp-cycle-btn' + (idx === state.cycleStep ? " is-cur" : "") + '" data-ep07-step="' + idx + '">' + st.t + "</button>";
          }).join("") +
          '</div>' +
          '<div class="bp-callout is-danger"><strong>' + steps[state.cycleStep].t + '：</strong>' + steps[state.cycleStep].d + '</div>' +
          '<div class="bp-cite">Blaszczynski &amp; Nower (2002), <em>Addiction</em> · Pathways Model (PMID 12033650)</div>';
      } else if (state.slide === 2) {
        var ag = state.agonistOn;
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 03 / 04 · 医学反证实验</div>' +
          '<h4 class="bp-slide-title">帕金森药物反证：拧动一条多巴胺开关，从不赌博的人也会失控</h4>' +
          '<p class="bp-slide-text">Dodd 等人（2005）记录了梅奥诊所 11 名帕金森病患者：服用专门作用于 <strong>D2/D3 受体</strong>的多巴胺激动剂后，平时根本不进赌场的患者突然疯狂豪赌；减药停药后，赌瘾竟迅速消退。</p>' +
          '<div class="bp-toggle-row">' +
          '  <button type="button" class="bp-chip' + (ag ? " is-on" : "") + '" data-ep07-ag="1">开启 D2/D3 受体激动剂</button>' +
          '  <button type="button" class="bp-chip' + (!ag ? " is-on" : "") + '" data-ep07-ag="0">停药恢复正常基线</button>' +
          '</div>' +
          '<div class="bp-callout ' + (ag ? "is-danger" : "is-safe") + '">' +
          (ag
            ? '<strong>VTA → NAcc 回路过载：</strong>说明赌博障碍在医学上是真实可被生物开关触发的大脑回路病变，也是 2013 年 DSM-5 将其正式归入“物质相关与成瘾障碍”的关键证据。'
            : '<strong>神经回路复位：</strong>药物撤除后强迫下注行为随之停止，进一步证实决定冲动强度的底层阀门位于中脑边缘多巴胺系统。') +
          '</div>' +
          '<div class="bp-cite">Dodd et al. (2005), <em>Archives of Neurology</em> (PMID 16009751)</div>';
      } else {
        var lvl = 7 + (state.uLoss ? 20 : 0) + (state.uInst ? 2 : 0) + (state.uGroup ? 1 : 0) - (state.uPlea ? 3 : 0) - (state.uZero ? 2 : 0);
        // Official U.S.S.G. Zone D Criminal History I lookup table around relevant levels
        var RANGE = {
          7: "0–6", 10: "6–12", 12: "10–16", 20: "33–41", 22: "41–51", 23: "46–57",
          24: "51–63", 25: "57–71", 26: "63–78", 27: "70–87", 28: "78–97", 29: "87–108", 30: "97–121"
        };
        var rngStr = RANGE[lvl] || (lvl <= 6 ? "0–6" : Math.round(lvl * 2.2) + "–" + Math.round(lvl * 2.8));
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 04 / 04 · 联邦量刑指南算分器</div>' +
          '<h4 class="bp-slide-title">医学讲清“为什么停不住”，法庭看这 5 项算出 57 个月</h4>' +
          '<div class="bp-ussg-list">' +
          '  <label><input type="checkbox" checked disabled> 银行欺诈基础等级 <b>+7</b></label>' +
          '  <label><input type="checkbox" ' + (state.uLoss ? "checked" : "") + ' data-u="uLoss"> 损失 950 万至 2,500 万美元 <b>+20</b></label>' +
          '  <label><input type="checkbox" ' + (state.uInst ? "checked" : "") + ' data-u="uInst"> 金融机构所得超 100 万美元 <b>+2</b></label>' +
          '  <label><input type="checkbox" ' + (state.uGroup ? "checked" : "") + ' data-u="uGroup"> 数罪并罚（加虚假报税） <b>+1</b></label>' +
          '  <label><input type="checkbox" ' + (state.uPlea ? "checked" : "") + ' data-u="uPlea"> 极早认罪承担责任 <b>-3</b></label>' +
          '  <label><input type="checkbox" ' + (state.uZero ? "checked" : "") + ' data-u="uZero"> 零前科初犯扣减 <b>-2</b></label>' +
          '</div>' +
          '<div class="bp-ussg-res"><span>最终犯罪等级：<strong>' + lvl + ' 级</strong>（初犯第一类）</span><span>指南参考区间：<strong>' + rngStr + ' 个月</strong></span></div>' +
          '<div class="bp-cite">对比：辩方求 18 个月 · 缓刑官建议 48 个月 · 霍尔科姆法官终判 57 个月</div>';
      }

      root.innerHTML =
        '<div class="bp-shell">' +
        '  <div class="bp-head">' +
        '    <div><span class="bp-badge">大脑解剖课件 · 4 页互动精讲</span><h3 class="bp-title">成瘾重塑的大脑，为什么没能换来 18 个月轻判？</h3></div>' +
        '    <div class="bp-dots">' + [0, 1, 2, 3].map(function (i) {
          return '<button type="button" class="bp-dot-btn' + (i === state.slide ? " is-cur" : "") + '" data-bp-go="' + i + '" aria-label="第 ' + (i + 1) + ' 页"></button>';
        }).join("") + "</div>" +
        '  </div>' +
        '  <div class="bp-grid-2">' +
        buildBrainSVG("ep07", brainCfg) +
        '    <div class="bp-slide-pane">' +
        '      <div class="bp-slide-card">' + slideHtml + "</div>" +
        '      <div class="bp-nav-row">' +
        '        <button type="button" class="bp-nav-btn" data-bp-prev ' + (state.slide === 0 ? "disabled" : "") + '>← 上一页</button>' +
        '        <span class="bp-page-num">第 ' + (state.slide + 1) + ' / 4 页</span>' +
        '        <button type="button" class="bp-nav-btn is-primary" data-bp-next ' + (state.slide === 3 ? "disabled" : "") + '>下一页 →</button>' +
        '      </div>' +
        '    </div>' +
        '  </div>' +
        '</div>';

      bindCommon(root, 4, REGION_TO_SLIDE, state, render);
      root.querySelectorAll("[data-ep07-brain]").forEach(function (b) {
        b.addEventListener("click", function () { state.brainState = b.getAttribute("data-ep07-brain"); render(); });
      });
      root.querySelectorAll("[data-ep07-step]").forEach(function (b) {
        b.addEventListener("click", function () { state.cycleStep = Number(b.getAttribute("data-ep07-step")); render(); });
      });
      root.querySelectorAll("[data-ep07-ag]").forEach(function (b) {
        b.addEventListener("click", function () { state.agonistOn = b.getAttribute("data-ep07-ag") === "1"; render(); });
      });
      root.querySelectorAll("[data-u]").forEach(function (chk) {
        chk.addEventListener("change", function () {
          state[chk.getAttribute("data-u")] = chk.checked;
          render();
        });
      });
    }
    render();
  }

  function bindCommon(root, totalSlides, regionMap, state, renderFn) {
    root.querySelectorAll("[data-bp-go]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.slide = Number(btn.getAttribute("data-bp-go"));
        renderFn();
      });
    });
    var prev = root.querySelector("[data-bp-prev]");
    var next = root.querySelector("[data-bp-next]");
    if (prev) prev.addEventListener("click", function () { if (state.slide > 0) { state.slide--; renderFn(); } });
    if (next) next.addEventListener("click", function () { if (state.slide < totalSlides - 1) { state.slide++; renderFn(); } });
    root.querySelectorAll(".bp-region").forEach(function (g) {
      function jump() {
        var r = g.getAttribute("data-region");
        if (r && regionMap[r] != null) {
          state.slide = regionMap[r];
          renderFn();
        }
      }
      g.addEventListener("click", jump);
      g.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); jump(); }
      });
    });
  }

  function initBrainLabs() {
    document.querySelectorAll("[data-brain-lab]").forEach(function (el) {
      var id = el.getAttribute("data-brain-lab");
      if (id === "b2-ep02") mountEp02BrainLab(el);
      else if (id === "b2-ep03") mountEp03BrainLab(el);
      else if (id === "b2-ep07") mountEp07BrainLab(el);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initBrainLabs);
  } else {
    initBrainLabs();
  }
})();
