import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker from '../worker/stats-worker.js';

// Run the production migration and all Worker SQL against SQLite.
function fixture() {
  const sql = new DatabaseSync(':memory:');
  sql.exec(readFileSync(new URL('../worker/migrations/0001_reading_log.sql', import.meta.url), 'utf8'));
  const db = {
    prepare(query) {
      const ps = sql.prepare(query);
      const bind = (...params) => ({run: () => ({results: ps.all(...params)})});
      return {bind, first: () => ps.get(), ...bind()};
    },
    batch(items) {
      sql.exec('BEGIN');
      try {
        const out = items.map(s => s.run());
        sql.exec('COMMIT');
        return out;
      } catch (error) { sql.exec('ROLLBACK'); throw error; }
    },
  };
  const env = {
    READING_DB: db,
    READER_STATS: {get: async keys => {
      assert.ok(keys.includes('pv:ep24'));
      return new Map([['pv:__site__','131'], ['pv:ep01','41'], ['fin:ep01','14']]);
    }},
  };
  const site = 'https://goupenguin.github.io';
  async function call(path, opts={}) {
    const response = await worker.fetch(new Request('https://worker.test/api/'+path, opts), env);
    const result = response.status === 204 ? {} : await response.json();
    return {status:response.status, ...result};
  }
  const event = {page:'ep01', sid:'reader_123', visit:'visit_123', seq:1, seconds:0, active:true, hit:true, finish:false};
  const post = (params={}, origin=site) => call('stats', {method:'POST', headers:{Origin:origin}, body:JSON.stringify({...event,...params})});
  return {env, site, sql, call, post, rows: () => sql.prepare('SELECT * FROM reading_visits').all()};
}

test('preserves prior counters and applies cumulative time and completion once despite retries', async () => {
  const {call, post, rows, env} = fixture();
  assert.equal((await call('summary')).siteViews,131);
  env.READER_STATS.get = () => { throw Error('KV should not be used'); };
  const first = await post();
  assert.deepEqual(first, {status:200, ok:true, page:'ep01', pageViews:42, pageFinishes:14, onlineNow:1, todayUv:1, siteViews:132});
  await post();
  const now = Date.now();
  const real = Date.now;
  try {
    Date.now = () => now + 42000;
    await post({seq:3, seconds:41, finish:true, active:false});
    await post({seq:2, seconds:21});
    await post({seq:4, seconds:39, finish:true, active:false});
  } finally { Date.now = real; }
  assert.equal(rows().length,1);
  assert.equal(rows()[0].seconds,41);
  const totals = await call('summary');
  assert.equal(totals.onlineNow,0);
  assert.equal(totals.siteViews,132);
  assert.equal(totals.finishes.ep01,15);
  assert.equal(totals.pages.ep01,42);
  assert.doesNotMatch(JSON.stringify(totals),/reader|visit|seconds|peak|last_at|started_at/);
  assert.doesNotMatch(JSON.stringify(rows()),/reader_123|visit_123/);
});

test('overlapping tabs count once, dropping a stale tab leaves the other online, peak survives expiry',async () => {
  const {sql,call,post} = fixture();
  await post();
  assert.equal((await post({visit:'visit_two',page:'bookshelf'})).onlineNow,1);
  assert.equal((await post({visit:'visit_tri',sid:'reader_two'})).onlineNow,2);
  const stats = await post({seq:2,active:false});
  assert.equal(stats.onlineNow,2);
  assert.equal(stats.todayUv,2);
  sql.exec('UPDATE reading_visits SET last_at=last_at-91');
  assert.equal((await call('summary')).onlineNow,0);
  assert.equal(sql.prepare('SELECT MAX(peak) peak FROM online_minutes').get().peak,2);
});

test('bounds time, rejects malformed writes and foreign origins, offers no private endpoint', async () => {
  const {call,post,rows} = fixture();
  for (const bad of [{page:'__site__'},{page:'ep25'},{seconds:-1},{seconds:'99'},{seq:0},{active:1},{visit:'x'},{finish:true,page:'index'}])
    assert.equal((await post(bad)).status,400);
  assert.equal((await post({}, 'https://goupenguin.github.io.bad.example')).status,403);
  assert.equal((await post({},'http://localhost:9080')).status,403);
  assert.equal((await call('stats',{method:'POST',body:'{}'})).status,403);
  assert.equal((await call('log')).status,404);
  assert.equal((await call('stats?hit=1&page=ep01')).pageViews,41);
  assert.equal((await post({visit:'x'.repeat(1200)})).status,413);
  assert.equal(rows().length,0);
  await post({seconds:9999});
  assert.equal(rows()[0].seconds,120);
  await post({seconds:99000,seq:2});
  assert.ok(rows()[0].seconds <= 123);
});

test('old pages retain presence without inventing reading time and errors stay private', async () => {
  const {env,call,site,rows} = fixture();
  const link='stats?sid=solduser&page=index&hit=1';
  assert.equal((await call(link,{headers:{Origin:site}})).onlineNow,1);
  assert.equal((await call(link,{headers:{Origin:site}})).pageViews,1);
  assert.equal(rows()[0].seconds,0);
  assert.ok(rows()[0].visit.startsWith('old:'));
  env.READING_DB = null;
  assert.deepEqual(await call('summary'), {status:503,error:'Statistics unavailable'});
});

test('UTC+8 rollover changes UV and old details expire without losing totals', async () => {
  const {sql,call,post,rows} = fixture();
  const real = Date.now;
  let now = Date.parse('2026-12-31T15:59:30Z');
  try {
    Date.now = () => now;
    await post();
    assert.equal((await call('summary')).day,'2026-12-31');
    now += 45000;
    assert.equal((await call('summary')).todayUv,0);
    assert.equal((await call('summary')).day,'2027-01-01');
    await post({seq:2,seconds:45,sid:'reader_456'});
    assert.equal((await call('summary')).todayUv,1);
    now += 31*86400000;
    await post({visit:'visit_new',sid:'reader_789',hit:false});
    assert.equal(rows().length,1);
    assert.equal(sql.prepare('SELECT COUNT(*) n FROM online_minutes').get().n,1);
    assert.equal((await call('summary')).siteViews,132);
  } finally { Date.now = real; }
});

test('second book has its own visits and finishes while sharing online readers', async () => {
  const {call,post} = fixture();
  await post();
  const b2 = await post({page:'b2_ep01',visit:'visit_next',finish:true});
  assert.equal(b2.onlineNow,1);
  assert.equal(b2.pageViews,1);
  assert.equal(b2.pageFinishes,1);
  assert.equal((await call('summary')).pages.ep01,42);
  assert.equal((await post({page:'b2_ep09'})).status,400);
});
