// Run with: node --test tests/reading-clock.test.cjs
"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const CLOCK_PATH = path.resolve(__dirname, "../tools/reading-clock.js");
const DeepReadClock = require(CLOCK_PATH);

const API_URL = "https://stats.example.test/api/stats";

function flushMicrotasks() {
  return new Promise((resolve) => setImmediate(() => setImmediate(resolve)));
}

function createFakeScheduler(startWallIso = "2026-06-01T10:00:00.000Z") {
  let wallMs = Date.parse(startWallIso);
  let monoMs = 10000;
  let nextId = 1;
  const timers = new Map();

  function setTimeoutFn(fn, delay) {
    const id = nextId++;
    const wait = Math.max(0, Number(delay) || 0);
    timers.set(id, { id, fn, at: monoMs + wait, interval: null });
    return id;
  }

  function clearTimeoutFn(id) {
    timers.delete(id);
  }

  function setIntervalFn(fn, delay) {
    const id = nextId++;
    const step = Math.max(1, Number(delay) || 1);
    timers.set(id, { id, fn, at: monoMs + step, interval: step });
    return id;
  }

  function clearIntervalFn(id) {
    timers.delete(id);
  }

  function nextDue(limitMono) {
    let pick = null;
    for (const t of timers.values()) {
      if (t.at <= limitMono) {
        if (!pick || t.at < pick.at || (t.at === pick.at && t.id < pick.id)) {
          pick = t;
        }
      }
    }
    return pick;
  }

  function advance(ms) {
    const targetMono = monoMs + ms;
    const targetWall = wallMs + ms;
    while (true) {
      const due = nextDue(targetMono);
      if (!due) break;
      if (due.at > monoMs) {
        const step = due.at - monoMs;
        monoMs = due.at;
        wallMs += step;
      }
      if (due.interval !== null) {
        due.at = monoMs + due.interval;
      } else {
        timers.delete(due.id);
      }
      due.fn();
    }
    if (targetMono > monoMs) {
      monoMs = targetMono;
      wallMs = targetWall;
    }
  }

  function jumpWithoutTicks(wallDelta, monoDelta = wallDelta) {
    wallMs += wallDelta;
    monoMs += monoDelta;
  }

  return {
    now: () => wallMs,
    monoNow: () => monoMs,
    setTimeout: setTimeoutFn,
    clearTimeout: clearTimeoutFn,
    setInterval: setIntervalFn,
    clearInterval: clearIntervalFn,
    advance,
    jumpWithoutTicks,
    activeTimerCount: () => timers.size,
  };
}

function createEmitter() {
  const listeners = new Map();
  return {
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      const set = listeners.get(type);
      if (set) set.delete(fn);
    },
    dispatch(type, event = {}) {
      const set = listeners.get(type);
      if (!set) return;
      for (const fn of Array.from(set)) {
        fn(event);
      }
    },
    listenerCount(type) {
      if (type) return listeners.get(type)?.size || 0;
      let total = 0;
      for (const set of listeners.values()) total += set.size;
      return total;
    },
  };
}

function createMemoryStorage(onWrite) {
  const map = new Map();
  return {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      const str = String(v);
      const oldVal = map.has(k) ? map.get(k) : null;
      map.set(k, str);
      if (onWrite) onWrite(k, str, oldVal);
    },
    removeItem(k) {
      const oldVal = map.has(k) ? map.get(k) : null;
      map.delete(k);
      if (onWrite) onWrite(k, null, oldVal);
    },
    clear() {
      map.clear();
      if (onWrite) onWrite(null, null, null);
    },
    _dump: () => Object.fromEntries(map.entries()),
  };
}

