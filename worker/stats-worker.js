/**
 * DeepRead Studio — Zero-Cost Real-Time Reader & Pageview Counter
 * Runs on Cloudflare Workers (Free Tier: 100,000 req/day) + KV Namespace `READER_STATS`.
 *
 * Endpoints:
 *   GET  /api/stats?page=ep01&sid=<anon_session_id>&hit=1
 *        -> increments per-page & site-wide cumulative views (when hit=1)
 *        -> refreshes 90-second live online presence heartbeat for `sid`
 *        -> returns { page, pageViews, siteViews, onlineNow, pageOnline }
 *   GET  /api/health
 *        -> returns { ok: true }
 */

const PRESENCE_TTL_SEC = 90;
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
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 64);
  return cleaned || fallback;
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
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
    }

    if (url.pathname !== "/api/stats") {
      return new Response(JSON.stringify({ error: "Not found" }), { status: 404, headers });
    }

    const kv = env.READER_STATS;
    if (!kv) {
      return new Response(
        JSON.stringify({ error: "KV namespace READER_STATS is not bound" }),
        { status: 500, headers }
      );
    }

    const page = sanitizeKey(url.searchParams.get("page"), "index");
    const sid = sanitizeKey(url.searchParams.get("sid"), "");
    const shouldHit = url.searchParams.get("hit") === "1";

    const pageKey = `pv:${page}`;
    const siteKey = "pv:__site__";

    const [rawPageViews, rawSiteViews] = await Promise.all([
      kv.get(pageKey),
      kv.get(siteKey),
    ]);

    let pageViews = Number(rawPageViews || "0") || 0;
    let siteViews = Number(rawSiteViews || "0") || 0;

    const writes = [];
    if (shouldHit) {
      pageViews += 1;
      siteViews += 1;
      writes.push(kv.put(pageKey, String(pageViews)));
      writes.push(kv.put(siteKey, String(siteViews)));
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

    // Count active presence keys (fast list on KV free tier)
    const listed = await kv.list({ prefix: "online:", limit: 1000 });
    const onlineNow = Math.max(sid ? 1 : 0, listed.keys.length);

    return new Response(
      JSON.stringify({
        ok: true,
        page,
        pageViews,
        siteViews,
        onlineNow,
      }),
      { status: 200, headers }
    );
  },
};
