// Reconstruct the static background once per decoded exposure, never per frame.
(() => {
  const room = document.querySelector(".room-art");
  if (!room || navigator.connection?.saveData || navigator.deviceMemory <= 4) return;
  const layer = document.createElement("canvas");
  layer.className = "detail";
  layer.setAttribute("aria-hidden","true");
  layer.style.cssText = "position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none";
  let source, timer;
  function refresh() {
    const photo = room.querySelector(".scene-bg.is-shown");
    if (source !== photo) {
      layer.remove();
      source = photo;
    }
    clearTimeout(timer);
    if (!photo || room.querySelector(".is-under")) return;
    const w = photo.naturalWidth, h = photo.naturalHeight;
    const target = room.clientWidth * devicePixelRatio;
    if (target <= w*1.08) {
      layer.remove();
      layer.width = 0;
      return;
    }
    const ratio = Math.min(2, Math.sqrt(4300000/(w*h)), Math.ceil(target/w*4)/4);
    if (layer.isConnected && layer.width===Math.round(w*ratio)) return;
    timer = setTimeout(() => {
      if (source!==photo || !photo.isConnected) return;
      const input = document.createElement("canvas");
      input.width=w;
      input.height=h;
      const ctx=input.getContext("2d",{willReadFrequently:true});
      if (!ctx) return;
      ctx.drawImage(photo,0,0);
      // Limit local contrast on both hard edges and nearly flat surfaces.
      const frame=ctx.getImageData(0,0,w,h);
      const data=frame.data, copy=data.slice(), stride=w*4;
      for (let y=1;y<h-1;y++) {
        for (let i=y*stride+4;i<(y+1)*stride-4;i+=4) {
          const g=i+1;
          const high=copy[g]-(copy[g-4]+copy[g+4]+copy[g-stride]+copy[g+stride])*.25;
          if (Math.abs(high)<2) continue;
          const gain=Math.max(-10,Math.min(10,high*.48));
          data[i]+=gain;
          data[g]+=gain;
          data[i+2]+=gain;
        }
      }
      ctx.putImageData(frame,0,0);
      layer.width=Math.round(w*ratio);
      layer.height=Math.round(h*ratio);
      const out=layer.getContext("2d",{alpha:false});
      if (!out) return;
      out.imageSmoothingQuality="high";
      out.drawImage(input,0,0,layer.width,layer.height);
      layer.style.top=photo.classList.contains("bg-ginza-warm") || photo.classList.contains("bg-ginza-dim")
        ? (h>w ? "-2.28%" : "0") : "0";
      room.append(layer);
    },160);
  }
  new MutationObserver(changes=>{
    if (changes.some(change=>change.target.matches(".scene-bg"))) refresh();
  }).observe(room,{subtree:true,attributes:true,attributeFilter:["class"]});
  new ResizeObserver(refresh).observe(room);
  refresh();
})();
