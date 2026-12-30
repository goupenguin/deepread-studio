(function (scope) {
  "use strict";

  var REPORT_MS = 40000;
  var IDLE_MS = 120000;
  var TICK_MS = 1000;
  var MAX_GAP_MS = 15000;
  var LOCK_TTL_MS = 15000;
  var LOCK_RENEW_MS = 5000;
  var UTC8_MS = 8 * 3600 * 1000;

  var SID_KEY = "mag-stat-sid-day";
  var LOCK_KEY = "mag-stat-clock-lock";
  var CHANNEL_NAME = "deepread-clock-v1";
  var HIT_PREFIX = "mag-stat-hit-";
  var FIN_PREFIX = "mag-stat-fin-";
  var ACTIVITY_EVENTS = ["pointerdown", "mousedown", "mousemove", "wheel", "scroll", "keydown", "touchstart"];

  function noop() {}

  function utc8Day(ms) {
    return new Date(ms + UTC8_MS).toISOString().slice(0, 10);
  }

  function isValidId(val) {
    return typeof val === "string" && /^[a-z0-9_-]{6,64}$/.test(val);
  }

  function randomId(prefix, cryptoObj) {
    var out = prefix;
    if (cryptoObj && typeof cryptoObj.getRandomValues === "function") {
      try {
        var bytes = new Uint8Array(12);
        cryptoObj.getRandomValues(bytes);
        for (var i = 0; i < bytes.length; i++) {
          var h = bytes[i].toString(16);
          out += h.length === 1 ? "0" + h : h;
        }
        return out;
      } catch (e) {}
    }
    while (out.length < prefix.length + 20) out += Math.random().toString(36).slice(2) || "0";
    return out.slice(0, prefix.length + 20);
  }

  function parseLock(raw) {
    if (typeof raw !== "string") return null;
    var sep = raw.indexOf("|");
    if (sep <= 0) return null;
    var owner = raw.slice(0, sep);
    var exp = Number(raw.slice(sep + 1));
    return isValidId(owner) && isFinite(exp) ? { owner: owner, expiresAt: exp } : null;
  }

  function createClock(env) {
    var cfg = env || {};
    var win = "window" in cfg ? cfg.window : scope;
    var doc = "document" in cfg ? cfg.document : (win && win.document) || null;
    var nav = "navigator" in cfg ? cfg.navigator : (win && win.navigator) || null;
    var perf = "performance" in cfg ? cfg.performance : (win && win.performance) || null;
    var cryptoObj = "crypto" in cfg ? cfg.crypto : (win && win.crypto) || null;
    var fetchFn = "fetch" in cfg
      ? cfg.fetch
      : (win && typeof win.fetch === "function" ? function (u, o) { return win.fetch(u, o); } : null);
    var ChannelCtor = "BroadcastChannel" in cfg
      ? cfg.BroadcastChannel
      : (win && typeof win.BroadcastChannel === "function" ? win.BroadcastChannel : null);

    var wallNow = typeof cfg.now === "function" ? cfg.now : function () { return Date.now(); };
    var monoNow = typeof cfg.monoNow === "function"
      ? cfg.monoNow
      : (typeof cfg.now === "function"
        ? cfg.now
        : (perf && typeof perf.now === "function" ? function () { return perf.now(); } : wallNow));

    var setTimer = typeof cfg.setTimeout === "function" ? cfg.setTimeout : function (f, ms) { return setTimeout(f, ms); };
    var clearTimer = typeof cfg.clearTimeout === "function" ? cfg.clearTimeout : function (id) { clearTimeout(id); };
    var setInt = typeof cfg.setInterval === "function" ? cfg.setInterval : function (f, ms) { return setInterval(f, ms); };
    var clearInt = typeof cfg.clearInterval === "function" ? cfg.clearInterval : function (id) { clearInterval(id); };

    function getStore(name) {
      if (name in cfg) return cfg[name];
      try { return win ? win[name] || null : null; } catch (e) { return null; }
    }
    function safeGet(name, key) {
      try {
        var s = getStore(name);
        return s && typeof s.getItem === "function" ? s.getItem(key) : null;
      } catch (e) { return null; }
    }
    function safeSet(name, key, val) {
      try {
        var s = getStore(name);
        if (s && typeof s.setItem === "function") { s.setItem(key, val); return true; }
      } catch (e) {}
      return false;
    }
    function safeRemove(name, key) {
      try {
        var s = getStore(name);
        if (s && typeof s.removeItem === "function") { s.removeItem(key); return true; }
      } catch (e) {}
      return false;
    }

    var activeInstance = null;

    function start(apiUrl, page, onStats, onElapsed) {
      if (activeInstance) {
        activeInstance.stop();
        activeInstance = null;
      }
      var endpoint = typeof apiUrl === "string" ? apiUrl.trim() : "";
      // Local previews must not appear as visitors on the published site.
      var localOnly = win && win.location && win.location.origin !== "https://goupenguin.github.io"
          && endpoint.indexOf("https://deepread-stats.freshfeed.workers.dev/") === 0;
      if (!endpoint || (localOnly && typeof onElapsed !== "function")) {
        return { stop: noop, flush: noop, getState: function () { return null; } };
      }

      var pageKey = String(page == null ? "index" : page).trim() || "index";
      var visit = randomId("v", cryptoObj);
      var hitKey = HIT_PREFIX + pageKey;
      var finKey = FIN_PREFIX + pageKey;

      var hitConfirmed = safeGet("sessionStorage", hitKey) === "1";
      var finConfirmed = safeGet("sessionStorage", finKey) === "1";
      var finPending = false;

      var seq = 0;
      var accumulatedMs = 0;
      var maxSeconds = 0;
      var active = false;
      var stopped = false;
      var hasBeenVisible = false;
      var focused = getHasFocus();
      var frozen = false;
      var pageHidden = false;
      var idle = false;
      var hasLock = false;
      var remoteLock = null;

      var lastTickAt = monoNow();
      var lastActivityAt = lastTickAt;
      var lastLockRenewAt = 0;
      var lastConfirmedSeq = 0;
      var lastAttempt = null;
      var needsOnlineSync = false;
      var memSidDay = "";
      var memSid = "";

      var tickTimer = null;
      var reportTimer = null;
      var idleTimer = null;
      var lockWaitTimer = null;
      var channel = null;
      var bindings = [];

      function isVisible() {
        if (!doc) return true;
        return typeof doc.visibilityState === "string" ? doc.visibilityState === "visible" : !doc.hidden;
      }

      function getHasFocus() {
        if (doc && typeof doc.hasFocus === "function") {
          try { return Boolean(doc.hasFocus()); } catch (e) {}
        }
        return true;
      }

      function isLocallyEligible() {
        if (stopped || !isVisible() || !focused || frozen || pageHidden || idle) return false;
        if (monoNow() - lastActivityAt >= IDLE_MS) {
          idle = true;
          return false;
        }
        return true;
      }

      function getSeconds() {
        var s = Math.floor(accumulatedMs / 1000);
        if (s > maxSeconds) maxSeconds = s;
        return maxSeconds;
      }

      function readDaySid(storeName, day) {
        var raw = safeGet(storeName, SID_KEY);
        if (!raw) return "";
        var sep = raw.indexOf("|");
        if (sep <= 0 || raw.slice(0, sep) !== day) return "";
        var sid = raw.slice(sep + 1);
        return isValidId(sid) ? sid : "";
      }

      function getSid(nowMs) {
        var day = utc8Day(nowMs);
        var sid = readDaySid("localStorage", day);
        if (sid) {
          memSidDay = day;
          memSid = sid;
          return sid;
        }
        if (memSidDay === day && isValidId(memSid)) {
          safeSet("localStorage", SID_KEY, day + "|" + memSid);
          return memSid;
        }
        sid = readDaySid("sessionStorage", day);
        if (sid) {
          memSidDay = day;
          memSid = sid;
          return sid;
        }
        var fresh = randomId("s", cryptoObj);
        memSidDay = day;
        memSid = fresh;
        if (!safeSet("localStorage", SID_KEY, day + "|" + fresh)) {
          safeSet("sessionStorage", SID_KEY, day + "|" + fresh);
        }
        return fresh;
      }

      function postChannel(msg) {
        if (!channel) return;
        try { channel.postMessage(msg); } catch (e) {}
      }

      function readOtherLock(nowWall) {
        var stored = parseLock(safeGet("localStorage", LOCK_KEY));
        if (stored && stored.owner !== visit && stored.expiresAt > nowWall) return stored;
        if (remoteLock && remoteLock.owner !== visit && remoteLock.expiresAt > nowWall) return remoteLock;
        return null;
      }

      function clearLockWait() {
        if (lockWaitTimer !== null) { clearTimer(lockWaitTimer); lockWaitTimer = null; }
      }

      function scheduleLockWait(expiresAt) {
        clearLockWait();
        if (!isLocallyEligible() || hasLock) return;
        var wait = Math.max(250, expiresAt - wallNow() + 50);
        lockWaitTimer = setTimer(function () {
          lockWaitTimer = null;
          if (isLocallyEligible() && !hasLock && claimLock(false)) activate(false);
        }, wait);
      }

      function writeLock(nowWall, nowMono) {
        var exp = nowWall + LOCK_TTL_MS;
        safeSet("localStorage", LOCK_KEY, visit + "|" + exp);
        postChannel({ type: "claim", owner: visit, expiresAt: exp });
        lastLockRenewAt = nowMono;
      }

      function claimLock(force) {
        var nowWall = wallNow();
        if (!force) {
          var other = readOtherLock(nowWall);
          if (other) {
            hasLock = false;
            scheduleLockWait(other.expiresAt);
            return false;
          }
        }
        clearLockWait();
        remoteLock = null;
        writeLock(nowWall, monoNow());
        hasLock = true;
        return true;
      }

      function releaseLock() {
        clearLockWait();
        var wasOwner = hasLock;
        hasLock = false;
        var stored = parseLock(safeGet("localStorage", LOCK_KEY));
        if (stored && stored.owner === visit) safeRemove("localStorage", LOCK_KEY);
        if (wasOwner) postChannel({ type: "release", owner: visit });
      }

      function clearActiveTimers() {
        if (tickTimer !== null) { clearInt(tickTimer); tickTimer = null; }
        if (reportTimer !== null) { clearTimer(reportTimer); reportTimer = null; }
        if (idleTimer !== null) { clearTimer(idleTimer); idleTimer = null; }
      }

      function scheduleReport() {
        if (reportTimer !== null) { clearTimer(reportTimer); reportTimer = null; }
        if (!active || stopped) return;
        reportTimer = setTimer(function () {
          reportTimer = null;
          if (!active || stopped) return;
          if (settle(monoNow())) { enterIdle(); return; }
          if (!checkLockStillHeld()) return;
          sendReport(false, true);
        }, REPORT_MS);
      }

      function scheduleIdle() {
        if (idleTimer !== null) { clearTimer(idleTimer); idleTimer = null; }
        if (!active || stopped) return;
        var rem = (lastActivityAt + IDLE_MS) - monoNow();
        if (rem <= 0) { settle(monoNow()); enterIdle(); return; }
        idleTimer = setTimer(function () {
          idleTimer = null;
          if (!active || stopped) return;
          var now = monoNow();
          if ((lastActivityAt + IDLE_MS) - now > 0) { scheduleIdle(); return; }
          settle(now);
          enterIdle();
        }, rem);
      }

      function startActiveTimers() {
        clearActiveTimers();
        if (!active || stopped) return;
        tickTimer = setInt(onTick, TICK_MS);
        scheduleIdle();
        scheduleReport();
      }

      function settle(now) {
        if (!active) return false;
        var rawDelta = now - lastTickAt;
        if (rawDelta <= 0) {
          lastTickAt = now;
          if (now < lastActivityAt) lastActivityAt = now;
        } else if (rawDelta > MAX_GAP_MS) {
          lastTickAt = now;
        } else {
          var deadline = lastActivityAt + IDLE_MS;
          var end = now < deadline ? now : deadline;
          if (end > lastTickAt) {
            var delta = end - lastTickAt;
            accumulatedMs += delta;
            if (typeof onElapsed === "function") {
              try { onElapsed(delta, wallNow()); } catch (_) {}
            }
          }
          lastTickAt = now;
        }
        getSeconds();
        return (now - lastActivityAt) >= IDLE_MS;
      }

      function checkLockStillHeld() {
        var nowWall = wallNow();
        var other = readOtherLock(nowWall);
        if (other) { yieldLock(other.expiresAt); return false; }
        var nowMono = monoNow();
        if (nowMono - lastLockRenewAt >= LOCK_RENEW_MS) writeLock(nowWall, nowMono);
        return true;
      }

      function onTick() {
        if (!active || stopped) return;
        if (settle(monoNow())) { enterIdle(); return; }
        checkLockStillHeld();
      }

      function hasPendingFlags() {
        return !hitConfirmed || (finPending && !finConfirmed);
      }

      function markFailed(attempt) {
        attempt.inFlight = false;
        attempt.failed = true;
        needsOnlineSync = true;
      }

      function sendReport(useKeepalive, force) {
        if (localOnly || stopped || !hasBeenVisible) return;
        var curSeconds = getSeconds();
        var curActive = active;
        var wantHit = !hitConfirmed;
        var wantFinish = Boolean(finPending && !finConfirmed);
        var keepalive = Boolean(useKeepalive);

        if (!force && lastAttempt && !curActive) {
          var same = lastAttempt.active === false && lastAttempt.seconds === curSeconds &&
            lastAttempt.hit === wantHit && lastAttempt.finish === wantFinish;
          var upgrade = keepalive && lastAttempt.inFlight && !lastAttempt.keepalive;
          if (same && !lastAttempt.failed && !upgrade) return;
        }

        if (curActive) scheduleReport();

        if (nav && nav.onLine === false) {
          needsOnlineSync = true;
          lastAttempt = {
            seq: seq, active: curActive, seconds: curSeconds,
            hit: wantHit, finish: wantFinish, keepalive: keepalive,
            inFlight: false, failed: true
          };
          return;
        }

        var reqSeq = ++seq;
        var bodyStr = JSON.stringify({
          page: pageKey,
          sid: getSid(wallNow()),
          visit: visit,
          seq: reqSeq,
          seconds: curSeconds,
          active: curActive,
          hit: wantHit,
          finish: wantFinish
        });
        var attempt = {
          seq: reqSeq, active: curActive, seconds: curSeconds,
          hit: wantHit, finish: wantFinish, keepalive: keepalive,
          inFlight: true, failed: false
        };
        lastAttempt = attempt;

        var promise = null;
        if (typeof fetchFn === "function") {
          try {
            promise = fetchFn(endpoint, {
              method: "POST",
              mode: "cors",
              credentials: "omit",
              referrerPolicy: "no-referrer",
              cache: "no-store",
              headers: { "Content-Type": "text/plain;charset=UTF-8" },
              body: bodyStr,
              keepalive: keepalive
            });
          } catch (e) { promise = null; }
        }

        if (!promise || typeof promise.then !== "function") {
          if (keepalive && nav && typeof nav.sendBeacon === "function") {
            var sent = false;
            try { sent = Boolean(nav.sendBeacon(endpoint, bodyStr)); } catch (e) {}
            attempt.inFlight = false;
            attempt.failed = !sent;
            if (!sent) needsOnlineSync = true;
            return;
          }
          markFailed(attempt);
          return;
        }

        promise.then(function (res) {
          if (!res || !res.ok || typeof res.json !== "function") {
            markFailed(attempt);
            return;
          }
          return res.json().then(function (data) {
            attempt.inFlight = false;
            if (!data || !data.ok) { markFailed(attempt); return; }
            if (wantHit && !hitConfirmed) {
              hitConfirmed = true;
              safeSet("sessionStorage", hitKey, "1");
            }
            if (wantFinish && !finConfirmed) {
              finConfirmed = true;
              finPending = false;
              safeSet("sessionStorage", finKey, "1");
            }
            if (reqSeq > lastConfirmedSeq) {
              lastConfirmedSeq = reqSeq;
              if (reqSeq >= seq && !hasPendingFlags()) needsOnlineSync = false;
              if (!stopped && typeof onStats === "function") {
                try { onStats(data); } catch (e) {}
              }
            }
          }, function () { markFailed(attempt); });
        }, function () { markFailed(attempt); });
      }

      function activate(forceClaim) {
        if (stopped || !isLocallyEligible()) return false;
        if (active) return true;
        if (!claimLock(forceClaim)) return false;
        active = true;
        hasBeenVisible = true;
        lastTickAt = monoNow();
        startActiveTimers();
        sendReport(false, true);
        return true;
      }

      function deactivate(useKeepalive, shouldRelease) {
        if (stopped) return;
        var wasActive = active;
        if (wasActive) { settle(monoNow()); active = false; }
        clearActiveTimers();
        if (shouldRelease) releaseLock();
        if (hasBeenVisible) sendReport(useKeepalive, wasActive);
      }

      function enterIdle() {
        idle = true;
        deactivate(false, true);
      }

      function yieldLock(otherExpiresAt) {
        if (!active && !hasLock) {
          if (isLocallyEligible() && otherExpiresAt) scheduleLockWait(otherExpiresAt);
          return;
        }
        var wasActive = active;
        if (wasActive) { settle(monoNow()); active = false; }
        clearActiveTimers();
        hasLock = false;
        if (isLocallyEligible() && otherExpiresAt) scheduleLockWait(otherExpiresAt);
        if (hasBeenVisible && wasActive) sendReport(false, true);
      }

      function resumeToActive(now) {
        if (!isVisible() || pageHidden) return;
        focused = getHasFocus();
        if (!focused) return;
        idle = false;
        lastActivityAt = now;
        hasBeenVisible = true;
        activate(true);
      }

      function onVisibilityChange() {
        if (stopped) return;
        if (isVisible()) {
          pageHidden = false;
          focused = getHasFocus();
          if (!frozen) {
            idle = false;
            lastActivityAt = monoNow();
          }
          if (!hasBeenVisible) {
            hasBeenVisible = true;
            if (!activate(true)) sendReport(false, true);
          } else {
            activate(true);
          }
        } else {
          deactivate(true, true);
        }
      }

      function onFocus() {
        if (stopped) return;
        focused = true;
        if (!isVisible() || frozen || pageHidden) return;
        idle = false;
        lastActivityAt = monoNow();
        hasBeenVisible = true;
        activate(true);
      }

      function onBlur() {
        if (stopped) return;
        focused = false;
        deactivate(true, true);
      }

      function onFreeze() {
        if (stopped) return;
        frozen = true;
        deactivate(true, true);
      }

      function onResume() {
        if (stopped) return;
        frozen = false;
        resumeToActive(monoNow());
      }

      function onPageHide() {
        if (stopped) return;
        pageHidden = true;
        deactivate(true, true);
      }

      function onPageShow(ev) {
        if (stopped) return;
        if (!((ev && ev.persisted) || pageHidden)) return;
        pageHidden = false;
        frozen = false;
        resumeToActive(monoNow());
      }

      function onActivity() {
        if (stopped || !isVisible() || !focused || frozen || pageHidden) return;
        lastActivityAt = monoNow();
        if (idle || !active) {
          idle = false;
          activate(true);
        }
      }

      function onFinished() {
        if (stopped || finConfirmed || finPending) return;
        if (safeGet("sessionStorage", finKey) === "1") { finConfirmed = true; return; }
        finPending = true;
        if (hasBeenVisible) {
          if (active) settle(monoNow());
          sendReport(false, true);
        }
      }

      function onOnline() {
        if (stopped || !hasBeenVisible || (nav && nav.onLine === false)) return;
        var need = needsOnlineSync ||
          (lastAttempt && lastAttempt.failed) ||
          (!lastAttempt && hasPendingFlags()) ||
          (lastAttempt && !lastAttempt.inFlight && (hasPendingFlags() || lastConfirmedSeq < seq));
        if (!need) return;
        if (active) settle(monoNow());
        sendReport(false, true);
      }

      function onStorage(ev) {
        if (stopped || !ev) return;
        if (ev.key === null) {
          remoteLock = null;
          if (active) claimLock(true);
          return;
        }
        if (ev.key !== LOCK_KEY) return;
        var parsed = parseLock(ev.newValue);
        if (parsed && parsed.owner !== visit && parsed.expiresAt > wallNow()) {
          remoteLock = parsed;
          yieldLock(parsed.expiresAt);
        } else if (!parsed || parsed.expiresAt <= wallNow()) {
          remoteLock = null;
          if (isLocallyEligible() && !hasLock) activate(false);
        }
      }

      function onChannelMessage(ev) {
        if (stopped) return;
        var msg = ev && ev.data;
        if (!msg || typeof msg !== "object" || msg.owner === visit) return;
        if (msg.type === "claim" && isValidId(msg.owner) && isFinite(msg.expiresAt) && msg.expiresAt > wallNow()) {
          remoteLock = { owner: msg.owner, expiresAt: msg.expiresAt };
          yieldLock(msg.expiresAt);
        } else if (msg.type === "release") {
          if (!remoteLock || remoteLock.owner === msg.owner) remoteLock = null;
          if (isLocallyEligible() && !hasLock) activate(false);
        }
      }

      function bind(target, type, fn, opts) {
        if (!target || typeof target.addEventListener !== "function") return;
        try { target.addEventListener(type, fn, opts); }
        catch (e) { try { target.addEventListener(type, fn, false); } catch (e2) {} }
        bindings.push([target, type, fn, opts]);
      }

      if (ChannelCtor) {
        try {
          channel = new ChannelCtor(CHANNEL_NAME);
          channel.onmessage = onChannelMessage;
        } catch (e) { channel = null; }
      }

      var passiveOpts = { passive: true };
      bind(doc, "visibilitychange", onVisibilityChange, false);
      bind(doc, "freeze", onFreeze, false);
      bind(doc, "resume", onResume, false);
      bind(win, "focus", onFocus, false);
      bind(win, "blur", onBlur, false);
      bind(win, "pagehide", onPageHide, false);
      bind(win, "pageshow", onPageShow, false);
      bind(win, "online", onOnline, false);
      bind(win, "storage", onStorage, false);
      bind(win, "mag-ep-finished", onFinished, false);
      for (var i = 0; i < ACTIVITY_EVENTS.length; i++) {
        bind(win, ACTIVITY_EVENTS[i], onActivity, passiveOpts);
      }

      function stop() {
        if (stopped) return;
        stopped = true;
        if (active) { settle(monoNow()); active = false; }
        clearActiveTimers();
        releaseLock();
        for (var j = 0; j < bindings.length; j++) {
          var b = bindings[j];
          try { b[0].removeEventListener(b[1], b[2], b[3]); }
          catch (e) { try { b[0].removeEventListener(b[1], b[2], false); } catch (e2) {} }
        }
        bindings.length = 0;
        if (channel) {
          try {
            channel.onmessage = null;
            if (typeof channel.close === "function") channel.close();
          } catch (e) {}
          channel = null;
        }
        if (activeInstance === controller) activeInstance = null;
      }

      var controller = {
        stop: stop,
        flush: function (useKeepalive) {
          if (stopped || !hasBeenVisible) return;
          if (active) settle(monoNow());
          sendReport(Boolean(useKeepalive), true);
        },
        getState: function () {
          return {
            page: pageKey,
            sid: getSid(wallNow()),
            visit: visit,
            seq: seq,
            seconds: getSeconds(),
            active: active,
            hitConfirmed: hitConfirmed,
            finConfirmed: finConfirmed,
            finPending: finPending,
            stopped: stopped
          };
        }
      };

      activeInstance = controller;
      if (isVisible()) {
        hasBeenVisible = true;
        if (!activate(true)) sendReport(false, true);
      }
      return controller;
    }

    return { start: start };
  }

  var defaultClock = createClock();
  var api = { start: defaultClock.start, create: createClock };

  if (scope) scope.DeepReadClock = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