function createOrigin(seed = 123456) {
  let state = seed >>> 0;
  const tabs = new Set();
  const channels = new Map();
  let storageWriterTab = null;

  const sharedLocal = createMemoryStorage((key, newValue, oldValue) => {
    for (const tab of tabs) {
      if (tab === storageWriterTab) continue;
      if (tab.storageDisabled) continue;
      tab.win.dispatch("storage", { key, newValue, oldValue });
    }
  });

  function makeLocalStorageProxy(tab) {
    return {
      getItem: (k) => sharedLocal.getItem(k),
      setItem: (k, v) => {
        const prev = storageWriterTab;
        storageWriterTab = tab;
        try {
          sharedLocal.setItem(k, v);
        } finally {
          storageWriterTab = prev;
        }
      },
      removeItem: (k) => {
        const prev = storageWriterTab;
        storageWriterTab = tab;
        try {
          sharedLocal.removeItem(k);
        } finally {
          storageWriterTab = prev;
        }
      },
      clear: () => {
        const prev = storageWriterTab;
        storageWriterTab = tab;
        try {
          sharedLocal.clear();
        } finally {
          storageWriterTab = prev;
        }
      },
    };
  }

  function makeBroadcastChannelCtor() {
    return class FakeBroadcastChannel {
      constructor(name) {
        this.name = name;
        this.onmessage = null;
        this.closed = false;
        if (!channels.has(name)) channels.set(name, new Set());
        channels.get(name).add(this);
      }
      postMessage(data) {
        if (this.closed) return;
        const peers = channels.get(this.name);
        if (!peers) return;
        for (const peer of Array.from(peers)) {
          if (peer === this || peer.closed) continue;
          if (typeof peer.onmessage === "function") {
            peer.onmessage({ data });
          }
        }
      }
      close() {
        this.closed = true;
        const peers = channels.get(this.name);
        if (peers) peers.delete(this);
      }
    };
  }

  const cryptoObj = {
    getRandomValues(arr) {
      for (let i = 0; i < arr.length; i++) {
        state = (Math.imul(1664525, state) + 1013904223) >>> 0;
        arr[i] = (state >>> 24) & 0xff;
      }
      return arr;
    },
  };

  function createTab(scheduler, opts = {}) {
    const win = createEmitter();
    const doc = createEmitter();
    let visible = opts.visible !== undefined ? opts.visible : true;
    let focused = opts.focused !== undefined ? opts.focused : visible;

    Object.defineProperty(doc, "visibilityState", {
      get: () => (visible ? "visible" : "hidden"),
      configurable: true,
    });
    Object.defineProperty(doc, "hidden", {
      get: () => !visible,
      configurable: true,
    });
    doc.hasFocus = () => focused;

    const sessionStorage = opts.sessionStorage || createMemoryStorage();
    const requests = [];
    const beacons = [];
    const statsReceived = [];

    const defaultResponder = (req) =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve({
            ok: true,
            page: req.body.page,
            pageViews: 100 + req.body.seq,
            siteViews: 500 + req.body.seq,
            onlineNow: 3,
          }),
      });

    let responder = opts.responder || defaultResponder;

    const nav = {
      onLine: opts.onLine !== undefined ? opts.onLine : true,
      sendBeacon: opts.sendBeacon
        ? opts.sendBeacon
        : (url, body) => {
            beacons.push({ url, rawBody: body, body: JSON.parse(body) });
            return true;
          },
    };

    const fetchFn = opts.fetch
      ? opts.fetch
      : (url, init) => {
          const parsed = JSON.parse(init.body);
          const entry = { url, init, body: parsed, at: scheduler.monoNow() };
          requests.push(entry);
          return responder(entry);
        };

    const tab = {
      win,
      doc,
      nav,
      sessionStorage,
      requests,
      beacons,
      statsReceived,
      storageDisabled: Boolean(opts.storageDisabled),
      setResponder(fn) {
        responder = fn;
      },
      setVisible(v) {
        visible = v;
        doc.dispatch("visibilitychange");
      },
      setFocused(f) {
        focused = f;
        win.dispatch(f ? "focus" : "blur");
      },
      hidePage(persisted = false) {
        visible = false;
        focused = false;
        win.dispatch("pagehide", { persisted });
      },
      showPage(persisted = false, nextVisible = true, nextFocused = true) {
        visible = nextVisible;
        focused = nextFocused;
        win.dispatch("pageshow", { persisted });
      },
      freeze() {
        doc.dispatch("freeze");
      },
      resume(nextVisible = visible, nextFocused = focused) {
        visible = nextVisible;
        focused = nextFocused;
        doc.dispatch("resume");
      },
      activity(type = "scroll", event = {}) {
        win.dispatch(type, event);
      },
      finish(epKey) {
        win.dispatch("mag-ep-finished", epKey ? { detail: { epKey } } : {});
      },
      setOnline(online) {
        nav.onLine = online;
        if (online) win.dispatch("online");
      },
    };

    tabs.add(tab);

    const env = {
      window: win,
      document: doc,
      navigator: nav,
      crypto: cryptoObj,
      fetch: fetchFn,
      now: scheduler.now,
      monoNow: scheduler.monoNow,
      setTimeout: scheduler.setTimeout,
      clearTimeout: scheduler.clearTimeout,
      setInterval: scheduler.setInterval,
      clearInterval: scheduler.clearInterval,
      BroadcastChannel: opts.noBroadcastChannel
        ? null
        : opts.throwingBroadcastChannel
        ? function BrokenBC() {
            throw new Error("SecurityError");
          }
        : makeBroadcastChannelCtor(),
    };

    if (opts.storageDisabled) {
      Object.defineProperty(win, "localStorage", {
        get() {
          throw new Error("SecurityError: localStorage blocked");
        },
      });
      Object.defineProperty(win, "sessionStorage", {
        get() {
          throw new Error("SecurityError: sessionStorage blocked");
        },
      });
    } else if (opts.localStorageOnlyBlocked) {
      Object.defineProperty(win, "localStorage", {
        get() {
          throw new Error("SecurityError: localStorage blocked");
        },
      });
      env.sessionStorage = sessionStorage;
    } else {
      env.localStorage = makeLocalStorageProxy(tab);
      env.sessionStorage = sessionStorage;
    }

    tab.clock = DeepReadClock.create(env);
    tab.start = (page = "ep01", onStats) =>
      tab.clock.start(
        API_URL,
        page,
        onStats || ((data) => statsReceived.push(data))
      );

    return tab;
  }

  return { sharedLocal, createTab };
}

test("initial visible load sends CORS simple text/plain JSON POST, updates onStats, and confirms mag-stat-hit-<page>", async () => {
  const sched = createFakeScheduler();
  const origin = createOrigin(101);
  const tab = origin.createTab(sched);

  const ctrl = tab.start("ep01");
  assert.equal(tab.requests.length, 1);

  const r1 = tab.requests[0];
  assert.equal(r1.url, API_URL);
  assert.equal(r1.init.method, "POST");
  assert.equal(r1.init.mode, "cors");
  assert.equal(r1.init.credentials, "omit");
  assert.equal(r1.init.cache, "no-store");
  assert.equal(r1.init.keepalive, false);
  assert.match(r1.init.headers["Content-Type"], /^text\/plain/i);
  assert.deepEqual(Object.keys(r1.body).sort(), [
    "active",
    "finish",
    "hit",
    "page",
    "seconds",
    "seq",
    "sid",
    "visit",
  ]);
  assert.equal(r1.body.page, "ep01");
  assert.equal(r1.body.seq, 1);
  assert.equal(r1.body.seconds, 0);
  assert.equal(r1.body.active, true);
  assert.equal(r1.body.hit, true);
  assert.equal(r1.body.finish, false);
  assert.match(r1.body.sid, /^[a-z0-9_-]{8,64}$/);
  assert.match(r1.body.visit, /^[a-z0-9_-]{8,64}$/);
  assert.notEqual(r1.body.sid, r1.body.visit);

  // Before response resolves, hit flag is NOT yet written
  assert.equal(tab.sessionStorage.getItem("mag-stat-hit-ep01"), null);

  await flushMicrotasks();
  assert.equal(tab.sessionStorage.getItem("mag-stat-hit-ep01"), "1");
  assert.equal(tab.statsReceived.length, 1);
  assert.equal(tab.statsReceived[0].pageViews, 101);
  assert.equal(tab.statsReceived[0].onlineNow, 3);

  // 40-second heartbeat
  sched.advance(40000);
  await flushMicrotasks();
  assert.equal(tab.requests.length, 2);
  const r2 = tab.requests[1].body;
  assert.equal(r2.seq, 2);
  assert.equal(r2.seconds, 40);
  assert.equal(r2.active, true);
  assert.equal(r2.hit, false);
  assert.equal(r2.finish, false);
  assert.equal(r2.visit, r1.body.visit);
  assert.equal(r2.sid, r1.body.sid);

  ctrl.stop();
  assert.equal(sched.activeTimerCount(), 0);
});

