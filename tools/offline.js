(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const mb = n => (n / 1000000).toFixed(1) + " MB";
  const idle = $("note").textContent;
  let worker, active = false, refresh;
  for (const [id, prefix, dir, n, unit] of [["one","","",24,"集"],["two","b2-","mizuhara/",8,"章"]]) {
    try {
      const last = JSON.parse(localStorage.getItem(prefix + "mag-last-read-v2"));
      if (!last || !/^ep\d{2}$/.test(last.epKey)) continue;
      const chapter = Number(last.epKey.slice(2));
      if (chapter < 1 || chapter > n) continue;
      $(id).href = dir + last.epKey + ".html?resume=1";
      $(id).querySelector("small").textContent = "继续读第 " + chapter + " " + unit +
        (last.pct > 0 && last.pct <= 100 ? "　·　" + Number(last.pct) + "%" : "");
    } catch (_) {}
  }
  function inform(title, detail) {
    $("state").textContent = title;
    $("note").textContent = detail;
  }
  function invoke(op) {
    return new Promise((resolve, reject) => {
      const pipe = new MessageChannel();
      let timer;
      const deadline = () => {
        clearTimeout(timer);
        timer = setTimeout(() => { pipe.port1.close(); reject(Error("timeout")); }, 45000);
      };
      deadline();
      pipe.port1.onmessage = ({data:m}) => {
        if (m.type === "progress") {
          deadline();
          $("progress").value = m.bytes / m.total;
          $("amount").textContent = mb(m.bytes) + " / " + mb(m.total);
          $("state").textContent = (op === "check" ? "正在校验 " : "已保存并校验 ") + m.count + " / " + m.files;
          return;
        }
        clearTimeout(timer);
        pipe.port1.close();
        if (m.type === "error") reject(Error(m.reason));
        else resolve(m);
      };
      worker.postMessage({op}, [pipe.port2]);
    });
  }
  function disable(v) {
    for (const id of ["save","check","remove","prefer"]) $(id).disabled = v;
  }
  function show(s) {
    clearTimeout(refresh);
    $("amount").textContent = s.bytes ? mb(s.bytes) : "";
    $("progress").value = s.saved ? 1 : 0;
    $("save").textContent = s.saved ? "更新离线包" : "下载两册";
    $("check").hidden = !s.saved;
    $("mode").hidden = !s.saved;
    $("remove").hidden = !s.version;
    $("prefer").checked = !!s.prefer;
    disable(s.busy);
    if (s.busy) {
      inform("正在另一页处理", "完成后会自动刷新。");
      refresh = setTimeout(() => run("status"), 1500);
    } else if (s.saved) {
      inform("两册均可离线阅读", "已保存在本机。正文、图解、互动课件、搜索和笔记均可离线使用。外部链接需联网。");
      if (navigator.onLine && !s.prefer) fetch("offline-pack.json",{cache:"no-store"}).then(r=>r.json()).then(pack=>{
        if (pack.version!==s.version && $("state").textContent==="两册均可离线阅读") {
          $("note").textContent="有新版本可下载。更新完成前，原有离线包仍可使用。";
        }
      }).catch(()=>{});
    }
    else if (s.version) inform("离线包不完整", "请联网重新下载，书签和笔记不会受影响。");
    else {
      inform("尚未下载", idle);
      if (navigator.onLine) fetch("offline-pack.json", {cache:"no-store"}).then(r => r.json()).then(pack => {
        if ($("state").textContent === "尚未下载") $("amount").textContent = "约 " + mb(pack.bytes);
      }).catch(() => {});
    }
  }
  async function run(op) {
    if (active) return;
    if (op === "remove" && !confirm("移除两册离线文件？阅读进度、档案和笔记会保留。")) return;
    active = true;
    disable(true);
    if (op === "download" || op === "check") {
      $("progress").value = 0;
      inform(op === "download" ? "正在准备下载…" : "正在校验…", "请保持本页打开，等检查完成再关闭。");
      if (op === "download") navigator.storage?.persist?.().catch(() => {});
    }
    try {
      const result = await invoke(op);
      show(result);
      if (op === "check" && result.saved) inform("校验通过，两册均可离线阅读", "所有文件均已核对。可以关闭网络试读了。");
    } catch (e) {
      const current = op === "status" ? null : await invoke("status").catch(() => null);
      if (current) show(current);
      else disable(false);
      if (op === "check" || e.message === "incomplete") {
        $("progress").value = 0;
        inform("未通过校验", "请联网重新下载，检查完成前不要依赖离线版。");
      } else if (e.message === "busy") {
        inform("正在处理", "请等另一页完成。");
      } else {
        const reasons = {space:"设备空间不足，请先腾出空间。", changed:"站点正在更新，请稍后重试。", timeout:"页面等待超时，请重新打开检查。"};
        inform(op === "download" ? "下载未完成" : "暂时无法操作",
          (reasons[e.message] || "请检查网络和浏览器存储权限后重试。") + (current?.saved ? "原有离线包仍可使用。" : ""));
      }
    } finally { active = false; }
  }
  async function init() {
    const existing = await navigator.serviceWorker.getRegistration("./");
    const reg = existing?.active && existing.scope === new URL("./", location).href
      ? existing : await navigator.serviceWorker.register("./sw.js", {scope:"./",updateViaCache:"none"});
    if (existing && navigator.onLine) reg.update().catch(() => {});
    await navigator.serviceWorker.ready;
    worker = reg.active;
    if (!worker) throw Error("worker");
    for (const [id, op] of [["save","download"],["check","check"],["remove","remove"],["prefer","prefer"]]) {
      $(id).addEventListener(id === "prefer" ? "change" : "click", () => run(op));
    }
    addEventListener("pageshow", e => {if (e.persisted) run("status");});
    navigator.serviceWorker.addEventListener("controllerchange", () => {worker = navigator.serviceWorker.controller || worker;});
    await run("status");
  }
  if (!isSecureContext || !navigator.serviceWorker || !window.caches) {
    inform("此环境不支持离线保存", "请用 Safari、Chrome 或 Edge 的普通窗口打开正式站点。");
  } else init().catch(() => inform("未能启用离线阅读", "请从联网的普通浏览器窗口重新打开，并允许网站保存数据。"));
})();
