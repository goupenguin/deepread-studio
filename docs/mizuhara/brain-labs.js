/* =====================================================================
 * DeepRead Studio — High-Res 3D Medical Brain Atlas + DTI Tractography
 *                   × Interactive Keynote/PPT Lecture Deck Engine (v2)
 * Zero dependencies · Dual-plate crossfade (Nature 3D Cutaway <-> DTI Glass)
 * Exact 800x600 anatomical registration · 6 bespoke decks across Vol. I & Vol. II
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

  /* Calibrated 800x600 coordinates measured directly on 1152x864 brain_atlas_nature.webp & brain_atlas_dti.webp:
     - PFC / vmPFC (Medial frontal cortex) : (168, 258)
     - ACC (Anterior Cingulate Gyrus)      : (308, 178)
     - Insula (Deep lateral projection)    : (384, 286)
     - NAcc (Ventral Striatum / Accumbens) : (304, 314)
     - Amygdala (Medial temporal alarm)    : (332, 396)
     - VTA (Ventral Midbrain dopamine src) : (426, 360)
  */
  function buildBrainAtlasStage(uid, baseDir, viewMode, cfg) {
    var r = cfg.regions || {};
    function st(id) {
      return r[id] || { level: 0.25, color: "#7ba4cc", active: false };
    }
    var pfc = st("pfc");
    var acc = st("acc");
    var ins = st("insula");
    var nacc = st("nacc");
    var amyg = st("amygdala");
    var vta = st("vta");

    var dopaSpeed = cfg.dopaSpeed || 2.0;
    var dopaOp = cfg.dopaOpacity != null ? cfg.dopaOpacity : 0.88;
    var brakeOp = cfg.brakeOpacity != null ? cfg.brakeOpacity : 0.65;
    var brakeBroken = !!cfg.brakeBroken;
    var modeBadge = cfg.modeBadge || "";
    var isDti = viewMode === "dti";

    var daPct = Math.round(Math.max(vta.level, nacc.level) * 100);
    var pfcPct = Math.round(((pfc.level + acc.level) * 0.5) * 100);
    var insPct = Math.round(ins.level * 100);

    var natureSrc = esc(baseDir + "brain_atlas_nature.webp");
    var dtiSrc = esc(baseDir + "brain_atlas_dti.webp");

    return (
      '<div class="bp-atlas-col">' +
      '  <div class="bp-atlas-toolbar">' +
      '    <span class="bp-mode-pill">' + esc(modeBadge) + "</span>" +
      '    <div class="bp-layer-switch" role="group" aria-label="切换解剖视图">' +
      '      <button type="button" class="bp-layer-btn' + (!isDti ? " is-on" : "") + '" data-bp-view="nature">解剖实景</button>' +
      '      <button type="button" class="bp-layer-btn' + (isDti ? " is-on" : "") + '" data-bp-view="dti">DTI 纤维透视</button>' +
      '    </div>' +
      '  </div>' +

      '  <div class="bp-atlas-viewport' + (isDti ? " is-dti" : "") + '">' +
      '    <img class="bp-atlas-img is-nature" src="' + natureSrc + '" alt="人脑矢状面高清三维解剖图" loading="lazy" decoding="async">' +
      '    <img class="bp-atlas-img is-dti-plate" src="' + dtiSrc + '" alt="人脑三维 DTI 白质神经纤维透视图" loading="lazy" decoding="async">' +

      '    <svg class="bp-overlay-svg" viewBox="0 0 800 600" role="img" aria-label="大脑解剖交互标注与神经通路图层">' +
      '      <defs>' +
      '        <radialGradient id="fmri-pfc-' + uid + '" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="' + pfc.color + '" stop-opacity="' + (0.18 + pfc.level * 0.68).toFixed(2) + '"/><stop offset="55%" stop-color="' + pfc.color + '" stop-opacity="' + (0.08 + pfc.level * 0.28).toFixed(2) + '"/><stop offset="100%" stop-color="' + pfc.color + '" stop-opacity="0"/></radialGradient>' +
      '        <radialGradient id="fmri-acc-' + uid + '" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="' + acc.color + '" stop-opacity="' + (0.18 + acc.level * 0.66).toFixed(2) + '"/><stop offset="60%" stop-color="' + acc.color + '" stop-opacity="' + (0.06 + acc.level * 0.22).toFixed(2) + '"/><stop offset="100%" stop-color="' + acc.color + '" stop-opacity="0"/></radialGradient>' +
      '        <radialGradient id="fmri-ins-' + uid + '" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="' + ins.color + '" stop-opacity="' + (0.18 + ins.level * 0.72).toFixed(2) + '"/><stop offset="58%" stop-color="' + ins.color + '" stop-opacity="' + (0.06 + ins.level * 0.26).toFixed(2) + '"/><stop offset="100%" stop-color="' + ins.color + '" stop-opacity="0"/></radialGradient>' +
      '        <radialGradient id="fmri-nacc-' + uid + '" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="' + nacc.color + '" stop-opacity="' + (0.22 + nacc.level * 0.74).toFixed(2) + '"/><stop offset="52%" stop-color="' + nacc.color + '" stop-opacity="' + (0.08 + nacc.level * 0.30).toFixed(2) + '"/><stop offset="100%" stop-color="' + nacc.color + '" stop-opacity="0"/></radialGradient>' +
      '        <radialGradient id="fmri-amyg-' + uid + '" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="' + amyg.color + '" stop-opacity="' + (0.20 + amyg.level * 0.72).toFixed(2) + '"/><stop offset="58%" stop-color="' + amyg.color + '" stop-opacity="' + (0.06 + amyg.level * 0.24).toFixed(2) + '"/><stop offset="100%" stop-color="' + amyg.color + '" stop-opacity="0"/></radialGradient>' +
      '        <radialGradient id="fmri-vta-' + uid + '" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="' + vta.color + '" stop-opacity="' + (0.24 + vta.level * 0.72).toFixed(2) + '"/><stop offset="55%" stop-color="' + vta.color + '" stop-opacity="' + (0.08 + vta.level * 0.28).toFixed(2) + '"/><stop offset="100%" stop-color="' + vta.color + '" stop-opacity="0"/></radialGradient>' +
      '        <filter id="bpGlow-' + uid + '" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
      '        <filter id="bpSoft-' + uid + '" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="11"/></filter>' +
      '      </defs>' +

      /* Subtle clinical stereotactic crosshairs & orientation ticks */
      '      <g class="bp-hud-grid" opacity="0.28">' +
      '        <line x1="20" y1="300" x2="780" y2="300" stroke="#9db8d4" stroke-width="0.65" stroke-dasharray="4 8"/>' +
      '        <line x1="400" y1="18" x2="400" y2="574" stroke="#9db8d4" stroke-width="0.65" stroke-dasharray="4 8"/>' +
      '        <text x="18" y="588" fill="#a8c0da" font-size="10.5" letter-spacing="1.6">ANTERIOR · 额叶前极</text>' +
      '        <text x="782" y="588" text-anchor="end" fill="#a8c0da" font-size="10.5" letter-spacing="1.6">POSTERIOR · 枕叶</text>' +
      '      </g>' +

      /* ===== VOLUMETRIC fMRI ACTIVATION HEATMAPS (Blended over 3D anatomy!) ===== */
      '      <g class="bp-fmri-layer">' +
      '        <ellipse cx="172" cy="256" rx="74" ry="88" transform="rotate(-14 172 256)" fill="url(#fmri-pfc-' + uid + ')" filter="url(#bpSoft-' + uid + ')"/>' +
      '        <path d="M 222 252 C 232 184, 304 156, 422 174" fill="none" stroke="' + acc.color + '" stroke-width="26" stroke-linecap="round" opacity="' + (0.08 + acc.level * 0.44).toFixed(2) + '" filter="url(#bpSoft-' + uid + ')"/>' +
      '        <ellipse cx="384" cy="286" rx="44" ry="32" transform="rotate(-12 384 286)" fill="url(#fmri-ins-' + uid + ')" filter="url(#bpSoft-' + uid + ')"/>' +
      '        <circle cx="304" cy="314" r="' + (34 + nacc.level * 18).toFixed(1) + '" fill="url(#fmri-nacc-' + uid + ')" filter="url(#bpSoft-' + uid + ')"/>' +
      '        <circle cx="332" cy="396" r="' + (28 + amyg.level * 14).toFixed(1) + '" fill="url(#fmri-amyg-' + uid + ')" filter="url(#bpSoft-' + uid + ')"/>' +
      '        <circle cx="426" cy="360" r="' + (28 + vta.level * 15).toFixed(1) + '" fill="url(#fmri-vta-' + uid + ')" filter="url(#bpSoft-' + uid + ')"/>' +
      '      </g>' +

      /* ===== MULTI-FIBER DTI NEURAL PATHWAY BUNDLES (Animated Action Potentials) ===== */
      '      <g class="bp-tracts">' +
      /* Mesolimbic Dopamine Bundle: VTA -> NAcc -> vmPFC (3 delicate parallel strands) */
      '        <path class="bp-fiber-glow" d="M 426 360 C 386 346, 344 332, 304 314 C 254 294, 212 278, 168 258" fill="none" stroke="#ff4f38" stroke-width="6" opacity="' + (dopaOp * 0.24).toFixed(2) + '" filter="url(#bpGlow-' + uid + ')"/>' +
      '        <path class="bp-tract-dopa" d="M 426 360 C 386 346, 344 332, 304 314 C 254 294, 212 278, 168 258" fill="none" stroke="#ff6c4d" stroke-width="2.6" stroke-dasharray="9 7" opacity="' + dopaOp.toFixed(2) + '" style="animation-duration:' + dopaSpeed.toFixed(2) + 's"/>' +
      '        <path class="bp-tract-dopa" d="M 426 355 C 390 326, 346 310, 304 308 C 258 276, 218 252, 176 234" fill="none" stroke="#ffb366" stroke-width="1.5" stroke-dasharray="6 9" opacity="' + (dopaOp * 0.85).toFixed(2) + '" style="animation-duration:' + (dopaSpeed * 1.18).toFixed(2) + 's"/>' +
      '        <path class="bp-tract-dopa" d="M 424 364 C 390 378, 362 390, 332 396" fill="none" stroke="#ff5e78" stroke-width="1.8" stroke-dasharray="5 7" opacity="' + (dopaOp * 0.78).toFixed(2) + '" style="animation-duration:' + (dopaSpeed * 1.05).toFixed(2) + 's"/>' +

      /* Prefrontal / ACC Top-Down Inhibitory Control Tracts */
      '        <path class="bp-tract-brake' + (brakeBroken ? " is-broken" : "") + '" d="M 176 266 C 218 282, 260 298, 298 312" fill="none" stroke="#68ccff" stroke-width="' + (brakeBroken ? "1.4" : "2.5") + '" stroke-dasharray="' + (brakeBroken ? "3 10" : "7 5") + '" opacity="' + brakeOp.toFixed(2) + '"/>' +
      '        <path class="bp-tract-brake' + (brakeBroken ? " is-broken" : "") + '" d="M 308 182 C 300 226, 298 268, 303 308" fill="none" stroke="#5be0d2" stroke-width="' + (brakeBroken ? "1.3" : "2.4") + '" stroke-dasharray="' + (brakeBroken ? "3 10" : "7 5") + '" opacity="' + brakeOp.toFixed(2) + '"/>' +
      '        <path class="bp-tract-brake' + (brakeBroken ? " is-broken" : "") + '" d="M 186 282 C 234 328, 282 364, 326 392" fill="none" stroke="#68ccff" stroke-width="' + (brakeBroken ? "1.1" : "1.8") + '" stroke-dasharray="' + (brakeBroken ? "2 11" : "5 6") + '" opacity="' + (brakeOp * 0.75).toFixed(2) + '"/>' +
      '      </g>' +

      /* ===== CLICKABLE PRECISION ANATOMICAL TARGET NODES ===== */
      renderNode(uid, "pfc", 168, 258, pfc, "前额叶 PFC") +
      renderNode(uid, "acc", 308, 178, acc, "前扣带回 ACC") +
      renderNode(uid, "insula", 384, 286, ins, "脑岛 Insula", true) +
      renderNode(uid, "nacc", 304, 314, nacc, "伏隔核 NAcc") +
      renderNode(uid, "amygdala", 332, 396, amyg, "杏仁核 Amygdala") +
      renderNode(uid, "vta", 426, 360, vta, "中脑 VTA") +

      /* ===== SCIENTIFIC AMERICAN 45° ELBOW CALLOUT LABELS (ALL IN CLEAN DARK MARGIN) ===== */
      '      <g class="bp-labels">' +
      /* 1. PFC (Upper-left clean obsidian margin) */
      '        <polyline points="156,246 96,126 18,126" fill="none" stroke="' + pfc.color + '" stroke-width="1.35" opacity="0.86"/>' +
      '        <text x="18" y="114" fill="' + (pfc.active ? "#ffffff" : pfc.color) + '" font-size="16" font-weight="700">前额叶 PFC / vmPFC</text>' +
      '        <text x="18" y="143" fill="#b7c6d8" font-size="12.5">理性制动 · 长期估值</text>' +

      /* 2. ACC (Top-center clean obsidian margin) */
      '        <polyline points="308,164 294,38 176,38" fill="none" stroke="' + acc.color + '" stroke-width="1.35" opacity="0.86"/>' +
      '        <text x="176" y="27" fill="' + (acc.active ? "#ffffff" : acc.color) + '" font-size="16" font-weight="700">前扣带回 ACC</text>' +
      '        <text x="176" y="54" fill="#b7c6d8" font-size="12.5">冲突监测 · 止损刹车灯</text>' +

      /* 3. Insula (Upper-right clean obsidian margin) */
      '        <polyline points="396,274 568,78 782,78" fill="none" stroke="' + ins.color + '" stroke-width="1.35" opacity="0.86"/>' +
      '        <text x="782" y="66" text-anchor="end" fill="' + (ins.active ? "#ffffff" : ins.color) + '" font-size="16" font-weight="700">脑岛 Insula（深层投影）</text>' +
      '        <text x="782" y="95" text-anchor="end" fill="#b7c6d8" font-size="12.5">支付痛感 · 亏损预警</text>' +

      /* 4. NAcc (Lower-left clean obsidian margin) */
      '        <polyline points="290,324 166,438 18,438" fill="none" stroke="' + nacc.color + '" stroke-width="1.35" opacity="0.86"/>' +
      '        <text x="18" y="426" fill="' + (nacc.active ? "#ffffff" : nacc.color) + '" font-size="16" font-weight="700">伏隔核 NAcc</text>' +
      '        <text x="18" y="455" fill="#b7c6d8" font-size="12.5">腹侧纹状体 · 渴望引擎</text>' +

      /* 5. Amygdala (Bottom-left clean obsidian margin) */
      '        <polyline points="322,408 248,540 120,540" fill="none" stroke="' + amyg.color + '" stroke-width="1.35" opacity="0.86"/>' +
      '        <text x="120" y="528" fill="' + (amyg.active ? "#ffffff" : amyg.color) + '" font-size="16" font-weight="700">杏仁核 Amygdala</text>' +
      '        <text x="120" y="557" fill="#b7c6d8" font-size="12.5">焦虑羞耻 · 情绪应激</text>' +

      /* 6. VTA (Bottom-right clean obsidian margin) */
      '        <polyline points="438,370 594,540 782,540" fill="none" stroke="' + vta.color + '" stroke-width="1.35" opacity="0.86"/>' +
      '        <text x="782" y="528" text-anchor="end" fill="' + (vta.active ? "#ffffff" : vta.color) + '" font-size="16" font-weight="700">中脑腹侧被盖区 VTA</text>' +
      '        <text x="782" y="557" text-anchor="end" fill="#b7c6d8" font-size="12.5">多巴胺神经元源头</text>' +
      '      </g>' +
      '    </svg>' +
      '  </div>' +

      /* Live 3-Channel Neural Telemetry Strip */
      '  <div class="bp-telemetry">' +
      '    <div class="bp-tel-item"><span>多巴胺驱动 DA</span><b>' + daPct + '%</b><div class="bp-tel-bar"><i class="is-hot" style="width:' + daPct + '%"></i></div></div>' +
      '    <div class="bp-tel-item"><span>前额叶制动 PFC</span><b>' + pfcPct + '%</b><div class="bp-tel-bar"><i class="is-cool" style="width:' + pfcPct + '%"></i></div></div>' +
      '    <div class="bp-tel-item"><span>脑岛预警 Insula</span><b>' + insPct + '%</b><div class="bp-tel-bar"><i class="is-warn" style="width:' + insPct + '%"></i></div></div>' +
      '  </div>' +

      '  <div class="bp-svg-legend">' +
      '    <span><i class="bp-dot dopa"></i>中脑边缘多巴胺束</span>' +
      '    <span><i class="bp-dot brake"></i>前额叶抑制制动束</span>' +
      '    <span class="bp-click-hint">点任意脑区跳对应课件 · 可切换 DTI 透视</span>' +
      '  </div>' +
      '</div>'
    );
  }

  function renderNode(uid, id, cx, cy, st, label, dashed) {
    var ringR = st.active ? 22 : 14;
    var coreR = st.active ? 7.5 : 5;
    return (
      '<g class="bp-region' + (st.active ? " is-active" : "") + '" data-region="' + id + '" tabindex="0" role="button" aria-label="' + esc(label) + '">' +
      '  <circle cx="' + cx + '" cy="' + cy + '" r="28" fill="transparent"/>' +
      (st.active ? '  <circle class="bp-pulse-ring" cx="' + cx + '" cy="' + cy + '" r="26" fill="none" stroke="' + st.color + '" stroke-width="1.4" opacity="0.72"/>' : "") +
      '  <circle cx="' + cx + '" cy="' + cy + '" r="' + ringR + '" fill="rgba(8,12,18,0.38)" stroke="' + st.color + '" stroke-width="' + (st.active ? "2.4" : "1.5") + '"' + (dashed ? ' stroke-dasharray="4 3"' : "") + '/>' +
      '  <circle cx="' + cx + '" cy="' + cy + '" r="' + coreR + '" fill="' + st.color + '" filter="url(#bpGlow-' + uid + ')"/>' +
      "</g>"
    );
  }

  /* =====================================================================
   * BOOK 1 VOL.1 — LAB A (EP01): 新加坡 48 小时 · 三道大脑刹车片如何失效
   * ===================================================================== */
  function mountB1Ep01Lab(root, baseDir) {
    var state = { slide: 0, view: "nature", payMode: "chips", awakeHrs: 42, dropFromPeak: 6 };
    var MAP = { insula: 0, pfc: 1, nacc: 1, vta: 1, amygdala: 2, acc: 3 };

    function render() {
      var insLv = 0.22, pfcLv = 0.40, accLv = 0.40, naccLv = 0.65, vtaLv = 0.65, amygLv = 0.45;
      var dopaSpeed = 1.4, dopaOp = 0.85, brakeOp = 0.55, brakeBroken = false, badge = "", act = {};

      if (state.slide === 0) {
        var isCash = state.payMode === "cash";
        insLv = isCash ? 0.95 : 0.11;
        pfcLv = isCash ? 0.82 : 0.36;
        accLv = isCash ? 0.80 : 0.34;
        naccLv = isCash ? 0.34 : 0.82;
        brakeOp = isCash ? 0.88 : 0.30;
        brakeBroken = !isCash;
        dopaSpeed = isCash ? 2.5 : 1.0;
        badge = isCash ? "四箱 3900 万现钞：脑岛发出剧烈痛觉预警" : "五枚 10 万新币塑料筹码：脑岛痛觉几乎熄灭";
        act = { insula: true, nacc: !isCash };
      } else if (state.slide === 1) {
        var fatigue = state.awakeHrs / 48;
        insLv = Math.max(0.12, 0.88 - fatigue * 0.76);
        pfcLv = Math.max(0.16, 0.86 - fatigue * 0.68);
        accLv = Math.max(0.18, 0.84 - fatigue * 0.62);
        naccLv = Math.min(0.96, 0.30 + fatigue * 0.66);
        vtaLv = Math.min(0.95, 0.32 + fatigue * 0.62);
        brakeOp = Math.max(0.18, 0.88 - fatigue * 0.68);
        brakeBroken = state.awakeHrs >= 24;
        dopaSpeed = Math.max(0.46, 2.6 - fatigue * 2.1);
        badge = "连续清醒 " + state.awakeHrs + " 小时：亏钱恐惧钝化，横财期待飙升";
        act = { insula: true, pfc: true, nacc: true };
      } else if (state.slide === 2) {
        var d = state.dropFromPeak / 12; // 0..1
        amygLv = Math.min(0.98, 0.25 + d * 0.73);
        naccLv = Math.min(0.94, 0.45 + d * 0.48);
        accLv = Math.max(0.16, 0.78 - d * 0.58);
        pfcLv = Math.max(0.20, 0.74 - d * 0.50);
        brakeBroken = state.dropFromPeak >= 4;
        dopaSpeed = Math.max(0.55, 2.1 - d * 1.45);
        badge = "峰值 20 亿回撤 " + state.dropFromPeak + " 亿：大脑错判成“刚丢了 " + state.dropFromPeak + " 亿”";
        act = { amygdala: true, acc: true, nacc: true };
      } else {
        insLv = 0.12; pfcLv = 0.18; accLv = 0.18; naccLv = 0.96; vtaLv = 0.92; amygLv = 0.88;
        dopaSpeed = 0.5; dopaOp = 0.96; brakeOp = 0.20; brakeBroken = true;
        badge = "48 小时三道刹车全失：从手握 20 亿到一夜归零";
        act = { insula: true, pfc: true, nacc: true, amygdala: true };
      }

      var brainCfg = {
        modeBadge: badge, dopaSpeed: dopaSpeed, dopaOpacity: dopaOp, brakeOpacity: brakeOp, brakeBroken: brakeBroken,
        regions: {
          pfc:      { level: pfcLv,  color: pfcLv > 0.5 ? "#69c4ff" : "#5e758f", active: !!act.pfc },
          acc:      { level: accLv,  color: accLv > 0.5 ? "#57d4cb" : "#647a90", active: !!act.acc },
          insula:   { level: insLv,  color: insLv > 0.5 ? "#ff9f43" : "#64748b", active: !!act.insula },
          nacc:     { level: naccLv, color: "#ff4e3d", active: !!act.nacc },
          vta:      { level: vtaLv,  color: "#ff8c42", active: !!act.vta },
          amygdala: { level: amygLv, color: "#f05675", active: !!act.amygdala },
        },
      };

      var slideHtml = "";
      if (state.slide === 0) {
        var cash = state.payMode === "cash";
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 01 / 04 · 筹码痛感消音</div>' +
          '<h4 class="bp-slide-title">为什么单手推出 3900 万日元，手腕连一点沉重感都没有？</h4>' +
          '<p class="bp-slide-text">掏真钞时，大脑深处的<strong>脑岛（Insula）</strong>会触发真实痛觉预警；赌场用巴掌大的彩色塑料筹码切断了“失去真钱”的感官通路，让单把 50 万新币变成没有重量的塑料圆片。</p>' +
          '<div class="bp-toggle-row">' +
          '  <button type="button" class="bp-chip' + (cash ? " is-on" : "") + '" data-b1e1-pay="cash">手提 4 个现钞登机箱押注</button>' +
          '  <button type="button" class="bp-chip' + (!cash ? " is-on" : "") + '" data-b1e1-pay="chips">轻推 5 枚 10 万新币筹码</button>' +
          '</div>' +
          '<div class="bp-callout ' + (cash ? "is-safe" : "is-danger") + '">' +
          (cash ? "<strong>脑岛痛觉正常报警（95%）：</strong>连着让荷官拖走三回 4 个现钞箱，正常人的理智和心率会瞬间叫停。" : "<strong>脑岛几乎静音（11%）：</strong>眼里只剩计分板数字，彻底忘记背后是一家上市造纸巨头几千名员工的饭碗。") +
          '</div>' +
          '<div class="bp-cite">Prelec &amp; Loewenstein (1998), <em>Marketing Science</em> · Pain of Paying</div>';
      } else if (state.slide === 1) {
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 02 / 04 · 睡眠剥夺实验</div>' +
          '<h4 class="bp-slide-title">滴酒未沾连打 48 小时：为什么熬夜比喝醉更致命？</h4>' +
          '<p class="bp-slide-text">拖动连续清醒时长：fMRI 实验证实，彻夜不睡会让管亏钱恐惧的<strong>脑岛</strong>变钝，同时让期待暴富的<strong>腹内侧前额叶与伏隔核</strong>反常亢奋——相当于把油门和刹车线直接接反。</p>' +
          '<div class="bp-ctrl-box">' +
          '  <label class="bp-slider-row"><span>新加坡滨海湾金沙连续清醒时长</span><strong>' + state.awakeHrs + ' 小时</strong></label>' +
          '  <input type="range" min="0" max="48" step="4" value="' + state.awakeHrs + '" data-b1e1-hrs class="bp-range">' +
          '  <div class="bp-meters">' +
          '    <div class="bp-meter"><span>脑岛亏损警报（Insula）</span><b>' + Math.round(insLv * 100) + '%</b><div class="bp-bar"><i class="is-warn" style="width:' + Math.round(insLv * 100) + '%"></i></div></div>' +
          '    <div class="bp-meter"><span>横财期待亢奋（vmPFC + NAcc）</span><b>' + Math.round(naccLv * 100) + '%</b><div class="bp-bar"><i class="is-hot" style="width:' + Math.round(naccLv * 100) + '%"></i></div></div>' +
          '  </div>' +
          '</div>' +
          '<div class="bp-cite">Venkatraman, Chuah, Huettel &amp; Chee (2007), <em>Journal of Neuroscience</em></div>';
      } else if (state.slide === 2) {
        var rem = 20 - state.dropFromPeak;
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 03 / 04 · 参照点锁死与损失厌恶</div>' +
          '<h4 class="bp-slide-title">手里明明还赢着 ' + rem + ' 亿日元，为什么杏仁核却像刚丢了 ' + state.dropFromPeak + ' 亿？</h4>' +
          '<p class="bp-slide-text">拖动从 20 亿高点回撤的金额：一旦大脑把最高峰 20 亿日元锚定成“本来就属于我的钱”，回撤的每一亿都会触发比同等盈利痛 2 倍以上的<strong>杏仁核损失厌恶警报</strong>，逼着他死磕回本。</p>' +
          '<div class="bp-ctrl-box">' +
          '  <label class="bp-slider-row"><span>从 20 亿峰值回撤幅度</span><strong>回撤 ' + state.dropFromPeak + ' 亿（账面仍净赢 ' + rem + ' 亿）</strong></label>' +
          '  <input type="range" min="0" max="12" step="1" value="' + state.dropFromPeak + '" data-b1e1-drop class="bp-range">' +
          '  <div class="bp-meters">' +
          '    <div class="bp-meter"><span>杏仁核损失痛感（Amygdala）</span><b>' + Math.round(amygLv * 100) + '%</b><div class="bp-bar"><i class="is-hot" style="width:' + Math.round(amygLv * 100) + '%"></i></div></div>' +
          '  </div>' +
          '</div>' +
          '<div class="bp-cite">Kahneman &amp; Tversky (1979), <em>Econometrica</em> · Prospect Theory</div>';
      } else {
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 04 / 04 · 三道刹车失灵总表</div>' +
          '<h4 class="bp-slide-title">一页看懂：滨海湾金沙 48 小时里的三层大脑塌方</h4>' +
          '<div class="bp-table">' +
          '  <div class="bp-trow"><b>脑岛 Insula</b><span>塑料筹码先消掉掏钱痛感，熬夜 48 小时再把亏损恐惧彻底拉黑</span></div>' +
          '  <div class="bp-trow"><b>前额叶 PFC</b><span>长时间无睡眠削弱风险评估，对高额押注的冲动制动断线</span></div>' +
          '  <div class="bp-trow"><b>伏隔核 NAcc</b><span>熬夜叠加大注上限（3900 万/把），对暴富结果的期待反常飙升</span></div>' +
          '  <div class="bp-trow"><b>杏仁核</b><span>参照点死锁在 20 亿高点，回撤立刻触发疯狂追损直到归零</span></div>' +
          '</div>' +
          '<div class="bp-cite">综合对照 · 《熔ける》序章 48 小时现场 × 神经科学三篇核心原典</div>';
      }

      root.innerHTML = wrapDeck("b1e1", "大脑解剖课件 · 4 页三维互动精讲", "新加坡 48 小时：大脑的三道刹车片是怎么逐一失效的", 4, state.slide, buildBrainAtlasStage("b1e1", baseDir, state.view, brainCfg), slideHtml);
      bindCommon(root, 4, MAP, state, render);
      root.querySelectorAll("[data-b1e1-pay]").forEach(function (b) { b.addEventListener("click", function () { state.payMode = b.getAttribute("data-b1e1-pay"); render(); }); });
      var hEl = root.querySelector("[data-b1e1-hrs]");
      if (hEl) hEl.addEventListener("input", function () { state.awakeHrs = Number(this.value); render(); });
      var dEl = root.querySelector("[data-b1e1-drop]");
      if (dEl) dEl.addEventListener("input", function () { state.dropFromPeak = Number(this.value); render(); });
    }
    render();
  }

  /* =====================================================================
   * BOOK 1 VOL.1 — LAB B (EP06): 四味毒药拆解 · 多巴胺预测误差与剪刀差
   * ===================================================================== */
  function mountB1Ep06Lab(root, baseDir) {
    var state = { slide: 0, view: "dti", rewardMode: "surprise", acctMode: "house", stage: 5, cueIdx: 0 };
    var MAP = { vta: 0, pfc: 1, nacc: 2, insula: 1, acc: 3, amygdala: 3 };

    function render() {
      var insLv = 0.25, pfcLv = 0.45, accLv = 0.40, naccLv = 0.70, vtaLv = 0.70, amygLv = 0.35;
      var dopaSpeed = 1.2, dopaOp = 0.85, brakeOp = 0.55, brakeBroken = false, badge = "", act = {};

      if (state.slide === 0) {
        var sur = state.rewardMode === "surprise";
        vtaLv = sur ? 0.98 : 0.24;
        naccLv = sur ? 0.95 : 0.28;
        pfcLv = sur ? 0.32 : 0.84;
        dopaSpeed = sur ? 0.42 : 2.8;
        dopaOp = sur ? 0.98 : 0.35;
        brakeBroken = sur;
        badge = sur ? "意外翻盘惊喜：VTA 奖赏预测误差瞬间爆表" : "确定缓慢回报（公司扭亏）：多巴胺几乎平波";
        act = { vta: true, nacc: true };
      } else if (state.slide === 1) {
        var house = state.acctMode === "house";
        insLv = house ? 0.14 : 0.92;
        pfcLv = house ? 0.34 : 0.86;
        naccLv = house ? 0.84 : 0.30;
        brakeBroken = house;
        badge = house ? "赌场浮财账户：300 万满钻劳力士随手送人" : "大王制纸血汗账：员工贴赠品袜也要精打细算";
        act = { pfc: true, insula: true };
      } else if (state.slide === 2) {
        var r = (state.stage - 1) / 4; // 0..1
        naccLv = 0.30 + r * 0.68;
        vtaLv = 0.34 + r * 0.60;
        pfcLv = Math.max(0.16, 0.88 - r * 0.70);
        accLv = Math.max(0.18, 0.82 - r * 0.62);
        brakeBroken = state.stage >= 4;
        dopaSpeed = Math.max(0.48, 2.5 - r * 2.0);
        badge = "第 " + state.stage + " 阶升温：渴望回路永久敏化，快感早已钝化";
        act = { nacc: true, vta: true };
      } else {
        vtaLv = 0.96; naccLv = 0.96; pfcLv = 0.22; accLv = 0.24; amygLv = 0.68;
        dopaSpeed = 0.45; dopaOp = 0.96; brakeOp = 0.24; brakeBroken = true;
        badge = "条件线索劫持：还没上桌，VTA→NAcc 已抢过方向盘";
        act = { vta: true, nacc: true, pfc: true };
      }

      var brainCfg = {
        modeBadge: badge, dopaSpeed: dopaSpeed, dopaOpacity: dopaOp, brakeOpacity: brakeOp, brakeBroken: brakeBroken,
        regions: {
          pfc:      { level: pfcLv,  color: pfcLv > 0.5 ? "#69c4ff" : "#5e758f", active: !!act.pfc },
          acc:      { level: accLv,  color: accLv > 0.5 ? "#57d4cb" : "#647a90", active: !!act.acc },
          insula:   { level: insLv,  color: insLv > 0.5 ? "#ff9f43" : "#64748b", active: !!act.insula },
          nacc:     { level: naccLv, color: "#ff4e3d", active: !!act.nacc },
          vta:      { level: vtaLv,  color: "#ff8c42", active: !!act.vta },
          amygdala: { level: amygLv, color: "#f05675", active: !!act.amygdala },
        },
      };

      var slideHtml = "";
      if (state.slide === 0) {
        var sur2 = state.rewardMode === "surprise";
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 01 / 04 · 奖赏预测误差</div>' +
          '<h4 class="bp-slide-title">为什么干五年扭亏不如登机前 30 分钟翻盘刺激？</h4>' +
          '<p class="bp-slide-text">舒尔茨（1997, <em>Science</em>）证明：<strong>中脑 VTA</strong> 并不奖励稳定可得的快乐，它只对“濒临归零时突然爆出的超额惊喜”剧烈放电。</p>' +
          '<div class="bp-toggle-row">' +
          '  <button type="button" class="bp-chip' + (!sur2 ? " is-on" : "") + '" data-b1e6-rew="steady">大王制纸 5 年稳步扭亏</button>' +
          '  <button type="button" class="bp-chip' + (sur2 ? " is-on" : "") + '" data-b1e6-rew="surprise">澳洲 100 万→2000 万 / 30 分钟翻盘</button>' +
          '</div>' +
          '<div class="bp-callout ' + (sur2 ? "is-danger" : "is-safe") + '">' +
          (sur2 ? "<strong>多巴胺预测误差拉满（98%）：</strong>一旦大脑尝过这种极端化学脉冲，日常经营企业的确定成就感立刻显得索然无味。" : "<strong>多巴胺平稳基线（24%）：</strong>回报可预测且周期漫长，不会引爆中脑边缘系统的强迫渴求。") +
          '</div>' +
          '<div class="bp-cite">Schultz, Dayan &amp; Montague (1997), <em>Science</em> · Reward Prediction Error</div>';
      } else if (state.slide === 1) {
        var h2 = state.acctMode === "house";
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 02 / 04 · 心理账户调包</div>' +
          '<h4 class="bp-slide-title">同一个企业家，为什么白天抠到 1 分钟、晚上狂送劳力士？</h4>' +
          '<p class="bp-slide-text">塞勒（1985）提出<strong>心理账户（Mental Accounting）</strong>：大脑会把等值货币塞进不同抽屉，换个标签就能让前额叶估值和脑岛痛感完全翻盘。</p>' +
          '<div class="bp-toggle-row">' +
          '  <button type="button" class="bp-chip' + (!h2 ? " is-on" : "") + '" data-b1e6-acct="earned">血汗工资账（大王制纸工厂）</button>' +
          '  <button type="button" class="bp-chip' + (h2 ? " is-on" : "") + '" data-b1e6-acct="house">庄家的钱（澳门赢回 3000 万）</button>' +
          '</div>' +
          '<div class="bp-callout ' + (h2 ? "is-danger" : "is-safe") + '">' +
          (h2 ? "<strong>浮财抽屉生效：</strong>四五折贱当 10 块满钻劳力士亏掉 1650 万都不心疼，翻盘后顺手把单价 300 万的金表像糖豆一样分送叠码仔。" : "<strong>血汗账本严格把关：</strong>为省外包手工费让员工亲手贴赠品袜、考勤掐到分钟，每一分钱都在脑岛痛感监控下。") +
          '</div>' +
          '<div class="bp-cite">Thaler (1985), <em>Marketing Science</em> · Mental Accounting &amp; House Money Effect</div>';
      } else if (state.slide === 2) {
        var labels = ["1 阶：小学 100 日元麻将", "2 阶：中学东大记账局", "3 阶：澳洲 100 万变 2000 万", "4 阶：澳门 30 分钟翻盘", "5 阶：四五折典当 10 块劳力士"];
        var wPct = Math.round(25 + ((state.stage - 1) / 4) * 73);
        var lPct = Math.round(82 - ((state.stage - 1) / 4) * 68);
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 03 / 04 · 五阶升温剪刀差</div>' +
          '<h4 class="bp-slide-title">拖动五阶升温：看“想要（Wanting）”和“喜欢（Liking）”彻底撕裂</h4>' +
          '<div class="bp-ctrl-box">' +
          '  <label class="bp-slider-row"><span>当前阶段</span><strong>' + labels[state.stage - 1] + '</strong></label>' +
          '  <input type="range" min="1" max="5" step="1" value="' + state.stage + '" data-b1e6-stg class="bp-range">' +
          '  <div class="bp-meters">' +
          '    <div class="bp-meter"><span>强迫“想要”冲动（Wanting · NAcc）</span><b>' + wPct + '%</b><div class="bp-bar"><i class="is-hot" style="width:' + wPct + '%"></i></div></div>' +
          '    <div class="bp-meter"><span>真实“好玩”愉悦（Liking）</span><b>' + lPct + '%</b><div class="bp-bar"><i class="is-cool" style="width:' + lPct + '%"></i></div></div>' +
          '  </div>' +
          '</div>' +
          '<div class="bp-cite">Robinson &amp; Berridge (1993), <em>Brain Research Reviews</em> · Incentive Salience</div>';
      } else {
        var cues = [
          { t: "周五傍晚 · 羽田机场广播", d: "还没登上飞机，条件线索已经直接点燃中脑 VTA → 伏隔核回路，前额叶的“下次不去了”瞬间失效。" },
          { t: "澳门街头 · 亮起的“押”字霓虹", d: "哪怕厌恶土豪满钻金表，线索触发的 Wanting 系统仍逼着他把 3000 万金表四五折贱当换筹码。" },
          { t: "永利酒店 · 战前冲澡与旧衬衫", d: "把随机输赢绑定进仪式化的“斋戒沐浴”与战袍，强化了条件反射与控制错觉。" },
        ];
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 04 / 04 · 条件线索劫持</div>' +
          '<h4 class="bp-slide-title">为什么还没走进赌场，方向盘已经被抢走了？</h4>' +
          '<p class="bp-slide-text">点击下方三个真实生活线索，看过度敏化的伏隔核如何绕过理智直接拉响渴求：</p>' +
          '<div class="bp-toggle-row">' +
          cues.map(function (c, i) {
            return '<button type="button" class="bp-chip' + (i === state.cueIdx ? " is-on" : "") + '" data-b1e6-cue="' + i + '">' + c.t + "</button>";
          }).join("") +
          '</div>' +
          '<div class="bp-callout is-danger"><strong>' + cues[state.cueIdx].t + '：</strong>' + cues[state.cueIdx].d + '</div>' +
          '<div class="bp-cite">《熔ける》第三章实录 × 神经线索敏化机制（Cue-Induced Craving）</div>';
      }

      root.innerHTML = wrapDeck("b1e6", "大脑解剖课件 · 4 页三维互动精讲", "四味毒药拆解：大脑是如何被“意外惊喜”接管的", 4, state.slide, buildBrainAtlasStage("b1e6", baseDir, state.view, brainCfg), slideHtml);
      bindCommon(root, 4, MAP, state, render);
      root.querySelectorAll("[data-b1e6-rew]").forEach(function (b) { b.addEventListener("click", function () { state.rewardMode = b.getAttribute("data-b1e6-rew"); render(); }); });
      root.querySelectorAll("[data-b1e6-acct]").forEach(function (b) { b.addEventListener("click", function () { state.acctMode = b.getAttribute("data-b1e6-acct"); render(); }); });
      var sEl = root.querySelector("[data-b1e6-stg]");
      if (sEl) sEl.addEventListener("input", function () { state.stage = Number(this.value); render(); });
      root.querySelectorAll("[data-b1e6-cue]").forEach(function (b) { b.addEventListener("click", function () { state.cueIdx = Number(b.getAttribute("data-b1e6-cue")); render(); }); });
    }
    render();
  }

  /* =====================================================================
   * BOOK 1 VOL.3 — LAB C (EP18): 大脑三区全面失守 × 交易室双激素陷阱
   * ===================================================================== */
  function mountB1Ep18Lab(root, baseDir) {
    var state = { slide: 0, view: "dti", leadMs: -1800, insulaGroup: "healthy", sleepMode: "deprived", hormone: "testosterone" };
    var MAP = { nacc: 0, vta: 0, insula: 1, pfc: 2, acc: 2, amygdala: 3 };

    function render() {
      var pfcLv = 0.45, accLv = 0.45, insLv = 0.45, naccLv = 0.55, vtaLv = 0.55, amygLv = 0.40;
      var dopaSpeed = 1.4, dopaOp = 0.85, brakeOp = 0.60, brakeBroken = false, badge = "", act = {};

      if (state.slide === 0) {
        // Decision timeline: -2500ms to +500ms around finger press (0ms)
        var t = state.leadMs;
        if (t <= -2100) {
          naccLv = 0.35; vtaLv = 0.42; pfcLv = 0.52; accLv = 0.48; dopaSpeed = 2.0;
          badge = "t = " + (t / 1000).toFixed(1) + " 秒：开牌前基线扫描";
        } else if (t < 0) {
          naccLv = 0.96; vtaLv = 0.90; pfcLv = 0.24; accLv = 0.26; dopaSpeed = 0.48; brakeBroken = true; brakeOp = 0.26;
          badge = "t = " + (t / 1000).toFixed(1) + " 秒：伏隔核提前两秒抢跑拉满油门";
        } else {
          naccLv = 0.84; vtaLv = 0.72; pfcLv = 0.82; accLv = 0.50; dopaSpeed = 0.95; brakeOp = 0.72;
          badge = "t = +" + (t / 1000).toFixed(1) + " 秒：手指按下后，前额叶才赶来编借口";
        }
        act = { nacc: true, pfc: t >= 0, vta: t > -2100 };
      } else if (state.slide === 1) {
        var healthy = state.insulaGroup === "healthy";
        insLv = healthy ? 0.96 : 0.08;
        naccLv = healthy ? 0.88 : 0.24;
        pfcLv = healthy ? 0.32 : 0.88;
        accLv = healthy ? 0.30 : 0.84;
        brakeOp = healthy ? 0.30 : 0.86;
        brakeBroken = healthy;
        dopaSpeed = healthy ? 0.62 : 2.6;
        badge = healthy ? "健康脑岛组：差一点就赢与连开五红瞬间触发错觉" : "脑岛受损对照组：对赌徒谬误与差点就赢完全免疫";
        act = { insula: true, nacc: healthy, pfc: !healthy };
      } else if (state.slide === 2) {
        var dep = state.sleepMode === "deprived";
        pfcLv = dep ? 0.16 : 0.90;
        accLv = dep ? 0.18 : 0.86;
        insLv = dep ? 0.14 : 0.88;
        naccLv = dep ? 0.96 : 0.30;
        vtaLv = dep ? 0.92 : 0.32;
        brakeOp = dep ? 0.18 : 0.92;
        brakeBroken = dep;
        dopaSpeed = dep ? 0.45 : 2.5;
        badge = dep ? "连续熬夜 24–48 小时：油门焊死，恐惧静音，刹车断线" : "睡足 8 小时对照：前额叶与脑岛正常协同踩刹车";
        act = { pfc: true, insula: true, nacc: dep };
      } else {
        var isTesto = state.hormone === "testosterone";
        if (isTesto) {
          naccLv = 0.96; vtaLv = 0.94; pfcLv = 0.28; insLv = 0.16; amygLv = 0.24; accLv = 0.25;
          dopaSpeed = 0.46; brakeBroken = true; brakeOp = 0.25;
          badge = "连胜飙升睾酮：赢家效应烧穿风险过滤器";
          act = { nacc: true, vta: true, pfc: true };
        } else {
          amygLv = 0.98; accLv = 0.22; pfcLv = 0.18; naccLv = 0.78; insLv = 0.62; vtaLv = 0.64;
          dopaSpeed = 0.72; brakeBroken = true; brakeOp = 0.20;
          badge = "长期连败皮质醇 +70%：前额叶压垮，陷入绝望隧道视野";
          act = { amygdala: true, pfc: true, acc: true };
        }
      }

      var brainCfg = {
        modeBadge: badge, dopaSpeed: dopaSpeed, dopaOpacity: dopaOp, brakeOpacity: brakeOp, brakeBroken: brakeBroken,
        regions: {
          pfc:      { level: pfcLv,  color: pfcLv > 0.5 ? "#69c4ff" : "#5e758f", active: !!act.pfc },
          acc:      { level: accLv,  color: accLv > 0.5 ? "#57d4cb" : "#647a90", active: !!act.acc },
          insula:   { level: insLv,  color: insLv > 0.5 ? "#ff9f43" : "#64748b", active: !!act.insula },
          nacc:     { level: naccLv, color: "#ff4e3d", active: !!act.nacc },
          vta:      { level: vtaLv,  color: "#ff8c42", active: !!act.vta },
          amygdala: { level: amygLv, color: "#f05675", active: !!act.amygdala },
        },
      };

      var slideHtml = "";
      if (state.slide === 0) {
        var secStr = (state.leadMs > 0 ? "+" : "") + (state.leadMs / 1000).toFixed(1) + " 秒";
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 01 / 04 · 斯坦福 fMRI 时间轴</div>' +
          '<h4 class="bp-slide-title">伏隔核比理智早整整 2 秒抢跑，前额叶只在事后写公关稿</h4>' +
          '<p class="bp-slide-text">拖动下注前后的时间轴（0.0 秒为手指按下押注瞬间）：库南与克努森扫描发现，受试者犯下盲目追高错误前两秒，<strong>伏隔核（NAcc）</strong>已猛烈亮起，理性前额叶是在按下之后才匆忙编造体面借口。</p>' +
          '<div class="bp-ctrl-box">' +
          '  <label class="bp-slider-row"><span>距离手指按下高风险押注时间</span><strong>' + secStr + '</strong></label>' +
          '  <input type="range" min="-2500" max="500" step="100" value="' + state.leadMs + '" data-b1e18-ms class="bp-range">' +
          '  <div class="bp-meters">' +
          '    <div class="bp-meter"><span>伏隔核抢跑放电（NAcc）</span><b>' + Math.round(naccLv * 100) + '%</b><div class="bp-bar"><i class="is-hot" style="width:' + Math.round(naccLv * 100) + '%"></i></div></div>' +
          '    <div class="bp-meter"><span>前额叶事后解释（PFC）</span><b>' + Math.round(pfcLv * 100) + '%</b><div class="bp-bar"><i class="is-cool" style="width:' + Math.round(pfcLv * 100) + '%"></i></div></div>' +
          '  </div>' +
          '</div>' +
          '<div class="bp-cite">Kuhnen &amp; Knutson (2005), <em>Neuron</em> · The Neural Basis of Financial Risk Taking</div>';
      } else if (state.slide === 1) {
        var h = state.insulaGroup === "healthy";
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 02 / 04 · 剑桥脑损伤对照实验</div>' +
          '<h4 class="bp-slide-title">脑岛的双重背叛：所谓“手气和牌路第六感”全是脑岛代工的幻觉</h4>' +
          '<p class="bp-slide-text">切换两组实验受试者，面对“差点就赢（Near-Miss）”和“连开五把红（赌徒谬误）”，观察大脑反应差异：</p>' +
          '<div class="bp-toggle-row">' +
          '  <button type="button" class="bp-chip' + (h ? " is-on" : "") + '" data-b1e18-ins="healthy">健康脑岛受试者（井川同款）</button>' +
          '  <button type="button" class="bp-chip' + (!h ? " is-on" : "") + '" data-b1e18-ins="lesion">脑岛受损对照组</button>' +
          '</div>' +
          '<div class="bp-callout ' + (h ? "is-danger" : "is-safe") + '">' +
          (h ? "<strong>两种错觉全中招：</strong>健康脑岛在高频随机波动下会制造强烈“快中了、该翻红了”的神经幻觉，把井川牢牢锁在“魔法时刻”和牌路玄学里。" : "<strong>对赌徒谬误完全免疫：</strong>脑岛受损患者面对连开五红或差一格中奖时，像冷静的数学模型一样明白每一把彼此独立，绝不因此疯狂加注。") +
          '</div>' +
          '<div class="bp-cite">Clark, Studer, Bruss, Tranel &amp; Bechara (2014), <em>PNAS</em></div>';
      } else if (state.slide === 2) {
        var d = state.sleepMode === "deprived";
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 03 / 04 · 通宵熬夜剪断刹车线</div>' +
          '<h4 class="bp-slide-title">滴酒未沾只喝黑咖啡，为什么连熬 48 小时等于亲手拔掉刹车？</h4>' +
          '<p class="bp-slide-text">前额叶是全脑最耗能的区域，一缺觉就率先罢工。切换睡眠状态，对比高风险博弈时的大脑扫描图：</p>' +
          '<div class="bp-toggle-row">' +
          '  <button type="button" class="bp-chip' + (!d ? " is-on" : "") + '" data-b1e18-slp="rested">睡足 8 小时对照</button>' +
          '  <button type="button" class="bp-chip' + (d ? " is-on" : "") + '" data-b1e18-slp="deprived">连熬 24–48 小时不合眼</button>' +
          '</div>' +
          '<div class="bp-callout ' + (d ? "is-danger" : "is-safe") + '">' +
          (d ? "<strong>双向畸变同时触发：</strong>面对暴富时伏隔核与 vmPFC 异常亢奋（更贪），面对巨亏时脑岛厌恶大幅衰减（不怕死），前额叶控制回路直接下线。" : "<strong>制衡机制完好：</strong>前额叶冷静核算长期赔率，脑岛对巨额潜在亏损保持高敏警戒，及时叫停高危加注。") +
          '</div>' +
          '<div class="bp-cite">Venkatraman et al. (2007), <em>Journal of Neuroscience</em> · 杜克 × 新加坡国立大学联合实验</div>';
      } else {
        var t = state.hormone === "testosterone";
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 04 / 04 · 伦敦金融城唾液实测</div>' +
          '<h4 class="bp-slide-title">双激素陷阱：连胜靠睾酮吹起狂妄，连败靠皮质醇逼出绝望</h4>' +
          '<p class="bp-slide-text">切换交易大厅与澳门贵宾厅里的两种极端荷尔蒙状态（科茨在《冒险与直觉》中直接将井川意高列为经典研究标本）：</p>' +
          '<div class="bp-toggle-row">' +
          '  <button type="button" class="bp-chip' + (t ? " is-on" : "") + '" data-b1e18-hor="testosterone">连胜暴涨 · 睾酮赢家效应</button>' +
          '  <button type="button" class="bp-chip' + (!t ? " is-on" : "") + '" data-b1e18-hor="cortisol">长期剧烈亏损 · 皮质醇 +70%</button>' +
          '</div>' +
          '<div class="bp-callout is-danger">' +
          (t ? "<strong>狂妄迷雾烧穿风控：</strong>澳门永利 4.5 小时 150 万滚到 22 亿、首尔 4 天 3000 万翻到近 9 亿——连胜推高睾酮，风险厌恶度暴跌，总以为顺手就能冲上 100 亿。" : "<strong>隧道视野窒息决策：</strong>持续亏损让压力激素皮质醇飙升近 70%，严重抑制前额叶功能，眼前再无家族与法律，只剩“立刻止痛翻本”的单一冲动。") +
          '</div>' +
          '<div class="bp-cite">Coates &amp; Herbert (2008), <em>PNAS</em> · 伦敦交易员 8 日唾液实测 × 《冒险与直觉》</div>';
      }

      root.innerHTML = wrapDeck("b1e18", "大脑解剖课件 · 4 页三维互动精讲", "大脑三区失守与双激素陷阱：从两秒抢跑到隧道视野", 4, state.slide, buildBrainAtlasStage("b1e18", baseDir, state.view, brainCfg), slideHtml);
      bindCommon(root, 4, MAP, state, render);
      var msEl = root.querySelector("[data-b1e18-ms]");
      if (msEl) msEl.addEventListener("input", function () { state.leadMs = Number(this.value); render(); });
      root.querySelectorAll("[data-b1e18-ins]").forEach(function (b) { b.addEventListener("click", function () { state.insulaGroup = b.getAttribute("data-b1e18-ins"); render(); }); });
      root.querySelectorAll("[data-b1e18-slp]").forEach(function (b) { b.addEventListener("click", function () { state.sleepMode = b.getAttribute("data-b1e18-slp"); render(); }); });
      root.querySelectorAll("[data-b1e18-hor]").forEach(function (b) { b.addEventListener("click", function () { state.hormone = b.getAttribute("data-b1e18-hor"); render(); }); });
    }
    render();
  }

  /* =====================================================================
   * BOOK 2 — LAB 1 (EP02): 热冷共情鸿沟 × 四人责任分散 · 3D 大脑解剖课件
   * ===================================================================== */
  function mountEp02BrainLab(root, baseDir) {
    var state = { slide: 0, view: "nature", heat: 18, lockMode: "bookie", gates: [true, true, true, true] };
    var MAP = { pfc: 0, nacc: 0, vta: 0, acc: 1, insula: 1, amygdala: 0 };

    function render() {
      var h = state.heat / 100;
      var pfcLv = Math.max(0.14, 0.92 - h * 0.76);
      var dopaLv = Math.min(0.98, 0.22 + h * 0.76);
      var amygLv = Math.min(0.94, 0.20 + h * 0.72);
      var accLv = state.slide === 1 ? (state.lockMode === "bank" ? 0.88 : 0.24) : Math.max(0.18, 0.85 - h * 0.65);

      var brainCfg = {
        modeBadge: state.slide === 0
          ? (state.heat < 35 ? "冷状态（3 月 10 日发短信前）" : state.heat < 70 ? "升温期（连输追损启动）" : "热状态（前额叶刹车掉线）")
          : state.slide === 1
          ? (state.lockMode === "bank" ? "外部硬锁生效 · 无需靠热状态自律" : "把钥匙交回庄家 · 热状态一秒撕毁")
          : "责任分散 · 四道外部防线经单点过滤",
        dopaSpeed: Math.max(0.50, 2.9 - dopaLv * 2.3),
        dopaOpacity: 0.35 + dopaLv * 0.62,
        brakeOpacity: 0.20 + pfcLv * 0.75,
        brakeBroken: pfcLv < 0.42,
        regions: {
          pfc:      { level: pfcLv,  color: pfcLv > 0.5 ? "#69c4ff" : "#5a7691", active: state.slide === 0 || state.slide === 1 },
          acc:      { level: accLv,  color: accLv > 0.5 ? "#57d4cb" : "#788fa6", active: state.slide === 1 },
          insula:   { level: 0.30,   color: "#9aa8ba", active: false },
          nacc:     { level: dopaLv, color: "#ff4e3d", active: state.slide === 0 },
          vta:      { level: dopaLv, color: "#ff8c42", active: state.slide === 0 },
          amygdala: { level: amygLv, color: "#f05675", active: state.slide === 0 && state.heat >= 55 },
        },
      };

      var slideHtml = "";
      if (state.slide === 0) {
        var pfcPct = Math.round(pfcLv * 100), urgePct = Math.round(dopaLv * 100);
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 01 / 03 · 机制演示</div>' +
          '<h4 class="bp-slide-title">热冷共情鸿沟：为什么清醒时的自己算不准上头后的自己？</h4>' +
          '<p class="bp-slide-text">2022 年 3 月 10 日，水原在冷静状态下发短信求庄家把周额度从 30 万美元砍到 10 万美元，承认“30 万我会太乱来”。拖动滑块，看情绪升温如何把方向盘从<strong>前额叶（PFC）</strong>抢交给<strong>伏隔核（NAcc）</strong>：</p>' +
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
          (isBank ? "<strong>物理隔离生效：</strong>即便深夜热状态下冲动飙升，账户绑定在资金本人手机上、单笔转账需要本人回拨核验，前额叶离线也无法划走 5848 账户里的一分钱。" : "<strong>防线一秒击穿：</strong>庄家靠水原持续下注赚钱。只要水原在热状态下发一句“再加一次”，庄家当天就回“办好了 ✓”，3 月 10 日的 10 万美元封顶形同虚设。") +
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
          (openCount === 0 ? "<strong>独立校验通道 = 0 条：</strong>四位专家都在旁边，却默认“别人应该核过了”，再加上水原一句“那是私人账户”，四重防线退化成零。" : "<strong>已打通 " + openCount + " 条直连核验通道：</strong>只要任意一位专业顾问绕开中间人直接核对一次账户清单，2021 年 11 月第一笔 40,010 美元扣款就会暴露。") +
          '</div>' +
          '<div class="bp-cite">Darley &amp; Latané (1968), <em>JPSP</em> · 旁观者责任分散 × 宣誓书第 24–31 页</div>';
      }

      root.innerHTML = wrapDeck("ep02", "大脑解剖课件 · 3 页三维互动精讲", "从清醒限额到四重失守：热冷共情鸿沟演示台", 3, state.slide, buildBrainAtlasStage("ep02", baseDir, state.view, brainCfg), slideHtml);
      bindCommon(root, 3, MAP, state, render);
      var heatEl = root.querySelector("[data-ep02-heat]");
      if (heatEl) heatEl.addEventListener("input", function () { state.heat = Number(this.value); render(); });
      root.querySelectorAll("[data-ep02-lock]").forEach(function (b) { b.addEventListener("click", function () { state.lockMode = b.getAttribute("data-ep02-lock"); render(); }); });
      root.querySelectorAll("[data-ep02-gate]").forEach(function (b) { b.addEventListener("click", function () { var i = Number(b.getAttribute("data-ep02-gate")); state.gates[i] = !state.gates[i]; render(); }); });
    }
    render();
  }

  /* =====================================================================
   * BOOK 2 — LAB 2 (EP03): 赌博成瘾四大核心神经机制 · 5 页三维解剖课件
   * ===================================================================== */
  function mountEp03BrainLab(root, baseDir) {
    var state = { slide: 0, view: "dti", payMode: "bump", winProb: 50, betCount: 19000, chaseMode: "chase" };
    var MAP = { insula: 0, vta: 1, nacc: 2, acc: 3, pfc: 3, amygdala: 4 };

    function render() {
      var insLv = 0.25, vtaLv = 0.45, naccLv = 0.55, accLv = 0.45, pfcLv = 0.45, amygLv = 0.35;
      var dopaSpeed = 1.5, dopaOp = 0.80, brakeOp = 0.65, brakeBroken = false, badge = "", act = {};

      if (state.slide === 0) {
        var isCash = state.payMode === "cash";
        insLv = isCash ? 0.96 : 0.12; naccLv = isCash ? 0.38 : 0.84; pfcLv = isCash ? 0.80 : 0.34;
        brakeOp = isCash ? 0.85 : 0.32; brakeBroken = !isCash; dopaSpeed = isCash ? 2.5 : 1.0;
        badge = isCash ? "掏真现金：脑岛痛觉红灯亮起" : "电话喊 bump：脑岛痛觉几乎熄灭";
        act = { insula: true, nacc: !isCash };
      } else if (state.slide === 1) {
        var p = state.winProb / 100, unc = 4 * p * (1 - p);
        vtaLv = 0.20 + unc * 0.80; naccLv = 0.24 + unc * 0.74;
        dopaSpeed = Math.max(0.42, 2.8 - unc * 2.35); dopaOp = 0.30 + unc * 0.70;
        badge = "胜率 " + state.winProb + "% · 悬念放电强度 " + Math.round(unc * 100) + "%";
        act = { vta: true, nacc: true };
      } else if (state.slide === 2) {
        var ratio = Math.log10(Math.max(10, state.betCount)) / Math.log10(19000);
        naccLv = 0.30 + ratio * 0.68; vtaLv = 0.35 + ratio * 0.58; pfcLv = Math.max(0.18, 0.85 - ratio * 0.62);
        dopaSpeed = Math.max(0.50, 2.5 - ratio * 1.95); brakeBroken = ratio > 0.68;
        badge = "累计 " + state.betCount.toLocaleString("en-US") + " 笔 · 渴望与快感彻底劈叉";
        act = { nacc: true, vta: true };
      } else if (state.slide === 3) {
        var isChase = state.chaseMode === "chase";
        accLv = isChase ? 0.14 : 0.94; pfcLv = isChase ? 0.16 : 0.88; naccLv = isChase ? 0.96 : 0.30; amygLv = isChase ? 0.86 : 0.25;
        brakeOp = isChase ? 0.18 : 0.92; brakeBroken = isChase; dopaSpeed = isChase ? 0.45 : 2.6;
        badge = isChase ? "连输追损（last last last）：ACC 刹车失灵" : "正常止损：ACC 冲突监测灯亮起";
        act = { acc: true, pfc: true, nacc: isChase };
      } else {
        insLv = 0.14; vtaLv = 0.92; naccLv = 0.95; accLv = 0.18; pfcLv = 0.20; amygLv = 0.78;
        dopaSpeed = 0.55; dopaOp = 0.95; brakeOp = 0.22; brakeBroken = true;
        badge = "全回路总览：四条神经机制叠加驱动 19,000 次下注";
        act = { insula: true, vta: true, nacc: true, acc: true };
      }

      var brainCfg = {
        modeBadge: badge, dopaSpeed: dopaSpeed, dopaOpacity: dopaOp, brakeOpacity: brakeOp, brakeBroken: brakeBroken,
        regions: {
          pfc:      { level: pfcLv,  color: pfcLv > 0.5 ? "#69c4ff" : "#5a728a", active: !!act.pfc },
          acc:      { level: accLv,  color: accLv > 0.5 ? "#57d4cb" : "#708599", active: !!act.acc },
          insula:   { level: insLv,  color: insLv > 0.5 ? "#ff9f43" : "#64748b", active: !!act.insula },
          nacc:     { level: naccLv, color: "#ff4e3d", active: !!act.nacc },
          vta:      { level: vtaLv,  color: "#ff8c42", active: !!act.vta },
          amygdala: { level: amygLv, color: "#f05675", active: !!act.amygdala },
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
        var prob = state.winProb, uncPct = Math.round(4 * (prob / 100) * (1 - prob / 100) * 100);
        var pts = [];
        for (var x = 0; x <= 100; x += 5) pts.push((16 + x * 2.28).toFixed(1) + "," + (74 - (4 * (x / 100) * (1 - x / 100)) * 56).toFixed(1));
        var curX = (16 + prob * 2.28).toFixed(1), curY = (74 - (uncPct / 100) * 56).toFixed(1);
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 02 / 05 · 悬念倒 U 曲线</div>' +
          '<h4 class="bp-slide-title">最让大脑欲罢不能的，恰恰是“50% 胜、50% 负”的最大悬念</h4>' +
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
        var logR = (Math.log10(Math.max(10, state.betCount)) - 1) / (Math.log10(19000) - 1);
        var wantPct = Math.round(28 + logR * 69), likePct = Math.round(78 - logR * 62);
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
          '<div class="bp-cite">Robinson &amp; Berridge (2008), <em>Phil. Trans. R. Soc. B</em> (PMID 18640920)</div>';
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
          (chase ? "<strong>ACC 刹车灯熄灭：</strong>眼前每多亏一笔，“把亏的赢回来”反而盖过了理智算账，赢回 47,260 美元也没有拿去填大谷的 5848 坑，而是隔天继续加码。" : "<strong>ACC 正常报警：</strong>前扣带回捕捉到“继续下注会扩大不可承受损失”的冲突信号，协同前额叶终止下注动作。") +
          '</div>' +
          '<div class="bp-cite">Campbell-Meiklejohn et al. (2008), <em>Biological Psychiatry</em> (PMID 17662257)</div>';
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

      root.innerHTML = wrapDeck("ep03", "大脑解剖课件 · 5 页三维互动精讲", "赊账下注时，大脑里亮起和熄灭的四块区域", 5, state.slide, buildBrainAtlasStage("ep03", baseDir, state.view, brainCfg), slideHtml);
      bindCommon(root, 5, MAP, state, render);
      root.querySelectorAll("[data-ep03-pay]").forEach(function (b) { b.addEventListener("click", function () { state.payMode = b.getAttribute("data-ep03-pay"); render(); }); });
      var probEl = root.querySelector("[data-ep03-prob]");
      if (probEl) probEl.addEventListener("input", function () { state.winProb = Number(this.value); render(); });
      var betsEl = root.querySelector("[data-ep03-bets]");
      if (betsEl) betsEl.addEventListener("input", function () { state.betCount = Number(this.value); render(); });
      root.querySelectorAll("[data-ep03-chase]").forEach(function (b) { b.addEventListener("click", function () { state.chaseMode = b.getAttribute("data-ep03-chase"); render(); }); });
    }
    render();
  }

  /* =====================================================================
   * BOOK 2 — LAB 3 (EP07): 成瘾大脑重塑 × 联邦量刑指南 25 级 · 4 页三维课件
   * ===================================================================== */
  function mountEp07BrainLab(root, baseDir) {
    var state = { slide: 0, view: "nature", brainState: "addicted", cycleStep: 1, agonistOn: true, uLoss: true, uInst: true, uGroup: true, uPlea: true, uZero: true };
    var MAP = { nacc: 0, pfc: 0, amygdala: 1, vta: 2, acc: 3, insula: 0 };

    function render() {
      var isAdd = state.brainState === "addicted";
      var pfcLv = 0.35, accLv = 0.35, insLv = 0.25, naccLv = 0.45, vtaLv = 0.55, amygLv = 0.45;
      var dopaSpeed = 1.5, dopaOp = 0.72, brakeOp = 0.55, brakeBroken = false, badge = "", act = {};

      if (state.slide === 0) {
        naccLv = isAdd ? 0.22 : 0.86; pfcLv = isAdd ? 0.26 : 0.88; brakeOp = isAdd ? 0.28 : 0.86; brakeBroken = isAdd; dopaSpeed = isAdd ? 2.8 : 1.5;
        badge = isAdd ? "重度赌博重塑态：腹侧纹状体奖赏明显钝化" : "健康大脑基线：普通日常奖励即可激活纹状体";
        act = { nacc: true, pfc: true };
      } else if (state.slide === 1) {
        amygLv = state.cycleStep === 1 || state.cycleStep === 3 ? 0.96 : 0.52; naccLv = state.cycleStep === 2 ? 0.92 : 0.38; pfcLv = 0.26;
        brakeBroken = true; dopaSpeed = state.cycleStep === 2 ? 0.50 : 1.9;
        badge = "情绪逃避路径（Pathway 2）：赌博变成焦虑止痛药";
        act = { amygdala: true, nacc: state.cycleStep === 2 };
      } else if (state.slide === 2) {
        var on = state.agonistOn;
        vtaLv = on ? 0.96 : 0.34; naccLv = on ? 0.94 : 0.36; pfcLv = on ? 0.30 : 0.82;
        dopaSpeed = on ? 0.45 : 2.6; dopaOp = on ? 0.96 : 0.38; brakeBroken = on;
        badge = on ? "D2/D3 受体激动剂激活：无赌史患者突发强迫赌博" : "停用药物基线：强迫冲动随之回落";
        act = { vta: true, nacc: true };
      } else {
        pfcLv = 0.72; accLv = 0.78; naccLv = 0.62; vtaLv = 0.60;
        badge = "法庭账本：医学归因 vs 联邦量刑指南 25 级计算";
        act = { pfc: true, acc: true };
      }

      var brainCfg = {
        modeBadge: badge, dopaSpeed: dopaSpeed, dopaOpacity: dopaOp, brakeOpacity: brakeOp, brakeBroken: brakeBroken,
        regions: {
          pfc:      { level: pfcLv,  color: pfcLv > 0.5 ? "#69c4ff" : "#5e758d", active: !!act.pfc },
          acc:      { level: accLv,  color: accLv > 0.5 ? "#57d4cb" : "#6c8296", active: !!act.acc },
          insula:   { level: insLv,  color: "#8ea0b5", active: false },
          nacc:     { level: naccLv, color: state.slide === 0 && isAdd ? "#8a5a52" : "#ff4e3d", active: !!act.nacc },
          vta:      { level: vtaLv,  color: "#ff8c42", active: !!act.vta },
          amygdala: { level: amygLv, color: "#f05675", active: !!act.amygdala },
        },
      };

      var slideHtml = "";
      if (state.slide === 0) {
        slideHtml =
          '<div class="bp-slide-kicker">SLIDE 01 / 04 · 神经重塑机制</div>' +
          '<h4 class="bp-slide-title">奖赏钝化：为什么赢几千块已经拉不动大脑？</h4>' +
          '<p class="bp-slide-text">Reuter 等人（2005, <em>Nature Neuroscience</em>）发现：重度病态赌徒在面对常规赢钱刺激时，<strong>腹侧纹状体（NAcc）与腹内侧前额叶（vmPFC）</strong>的激活幅度反而显著低于健康人——高额赌注把日常阈值磨钝了。</p>' +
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
          '<h4 class="bp-slide-title">情绪逃避型赌徒（Pathway 2）：坐上赌桌为了麻痹痛苦，早已无关寻乐</h4>' +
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
          (ag ? "<strong>VTA → NAcc 回路过载：</strong>说明赌博障碍在医学上是真实可被生物开关触发的大脑回路病变，也是 2013 年 DSM-5 将其正式归入“物质相关与成瘾障碍”的关键证据。" : "<strong>神经回路复位：</strong>药物撤除后强迫下注行为随之停止，进一步证实决定冲动强度的底层阀门位于中脑边缘多巴胺系统。") +
          '</div>' +
          '<div class="bp-cite">Dodd et al. (2005), <em>Archives of Neurology</em> (PMID 16009751)</div>';
      } else {
        var lvl = 7 + (state.uLoss ? 20 : 0) + (state.uInst ? 2 : 0) + (state.uGroup ? 1 : 0) - (state.uPlea ? 3 : 0) - (state.uZero ? 2 : 0);
        var RANGE = { 7: "0–6", 10: "6–12", 12: "10–16", 20: "33–41", 22: "41–51", 23: "46–57", 24: "51–63", 25: "57–71", 26: "63–78", 27: "70–87", 28: "78–97", 29: "87–108", 30: "97–121" };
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

      root.innerHTML = wrapDeck("ep07", "大脑解剖课件 · 4 页三维互动精讲", "成瘾重塑的大脑，为什么没能换来 18 个月轻判？", 4, state.slide, buildBrainAtlasStage("ep07", baseDir, state.view, brainCfg), slideHtml);
      bindCommon(root, 4, MAP, state, render);
      root.querySelectorAll("[data-ep07-brain]").forEach(function (b) { b.addEventListener("click", function () { state.brainState = b.getAttribute("data-ep07-brain"); render(); }); });
      root.querySelectorAll("[data-ep07-step]").forEach(function (b) { b.addEventListener("click", function () { state.cycleStep = Number(b.getAttribute("data-ep07-step")); render(); }); });
      root.querySelectorAll("[data-ep07-ag]").forEach(function (b) { b.addEventListener("click", function () { state.agonistOn = b.getAttribute("data-ep07-ag") === "1"; render(); }); });
      root.querySelectorAll("[data-u]").forEach(function (chk) { chk.addEventListener("change", function () { state[chk.getAttribute("data-u")] = chk.checked; render(); }); });
    }
    render();
  }

  function wrapDeck(uid, badge, title, total, cur, atlasHtml, slideHtml) {
    var dots = [];
    for (var i = 0; i < total; i++) {
      dots.push('<button type="button" class="bp-dot-btn' + (i === cur ? " is-cur" : "") + '" data-bp-go="' + i + '" aria-label="第 ' + (i + 1) + ' 页"></button>');
    }
    return (
      '<div class="bp-shell">' +
      '  <div class="bp-head">' +
      '    <div><span class="bp-badge">' + esc(badge) + '</span><h3 class="bp-title">' + esc(title) + '</h3></div>' +
      '    <div class="bp-dots">' + dots.join("") + '</div>' +
      '  </div>' +
      '  <div class="bp-grid-2">' +
      atlasHtml +
      '    <div class="bp-slide-pane">' +
      '      <div class="bp-slide-card">' + slideHtml + '</div>' +
      '      <div class="bp-nav-row">' +
      '        <button type="button" class="bp-nav-btn" data-bp-prev ' + (cur === 0 ? "disabled" : "") + '>← 上一页</button>' +
      '        <span class="bp-page-num">第 ' + (cur + 1) + ' / ' + total + ' 页</span>' +
      '        <button type="button" class="bp-nav-btn is-primary" data-bp-next ' + (cur === total - 1 ? "disabled" : "") + '>下一页 →</button>' +
      '      </div>' +
      '    </div>' +
      '  </div>' +
      '</div>'
    );
  }

  function bindCommon(root, totalSlides, regionMap, state, renderFn) {
    root.querySelectorAll("[data-bp-view]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var v = btn.getAttribute("data-bp-view");
        if (v && v !== state.view) { state.view = v; renderFn(); }
      });
    });
    root.querySelectorAll("[data-bp-go]").forEach(function (btn) {
      btn.addEventListener("click", function () { state.slide = Number(btn.getAttribute("data-bp-go")); renderFn(); });
    });
    var prev = root.querySelector("[data-bp-prev]");
    var next = root.querySelector("[data-bp-next]");
    if (prev) prev.addEventListener("click", function () { if (state.slide > 0) { state.slide--; renderFn(); } });
    if (next) next.addEventListener("click", function () { if (state.slide < totalSlides - 1) { state.slide++; renderFn(); } });
    root.querySelectorAll(".bp-region").forEach(function (g) {
      function jump() {
        var r = g.getAttribute("data-region");
        if (r && regionMap[r] != null) { state.slide = regionMap[r]; renderFn(); }
      }
      g.addEventListener("click", jump);
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); jump(); } });
    });
  }

  function initBrainLabs() {
    document.querySelectorAll("[data-brain-lab]").forEach(function (el) {
      var id = el.getAttribute("data-brain-lab");
      var baseDir = el.getAttribute("data-brain-base") || "./assets/brain/";
      if (id === "b1-ep01") mountB1Ep01Lab(el, baseDir);
      else if (id === "b1-ep06") mountB1Ep06Lab(el, baseDir);
      else if (id === "b1-ep18") mountB1Ep18Lab(el, baseDir);
      else if (id === "b2-ep02") mountEp02BrainLab(el, baseDir);
      else if (id === "b2-ep03") mountEp03BrainLab(el, baseDir);
      else if (id === "b2-ep07") mountEp07BrainLab(el, baseDir);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initBrainLabs);
  } else {
    initBrainLabs();
  }
})();