test("new documents get independent visit IDs while sharing UTC+8 daily-rotating random sid", async () => {
  // 2026-06-01T15:59:50Z == 2026-06-01 23:59:50 UTC+8
  const sched = createFakeScheduler("2026-06-01T15:59:50.000Z");
  const origin = createOrigin(202);

  const tabA = origin.createTab(sched);
  const tabB = origin.createTab(sched);
  const cA = tabA.start("index");
  await flushMicrotasks();
  const cB = tabB.start("dashboard");
  await flushMicrotasks();

  const sidDay1A = tabA.requests[0].body.sid;
  const sidDay1B = tabB.requests[0].body.sid;
  assert.equal(sidDay1A, sidDay1B);
  assert.notEqual(tabA.requests[0].body.visit, tabB.requests[0].body.visit);

  // Advance 5 seconds -> still 23:59:55 UTC+8 (same UTC+8 day)
  sched.advance(5000);
  cB.flush(false);
  await flushMicrotasks();
  assert.equal(tabB.requests[tabB.requests.length - 1].body.sid, sidDay1A);

  // Advance 6 seconds -> 2026-06-02 00:00:01 UTC+8 (new UTC+8 day!)
  sched.advance(6000);
  cB.flush(false);
  await flushMicrotasks();
  const sidDay2B = tabB.requests[tabB.requests.length - 1].body.sid;
  assert.notEqual(sidDay2B, sidDay1A);

  // Another new document on Day 2 immediately shares Day 2 sid
  const tabC = origin.createTab(sched);
  const cC = tabC.start("ep01");
  await flushMicrotasks();
  assert.equal(tabC.requests[0].body.sid, sidDay2B);
  assert.notEqual(tabC.requests[0].body.visit, tabB.requests[0].body.visit);

  cA.stop();
  cB.stop();
  cC.stop();
});

test("hidden tab does not report or count until first visible; backgrounding stops clock without filling gap", async () => {
  const sched = createFakeScheduler();
  const origin = createOrigin(303);
  const tab = origin.createTab(sched, { visible: false, focused: false });

  const ctrl = tab.start("ep02");
  sched.advance(90000);
  assert.equal(tab.requests.length, 0);

  // First time visible
  tab.setFocused(true); // ignored while hidden
  assert.equal(tab.requests.length, 0);
  tab.setVisible(true);
  await flushMicrotasks();

  assert.equal(tab.requests.length, 1);
  assert.equal(tab.requests[0].body.seq, 1);
  assert.equal(tab.requests[0].body.seconds, 0);
  assert.equal(tab.requests[0].body.active, true);
  assert.equal(tab.requests[0].body.hit, true);

  // Read 17s, then hide tab
  sched.advance(17000);
  tab.setVisible(false);
  await flushMicrotasks();

  assert.equal(tab.requests.length, 2);
  assert.equal(tab.requests[1].body.seq, 2);
  assert.equal(tab.requests[1].body.seconds, 17);
  assert.equal(tab.requests[1].body.active, false);
  assert.equal(tab.requests[1].init.keepalive, true);

  // Hidden for 5 minutes -> zero requests, zero seconds added
  sched.advance(300000);
  assert.equal(tab.requests.length, 2);
  assert.equal(ctrl.getState().seconds, 17);

  // Return to tab -> timely resume report, gap NOT filled
  tab.setVisible(true);
  await flushMicrotasks();
  assert.equal(tab.requests.length, 3);
  assert.equal(tab.requests[2].body.seq, 3);
  assert.equal(tab.requests[2].body.seconds, 17);
  assert.equal(tab.requests[2].body.active, true);

  sched.advance(23000);
  tab.setVisible(false);
  await flushMicrotasks();
  assert.equal(tab.requests[3].body.seconds, 40);

  ctrl.stop();
});

test("120s inactivity stops clock cleanly at 120s with single report and resumes without filling idle gap", async () => {
  const sched = createFakeScheduler();
  const origin = createOrigin(404);
  const tab = origin.createTab(sched);

  const ctrl = tab.start("ep03");
  await flushMicrotasks();

  // Advance 120s with zero activity -> reports at 0, 40, 80, and ONE idle report at 120
  sched.advance(120000);
  await flushMicrotasks();

  assert.equal(tab.requests.length, 4);
  assert.deepEqual(
    tab.requests.map((r) => [r.body.seq, r.body.seconds, r.body.active]),
    [
      [1, 0, true],
      [2, 40, true],
      [3, 80, true],
      [4, 120, false],
    ]
  );

  // Stay idle for 180s -> zero reports, seconds stays 120
  sched.advance(180000);
  assert.equal(tab.requests.length, 4);
  assert.equal(ctrl.getState().seconds, 120);

  // User presses key (verify we never inspect key/content via throwing getters!)
  const spyEvent = {};
  Object.defineProperty(spyEvent, "key", {
    get() {
      throw new Error("Must not read key content");
    },
  });
  Object.defineProperty(spyEvent, "code", {
    get() {
      throw new Error("Must not read key code");
    },
  });
  tab.activity("keydown", spyEvent);
  await flushMicrotasks();

  assert.equal(tab.requests.length, 5);
  assert.equal(tab.requests[4].body.seq, 5);
  assert.equal(tab.requests[4].body.seconds, 120);
  assert.equal(tab.requests[4].body.active, true);

  // Activity at +60s extends idle cutoff to +180s (so at +100s still active!)
  sched.advance(60000);
  tab.activity("wheel");
  sched.advance(40000);
  await flushMicrotasks();
  assert.equal(ctrl.getState().active, true);
  assert.equal(ctrl.getState().seconds, 220);

  // 80s later (120s after wheel at +60s) -> idle at 300s
  sched.advance(80000);
  await flushMicrotasks();
  assert.equal(ctrl.getState().active, false);
  assert.equal(ctrl.getState().seconds, 300);
  assert.equal(tab.requests[tab.requests.length - 1].body.active, false);
  assert.equal(tab.requests[tab.requests.length - 1].body.seconds, 300);

  ctrl.stop();
});

