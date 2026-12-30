/* One explicit download. Cache names and request paths are isolated to this Pages project. */
"use strict";
const base = self.registration.scope;
const prefix = "books-" + new URL(base).pathname + "-";
const meta = prefix + "state";
const recordUrl = new URL(".saved", base).href;
const packUrl = new URL("offline-pack.json", base).href;
const url = path => new URL(path, base).href;
let busy = false;
let statePromise;
async function state() {
  if (!statePromise) statePromise = caches.open(meta).then(c => c.match(recordUrl))
    .then(r => r ? r.json() : null).catch(e => { statePromise = null; throw e; });
  return statePromise;
}
async function setState(s) {
  const c = await caches.open(meta);
  if (s) await c.put(recordUrl, new Response(JSON.stringify(s)));
  else await c.delete(recordUrl);
  statePromise = Promise.resolve(s);
}
async function clean(keep) {
  for (const key of await caches.keys()) {
    if (key.startsWith(prefix + "v-") && key !== keep) await caches.delete(key);
  }
}
async function digest(response, path) {
  let data = await response.arrayBuffer();
  if (/\.(html|js|css|json|webmanifest|svg)$/.test(path)) {
    data = new TextEncoder().encode(new TextDecoder("utf-8", {ignoreBOM:true}).decode(data).replace(/\r\n/g, "\n"));
  }
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  return Array.from(hash, n => n.toString(16).padStart(2, "0")).join("");
}
async function online(href) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const r = await fetch(href, {cache:"no-store", signal:controller.signal, credentials:"omit", redirect:"error"});
    if (r.status !== 200) throw Error("http");
    // Keep the deadline in effect until all bytes have arrived.
    const data = await r.arrayBuffer();
    const headers = new Headers(r.headers);
    for (const name of ["content-encoding", "content-length", "vary"]) headers.delete(name);
    return new Response(data, {headers});
  } finally { clearTimeout(timer); }
}
async function inventory() {
  const pack = await (await online(packUrl)).json();
  if (!/^[a-f0-9]{16}$/.test(pack.version) || !pack.files?.length ||
      !pack.files.every(([p, size, hash]) => /^[a-zA-Z0-9._/-]+$/.test(p) &&
        !p.includes("..") && url(p) === base + p && size > 0 && /^[a-f0-9]{64}$/.test(hash))) {
    throw Error("manifest");
  }
  return pack;
}
async function validate(cache, file) {
  const r = await cache.match(url(file[0]));
  return !!r && r.ok && await digest(r, file[0]) === file[2];
}
async function processPack(pack, target, send, saving, old) {
  const cache = await caches.open(target);
  const previous = old && await caches.open(old.cache);
  const known = new Map((old?.files || []).map(([path,,hash]) => [path, hash]));
  const files = pack.files;
  let cursor = 0, completed = 0, bytes = 0, failure = null;
  async function next() {
    while (!failure && cursor < files.length) {
      const file = files[cursor++];
      const [p, size, hash] = file, href = url(p);
      try {
        if (saving) {
          let hit;
          if (known.get(p) === hash && await validate(previous, file)) hit = await previous.match(href);
          if (!hit) {
            hit = await online(href);
            if (await digest(hit.clone(), p) !== hash) throw Error("changed");
          }
          await cache.put(href, hit);
        }
        if (!await validate(cache, file)) throw Error("incomplete");
        completed++;
        bytes += size;
        send({type:"progress", bytes, total:pack.bytes, count:completed, files:files.length});
      } catch (e) { failure = e; }
    }
  }
  await Promise.all(Array.from({length:5}, next));
  if (failure) throw failure;
}
async function summary() {
  const s = await state();
  if (!s) return {saved:false, busy};
  const keys = new Set((await (await caches.open(s.cache)).keys()).map(r => r.url));
  return {saved:s.files.every(([p]) => keys.has(url(p))), version:s.version,
    bytes:s.bytes, prefer:s.prefer, busy};
}
async function command(op, send) {
  if (op === "status") return summary();
  if (busy) throw Error("busy");
  busy = true;
  try {
    const old = await state();
    if (op === "download") {
      const pack = await inventory();
      const cache = prefix + "v-" + pack.version + "-" + Date.now();
      try {
        await processPack(pack, cache, send, true, old);
        await setState({...pack, cache, prefer:old?.prefer || false});
      } catch (e) { await caches.delete(cache); throw e; }
      await clean(cache);
    } else if (op === "check" && old) {
      await processPack(old, old.cache, send, false);
    } else if (op === "remove") {
      await setState(null);
      await clean(null);
    } else if (op === "prefer" && old) {
      await setState({...old, prefer:!old.prefer});
    } else throw Error("incomplete");
  } finally { busy = false; }
  return summary();
}
self.addEventListener("install", e => e.waitUntil(self.skipWaiting()));
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("message", e => {
  if (!e.source?.url.startsWith(base) || !e.ports[0]) return;
  const send = msg => e.ports[0].postMessage(msg);
  e.waitUntil(command(e.data?.op, send).then(s => send({type:"done", ...s}),
    ex => send({type:"error", reason:ex.name === "QuotaExceededError" ? "space" : ex.message})));
});
async function serve(req, href) {
  const s = await state().catch(() => null);
  if (!s || !s.files.some(([p]) => url(p) === href)) return fetch(req);
  const cached = await caches.match(href, {cacheName:s.cache});
  if (!cached) return fetch(req);
  if (s.prefer || !self.navigator.onLine) return cached;
  // Bounded network-first to see new editions, including when an airplane's Wi-Fi has no Internet.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2200);
  try {
    const r = await fetch(req, {signal:controller.signal});
    if (!r.ok || r.redirected || (r.headers.get("content-type") || "").split(";")[0] !==
        (cached.headers.get("content-type") || "").split(";")[0]) return cached;
    return r;
  } catch (_) { return cached; }
  finally { clearTimeout(timer); }
}
self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET" || !req.url.startsWith(base) || req.headers.has("range")) return;
  const u = new URL(req.url);
  u.search = ""; u.hash = "";
  if (u.pathname.endsWith("/")) u.pathname += "index.html";
  if (u.href === packUrl || u.href === url("sw.js")) return;
  event.respondWith(serve(req, u.href));
});
