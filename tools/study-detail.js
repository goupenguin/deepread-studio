// Reconstruct the static background once per decoded exposure, never per frame.
(() => {
  const room = document.querySelector(".room-art");
  if (!room || navigator.connection?.saveData || navigator.deviceMemory <= 4) return;
  const layer = document.createElement("canvas");
  layer.className = "detail";
  layer.setAttribute("aria-hidden","true");
  layer.style.cssText = "position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none";
  if (!window.Worker || !window.createImageBitmap || !window.OffscreenCanvas) return;
  const workerURL = new URL("study-detail-worker.js",document.currentScript.src);
  let source, timer, worker, stamp=0;
  function stop() {
    stamp++;
    clearTimeout(timer);
    worker?.terminate();
    worker=null;
  }
  function refresh() {
    const photo = room.querySelector(".scene-bg.is-shown");
    if (source !== photo) {
      layer.remove();
      source = photo;
    }
    stop();
    if (!photo || room.querySelector(".is-under") || document.hidden ||
        document.body.hasAttribute("data-light-render") || document.body.classList.contains("is-unbinding")) return;
    const w = photo.naturalWidth, h = photo.naturalHeight;
    const target = room.clientWidth * devicePixelRatio;
    if (target <= w*1.08) {
      layer.remove();
      layer.width = 0;
      return;
    }
    const ratio = Math.min(2, Math.sqrt(4300000/(w*h)), Math.ceil(target/w*4)/4);
    if (layer.isConnected && layer.width===Math.round(w*ratio)) return;
    const key=stamp;
    timer = setTimeout(async () => {
      if (key!==stamp || document.body.hasAttribute("data-light-render")) return;
      let image;
      try {
        image=await createImageBitmap(photo);
        if (key!==stamp || document.hidden || source!==photo) { image.close(); return; }
        const job=worker=new Worker(workerURL);
        job.onerror=event=>{event.preventDefault(); if (worker===job) stop();};
        job.onmessage=({data:bitmap})=>{
          if (key!==stamp || source!==photo || !photo.isConnected || document.body.hasAttribute("data-light-render")) {
            bitmap.close();
            if (worker===job) stop();
            return;
          }
          layer.width=bitmap.width;
          layer.height=bitmap.height;
          const out=layer.getContext("bitmaprenderer");
          if (out) out.transferFromImageBitmap(bitmap);
          else {
            layer.getContext("2d")?.drawImage(bitmap,0,0);
            bitmap.close();
          }
          layer.style.top=photo.className.includes("bg-ginza") && h>w ? "-2.28%" : "0";
          room.append(layer);
          stop();
        };
        job.postMessage({photo:image,ratio},[image]);
      } catch (_) {
        image?.close();
        if (key===stamp) stop();
      }
    },320);
  }
  addEventListener("pagehide",stop);
  addEventListener("pageshow",refresh);
  document.addEventListener("visibilitychange",refresh);
  new MutationObserver(changes=>{
    if (changes.some(change=>change.target.matches(".scene-bg"))) refresh();
  }).observe(room,{subtree:true,attributes:true,attributeFilter:["class"]});
  new ResizeObserver(refresh).observe(room);
  refresh();
})();