test("blur pauses clock, deduplicates blur->hidden->pagehide cascade, and focus resumes without filling gap", async () => {
  const sched = createFakeScheduler();
  const origin = createOrigin(505);
  const tab = origin.createTab(sched);

  const ctrl = tab.start("ep04");
  await flushMicrotasks();

  sched.advance(15000);

  // Rapid browser close/switch cascade: blur -> visibilitychange(hidden) -> pagehide
  tab.setFocused(false);
  tab.setVisible(false);
  tab.hidePage(false);
  await flushMicrotasks();

  // Only ONE deactivation POST (with keepalive: true)
  assert.equal(tab.requests.length, 2);
  assert.equal(tab.requests[1].body.seq, 2);
  assert.equal(tab.requests[1].body.seconds, 15);
  assert.equal(tab.requests[1].body.active, false);
  assert.equal(tab.requests[1].init.keepalive, true);

  // Simulate another tab blurred (still visible) -> stray mousemove must not resume
  const tab2 = origin.createTab(sched);
  const ctrl2 = tab2.start("ep05");
  await flushMicrotasks();
  sched.advance(10000);
  tab2.setFocused(false);
  await flushMicrotasks();
  assert.equal(tab2.requests.length, 2);
  assert.equal(tab2.requests[1].body.seconds, 10);
  assert.equal(tab2.requests[1].body.active, false);

  sched.advance(50000);
  tab2.activity("mousemove");
  sched.advance(10000);
  assert.equal(ctrl2.getState().active, false);
  assert.equal(ctrl2.getState().seconds, 10);

  // Focus returns -> resumes without adding the 60s blurred gap
  tab2.setFocused(true);
  await flushMicrotasks();
  assert.equal(tab2.requests.length, 3);
  assert.equal(tab2.requests[2].body.seq, 3);
  assert.equal(tab2.requests[2].body.seconds, 10);
  assert.equal(tab2.requests[2].body.active, true);

  // Redundant focus/visibilitychange events while already active must not drop sub-second time
  for (let i = 0; i < 10; i++) {
    sched.advance(500);
    tab2.setFocused(true);
    tab2.setVisible(true);
  }
  sched.advance(7000);
  assert.equal(ctrl2.getState().seconds, 22);
  assert.equal(tab2.requests.length, 3);

  ctrl.stop();
  ctrl2.stop();
});

test("BFCache pagehide/pageshow and freeze/resume preserve visit, keep seq/seconds monotonic, and skip gap", async () => {
  const sched = createFakeScheduler();
  const origin = createOrigin(606);
  const tab = origin.createTab(sched);

  const ctrl = tab.start("ep06");
  await flushMicrotasks();
  const visitId = tab.requests[0].body.visit;

  // Initial non-persisted pageshow should not duplicate
  tab.showPage(false, true, true);
  assert.equal(tab.requests.length, 1);

  // Read 25s -> enter BFCache
  sched.advance(25000);
  tab.hidePage(true);
  await flushMicrotasks();
  assert.equal(tab.requests.length, 2);
  assert.equal(tab.requests[1].body.seconds, 25);
  assert.equal(tab.requests[1].body.active, false);
  assert.equal(tab.requests[1].init.keepalive, true);

  // 10 minutes in BFCache
  sched.advance(600000);
  assert.equal(tab.requests.length, 2);

  // Restore from BFCache
  tab.showPage(true, true, true);
  tab.setVisible(true); // even if visibilitychange follows right after, must not duplicate
  await flushMicrotasks();
  assert.equal(tab.requests.length, 3);
  assert.equal(tab.requests[2].body.visit, visitId);
  assert.equal(tab.requests[2].body.seq, 3);
  assert.equal(tab.requests[2].body.seconds, 25);
  assert.equal(tab.requests[2].body.active, true);
  assert.equal(tab.requests[2].body.hit, false);

  // Read 10s -> freeze
  sched.advance(10000);
  tab.freeze();
  await flushMicrotasks();
  assert.equal(tab.requests.length, 4);
  assert.equal(tab.requests[3].body.seq, 4);
  assert.equal(tab.requests[3].body.seconds, 35);
  assert.equal(tab.requests[3].body.active, false);
  assert.equal(tab.requests[3].init.keepalive, true);

  // Frozen for 5 minutes -> resume while hidden does NOT activate
  sched.advance(300000);
  tab.resume(false, false);
  assert.equal(ctrl.getState().active, false);
  assert.equal(tab.requests.length, 4);

  // Visible & focused again -> resumes from 35s
  tab.freeze();
  tab.resume(true, true);
  await flushMicrotasks();
  assert.equal(tab.requests.length, 5);
  assert.equal(tab.requests[4].body.visit, visitId);
  assert.equal(tab.requests[4].body.seq, 5);
  assert.equal(tab.requests[4].body.seconds, 35);
  assert.equal(tab.requests[4].body.active, true);

  // Unannounced short OS suspend (+30s without ticks or freeze event) -> gap discarded, stays active!
  sched.advance(5000); // 40s
  assert.equal(ctrl.getState().seconds, 40);
  sched.jumpWithoutTicks(30000, 30000);
  sched.advance(0); // fires overdue tick immediately after wake
  await flushMicrotasks();
  assert.equal(ctrl.getState().seconds, 40);
  assert.equal(ctrl.getState().active, true);
  // Next normal 1s after wake counts cleanly (+1s -> 41s, not 71s)
  sched.advance(1000);
  assert.equal(ctrl.getState().seconds, 41);

  // Unannounced long OS suspend (+300s without ticks or freeze event) -> gap discarded AND enters idle!
  sched.jumpWithoutTicks(300000, 300000);
  sched.advance(0);
  await flushMicrotasks();
  assert.equal(ctrl.getState().seconds, 41);
  assert.equal(ctrl.getState().active, false);

  // Backward clock jump never decreases seconds
  tab.activity("pointerdown");
  await flushMicrotasks();
  sched.jumpWithoutTicks(-50000, -50000);
  sched.advance(1000);
  assert.equal(ctrl.getState().seconds, 41);

  ctrl.stop();
});

