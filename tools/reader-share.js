// Local-only preparation. No third-party SDK, pixel, or network QR request.
(function () {
  "use strict";
  const base = "https://goupenguin.github.io/deepread-studio/";
  const second = (document.body.dataset.statKey || "").startsWith("b2_");
  const book = second ? "《本垒失守》" : "《百亿深渊》";
  const codes = /* PUBLIC_QR */ {};
  const dialog = document.getElementById("readerShare");
  if (!dialog) return;
  const find = selector => dialog.querySelector(selector);
  const action = key => find('[data-share="' + key + '"]');
  const wechat = find("#shareWechat");
  const status = find("#shareStatus");
  const manual = find("#shareManual");
  const shorten = (s, n) => {
    const chars = Array.from(s);
    return chars.length > n ? chars.slice(0, n - 1).join("") + "…" : s;
  };
  let item;
  function urlFor(path) {
    // Stored notes originate in the current book. Do not pass along arbitrary
    // URLs, query strings, reader identifiers, or the current viewport hash.
    const name = String(path || "").replace(/^\.\//, "").split(/[?#]/)[0];
    const root = base + (second ? "mizuhara/" : "");
    const fallback = second ? "index.html" : "bookshelf.html";
    return root + (/^ep\d{2}\.html$/.test(name) && codes[root + name] ? name : fallback);
  }

  function drawCode(ctx, url, x, y, scale) {
    const data = atob(codes[url]);
    const side = data.charCodeAt(0);
    ctx.save();
    ctx.fillStyle = "#fff";
    ctx.fillRect(x, y, (side + 8) * scale, (side + 8) * scale);
    ctx.fillStyle = "#141414";
    for (let i = 0; i < side * side; i++) {
      if (data.charCodeAt(1 + (i >> 3)) & (128 >> (i % 8))) {
        ctx.fillRect(x + (i % side + 4) * scale, y + (Math.floor(i / side) + 4) * scale, scale, scale);
      }
    }
    ctx.restore();
  }

  function payload(quote, label, path) {
    const url = urlFor(path);
    const title = book + (label ? " " + label : "");
    const text = String(quote || "").trim();
    const full = (text ? "“" + text + "”\n" : "") + title;
    const short = (text ? "“" + shorten(text.replace(/\s+/g, " "), 76) + "”\n" : "") + shorten(title, 44);
    return {url, title, text, full, short, copy: text ? full + "\n" + url : url};
  }

  function open(quote, label, path) {
    item = payload(quote, label, path);
    find("#shareTitle").textContent = item.text ? "分享摘录" : "分享这一章";
    find("#shareSource").textContent = item.title;
    const excerpt = find("#shareQuote");
    excerpt.hidden = !item.text;
    excerpt.textContent = item.text;
    wechat.hidden = true;
    action("moments").setAttribute("aria-expanded", "false");
    action("copy").querySelector("span").textContent = item.text ? "复制摘录和链接" : "复制链接";
    manual.hidden = true;
    manual.value = "";
    status.textContent = "";
    action("x").href = "https://twitter.com/intent/tweet?" + new URLSearchParams({text:item.short, url:item.url});
    action("weibo").href = "https://service.weibo.com/share/share.php?" + new URLSearchParams({title:item.short, url:item.url});
    action("native").hidden = typeof navigator.share !== "function";
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  async function copy(data) {
    try {
      await navigator.clipboard.writeText(data.copy);
    } catch {
      if (data !== item) return;
      manual.hidden = false;
      manual.value = data.copy;
      manual.focus();
      manual.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch {}
      if (!ok) {
        status.textContent = "请长按或按 Ctrl/Cmd + C 复制选中的内容。";
        return;
      }
      manual.hidden = true;
      action("copy").focus();
    }
    if (data === item) status.textContent = data.text ? "已复制摘录和原文链接" : "已复制章节链接";
  }

  action("copy").addEventListener("click", () => copy(item));
  action("native").addEventListener("click", async () => {
    const data = item;
    try {
      await navigator.share({title: data.title, text: data.full, url: data.url});
    } catch (e) {
      if (e.name !== "AbortError" && data === item) status.textContent = "系统分享无法打开，可以复制链接。";
    }
  });
  action("moments").addEventListener("click", () => {
    wechat.hidden = !wechat.hidden;
    action("moments").setAttribute("aria-expanded", String(!wechat.hidden));
    if (wechat.hidden) return;
    const canvas = wechat.querySelector("canvas");
    const size = (atob(codes[item.url]).charCodeAt(0) + 8) * 6;
    canvas.width = canvas.height = size;
    drawCode(canvas.getContext("2d"), item.url, 0, 0, 6);
    const inWechat = /MicroMessenger/i.test(navigator.userAgent);
    const current = location.origin + location.pathname === item.url && !location.search && !location.hash;
    find("#shareHint").textContent = inWechat && current
      ? "点微信右上角的「···」，选择「分享到朋友圈」。"
      : "用微信扫一扫打开原文，点右上角的「···」，选择「分享到朋友圈」。";
    find("#shareHintExtra").textContent = item.text
      ? "想带上这段话？复制摘录和链接，粘贴到朋友圈。"
      : "也可以复制链接，在手机微信里打开。";
    wechat.scrollIntoView({block:"nearest"});
  });

  find("#shareClose").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  // Let the native Escape action close only this layer, preserving the card
  // or notebook that opened it. Never trigger the reader's own shortcuts.
  dialog.addEventListener("keydown", e => e.stopPropagation());
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    item = null;
    for (const key of ["x", "weibo"]) action(key).removeAttribute("href");
    manual.value = "";
    find("#shareQuote").textContent = "";
  });
  const end = document.getElementById("shareEpisode");
  if (end) end.addEventListener("click", () => open("", document.body.dataset.epLabel, document.body.dataset.epUrl));
  window.DeepReadShare = {book, open, urlFor, payload, drawCode};
})();
