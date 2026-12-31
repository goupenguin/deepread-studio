(() => {
  "use strict";
  const button = document.getElementById("hsChips");
  const room = document.querySelector(".room-art");
  if (!button || !room) return;
  const stage = document.getElementById("stageWorld") || room.parentElement;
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

  // Desk pocket bounds (in units of r from the loose chip home) and adjacent stack position.
  const BOUNDS = { minX: -2.75, maxX: 1.55, minY: -1.12, maxY: 1.32 };
  const SPAN_L = 4.35, SPAN_R = 3.25, SPAN_T = 2.15, SPAN_B = 2.35;
  const SPAN_W = SPAN_L + SPAN_R, SPAN_H = SPAN_T + SPAN_B;
  const LOCK_OWNER = "chips";
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  button.style.touchAction = "none";
  button.style.cursor = "grab";

  function canvas(width, height) {
    const layer = document.createElement("canvas");
    layer.width = Math.ceil(width);
    layer.height = Math.ceil(height);
    return layer;
  }

  // Clone a nearby strip in the direction of the desk grain. Keep the same
  // horizontal location so vertical reflections from the glass stay aligned.
  function bareDesk(photo, x, y, r, h, depth, roll, scale) {
    const s = clamp(scale || 2, 2, 4);
    const patch = canvas(4 * r * s, 2 * r * s);
    const c = patch.getContext("2d");
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "high";
    c.scale(s, s);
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
    falloff.addColorStop(0, "rgba(0,0,0," + opacity + ")");
    falloff.addColorStop(1, "transparent");
    c.fillStyle = falloff;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }

  const sound = (type, gain, rate) => document.dispatchEvent(new CustomEvent("desk-sound",
    { detail: { type, gain, rate } }));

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
    if (!photo?.naturalWidth || !profiles[photo.id] || room.querySelector(".is-under")) return null;
    return photo;
  }

  // Active chip controller (only mounts canvas when moving or settled off-home; zero RAF at rest).
  let chip = null;
  let drag = null;
  let suppressClickUntil = 0;

  function clearAll() {
    if (drag) {
      const d = drag;
      drag = null;
      releaseLock(d.id);
      button.style.cursor = "grab";
      if (d.host?.hasPointerCapture?.(d.id)) {
        try { d.host.releasePointerCapture(d.id); } catch (_) {}
      }
    }
    chip?.destroy();
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearAll();
  });
  window.addEventListener("pagehide", clearAll);
  window.addEventListener("blur", () => {
    if (drag) {
      const d = drag;
      drag = null;
      releaseLock(d.id);
      button.style.cursor = "grab";
      if (d.host?.hasPointerCapture?.(d.id)) {
        try { d.host.releasePointerCapture(d.id); } catch (_) {}
      }
      if (chip?.valid()) chip.settleImmediate();
      else chip?.destroy();
    } else if (chip) {
      if (chip.mode === "preset") chip.destroy();
      else if (chip.mode !== "settled") chip.settleImmediate();
    }
  });
  reduced.addEventListener("change", () => {
    if (reduced.matches) clearAll();
  });
  new MutationObserver(() => {
    if (!chip) return;
    if (document.body.dataset.scene === "locker" || !chip.valid()) clearAll();
  }).observe(document.body, { attributes: true, attributeFilter: ["data-scene", "data-light"] });
  new MutationObserver(() => {
    if (chip && !chip.valid()) clearAll();
  }).observe(room, { subtree: true, attributes: true, attributeFilter: ["class", "data-plate"] });

  button.addEventListener("keydown", () => { suppressClickUntil = 0; });
  button.addEventListener("click", event => {
    if (event.isTrusted && performance.now() < suppressClickUntil) {
      suppressClickUntil = 0;
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  function ensureChip(photo) {
    if (chip?.valid()) return chip;
    chip?.destroy();
    const w = photo.naturalWidth, height = photo.naturalHeight;
    const [x, y, r, h, depth, roll] = profiles[photo.id][Number(w < height)];
    const source = photo.currentSrc;
    const rect = photo.getBoundingClientRect();
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const cssSpanW = rect.width ? rect.width * (SPAN_W * r / w) : SPAN_W * r;
    const scale = clamp(Math.ceil((cssSpanW * dpr * 1.1) / (SPAN_W * r)), 3, 5);
    const maxScale = Math.min(scale, Math.floor(1280 / (SPAN_W * r)) || 3);
    const layer = canvas(SPAN_W * r * maxScale, SPAN_H * r * maxScale);
    const c = layer.getContext("2d");
    if (!c) return null;
    const patch = bareDesk(photo, x, y, r, h, depth, roll, maxScale);
    const style = getComputedStyle(photo);
    const topRatio = (parseFloat(style.top) || 0) / (parseFloat(style.height) || 1) || 0;
    layer.style.cssText = "position:absolute;pointer-events:none;z-index:2;" +
      "left:" + (x - SPAN_L * r) * 100 / w + "%;top:" + ((y - SPAN_T * r) / height + topRatio) * 100 + "%;" +
      "width:" + SPAN_W * r * 100 / w + "%;height:" + SPAN_H * r * 100 / height + "%";
    layer.setAttribute("aria-hidden", "true");
    room.append(layer);

    const compact = photo.id.startsWith("bgTokyo") || photo.id.startsWith("bgManhattan");
    const stack = compact ? { x: 1.62, y: -1.16, rx: 1.92, ry: .84 } : { x: .96, y: -1.42, rx: 1.92, ry: .84 };

    let px = 0, py = 0, vx = 0, vy = 0, spin = 0, omega = 0;
    let lift = 0, vz = 0, wobble = 0, wobblePhase = 0;
    let raf = 0, last = performance.now(), start = last;
    let returned = false, landed = false, clickPlayed = false;
    let lastClink = -Infinity, lastSlide = -Infinity;
    let targetHome = false;

    const api = {
      mode: "settled",
      valid() {
        return !roomBlocked() && photo.isConnected && photo.classList.contains("is-shown") &&
          photo.currentSrc === source && !room.querySelector(".is-under");
      },
      screenPos() {
        const b = photo.getBoundingClientRect();
        const scaleX = b.width / w, scaleY = b.height / height;
        return {
          cx: b.left + (x + px * r) * scaleX,
          cy: b.top + (y + py * r) * scaleY,
          rx: r * scaleX * 1.35,
          ry: Math.max(18, (h + depth) * scaleY * 1.85),
          pxPerR: r * scaleX,
          pyPerR: r * scaleY
        };
      },
      position() { return { px, py, spin }; },
      startPreset() {
        api.mode = "preset";
        start = last = performance.now();
        returned = landed = false;
        px = py = vx = vy = spin = omega = lift = vz = wobble = 0;
        sound("slide", .72, 1.16);
        schedule();
      },
      startReturnHome() {
        api.mode = "glide";
        targetHome = true;
        clickPlayed = false;
        const dist = Math.hypot(px, py) || 1;
        const spd = clamp(3.2 + dist * 2.1, 3.2, 7.6);
        vx = (-px / dist) * spd;
        vy = (-py / dist) * spd;
        omega = (Math.sign(-px || 1)) * (6.2 + dist * 2.4);
        vz = .75;
        sound("slide", .62, 1.04);
        schedule();
      },
      beginDrag() {
        api.mode = "drag";
        targetHome = false;
        vx = vy = omega = vz = 0;
        last = performance.now();
        schedule();
      },
      dragTo(nx, ny, dvx, dvy, now) {
        api.mode = "drag";
        const clamped = resolveObstacles(clamp(nx, BOUNDS.minX, BOUNDS.maxX), clamp(ny, BOUNDS.minY, BOUNDS.maxY), 0, 0, false, now);
        const dx = clamped.x - px, dy = clamped.y - py;
        px = clamped.x;
        py = clamped.y;
        const spd = Math.hypot(dvx, dvy);
        spin += dx * 1.35 - dy * .65;
        omega = clamp(omega * .55 + (dvx * 1.5 - dvy * .7) * .45, -14, 14);
        lift = Math.min(.045, lift + (Math.min(.042, spd * .006) - lift) * .35);
        if (spd > 1.8 && now - lastSlide > 260) {
          lastSlide = now;
          sound("slide", clamp(.22 + spd * .055, .22, .56), clamp(.92 + spd * .035, .88, 1.24));
        }
        render(1);
      },
      flick(rvx, rvy, romega) {
        api.mode = "glide";
        targetHome = false;
        clickPlayed = false;
        const maxSpd = 12.5;
        const spd = Math.hypot(rvx, rvy);
        if (spd > maxSpd) {
          rvx = rvx * maxSpd / spd;
          rvy = rvy * maxSpd / spd;
        }
        vx = rvx;
        vy = rvy;
        const effSpd = Math.hypot(vx, vy);
        const spinDir = Math.sign(romega || vx || -vy || 1);
        omega = clamp(romega * .55 + spinDir * effSpd * 1.65, -24, 24);
        if (effSpd > 2.6) {
          vz = clamp(effSpd * .135, .32, 1.28);
          wobble = clamp(effSpd * .009, .012, .055);
        } else {
          vz = 0;
          wobble = .008;
        }
        if (effSpd > .65) {
          sound("slide", clamp(.30 + effSpd * .065, .30, .82), clamp(.88 + effSpd * .045, .86, 1.32));
        }
        last = performance.now();
        schedule();
      },
      settleImmediate() {
        cancelAnimationFrame(raf);
        raf = 0;
        vx = vy = omega = lift = vz = wobble = 0;
        if (Math.hypot(px, py) < .22) {
          api.destroy();
          return;
        }
        api.mode = "settled";
        render(1);
      },
      destroy() {
        cancelAnimationFrame(raf);
        raf = 0;
        layer.remove();
        if (chip === api) chip = null;
      }
    };

    function resolveObstacles(x0, y0, vx0, vy0, bounce, now) {
      let cx = x0, cy = y0, nvx = vx0, nvy = vy0, hitStack = false, hitWall = false;
      // Adjacent chip stack collision in perspective-scaled coordinates.
      const ex = (cx - stack.x) / stack.rx;
      const ey = (cy - stack.y) / stack.ry;
      const d2 = ex * ex + ey * ey;
      if (d2 < 1 && d2 > 1e-6) {
        const d = Math.sqrt(d2);
        const nx = ex / d, ny = ey / d;
        cx = stack.x + nx * stack.rx * 1.005;
        cy = stack.y + ny * stack.ry * 1.005;
        if (bounce) {
          const vn = nvx * nx + nvy * ny;
          if (vn < 0) {
            const impact = -vn;
            nvx -= 1.56 * vn * nx;
            nvy -= 1.56 * vn * ny;
            const vt = -nvx * ny + nvy * nx;
            omega = clamp(omega * .7 + vt * 1.6, -26, 26);
            hitStack = impact > .35;
            if (hitStack && now - lastClink > 130) {
              lastClink = now;
              sound("chip", clamp(.34 + impact * .11, .30, .92), clamp(.92 + Math.random() * .16, .9, 1.12));
              document.dispatchEvent(new CustomEvent("study-contact", { detail: "coin" }));
            }
          }
        }
      }
      if (cx < BOUNDS.minX) { cx = BOUNDS.minX; if (bounce && nvx < 0) { nvx *= -.36; hitWall = true; } }
      else if (cx > BOUNDS.maxX) { cx = BOUNDS.maxX; if (bounce && nvx > 0) { nvx *= -.36; hitWall = true; } }
      if (cy < BOUNDS.minY) { cy = BOUNDS.minY; if (bounce && nvy < 0) { nvy *= -.36; hitWall = true; } }
      else if (cy > BOUNDS.maxY) { cy = BOUNDS.maxY; if (bounce && nvy > 0) { nvy *= -.36; hitWall = true; } }
      return { x: cx, y: cy, vx: nvx, vy: nvy, hitStack, hitWall };
    }

    function render(opacity) {
      const dim = document.body.dataset.light === "off";
      layer.style.opacity = opacity;
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = "high";
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, layer.width, layer.height);
      c.scale(layer.width / (SPAN_W * r), layer.height / (SPAN_H * r));
      c.translate(SPAN_L * r, SPAN_T * r);
      c.drawImage(patch, -2 * r, -r, 4 * r, 2 * r);

      const liftPx = lift * r;
      const tiltRock = wobble * Math.sin(wobblePhase);
      c.translate(px * r, py * r);
      c.rotate(roll + tiltRock);
      const scaleP = 1 + .028 * py + .04 * lift;
      c.scale(scaleP, scaleP);

      // Shadows remain anchored to the desk plane and shift away from the left lamp as the chip lifts.
      const lampShift = dim ? .05 : .13;
      const liftAtten = 1 / (1 + lift * 4.5);
      shadow(c, r * lampShift + liftPx * .55, depth + 1 + liftPx * .32,
        r * (1.27 + lift * 1.1), h * (1.7 + lift * 1.6), .52 * liftAtten);
      shadow(c, liftPx * .2, depth + liftPx * .16,
        r * (1.07 + lift * .55), h * (1.28 + lift * .8), .86 * liftAtten);

      c.translate(0, -liftPx);

      // Sample the actual inlays and felt from this exposure. Extrude the
      // perimeter downwards, leaving the lighting fixed in camera space.
      const slices = maxScale >= 4 ? 10 : 8;
      for (let i = slices; i >= 0; --i) {
        c.save();
        c.translate(0, depth * i / slices);
        c.scale(r, h);
        c.beginPath();
        c.arc(0, 0, 1, 0, 2 * Math.PI);
        c.clip();
        c.rotate(spin);
        c.scale(1 / r, 1 / h);
        c.rotate(-roll);
        c.drawImage(photo, x - r, y - h - 4, 2 * r, 2 * h + 8, -r, -h - 4, 2 * r, 2 * h + 8);
        c.restore();
        if (i === 1) {
          const shade = c.createLinearGradient(-r, 0, r, 0);
          shade.addColorStop(0, dim ? "rgba(22,18,16,.24)" : "rgba(40,12,5,.18)");
          shade.addColorStop(.7, "rgba(5,1,0,.63)");
          shade.addColorStop(1, "rgba(0,0,0,.76)");
          c.fillStyle = shade;
          c.beginPath();
          c.ellipse(0, depth, r, h, 0, 0, 2 * Math.PI);
          c.fill();
        }
      }
    }

    function schedule() {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    }

    function frame(now) {
      raf = 0;
      if (!api.valid() || reduced.matches) {
        api.destroy();
        return;
      }
      if (api.mode === "preset") {
        const t = Math.max(0, (now - start) / 1080);
        if (t >= 1) {
          api.destroy();
          return;
        }
        // A short pull, then a return flick with friction. Turn in the plane
        // of the desk before projecting it into the camera's flattened ellipse.
        const pull = 1 - Math.pow(Math.max(0, 1 - t / .43), 3);
        const back = 1 - Math.pow(1 - Math.max(0, (t - .43) / .57), 3);
        if (!returned && t >= .43) { returned = true; sound("slide", .55, .9); }
        if (!landed && t >= .81) { landed = true; sound("chip", .82, .94); }
        const travel = pull - back;
        px = -1.35 * travel;
        py = .68 * travel;
        spin = (pull * .4 + back * .6) * Math.PI * 2;
        lift = 0;
        wobble = 0;
        render(Math.min(1, t * 24, (1 - t) * 9));
        raf = requestAnimationFrame(frame);
        return;
      }
      if (api.mode === "drag") {
        render(1);
        return;
      }
      if (api.mode === "glide") {
        let dt = Math.min(.06, Math.max(0, (now - last) / 1000));
        last = now;
        while (dt > 0) {
          const d = Math.min(.006, dt);
          if (targetHome) {
            // Gentle spring pull toward home so clicking a settled chip returns it cleanly.
            vx += (-px * 22 - vx * 5.2) * d;
            vy += (-py * 22 - vy * 5.2) * d;
          } else {
            // Realistic Coulomb + viscous desk friction with subtle spin-grain curve.
            const spd = Math.hypot(vx, vy);
            if (spd > 1e-4) {
              const decel = (3.4 + spd * 2.15) * d;
              const nextSpd = Math.max(0, spd - decel);
              const ratio = nextSpd / spd;
              const curve = clamp(omega * .035, -.6, .6) * d;
              const cvx = vx * ratio - vy * curve;
              const cvy = vy * ratio + vx * curve;
              vx = cvx;
              vy = cvy;
            } else {
              vx = vy = 0;
            }
          }
          px += vx * d;
          py += vy * d;
          const res = resolveObstacles(px, py, vx, vy, true, now);
          px = res.x; py = res.y; vx = res.vx; vy = res.vy;

          // Angular friction in the desk plane.
          const angSign = Math.sign(omega);
          const angNext = Math.max(0, Math.abs(omega) - (6.8 + Math.abs(omega) * 2.4) * d);
          omega = angSign * angNext;
          spin += omega * d;

          // Vertical micro-hop & edge wobble settling flat onto the desk.
          if (lift > 0 || vz > 0) {
            vz -= 16.5 * d;
            lift += vz * d;
            if (lift <= 0) {
              const hit = -vz;
              lift = 0;
              if (hit > .38) {
                vz = hit * .24;
                wobble = Math.max(wobble, Math.min(.048, hit * .032));
                if (now - lastClink > 110) {
                  lastClink = now;
                  clickPlayed = true;
                  sound("chip", clamp(.36 + hit * .32, .35, .86), clamp(.92 + Math.random() * .1, .9, 1.06));
                }
              } else {
                vz = 0;
              }
            }
          }
          if (wobble > .0004) {
            wobblePhase += 34 * d;
            wobble *= Math.exp(-d * 9.5);
          } else {
            wobble = 0;
          }
          dt -= d;
        }

        const speed = Math.hypot(vx, vy);
        const homeDist = Math.hypot(px, py);
        if (targetHome && homeDist < .04 && speed < .14 && lift <= .001) {
          if (!clickPlayed) sound("chip", .78, .96);
          api.destroy();
          return;
        }
        if (!targetHome && speed < .035 && Math.abs(omega) < .14 && lift <= .001 && wobble < .0015) {
          vx = vy = omega = lift = vz = wobble = 0;
          if (!clickPlayed && now - lastClink > 160) {
            sound("chip", .48, .98);
          }
          if (homeDist < .16) {
            api.destroy();
            return;
          }
          api.mode = "settled";
          render(1);
          return; // Zero RAF when settled!
        }
        render(1);
        raf = requestAnimationFrame(frame);
      }
    }

    chip = api;
    return api;
  }

  function startPointer(event, host, fromSettled) {
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    if (roomBlocked() || reduced.matches || hasOtherLock()) return;
    const photo = activePhoto();
    if (!photo) return;
    if (chip?.mode === "preset") return;
    if (fromSettled) {
      if (!chip || chip.mode !== "settled" || !chip.valid()) return;
      if (event.target.closest?.("button, a, dialog")) return;
      const pos = chip.screenPos();
      const ex = (event.clientX - pos.cx) / pos.rx;
      const ey = (event.clientY - pos.cy) / pos.ry;
      if (ex * ex + ey * ey > 1.25) return;
    }
    event.stopPropagation();
    const w = photo.naturalWidth, height = photo.naturalHeight;
    const [, , r] = profiles[photo.id][Number(w < height)];
    const rect = photo.getBoundingClientRect();
    const pxPerR = Math.max(12, r * rect.width / w);
    const pyPerR = Math.max(12, r * rect.height / height);
    const curPos = chip?.valid() ? chip.position() : { px: 0, py: 0 };
    acquireLock(event.pointerId);
    try { host.setPointerCapture(event.pointerId); } catch (_) {}
    drag = {
      id: event.pointerId,
      host,
      fromSettled,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      basePx: curPos.px,
      basePy: curPos.py,
      pxPerR,
      pyPerR,
      vx: 0,
      vy: 0,
      omega: 0,
      lastT: performance.now(),
      moved: false
    };
  }

  function movePointer(event) {
    if (!drag || drag.id !== event.pointerId || !event.isPrimary) return;
    if (roomBlocked() || reduced.matches) {
      clearAll();
      return;
    }
    const now = performance.now();
    const totalDx = event.clientX - drag.startX;
    const totalDy = event.clientY - drag.startY;
    if (!drag.moved) {
      if (Math.hypot(totalDx, totalDy) < 5) return;
      const photo = activePhoto();
      if (!photo) { clearAll(); return; }
      const cObj = ensureChip(photo);
      if (!cObj) { clearAll(); return; }
      drag.moved = true;
      button.style.cursor = "grabbing";
      cObj.beginDrag();
      document.dispatchEvent(new CustomEvent("study-toy-discovery", { detail: { toy: "dice" } }));
    }
    if (!chip?.valid()) { clearAll(); return; }
    const dt = clamp((now - drag.lastT) / 1000, .004, .06);
    const dxR = (event.clientX - drag.lastX) / drag.pxPerR;
    const dyR = (event.clientY - drag.lastY) / drag.pyPerR;
    const ivx = clamp(dxR / dt, -18, 18);
    const ivy = clamp(dyR / dt, -18, 18);
    drag.vx = drag.vx * .42 + ivx * .58;
    drag.vy = drag.vy * .42 + ivy * .58;
    drag.omega = drag.omega * .5 + (ivx * 1.6 - ivy * .8) * .5;
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.lastT = now;
    const targetX = drag.basePx + totalDx / drag.pxPerR;
    const targetY = drag.basePy + totalDy / drag.pyPerR;
    chip.dragTo(targetX, targetY, drag.vx, drag.vy, now);
  }

  function endPointer(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const d = drag;
    drag = null;
    releaseLock(d.id);
    button.style.cursor = "grab";
    if (d.host?.hasPointerCapture?.(d.id)) {
      try { d.host.releasePointerCapture(d.id); } catch (_) {}
    }
    const canceled = event.type !== "pointerup";
    if (!d.moved) {
      if (d.fromSettled && !canceled && chip?.valid()) {
        // Short tap directly on a settled off-home chip returns it cleanly home.
        chip.startReturnHome();
      }
      return;
    }
    event.stopPropagation();
    suppressClickUntil = performance.now() + 450;
    if (!chip?.valid()) { chip?.destroy(); return; }
    if (canceled) {
      chip.flick(0, 0, 0);
      return;
    }
    const stale = (performance.now() - d.lastT) / 1000;
    const decay = Math.exp(-Math.max(0, stale - .02) * 14);
    chip.flick(d.vx * decay, d.vy * decay, d.omega * decay);
  }

  button.addEventListener("pointerdown", e => startPointer(e, button, false));
  button.addEventListener("pointermove", movePointer);
  button.addEventListener("pointerup", endPointer);
  button.addEventListener("pointercancel", endPointer);
  button.addEventListener("lostpointercapture", endPointer);

  if (stage) {
    stage.addEventListener("pointerdown", e => startPointer(e, stage, true));
    stage.addEventListener("pointermove", movePointer);
    stage.addEventListener("pointerup", endPointer);
    stage.addEventListener("pointercancel", endPointer);
    stage.addEventListener("lostpointercapture", endPointer);
  }

  button.addEventListener("click", () => {
    if (hasOtherLock() || document.hidden || document.body.dataset.scene === "locker") return;
    if (reduced.matches) {
      clearAll();
      sound("chip", .65, 1);
      return;
    }
    if (chip?.mode === "preset") return;
    const photo = activePhoto();
    if (!photo) return;
    if (chip?.valid() && (chip.mode === "settled" || chip.mode === "glide")) {
      chip.startReturnHome();
      return;
    }
    const cObj = ensureChip(photo);
    cObj?.startPreset();
  });
})();