test("visible unfocused start reports hit with active=false and starts counting on focus; idle-to-pagehide upgrades keepalive if in-flight", async () => {
  const sched = createFakeScheduler();
  const origin = createOrigin(607);

  // Visible but unfocused start
  const tab = origin.createTab(sched, { visible: true, focused: false });
  const ctrl = tab.start("dashboard");
  await flushMicrotasks();
  assert.equal(tab.requests.length, 1);
  assert.equal(tab.requests[0].body.active, false);
  assert.equal(tab.requests[0].body.hit, true);
  assert.equal(tab.requests[0].body.seconds, 0);

  sched.advance(20000);
  assert.equal(ctrl.getState().seconds, 0);

  tab.setFocused(true);
  await flushMicrotasks();
  assert.equal(tab.requests.length, 2);
  assert.equal(tab.requests[1].body.active, true);
  assert.equal(tab.requests[1].body.hit, false);
  assert.equal(tab.requests[1].body.seconds, 0);
  ctrl.stop();

  // Idle request still in-flight without keepalive -> pagehide upgrades to keepalive=true
  let idlePending = null;
  const tab2 = origin.createTab(sched, {
    responder: (req) => {
      if (req.body.active === false && req.init.keepalive === false) {
        return new Promise((resolve) => {
          idlePending = resolve;
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ ok: true, pageViews: 1, siteViews: 1, onlineNow: 1 }),
      });
    },
  });
  const ctrl2 = tab2.start("ep16");
  await flushMicrotasks();
  sched.advance(120000); // fires idle (keepalive: false, stays in flight)
  assert.ok(idlePending);
  const beforeHide = tab2.requests.length;
  assert.equal(tab2.requests[beforeHide - 1].init.keepalive, false);

  tab2.hidePage(false);
  assert.equal(tab2.requests.length, beforeHide + 1);
  assert.equal(tab2.requests[beforeHide].init.keepalive, true);
  assert.equal(tab2.requests[beforeHide].body.seconds, 120);
  assert.equal(tab2.requests[beforeHide].body.active, false);
  ctrl2.stop();
});

test("yielded tab past 120s idle does not auto-resume when other tab releases; QuotaExceededError keeps daily sid stable", async () => {
  const sched = createFakeScheduler();
  const origin = createOrigin(810);

  const tabA = origin.createTab(sched);
  const tabB = origin.createTab(sched);
  const cA = tabA.start("ep01");
  await flushMicrotasks();
  sched.advance(10000);

  const cB = tabB.start("ep02");
  await flushMicrotasks();
  assert.equal(cA.getState().active, false);

  // Keep Tab B alive via activity for 130s (Tab A untouched since t=0 -> >120s)
  sched.advance(70000);
  tabB.activity("scroll");
  sched.advance(60000);
  tabB.hidePage(false);
  await flushMicrotasks();

  // Tab A was untouched for 140s -> must NOT spuriously resume!
  assert.equal(cA.getState().active, false);
  assert.equal(cA.getState().seconds, 10);

  // Explicit user click in Tab A resumes cleanly from 10s
  tabA.activity("pointerdown");
  await flushMicrotasks();
  assert.equal(cA.getState().active, true);
  assert.equal(cA.getState().seconds, 10);
  cA.stop();
  cB.stop();

  // QuotaExceededError on setItem (getItem works, setItem throws)
  const quotaStore = {
    getItem: () => null,
    setItem: () => {
      throw new Error("QuotaExceededError");
    },
    removeItem: () => {},
  };
  const win = createEmitter();
  const doc = createEmitter();
  doc.visibilityState = "visible";
  doc.hasFocus = () => true;
  const reqs = [];
  const clock = DeepReadClock.create({
    window: win,
    document: doc,
    navigator: { onLine: true },
    localStorage: quotaStore,
    sessionStorage: quotaStore,
    BroadcastChannel: null,
    now: sched.now,
    monoNow: sched.monoNow,
    setTimeout: sched.setTimeout,
    clearTimeout: sched.clearTimeout,
    setInterval: sched.setInterval,
    clearInterval: sched.clearInterval,
    fetch: (url, init) => {
      reqs.push(JSON.parse(init.body));
      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ ok: true, pageViews: 1, siteViews: 1, onlineNow: 1 }),
      });
    },
  });
  const cQ = clock.start(API_URL, "vol2:ep01");
  await flushMicrotasks();
  sched.advance(40000);
  await flushMicrotasks();
  assert.equal(reqs.length, 2);
  assert.equal(reqs[0].page, "vol2:ep01");
  assert.equal(reqs[0].sid, reqs[1].sid);
  assert.equal(reqs[0].hit, true);
  assert.equal(reqs[1].hit, false);
  cQ.stop();
});

