/* Pure client-side #articleBody anchor capture, viewport tracking, and jump/highlight utility.
 * Zero dependencies, no storage, no network, no URL/log leakage, no auto-scroll or UI chrome.
 */
(function (root) {
  "use strict";

  var BODY_ID = "articleBody";
  var STYLE_ID = "reader-anchor-style";
  var HL_ATTR = "data-reader-anchor-hl";
  var BLOCK_ATTR = "data-reader-anchor-block";
  var FADE_ATTR = "data-ra-fade";

  var CONTEXT_LEN = 24;
  var MAX_DIRECT_TXT = 160;
  var HEAD_TXT = 80;
  var TAIL_TXT = 60;
  var HERE_SNIPPET_LEN = 36;
  var HIGHLIGHT_HOLD_MS = 1800;
  var HIGHLIGHT_FADE_MS = 480;
  var MAX_MATCH_SCAN = 600;

  var SKIP_SUBTREE_SEL =
    "script,style,noscript,svg,canvas,template,button,input,select,textarea,.sandbox-card,.brain-ppt-lab,.daio-file";
  var BLOCK_TAGS = {
    P: 1,
    H1: 1,
    H2: 1,
    H3: 1,
    H4: 1,
    H5: 1,
    H6: 1,
    LI: 1,
    BLOCKQUOTE: 1,
    FIGCAPTION: 1,
    SUMMARY: 1,
    ASIDE: 1,
    TD: 1,
    TH: 1,
    DT: 1,
    DD: 1
  };
  var BLOCK_DIV_CLASSES = {
    "chapter-lede-box": 1,
    "slip-zh": 1,
    "fact": 1
  };
  var HEADING_LEVEL = { H1: 1, H2: 2, H3: 3, H4: 4, H5: 5, H6: 6 };
  var WS_RE = /[\s\u00A0\u3000\uFEFF]/;
  var WS_ALL_RE = /[\s\u00A0\u3000\uFEFF]+/g;

  var activeMarks = [];
  var activeBlock = null;
  var fadeTimer = null;
  var clearTimer = null;

  function getBody() {
    return document.getElementById(BODY_ID);
  }

  function hasClass(el, map) {
    if (!el || !el.classList) return false;
    for (var i = 0; i < el.classList.length; i++) {
      if (map[el.classList[i]]) return true;
    }
    return false;
  }

  function isSkippedSubtree(el) {
    if (!el || el.nodeType !== 1) return false;
    try {
      return el.matches(SKIP_SUBTREE_SEL);
    } catch (e) {
      return false;
    }
  }

  function isBlockCandidate(el) {
    if (!el || el.nodeType !== 1) return false;
    if (BLOCK_TAGS[el.tagName]) return true;
    if (el.tagName === "DIV" && hasClass(el, BLOCK_DIV_CLASSES)) return true;
    return false;
  }

  function containsNestedBlock(el) {
    var stack = [];
    for (var c = el.firstElementChild; c; c = c.nextElementSibling) {
      stack.push(c);
    }
    while (stack.length) {
      var cur = stack.pop();
      if (isSkippedSubtree(cur)) continue;
      if (isBlockCandidate(cur)) return true;
      for (var ch = cur.firstElementChild; ch; ch = ch.nextElementSibling) {
        stack.push(ch);
      }
    }
    return false;
  }

  function makeStyleCache() {
    var map = typeof Map === "function" ? new Map() : null;
    return function isElementVisible(el, stopAt) {
      var cur = el;
      while (cur && cur.nodeType === 1 && cur !== stopAt) {
        if (map && map.has(cur)) {
          if (!map.get(cur)) return false;
          cur = cur.parentElement;
          continue;
        }
        var vis = true;
        if (cur.hidden) {
          vis = false;
        } else {
          var parent = cur.parentElement;
          if (parent && parent.tagName === "DETAILS" && !parent.open && cur.tagName !== "SUMMARY") {
            vis = false;
          } else if (typeof window.getComputedStyle === "function") {
            var st = window.getComputedStyle(cur);
            if (st && (st.display === "none" || st.visibility === "hidden")) {
              vis = false;
            }
          }
        }
        if (map) map.set(cur, vis);
        if (!vis) return false;
        cur = cur.parentElement;
      }
      return true;
    };
  }

  function collectBlocks(body) {
    var blocks = [];
    var isVisible = makeStyleCache();
    var currentSec = "";
    var secCounters = {};

    function walk(node) {
      for (var child = node.firstElementChild; child; child = child.nextElementSibling) {
        if (isSkippedSubtree(child)) continue;

        if (child.tagName === "H2" && child.id) {
          currentSec = child.id;
        }

        if (isBlockCandidate(child) && !containsNestedBlock(child)) {
          var sec = currentSec;
          var si = secCounters[sec] || 0;
          secCounters[sec] = si + 1;
          blocks.push({
            el: child,
            bi: blocks.length,
            id: child.id || "",
            sec: sec,
            si: si,
            hidden: !isVisible(child, body)
          });
        } else {
          walk(child);
        }
      }
    }

    walk(body);
    return blocks;
  }

  function collectTextNodes(blockEl, body, visibleOnly, isVisible) {
    var nodes = [];
    var walker = document.createTreeWalker(blockEl, NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue) continue;
      var p = n.parentElement;
      if (!p) continue;
      var skip = false;
      var cur = p;
      while (cur && cur !== blockEl && cur !== body) {
        if (isSkippedSubtree(cur)) {
          skip = true;
          break;
        }
        cur = cur.parentElement;
      }
      if (skip) continue;
      if (visibleOnly && !isVisible(p, blockEl.parentElement)) continue;
      nodes.push(n);
    }
    return nodes;
  }

  function toLowerSingle(ch) {
    var lc = ch.toLowerCase();
    return lc.length === 1 ? lc : ch;
  }

  function normalizeText(str) {
    return String(str || "").replace(WS_ALL_RE, " ").trim();
  }

  function compactText(str) {
    return String(str || "").replace(WS_ALL_RE, "").toLowerCase();
  }

  function findClosestInside(el, selector, stopAt) {
    var cur = el;
    while (cur && cur.nodeType === 1 && cur !== stopAt) {
      if (cur.matches && cur.matches(selector)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }

  function getTriVisibleBounds(triEl, body, isVisible) {
    var mainEl = triEl.querySelector(".amt-main");
    var tNodes = collectTextNodes(triEl, body, true, isVisible);
    if (!tNodes.length && mainEl) {
      tNodes = collectTextNodes(mainEl, body, false, isVisible);
    }
    if (!tNodes.length) {
      tNodes = collectTextNodes(triEl, body, false, isVisible);
    }
    if (!tNodes.length) return null;
    var first = tNodes[0];
    var last = tNodes[tNodes.length - 1];
    return {
      startNode: first,
      startOff: 0,
      endNode: last,
      endOff: last.nodeValue.length
    };
  }

  function buildStream(blocks, body, mode) {
    // mode: "norm" | "compact" | "norm-all" | "compact-all" | "currency"
    var visibleOnly = mode === "norm" || mode === "compact" || mode === "currency";
    var stripSpaces = mode === "compact" || mode === "compact-all" || mode === "currency";
    var useCurrencyTokens = mode === "currency";

    var isVisible = makeStyleCache();
    var rawChars = [];
    var origChars = [];
    var nodes = [];
    var offsets = [];
    var ends = [];
    var blockIndices = [];
    var blockStartIdx = {};
    var blockEndIdx = {};
    var triSpanBounds = {}; // streamIdx -> { startNode, startOff, endNode, endOff }
    var triCatalog = [];
    var triKeyToToken = {};
    var nextTriCode = 0xE000;

    for (var i = 0; i < blocks.length; i++) {
      var blk = blocks[i];
      if (!stripSpaces && rawChars.length > 0 && rawChars[rawChars.length - 1] !== " ") {
        rawChars.push(" ");
        origChars.push(" ");
        nodes.push(null);
        offsets.push(0);
        ends.push(0);
        blockIndices.push(blk.bi);
      }

      blockStartIdx[blk.bi] = rawChars.length;
      var tNodes = collectTextNodes(blk.el, body, visibleOnly, isVisible);
      var seenTri = typeof Set === "function" ? new Set() : null;
      var seenTriArr = seenTri ? null : [];

      for (var t = 0; t < tNodes.length; t++) {
        var tn = tNodes[t];
        if (useCurrencyTokens) {
          var tri = findClosestInside(tn.parentElement, ".tri-amt", blk.el);
          if (tri) {
            var already = seenTri ? seenTri.has(tri) : seenTriArr.indexOf(tri) !== -1;
            if (already) continue;
            if (seenTri) seenTri.add(tri);
            else seenTriArr.push(tri);

            var jpy = (tri.getAttribute("data-jpy") || "").trim();
            var usd = (tri.getAttribute("data-usd") || "").trim();
            var cny = (tri.getAttribute("data-cny") || "").trim();
            var bounds = getTriVisibleBounds(tri, body, isVisible);
            if ((jpy || usd || cny) && bounds && nextTriCode < 0xF800) {
              var key = compactText(jpy) + "|" + compactText(usd) + "|" + compactText(cny);
              var tok = triKeyToToken[key];
              if (!tok) {
                tok = String.fromCharCode(nextTriCode++);
                triKeyToToken[key] = tok;
                triCatalog.push({
                  tok: tok,
                  jpy: compactText(jpy),
                  usd: compactText(usd),
                  cny: compactText(cny)
                });
              }
              var idx = rawChars.length;
              rawChars.push(tok);
              origChars.push(tok);
              nodes.push(bounds.startNode);
              offsets.push(bounds.startOff);
              ends.push(bounds.endOff);
              blockIndices.push(blk.bi);
              triSpanBounds[idx] = bounds;
              continue;
            }
          }
        }

        var val = tn.nodeValue;
        for (var j = 0; j < val.length; j++) {
          var ch = val.charAt(j);
          if (WS_RE.test(ch)) {
            if (stripSpaces) continue;
            if (rawChars.length === 0 || rawChars[rawChars.length - 1] === " ") continue;
            rawChars.push(" ");
            origChars.push(" ");
            nodes.push(tn);
            offsets.push(j);
            ends.push(j + 1);
            blockIndices.push(blk.bi);
          } else {
            rawChars.push(toLowerSingle(ch));
            origChars.push(ch);
            nodes.push(tn);
            offsets.push(j);
            ends.push(j + 1);
            blockIndices.push(blk.bi);
          }
        }
      }
      blockEndIdx[blk.bi] = rawChars.length;
    }

    while (rawChars.length > 0 && rawChars[rawChars.length - 1] === " ") {
      rawChars.pop();
      origChars.pop();
      nodes.pop();
      offsets.pop();
      ends.pop();
      blockIndices.pop();
    }

    return {
      raw: rawChars.join(""),
      orig: origChars.join(""),
      nodes: nodes,
      offsets: offsets,
      ends: ends,
      blocks: blockIndices,
      blockStartIdx: blockStartIdx,
      blockEndIdx: blockEndIdx,
      triSpanBounds: triSpanBounds,
      triCatalog: triCatalog,
      isVisible: isVisible
    };
  }

  function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function canonicalizeCurrencyQuery(query, triCatalog) {
    if (!triCatalog || !triCatalog.length) return null;
    var q = compactText(query);
    if (!q) return null;
    var changed = false;

    var sortedCatalog = triCatalog.slice().sort(function (a, b) {
      var la = Math.max(a.jpy.length, a.usd.length, a.cny.length);
      var lb = Math.max(b.jpy.length, b.usd.length, b.cny.length);
      return lb - la;
    });

    for (var i = 0; i < sortedCatalog.length; i++) {
      var item = sortedCatalog[i];
      var forms = [];
      if (item.jpy) forms.push(item.jpy);
      if (item.usd && forms.indexOf(item.usd) === -1) forms.push(item.usd);
      if (item.cny && forms.indexOf(item.cny) === -1) forms.push(item.cny);
      if (!forms.length) continue;

      forms.sort(function (a, b) {
        return b.length - a.length;
      });
      var alt = forms.map(escapeRegExp).join("|");
      // Matches tri-currency forms like A(=B=C), A(B\u00B7C), or A(\u7EA6\u5408B\u3001C)
      var openP = "[(\\uFF08]";
      var closeP = "[)\\uFF09]";
      var sep = "[=\\u00B7\\u3001\\uFF0C,/\\u7EA6\\u5408]{0,4}";
      var fullRe = new RegExp(
        "(?:" + alt + ")(?:" + openP + sep + "(?:" + alt + ")(?:" + sep + "(?:" + alt + "))?" + closeP + ")?",
        "g"
      );
      q = q.replace(fullRe, function (match, offset, fullStr) {
        if (offset > 0 && /[\d.,]/.test(fullStr.charAt(offset - 1))) {
          return match;
        }
        changed = true;
        return item.tok;
      });
    }

    return changed ? q : null;
  }

  function mapSpanToRange(stream, startIdx, endIdx, body) {
    var a = startIdx;
    var b = endIdx - 1;
    while (a <= b && !stream.nodes[a]) a++;
    while (b >= a && !stream.nodes[b]) b--;
    if (a > b) return null;

    var startNode = stream.nodes[a];
    var startOff = stream.offsets[a];
    var endNode = stream.nodes[b];
    var endOff = stream.ends[b];

    if (stream.triSpanBounds && stream.triSpanBounds[a]) {
      startNode = stream.triSpanBounds[a].startNode;
      startOff = stream.triSpanBounds[a].startOff;
    }
    if (stream.triSpanBounds && stream.triSpanBounds[b]) {
      endNode = stream.triSpanBounds[b].endNode;
      endOff = stream.triSpanBounds[b].endOff;
    }

    // If a hidden .amt-sub node was matched in fallback pass, remap to visible .amt-main.
    var startSub = findClosestInside(startNode.parentElement, ".amt-sub", body);
    if (startSub && !stream.isVisible(startSub, body)) {
      var triA = findClosestInside(startSub.parentElement, ".tri-amt", body);
      if (triA) {
        var bA = getTriVisibleBounds(triA, body, stream.isVisible);
        if (bA) {
          startNode = bA.startNode;
          startOff = bA.startOff;
        }
      }
    }
    var endSub = findClosestInside(endNode.parentElement, ".amt-sub", body);
    if (endSub && !stream.isVisible(endSub, body)) {
      var triB = findClosestInside(endSub.parentElement, ".tri-amt", body);
      if (triB) {
        var bB = getTriVisibleBounds(triB, body, stream.isVisible);
        if (bB) {
          endNode = bB.endNode;
          endOff = bB.endOff;
        }
      }
    }

    try {
      var range = document.createRange();
      range.setStart(startNode, Math.min(startOff, startNode.nodeValue.length));
      range.setEnd(endNode, Math.min(endOff, endNode.nodeValue.length));
      if (range.collapsed) return null;
      return range;
    } catch (e) {
      return null;
    }
  }

  function intersectTextNodeWithRange(textNode, range, probe) {
    var len = textNode.nodeValue.length;
    if (!len) return null;
    try {
      probe.setStart(textNode, len);
      probe.collapse(true);
      if (probe.compareBoundaryPoints(Range.START_TO_START, range) <= 0) return null;

      probe.setStart(textNode, 0);
      probe.collapse(true);
      if (probe.compareBoundaryPoints(Range.END_TO_END, range) >= 0) return null;
    } catch (e) {
      return null;
    }
    var s = textNode === range.startContainer ? range.startOffset : 0;
    var e = textNode === range.endContainer ? range.endOffset : len;
    if (e <= s) return null;
    return { start: s, end: e };
  }

  function getTopHeaderBottom() {
    var sels = [".desktop-topbar", ".mobile-bar", "[data-reader-topbar]"];
    var maxBottom = 0;
    var vh = window.innerHeight || 800;
    for (var i = 0; i < sels.length; i++) {
      var els = document.querySelectorAll(sels[i]);
      for (var j = 0; j < els.length; j++) {
        var el = els[j];
        if (el.hidden) continue;
        var st = window.getComputedStyle(el);
        if (!st || st.display === "none" || st.visibility === "hidden" || parseFloat(st.opacity) === 0) {
          continue;
        }
        if (st.position !== "fixed" && st.position !== "sticky") continue;
        var r = el.getBoundingClientRect();
        if (r.height > 0 && r.top <= 4 && r.bottom > 0 && r.bottom < vh * 0.35) {
          if (r.bottom > maxBottom) maxBottom = r.bottom;
        }
      }
    }
    return Math.round(maxBottom);
  }

  function firstVisibleRect(range) {
    if (!range) return null;
    var rects = range.getClientRects ? range.getClientRects() : [];
    for (var i = 0; i < rects.length; i++) {
      if (rects[i].width > 0 || rects[i].height > 0) return rects[i];
    }
    var br = range.getBoundingClientRect ? range.getBoundingClientRect() : null;
    if (br && (br.width > 0 || br.height > 0)) return br;
    return null;
  }

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent =
      "mark[" + HL_ATTR + '="1"]{' +
      "background:rgba(245,158,11,0.34);" +
      "background:color-mix(in srgb,var(--accent,#d97706) 28%,transparent);" +
      "color:inherit;font:inherit;padding:0;margin:0;border:0;border-radius:2px;" +
      "box-decoration-break:clone;-webkit-box-decoration-break:clone;" +
      "transition:background-color 0.45s ease;}" +
      "mark[" + HL_ATTR + '="1"][' + FADE_ATTR + '="1"]{background:transparent;}' +
      "[" + BLOCK_ATTR + '="1"]{' +
      "outline:2px solid rgba(245,158,11,0.5);" +
      "outline:2px solid color-mix(in srgb,var(--accent,#d97706) 45%,transparent);" +
      "outline-offset:4px;border-radius:4px;transition:outline-color 0.45s ease;}" +
      "[" + BLOCK_ATTR + '="1"][' + FADE_ATTR + '="1"]{outline-color:transparent;}';
    (document.head || document.documentElement).appendChild(style);
  }

  function clearHighlight() {
    if (fadeTimer) {
      clearTimeout(fadeTimer);
      fadeTimer = null;
    }
    if (clearTimer) {
      clearTimeout(clearTimer);
      clearTimer = null;
    }
    if (activeBlock) {
      activeBlock.removeAttribute(BLOCK_ATTR);
      activeBlock.removeAttribute(FADE_ATTR);
      activeBlock = null;
    }
    if (activeMarks.length) {
      var parents = [];
      for (var i = 0; i < activeMarks.length; i++) {
        var mark = activeMarks[i];
        var p = mark.parentNode;
        if (!p) continue;
        while (mark.firstChild) {
          p.insertBefore(mark.firstChild, mark);
        }
        p.removeChild(mark);
        if (parents.indexOf(p) === -1) parents.push(p);
      }
      for (var j = 0; j < parents.length; j++) {
        try {
          parents[j].normalize();
        } catch (e) {}
      }
      activeMarks = [];
    }
  }

  function scheduleClear() {
    fadeTimer = setTimeout(function () {
      for (var i = 0; i < activeMarks.length; i++) {
        if (activeMarks[i].parentNode) {
          activeMarks[i].setAttribute(FADE_ATTR, "1");
        }
      }
      if (activeBlock) {
        activeBlock.setAttribute(FADE_ATTR, "1");
      }
    }, HIGHLIGHT_HOLD_MS);

    clearTimer = setTimeout(clearHighlight, HIGHLIGHT_HOLD_MS + HIGHLIGHT_FADE_MS);
  }

  function wrapRanges(ranges, body) {
    ensureStyles();
    var isVisible = makeStyleCache();
    var probe = document.createRange();
    var byNode = typeof Map === "function" ? new Map() : null;
    var nodeOrder = [];

    function addSlice(tn, start, end) {
      if (!tn || end <= start) return;
      var list;
      if (byNode) {
        list = byNode.get(tn);
        if (!list) {
          list = [];
          byNode.set(tn, list);
          nodeOrder.push(tn);
        }
      } else {
        var idx = nodeOrder.indexOf(tn);
        if (idx === -1) {
          nodeOrder.push(tn);
          tn.__raSlices = [];
        }
        list = tn.__raSlices;
      }
      list.push({ start: start, end: end });
    }

    for (var rIdx = 0; rIdx < ranges.length; rIdx++) {
      var range = ranges[rIdx];
      if (!range || range.collapsed) continue;
      var ancestor = range.commonAncestorContainer;
      if (ancestor.nodeType === 3) {
        if (ancestor.parentElement && isVisible(ancestor.parentElement, body)) {
          addSlice(ancestor, range.startOffset, range.endOffset);
        }
        continue;
      }

      var rootEl = ancestor.nodeType === 1 ? ancestor : body;
      var walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, null);
      var tn;
      while ((tn = walker.nextNode())) {
        if (!tn.nodeValue) continue;
        var p = tn.parentElement;
        if (!p || !body.contains(p)) continue;
        var skip = false;
        var cur = p;
        while (cur && cur !== body) {
          if (isSkippedSubtree(cur)) {
            skip = true;
            break;
          }
          cur = cur.parentElement;
        }
        if (skip || !isVisible(p, body)) continue;
        var hit = intersectTextNodeWithRange(tn, range, probe);
        if (!hit) continue;
        var sub = tn.nodeValue.slice(hit.start, hit.end);
        if (!sub || (!sub.trim() && isBlockCandidate(p))) continue;
        addSlice(tn, hit.start, hit.end);
      }
    }

    for (var nIdx = 0; nIdx < nodeOrder.length; nIdx++) {
      var textNode = nodeOrder[nIdx];
      var rawList = byNode ? byNode.get(textNode) : textNode.__raSlices;
      if (!byNode && textNode.__raSlices) delete textNode.__raSlices;
      if (!textNode.parentNode || !rawList || !rawList.length) continue;

      rawList.sort(function (a, b) {
        return a.start - b.start || a.end - b.end;
      });
      var merged = [];
      for (var mIdx = 0; mIdx < rawList.length; mIdx++) {
        var curSl = rawList[mIdx];
        if (!merged.length || curSl.start > merged[merged.length - 1].end) {
          merged.push({ start: curSl.start, end: curSl.end });
        } else if (curSl.end > merged[merged.length - 1].end) {
          merged[merged.length - 1].end = curSl.end;
        }
      }

      // Split right-to-left so earlier offsets remain valid in textNode.
      for (var sIdx = merged.length - 1; sIdx >= 0; sIdx--) {
        var sl = merged[sIdx];
        var target = textNode;
        if (sl.end < target.nodeValue.length) {
          target.splitText(sl.end);
        }
        if (sl.start > 0) {
          target = target.splitText(sl.start);
        }
        var mark = document.createElement("mark");
        mark.setAttribute(HL_ATTR, "1");
        target.parentNode.insertBefore(mark, target);
        mark.appendChild(target);
        activeMarks.push(mark);
      }
    }

    if (activeMarks.length) {
      scheduleClear();
      return true;
    }
    return false;
  }

  function highlightBlockElement(el) {
    ensureStyles();
    el.setAttribute(BLOCK_ATTR, "1");
    el.removeAttribute(FADE_ATTR);
    activeBlock = el;
    scheduleClear();
  }

  function openEnclosingDetails(el, body) {
    var cur = el;
    var opened = false;
    while (cur && cur !== body) {
      if (cur.tagName === "DETAILS" && !cur.open) {
        cur.open = true;
        opened = true;
      }
      cur = cur.parentElement;
    }
    return opened;
  }

  function scrollToRect(rect, anchor, isHereRestore) {
    if (!rect) return;
    var headerBottom = getTopHeaderBottom();
    var vh = window.innerHeight || 800;
    var avail = Math.max(120, vh - headerBottom);
    var desiredTop;

    if (isHereRestore) {
      var dy = anchor && typeof anchor.dy === "number" && isFinite(anchor.dy) ? anchor.dy : 16;
      desiredTop = headerBottom + Math.max(8, Math.min(dy, Math.round(avail * 0.48)));
    } else {
      desiredTop = headerBottom + Math.max(20, Math.min(Math.round(avail * 0.26), 180));
    }

    var targetY = Math.max(0, Math.round((window.scrollY || window.pageYOffset || 0) + rect.top - desiredTop));
    var curX = window.scrollX || window.pageXOffset || 0;
    try {
      window.scrollTo({ top: targetY, left: curX, behavior: "instant" });
    } catch (e) {
      window.scrollTo(curX, targetY);
    }
    var docEl = document.documentElement;
    if (docEl && Math.abs((window.scrollY || window.pageYOffset || 0) - targetY) > 4) {
      var prevBehavior = docEl.style.scrollBehavior;
      docEl.style.scrollBehavior = "auto";
      window.scrollTo(curX, targetY);
      docEl.style.scrollBehavior = prevBehavior;
    }
  }

  function buildAnchorObject(kind, stream, blocksByBi, startIdx, endIdx, dy) {
    if (startIdx < 0 || endIdx <= startIdx || startIdx >= stream.orig.length) return null;

    var startBi = stream.blocks[startIdx];
    var endBi = stream.blocks[endIdx - 1];
    var startBlk = blocksByBi[startBi];
    var endBlk = blocksByBi[endBi];
    if (!startBlk || !endBlk) return null;

    var bStart = stream.blockStartIdx[startBi] || 0;
    var off = Math.max(0, startIdx - bStart);
    var len = endIdx - startIdx;
    var full = stream.orig.slice(startIdx, endIdx).trim();
    if (!full) return null;

    var pre = stream.orig.slice(Math.max(0, startIdx - CONTEXT_LEN), startIdx);
    var suf = stream.orig.slice(endIdx, Math.min(stream.orig.length, endIdx + CONTEXT_LEN));

    var out = {
      v: 1,
      k: kind,
      bi: startBlk.bi,
      si: startBlk.si,
      off: off,
      len: len
    };

    if (startBlk.id) out.id = startBlk.id;
    if (startBlk.sec) out.sec = startBlk.sec;
    if (pre) out.pre = pre;

    if (full.length <= MAX_DIRECT_TXT) {
      out.txt = full;
    } else {
      out.txt = full.slice(0, HEAD_TXT);
      out.tail = full.slice(-TAIL_TXT);
    }

    if (suf) out.suf = suf;

    if (endBlk.bi !== startBlk.bi) {
      var eStart = stream.blockStartIdx[endBi] || 0;
      out.eb = endBlk.bi;
      out.eo = Math.max(0, endIdx - eStart);
    }

    if (kind === "here" && typeof dy === "number" && isFinite(dy)) {
      out.dy = Math.round(dy);
    }

    return out;
  }

  /* =========================================================
   * PUBLIC API 1: capture(range?) defaults to the reader's selection.
   * ========================================================= */
  function capture(range) {
    var body = getBody();
    if (!body) return null;
    if (!range) {
      var sel = window.getSelection && window.getSelection();
      if (!sel || !sel.rangeCount || sel.isCollapsed) return null;
      range = sel.getRangeAt(0);
    }
    if (!range || range.collapsed) return null;
    if (!body.contains(range.startContainer) && !body.contains(range.endContainer)) {
      return null;
    }

    var allBlocks = collectBlocks(body);
    var visibleBlocks = [];
    var blocksByBi = {};
    for (var i = 0; i < allBlocks.length; i++) {
      blocksByBi[allBlocks[i].bi] = allBlocks[i];
      if (!allBlocks[i].hidden) visibleBlocks.push(allBlocks[i]);
    }
    if (!visibleBlocks.length) return null;

    var stream = buildStream(visibleBlocks, body, "norm");
    if (!stream.orig.length) return null;

    var probe = document.createRange();
    var nodeCache = typeof Map === "function" ? new Map() : null;
    var firstIdx = -1;
    var lastIdx = -1;

    for (var k = 0; k < stream.nodes.length; k++) {
      var tn = stream.nodes[k];
      if (!tn) continue;
      var span;
      if (nodeCache && nodeCache.has(tn)) {
        span = nodeCache.get(tn);
      } else {
        span = intersectTextNodeWithRange(tn, range, probe);
        if (nodeCache) nodeCache.set(tn, span);
      }
      if (!span) continue;
      var chStart = stream.offsets[k];
      var chEnd = stream.ends[k];
      if (chEnd > span.start && chStart < span.end) {
        if (firstIdx === -1) firstIdx = k;
        lastIdx = k;
      }
    }

    if (firstIdx === -1 || lastIdx < firstIdx) return null;

    // Trim leading/trailing spaces on captured range
    while (firstIdx <= lastIdx && (!stream.nodes[firstIdx] || stream.orig.charAt(firstIdx) === " ")) {
      firstIdx++;
    }
    while (lastIdx >= firstIdx && (!stream.nodes[lastIdx] || stream.orig.charAt(lastIdx) === " ")) {
      lastIdx--;
    }
    if (firstIdx > lastIdx) return null;

    return buildAnchorObject("sel", stream, blocksByBi, firstIdx, lastIdx + 1, null);
  }

  /* =========================================================
   * PUBLIC API 2: here()
   * ========================================================= */
  function charRectAt(stream, idx, probe) {
    var tn = stream.nodes[idx];
    if (!tn) return null;
    try {
      probe.setStart(tn, stream.offsets[idx]);
      probe.setEnd(tn, Math.min(stream.ends[idx], tn.nodeValue.length));
      return firstVisibleRect(probe);
    } catch (e) {
      return null;
    }
  }

  function here() {
    var body = getBody();
    if (!body) return null;

    var allBlocks = collectBlocks(body);
    var visibleBlocks = [];
    var blocksByBi = {};
    for (var i = 0; i < allBlocks.length; i++) {
      blocksByBi[allBlocks[i].bi] = allBlocks[i];
      if (!allBlocks[i].hidden) visibleBlocks.push(allBlocks[i]);
    }
    if (!visibleBlocks.length) return null;

    var headerBottom = getTopHeaderBottom();
    var vh = window.innerHeight || 800;
    var anchorY = headerBottom + 16;

    var chosen = null;
    var chosenRect = null;
    var firstBelow = null;
    var firstBelowRect = null;

    for (var b = 0; b < visibleBlocks.length; b++) {
      var blk = visibleBlocks[b];
      var r = blk.el.getBoundingClientRect();
      if (r.height <= 0 || r.width <= 0) continue;
      if (r.bottom <= headerBottom + 2) continue;
      if (r.top >= vh - 2) break;

      if (r.top <= anchorY && r.bottom > anchorY + 2) {
        chosen = blk;
        chosenRect = r;
        break;
      }
      if (!firstBelow && r.bottom > anchorY) {
        firstBelow = blk;
        firstBelowRect = r;
      }
    }

    if (!chosen) {
      chosen = firstBelow;
      chosenRect = firstBelowRect;
    }
    if (!chosen) return null;

    var stream = buildStream(visibleBlocks, body, "norm");
    var bStart = stream.blockStartIdx[chosen.bi];
    var bEnd = stream.blockEndIdx[chosen.bi];
    if (typeof bStart !== "number" || typeof bEnd !== "number" || bEnd <= bStart) {
      return null;
    }

    var startIdx = bStart;
    while (startIdx < bEnd && !stream.nodes[startIdx]) startIdx++;
    if (startIdx >= bEnd) return null;

    var probe = document.createRange();
    var lineTop = chosenRect.top;

    // If block starts above reading line, binary search for exact char at anchorY.
    if (chosenRect.top < anchorY - 4 && bEnd - startIdx > 1) {
      var lo = startIdx;
      var hi = bEnd - 1;
      var best = startIdx;
      while (lo <= hi) {
        var mid = (lo + hi) >> 1;
        var probeIdx = mid;
        while (probeIdx <= hi && (!stream.nodes[probeIdx] || stream.orig.charAt(probeIdx) === " ")) {
          probeIdx++;
        }
        if (probeIdx > hi) {
          hi = mid - 1;
          continue;
        }
        var cr = charRectAt(stream, probeIdx, probe);
        if (!cr) {
          lo = probeIdx + 1;
          continue;
        }
        if (cr.bottom > anchorY) {
          best = probeIdx;
          hi = mid - 1;
        } else {
          lo = probeIdx + 1;
        }
      }
      startIdx = best;
      var bestRect = charRectAt(stream, startIdx, probe);
      if (bestRect) lineTop = bestRect.top;
    } else {
      var firstRect = charRectAt(stream, startIdx, probe);
      if (firstRect) lineTop = firstRect.top;
    }

    while (startIdx < bEnd && (!stream.nodes[startIdx] || stream.orig.charAt(startIdx) === " ")) {
      startIdx++;
    }
    if (startIdx >= bEnd) {
      startIdx = bStart;
      while (startIdx < bEnd && !stream.nodes[startIdx]) startIdx++;
    }
    if (startIdx >= bEnd) return null;

    var endIdx = Math.min(bEnd, startIdx + HERE_SNIPPET_LEN);
    while (endIdx > startIdx + 1 && (!stream.nodes[endIdx - 1] || stream.orig.charAt(endIdx - 1) === " ")) {
      endIdx--;
    }

    var avail = Math.max(120, vh - headerBottom);
    var dy = Math.max(8, Math.min(Math.round(lineTop - headerBottom), Math.round(avail * 0.48)));

    return buildAnchorObject("here", stream, blocksByBi, startIdx, endIdx, dy);
  }

  /* =========================================================
   * PUBLIC API 3: jump(anchor, text, hash)
   * ========================================================= */
  function isAnchorLike(obj) {
    if (!obj || typeof obj !== "object") return false;
    return (
      typeof obj.txt === "string" ||
      typeof obj.id === "string" ||
      typeof obj.sec === "string" ||
      typeof obj.bi === "number"
    );
  }

  function resolveHashTarget(rawHash, body) {
    if (!rawHash || typeof rawHash !== "string") return null;
    var s = rawHash.trim();
    if (!s) return null;
    var hashPos = s.indexOf("#");
    if (hashPos !== -1) s = s.slice(hashPos + 1);
    if (!s) return null;
    try {
      s = decodeURIComponent(s);
    } catch (e) {}
    var el = document.getElementById(s);
    if (!el || !body.contains(el)) return null;
    return el;
  }

  function getHashScopes(targetEl, allBlocks) {
    if (!targetEl) return [];
    var scopes = [];
    var level = HEADING_LEVEL[targetEl.tagName] || 0;

    if (level > 0) {
      var secBlocks = [];
      var inSec = false;
      for (var i = 0; i < allBlocks.length; i++) {
        var blk = allBlocks[i];
        if (blk.el === targetEl) {
          inSec = true;
          secBlocks.push(blk);
          continue;
        }
        if (inSec) {
          var blv = HEADING_LEVEL[blk.el.tagName] || 0;
          if (blv > 0 && blv <= level) break;
          if (!blk.hidden) secBlocks.push(blk);
        }
      }
      if (secBlocks.length) scopes.push(secBlocks);
      return scopes;
    }

    // Specific prose block target (e.g. #c3p027)
    var exactBlock = null;
    for (var j = 0; j < allBlocks.length; j++) {
      if (allBlocks[j].el === targetEl) {
        exactBlock = allBlocks[j];
        break;
      }
    }
    if (exactBlock) {
      scopes.push([exactBlock]);
      if (exactBlock.sec) {
        var peerBlocks = [];
        for (var k = 0; k < allBlocks.length; k++) {
          if (allBlocks[k].sec === exactBlock.sec && !allBlocks[k].hidden) {
            peerBlocks.push(allBlocks[k]);
          }
        }
        if (peerBlocks.length > 1) scopes.push(peerBlocks);
      }
      return scopes;
    }

    // Container target (e.g. #take1, #proof-spoken, #ref1, #clock)
    var contained = [];
    for (var m = 0; m < allBlocks.length; m++) {
      if (targetEl.contains(allBlocks[m].el)) {
        contained.push(allBlocks[m]);
      }
    }
    if (contained.length) scopes.push(contained);
    return scopes;
  }

  function findAllOccurrences(haystack, needle, minPos, maxPos) {
    var hits = [];
    if (!needle || !haystack) return hits;
    var start = typeof minPos === "number" && minPos > 0 ? minPos : 0;
    var limit = typeof maxPos === "number" ? Math.min(haystack.length, maxPos) : haystack.length;
    var pos = start;
    while (pos < limit && hits.length < MAX_MATCH_SCAN) {
      var idx = haystack.indexOf(needle, pos);
      if (idx === -1 || idx + needle.length > limit) break;
      hits.push({ start: idx, end: idx + needle.length });
      pos = idx + 1;
    }
    return hits;
  }

  function commonSuffixLen(a, b) {
    var i = a.length - 1;
    var j = b.length - 1;
    var count = 0;
    while (i >= 0 && j >= 0 && a.charAt(i) === b.charAt(j)) {
      count++;
      i--;
      j--;
    }
    return count;
  }

  function commonPrefixLen(a, b) {
    var len = Math.min(a.length, b.length);
    var count = 0;
    while (count < len && a.charAt(count) === b.charAt(count)) {
      count++;
    }
    return count;
  }

  function scoreCandidate(cand, stream, anchor, blocksByBi, isEndAnchor) {
    if (!anchor) return -cand.start;

    var score = 0;
    var bi = stream.blocks[cand.start];
    var blk = blocksByBi[bi];

    if (blk) {
      if (!isEndAnchor && anchor.id && blk.id === anchor.id) score += 400;
      if (anchor.sec && blk.sec === anchor.sec) score += 180;

      var targetBi = isEndAnchor && typeof anchor.eb === "number" ? anchor.eb : anchor.bi;
      if (typeof targetBi === "number") {
        var bDiff = Math.abs(blk.bi - targetBi);
        if (bDiff === 0) score += 260;
        else score += Math.max(0, 120 - bDiff * 15);
      }

      if (!isEndAnchor && typeof anchor.si === "number" && anchor.sec && blk.sec === anchor.sec) {
        if (blk.si === anchor.si) score += 80;
      }

      var targetOff = isEndAnchor && typeof anchor.eo === "number" ? anchor.eo : anchor.off;
      if (typeof targetOff === "number" && typeof targetBi === "number" && blk.bi === targetBi) {
        var bStart = stream.blockStartIdx[bi] || 0;
        var candOff = isEndAnchor ? cand.end - bStart : cand.start - bStart;
        var oDiff = Math.abs(candOff - targetOff);
        score += Math.max(0, 200 - oDiff * 2);
      }
    }

    if (!isEndAnchor && anchor.pre) {
      var ancPre = compactText(anchor.pre);
      if (ancPre) {
        var candPre = compactText(stream.raw.slice(Math.max(0, cand.start - CONTEXT_LEN * 2), cand.start));
        var lcs = commonSuffixLen(candPre, ancPre);
        score += (lcs / ancPre.length) * 500 + lcs * 8;
      }
    }

    if (anchor.suf) {
      var ancSuf = compactText(anchor.suf);
      if (ancSuf) {
        var candSuf = compactText(stream.raw.slice(cand.end, Math.min(stream.raw.length, cand.end + CONTEXT_LEN * 2)));
        var lcp = commonPrefixLen(candSuf, ancSuf);
        score += (lcp / ancSuf.length) * 500 + lcp * 8;
      }
    }

    score -= cand.start * 0.0001;
    return score;
  }

  function pickBestCandidate(hits, stream, anchor, blocksByBi, isEndAnchor) {
    if (!hits.length) return null;
    if (hits.length === 1) return hits[0];
    var best = hits[0];
    var bestScore = scoreCandidate(best, stream, anchor, blocksByBi, isEndAnchor);
    for (var i = 1; i < hits.length; i++) {
      var sc = scoreCandidate(hits[i], stream, anchor, blocksByBi, isEndAnchor);
      if (sc > bestScore) {
        bestScore = sc;
        best = hits[i];
      }
    }
    return best;
  }

  function tryMatchInStream(stream, query, tailQuery, anchor, blocksByBi, body, mode) {
    var needle;
    var tailNeedle = "";
    if (mode === "norm" || mode === "norm-all") {
      needle = normalizeText(query).toLowerCase();
      if (tailQuery) tailNeedle = normalizeText(tailQuery).toLowerCase();
    } else if (mode === "compact" || mode === "compact-all") {
      needle = compactText(query);
      if (tailQuery) tailNeedle = compactText(tailQuery);
    } else if (mode === "currency") {
      needle = canonicalizeCurrencyQuery(query, stream.triCatalog);
      if (!needle) return null;
      if (tailQuery) {
        tailNeedle = canonicalizeCurrencyQuery(tailQuery, stream.triCatalog) || compactText(tailQuery);
      }
    } else {
      return null;
    }

    if (!needle) return null;
    var hits = findAllOccurrences(stream.raw, needle);
    if (!hits.length) return null;

    var startHit = pickBestCandidate(hits, stream, anchor, blocksByBi, false);
    if (!startHit) return null;

    var finalEnd = startHit.end;
    if (tailNeedle) {
      var expectedLen = anchor && typeof anchor.len === "number" ? anchor.len : 800;
      var windowMax = Math.min(stream.raw.length, startHit.start + Math.max(expectedLen * 2 + 400, 2000));
      var tailHits = findAllOccurrences(stream.raw, tailNeedle, startHit.start, windowMax);
      if (!tailHits.length) {
        tailHits = findAllOccurrences(stream.raw, tailNeedle, startHit.start, stream.raw.length);
      }
      if (tailHits.length) {
        var endHit = pickBestCandidate(tailHits, stream, anchor, blocksByBi, true);
        if (endHit && endHit.end >= startHit.end) {
          finalEnd = endHit.end;
        }
      }
    }

    var range = mapSpanToRange(stream, startHit.start, finalEnd, body);
    if (!range) return null;
    return {
      ranges: [range],
      primaryRange: range,
      startBi: stream.blocks[startHit.start]
    };
  }

  function tryMultiTermInScope(scopeBlocks, rawQuery, anchor, blocksByBi, body) {
    var terms = normalizeText(rawQuery).split(" ").filter(Boolean);
    if (terms.length < 2 || terms.length > 8) return null;

    // 1. Prefer a single block containing every term.
    var bestBlock = null;
    var bestBlockRanges = null;
    var bestBlockScore = -Infinity;

    for (var i = 0; i < scopeBlocks.length; i++) {
      var blk = scopeBlocks[i];
      var bStream = buildStream([blk], body, "norm");
      var bCompact = null;
      var bCurrency = null;
      var matchedRanges = [];
      var allFound = true;

      for (var t = 0; t < terms.length; t++) {
        var m = tryMatchInStream(bStream, terms[t], "", anchor, blocksByBi, body, "norm");
        if (!m) {
          if (!bCompact) bCompact = buildStream([blk], body, "compact");
          m = tryMatchInStream(bCompact, terms[t], "", anchor, blocksByBi, body, "compact");
        }
        if (!m) {
          if (!bCurrency) bCurrency = buildStream([blk], body, "currency");
          m = tryMatchInStream(bCurrency, terms[t], "", anchor, blocksByBi, body, "currency");
        }
        if (!m) {
          allFound = false;
          break;
        }
        matchedRanges.push(m.primaryRange);
      }

      if (allFound && matchedRanges.length) {
        var sc = 0;
        if (anchor) {
          if (anchor.id && blk.id === anchor.id) sc += 400;
          if (anchor.sec && blk.sec === anchor.sec) sc += 180;
          if (typeof anchor.bi === "number") sc += Math.max(0, 200 - Math.abs(blk.bi - anchor.bi) * 20);
        } else {
          sc = -i;
        }
        if (sc > bestBlockScore) {
          bestBlockScore = sc;
          bestBlock = blk;
          bestBlockRanges = matchedRanges;
        }
      }
    }

    if (bestBlock && bestBlockRanges) {
      // Order ranges in document order so scroll targets the earliest term in the block.
      bestBlockRanges.sort(function (a, b) {
        return a.compareBoundaryPoints(Range.START_TO_START, b);
      });
      return {
        ranges: bestBlockRanges,
        primaryRange: bestBlockRanges[0],
        startBi: bestBlock.bi
      };
    }

    // 2. Otherwise verify all terms exist somewhere in the scope, jump to earliest matched term.
    var sNorm = buildStream(scopeBlocks, body, "norm");
    var sCompact = null;
    var sCurrency = null;
    var firstMatch = null;
    for (var k = 0; k < terms.length; k++) {
      var hit = tryMatchInStream(sNorm, terms[k], "", anchor, blocksByBi, body, "norm");
      if (!hit) {
        if (!sCompact) sCompact = buildStream(scopeBlocks, body, "compact");
        hit = tryMatchInStream(sCompact, terms[k], "", anchor, blocksByBi, body, "compact");
      }
      if (!hit) {
        if (!sCurrency) sCurrency = buildStream(scopeBlocks, body, "currency");
        hit = tryMatchInStream(sCurrency, terms[k], "", anchor, blocksByBi, body, "currency");
      }
      if (!hit) return null;
      if (!firstMatch) firstMatch = hit;
    }
    return firstMatch;
  }

  function matchInScope(scopeBlocks, query, tailQuery, anchor, blocksByBi, body, allowMultiTerm, includeHidden) {
    if (!scopeBlocks || !scopeBlocks.length) return null;
    var hit = null;

    if (!includeHidden) {
      var sNorm = buildStream(scopeBlocks, body, "norm");
      hit = tryMatchInStream(sNorm, query, tailQuery, anchor, blocksByBi, body, "norm");
      if (hit) return hit;

      var sCompact = buildStream(scopeBlocks, body, "compact");
      hit = tryMatchInStream(sCompact, query, tailQuery, anchor, blocksByBi, body, "compact");
      if (hit) return hit;

      var sCurrency = buildStream(scopeBlocks, body, "currency");
      if (sCurrency.triCatalog.length) {
        hit = tryMatchInStream(sCurrency, query, tailQuery, anchor, blocksByBi, body, "currency");
        if (hit) return hit;
      }
    }

    var sNormAll = buildStream(scopeBlocks, body, "norm-all");
    hit = tryMatchInStream(sNormAll, query, tailQuery, anchor, blocksByBi, body, "norm-all");
    if (hit) return hit;

    var sCompactAll = buildStream(scopeBlocks, body, "compact-all");
    hit = tryMatchInStream(sCompactAll, query, tailQuery, anchor, blocksByBi, body, "compact-all");
    if (hit) return hit;

    if (allowMultiTerm) {
      hit = tryMultiTermInScope(scopeBlocks, query, anchor, blocksByBi, body);
      if (hit) return hit;
    }

    return null;
  }

  function jump(anchor, text, hash) {
    var body = getBody();
    if (!body) return false;

    clearHighlight();

    var a = isAnchorLike(anchor) ? anchor : null;
    var rawText = typeof text === "string" ? text.trim() : "";
    var rawHash = typeof hash === "string" ? hash.trim() : "";

    var useAnchorRange = false;
    var query = rawText;
    var tailQuery = "";

    if (!query && a) {
      query = typeof a.txt === "string" ? a.txt.trim() : "";
      tailQuery = typeof a.tail === "string" ? a.tail.trim() : "";
      useAnchorRange = true;
    }

    var hashTarget = resolveHashTarget(rawHash, body);

    // No text to match: allow direct hash or id-only anchor jump.
    if (!query) {
      var directEl = hashTarget;
      if (!directEl && a && a.id) {
        var candEl = document.getElementById(a.id);
        if (candEl && body.contains(candEl)) directEl = candEl;
      }
      if (!directEl) return false;
      openEnclosingDetails(directEl, body);
      var dRect = directEl.getBoundingClientRect();
      scrollToRect(dRect, a, Boolean(a && a.k === "here"));
      highlightBlockElement(directEl);
      return true;
    }

    var allBlocks = collectBlocks(body);
    if (!allBlocks.length) return false;

    var visibleBlocks = [];
    var hiddenBlocks = [];
    var blocksByBi = {};
    for (var i = 0; i < allBlocks.length; i++) {
      var blk = allBlocks[i];
      blocksByBi[blk.bi] = blk;
      if (blk.hidden) hiddenBlocks.push(blk);
      else visibleBlocks.push(blk);
    }

    var allowMultiTerm = !useAnchorRange && rawText.length > 0;
    var result = null;

    // 1. Prioritize explicit hash scope (section, paragraph, or container).
    if (hashTarget) {
      var hashScopes = getHashScopes(hashTarget, allBlocks);
      var hashHidden = hashTarget.tagName === "DETAILS" && !hashTarget.open;
      for (var s = 0; s < hashScopes.length && !result; s++) {
        result = matchInScope(hashScopes[s], query, tailQuery, a, blocksByBi, body, allowMultiTerm, hashHidden);
      }
    }

    // 2. Fallback to all visible prose blocks in #articleBody.
    if (!result && visibleBlocks.length) {
      result = matchInScope(visibleBlocks, query, tailQuery, a, blocksByBi, body, allowMultiTerm, false);
    }

    // 3. Fallback to hidden blocks (e.g. inside collapsed <details>).
    if (!result && hiddenBlocks.length) {
      result = matchInScope(hiddenBlocks, query, tailQuery, a, blocksByBi, body, allowMultiTerm, true);
    }

    if (!result || !result.primaryRange) return false;

    var startBlk = blocksByBi[result.startBi];
    if (startBlk) {
      openEnclosingDetails(startBlk.el, body);
    }

    var isHereRestore = Boolean(useAnchorRange && a && a.k === "here");
    var rect = firstVisibleRect(result.primaryRange);
    if (!rect && startBlk) {
      rect = startBlk.el.getBoundingClientRect();
    }

    scrollToRect(rect, a, isHereRestore);

    var wrapped = wrapRanges(result.ranges, body);
    if (!wrapped && startBlk) {
      highlightBlockElement(startBlk.el);
    }

    return true;
  }

  root.ReaderAnchor = Object.freeze({
    capture: capture,
    here: here,
    jump: jump
  });
})(typeof window !== "undefined" ? window : this);
