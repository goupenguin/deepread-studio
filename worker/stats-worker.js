// The public API exposes counters only. Visit rows are accessible through
// Cloudflare D1 with the owner's credentials, never via a public log route.
const SITE = "https://goupenguin.github.io";
const PAGES = ["bookshelf", "index", ...Array.from({length: 24}, (_, i) =>
  "ep" + String(i + 1).padStart(2, "0")),
  "b2_index", ...Array.from({length: 8}, (_, i) => "b2_ep0" + (i + 1))];
const ONLINE_TTL = 90;
const DAY = 86400;
const RETENTION = 30 * DAY;

function response(data, status = 200) {
  return new Response(data === null ? null : JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": SITE,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}

async function digest(input) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(bytes, 0, 16), b => b.toString(16).padStart(2, "0")).join("");
}

// Keep the original page counters, including the independent site count.
// Batch + INSERT OR IGNORE makes simultaneous cold starts safe. KV is not
// read on the hot path once this isolate has confirmed the import.
const initialized = new WeakSet();
async function ensureCounters(db, kv) {
  if (initialized.has(db)) return;
  const existing = await db.prepare("SELECT 1 FROM page_totals WHERE page='__site__'").first();
  if (!existing) {
    const keys = ["__site__", ...PAGES];
    const old = kv ? await kv.get(keys.flatMap(page => ["pv:" + page, "fin:" + page])) : new Map();
    const insert = db.prepare("INSERT OR IGNORE INTO page_totals(page,views,finishes) VALUES (?,?,?)");
    await db.batch(keys.map(page => insert.bind(page,
      Number(old.get("pv:" + page)) || 0, Number(old.get("fin:" + page)) || 0)));
  }
  initialized.add(db);
}

function validReport(r) {
  const id = value => typeof value === "string" && /^[a-z0-9_-]{6,64}$/.test(value);
  return r && PAGES.includes(r.page) && id(r.visit) && id(r.sid)
    && Number.isSafeInteger(r.seq) && r.seq >= 1 && r.seq <= 2147483647
    && Number.isSafeInteger(r.seconds) && r.seconds >= 0 && r.seconds <= RETENTION
    && [r.active, r.hit, r.finish].every(x => typeof x === "boolean")
    && (!r.finish || /^(b2_)?ep/.test(r.page));
}

const UPSERT = `
  INSERT INTO reading_visits
    (visit, page, reader, started_at, last_at, seq, seconds, active, hit, finished)
  VALUES (?1, ?2, ?3, ?4 - MIN(?6,120), ?4, ?5, MIN(?6,120), ?7, ?8, ?9)
  ON CONFLICT(visit) DO UPDATE SET
    reader = excluded.reader,
    last_at = MAX(last_at, excluded.last_at),
    seq = excluded.seq,
    seconds = MAX(seconds, MIN(?6, excluded.last_at - started_at + 2)),
    active = excluded.active,
    hit = MAX(hit, excluded.hit),
    finished = MAX(finished, excluded.finished)
  WHERE page = excluded.page AND seq < excluded.seq`;

const COUNT_ONLINE = "SELECT COUNT(DISTINCT reader) FROM reading_visits WHERE last_at > ?1 AND active=1";
const LIVE = `SELECT (${COUNT_ONLINE}) AS onlineNow,
  (SELECT COUNT(DISTINCT reader) FROM reading_visits WHERE last_at >= ?2) AS todayUv`;
const PEAK = `INSERT INTO online_minutes(minute,peak) VALUES (?2, (${COUNT_ONLINE}))
  ON CONFLICT(minute) DO UPDATE SET peak = excluded.peak WHERE excluded.peak > peak`;

