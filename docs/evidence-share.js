/* Book 2 Evidence Share Card Engine (Courtroom Proofs + Study Desk & Album Baseball Dossier Cards)
 * Outputs 1080x1350 (4:5 vertical, 2x Retina) PNGs with real proof/card artwork, verbatim text,
 * source page citation, scannable deep-link QR code, and in-site landing handler.
 * Zero third-party requests, offline-first, static-subdirectory-safe.
 */
(function () {
  "use strict";

  const CANONICAL_BASE = "https://goupenguin.github.io/deepread-studio/";
  const CARD_W = 1080;
  const CARD_H = 1350;
  const BOOK_TITLE = "《本垒失守》";
  const AUTHOR_CREDIT = "挖矿小企鹅 @goupenguin";

  // Build-time inline hook (mirrors tools/reader-share.js):
  // build script can replace the placeholder below with contents of tools/evidence-qr.json.
  const INLINE_QR = /* EVIDENCE_QR */ {};
  const QR_CACHE = Object.assign(
    {},
    INLINE_QR,
    typeof window.EVIDENCE_QR === "object" && window.EVIDENCE_QR ? window.EVIDENCE_QR : {}
  );

  // Verbatim metadata copied directly from tools/desk-locker.js (DOSSIER_CARDS)
  // paired with verified Book 2 episode & paragraph anchors in docs/mizuhara/ep01-ep07.html.
  const DOSSIER_META = {
    "01": {
      no: "01", badge: "★", title: "5848 薪资户", sub: "凤凰城孤岛账户", verdict: "零监控盲区",
      note: "六年未设网银、对经纪与会计全封闭的工资户，成了唯一无人对账的暗门。",
      ep: "ep02.html", epLabel: "EP 02｜那是他的私人账户", anchor: "c2p007"
    },
    "02": {
      no: "02", badge: "◆", title: "Jay Min 球星卡", sub: "32.5 万美元化名包裹", verdict: "套现备用金",
      note: "用盗转资金在 eBay 与 Whatnot 拍下上千张球星卡，化名寄往道奇俱乐部。",
      ep: "ep04.html", epLabel: "EP 04｜寄给 Jay Min 的包裹", anchor: "c4p004"
    },
    "03": {
      no: "03", badge: "◆", title: "六万美元牙医费", sub: "同一笔账收了两次", verdict: "私账试探",
      note: "牙医早已收到大谷信用卡付款，另一张六万美元支票却进了翻译自己的口袋。",
      ep: "ep04.html", epLabel: "EP 04｜寄给 Jay Min 的包裹", anchor: "c4p018"
    },
    "04": {
      no: "04", badge: "★", title: "首尔更衣室", sub: "高尺巨蛋赛后对质", verdict: "谎言崩口",
      note: "向全队坦白赌债散会后，他仍站在储物柜前替毫不知情的大谷翻完了三句提问。",
      ep: "ep01.html", epLabel: "EP 01｜您需要翻译吗？", anchor: "c1p021"
    },
    "05": {
      no: "05", badge: "◆", title: "纽波特比奇盯梢", sub: "庄家路边看见遛狗", verdict: "催债升级",
      note: "失联数日后庄家把电话追到球星住处街角，信用赊账彻底变成现实威胁。",
      ep: "ep03.html", epLabel: "EP 03｜最后，最后，最后一次", anchor: "c3p054"
    },
    "06": {
      no: "06", badge: "◆", title: "最后一次额度", sub: "连发三天 Last One", verdict: "追损失控",
      note: "前扣带皮层刹车失灵时，“最后一把回本”只是大脑向多巴胺借出的下一笔高利贷。",
      ep: "ep03.html", epLabel: "EP 03｜最后，最后，最后一次", anchor: "c3p037"
    },
    "07": {
      no: "07", badge: "★", title: "第 24 通录音", sub: "银行电话里的假本人", verdict: "声纹铁证",
      note: "二十四次致电银行自称账户本人，连球星私人背景问答都能对答如流。",
      ep: "ep02.html", epLabel: "EP 02｜那是他的私人账户", anchor: "c2p044"
    },
    "08": {
      no: "08", badge: "★", title: "0373 验证码", sub: "改绑手机与私人邮箱", verdict: "权限劫持",
      note: "把银行风控最关键的二次核验短码接进自己口袋，彻底绕开本人确认。",
      ep: "ep02.html", epLabel: "EP 02｜那是他的私人账户", anchor: "c2p043"
    },
    "09": {
      no: "09", badge: "◆", title: "1911 维加斯电汇", sub: "单笔五十万洗码通道", verdict: "赌场结算链",
      note: "从 5848 划出的五十万美元整笔汇入庄家关联户 1911，转眼化作维加斯贵宾厅筹码。",
      ep: "ep05.html", epLabel: "EP 05｜从 1911 到拉斯维加斯", anchor: "c5p011"
    },
    "10": {
      no: "10", badge: "★", title: "四页求情信", sub: "哭穷与检方六份铁证", verdict: "叙事破产",
      note: "辩称全天候待命且收入拮据，却被检方调出的银行余额与头等舱账单逐条戳穿。",
      ep: "ep06.html", epLabel: "EP 06｜写给法官的四页信", anchor: "c6p002"
    },
    "11": {
      no: "11", badge: "★", title: "法庭第 10 页", sub: "“您需要翻译吗？”", verdict: "身份反讽",
      note: "替别人开口六年的人站在认罪席上，听见联邦法官按程序问他需不需要一名翻译。",
      ep: "ep01.html", epLabel: "EP 01｜您需要翻译吗？", anchor: "c1p009"
    },
    "12": {
      no: "12", badge: "◆", title: "57 个月联邦实刑", sub: "1,697 万美元追偿令", verdict: "终局落槌",
      note: "一万九千次下注净亏四千零六十八万美元，最终化作四年九个月刑期与天价追偿。",
      ep: "ep07.html", epLabel: "EP 07｜十八个月，四十八个月，五十七个月", anchor: "c7p040"
    }
  };

  const ICON_CARD =
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<rect x="4" y="3" width="16" height="18" rx="2.2"/>' +
      '<path d="M12 8v6.5M9 11.8l3 3 3-3M8 17.5h8"/>' +
    "</svg>";

  // Capture current script URL immediately for optional relative evidence-qr.json lookup
  const SCRIPT_SRC = (document.currentScript && document.currentScript.src) || "";
  let qrFetchPromise = null;

  /* =========================================================================
   * 1. ZERO-DEPENDENCY ISO/IEC 18004 QR ENCODER (Byte Mode, ECC-M, V1-V10)
   *    Used as an offline fallback whenever a URL is not present in QR_CACHE.
   * ========================================================================= */
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function initGf() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGenerator(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const root = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], root);
      }
      poly = next;
    }
    return poly;
  }

  function rsCompute(data, ecLen) {
    const gen = rsGenerator(ecLen);
    const rem = new Uint8Array(ecLen);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ rem[0];
      for (let j = 0; j < ecLen - 1; j++) rem[j] = rem[j + 1];
      rem[ecLen - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecLen; j++) {
          rem[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return rem;
  }

  // ISO/IEC 18004 Table 9 for Error Correction Level M, Versions 1..10:
  // [version, ecPerBlock, [[blockCount, dataCodewords], ...], alignCenters]
  const QR_SPECS_M = [
    null,
    [1, 10, [[1, 16]], []],
    [2, 16, [[1, 28]], [6, 18]],
    [3, 26, [[1, 44]], [6, 22]],
    [4, 18, [[2, 32]], [6, 26]],
    [5, 24, [[2, 43]], [6, 30]],
    [6, 16, [[4, 27]], [6, 34]],
    [7, 18, [[4, 31]], [6, 22, 38]],
    [8, 22, [[2, 38], [2, 39]], [6, 24, 42]],
    [9, 22, [[3, 36], [2, 37]], [6, 26, 46]],
    [10, 26, [[4, 43], [1, 44]], [6, 28, 50]]
  ];

  function toUtf8Bytes(str) {
    if (typeof TextEncoder === "function") {
      return Array.from(new TextEncoder().encode(str));
    }
    const enc = unescape(encodeURIComponent(str));
    const out = [];
    for (let i = 0; i < enc.length; i++) out.push(enc.charCodeAt(i));
    return out;
  }

  function bchFormatM(mask) {
    // ECC Level M = 00 -> 5-bit data = (0 << 3) | mask = mask
    let d = (mask & 7) << 10;
    let r = d;
    for (let i = 14; i >= 10; i--) {
      if ((r >> i) & 1) r ^= 0x537 << (i - 10);
    }
    return ((d | r) ^ 0x5412) & 0x7fff;
  }

  function bchVersion(ver) {
    let d = ver << 12;
    let r = d;
    for (let i = 17; i >= 12; i--) {
      if ((r >> i) & 1) r ^= 0x1f25 << (i - 12);
    }
    return d | r;
  }

  function qrMaskBit(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return ((r >> 1) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function scoreMatrix(mat, size) {
    let pen = 0;
    // Rule 1: adjacent runs >= 5
    for (let r = 0; r < size; r++) {
      let run = 1;
      for (let c = 1; c < size; c++) {
        if (mat[r * size + c] === mat[r * size + c - 1]) {
          run++;
          if (run === 5) pen += 3;
          else if (run > 5) pen += 1;
        } else {
          run = 1;
        }
      }
    }
    for (let c = 0; c < size; c++) {
      let run = 1;
      for (let r = 1; r < size; r++) {
        if (mat[r * size + c] === mat[(r - 1) * size + c]) {
          run++;
          if (run === 5) pen += 3;
          else if (run > 5) pen += 1;
        } else {
          run = 1;
        }
      }
    }
    // Rule 2: 2x2 blocks
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = mat[r * size + c];
        if (v === mat[r * size + c + 1] && v === mat[(r + 1) * size + c] && v === mat[(r + 1) * size + c + 1]) {
          pen += 3;
        }
      }
    }
    // Rule 4: dark ratio
    let dark = 0;
    for (let i = 0; i < size * size; i++) if (mat[i]) dark++;
    const pct = (dark * 100) / (size * size);
    pen += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return pen;
  }

  function encodeQrMatrix(text) {
    const bytes = toUtf8Bytes(String(text || ""));
    let spec = null;
    for (let v = 1; v < QR_SPECS_M.length; v++) {
      const sp = QR_SPECS_M[v];
      let totalData = 0;
      for (const [cnt, dc] of sp[2]) totalData += cnt * dc;
      const countBits = v >= 10 ? 16 : 8;
      const capBits = totalData * 8;
      if (4 + countBits + bytes.length * 8 <= capBits) {
        spec = sp;
        break;
      }
    }
    if (!spec) return null;

    const ver = spec[0];
    const ecLen = spec[1];
    const groups = spec[2];
    const align = spec[3];
    const size = ver * 4 + 17;

    let totalData = 0;
    for (const [cnt, dc] of groups) totalData += cnt * dc;

    // 1. Build data bit stream (Byte mode 0100)
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    pushBits(0b0100, 4);
    pushBits(bytes.length, ver >= 10 ? 16 : 8);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);

    const maxBits = totalData * 8;
    const term = Math.min(4, maxBits - bits.length);
    for (let i = 0; i < term; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataBytes = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      dataBytes.push(b);
    }
    const pads = [0xec, 0x11];
    let pi = 0;
    while (dataBytes.length < totalData) {
      dataBytes.push(pads[pi & 1]);
      pi++;
    }

    // 2. Split into blocks & compute RS EC codewords
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    let maxDc = 0;
    for (const [cnt, dc] of groups) {
      if (dc > maxDc) maxDc = dc;
      for (let b = 0; b < cnt; b++) {
        const blk = dataBytes.slice(offset, offset + dc);
        offset += dc;
        dataBlocks.push(blk);
        ecBlocks.push(rsCompute(blk, ecLen));
      }
    }

    // 3. Interleave data & EC codewords into final bit stream
    const codewords = [];
    for (let i = 0; i < maxDc; i++) {
      for (let b = 0; b < dataBlocks.length; b++) {
        if (i < dataBlocks[b].length) codewords.push(dataBlocks[b][i]);
      }
    }
    for (let i = 0; i < ecLen; i++) {
      for (let b = 0; b < ecBlocks.length; b++) {
        codewords.push(ecBlocks[b][i]);
      }
    }

    // 4. Function patterns & reservation map
    const baseMat = new Uint8Array(size * size);
    const isFunc = new Uint8Array(size * size);
    const setFunc = (r, c, val) => {
      if (r < 0 || r >= size || c < 0 || c >= size) return;
      baseMat[r * size + c] = val ? 1 : 0;
      isFunc[r * size + c] = 1;
    };

    const drawFinder = (tr, tc) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = tr + dr, c = tc + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const inside = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const dark = inside && (
            dr === 0 || dr === 6 || dc === 0 || dc === 6 ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
          );
          setFunc(r, c, dark);
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Alignment patterns
    for (let i = 0; i < align.length; i++) {
      for (let j = 0; j < align.length; j++) {
        const ar = align[i], ac = align[j];
        if (isFunc[ar * size + ac]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dist = Math.max(Math.abs(dr), Math.abs(dc));
            setFunc(ar + dr, ac + dc, dist === 0 || dist === 2);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      if (!isFunc[6 * size + i]) setFunc(6, i, (i & 1) === 0);
      if (!isFunc[i * size + 6]) setFunc(i, 6, (i & 1) === 0);
    }

    // Reserve format info cells & dark module
    for (let i = 0; i <= 8; i++) {
      if (!isFunc[8 * size + i]) setFunc(8, i, 0);
      if (!isFunc[i * size + 8]) setFunc(i, 8, 0);
    }
    for (let i = size - 8; i < size; i++) {
      if (!isFunc[8 * size + i]) setFunc(8, i, 0);
      if (!isFunc[i * size + 8]) setFunc(i, 8, 0);
    }
    setFunc(size - 8, 8, 1);

    // Version info for V >= 7
    if (ver >= 7) {
      const vBits = bchVersion(ver);
      for (let i = 0; i < 18; i++) {
        const bit = (vBits >> i) & 1;
        const a = Math.floor(i / 3);
        const b = size - 11 + (i % 3);
        setFunc(a, b, bit);
        setFunc(b, a, bit);
      }
    }

    // 5. Place data bits zig-zag
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    let upward = true;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let step = 0; step < size; step++) {
        const r = upward ? size - 1 - step : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = right - dx;
          if (isFunc[r * size + c]) continue;
          let bit = 0;
          if (bitIdx < totalBits) {
            bit = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          baseMat[r * size + c] = bit;
        }
      }
      upward = !upward;
    }

    // 6. Pick optimal mask (0..7) and write format info
    function applyFormat(mat, mask) {
      const fmt = bchFormatM(mask);
      for (let i = 0; i <= 5; i++) mat[8 * size + i] = (fmt >> (14 - i)) & 1;
      mat[8 * size + 7] = (fmt >> 8) & 1;
      mat[8 * size + 8] = (fmt >> 7) & 1;
      mat[7 * size + 8] = (fmt >> 6) & 1;
      for (let i = 0; i <= 5; i++) mat[(5 - i) * size + 8] = (fmt >> (5 - i)) & 1;
      for (let i = 0; i <= 6; i++) mat[(size - 1 - i) * size + 8] = (fmt >> (14 - i)) & 1;
      for (let i = 0; i <= 7; i++) mat[8 * size + (size - 8 + i)] = (fmt >> (7 - i)) & 1;
    }

    let bestMat = null;
    let bestPen = Infinity;
    for (let mask = 0; mask < 8; mask++) {
      const cand = new Uint8Array(baseMat);
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!isFunc[r * size + c] && qrMaskBit(mask, r, c)) {
            cand[r * size + c] ^= 1;
          }
        }
      }
      applyFormat(cand, mask);
      const pen = scoreMatrix(cand, size);
      if (pen < bestPen) {
        bestPen = pen;
        bestMat = cand;
      }
    }

    return { size: size, data: bestMat };
  }

  function decodePackedQr(b64) {
    try {
      const raw = atob(b64);
      const size = raw.charCodeAt(0);
      if (!size || size < 21 || size > 177) return null;
      const data = new Uint8Array(size * size);
      for (let i = 0; i < size * size; i++) {
        data[i] = (raw.charCodeAt(1 + (i >> 3)) & (128 >> (i & 7))) ? 1 : 0;
      }
      return { size: size, data: data };
    } catch (_) {
      return null;
    }
  }

  function maybeLoadQrJson() {
    if (Object.keys(QR_CACHE).length > 0) return Promise.resolve();
    if (qrFetchPromise) return qrFetchPromise;
    if (window.location.protocol !== "http:" && window.location.protocol !== "https:") {
      return Promise.resolve();
    }
    const jsonUrl = SCRIPT_SRC
      ? new URL("./evidence-qr.json", SCRIPT_SRC).href
      : new URL("./evidence-qr.json", document.baseURI).href;
    qrFetchPromise = fetch(jsonUrl, { cache: "force-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (obj) {
        if (obj && typeof obj === "object") Object.assign(QR_CACHE, obj);
      })
      .catch(function () {});
    return qrFetchPromise;
  }

  function getQrMatrix(url) {
    if (QR_CACHE[url]) {
      const decoded = decodePackedQr(QR_CACHE[url]);
      if (decoded) return decoded;
    }
    return encodeQrMatrix(url);
  }

  function drawQr(ctx, url, boxX, boxY, boxSize) {
    const qr = getQrMatrix(url);
    if (!qr) return false;
    const quiet = 4;
    const totalModules = qr.size + quiet * 2;
    const scale = Math.max(2, Math.floor(boxSize / totalModules));
    const drawnSize = totalModules * scale;
    const ox = Math.floor(boxX + (boxSize - drawnSize) / 2);
    const oy = Math.floor(boxY + (boxSize - drawnSize) / 2);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(boxX, boxY, boxSize, boxSize);
    ctx.fillStyle = "#111111";
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.data[r * qr.size + c]) {
          ctx.fillRect(ox + (c + quiet) * scale, oy + (r + quiet) * scale, scale, scale);
        }
      }
    }
    ctx.restore();
    return true;
  }

  /* =========================================================================
   * 2. URL & SUBDIRECTORY HELPERS
   * ========================================================================= */
  function isBook2Page() {
    const stat = (document.body && document.body.dataset && document.body.dataset.statKey) || "";
    if (stat.startsWith("b2_")) return true;
    return /\/mizuhara\/(ep\d{2}|index)\.html$/i.test(window.location.pathname || "");
  }

  function currentEpisodeFile() {
    const raw = (document.body && document.body.dataset && document.body.dataset.epUrl) || "";
    const clean = raw.replace(/^\.\//, "").split(/[?#]/)[0];
    if (/^ep\d{2}\.html$/i.test(clean)) return clean;
    const m = (window.location.pathname || "").match(/(ep\d{2}\.html)$/i);
    return m ? m[1] : "ep01.html";
  }

  function canonicalUrlFor(epFile, anchor) {
    const cleanEp = String(epFile || "index.html").replace(/^\.\//, "").split(/[?#]/)[0];
    const cleanHash = String(anchor || "").replace(/^#/, "");
    return CANONICAL_BASE + "mizuhara/" + cleanEp + (cleanHash ? "#" + cleanHash : "");
  }

  // Static-subdirectory-safe relative URL resolution
  function resolveSiteHref(epFile, anchor) {
    const cleanEp = String(epFile || "index.html").replace(/^\.\//, "").split(/[?#]/)[0];
    const cleanHash = String(anchor || "").replace(/^#/, "");
    const hashPart = cleanHash ? "#" + cleanHash : "";
    if (isBook2Page()) {
      if (currentEpisodeFile().toLowerCase() === cleanEp.toLowerCase()) {
        return hashPart || ("./" + cleanEp);
      }
      return "./" + cleanEp + hashPart;
    }
    return "./mizuhara/" + cleanEp + hashPart;
  }

  /* =========================================================================
   * 3. IN-SITE DEEP-LINK LANDING HANDLER (站内直达落点)
   * ========================================================================= */
  let landingTimer = 0;

  function clearLandingHighlight() {
    document.querySelectorAll(".ev-landing-target").forEach(function (el) {
      el.classList.remove("ev-landing-target");
    });
  }

  function headerOffsetPx() {
    let offset = 28;
    const desktopBar = document.getElementById("desktopTopbar");
    const mobileBar = document.getElementById("mobileBar");
    [desktopBar, mobileBar].forEach(function (bar) {
      if (!bar) return;
      const st = window.getComputedStyle(bar);
      if (st.display !== "none" && st.visibility !== "hidden") {
        const rect = bar.getBoundingClientRect();
        if (rect.height > 0 && rect.bottom > 0 && rect.top < 20) {
          offset = Math.max(offset, Math.ceil(rect.height) + 18);
        }
      }
    });
    return offset;
  }

  function landFromHash(rawHash) {
    const hash = String(rawHash != null ? rawHash : window.location.hash || "").replace(/^#/, "").trim();
    if (!hash) return false;

    let target = null;
    const proofMatch = hash.match(/^(proof-[a-z0-9_-]+?)(?:--(\d+))?$/i);
    if (proofMatch) {
      const details = document.getElementById(proofMatch[1]);
      if (details) {
        if (details.tagName === "DETAILS") details.open = true;
        const slips = details.querySelectorAll(".slip");
        const idx = proofMatch[2] ? parseInt(proofMatch[2], 10) : 0;
        target = slips[idx] || slips[0] || details;
      }
    }

    if (!target) {
      const direct = document.getElementById(hash);
      if (direct) {
        let cur = direct;
        while (cur && cur !== document.body) {
          if (cur.tagName === "DETAILS") cur.open = true;
          cur = cur.parentElement;
        }
        target = direct;
      }
    }

    if (!target) return false;

    clearLandingHighlight();
    clearTimeout(landingTimer);

    const doScroll = function () {
      const rect = target.getBoundingClientRect();
      const top = Math.max(0, (window.scrollY || window.pageYOffset || 0) + rect.top - headerOffsetPx());
      try {
        window.scrollTo({ top: top, behavior: "instant" });
      } catch (_) {
        window.scrollTo(0, top);
      }
      target.classList.add("ev-landing-target");
      landingTimer = setTimeout(function () {
        target.classList.remove("ev-landing-target");
      }, 4200);
    };

    // Immediate + next-frame settle to beat layout shifts after opening <details>
    doScroll();
    requestAnimationFrame(doScroll);
    return true;
  }

  /* =========================================================================
   * 4. 4:5 VERTICAL 2X RETINA (1080x1350) CANVAS RENDERER
   * ========================================================================= */
  function waitFontsReady() {
    if (!document.fonts || !document.fonts.ready) return Promise.resolve();
    return Promise.race([
      document.fonts.ready.catch(function () {}),
      new Promise(function (resolve) { setTimeout(resolve, 260); })
    ]);
  }

  function loadImageSafe(src) {
    return new Promise(function (resolve, reject) {
      if (!src) return reject(new Error("图片地址为空"));
      const resolved = new URL(src, document.baseURI).href;
      const img = new Image();
      img.decoding = "async";
      let done = false;
      const timer = setTimeout(function () {
        if (done) return;
        done = true;
        reject(new Error("图片加载超时"));
      }, 8000);
      const finishOk = function () {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (img.naturalWidth > 0 && img.naturalHeight > 0) resolve(img);
        else reject(new Error("图片尺寸为空"));
      };
      const finishErr = function () {
        if (done) return;
        done = true;
        clearTimeout(timer);
        reject(new Error("无法读取原件图片"));
      };
      img.onload = function () {
        if (typeof img.decode === "function") {
          img.decode().then(finishOk, finishOk);
        } else {
          finishOk();
        }
      };
      img.onerror = finishErr;
      img.src = resolved;
      if (img.complete && img.naturalWidth > 0) finishOk();
    });
  }

  function truncateLine(ctx, text, maxW) {
    const str = String(text || "").trim();
    if (ctx.measureText(str).width <= maxW) return str;
    const chars = Array.from(str);
    while (chars.length > 1 && ctx.measureText(chars.join("") + "…").width > maxW) {
      chars.pop();
    }
    return chars.join("") + "…";
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    const paragraphs = String(text || "").replace(/\r\n/g, "\n").split("\n");
    const lines = [];
    for (let p = 0; p < paragraphs.length; p++) {
      const para = paragraphs[p].trim();
      if (!para) continue;
      let line = "";
      const chars = Array.from(para);
      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        const test = line + ch;
        if (ctx.measureText(test).width > maxW && line) {
          lines.push(line);
          line = ch === " " ? "" : ch;
          if (lines.length >= maxLines) break;
        } else {
          line = test;
        }
      }
      if (lines.length >= maxLines) break;
      if (line) lines.push(line);
      if (lines.length >= maxLines) break;
    }
    if (lines.length > maxLines) lines.length = maxLines;
    // Detect truncation and append clean ellipsis on last line if needed
    const flatOrig = String(text || "").replace(/\s+/g, "");
    const flatOut = lines.join("").replace(/\s+/g, "");
    if (flatOut.length < flatOrig.length && lines.length > 0) {
      lines[lines.length - 1] = truncateLine(ctx, lines[lines.length - 1].replace(/[，。；：、,.!?\s]+$/, "") + "…", maxW);
    }
    return lines;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  }

  function getPalette(skin) {
    if (skin === "ivory") {
      return {
        bgTop: "#faf5ea",
        bgMid: "#f3ead8",
        bgBot: "#e9dcc4",
        frameOut: "rgba(148, 112, 62, 0.44)",
        frameIn: "rgba(148, 112, 62, 0.22)",
        rule: "rgba(148, 112, 62, 0.30)",
        accent: "#982b24",
        accentGold: "#8f6934",
        badgeBg: "rgba(152, 43, 36, 0.10)",
        badgeText: "#8e251e",
        ink: "#1c1814",
        inkSoft: "#594f43",
        inkMuted: "#7a6f62",
        matBg: "#ffffff",
        matBorder: "rgba(128, 98, 58, 0.34)",
        matShadow: "rgba(42, 28, 12, 0.14)",
        quoteBar: "#982b24",
        quoteBg: "rgba(255, 255, 255, 0.56)",
        qrBorder: "rgba(148, 112, 62, 0.34)"
      };
    }
    return {
      bgTop: "#141d29",
      bgMid: "#0e1520",
      bgBot: "#080c13",
      frameOut: "rgba(220, 184, 118, 0.42)",
      frameIn: "rgba(220, 184, 118, 0.18)",
      rule: "rgba(220, 184, 118, 0.24)",
      accent: "#e4bc74",
      accentGold: "#d4a85e",
      badgeBg: "rgba(228, 188, 116, 0.14)",
      badgeText: "#f2d394",
      ink: "#f4ede0",
      inkSoft: "#cec4b4",
      inkMuted: "#98a4b4",
      matBg: "#fcfaf4",
      matBorder: "rgba(228, 188, 116, 0.42)",
      matShadow: "rgba(0, 0, 0, 0.56)",
      quoteBar: "#e4bc74",
      quoteBg: "rgba(255, 255, 255, 0.04)",
      qrBorder: "rgba(228, 188, 116, 0.36)"
    };
  }

  function paintBackdrop(ctx, pal, skin) {
    const g = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
    g.addColorStop(0, pal.bgTop);
    g.addColorStop(0.55, pal.bgMid);
    g.addColorStop(1, pal.bgBot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CARD_W, CARD_H);

    // Subtle tactile paper/grain texture
    ctx.fillStyle = skin === "ivory" ? "rgba(116, 92, 60, 0.032)" : "rgba(244, 226, 190, 0.025)";
    for (let i = 0; i < 240; i++) {
      const px = (i * 197.3) % CARD_W;
      const py = (i * 311.7) % CARD_H;
      ctx.fillRect(px, py, 2 + (i % 4), 1);
    }

    // Archival double hairline frame
    ctx.strokeStyle = pal.frameOut;
    ctx.lineWidth = 2;
    ctx.strokeRect(38, 38, CARD_W - 76, CARD_H - 76);
    ctx.strokeStyle = pal.frameIn;
    ctx.lineWidth = 1;
    ctx.strokeRect(50, 50, CARD_W - 100, CARD_H - 100);
  }

  function paintColophon(ctx, pal, info) {
    const ruleY = 1072;
    const leftX = 80;
    const leftMaxW = 680;
    const qrSize = 200;
    const qrX = CARD_W - 80 - qrSize; // 800
    const qrY = 1094;

    ctx.strokeStyle = pal.rule;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(80, ruleY);
    ctx.lineTo(CARD_W - 80, ruleY);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";

    // Line 1: Source page / primary filing citation
    ctx.font = '700 28px "Noto Serif SC", "Songti SC", "PingFang SC", Georgia, serif';
    ctx.fillStyle = pal.ink;
    ctx.fillText(truncateLine(ctx, info.sourcePrimary, leftMaxW), leftX, 1134);

    // Line 2: Book + Episode label
    ctx.font = '500 22px "Inter", "PingFang SC", "Noto Sans SC", system-ui, sans-serif';
    ctx.fillStyle = pal.inkSoft;
    ctx.fillText(truncateLine(ctx, info.sourceSecondary, leftMaxW), leftX, 1178);

    // Line 3: Canonical URL without https://
    ctx.font = '600 15.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillStyle = pal.accent;
    const shortUrl = info.canonicalUrl.replace(/^https?:\/\//, "");
    ctx.fillText(truncateLine(ctx, shortUrl, leftMaxW), leftX, 1222);

    // Line 4: Scan hint + author credit
    ctx.font = '500 19px "Inter", "PingFang SC", system-ui, sans-serif';
    ctx.fillStyle = pal.inkMuted;
    ctx.fillText(truncateLine(ctx, info.scanHint + " · " + AUTHOR_CREDIT, leftMaxW), leftX, 1266);

    // Right QR block with crisp border & >= 4-module white quiet zone
    drawQr(ctx, info.canonicalUrl, qrX, qrY, qrSize);
    ctx.strokeStyle = pal.qrBorder;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(qrX - 1, qrY - 1, qrSize + 2, qrSize + 2);
  }

  function renderProofCanvas(canvas, item, img, skin) {
    const ctx = canvas.getContext("2d");
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    const pal = getPalette(skin);
    paintBackdrop(ctx, pal, skin);

    // 1. Header
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = '600 20px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = pal.accent;
    ctx.fillText("COURT EXHIBIT  ·  天价赌局 VOL. II  ·  法庭原页", 80, 108);

    // Right tag badge (e.g. EP 01)
    const epTag = (item.epLabel || "").split("｜")[0].trim() || "VOL. II";
    ctx.font = '600 19px ui-monospace, Menlo, monospace';
    const tagW = Math.min(200, ctx.measureText(epTag).width + 30);
    drawRoundedRect(ctx, CARD_W - 80 - tagW, 82, tagW, 34, 17);
    ctx.fillStyle = pal.badgeBg;
    ctx.fill();
    ctx.fillStyle = pal.badgeText;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(epTag, CARD_W - 80 - tagW / 2, 99);

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = '700 38px "Noto Serif SC", "Songti SC", "PingFang SC", Georgia, serif';
    ctx.fillStyle = pal.ink;
    const titleLines = wrapLines(ctx, item.archiveTitle || item.sourceLabel, CARD_W - 160, 2);
    let cursorY = 162;
    for (let i = 0; i < titleLines.length; i++) {
      ctx.fillText(titleLines[i], 80, cursorY);
      cursorY += 48;
    }

    // Source strip subtitle right under title
    ctx.font = '500 22px "Inter", "PingFang SC", system-ui, sans-serif';
    ctx.fillStyle = pal.inkSoft;
    ctx.fillText(truncateLine(ctx, item.sourceLabel, CARD_W - 160), 80, cursorY - 4);
    cursorY += 22;

    // 2. Real Courtroom Filing Proof Image Frame
    const frameX = 80;
    const frameW = CARD_W - 160; // 920
    const padX = 24;
    const padTop = 24;
    const padBot = 24;
    const innerMaxW = frameW - padX * 2; // 872
    const maxImgH = titleLines.length > 1 ? 390 : 440;
    const ratio = img.naturalWidth / img.naturalHeight;
    let drawW = innerMaxW;
    let drawH = drawW / ratio;
    if (drawH > maxImgH) {
      drawH = maxImgH;
      drawW = drawH * ratio;
    }
    const minFrameH = 196;
    const frameH = Math.max(minFrameH, Math.ceil(drawH + padTop + padBot));
    const frameY = cursorY;

    ctx.save();
    ctx.shadowColor = pal.matShadow;
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 12);
    ctx.fillStyle = pal.matBg;
    ctx.fill();
    ctx.restore();

    drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 12);
    ctx.strokeStyle = pal.matBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    const imgX = Math.round(frameX + (frameW - drawW) / 2);
    const imgY = Math.round(frameY + (frameH - drawH) / 2);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, imgX, imgY, Math.round(drawW), Math.round(drawH));
    ctx.restore();

    // Subtle hairline around the filing scan itself
    ctx.strokeStyle = "rgba(30, 26, 22, 0.14)";
    ctx.lineWidth = 1;
    ctx.strokeRect(imgX, imgY, Math.round(drawW), Math.round(drawH));

    // 3. Verbatim Excerpt Box (中文对照 from .slip-zh, plus aside if space allows)
    const boxY = frameY + frameH + 28;
    const boxBottomLimit = 1044;
    const availH = Math.max(120, boxBottomLimit - boxY);
    const excerptText = item.excerpt || item.aside || item.alt || "";

    // Dynamic font sizing so all 13 real proof excerpts fit cleanly without clipping
    const fontCandidates = [30, 27, 25, 23, 21];
    let chosenSize = 21;
    let chosenLineH = 36;
    let chosenLines = [];
    const textMaxW = CARD_W - 208; // 80 left + 28 inset + 80 right + 20 pad
    for (let fi = 0; fi < fontCandidates.length; fi++) {
      const sz = fontCandidates[fi];
      const lh = Math.round(sz * 1.62);
      const maxL = Math.max(2, Math.floor((availH - 64) / lh));
      ctx.font = '500 ' + sz + 'px "Noto Serif SC", "Songti SC", "PingFang SC", Georgia, serif';
      const ls = wrapLines(ctx, excerptText, textMaxW, maxL + 4);
      if (ls.length <= maxL || fi === fontCandidates.length - 1) {
        chosenSize = sz;
        chosenLineH = lh;
        chosenLines = wrapLines(ctx, excerptText, textMaxW, maxL);
        break;
      }
    }

    const blockH = Math.min(availH, 54 + chosenLines.length * chosenLineH + 18);
    drawRoundedRect(ctx, 80, boxY, CARD_W - 160, blockH, 10);
    ctx.fillStyle = pal.quoteBg;
    ctx.fill();

    // Accent bar on left of excerpt box
    ctx.fillStyle = pal.quoteBar;
    ctx.fillRect(80, boxY + 12, 4, Math.max(24, blockH - 24));

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = '600 18px "Inter", "PingFang SC", system-ui, sans-serif';
    ctx.fillStyle = pal.accent;
    ctx.fillText("原件中文对照", 104, boxY + 34);

    ctx.font = '500 ' + chosenSize + 'px "Noto Serif SC", "Songti SC", "PingFang SC", Georgia, serif';
    ctx.fillStyle = pal.ink;
    let ty = boxY + 46 + chosenSize;
    for (let i = 0; i < chosenLines.length; i++) {
      if (ty > boxY + blockH - 10) break;
      ctx.fillText(chosenLines[i], 104, ty);
      ty += chosenLineH;
    }

    // Optional verbatim editorial aside if plenty of vertical room remains (e.g. narrow slips)
    const afterBoxY = boxY + blockH + 18;
    if (item.aside && item.aside !== excerptText && boxBottomLimit - afterBoxY >= 56) {
      ctx.font = '400 21px "Noto Serif SC", "PingFang SC", sans-serif';
      ctx.fillStyle = pal.inkSoft;
      const asideMaxL = Math.min(2, Math.floor((boxBottomLimit - afterBoxY) / 34));
      const asideLines = wrapLines(ctx, item.aside, CARD_W - 160, asideMaxL);
      let ay = afterBoxY + 24;
      for (let i = 0; i < asideLines.length; i++) {
        ctx.fillText(asideLines[i], 80, ay);
        ay += 33;
      }
    }

    // 4. Footer Colophon & QR
    paintColophon(ctx, pal, {
      sourcePrimary: item.sourceLabel,
      sourceSecondary: BOOK_TITLE + " " + (item.epLabel || ""),
      canonicalUrl: item.canonicalUrl,
      scanHint: "扫码直达原文法庭原页"
    });
  }

  function renderDossierCanvas(canvas, item, cardCanvas, skin) {
    const ctx = canvas.getContext("2d");
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    const pal = getPalette(skin);
    paintBackdrop(ctx, pal, skin);

    // 1. Header
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = '600 20px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = pal.accent;
    ctx.fillText("JAY MIN DOSSIER  ·  天价赌局 VOL. II  ·  证物 #" + item.no, 80, 108);

    // Verdict pill on right
    const verdictTxt = item.verdict || "联邦案卷证物";
    ctx.font = '600 20px "Noto Serif SC", "PingFang SC", sans-serif';
    const pillW = Math.min(240, ctx.measureText(verdictTxt).width + 36);
    drawRoundedRect(ctx, CARD_W - 80 - pillW, 80, pillW, 38, 19);
    ctx.fillStyle = pal.badgeBg;
    ctx.fill();
    ctx.fillStyle = pal.badgeText;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(verdictTxt, CARD_W - 80 - pillW / 2, 99);

    ctx.strokeStyle = pal.rule;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(80, 138);
    ctx.lineTo(CARD_W - 80, 138);
    ctx.stroke();

    // 2. Centered Existing 5:7 Vintage Baseball Dossier Card Artwork (420 x 588)
    const cardW = 420;
    const cardH = 588;
    const cardX = Math.round((CARD_W - cardW) / 2);
    const cardY = 160;

    // Subtle museum corner registration brackets around the card
    ctx.strokeStyle = pal.frameOut;
    ctx.lineWidth = 2;
    const mPad = 16;
    const mLen = 22;
    const corners = [
      [cardX - mPad, cardY - mPad, 1, 1],
      [cardX + cardW + mPad, cardY - mPad, -1, 1],
      [cardX - mPad, cardY + cardH + mPad, 1, -1],
      [cardX + cardW + mPad, cardY + cardH + mPad, -1, -1]
    ];
    for (let i = 0; i < corners.length; i++) {
      const [cx, cy, dx, dy] = corners[i];
      ctx.beginPath();
      ctx.moveTo(cx + dx * mLen, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * mLen);
      ctx.stroke();
    }

    ctx.save();
    ctx.shadowColor = pal.matShadow;
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 16;
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 22);
    ctx.fillStyle = "#16202c";
    ctx.fill();
    ctx.restore();

    ctx.save();
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 22);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(cardCanvas, cardX, cardY, cardW, cardH);
    ctx.restore();

    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 22);
    ctx.strokeStyle = pal.matBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    // 3. Verbatim Dossier Title, Subtitle & Note (from DOSSIER_CARDS)
    const textTop = cardY + cardH + 74; // 822 — clear breathing room below corner brackets
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.font = '700 38px "Noto Serif SC", "Songti SC", "PingFang SC", Georgia, serif';
    ctx.fillStyle = pal.ink;
    ctx.fillText(truncateLine(ctx, "证物 #" + item.no + " · " + item.title, CARD_W - 160), CARD_W / 2, textTop);

    ctx.font = '500 22px "Inter", "PingFang SC", system-ui, sans-serif';
    ctx.fillStyle = pal.accent;
    ctx.fillText(truncateLine(ctx, item.sub + " · " + item.verdict, CARD_W - 160), CARD_W / 2, textTop + 40);

    // Verbatim note box
    const noteY = textTop + 62; // 892
    const noteBoxH = 148;
    drawRoundedRect(ctx, 80, noteY, CARD_W - 160, noteBoxH, 10);
    ctx.fillStyle = pal.quoteBg;
    ctx.fill();
    ctx.fillStyle = pal.quoteBar;
    ctx.fillRect(80, noteY + 14, 4, noteBoxH - 28);

    ctx.textAlign = "left";
    ctx.font = '500 28px "Noto Serif SC", "Songti SC", "PingFang SC", Georgia, serif';
    ctx.fillStyle = pal.ink;
    const noteLines = wrapLines(ctx, item.note, CARD_W - 208, 3);
    const lineH = 44;
    const startY = noteY + Math.max(46, Math.round((noteBoxH - noteLines.length * lineH) / 2) + 28);
    for (let i = 0; i < noteLines.length; i++) {
      ctx.fillText(noteLines[i], 106, startY + i * lineH);
    }

    // 4. Footer Colophon & QR
    paintColophon(ctx, pal, {
      sourcePrimary: BOOK_TITLE + " " + item.epLabel,
      sourceSecondary: "Jay Min 十二张证物卡册 · 对应正文段落 #" + item.anchor,
      canonicalUrl: item.canonicalUrl,
      scanHint: "扫码直达原文对应段落"
    });
  }

  function isCanvasPopulated(canvas) {
    try {
      const ctx = canvas.getContext("2d");
      if (!ctx || canvas.width < 10 || canvas.height < 10) return false;
      const sample = ctx.getImageData(0, 0, Math.min(canvas.width, 64), Math.min(canvas.height, 64)).data;
      let nonZero = 0;
      for (let i = 3; i < sample.length; i += 4) {
        if (sample[i] > 10) nonZero++;
      }
      return nonZero > 16;
    } catch (_) {
      return canvas.width > 0 && canvas.height > 0;
    }
  }

  /* =========================================================================
   * 5. MODAL UI (Native Top-Layer <dialog>, Guaranteed Closable, 2x PNG Export)
   * ========================================================================= */
  let modal = null;
  let canvasEl = null;
  let titleEl = null;
  let metaEl = null;
  let loadingEl = null;
  let dlBtn = null;
  let jumpLink = null;
  let copyBtn = null;
  let statusEl = null;
  let manualInput = null;
  let skinBtns = [];

  let activeItem = null;
  let activeSkin = "dark";
  let activeSourceCanvas = null;
  let activeLoadedImg = null;
  let renderSeq = 0;
  let returnFocusEl = null;

  function defaultSkinForPage() {
    const theme = document.documentElement.getAttribute("data-theme");
    return theme === "light" || theme === "sepia" ? "ivory" : "dark";
  }

  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement("dialog");
    modal.id = "evidenceShareModal";
    modal.setAttribute("aria-labelledby", "evShareTitle");
    modal.setAttribute("aria-describedby", "evShareMeta");
    modal.innerHTML =
      '<div class="ev-modal-shell">' +
        '<div class="ev-modal-head">' +
          '<div class="ev-modal-titles">' +
            '<h3 id="evShareTitle">保存证物分享卡</h3>' +
            '<p class="ev-modal-meta" id="evShareMeta"></p>' +
          "</div>" +
          '<button type="button" class="ev-close-btn" id="evShareClose" aria-label="关闭证物分享卡">✕</button>' +
        "</div>" +
        '<div class="ev-modal-body">' +
          '<div class="ev-skin-row" role="group" aria-label="卡片纸色">' +
            '<button type="button" class="ev-skin-btn" data-ev-skin="dark">暗房档案</button>' +
            '<button type="button" class="ev-skin-btn" data-ev-skin="ivory">象牙原纸</button>' +
          "</div>" +
          '<div class="ev-preview-stage">' +
            '<canvas id="evShareCanvas" width="1080" height="1350" aria-label="4:5 证物分享卡预览"></canvas>' +
            '<div class="ev-loading-mask" id="evShareLoading" hidden>正在生成 2x 高清图卡…</div>' +
          "</div>" +
        "</div>" +
        '<div class="ev-modal-foot">' +
          '<div class="ev-action-row">' +
            '<button type="button" class="ev-btn is-primary" id="evShareDownload">保存 2x 高清 PNG</button>' +
            '<a class="ev-btn" id="evShareJump" href="#">直达对应段落</a>' +
            '<button type="button" class="ev-btn" id="evShareCopy">复制直达链接</button>' +
          "</div>" +
          '<input type="text" class="ev-manual-copy" id="evShareManual" readonly hidden aria-label="手动复制链接">' +
          '<p class="ev-status" id="evShareStatus" role="status" aria-live="polite"></p>' +
        "</div>" +
      "</div>";
    document.body.appendChild(modal);

    canvasEl = modal.querySelector("#evShareCanvas");
    titleEl = modal.querySelector("#evShareTitle");
    metaEl = modal.querySelector("#evShareMeta");
    loadingEl = modal.querySelector("#evShareLoading");
    dlBtn = modal.querySelector("#evShareDownload");
    jumpLink = modal.querySelector("#evShareJump");
    copyBtn = modal.querySelector("#evShareCopy");
    statusEl = modal.querySelector("#evShareStatus");
    manualInput = modal.querySelector("#evShareManual");
    skinBtns = Array.from(modal.querySelectorAll("[data-ev-skin]"));

    modal.querySelector("#evShareClose").addEventListener("click", closeModal);

    // Backdrop click outside dialog rect closes cleanly
    modal.addEventListener("click", function (e) {
      if (e.target !== modal) return;
      const r = modal.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
        closeModal();
      }
    });

    // Isolate Escape / keyboard shortcuts from underlying #squeezeTable or sandboxes.js
    modal.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closeModal();
        return;
      }
      e.stopPropagation();
    });

    modal.addEventListener("cancel", function (e) {
      e.preventDefault();
      closeModal();
    });

    skinBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const nextSkin = btn.getAttribute("data-ev-skin") || "dark";
        if (nextSkin === activeSkin) return;
        activeSkin = nextSkin;
        syncSkinButtons();
        redrawActive();
      });
    });

    dlBtn.addEventListener("click", downloadPng);
    copyBtn.addEventListener("click", copyCanonicalLink);

    jumpLink.addEventListener("click", function (e) {
      if (!activeItem) return;
      const href = jumpLink.getAttribute("href") || "";
      if (href.startsWith("#")) {
        e.preventDefault();
        const targetHash = href;
        closeModal();
        const lb = document.getElementById("lightbox");
        if (lb && lb.classList.contains("open")) {
          const lbClose = document.getElementById("lightboxClose");
          if (lbClose) lbClose.click();
        }
        try {
          history.replaceState(null, "", targetHash);
        } catch (_) {}
        landFromHash(targetHash);
      }
    });

    return modal;
  }

  function syncSkinButtons() {
    skinBtns.forEach(function (btn) {
      const on = btn.getAttribute("data-ev-skin") === activeSkin;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", String(on));
    });
  }

  function setStatus(msg, isError) {
    if (!statusEl) return;
    statusEl.textContent = msg || "";
    statusEl.classList.toggle("is-error", Boolean(isError));
  }

  function closeModal() {
    renderSeq++;
    if (modal) {
      if (modal.open && typeof modal.close === "function") modal.close();
      else modal.removeAttribute("open");
    }
    activeItem = null;
    activeSourceCanvas = null;
    activeLoadedImg = null;
    if (manualInput) {
      manualInput.hidden = true;
      manualInput.value = "";
    }
    if (returnFocusEl && returnFocusEl.isConnected && typeof returnFocusEl.focus === "function") {
      try { returnFocusEl.focus({ preventScroll: true }); } catch (_) {}
    }
    returnFocusEl = null;
  }

  function showModalDialog() {
    ensureModal();
    if (!modal.open) {
      if (typeof modal.showModal === "function") modal.showModal();
      else modal.setAttribute("open", "");
    }
    modal.scrollTop = 0;
  }

  function redrawActive() {
    if (!activeItem || !canvasEl) return false;
    if (activeItem.kind === "proof") {
      if (!activeLoadedImg) return false;
      renderProofCanvas(canvasEl, activeItem, activeLoadedImg, activeSkin);
      return true;
    }
    if (activeItem.kind === "dossier") {
      if (!activeSourceCanvas) return false;
      renderDossierCanvas(canvasEl, activeItem, activeSourceCanvas, activeSkin);
      return true;
    }
    return false;
  }

  function downloadPng() {
    if (!activeItem || !canvasEl) return;
    if (!isCanvasPopulated(canvasEl)) {
      setStatus("图卡尚未渲染完成，请稍候重试。", true);
      return;
    }
    const filename = activeItem.filename || "benlei-shishou-evidence.png";
    const triggerHref = function (href, revoke) {
      const a = document.createElement("a");
      a.href = href;
      a.download = filename;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (revoke) setTimeout(function () { URL.revokeObjectURL(href); }, 4000);
      setStatus("已导出 1080×1350（2x）高清 PNG。");
    };
    try {
      if (typeof canvasEl.toBlob === "function") {
        canvasEl.toBlob(function (blob) {
          if (blob && blob.size > 1024) {
            triggerHref(URL.createObjectURL(blob), true);
            return;
          }
          try {
            const url = canvasEl.toDataURL("image/png");
            if (url && url.length > 2000) triggerHref(url, false);
            else setStatus("导出图片失败，请重试。", true);
          } catch (_) {
            setStatus("浏览器限制了图片导出，请通过本地服务打开页面。", true);
          }
        }, "image/png");
      } else {
        const url = canvasEl.toDataURL("image/png");
        triggerHref(url, false);
      }
    } catch (_) {
      setStatus("浏览器限制了图片导出，请通过本地服务打开页面。", true);
    }
  }

  async function copyCanonicalLink() {
    if (!activeItem) return;
    const text = activeItem.canonicalUrl;
    const token = renderSeq;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(text);
        if (token === renderSeq) setStatus("已复制对应段落直达链接。");
        return;
      }
      throw new Error("no clipboard");
    } catch (_) {
      if (token !== renderSeq) return;
      manualInput.hidden = false;
      manualInput.value = text;
      manualInput.focus();
      manualInput.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (__) {}
      if (ok) {
        manualInput.hidden = true;
        setStatus("已复制对应段落直达链接。");
      } else {
        setStatus("请长按或按 Ctrl/Cmd + C 复制上方链接。");
      }
    }
  }

  async function openProof(slipEl, triggerEl) {
    if (!slipEl) return;
    const details = slipEl.closest("details.archive");
    const archId = (details && details.id) || "proof";
    const slips = details ? Array.from(details.querySelectorAll(".slip")) : [slipEl];
    const slipIdx = Math.max(0, slips.indexOf(slipEl));
    const triggerBtn = slipEl.querySelector(".figure-trigger");
    const imgEl = slipEl.querySelector("img");
    const rawSrc =
      (triggerBtn && (triggerBtn.getAttribute("data-zoom-src") || triggerBtn.getAttribute("data-lightbox-src"))) ||
      (imgEl && imgEl.getAttribute("src")) ||
      "";
    const altText =
      (triggerBtn && (triggerBtn.getAttribute("data-zoom-alt") || triggerBtn.getAttribute("data-lightbox-caption"))) ||
      (imgEl && imgEl.getAttribute("alt")) ||
      "";

    // Extract verbatim text from existing DOM only (zero fabrication)
    let archiveTitle = "";
    const summ = details && details.querySelector("summary");
    if (summ) {
      const clone = summ.cloneNode(true);
      clone.querySelectorAll("span").forEach(function (s) { s.remove(); });
      archiveTitle = clone.textContent.replace(/\s+/g, " ").trim();
    }
    const asideEl = details && details.querySelector("aside");
    const asideText = asideEl ? asideEl.textContent.replace(/\s+/g, " ").trim() : "";

    let sourceLabel = "";
    const smallEl = slipEl.querySelector("small");
    if (smallEl) {
      const sClone = smallEl.cloneNode(true);
      sClone.querySelectorAll("a").forEach(function (a) { a.remove(); });
      sourceLabel = sClone.textContent.replace(/[·\s]+$/, "").replace(/\s+/g, " ").trim();
    }

    let excerptText = "";
    const zhEl = slipEl.querySelector(".slip-zh");
    if (zhEl) {
      const zClone = zhEl.cloneNode(true);
      zClone.querySelectorAll(".slip-zh-label").forEach(function (s) { s.remove(); });
      excerptText = zClone.textContent.replace(/\s+/g, " ").trim();
    }

    const epFile = currentEpisodeFile();
    const epLabel = (document.body && document.body.dataset && document.body.dataset.epLabel) || "";
    const anchor = archId + "--" + slipIdx;
    const canonicalUrl = canonicalUrlFor(epFile, anchor);
    const siteHref = resolveSiteHref(epFile, anchor);

    returnFocusEl = triggerEl || document.activeElement;
    activeSkin = defaultSkinForPage();
    activeLoadedImg = null;
    activeSourceCanvas = null;
    activeItem = {
      kind: "proof",
      archId: archId,
      slipIdx: slipIdx,
      archiveTitle: archiveTitle || sourceLabel,
      aside: asideText,
      sourceLabel: sourceLabel || "联邦法院公开原件",
      excerpt: excerptText || altText,
      alt: altText,
      epFile: epFile,
      epLabel: epLabel,
      anchor: anchor,
      canonicalUrl: canonicalUrl,
      siteHref: siteHref,
      filename: "benlei-" + archId + "-" + slipIdx + ".png"
    };

    showModalDialog();
    syncSkinButtons();
    titleEl.textContent = "保存庭审原页卡";
    metaEl.textContent = activeItem.sourceLabel + (epLabel ? " · " + epLabel : "");
    jumpLink.href = siteHref;
    jumpLink.textContent = "回到此原页";
    manualInput.hidden = true;
    setStatus("");
    dlBtn.disabled = true;
    loadingEl.hidden = false;

    const seq = ++renderSeq;
    try {
      const results = await Promise.all([
        loadImageSafe(rawSrc),
        maybeLoadQrJson(),
        waitFontsReady()
      ]);
      if (seq !== renderSeq || !activeItem) return;
      activeLoadedImg = results[0];
      renderProofCanvas(canvasEl, activeItem, activeLoadedImg, activeSkin);
      loadingEl.hidden = true;
      dlBtn.disabled = false;
    } catch (err) {
      if (seq !== renderSeq) return;
      loadingEl.hidden = true;
      dlBtn.disabled = true;
      setStatus("原件图片未能加载，已阻止导出空白图（" + (err && err.message ? err.message : "读取失败") + "）。", true);
    }
  }

  async function openDossier(cardNo, sourceCanvas, triggerEl) {
    const padded = String(cardNo || "").padStart(2, "0");
    const meta = DOSSIER_META[padded];
    if (!meta || !sourceCanvas) return;

    // Clone live canvas pixels immediately so closing/flipping behind the modal never mutates the card
    const snap = document.createElement("canvas");
    snap.width = sourceCanvas.width || 600;
    snap.height = sourceCanvas.height || 840;
    const sCtx = snap.getContext("2d");
    sCtx.drawImage(sourceCanvas, 0, 0, snap.width, snap.height);

    const canonicalUrl = canonicalUrlFor(meta.ep, meta.anchor);
    const siteHref = resolveSiteHref(meta.ep, meta.anchor);

    returnFocusEl = triggerEl || document.activeElement;
    activeSkin = "dark";
    activeLoadedImg = null;
    activeSourceCanvas = snap;
    activeItem = {
      kind: "dossier",
      no: meta.no,
      title: meta.title,
      sub: meta.sub,
      verdict: meta.verdict,
      note: meta.note,
      epFile: meta.ep,
      epLabel: meta.epLabel,
      anchor: meta.anchor,
      canonicalUrl: canonicalUrl,
      siteHref: siteHref,
      filename: "benlei-dossier-" + meta.no + ".png"
    };

    showModalDialog();
    syncSkinButtons();
    titleEl.textContent = "保存球星证物卡 · #" + meta.no;
    metaEl.textContent = "证物 #" + meta.no + " · " + meta.title + " · " + meta.epLabel;
    jumpLink.href = siteHref;
    jumpLink.textContent = "直达原文段落";
    manualInput.hidden = true;
    setStatus("");
    dlBtn.disabled = true;
    loadingEl.hidden = false;

    const seq = ++renderSeq;
    try {
      await Promise.all([maybeLoadQrJson(), waitFontsReady()]);
      if (seq !== renderSeq || !activeItem) return;
      if (!isCanvasPopulated(snap)) {
        throw new Error("卡面内容为空");
      }
      renderDossierCanvas(canvasEl, activeItem, snap, activeSkin);
      loadingEl.hidden = true;
      dlBtn.disabled = false;
    } catch (err) {
      if (seq !== renderSeq) return;
      loadingEl.hidden = true;
      dlBtn.disabled = true;
      setStatus("卡面未能渲染，已阻止导出空白图（" + (err && err.message ? err.message : "渲染失败") + "）。", true);
    }
  }

  /* =========================================================================
   * 6. SURFACE A: BOOK 2 COURTROOM PROOF SLIPS + LIGHTBOX INTEGRATION
   * ========================================================================= */
  let activeLightboxSlip = null;

  function initCourtroomProofs() {
    if (!isBook2Page()) return;
    const archives = document.querySelectorAll("details.archive");
    if (!archives.length) return;

    const lbInner = document.querySelector("#lightbox .lightbox-inner");
    let lbSaveBtn = document.getElementById("evLightboxSave");
    if (lbInner && !lbSaveBtn) {
      lbSaveBtn = document.createElement("button");
      lbSaveBtn.type = "button";
      lbSaveBtn.id = "evLightboxSave";
      lbSaveBtn.className = "ev-lb-save-btn";
      lbSaveBtn.hidden = true;
      lbSaveBtn.innerHTML = ICON_CARD + "<span>保存这张原页卡</span>";
      lbSaveBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        if (activeLightboxSlip) openProof(activeLightboxSlip, lbSaveBtn);
      });
      lbInner.appendChild(lbSaveBtn);
    }

    archives.forEach(function (details) {
      const archId = details.id || "proof";
      const slips = details.querySelectorAll(".slip");
      slips.forEach(function (slip, idx) {
        if (slip.dataset.evBound === "1") return;
        slip.dataset.evBound = "1";
        slip.dataset.evProofKey = archId;
        slip.dataset.evSlipIndex = String(idx);

        // Mirror Book 2 data-zoom-* attributes to data-lightbox-* when absent
        // so sandboxes.js's existing lightbox handler opens the real image instead of null.
        const trigger = slip.querySelector(".figure-trigger");
        if (trigger) {
          const zSrc = trigger.getAttribute("data-zoom-src");
          const zAlt = trigger.getAttribute("data-zoom-alt");
          if (zSrc && !trigger.getAttribute("data-lightbox-src")) {
            trigger.setAttribute("data-lightbox-src", zSrc);
          }
          if (zAlt && !trigger.getAttribute("data-lightbox-caption")) {
            trigger.setAttribute("data-lightbox-caption", zAlt);
          }
          trigger.addEventListener("click", function () {
            activeLightboxSlip = slip;
            if (lbSaveBtn) lbSaveBtn.hidden = false;
          });
        }

        const bar = document.createElement("div");
        bar.className = "ev-slip-bar";

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ev-slip-save-btn";
        btn.dataset.evSaveProof = archId + "--" + idx;
        btn.setAttribute("aria-label", "保存第 " + (idx + 1) + " 张法庭原页分享卡");
        btn.innerHTML = ICON_CARD + "<span>保存这张原页卡</span>";
        btn.addEventListener("click", function () {
          openProof(slip, btn);
        });

        const hint = document.createElement("span");
        hint.className = "ev-slip-hint";
        hint.textContent = "4:5 竖幅 · 2x 高清 PNG · 扫码直达此页";

        bar.appendChild(btn);
        bar.appendChild(hint);
        slip.appendChild(bar);
      });
    });

    // Clear lightbox slip state when lightbox closes
    const lb = document.getElementById("lightbox");
    if (lb) {
      const lbObs = new MutationObserver(function () {
        if (!lb.classList.contains("open")) {
          activeLightboxSlip = null;
          if (lbSaveBtn) lbSaveBtn.hidden = true;
        }
      });
      lbObs.observe(lb, { attributes: true, attributeFilter: ["class", "aria-hidden"] });
    }
  }

  /* =========================================================================
   * 7. SURFACE B & C: STUDY DESK & ALBUM BASEBALL DOSSIER CARDS (#squeezeTable)
   * ========================================================================= */
  function parseDossierNo(text) {
    const m = String(text || "").match(/证物\s*#(\d{2})\b/);
    return m && DOSSIER_META[m[1]] ? m[1] : null;
  }

  function attachSqueezeTable(table) {
    if (!table || table.dataset.evBound === "1") return;
    table.dataset.evBound = "1";

    const hand = table.querySelector(".hand");
    const pair = table.querySelector(".pair");
    const zoom = table.querySelector(".enlarged");
    const nav = table.querySelector("nav");
    const putaway = nav && nav.querySelector(".putaway");

    // Desk showcase per-card save bar (Surface B: 2 distinct buttons directly under the 2 revealed cards)
    let pairBar = table.querySelector("#evPairBar");
    if (hand && pair && !pairBar) {
      pairBar = document.createElement("div");
      pairBar.id = "evPairBar";
      pairBar.className = "ev-pair-bar";
      pairBar.hidden = true;
      pair.insertAdjacentElement("afterend", pairBar);
    }

    // Expanded card save button in #squeezeTable nav (Surface B desk-enlarged & Surface C album-enlarged)
    // Placed in nav (outside .enlarged) so clicking it NEVER triggers zoom.onclick = leave!
    let navSaveBtn = table.querySelector("#evNavSaveBtn");
    if (nav && !navSaveBtn) {
      navSaveBtn = document.createElement("button");
      navSaveBtn.type = "button";
      navSaveBtn.id = "evNavSaveBtn";
      navSaveBtn.className = "ev-nav-save-btn";
      navSaveBtn.hidden = true;
      navSaveBtn.innerHTML = ICON_CARD + "<span>保存这张证物卡</span>";
      navSaveBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        if (!zoom || zoom.hidden) return;
        const p = zoom.querySelector("p");
        const c = zoom.querySelector("canvas");
        const no = parseDossierNo(p ? p.textContent : "");
        if (no && c) openDossier(no, c, navSaveBtn);
      });
      if (putaway) nav.insertBefore(navSaveBtn, putaway);
      else nav.appendChild(navSaveBtn);
    }

    let lastPairSig = "";
    let syncing = false;
    let obs = null;

    function setHidden(el, hide) {
      if (!el) return;
      const want = Boolean(hide);
      if (el.hidden !== want) el.hidden = want;
    }

    function syncSqueezeUI() {
      if (syncing) return;
      syncing = true;
      try {
        if (!table.open) {
          setHidden(pairBar, true);
          setHidden(navSaveBtn, true);
          return;
        }

        // Check Surface B: Dual Desk Showcase (.pair visible & showing Book 2 baseball dossier cards)
        if (pairBar && pair && hand && !hand.hidden && !pair.hidden) {
          const cards = Array.from(pair.querySelectorAll("button.covered"));
          const entries = [];
          for (let i = 0; i < cards.length; i++) {
            const cap = cards[i].querySelector(".card-cap");
            const c = cards[i].querySelector("canvas");
            const no = parseDossierNo(cap ? cap.textContent : "");
            if (no && c) entries.push({ no: no, canvas: c, meta: DOSSIER_META[no] });
          }
          if (entries.length > 0) {
            const sig = entries.map(function (it) { return it.no; }).join(",");
            if (sig !== lastPairSig || pairBar.childElementCount !== entries.length) {
              lastPairSig = sig;
              pairBar.replaceChildren();
              entries.forEach(function (entry) {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "ev-pair-save-btn";
                btn.dataset.evSaveDossier = entry.no;
                btn.setAttribute("aria-label", "保存证物 #" + entry.no + " " + entry.meta.title);
                btn.innerHTML = ICON_CARD + "<span>存 #" + entry.no + " · " + entry.meta.title + "</span>";
                btn.addEventListener("click", function (e) {
                  e.stopPropagation();
                  openDossier(entry.no, entry.canvas, btn);
                });
                pairBar.appendChild(btn);
              });
            }
            setHidden(pairBar, false);
          } else {
            setHidden(pairBar, true);
            lastPairSig = "";
          }
        } else {
          setHidden(pairBar, true);
        }

        // Check Surface B/C: Expanded Card (.enlarged visible with a Book 2 baseball dossier card)
        if (navSaveBtn && zoom && !zoom.hidden) {
          const p = zoom.querySelector("p");
          const c = zoom.querySelector("canvas");
          const no = parseDossierNo(p ? p.textContent : "");
          if (no && c) {
            setHidden(navSaveBtn, false);
            if (navSaveBtn.dataset.evSaveDossier !== no) {
              navSaveBtn.dataset.evSaveDossier = no;
              navSaveBtn.setAttribute("aria-label", "保存证物 #" + no + " " + DOSSIER_META[no].title);
            }
          } else {
            setHidden(navSaveBtn, true);
            if (navSaveBtn.dataset.evSaveDossier) delete navSaveBtn.dataset.evSaveDossier;
          }
        } else if (navSaveBtn) {
          setHidden(navSaveBtn, true);
          if (navSaveBtn.dataset.evSaveDossier) delete navSaveBtn.dataset.evSaveDossier;
        }
      } finally {
        if (obs) obs.takeRecords();
        syncing = false;
      }
    }

    obs = new MutationObserver(syncSqueezeUI);
    obs.observe(table, {
      attributes: true,
      attributeFilter: ["open", "hidden", "class", "data-album"],
      childList: true,
      subtree: true
    });
    table.addEventListener("close", syncSqueezeUI);
    syncSqueezeUI();
  }

  function initStudyDesk() {
    const existing = document.getElementById("squeezeTable");
    if (existing) {
      attachSqueezeTable(existing);
      return;
    }
    // Handle case where evidence-share.js loads before desk-play.js mounts #squeezeTable
    if (!document.getElementById("stageWorld")) return;
    const bodyObs = new MutationObserver(function () {
      const tbl = document.getElementById("squeezeTable");
      if (tbl) {
        bodyObs.disconnect();
        attachSqueezeTable(tbl);
      }
    });
    bodyObs.observe(document.body, { childList: true });
  }

  /* =========================================================================
   * 8. BOOTSTRAP
   * ========================================================================= */
  function boot() {
    initCourtroomProofs();
    initStudyDesk();
    if (isBook2Page() && window.location.hash) {
      landFromHash(window.location.hash);
    }
    window.addEventListener("hashchange", function () {
      if (isBook2Page()) landFromHash(window.location.hash);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  window.DeepReadEvidenceShare = Object.freeze({
    openProof: openProof,
    openDossier: openDossier,
    close: closeModal,
    landFromHash: landFromHash,
    resolveSiteHref: resolveSiteHref,
    canonicalUrlFor: canonicalUrlFor,
    drawQr: drawQr,
    encodeQrMatrix: encodeQrMatrix,
    DOSSIER_META: DOSSIER_META
  });
})();
