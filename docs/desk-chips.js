(() => {
  "use strict";
  const button = document.getElementById("hsChips");
  const room = document.querySelector(".room-art");
  if (!button || !room) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  // Loose chip face centre, radii, thickness and camera roll in source pixels.
  // Use the decoded plate, since a failed portrait load can fall back to wide.
  const profiles = {
    bgGinzaWarm:     [[1060, 631, 33.5, 8, 6, .055], [811.5, 1028, 25.4, 6.1, 4.8, .06]],
    bgGinzaDim:      [[1060, 631, 33.5, 8, 6, .055], [810.5, 1028.6, 25.4, 6.1, 4.8, .06]],
    bgTokyoWarm:     [[1124, 620.5, 28.4, 8, 5.6, .09], [859.7, 985.3, 21.5, 6, 4.5, .065]],
    bgTokyoNeon:     [[1124, 620.5, 28.4, 8, 5.6, .09], [860.5, 985.5, 21.4, 6, 4.5, .065]],
    bgMayfairWarm:   [[1057, 636, 33.0, 8, 6, .055], [805.3, 998, 25.2, 6.1, 4.8, .06]],
    bgMayfairDim:    [[1057, 636, 33.0, 8, 6, .055], [805.3, 998, 25.2, 6.1, 4.8, .06]],
    bgManhattanWarm: [[1123, 619, 28.2, 8, 5.6, .09], [856.0, 985, 21.4, 6, 4.5, .065]],
    bgManhattanDim:  [[1123, 619, 28.2, 8, 5.6, .09], [856.0, 985, 21.4, 6, 4.5, .065]]
  };

  function canvas(width, height) {
    const layer = document.createElement("canvas");
    layer.width = Math.ceil(width);
    layer.height = Math.ceil(height);
    return layer;
  }

  // Clone a nearby strip in the direction of the desk grain. Keep the same
  // horizontal location so vertical reflections from the glass stay aligned.
  function bareDesk(photo, x, y, r, h, depth, roll) {
    const patch = canvas(8 * r, 4 * r);
    const c = patch.getContext("2d");
    c.scale(2, 2);
    c.translate(2 * r, r);
    c.drawImage(photo, x - 2*r, y + h + depth + 7, 4*r, r,
      -2*r, -r, 4*r, 2*r);
    c.translate(0, depth * .66);
    c.rotate(roll);
    c.scale(r * 1.44, h + depth * .72 + 8);
    // Match the shade behind the loose chip.
    const tint = c.createLinearGradient(0, -1, 0, 1);
    tint.addColorStop(0, "rgba(10,5,4,.56)");
    tint.addColorStop(1, "rgba(10,5,4,.04)");
    c.fillStyle = tint;
    c.fillRect(-1, -1, 2, 2);
    const mask = c.createRadialGradient(0, 0, .70, 0, 0, 1);
    mask.addColorStop(0, "#000");
    mask.addColorStop(.4, "rgba(0,0,0,.75)");
    mask.addColorStop(1, "transparent");
    c.globalCompositeOperation = "destination-in";
    c.fillStyle = mask;
    c.fillRect(-2, -3, 4, 6);
    return patch;
  }

  function shadow(c, x, y, rx, ry, opacity) {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const falloff = c.createRadialGradient(0, 0, .52, 0, 0, 1);
    falloff.addColorStop(0, 'rgba(0,0,0,' + opacity + ')');
    falloff.addColorStop(1, "transparent");
    c.fillStyle = falloff;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }

  let running = false;
  const sound=(type,gain,rate)=>document.dispatchEvent(new CustomEvent("desk-sound",
    {detail:{type,gain,rate}}));
  button.addEventListener("click", () => {
    if (running || document.hidden) return;
    if (reduced.matches) { sound("chip",.65,1); return; }
    const photo = room.querySelector(".scene-bg.is-shown");
    if (!photo?.naturalWidth || !profiles[photo.id] || room.querySelector(".is-under")) return;
    const w = photo.naturalWidth, height = photo.naturalHeight;
    const [x, y, r, h, depth, roll] = profiles[photo.id][Number(w < height)];
    const layer = canvas(15 * r, 7.5 * r);
    const c = layer.getContext("2d");
    if (!c) return;
    const patch = bareDesk(photo, x, y, r, h, depth, roll);
    const top = parseFloat(getComputedStyle(photo).top) || 0;
    layer.style.cssText = 'position:absolute;pointer-events:none;z-index:2;' +
      'left:' + (x-3.4*r)*100/w + '%;top:calc(' + (y-r)*100/height + '% + ' + top + 'px);' +
      'width:' + 500*r/w + '%;height:' + 250*r/height + '%';
    layer.setAttribute("aria-hidden", "true");
    room.append(layer);
    running = true;
    const start = performance.now();
    let returned=false, landed=false;
    sound("slide",.72,1.16);

    function frame(now) {
      const t = Math.max(0, (now - start) / 1080);
      if (t >= 1 || document.hidden || reduced.matches || !photo.isConnected ||
          !photo.classList.contains("is-shown") || top !== (parseFloat(getComputedStyle(photo).top) || 0)) {
        layer.remove();
        running = false;
        return;
      }

      // A short pull, then a return flick with friction. Turn in the plane
      // of the desk before projecting it into the camera's flattened ellipse.
      const pull = 1 - Math.pow(Math.max(0, 1 - t/.43), 3);
      const back = 1 - Math.pow(1 - Math.max(0, (t-.43)/.57), 3);
      if(!returned&&t>=.43) { returned=true; sound("slide",.55,.9); }
      if(!landed&&t>=.81) { landed=true; sound("chip",.82,.94); }
      const travel = pull - back;
      const spin = (pull * .4 + back * .6) * Math.PI * 2;
      layer.style.opacity = Math.min(1, t * 24, (1-t) * 9);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, layer.width, layer.height);
      c.scale(layer.width/(5*r), layer.height/(2.5*r));
      c.translate(3.4*r, r);
      c.drawImage(patch, -2*r, -r, 4*r, 2*r);
      c.translate(-r * 1.35 * travel, r * .68 * travel);
      c.rotate(roll);
      const scale = 1 + .035 * travel;
      c.scale(scale, scale);
      shadow(c, r*.13, depth+1, r*1.27, h*1.7, .52);
      shadow(c, 0, depth, r*1.07, h*1.28, .86);

      // Sample the actual inlays and felt from this exposure. Extrude the
      // perimeter downwards, leaving the lighting fixed in camera space.
      for (let i = 8; i >= 0; --i) {
        c.save();
        c.translate(0, depth*i/8);
        c.scale(r, h);
        c.beginPath();
        c.arc(0, 0, 1, 0, 2*Math.PI);
        c.clip();
        c.rotate(spin);
        c.scale(1/r, 1/h);
        c.rotate(-roll);
        c.drawImage(photo, x-r, y-h-4, 2*r, 2*h+8, -r, -h-4, 2*r, 2*h+8);
        c.restore();
        if (i === 1) {
          const shade = c.createLinearGradient(-r, 0, r, 0);
          shade.addColorStop(0, "rgba(40,12,5,.18)");
          shade.addColorStop(.7, "rgba(5,1,0,.63)");
          shade.addColorStop(1, "rgba(0,0,0,.76)");
          c.fillStyle = shade;
          c.beginPath();
          c.ellipse(0, depth, r, h, 0, 0, 2*Math.PI);
          c.fill();
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
})();