// Expire old detail in bounded batches during normal use. No cron job.
let sweptAt = 0;
async function record(db, report, now, dayStart, legacy) {
  const [visit, reader] = await Promise.all([
    digest(legacy ? [dayStart,report.sid,report.page].join("|") : report.visit),
    digest(dayStart + "|" + report.sid),
  ]);
  const statements = [
    db.prepare(UPSERT).bind((legacy ? "old:" : "") + visit, report.page, reader, now,
      report.seq, report.seconds, +report.active, +report.hit, +report.finish),
    db.prepare(PEAK).bind(now - ONLINE_TTL, now - now % 60),
  ];
  const sweep = now - sweptAt >= 3600;
  if (sweep) {
    statements.push(
      db.prepare("DELETE FROM reading_visits WHERE visit IN (SELECT visit FROM reading_visits WHERE last_at < ? LIMIT 500)").bind(now - RETENTION),
      db.prepare("DELETE FROM online_minutes WHERE minute IN (SELECT minute FROM online_minutes WHERE minute < ? LIMIT 500)").bind(now - RETENTION)
    );
  }
  const result = await readCounters(db, report.page, now, dayStart, statements);
  if (sweep) sweptAt = now;
  return result;
}

async function readCounters(db, page, now, dayStart, queries = []) {
  queries.push(db.prepare(LIVE).bind(now - ONLINE_TTL, dayStart));
  const totals = db.prepare("SELECT page,views,finishes FROM page_totals" +
    (page ? " WHERE page IN ('__site__', ?)" : ""));
  queries.push(page ? totals.bind(page) : totals);
  const batch = await db.batch(queries);
  const live = batch[batch.length - 2].results[0];
  const rows = batch[batch.length - 1].results;
  const siteViews = rows.find(r => r.page === "__site__")?.views || 0;
  const data = {ok: true, siteViews, ...live};
  if (page) {
    const entry = rows.find(r => r.page === page);
    return response({...data, page, pageViews: entry?.views || 0, pageFinishes: entry?.finishes || 0});
  }
  const pages = {}, finishes = {};
  for (const row of rows) {
    if (row.page === "__site__") continue;
    pages[row.page] = row.views;
    finishes[row.page] = row.finishes;
  }
  const day = new Date((dayStart + 8 * 3600) * 1000).toISOString().slice(0, 10);
  return response({...data, day, pages, finishes});
}

async function handle(request, env) {
  const {pathname, searchParams: q} = new URL(request.url);
  const origin = request.headers.get("Origin");
  const method = request.method;
  if (origin && origin !== SITE) return response({error: "Origin not allowed"}, 403);
  if (method === "OPTIONS") return response(null, 204);
  if (pathname === "/api/health") return response({ok: true, version: "v6.0"});
  if (pathname !== "/api/summary" && pathname !== "/api/stats") return response({error: "Not found"}, 404);
  const now = Math.floor(Date.now() / 1000);
  const dayStart = now - ((now + 8 * 3600) % DAY);
  const db = env.READING_DB;
  if (method === "GET" && (pathname === "/api/summary" || !q.get("sid"))) {
    const page = pathname === "/api/summary" ? null : (q.get("page") || "index");
    if (page && !PAGES.includes(page)) return response({error: "Unknown page"}, 400);
    await ensureCounters(db, env.READER_STATS);
    return readCounters(db, page, now, dayStart);
  }
  if (pathname !== "/api/stats" || !["GET", "POST"].includes(method))
    return response({error: "Method not allowed"}, 405);
  if (origin !== SITE) return response({error: "Origin required"}, 403);
  const legacy = method === "GET";
  let r;
  if (legacy) {
    // Cached v5 pages send only presence, views and completion, never time.
    r = {page: q.get("page"), sid: q.get("sid"), visit: "legacy", seq: Date.now(),
      seconds: 0, active: true, hit: q.get("hit") === "1", finish: q.get("finish") === "1"};
    if (!validReport({...r, seq: 1})) return response({error: "Invalid report"}, 400);
  } else {
    const size = Number(request.headers.get("Content-Length"));
    if (size > 1024) return response({error: "Report too large"}, 413);
    const body = await request.text();
    if (body.length > 1024) return response({error: "Report too large"}, 413);
    try { r = JSON.parse(body); } catch { return response({error: "Invalid JSON"}, 400); }
    if (!validReport(r)) return response({error: "Invalid report"}, 400);
  }
  await ensureCounters(db, env.READER_STATS);
  return record(db, r, now, dayStart, legacy);
}

export default {
  async fetch(request, env) {
    try { return await handle(request, env); }
    catch (error) {
      // Never log the request, the session key or the contents of the report.
      console.error("Reading statistics unavailable", error.name);
      return response({error: "Statistics unavailable"}, 503);
    }
  },
};
