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
  let source, timer, stamp=0;
  let worker, lastSent, idle;
  function retire() {
    clearTimeout(idle);
    worker?.terminate();
    worker=null;
  }
  function receive({data}) {
    // Keep a single worker through consecutive room changes. Closing it
    // immediately after a bitmap transfer can block on a busy graphics driver.
    const {key,bitmap}=data;
    if (!bitmap || key===lastSent) idle=setTimeout(retire,4000);
    if (!bitmap) { data.close?.(); return; }
    const photo=source;
    if (key!==stamp || !photo?.isConnected || document.hidden ||
        document.body.hasAttribute("data-light-render") || document.body.classList.contains("is-unbinding")) {
      bitmap.close();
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
    const portrait=photo.naturalHeight>photo.naturalWidth;
    layer.style.top=photo.className.includes("bg-ginza") && portrait ? "-2.28%" : "0";
    if (!layer.isConnected) {
      room.append(layer);
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        layer.animate?.([{opacity:0},{opacity:1}], {duration:180, easing:"ease-out"});
    }
  }
  function stop() {
    stamp++;
    clearTimeout(timer);
  }
  function refresh() {
    const photo = room.querySelector(".scene-bg.is-shown");
    stop();
    // Keep the sharpened version of the outgoing room under the new photo
    // until its fade ends. A later switch cannot keep an older frame alive.
    if (layer.isConnected && source?.isConnected && source.classList.contains("is-under")) {
      layer.style.zIndex="0";
      return;
    }
    if (source !== photo) {
      layer.remove();
      source = photo;
    }
    layer.style.zIndex="1";
    if (!photo || room.querySelector(".is-under") || document.hidden ||
        document.body.hasAttribute("data-light-render") || document.body.classList.contains("is-unbinding")) return;
    const w = photo.naturalWidth, h = photo.naturalHeight;
    // Size the output to the actual screen. A single RGBA frame stays within
    // 32 MiB for a 4K display. Portrait plates keep their original proportions.
    const target = Math.max(room.clientWidth,room.clientHeight*w/h) * devicePixelRatio;
    if (target <= w*1.08) {
      layer.remove();
      layer.width = 0;
      return;
    }
    const ratio = Math.min(3840/Math.max(w,h), Math.sqrt(3840*2160/(w*h)), target/w);
    if (layer.isConnected && layer.width===Math.round(w*ratio)) return;
    const key=stamp;
    timer = setTimeout(async () => {
      if (key!==stamp || document.body.hasAttribute("data-light-render")) return;
      let image;
      try {
        image=await createImageBitmap(photo);
        if (key!==stamp || document.hidden || source!==photo) { image.close(); return; }
        clearTimeout(idle);
        if (!worker) {
          worker=new Worker(workerURL);
          worker.onerror=event=>{event.preventDefault(); retire();};
          worker.onmessage=receive;
        }
        lastSent=key;
        worker.postMessage({photo:image,ratio,key},[image]);
      } catch (_) {
        image?.close();
        if (key===stamp) retire();
      }
    },320);
  }
  addEventListener("pagehide",()=>{stop();retire();});
  addEventListener("pageshow",refresh);
  document.addEventListener("visibilitychange",refresh);
  new MutationObserver(changes=>{
    if (changes.some(change=>change.target.matches(".scene-bg"))) refresh();
  }).observe(room,{subtree:true,attributes:true,attributeFilter:["class"]});
  new ResizeObserver(refresh).observe(room);
  refresh();
})();
