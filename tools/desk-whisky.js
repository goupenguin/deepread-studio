(() => {
  "use strict";
  const room = document.querySelector(".room-art");
  const glass = document.getElementById("hsWhisky");
  if (!room || !glass) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const caustic = document.getElementById("causticPulse");
  // Centre of the liquid, inside radius, and ice silhouette on each exposure.
  const profiles = {
    tokyo:     [[1071.5,534,42],[821,920,32]],
    ginza:     [[975,549,52],[747,967,40]],
    mayfair:   [[971,551,52],[740,933,40]],
    manhattan: [[1072,532,42],[817,918,32]]
  };
  const motions = ["tap","double","swirl","shake"];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const LOCK_OWNER = "whisky";
  let current = null;
  let drag = null;
  let suppressClickUntil = 0;

  glass.style.touchAction = "none";
  glass.style.cursor = "grab";

  function sound(type,gain,rate) {
    document.dispatchEvent(new CustomEvent("desk-sound",{detail:{type,gain,pan:.46,rate}}));
  }
  function hasOtherLock() {
    const lk = room._deskPropLock;
    return !!(lk && lk.owner !== LOCK_OWNER);
  }
  function acquireLock(pointerId) {
    room._deskPropLock = { owner: LOCK_OWNER, pointerId };
  }
  function releaseLock(pointerId) {
    if (room._deskPropLock?.owner === LOCK_OWNER &&
        (pointerId == null || room._deskPropLock.pointerId === pointerId)) {
      room._deskPropLock = null;
    }
  }
  function roomBlocked() {
    return document.hidden ||
      document.body.dataset.scene === "locker" ||
      document.body.classList.contains("is-unbinding") ||
      !!document.querySelector("dialog[open]");
  }
  function activePhoto() {
    const photo = room.querySelector(".scene-bg.is-shown");
    if (!photo?.naturalWidth || room.querySelector(".is-under")) return null;
    return photo;
  }
  function releaseDrag(cancelOnly) {
    if (!drag) return;
    const d = drag;
    drag = null;
    releaseLock(d.id);
    glass.style.cursor = "grab";
    if (glass.hasPointerCapture?.(d.id)) {
      try { glass.releasePointerCapture(d.id); } catch (_) {}
    }
    if (d.moved && current?.valid()) {
      current.release(cancelOnly ? 0 : d.vx, cancelOnly ? 0 : d.vy, cancelOnly);
    }
  }
  function stop() {
    if (drag) releaseDrag(true);
    current?.stop();
  }

  document.addEventListener("visibilitychange", stop);
  window.addEventListener("pagehide", stop);
  window.addEventListener("blur", stop);
  reduced.addEventListener("change", stop);
  new MutationObserver(() => {
    if (document.body.dataset.scene === "locker") stop();
  }).observe(document.body, { attributes: true, attributeFilter: ["data-scene"] });

  glass.addEventListener("keydown", () => { suppressClickUntil = 0; });
  glass.addEventListener("click", event => {
    if (event.isTrusted && performance.now() < suppressClickUntil) {
      suppressClickUntil = 0;
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  function ensureController(photo) {
    if (current?.valid()) return current;
    current?.stop();
    const kind = photo.id.startsWith("bgTokyo") ? "tokyo" :
      photo.id.startsWith("bgManhattan") ? "manhattan" :
      photo.id.startsWith("bgMayfair") ? "mayfair" : "ginza";
    const tokyo = kind === "tokyo" || kind === "manhattan";
    const w = photo.naturalWidth, h = photo.naturalHeight;
    const [x,y,r] = profiles[kind][Number(h>w)];
    const layer = document.createElement("canvas");
    const c = layer.getContext("2d");
    if (!c) return null;
    const source = photo.currentSrc;
    const style = getComputedStyle(photo);
    const top = (parseFloat(style.top)||0)/parseFloat(style.height) || 0;
    const rect = photo.getBoundingClientRect();
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const basePx = Math.ceil(2*r*4);
    const cssDiameter = rect.width ? rect.width * (2*r/w) : 2*r;
    const targetPx = Math.min(960, Math.max(basePx, Math.ceil(cssDiameter * dpr * 1.15)));
    const size = targetPx + (targetPx % 2);
    layer.width = layer.height = size;
    layer.className = "whisky-motion";
    layer.setAttribute("aria-hidden","true");
    layer.style.cssText = 'position:absolute;pointer-events:none;z-index:2;' +
      'left:'+(x-r)*100/w+'%;top:'+((y-r)/h+top)*100+'%;opacity:0;'+
      'width:'+200*r/w+'%;height:'+200*r/h+'%';
    room.append(layer);

    const u = layer.width/2;
    const stride = Math.max(2, Math.round(u / 150));
    const ice = new Path2D(tokyo ?
      "M-.58 -.18 Q-.48 -.53 .02 -.59 Q.3 -.62 .53 -.42 L.57 -.29 .51 .03 Q.34 .15 .04 .08 L-.52 -.07Z" :
      "M-.6 -.43 L-.39 -.61 .08 -.59 .64 -.46 .71 -.22 .64 .02 .13 .1 -.47 .04 -.64 -.09Z");
    // Slosh, translation and heave have different natural frequencies.
    // Integrate in small steps so impacts remain stable on slower devices.
    let wave=0, speed=0, drift=0, vx=0, rise=0, vy=0, ripple=0, rippleV=0;
    let last=performance.now(), begin=last, releaseAt=last, fadeStart=0;
    let mode="preset", action="tap", direction=1, second=false, raf=0;
    let orbit=0, phase=0, phaseRate=8, driveX=0, driveY=0, holdTilt=0;
    let lastHit=-Infinity, lastSlosh=-Infinity, causticTimer=0;
    // Project the outer corners of the photographed ice onto the glass wall.
    const corners = tokyo ? [[-.58,-.18],[-.52,.15],[.53,-.42],[.57,-.07]] :
      [[-.64,-.09],[-.6,-.43],[-.64,.13],[.64,-.46],[.71,-.22],[.71,0]];
    const angle = () => wave*.54 + drift*.24 + .13*orbit*Math.sin(phase);

    function pulseCaustic(ms) {
      if (!caustic) return;
      caustic.classList.add("is-clink");
      clearTimeout(causticTimer);
      causticTimer = setTimeout(() => caustic.classList.remove("is-clink"), ms);
    }

    function valid() {
      return !roomBlocked() && photo.isConnected && photo.classList.contains("is-shown") &&
        photo.currentSrc === source && !room.querySelector(".is-under");
    }

    function schedule() {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    }

    function kick(dir, name) {
      mode = "preset";
      action = glass.dataset.motion = name;
      direction = dir;
      begin = last = performance.now();
      fadeStart = 0;
      driveX = driveY = holdTilt = 0;
      second = action === "double";
      const [slosh,push,lift,volume,rate] = {
        tap:[1.65,1.25,.28,.4,1.13], double:[3,2.95,.48,.6,1.05],
        swirl:[1.2,1.6,.25,.49,.81], shake:[5.15,4.7,1.1,.74,.96]
      }[action];
      // Keep displacement continuous on re-entry, with bounded residual momentum.
      speed = dir*slosh + .14*speed;
      vx = dir*push + .14*vx;
      vy = -lift + .2*vy;
      sound("slosh", volume, rate);
      schedule();
    }

    function beginDrag() {
      mode = "drag";
      second = false;
      fadeStart = 0;
      begin = Math.min(begin, performance.now() - 35);
      last = performance.now();
      schedule();
    }

    function impulseDrag(ivx, ivy, leanX, swirlDelta, now) {
      mode = "drag";
      fadeStart = 0;
      driveX = clamp(driveX * .42 + ivx * .58, -6.5, 6.5);
      driveY = clamp(driveY * .45 + ivy * .55, -5.0, 5.0);
      holdTilt = clamp(leanX, -.32, .32);
      if (Math.abs(swirlDelta) > .001) {
        const sDir = Math.sign(swirlDelta);
        orbit = clamp(orbit + Math.min(.24, Math.abs(swirlDelta) * 2.8), 0, 1.15);
        phaseRate = phaseRate * .7 + sDir * clamp(6.4 + Math.abs(ivx) * 1.1, 6.4, 11.5) * .3;
      }
      const mag = Math.hypot(ivx, ivy);
      if (mag > 1.75 && now - lastSlosh > 270) {
        lastSlosh = now;
        sound("slosh", clamp(.22 + mag * .085, .24, .68), clamp(.86 + mag * .045, .82, 1.18));
        pulseCaustic(420);
      }
      schedule();
    }

    function release(rvx, rvy, immediateSoft) {
      if (mode !== "drag") return;
      mode = "coast";
      releaseAt = performance.now();
      fadeStart = 0;
      if (!immediateSoft) {
        const boostX = clamp(rvx, -5.2, 5.2);
        const boostY = clamp(rvy, -3.5, 3.5);
        speed = clamp(speed + boostX * .62, -6.2, 6.2);
        vx = clamp(vx + boostX * .55, -5.6, 5.6);
        vy = clamp(vy + boostY * .26, -2.4, 2.4);
        if (Math.abs(boostX) > 1.4 && releaseAt - lastSlosh > 200) {
          lastSlosh = releaseAt;
          sound("slosh", clamp(.26 + Math.abs(boostX) * .085, .26, .70), clamp(.92 + Math.abs(boostX) * .04, .88, 1.16));
          pulseCaustic(480);
        }
      }
      schedule();
    }

    function stopSelf() {
      cancelAnimationFrame(raf);
      raf = 0;
      clearTimeout(causticTimer);
      caustic?.classList.remove("is-clink");
      layer.remove();
      if (current === api) current = null;
    }

    function frame(now) {
      raf = 0;
      if (!valid() || reduced.matches) {
        stopSelf();
        return;
      }
      const age = Math.max(0, (now - begin) / 1000);
      let duration = action === "swirl" ? 3.2 : action === "tap" ? 1.65 : 2.65;
      if (mode === "preset" && age >= duration) {
        stopSelf();
        return;
      }
      let dt = Math.min(.08, Math.max(0, (now - last) / 1000));
      last = now;
      while (dt > 0) {
        const d = Math.min(.006, dt);
        if (mode === "preset") {
          const t = age - dt + d;
          if (second && t >= .29) {
            speed = -direction * 3.6;
            vx = -direction * 3.5;
            sound("slosh", .53, .94);
            second = false;
          }
          // Drive a decaying circular current. The ice trails the rotating slope.
          orbit = action === "swirl" ? Math.min(1, t * 6) * Math.exp(-1.8 * Math.max(0, t - 1.12)) : 0;
          phase = direction * 8 * t;
          const spin = orbit * Math.sin(phase), depth = orbit * Math.cos(phase);
          speed += d * (23 * spin - 210 * wave - 4.2 * speed);
          wave += speed * d;
          vx += d * (8 * depth - 62 * drift - 3.8 * vx - 18 * wave);
          drift += vx * d;
          const side = Math.sign(drift), tilt = angle();
          const cos = Math.cos(tilt), sin = Math.sin(tilt);
          let wall = .95;
          for (const [cx,cy] of corners) wall = Math.min(wall, .95 - side * (cx * cos - cy * sin));
          if (Math.abs(drift) > wall) {
            const impact = side * vx;
            drift = side * wall;
            if (impact > 0) {
              vx *= -.55;
              speed += vx * .42;
              if (impact > .65 && now - lastHit > 140) {
                lastHit = now;
                sound("ice", Math.min(1, .2 + impact * .19), Math.min(1.12, .9 + impact * .05));
              }
            }
          }
          vy += d * (155 * (wave * drift + .06 * depth - rise) - 4 * vy);
          rise += vy * d;
          ripple *= Math.exp(-d * 10);
          rippleV *= Math.exp(-d * 10);
        } else {
          // Real-time interactive hold/swirl and post-release inertia decay.
          driveX *= Math.exp(-d * (mode === "drag" ? 13 : 20));
          driveY *= Math.exp(-d * (mode === "drag" ? 13 : 20));
          holdTilt *= Math.exp(-d * (mode === "drag" ? 2.4 : 7.0));
          orbit *= Math.exp(-d * (mode === "drag" ? 1.55 : 1.45));
          phase += phaseRate * d;
          phaseRate += (Math.sign(phaseRate || 1) * 7.8 - phaseRate) * Math.min(1, d * 2.5);
          const spin = orbit * Math.sin(phase), depth = orbit * Math.cos(phase);
          speed += d * (22 * spin + driveX * 36 + holdTilt * 48 - 196 * wave - 3.65 * speed);
          wave = clamp(wave + speed * d, -.42, .42);
          rippleV += d * (-480 * ripple - 8.2 * rippleV + driveX * 5.5);
          ripple = clamp(ripple + rippleV * d, -.06, .06);
          vx += d * (8.5 * depth + driveX * 26 - 56 * drift - 3.3 * vx - 22 * wave);
          drift += vx * d;
          const side = Math.sign(drift), tilt = angle();
          const cos = Math.cos(tilt), sin = Math.sin(tilt);
          let wall = .95;
          for (const [cx,cy] of corners) wall = Math.min(wall, .95 - side * (cx * cos - cy * sin));
          if (Math.abs(drift) > wall) {
            const impact = side * vx;
            drift = side * wall;
            if (impact > 0) {
              vx *= -.56;
              speed += vx * .44;
              rippleV = clamp(rippleV - side * impact * 1.9, -4, 4);
              if (impact > .58 && now - lastHit > 140) {
                lastHit = now;
                sound("ice", Math.min(1, .2 + impact * .19), Math.min(1.12, .9 + impact * .05));
                if (impact > 1.35) {
                  document.dispatchEvent(new CustomEvent("study-contact", { detail: "whisky" }));
                }
              }
            }
          }
          vy += d * (155 * (wave * drift + .06 * depth - rise) + driveY * 14 - 3.8 * vy);
          rise = clamp(rise + vy * d, -.22, .22);
        }
        dt -= d;
      }

      let opacity = 1;
      if (mode === "preset") {
        opacity = Math.min(1, Math.max(+layer.style.opacity, age * 18), (duration - age) * 1.25);
      } else if (mode === "drag") {
        opacity = Math.min(1, Math.max(+layer.style.opacity, age * 22 + .22));
      } else {
        const coastAge = (now - releaseAt) / 1000;
        const energy = Math.abs(wave) + .055 * Math.abs(speed) + Math.abs(drift) +
          .085 * Math.abs(vx) + Math.abs(rise) + .055 * Math.abs(vy) +
          .38 * Math.abs(orbit) + .35 * Math.abs(ripple) + Math.abs(holdTilt);
        if (!fadeStart && (energy < .018 || coastAge > 4.2)) fadeStart = now;
        if (fadeStart) {
          const f = (now - fadeStart) / 380;
          if (f >= 1) {
            stopSelf();
            return;
          }
          opacity = Math.max(0, 1 - f);
        } else {
          opacity = Math.min(1, Math.max(+layer.style.opacity, age * 20));
        }
      }

      const dim = document.body.dataset.light === "off";
      const tilt = angle();
      const offset = a => wave * a + (.008 * speed + ripple) * Math.sin(4 * a) +
        orbit * (.07 * (.5 - a * a) + .04 * Math.cos(phase) * (1 - a * a));
      const edge = a => .14 * Math.sqrt(1 - a * a) + .04 * a + offset(a);
      layer.style.opacity = opacity;
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = "high";
      c.setTransform(u, 0, 0, u, u, u);
      c.clearRect(-1, -1, 2, 2);
      c.save();
      c.beginPath();
      c.roundRect(-.98, -.82, 1.96, 1.63, .14);
      c.clip();
      // Preserve the vertical glass fluting. Fill the space behind the moving
      // ice with clear glass above the meniscus and amber below it.
      const tint = c.createLinearGradient(0, -.6, 0, .4);
      tint.addColorStop(0, dim ? "rgba(18,20,26,.18)" : "rgba(30,18,10,.15)");
      tint.addColorStop(.57, dim ? "rgba(86,44,16,.24)" : "rgba(114,52,9,.26)");
      tint.addColorStop(1, "rgba(200,105,23,0)");
      const drawW = (stride + .35) / u;
      for (let i = -u; i < u; i += stride) {
        const a = i / u, surface = edge(a);
        const px = x + r * a, step = stride * r / u;
        const clear = -.81, base = .8;
        const seam = -.69 + .58 * Math.max(0, (Math.abs(a) - .71) / .29);
        c.drawImage(photo, px, y + r * clear, step, r * (seam - clear), a, clear, drawW, surface - clear);
        c.drawImage(photo, px, y + r * .19, step, r * (base - .19), a, surface, drawW, base - surface);
      }
      c.fillStyle = tint;
      c.fillRect(-1, -.64, 2, 1.2);
      c.save();
      // The rear lip sits behind the ice. Submerged facets extend
      // below the front lip and take on the colour of the drink.
      c.beginPath();
      for (let i = 0; i <= 96; i++) {
        const theta = i * Math.PI / 48, a = .96 * Math.cos(theta);
        c.lineTo(a, .14 * Math.sin(theta) + .04 * a + offset(a));
      }
      c.fillStyle = dim ? "rgba(126,68,20,.25)" : "rgba(156,78,12,.28)";
      c.fill();
      c.strokeStyle = dim ? "rgba(210,218,236,.16)" : "rgba(252,184,96,.18)";
      c.lineWidth = .012;
      c.stroke();
      c.restore();
      c.save();
      c.translate(drift, rise + .025);
      c.rotate(tilt);
      for (let j = 14; j > 0; j--) {
        c.save();
        c.translate(0, j * .016);
        c.clip(ice);
        c.drawImage(photo, x - r, y - r, 2 * r, 2 * r, -1, -1, 2, 2);
        c.fillStyle = "rgba(103,47,4," + (.12 + j * .026) + ")";
        c.fillRect(-1, -1, 2, 2);
        c.restore();
      }
      c.restore();
      c.save();
      c.translate(drift, rise + .025);
      c.rotate(tilt);
      c.clip(ice);
      c.drawImage(photo, x - r, y - r, 2 * r, 2 * r, -1, -1, 2, 2);
      const shine = c.createLinearGradient(-.5 + drift, -.5, .6 + drift, .1);
      const gleamAlpha = Math.min(dim ? .26 : .34, Math.abs(speed) * .1 + Math.abs(drift));
      shine.addColorStop(0, "transparent");
      shine.addColorStop(.53, (dim ? "rgba(216,232,252," : "rgba(255,239,201,") + gleamAlpha + ")");
      shine.addColorStop(.65, "transparent");
      c.fillStyle = shine;
      c.fillRect(-1, -1, 2, 2);
      c.strokeStyle = dim ? "rgba(206,222,246,.18)" : "rgba(255,219,154,.22)";
      c.lineWidth = .018;
      c.stroke(ice);
      c.restore();
      c.beginPath();
      for (let i = -48; i <= 48; i++) {
        const a = i / 50;
        c.lineTo(a, edge(a));
      }
      c.save();
      c.lineTo(.96, .59);
      c.lineTo(-.96, .59);
      c.closePath();
      c.clip();
      const amber = c.createLinearGradient(0, -.1, 0, .48);
      amber.addColorStop(0, dim ? "rgba(74,36,10,.52)" : "rgba(98,43,6,.55)");
      amber.addColorStop(1, "rgba(96,41,5,0)");
      c.fillStyle = amber;
      c.fillRect(-1, -.3, 2, 1);
      c.restore();
      c.beginPath();
      for (let i = -48; i <= 48; i++) {
        const a = i / 50;
        c.lineTo(a, edge(a));
      }
      c.lineWidth = .012;
      c.strokeStyle = dim ? "rgba(216,214,208,.40)" : "rgba(255,191,97,.52)";
      c.stroke();
      c.restore();
      raf = requestAnimationFrame(frame);
    }

    const api = { valid, kick, beginDrag, impulseDrag, release, stop: stopSelf };
    current = api;
    return api;
  }

  glass.addEventListener("pointerdown", event => {
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    if (roomBlocked() || reduced.matches || hasOtherLock()) return;
    const photo = activePhoto();
    if (!photo) return;
    event.stopPropagation();
    const box = glass.getBoundingClientRect();
    const glassPx = Math.max(36, Math.min(box.width, box.height) * .85);
    acquireLock(event.pointerId);
    try { glass.setPointerCapture(event.pointerId); } catch (_) {}
    drag = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      prevDx: 0,
      prevDy: 0,
      lastT: performance.now(),
      vx: 0,
      vy: 0,
      glassPx,
      moved: false
    };
  });

  glass.addEventListener("pointermove", event => {
    if (!drag || drag.id !== event.pointerId || !event.isPrimary) return;
    if (roomBlocked() || reduced.matches) {
      releaseDrag(true);
      return;
    }
    const now = performance.now();
    const totalDx = event.clientX - drag.startX;
    const totalDy = event.clientY - drag.startY;
    if (!drag.moved) {
      if (Math.hypot(totalDx, totalDy) < 5) return;
      const photo = activePhoto();
      if (!photo) { releaseDrag(true); return; }
      const ctrl = ensureController(photo);
      if (!ctrl) { releaseDrag(true); return; }
      drag.moved = true;
      glass.style.cursor = "grabbing";
      glass.dataset.motion = "swirl";
      ctrl.beginDrag();
      document.dispatchEvent(new CustomEvent("study-toy-discovery", { detail: { toy: "whisky" } }));
    }
    const ctrl = current?.valid() ? current : null;
    if (!ctrl) { releaseDrag(true); return; }
    const stepDt = clamp((now - drag.lastT) / 1000, .004, .06);
    const dx = (event.clientX - drag.lastX) / drag.glassPx;
    const dy = (event.clientY - drag.lastY) / drag.glassPx;
    const instVx = clamp(dx / stepDt, -14, 14);
    const instVy = clamp(dy / stepDt, -14, 14);
    drag.vx = drag.vx * .48 + instVx * .52;
    drag.vy = drag.vy * .48 + instVy * .52;
    const ox = totalDx / drag.glassPx;
    const oy = totalDy / drag.glassPx;
    const swirlDelta = (ox * dy - oy * dx) + (drag.prevDx * dy - drag.prevDy * dx) * 1.4;
    drag.prevDx = dx;
    drag.prevDy = dy;
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.lastT = now;
    ctrl.impulseDrag(drag.vx, drag.vy, ox * .26, swirlDelta, now);
  });

  function onPointerEnd(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const moved = drag.moved;
    const canceled = event.type !== "pointerup";
    if (moved) {
      event.stopPropagation();
      const stale = (performance.now() - drag.lastT) / 1000;
      const decay = Math.exp(-Math.max(0, stale - .02) * 14);
      drag.vx *= decay;
      drag.vy *= decay;
      suppressClickUntil = performance.now() + 450;
    }
    releaseDrag(canceled);
  }
  glass.addEventListener("pointerup", onPointerEnd);
  glass.addEventListener("pointercancel", onPointerEnd);
  glass.addEventListener("lostpointercapture", onPointerEnd);

  glass.addEventListener("click", event => {
    if (hasOtherLock()) return;
    if (document.body.dataset.scene === "locker" || document.hidden) return;
    if (reduced.matches) {
      glass.dataset.motion = "tap";
      sound("ice", .25, 1.08);
      return;
    }
    const photo = activePhoto();
    if (!photo) return;
    const choices = motions.filter(name => name !== glass.dataset.motion);
    const motion = choices[Math.floor(Math.random() * choices.length)];
    const kind = photo.id.startsWith("bgTokyo") ? "tokyo" :
      photo.id.startsWith("bgManhattan") ? "manhattan" :
      photo.id.startsWith("bgMayfair") ? "mayfair" : "ginza";
    const w = photo.naturalWidth, h = photo.naturalHeight;
    const [x] = profiles[kind][Number(h > w)];
    const rect = photo.getBoundingClientRect();
    const impulse = event.detail && event.clientX > rect.left + rect.width * x / w ? -1 : 1;
    const ctrl = ensureController(photo);
    ctrl?.kick(impulse, motion);
  });
})();