test("hit and mag-ep-finished are once per session, retry idempotently until confirmed, and same visit keeps incrementing after finish", async () => {
  const sched = createFakeScheduler();
  const origin = createOrigin(707);

  let failRequests = true;
  const tab = origin.createTab(sched, {
    responder: (req) => {
      if (failRequests) {
        return Promise.resolve({ ok: false, status: 503, json: () => Promise.resolve({ ok: false }) });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ ok: true, pageViews: 50, siteViews: 500, onlineNow: 2 }),
      });
    },
  });

  const ctrl = tab.start("ep07");
  await flushMicrotasks();
  assert.equal(tab.requests[0].body.hit, true);
  assert.equal(tab.sessionStorage.getItem("mag-stat-hit-ep07"), null);
  assert.equal(tab.statsReceived.length, 0);

  // User reaches 88% completion while server is still returning 503
  sched.advance(12000);
  tab.finish("ep07");
  await flushMicrotasks();
  assert.equal(tab.requests.length, 2);
  assert.equal(tab.requests[1].body.seq, 2);
  assert.equal(tab.requests[1].body.visit, tab.requests[0].body.visit);
  assert.equal(tab.requests[1].body.seconds, 12);
  assert.equal(tab.requests[1].body.hit, true);
  assert.equal(tab.requests[1].body.finish, true);
  assert.equal(tab.sessionStorage.getItem("mag-stat-hit-ep07"), null);
  assert.equal(tab.sessionStorage.getItem("mag-stat-fin-ep07"), null);

  // Server recovers; next heartbeat retries BOTH unconfirmed hit and finish idempotently on same visit
  failRequests = false;
  sched.advance(40000);
  await flushMicrotasks();
  assert.equal(tab.requests.length, 3);
  assert.equal(tab.requests[2].body.seq, 3);
  assert.equal(tab.requests[2].body.visit, tab.requests[0].body.visit);
  assert.equal(tab.requests[2].body.seconds, 52);
  assert.equal(tab.requests[2].body.hit, true);
  assert.equal(tab.requests[2].body.finish, true);
  assert.equal(tab.sessionStorage.getItem("mag-stat-hit-ep07"), "1");
  assert.equal(tab.sessionStorage.getItem("mag-stat-fin-ep07"), "1");
  assert.equal(tab.statsReceived.length, 1);

  // Duplicate finish event is ignored; same visit keeps incrementing seconds and seq!
  tab.finish("ep07");
  assert.equal(tab.requests.length, 3);

  sched.advance(40000);
  await flushMicrotasks();
  assert.equal(tab.requests.length, 4);
  assert.equal(tab.requests[3].body.seq, 4);
  assert.equal(tab.requests[3].body.seconds, 92);
  assert.equal(tab.requests[3].body.hit, false);
  assert.equal(tab.requests[3].body.finish, false);

  // New document in the SAME sessionStorage sees existing hit & finish flags
  const tabReload = origin.createTab(sched, { sessionStorage: tab.sessionStorage });
  const ctrl2 = tabReload.start("ep07");
  await flushMicrotasks();
  assert.equal(tabReload.requests[0].body.hit, false);
  assert.equal(tabReload.requests[0].body.finish, false);
  tabReload.finish("ep07");
  assert.equal(tabReload.requests.length, 1);

  ctrl.stop();
  ctrl2.stop();
});

test("multi-tab locking prevents double counting, respects background tabs, and recovers from tab crash", async () => {
  const sched = createFakeScheduler();
  const origin = createOrigin(808);

  const tabA = origin.createTab(sched);
  const cA = tabA.start("ep01");
  await flushMicrotasks();

  // Tab A counts 10s
  sched.advance(10000);
  assert.equal(cA.getState().seconds, 10);

  // Background Tab C opens hidden -> must NOT disturb Tab A
  const tabC = origin.createTab(sched, { visible: false, focused: false });
  const cC = tabC.start("ep03");
  sched.advance(5000);
  assert.equal(cA.getState().seconds, 15);
  assert.equal(tabC.requests.length, 0);

  // Visible, focused Tab B opens -> claims lock, Tab A yields immediately at 15s
  const tabB = origin.createTab(sched);
  const cB = tabB.start("ep02");
  await flushMicrotasks();
  assert.equal(cA.getState().active, false);
  assert.equal(cA.getState().seconds, 15);
  assert.equal(cB.getState().active, true);
  assert.equal(tabA.requests[tabA.requests.length - 1].body.active, false);
  assert.equal(tabA.requests[tabA.requests.length - 1].body.seconds, 15);

  // Advance 20s -> ONLY Tab B counts!
  sched.advance(20000);
  assert.equal(cA.getState().seconds, 15);
  assert.equal(cB.getState().seconds, 20);

  // Tab B closes -> releases lock -> Tab A reclaims and resumes from 15s without gap!
  tabB.hidePage(false);
  await flushMicrotasks();
  assert.equal(cB.getState().active, false);
  assert.equal(cA.getState().active, true);
  assert.equal(cA.getState().seconds, 15);

  sched.advance(10000);
  assert.equal(cA.getState().seconds, 25);
  // Total wall time counted across both tabs: 25 + 20 = 45s for 45s elapsed!
  assert.equal(cA.getState().seconds + cB.getState().seconds, 45);

  // Simulate Tab D taking lock and crashing (no release event!) -> lease expires after 15s -> Tab A takes over
  const tabD = origin.createTab(sched);
  const cD = tabD.start("ep04");
  await flushMicrotasks();
  assert.equal(cA.getState().active, false);
  assert.equal(cD.getState().active, true);
  sched.advance(2000);
  // Simulate crash: silently kill Tab D timers without calling pagehide or releaseLock
  // (we manually freeze Tab D's lock by stopping its internal renew via overwriting localStorage to expired-soon or stopping with lock preserved)
  const crashedLock = origin.sharedLocal.getItem("mag-stat-clock-lock");
  cD.stop();
  // Put Tab D's lock back as if Tab D crashed abruptly before cleanup
  origin.sharedLocal.setItem("mag-stat-clock-lock", crashedLock);
  tabA.setFocused(true); // Tab A still locally eligible
  // Force yield back to waiting on crashed lock
  const tabE = origin.createTab(sched, { visible: true, focused: true });
  cA.stop();
  const cE = tabE.start("ep05");
  // Now simulate Tab F crashing while holding lock and Tab E waiting via storage event
  origin.sharedLocal.setItem("mag-stat-clock-lock", "vcrashed123456|" + (sched.now() + 15000));
  tabE.win.dispatch("storage", {
    key: "mag-stat-clock-lock",
    newValue: "vcrashed123456|" + (sched.now() + 15000),
  });
  await flushMicrotasks();
  assert.equal(cE.getState().active, false);

  // After 15.1s lease TTL expires, Tab E automatically reclaims without gap
  sched.advance(15100);
  await flushMicrotasks();
  assert.equal(cE.getState().active, true);
  assert.equal(cE.getState().seconds, 0);

  sched.advance(4000);
  assert.equal(cE.getState().seconds, 4);

  cC.stop();
  cE.stop();
});

