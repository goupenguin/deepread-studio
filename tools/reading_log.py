"""Owner-only D1 → local SQLite mirror. No public endpoint, credential or reader ID in HTML."""
from __future__ import annotations

from collections import Counter
from contextlib import closing
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import shutil
import sqlite3
import subprocess

ROOT = Path(__file__).resolve().parents[1]
PRIVATE = ROOT / "data" / "private-reading"
ZONE = timezone(timedelta(hours=8))
SCHEMA = """
CREATE TABLE IF NOT EXISTS visits(
  visit TEXT PRIMARY KEY, page TEXT NOT NULL, started_at INTEGER NOT NULL,
  last_at INTEGER NOT NULL, seconds INTEGER, active INTEGER NOT NULL, finished INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS by_start ON visits(started_at);
CREATE TABLE IF NOT EXISTS samples(minute INTEGER PRIMARY KEY, peak INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS snapshot(id INTEGER PRIMARY KEY CHECK (id=1), checked INTEGER, online INTEGER, uv INTEGER);
"""
PAGES = {"bookshelf": "书房", "index": "《百亿深渊》目录", "b2_index": "《本垒失守》目录"}
for prefix, name, count in [("", "百亿深渊", 24), ("b2_", "本垒失守", 8)]:
    for n in range(1, count + 1):
        PAGES[f"{prefix}ep{n:02}"] = f"《{name}》第 {n:02} 章"


def remote(sql: str) -> list[list[dict]]:
    """Wrangler handles its existing login. The report never reads the token."""
    cli = shutil.which("wrangler")
    if cli:
        cmd = [cli]
    else:
        npx = shutil.which("npx.cmd" if os.name == "nt" else "npx")
        if not npx:
            raise RuntimeError("未找到 Wrangler 或 npx。")
        cmd = [npx, "--offline", "--yes", "wrangler"]
    result = subprocess.run(
        [*cmd, "d1", "execute", "READING_DB", "--remote", "--json", "--command", sql],
        cwd=ROOT / "worker", stdin=subprocess.DEVNULL, capture_output=True, timeout=60,
        env={**os.environ, "WRANGLER_HIDE_BANNER": "true", "WRANGLER_SEND_METRICS": "false"},
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0), encoding="utf-8", errors="replace")
    if result.returncode:
        raise RuntimeError(f"读取 Cloudflare D1 失败（Wrangler 退出码 {result.returncode}）。请检查网络和当前账号的登录状态。")
    batches = json.loads(result.stdout)
    if not all(row["success"] for row in batches):
        raise RuntimeError("D1 没有返回完整记录，本次不更新本地日志。")
    return [row["results"] for row in batches]


def sync(db: sqlite3.Connection, query=remote) -> None:
    previous = db.execute("SELECT checked FROM snapshot WHERE id=1").fetchone()
    # A short overlap picks up in-flight posts and changes to the current minute.
    since = max(0, previous[0] - 300) if previous else 0
    # The only parameter comes from our last successful, numeric timestamp.
    updates, samples, live = query(
        "SELECT visit,page,started_at,last_at,seconds,active,finished FROM reading_visits "
        f"WHERE last_at >= {int(since)}; "
        f"SELECT minute,peak FROM online_minutes WHERE minute >= {int(since - 60)}; "
        "SELECT unixepoch() AS checked, COUNT(DISTINCT CASE WHEN active=1 AND last_at>unixepoch()-90 "
        "THEN reader END) AS online, COUNT(DISTINCT CASE WHEN last_at >= unixepoch('now','+8 hours',"
        "'start of day','-8 hours') THEN reader END) AS uv FROM reading_visits "
        "WHERE last_at >= unixepoch('now','+8 hours','start of day','-8 hours')-90")
    if len(live) != 1:
        raise RuntimeError("同步未完成，保留上次记录。")
    with db:
        db.executemany(
            "INSERT OR REPLACE INTO visits VALUES (:visit,:page,:started_at,:last_at,"
            "CASE WHEN substr(:visit,1,4)='old:' THEN NULL ELSE :seconds END,:active,:finished)",
            updates)
        db.executemany("INSERT OR REPLACE INTO samples VALUES (:minute,:peak)", samples)
        db.execute("INSERT OR REPLACE INTO snapshot VALUES (1,:checked,:online,:uv)", live[0])


