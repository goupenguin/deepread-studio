/*!
 * The drop dynamics below are a dependency-free port of Raindrop FX 1.0.8.
 * https://github.com/SardineFish/raindrop-fx (src/raindrop.ts, simulator.ts,
 * spawner.ts). Modified for elapsed time, top-left coordinates, finite trails,
 * capillary pinning and variable screen densities. The renderer is local.
 *
 * MIT License
 *
 * Copyright (c) 2021 SardineFish
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
(function (scope) {
  "use strict";

  const random = Math.random;
  const range = (a, b) => a + (b - a) * random();
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
  const STEP = 1 / 60;
  const CELL = 18;  // Broad-phase collision search only. Never used to place drops.
  // Both photographs frame the same desk. The near die is ~36 units wide
  // at this scale (28 in the 1024px portrait). A distant bead is much smaller.
  const ROOM_WIDTH = 1344;

  class RainDrop {
    constructor(x, y, radius, parent, initial) {
      this.x = x;
      this.y = y;
      this.mass = radius * radius;
      this.radius = radius;
      this.vy = 0;
      this.vx = 0;
      this.parent = parent;
      this.spread = initial ? 0 : range(.18, .5);
      this.nextTrailDistance = range(5, 26);
      this.traceX = this.traceY = 0;
      this.resistance = range(6, 20);
      this.motionIn = range(.02, .75);
      this.shifting = range(-.07, .07);
      this.phase = range(-3.14, 3.14);
      this.next = null;
      this.dead = false;
      this.shape();
    }

    shape() {
      // Keep mass in the simulator's original units for friction and gravity.
      // A growing drop bulges off the glass and elongates before it gets wide.
      const r = this.radius / (1 + .14 * this.radius);
      const stretch = this.vy / (110 + this.vy);
      this.rx = Math.min(3.8, r * (1 + .36 * this.spread - .19 * stretch));
      this.ry = Math.min(5.5, r * (1 + .28 * this.spread + .9 * stretch));
    }

    merge(other) {
      const sum = this.mass + other.mass;
      const ratio = other.mass / sum;
      this.vx += (other.vx - this.vx) * ratio;
      this.vy += (other.vy - this.vy) * ratio;
      this.x += (other.x - this.x) * ratio;
      this.y += (other.y - this.y) * ratio;
      this.mass = sum;
      this.radius = Math.sqrt(sum);
      this.spread = Math.min(.38, this.spread + ratio * .45);
      this.resistance *= .85;
      this.shape();
      other.dead = true;
    }

    update(sim, dt) {
      this.motionIn -= dt;
      if (this.motionIn <= 0) {
        this.motionIn = range(.06, .48);
        // Locally drier patches can arrest a runner. Depinning happens in bursts.
        const pinned = this.vy < 5;
        this.resistance = pinned ? range(7, 30) : range(3, 19);
        if (random() < .12) this.resistance *= 2.6;
        this.shifting = range(-.135, .135) + sim.wind;
      }
      this.mass -= dt * (.066 + this.vy * .014);
      if (this.mass < .18) { this.dead = true; return; }
      this.radius = Math.sqrt(this.mass);
      this.spread *= Math.exp(-dt * 9);
      const force = 690 * (this.mass - this.resistance);
      this.vy = clamp(this.vy + (force / this.mass - this.vy * 2.75) * dt, 0, 182);
      this.shape();
      if (this.vy === 0) { this.vx = this.traceX = this.traceY = 0; return; }
      this.vx += (this.vy * this.shifting - this.vx) * .23;
      const dx = this.vx * dt, dy = this.vy * dt;
      // Join nearby steps into one wet segment. Slow runners no longer fill
      // the entire trail pool with overlapping marks before they can fade.
      this.traceX += dx;
      this.traceY += dy;
      if (this.traceY >= 3) {
        sim.wake(this, dx, dy);
        this.traceX = this.traceY = 0;
      }
      this.x += dx;
      this.y += dy;
      if (this.y > sim.h + 12 || this.x < -10 || this.x > sim.w + 10) {
        this.dead = true;
        return;
      }
      this.nextTrailDistance -= dy;
      if (this.nextTrailDistance <= 0 && this.mass > 4 && sim.drops.length < sim.limit * .95) {
        const r = Math.min(1.9, this.radius * range(.12, .39));
        const child = sim.add(this.x + range(-.55, .55), this.y - this.ry - r, r, this);
        if (child) this.mass -= child.mass;
        this.nextTrailDistance = 4 + 35 * random() ** 1.7;
      }
    }
  }

  class RaindropSimulator {
    constructor(w, h, lite, storm = false) {
      this.w = w;
      this.h = h;
      this.cols = Math.ceil(w / CELL);
      this.grid = new Array(this.cols * Math.ceil(h / CELL));
      this.drops = [];
      this.time = 0;
      this.wind = 0;
      this.nextWind = 0;
      this.nextSpawn = 0;
      this.carry = 0;
      this.limit = clamp(Math.ceil(w * h / (lite ? 560 : 435)), 230, lite ? 980 : 1780);
      this.storm = storm;
      if (storm) this.limit = Math.round(this.limit * (lite ? 1.22 : 1.42));
      this.trails = Array.from({ length: lite ? 650 : 1650 }, () => ({}));
      this.cursor = 0;
      // Rain beyond the window is out of focus. Individual exposure lengths,
      // speeds and directions vary, independently of beads adhering to glass.
      this.far = Array.from({ length: Math.ceil(this.limit * (storm ? .32 : .115)) }, () => ({
        x: random()*w, y: random()*h, speed: storm ? range(420,960) : range(235,740),
        tilt: range(-.23, -.025), alpha: storm ? range(.07,.19) : range(.025,.085),
        length: storm ? range(6,17) : range(3,12)
      }));
      // Uneven damp areas, random point impacts and a few mature drops already sliding.
      for (let i = 0; i < this.limit * .52; i++) {
        const r = .55 + 2.25 * random() ** 2.9;
        this.add(random() * w, random() * h, r, null, true);
      }
      for (let i = 0; i < this.limit / 102; i++) {
        const d = this.add(random() * w, random() * h * .9, range(3.1, 5.4), null, true);
        d.vy = range(12, 115);
      }
    }

    add(x, y, r, parent, initial) {
      if (this.drops.length >= this.limit) return null;
      const d = new RainDrop(x, y, r, parent, initial);
      this.drops.push(d);
      return d;
    }

    wake(d, dx, dy) {
      const t = this.trails[this.cursor];
      this.cursor = (this.cursor + 1) % this.trails.length;
      t.x = d.x + dx - d.traceX * .5;
      t.y = d.y + dy - d.traceY * .5;
      t.rx = d.rx * range(.29, .45);
      t.ry = .82 * d.traceY;
      t.tilt = d.traceX / d.traceY;
      t.born = this.time;
      t.life = 1.4 + .6 * Math.cos(d.phase);
    }

    spawn() {
      if (this.time > this.nextWind) {
        this.wind = range(-.045, .03);
        this.nextWind = this.time + range(1.3, 5.8);
        this.rate = (this.storm ? range(.092,.15) : range(.047, .098)) * this.limit;
      }
      while (this.time >= this.nextSpawn) {
        // Exponential intervals admit close pairs and long pauses without a repeating period.
        this.nextSpawn += -Math.log(Math.max(.0001, 1 - random())) / this.rate + .001;
        const runner = random() < .095;
        const x = random() * this.w;
        const y = runner && random() < .45 ? -5 : random() * this.h;
        const r = runner ? range(3.15, 5.55) : .55 + 2.65 * random() ** 2.25;
        // Reserve capacity for runners even when the pane is densely misted.
        if (!runner && this.drops.length > this.limit * .81) continue;
        const d = this.add(x, y, r);
        if (d && runner) d.resistance = range(2, 9);
        if (d && random() < .14) {
          const count = 1 + Math.floor(random() * 4);
          for (let n = 0; n < count; n++)
            this.add(x + range(-17, 17), y + range(-14, 14), range(.54, 1.38));
        }
      }
    }

    collisionUpdate() {
      this.grid.fill(null);
      const cols = this.cols;
      for (const d of this.drops) {
        if (d.dead) continue;
        const gx = Math.floor(d.x / CELL), gy = Math.floor(d.y / CELL);
        if (gx < 0 || gx >= cols || gy < 0 || gy * cols >= this.grid.length) continue;
        for (let row = Math.max(0, gy - 1); row <= gy + 1 && !d.dead; row++) {
          for (let col = Math.max(0, gx - 1); col <= Math.min(cols - 1, gx + 1) && !d.dead; col++) {
            for (let o = this.grid[row * cols + col]; o && !d.dead; o = o.next) {
              if (o.dead || d.parent === o || o.parent === d || (d.parent && d.parent === o.parent)) continue;
              const dx = d.x - o.x, dy = d.y - o.y;
              // Test their visible footprints, not their much larger mass radii.
              const sx = d.rx + o.rx, sy = d.ry + o.ry;
              if (Math.abs(dx) < sx && dx * dx / (sx * sx) + dy * dy / (sy * sy) < 1) {
                if (d.mass > o.mass) d.merge(o);
                else o.merge(d);
              }
            }
          }
        }
        if (!d.dead) {
          const index = gy * cols + gx;
          d.next = this.grid[index];
          this.grid[index] = d;
        }
      }
      let live = 0;
      for (const d of this.drops) {
        d.next = null;
        if (d.parent && d.parent.dead) d.parent = null;
        if (!d.dead) this.drops[live++] = d;
      }
      this.drops.length = live;
    }

    advance(seconds) {
      this.carry += clamp(seconds, 0, .1);
      while (this.carry + 1e-8 >= STEP) {
        this.time += STEP;
        this.carry -= STEP;
        this.spawn();
        for (const f of this.far) {
          f.x += (f.tilt + this.wind) * f.speed * STEP;
          f.y += f.speed * STEP;
          if (f.y > this.h + 16 || f.x < -8) {
            f.x = random() * this.w;
            f.y = -16 - random() * this.h * .25;
          }
        }
        const n = this.drops.length;
        for (let i = 0; i < n; i++) this.drops[i].update(this, STEP);
        this.collisionUpdate();
      }
    }
  }

  // Coordinates measured in the source photographs. The canvas ends just above
  // the sill. These outlines also exclude the tilted mullions, curtain and lamp.
  const glass = {
    wide: {
      width: 1344, height: 756, bottom: 457,
      panes: [
        [[0,0],[328,0],[332,457],[160,457],[120,316],[246,221],[239,241],[240,265],[328,237],[317,219],[291,205],[277,176],[256,172],[245,184],[246,201],[101,306],[101,322],[146,457],[0,457]],
        [[389,0],[954,0],[951,457],[393,457]],
        [[1016,0],[1344,0],[1344,457],[1012,457]]
      ]
    },
    tall: {
      width: 1024, height: 1536, bottom: 863,
      panes: [
        [[69,61],[248,61],[250,863],[123,863],[92,755],[185,687],[180,703],[184,719],[250,695],[242,679],[220,670],[211,649],[196,645],[185,655],[187,667],[76,746],[77,760],[112,863],[0,863],[0,659],[25,486],[43,339],[60,196]],
        [[294,61],[729,61],[727,863],[297,863]],
        [[775,61],[953,61],[960,196],[975,338],[993,486],[1024,663],[1024,863],[774,863]]
      ]
    }
  };

  function clipPanes(el, photo) {
    // Return to the same point between disjoint panes, leaving zero-area bridges.
    const path = [];
    for (const pane of photo.panes) {
      for (const [x,y] of pane.concat([pane[0], [0,0]]))
        path.push((100*x/photo.width).toFixed(4) + "% " + (100*y/photo.bottom).toFixed(4) + "%");
    }
    const shape = "polygon(0% 0%," + path.join(",") + ")";
    el.style.clipPath = shape;
    el.style.webkitClipPath = shape;
    el.style.height = (photo.bottom / photo.height * 100) + "%";
  }

  // The main photograph stays in the DOM. Only point sprites occupying wet
  // pixels sample the scene, avoiding a full-window post-processing pass.
  const vertex = `
    attribute vec4 bounds;
    attribute vec4 detail;
    uniform vec2 viewport;
    uniform float pixelRatio;
    varying vec4 bead;
    varying vec4 info;
    void main() {
      vec2 ndc = bounds.xy / viewport * 2.0 - 1.0;
      gl_Position = vec4(ndc.x, -ndc.y, 0.0, 1.0);
      gl_PointSize = ceil(2.6 * max(bounds.z,bounds.w) * pixelRatio + 2.0);
      bead = bounds;
      info = detail;
    }`;
  const fragment = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
    #else
      precision mediump float;
    #endif
    uniform sampler2D picture;
    uniform vec2 viewport;
    uniform vec2 resolution;
    uniform float paneHeight;
    varying vec4 bead;
    varying vec4 info;
    void main() {
      vec2 pixel = vec2(gl_FragCoord.x, resolution.y - gl_FragCoord.y) / resolution * viewport;
      vec2 delta = pixel - bead.xy;
      // A narrow trace may cover only a fraction of a raster pixel. Spread
      // its coverage over that pixel without making it brighter or wider.
      vec2 footprint = max(bead.zw, .92 * viewport / resolution);
      float coverage = (bead.z * bead.w) / (footprint.x * footprint.y);
      vec2 p = vec2(delta.x - info.x * delta.y, delta.y) / footprint;
      vec2 uv = pixel / viewport * vec2(1.,paneHeight);
      vec2 texel = vec2(1., paneHeight) / viewport;
      if (info.w > 1.5) {
        float a = max(0.,1.-dot(p,p)) * info.z * coverage;
        gl_FragColor = vec4(vec3(.75,.84,.91)*a,a);
        return;
      }
      if (info.w > .5) {
        // The trace of a sliding bead is a soft, short-lived clear channel.
        float edge = p.x*p.x + p.y*p.y*p.y*p.y;
        if (edge > 1.) discard;
        float a = info.z * (1.-edge) * coverage;
        vec3 trail = texture2D(picture, uv - vec2(p.x*1.65, .55) * bead.z * texel).rgb;
        trail += vec3(.09,.105,.12) * (.68 + 1.55*p.x);
        gl_FragColor = vec4(trail * a,a);
        return;
      }
      // Unequal contact angles give drops a heavy base, a narrower shoulder
      // and a small asymmetry. No noise or repetition tied to screen position.
      float phase = info.y;
      p.x *= 1. - .135*p.y + .054*sin(phase + p.y*4.);
      p.y += .038*sin(phase - p.x*4.);
      float rr = dot(p,p);
      float aa = .58 * viewport.x / resolution.x / footprint.x;
      if (rr > (1.+aa)*(1.+aa)) discard;
      float z = sqrt(max(.001, 1.-rr));
      vec3 n = normalize(vec3(p.x, p.y * bead.z / bead.w, z + .12));
      // An inverted view of the skyline through a convex water cap. Sampling
      // farther along the normal at grazing angles gives a curved dark rim.
      float bend = bead.z * 4.8 * (1.42 - z*.6);
      vec2 offset = n.xy * bend + vec2(0., -1.65 * bead.z);
      vec3 back = texture2D(picture, uv).rgb;
      vec3 lens = texture2D(picture, uv - offset*texel).rgb;
      vec3 ambient = mix(vec3(.37,.46,.56),vec3(.86,.89,.94),max(0.,n.y));
      float lower = smoothstep(.05, .94, n.y);
      float rim = smoothstep(.47, .98, rr);
      float glint = pow(max(0.,dot(n,vec3(-.32,.71,.626))),13.);
      float pin = pow(max(0.,dot(n,vec3(.25,-.68,.689))),35.);
      vec3 light = mix(back, lens, .78) * (.72 + .36*lower);
      light *= 1. - rim * (.62 - .43*lower);
      // A bead on the upper pane still sees the illuminated city below it.
      float horizon = paneHeight < .58 ? .485 : .419;
      vec2 reflection = vec2(uv.x - n.x*.092, horizon - n.y*.115);
      vec3 city = texture2D(picture, reflection).rgb;
      light += city * (.37 - .18*rim) * (.76 + .24*sin(phase));
      light += ambient * (lower*.21 + .48*glint + .13*pin + lower*rim*.2);
      float a = info.z * coverage * (1. - smoothstep(1.-aa,1.+aa,sqrt(rr)));
      gl_FragColor = vec4(light*a,a);
    }`;

  function opticalRenderer(canvas) {
    const gl = canvas.getContext("webgl", {
      alpha: true, depth: false, stencil: false, antialias: false,
      premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: "low-power"
    });
    if (!gl) return null;
    function shader(type, text) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      return shader;
    }
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const part = shader(type, source);
      gl.attachShader(program, part);
      gl.deleteShader(part);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    for (const [name, offset] of [["bounds",0],["detail",16]]) {
      const loc = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 32, offset);
    }
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const loc = name => gl.getUniformLocation(program, name);
    const size = loc("viewport"), res = loc("resolution"), ratio = loc("pixelRatio"), pane = loc("paneHeight");
    gl.uniform1i(loc("picture"), 0);
    let imageSrc = "";
    return {
      type: "webgl",
      configure(photo, sim, image, src) {
        if (imageSrc !== src) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
          imageSrc = src;
        }
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(size, sim.w, sim.h);
        gl.uniform2f(res, canvas.width, canvas.height);
        gl.uniform1f(ratio, canvas.width / sim.w);
        gl.uniform1f(pane, photo.bottom / photo.height);
      },
      paint(data, used) {
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, used), gl.STREAM_DRAW);
        gl.drawArrays(gl.POINTS, 0, used / 8);
      }
    };
  }

  // No GPU context (or a locally opened file with opaque origins): use the
  // same moving drops and masks, with an inexpensive cached highlight sprite.
  function softRenderer(canvas) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 48;
    const s = sprite.getContext("2d");
    const g = s.createLinearGradient(0, 0, 0, 48);
    g.addColorStop(0, "rgba(4,9,18,.65)");
    g.addColorStop(.38, "rgba(15,28,38,.14)");
    g.addColorStop(.7, "rgba(143,178,200,.13)");
    g.addColorStop(.88, "rgba(221,234,247,.72)");
    g.addColorStop(1, "rgba(15,28,38,.67)");
    s.fillStyle = g;
    s.beginPath(); s.ellipse(24,24,23,23,0,0,Math.PI*2); s.fill();
    s.fillStyle = "rgba(250,253,255,.87)";
    s.beginPath(); s.ellipse(17,40,5,2,.38,0,Math.PI*2); s.fill();
    let width, height;
    return {
      type: "canvas",
      configure(photo, sim) {
        width = sim.w; height = sim.h;
        ctx.setTransform(canvas.width / width,0,0,canvas.height / height,0,0);
      },
      paint(data, used) {
        ctx.clearRect(0, 0, width, height);
        for (let i = 0; i < used; i += 8) {
          const rx = data[i+2], ry = data[i+3];
          if (data[i+7] === 2) {
            const dx = data[i+4] * ry;
            ctx.globalAlpha = data[i+6] * .65;
            ctx.strokeStyle = "#bfd6e8";
            ctx.beginPath();
            ctx.moveTo(data[i]-dx, data[i+1]-ry);
            ctx.lineTo(data[i]+dx, data[i+1]+ry);
            ctx.stroke();
            continue;
          }
          ctx.globalAlpha = data[i+6] * (data[i+7] ? .31 : .86);
          ctx.drawImage(sprite, data[i]-rx, data[i+1]-ry, rx*2, ry*2);
        }
      }
    };
  }

  // A surface runs entirely in one place. Only changes of photograph,
  // framing and visibility have to cross the worker boundary.
  function makeAnimation(canvas, renderer, reading) {
    let sim, points, lite, last=0, deadline=0, request=0, interval=0, slow=0;
    function stop() {
      if (request) cancelAnimationFrame(request);
      request = 0;
      last = deadline = 0;
    }
    function configure({tall, low, width, height, src, fastTouch}, image) {
      stop();
      const photo = tall ? glass.tall : glass.wide;
      const simHeight = Math.round(ROOM_WIDTH * photo.bottom / photo.width);
      // Keep the simulation and apparent drop size across same-plate resizes.
      if (!sim || sim.h !== simHeight || lite !== low) {
        lite = low;
        sim = new RaindropSimulator(ROOM_WIDTH, simHeight, lite, !reading);
        points = new Float32Array((sim.limit + sim.trails.length + sim.far.length) * 8);
        for (let i = 0; i < 14; i++) sim.advance(STEP);
      }
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      renderer.configure(photo, sim, image, src);
      // On a capable GPU draw on each actual refresh. Keep the physics at
      // a fixed rate and use the fractional remainder for optical motion.
      interval = renderer.type === "canvas" ? 50 : reading ? 1000/24 : lite ? 1000/(fastTouch ? 60 : 30) : 0;
      slow = 0;
      // Submit the first worker frame before reporting the surface ready.
      if (typeof document === "undefined") frame(performance.now());
      else request = requestAnimationFrame(frame);
    }

    function frame(now) {
      request = requestAnimationFrame(frame);
      if (now < deadline - 1) return;
      const elapsed = last ? now - last : interval || 1000/60;
      if (last && elapsed > (interval || 1000/60) * 1.75) slow++;
      else slow = Math.max(0, slow - .25);
      if (slow > 10 && interval < 49) {
        interval = Math.min(50, (interval || 1000/60) * 1.5);
        slow = 0;
      }
      // Keep scheduling error apart from elapsed physics time on 90/120 Hz screens.
      deadline = !last || now - deadline > interval ? now + interval : deadline + interval;
      last = now;
      sim.advance(elapsed * .001);
      const ahead = interval ? 0 : sim.carry;
      let used = 0;
      if (!reading) for (const f of sim.far) {
        points[used++] = f.x + (f.tilt+sim.wind)*f.speed*ahead;
        points[used++] = f.y + f.speed*ahead;
        points[used++] = .67; points[used++] = f.length;
        points[used++] = f.tilt + sim.wind; points[used++] = 0;
        points[used++] = f.alpha; points[used++] = 2;
      }
      for (const t of sim.trails) {
        const age = sim.time - t.born;
        if (!(age < t.life)) continue;
        points[used++] = t.x; points[used++] = t.y;
        points[used++] = t.rx; points[used++] = t.ry;
        points[used++] = t.tilt; points[used++] = 0;
        points[used++] = .46 * (1-age / t.life); points[used++] = 1;
      }
      for (const d of sim.drops) {
        points[used++] = d.x + d.vx*ahead; points[used++] = d.y + d.vy*ahead;
        points[used++] = d.rx; points[used++] = d.ry;
        points[used++] = d.vx / (18 + d.vy);
        points[used++] = d.phase;
        points[used++] = Math.min(.86, .38 + .18 * d.rx); points[used++] = 0;
      }
      renderer.paint(points, used);
    }
    return {configure, stop};
  }

  function workOnGlass() {
    let animation;
    const fail = () => scope.postMessage("fallback");
    scope.onmessage = ({data}) => {
      try {
        if (data.canvas) {
          const {canvas, reading} = data;
          canvas.addEventListener("webglcontextlost", fail, {once:true});
          const renderer = opticalRenderer(canvas);
          if (!renderer || !scope.requestAnimationFrame) { fail(); return; }
          animation = makeAnimation(canvas, renderer, reading);
        } else if (data.pause) {
          animation?.stop();
        } else if (animation) {
          animation.configure(data, data.image);
          scope.postMessage(data.id);
        }
      } catch (_) { fail(); }
      finally { data.image?.close(); }
    };
  }

  // Use this same file in the worker, including when the book is offline.
  const script = typeof document !== "undefined" && document.currentScript?.src;
  function makeSurface(host, reading) {
    let canvas, worker, driver, texture, tall=false, fallback=false;
    let sent="", version=0, timeout;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const connection = navigator.connection;

    function stop() {
      version++;
      clearTimeout(timeout);
      worker?.postMessage({pause:true});
      driver?.stop();
      host.hidden = true;
    }

    function recover() {
      if (fallback) {
        stop();
        host.dataset.renderer = "static";
        return;
      }
      fallback = true;
      driver?.stop();
      worker?.terminate();
      worker = null;
      driver = null;
      canvas = null;
      restart();
    }

    function reveal() {
      if (!host.hidden) return;
      host.hidden = false;
      canvas.animate?.([{opacity:0}, {opacity:1}], {duration:220, easing:"ease-out"});
    }

    function attach() {
      const el = document.createElement("canvas");
      el.style.cssText = "position:absolute;top:0;left:0;width:100%;pointer-events:none";
      canvas = el;
      host.replaceChildren(el);
      if (!fallback && script && /^https?:/.test(script) && window.Worker &&
          el.transferControlToOffscreen && window.createImageBitmap) {
        const job = new Worker(script);
        worker = job;
        job.onerror = e => {
          e.preventDefault();
          if (worker === job) recover();
        };
        job.onmessage = ({data}) => {
          if (job !== worker) return;
          if (data === "fallback") { recover(); return; }
          if (data !== version) return;
          clearTimeout(timeout);
          host.dataset.renderer = "webgl";
          reveal();
        };
        const surface = el.transferControlToOffscreen();
        job.postMessage({canvas:surface, reading}, [surface]);
        return;
      }
      if (!fallback) el.addEventListener("webglcontextlost", e => {
        e.preventDefault();
        if (canvas === el) recover();
      });
      const renderer = fallback ? softRenderer(el) : opticalRenderer(el);
      if (!renderer) throw Error("Rain context unavailable");
      host.dataset.renderer = renderer.type;
      driver = makeAnimation(el, renderer, reading);
    }

    async function sendFrame(config) {
      let image;
      try {
        if (config.src !== sent) image = await createImageBitmap(texture);
        if (version !== config.id) { image?.close(); return; }
        worker.postMessage({...config, image}, image ? [image] : []);
        sent = config.src;
      } catch (_) {
        image?.close();
        if (version === config.id) recover();
      }
    }

    function restart() {
      if (!texture || document.hidden || reduced.matches || connection?.saveData) {
        stop();
        return;
      }
      // Do not blank the glass between a resize or lamp change and the
      // next texture. Supersede any pending bitmap without hiding the old one.
      version++;
      clearTimeout(timeout);
      try {
        if (!canvas) attach();
        if (!worker && !driver) return;
        const photo = tall ? glass.tall : glass.wide;
        const vw = host.parentElement.clientWidth || window.innerWidth;
        const mobile = window.innerWidth <= 900 || matchMedia("(pointer: coarse)").matches;
        const low = !!(reading || mobile || fallback || (navigator.deviceMemory && navigator.deviceMemory <= 4));
        // The lighter drop simulation still allows a denser surface on high-DPI
        // touch devices if rendering is isolated from scrolling and input.
        const fastTouch = !!(mobile && worker && !reading && !fallback && navigator.deviceMemory > 4);
        const pixels = fallback ? 280000 : reading ? 520000 : fastTouch ? 1440000 : low ? 630000 : 5100000;
        const aspect = photo.bottom / photo.width;
        const width = Math.max(1, Math.round(Math.min(3840,vw * Math.min(window.devicePixelRatio || 1, low && !fastTouch ? 1.65 : 3),
          Math.sqrt(pixels / aspect))));
        const config = {id:version, src:texture.src, tall, low, fastTouch, width, height:Math.max(1, Math.round(width*aspect))};
        clipPanes(canvas, photo);
        const flash = !reading && document.getElementById("stormFlash");
        if (flash) clipPanes(flash, photo);
        if (worker) {
          timeout = setTimeout(recover, 5000);
          sendFrame(config);
        } else {
          driver.configure(config, texture);
          reveal();
        }
      } catch (_) { recover(); }
    }

    function configure(image, portrait) {
      // Width changes on the same plate can reuse the last frame. A fold
      // changes the window geometry; never fit the old drops to new panes.
      if (worker && texture && image && tall !== !!portrait) stop();
      texture = image;
      tall = !!portrait;
      restart();
    }
    document.addEventListener("visibilitychange", restart);
    window.addEventListener("pagehide", stop);
    window.addEventListener("pageshow", e => { if (e.persisted) restart(); });
    reduced.addEventListener?.("change", restart);
    connection?.addEventListener?.("change", restart);
    return { configure };
  }

  if (typeof module === "object" && module.exports) {
    module.exports = { RainDrop, RaindropSimulator, glass, ROOM_WIDTH };
  } else if (typeof document === "undefined") workOnGlass();
  else scope.StudyRain = { makeSurface };
})(globalThis);