test("multi-tab deduplication still works via BroadcastChannel when localStorage is blocked", async () => {
  const sched = createFakeScheduler();
  const origin = createOrigin(809);

  const tabA = origin.createTab(sched, { localStorageOnlyBlocked: true });
  const tabB = origin.createTab(sched, { localStorageOnlyBlocked: true });

  const cA = tabA.start("ep01");
  await flushMicrotasks();
  sched.advance(8000);
  assert.equal(cA.getState().seconds, 8);

  const cB = tabB.start("ep02");
  await flushMicrotasks();
  assert.equal(cA.getState().active, false);
  assert.equal(cB.getState().active, true);

  sched.advance(12000);
  assert.equal(cA.getState().seconds, 8);
  assert.equal(cB.getState().seconds, 12);

  tabB.hidePage(false);
  await flushMicrotasks();
  assert.equal(cA.getState().active, true);
  sched.advance(5000);
  assert.equal(cA.getState().seconds, 13);

  cA.stop();
  cB.stop();
});

test("disabled localStorage, sessionStorage, and BroadcastChannel degrade cleanly without throwing", async () => {
  const sched = createFakeScheduler("2026-06-01T15:59:50.000Z");
  const origin = createOrigin(909);

  const tab = origin.createTab(sched, {
    storageDisabled: true,
    throwingBroadcastChannel: true,
  });

  const ctrl = tab.start("ep08");
  await flushMicrotasks();

  assert.equal(tab.requests.length, 1);
  const sid1 = tab.requests[0].body.sid;
  assert.equal(tab.requests[0].body.hit, true);

  // Within same day, in-memory sid stays stable and hitConfirmed stays true
  sched.advance(5000);
  ctrl.flush(false);
  await flushMicrotasks();
  assert.equal(tab.requests[1].body.sid, sid1);
  assert.equal(tab.requests[1].body.hit, false);

  // Finish event tracked in memory even without sessionStorage
  tab.finish("ep08");
  await flushMicrotasks();
  assert.equal(tab.requests[2].body.finish, true);
  tab.finish("ep08");
  assert.equal(tab.requests.length, 3);

  // Cross UTC+8 midnight -> in-memory sid rotates!
  sched.advance(10000);
  ctrl.flush(false);
  await flushMicrotasks();
  assert.notEqual(tab.requests[3].body.sid, sid1);
  assert.equal(tab.requests[3].body.finish, false);

  ctrl.stop();
});

test("offline skips doomed fetches while still counting locally, and online event flushes accumulated time and flags", async () => {
  const sched = createFakeScheduler();
  const origin = createOrigin(1010);

  const tab = origin.createTab(sched, { onLine: false });
  const ctrl = tab.start("ep09");
  await flushMicrotasks();

  // Offline on load -> no fetch sent yet, but clock keeps ticking!
  assert.equal(tab.requests.length, 0);
  sched.advance(45000);
  tab.finish("ep09");
  sched.advance(15000);
  assert.equal(tab.requests.length, 0);
  assert.equal(ctrl.getState().seconds, 60);

  // Back online -> immediately flushes seq=1 with 60s, hit=true, finish=true!
  tab.setOnline(true);
  await flushMicrotasks();
  assert.equal(tab.requests.length, 1);
  assert.equal(tab.requests[0].body.seq, 1);
  assert.equal(tab.requests[0].body.seconds, 60);
  assert.equal(tab.requests[0].body.active, true);
  assert.equal(tab.requests[0].body.hit, true);
  assert.equal(tab.requests[0].body.finish, true);

  // Subsequent spurious online event when everything is already confirmed does not spam
  tab.setOnline(true);
  assert.equal(tab.requests.length, 1);

  ctrl.stop();
});

test("network rejection is caught cleanly and retried on online/next heartbeat", async () => {
  const sched = createFakeScheduler();
  const origin = createOrigin(1011);

  let rejectFetch = true;
  const tab = origin.createTab(sched, {
    responder: () => {
      if (rejectFetch) return Promise.reject(new Error("ECONNRESET"));
      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ ok: true, pageViews: 12, siteViews: 34, onlineNow: 1 }),
      });
    },
  });

  const ctrl = tab.start("ep10");
  await flushMicrotasks();
  assert.equal(tab.requests.length, 1);
  assert.equal(tab.statsReceived.length, 0);
  assert.equal(tab.sessionStorage.getItem("mag-stat-hit-ep10"), null);

  rejectFetch = false;
  sched.advance(10000);
  tab.setOnline(true);
  await flushMicrotasks();
  assert.equal(tab.requests.length, 2);
  assert.equal(tab.requests[1].body.seq, 2);
  assert.equal(tab.requests[1].body.seconds, 10);
  assert.equal(tab.requests[1].body.hit, true);
  assert.equal(tab.statsReceived.length, 1);
  assert.equal(tab.sessionStorage.getItem("mag-stat-hit-ep10"), "1");

  ctrl.stop();
});

