/**
 * DeepRead Studio — Zero-Cost Real-Time Reader, UV & Completion Funnel Worker
 * Runs on Cloudflare Workers (Free Tier: 100,000 req/day) + KV Namespace `READER_STATS`.
 *
 * Endpoints:
 *   GET /api/stats?page=ep01&sid=<anon_session_id>&hit=1&finish=0
 *       -> increments per-page & site-wide cumulative views (when hit=1)
 *       -> increments per-page completion count (when finish=1)
 *       -> records anonymous daily UV hash (no PII stored, 48h TTL)
 *       -> refreshes 90-second live online presence heartbeat for `sid`
 *       -> returns { ok, page, pageViews, siteViews, onlineNow, todayUv, pageFinishes }
 *   GET /api/summary
 *       -> fast single-request report of siteViews, todayUv, onlineNow, per-page views & finishes
 *   GET /api/health
 *       -> returns { ok: true }
 */

const PRESENCE_TTL_SEC = 90;
const UV_TTL_SEC = 48 * 3600;
const ALLOWED_ORIGINS = [
  "https://goupenguin.github.io",
  "http://localhost",
  "http://127.0.0.1",
];

function corsHeaders(origin) {
  const allow =
    origin && ALLOWED_ORIGINS.some((prefix) => origin.startsWith(prefix))
      ? origin
      : "https://goupenguin.github.io";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Cache-Control": "no-store, max-age=0",
    "Content-Type": "application/json; charset=utf-8",
  };
}

function sanitizeKey(raw, fallback) {
  const cleaned = String(raw || "")
    .toLowerCase()
    .replace(/[^a-z0-9_:-]/g, "")
    .slice(0, 72);
  return cleaned || fallback;
}

function utcDateKey() {
  const d = new Date(Date.now() + 8 * 3600 * 1000); // Asia/Shanghai daily bucket
  return d.toISOString().slice(0, 10);
}

async function shortHash(input) {
  const buf = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest).slice(0, 8))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    if (url.pathname === "/api/health") {
      return new Response(JSON.stringify({ ok: true, version: "v5.0" }), {
        status: 200,
        headers,
      });
    }

    const kv = env.READER_STATS;
    if (!kv) {
      return new Response(
        JSON.stringify({ error: "KV namespace READER_STATS is not bound" }),
        { status: 500, headers }
      );
    }

    const day = utcDateKey();

    if (url.pathname === "/api/summary") {
      const [pvList, finList, onlineList, uvList] = await Promise.all([
        kv.list({ prefix: "pv:", limit: 500 }),
        kv.list({ prefix: "fin:", limit: 500 }),
        kv.list({ prefix: "online:", limit: 1000 }),
        kv.list({ prefix: `uv:${day}:`, limit: 1000 }),
      ]);

      const pvEntries = await Promise.all(
        pvList.keys.map(async (k) => [k.name.slice(3), Number((await kv.get(k.name)) || "0") || 0])
      );
      const finEntries = await Promise.all(
        finList.keys.map(async (k) => [k.name.slice(4), Number((await kv.get(k.name)) || "0") || 0])
      );

      const pages = {};
      let siteViews = 0;
      for (const [k, v] of pvEntries) {
        if (k === "__site__") siteViews = v;
        else pages[k] = v;
      }
      const finishes = {};
      for (const [k, v] of finEntries) {
        finishes[k] = v;
      }

      return new Response(
        JSON.stringify({
          ok: true,
          day,
          siteViews,
          todayUv: uvList.keys.length,
          onlineNow: onlineList.keys.length,
          pages,
          finishes,
        }),
        { status: 200, headers }
      );
    }

    if (url.pathname !== "/api/stats") {
      return new Response(JSON.stringify({ error: "Not found" }), { status: 404, headers });
    }

    const page = sanitizeKey(url.searchParams.get("page"), "index");
    const sid = sanitizeKey(url.searchParams.get("sid"), "");
    const shouldHit = url.searchParams.get("hit") === "1";
    const shouldFinish = url.searchParams.get("finish") === "1";

    const pageKey = `pv:${page}`;
    const siteKey = "pv:__site__";
    const finKey = `fin:${page}`;

    const [rawPageViews, rawSiteViews, rawFinishes] = await Promise.all([
      kv.get(pageKey),
      kv.get(siteKey),
      shouldFinish ? kv.get(finKey) : Promise.resolve("0"),
    ]);

    let pageViews = Number(rawPageViews || "0") || 0;
    let siteViews = Number(rawSiteViews || "0") || 0;
    let pageFinishes = Number(rawFinishes || "0") || 0;

    const writes = [];
    if (shouldHit) {
      pageViews += 1;
      siteViews += 1;
      writes.push(kv.put(pageKey, String(pageViews)));
      writes.push(kv.put(siteKey, String(siteViews)));

      // Record anonymous daily UV hash (no raw IP stored)
      const ip = request.headers.get("CF-Connecting-IP") || sid || "anon";
      const ua = (request.headers.get("User-Agent") || "").slice(0, 64);
      const uvHash = await shortHash(`${day}|${ip}|${ua}`);
      writes.push(kv.put(`uv:${day}:${uvHash}`, "1", { expirationTtl: UV_TTL_SEC }));
    }

    if (shouldFinish) {
      pageFinishes += 1;
      writes.push(kv.put(finKey, String(pageFinishes)));
    }

    if (sid) {
      const presenceVal = JSON.stringify({ page, ts: Date.now() });
      writes.push(
        kv.put(`online:${sid}`, presenceVal, { expirationTtl: PRESENCE_TTL_SEC })
      );
    }

    if (writes.length > 0) {
      await Promise.all(writes);
    }

    const [listedOnline, listedUv] = await Promise.all([
      kv.list({ prefix: "online:", limit: 1000 }),
      kv.list({ prefix: `uv:${day}:`, limit: 1000 }),
    ]);
    const onlineNow = Math.max(sid ? 1 : 0, listedOnline.keys.length);

    return new Response(
      JSON.stringify({
        ok: true,
        page,
        pageViews,
        siteViews,
        onlineNow,
        todayUv: listedUv.keys.length,
        pageFinishes,
      }),
      { status: 200, headers }
    );
  },
};
