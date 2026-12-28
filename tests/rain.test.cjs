// Run with node --test tests/rain.test.cjs. The fixed seed is confined to tests.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const modulePath = require.resolve('../tools/rain-glass.js');
function model(seed = 831) {
  const original = Math.random;
  Math.random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
  delete require.cache[modulePath];
  const api = require(modulePath);
  Math.random = original;
  return api;
}

test('stationary beads merge across a cell boundary, conserving mass and momentum', () => {
  const { RaindropSimulator } = model();
  const sim = new RaindropSimulator(560, 470, true);
  sim.drops.length = 0;
  const a = sim.add(17, 95, 3), b = sim.add(19, 95, 2);
  a.vy = 60;
  b.vy = 8;
  sim.collisionUpdate();
  assert.equal(sim.drops.length, 1);
  assert.equal(a.mass, 13);
  assert.ok(Math.abs(a.mass * a.vy - 572) < 1e-8);
  assert.ok(b.dead);
});

test('two heavy beads must actually touch before joining, even after a splash', () => {
  const { RaindropSimulator } = model();
  const sim = new RaindropSimulator(550, 464, true);
  sim.drops.length = 0;
  const a = sim.add(13, 100, 5), b = sim.add(21, 100, 5);
  assert.ok(a.rx + b.rx < 8);
  sim.collisionUpdate();
  assert.equal(sim.drops.length, 2);
  b.x = a.x + a.rx + b.rx - .1;
  sim.collisionUpdate();
  assert.equal(sim.drops.length, 1);
  assert.equal(sim.drops[0].mass, 50);
  assert.ok(2 * sim.drops[0].rx <= 8);
});

test('rain stays in scale with the desk in both photos through a minute of impacts', () => {
  const { RaindropSimulator, glass, ROOM_WIDTH } = model(42);
  for (const [photo, diePixels, lite] of [[glass.tall,28,true],[glass.wide,36,false]]) {
    const die = diePixels * ROOM_WIDTH / photo.width;
    const sim = new RaindropSimulator(ROOM_WIDTH, Math.round(ROOM_WIDTH * photo.bottom / photo.width), lite);
    let widest = 0, longest = 0, fastest = 0;
    const sample = [];
    for (let i = 0; i < 1800; i++) {
      sim.advance(1 / 30);
      for (const d of sim.drops) {
        widest = Math.max(widest, 2 * d.rx);
        longest = Math.max(longest, 2 * d.ry);
        fastest = Math.max(fastest, d.vy);
        if (i % 60 === 0) sample.push(2 * d.rx / die);
      }
    }
    sample.sort((a,b) => a-b);
    const median = sample[Math.floor(sample.length / 2)];
    assert.ok(median > .025 && median < .09, 'typical width / die: ' + median);
    assert.ok(widest > .12 * die && widest < .23 * die, 'peak width: ' + widest);
    assert.ok(longest < .32 * die, 'peak length: ' + longest);
    assert.ok(fastest > 80 && fastest < 190, 'speed: ' + fastest);
    assert.ok(sim.trails.some(t => t.rx > 0));
    assert.ok(sim.trails.every(t => !t.rx || t.rx * 2 < .10 * die));
  }
});

test('same motion and wake at 30, 60, 90 and 120 Hz', () => {
  function run(hz) {
    const { RaindropSimulator } = model();
    const sim = new RaindropSimulator(630, 531, true);
    for (let i = 0; i < hz * 10; i++) sim.advance(1 / hz);
    return [sim.time, sim.cursor, sim.drops.map(d => [d.x, d.y, d.vy, d.radius])];
  }
  const at60 = run(60);
  for (const hz of [30,90,120]) assert.deepEqual(run(hz), at60);
});

test('irregular distribution, wet trails, pinned drops and runners coexist after a minute', () => {
  const { RaindropSimulator } = model();
  for (const [w,h,lite] of [[550,464,true],[1440,490,false]]) {
    const sim = new RaindropSimulator(w,h,lite);
    let sliding = 0;
    for (let i = 0; i < 1800; i++) {
      sim.advance(1/30);
      if (i > 1500 && sim.drops.some(d => d.vy > 20)) sliding++;
      assert.ok(sim.drops.length <= sim.limit);
    }
    assert.ok(sliding > 200);
    assert.ok(sim.drops.filter(d => d.vy === 0).length > 100);
    assert.ok(sim.trails.some(t => sim.time - t.born < t.life));
    // One drop per row, periodic columns and equal trail spacing produce
    // a narrow spectral peak. Check both axes at periods of 6–100 CSS px.
    for (const axis of ['x','y']) {
      let peak = 0;
      for (let period = 6; period <= 100; period++) {
        let re = 0, im = 0;
        for (const d of sim.drops) {
          const angle = 2 * Math.PI * d[axis] / period;
          re += Math.cos(angle); im += Math.sin(angle);
        }
        peak = Math.max(peak, Math.hypot(re,im) / sim.drops.length);
      }
      assert.ok(peak < .23, axis + ' periodicity ' + peak);
    }
  }
});