def stamp(t: int) -> str:
    return datetime.fromtimestamp(t, ZONE).strftime("%Y-%m-%d %H:%M:%S")


def duration(seconds: int | None) -> str:
    if seconds is None:
        return "未计时"
    minutes, seconds = divmod(seconds, 60)
    hours, minutes = divmod(minutes, 60)
    return (f"{hours}时" if hours else "") + (f"{minutes}分" if hours or minutes else "") + f"{seconds}秒"


def report(db: sqlite3.Connection, day: str | None = None) -> dict:
    row = db.execute("SELECT checked,online,uv FROM snapshot WHERE id=1").fetchone()
    if not row:
        raise RuntimeError("还没有本地日志。请先联网同步一次。")
    checked, online, uv = row
    first = datetime.strptime(day, "%Y-%m-%d").replace(tzinfo=ZONE) if day else None
    lower = int(first.timestamp()) if first else 0
    upper = lower + 86400 if first else checked + 1
    rows = db.execute("""
        SELECT v.page,v.started_at,v.last_at,v.seconds,v.active,v.finished,s.peak
          FROM visits v LEFT JOIN samples s ON s.minute=v.started_at-v.started_at%60
         WHERE v.started_at>=? AND v.started_at<? ORDER BY v.started_at DESC,v.visit
    """, (lower, upper))
    visits = [
        {"page": page, "start": stamp(start), "last": stamp(last), "seconds": seconds,
         "online": bool(active and checked-last < 90), "finished": bool(finished), "peak": peak}
        for page, start, last, seconds, active, finished, peak in rows
    ]
    samples = [[stamp(t)[:16], count] for t, count in db.execute(
        "SELECT minute,peak FROM samples WHERE minute>=? AND minute<? ORDER BY minute", (lower, upper))]
    return {"day": day, "checked": stamp(checked), "online": online, "todayUv": uv,
            "pages": PAGES, "visits": visits, "samples": samples}


def print_log(data: dict, limit: int) -> None:
    visits = data["visits"]
    total = Counter()
    for v in visits:
        if "ep" in v["page"] and v["seconds"] is not None:
            total["count"] += 1
            total["seconds"] += v["seconds"]
        total["finished"] += int(v["finished"])
    peak = max((n for _, n in data["samples"]), default=None)
    print(f"上次同步 {data['checked']}（北京时间）  当时在线 {data['online']}  当日访客 {data['todayUv']}")
    print(f"正文计时 {total['count']} 次  共 {duration(total['seconds'])}  "
          f"完读 {total['finished']} 次  全站在线峰值 {peak if peak is not None else '—'}")
    print("开始时间             页面                  前台时长     开始分钟在线峰值   状态")
    for v in visits[:limit]:
        state = "在线" if v["online"] else "已离开"
        if v["finished"]:
            state += " · 完读"
        print(v["start"], PAGES.get(v["page"], v["page"]), duration(v["seconds"]),
              v["peak"] if v["peak"] is not None else "—", state, sep="   ")


def write_html(data: dict, path: Path, warning: str = "") -> None:
    template = Path(__file__).with_name("reading_log.html").read_text(encoding="utf-8")
    payload = json.dumps({**data, "warning": warning}, ensure_ascii=False, separators=(",", ":"))
    html = template.replace("/*__PRIVATE_DATA__*/null", payload.replace("<", "\\u003c"))
    temp = path.with_suffix(".html.tmp")
    temp.write_text(html, encoding="utf-8")
    temp.replace(path)


def read_log(*, offline=False, day=None, private=PRIVATE) -> dict:
    private.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(private / "reading-log.db", timeout=15)) as db:
        db.executescript(SCHEMA)
        if not offline:
            sync(db)
        return report(db, day)