test("out-of-order responses never overwrite newer onStats, while late ok still confirms hit", async () => {
  const sched = createFakeScheduler();
  const origin = createOrigin(1111);

  const pending = [];
  const tab = origin.createTab(sched, {
    responder: (req) =>
      new Promise((resolve) => {
        pending.push({ req, resolve });
      }),
  });

  const ctrl = tab.start("ep11");
  assert.equal(pending.length, 1); // seq 1 (hit: true)

  sched.advance(10000);
  ctrl.flush(false);
  assert.equal(pending.length, 2); // seq 2 (still hit: true since seq 1 unconfirmed)
  assert.equal(pending[1].req.body.seq, 2);
  assert.equal(pending[1].req.body.hit, true);

  // Resolve seq 2 FIRST
  pending[1].resolve({
    ok: true,
    status: 200,
    json: () => Promise.resolve({ ok: true, pageViews: 202, siteViews: 902, onlineNow: 9 }),
  });
  await flushMicrotasks();
  assert.equal(tab.statsReceived.length, 1);
  assert.equal(tab.statsReceived[0].pageViews, 202);
  assert.equal(tab.statsReceived[0].onlineNow, 9);

  // Resolve seq 1 LATE -> must NOT call onStats with stale 201!
  pending[0].resolve({
    ok: true,
    status: 200,
    json: () => Promise.resolve({ ok: true, pageViews: 201, siteViews: 901, onlineNow: 4 }),
  });
  await flushMicrotasks();
  assert.equal(tab.statsReceived.length, 1);
  assert.equal(tab.statsReceived[0].pageViews, 202);

  // Test late ok on seq 1 confirming hit when seq 2 failed
  const pending2 = [];
  const tab2 = origin.createTab(sched, {
    responder: (req) =>
      new Promise((resolve) => {
        pending2.push({ req, resolve });
      }),
  });
  const ctrl2 = tab2.start("ep12");
  sched.advance(5000);
  ctrl2.flush(false);
  // seq 2 fails
  pending2[1].resolve({ ok: false, status: 500, json: () => Promise.resolve({ ok: false }) });
  await flushMicrotasks();
  assert.equal(tab2.sessionStorage.getItem("mag-stat-hit-ep12"), null);
  // seq 1 arrives late with ok: true -> confirms hit, yet online retry still syncs seq 2's 5s!
  pending2[0].resolve({
    ok: true,
    status: 200,
    json: () => Promise.resolve({ ok: true, pageViews: 10, siteViews: 20, onlineNow: 1 }),
  });
  await flushMicrotasks();
  assert.equal(tab2.sessionStorage.getItem("mag-stat-hit-ep12"), "1");
  tab2.setOnline(true);
  await flushMicrotasks();
  assert.equal(tab2.requests.length, 3);
  assert.equal(tab2.requests[2].body.seq, 3);
  assert.equal(tab2.requests[2].body.seconds, 5);
  assert.equal(tab2.requests[2].body.hit, false);

  ctrl.stop();
  ctrl2.stop();
});

test("defensive guards: empty apiUrl, throwing onStats, duplicate start, sendBeacon fallback, and browser window global", async () => {
  const sched = createFakeScheduler();
  const origin = createOrigin(1212);

  // Empty apiUrl -> no-op
  const tab = origin.createTab(sched);
  const noopCtrl = tab.clock.start("", "ep01");
  assert.equal(tab.requests.length, 0);
  assert.equal(noopCtrl.getState(), null);
  noopCtrl.stop();

  // Throwing onStats must not break future ticks
  const c1 = tab.start("ep13", () => {
    throw new Error("UI bug");
  });
  await flushMicrotasks();
  sched.advance(40000);
  await flushMicrotasks();
  assert.equal(tab.requests.length, 2);
  assert.equal(tab.requests[1].body.seconds, 40);

  // Duplicate start on same window replaces previous instance cleanly
  const c2 = tab.start("ep14");
  assert.equal(c1.getState().stopped, true);
  await flushMicrotasks();
  sched.advance(40000);
  await flushMicrotasks();
  // Only ep14 should have ticked, not ep13
  const ep13Reqs = tab.requests.filter((r) => r.body.page === "ep13");
  const ep14Reqs = tab.requests.filter((r) => r.body.page === "ep14");
  assert.equal(ep13Reqs.length, 2);
  assert.equal(ep14Reqs.length, 2);
  c2.stop();
  assert.equal(tab.win.listenerCount(), 0);
  assert.equal(tab.doc.listenerCount(), 0);

  // sendBeacon fallback when fetch throws synchronously on leave
  const tabBeacon = origin.createTab(sched, {
    fetch: () => {
      throw new Error("unload fetch blocked");
    },
  });
  const cB = tabBeacon.start("ep15");
  sched.advance(7000);
  tabBeacon.hidePage(false);
  assert.equal(tabBeacon.beacons.length, 1);
  assert.equal(tabBeacon.beacons[0].url, API_URL);
  assert.equal(tabBeacon.beacons[0].body.page, "ep15");
  assert.equal(tabBeacon.beacons[0].body.seconds, 7);
  assert.equal(tabBeacon.beacons[0].body.active, false);
  cB.stop();

  // Classic browser <script> execution attaches window.DeepReadClock.start
  const src = fs.readFileSync(CLOCK_PATH, "utf8");
  const win = createEmitter();
  const doc = createEmitter();
  doc.visibilityState = "visible";
  doc.hidden = false;
  doc.hasFocus = () => true;
  const vmRequests = [];
  const sandbox = {
    window: win,
    document: doc,
    navigator: { onLine: true },
    Date,
    Math,
    JSON,
    Number,
    String,
    Boolean,
    Uint8Array,
    isFinite,
    setTimeout: sched.setTimeout,
    clearTimeout: sched.clearTimeout,
    setInterval: sched.setInterval,
    clearInterval: sched.clearInterval,
    fetch: (url, init) => {
      vmRequests.push({ url, init, body: JSON.parse(init.body) });
      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ ok: true, pageViews: 7, siteViews: 77, onlineNow: 1 }),
      });
    },
  };
  win.document = doc;
  win.navigator = sandbox.navigator;
  win.fetch = sandbox.fetch;
  win.localStorage = createMemoryStorage();
  win.sessionStorage = createMemoryStorage();
  vm.runInNewContext(src, sandbox);

  assert.equal(typeof win.DeepReadClock.start, "function");
  const vmStats = [];
  const vmCtrl = win.DeepReadClock.start(API_URL, "bookshelf", (d) => vmStats.push(d));
  await flushMicrotasks();
  assert.equal(vmRequests.length, 1);
  assert.equal(vmRequests[0].body.page, "bookshelf");
  assert.equal(vmStats.length, 1);
  assert.equal(vmStats[0].pageViews, 7);
  vmCtrl.stop();
});
