#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
stats_report.py — One-command real-time reading funnel report from Cloudflare Worker.

Usage:
  python tools/stats_report.py
  python tools/stats_report.py --log --html
  python tools/stats_report.py --log --offline --day 2026-12-30
"""

from __future__ import annotations

import argparse
import json
import sys
import urllib.request

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

DEFAULT_SUMMARY_URL = "https://deepread-stats.freshfeed.workers.dev/api/summary"


def fetch_summary(url: str) -> dict:
    req = urllib.request.Request(
        url,
        headers={
            "Accept": "application/json",
            "User-Agent": "DeepReadStudio-StatsReport/6.0",
        },
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main() -> None:
    parser = argparse.ArgumentParser(description="Print real-time reading stats & completion funnel.")
    parser.add_argument("--url", default=DEFAULT_SUMMARY_URL, help="Worker /api/summary URL")
    parser.add_argument("--json", action="store_true", help="Print raw JSON")
    parser.add_argument("--log", action="store_true", help="Sync the private D1 log to local SQLite")
    parser.add_argument("--offline", action="store_true", help="Read the local copy without any network calls")
    parser.add_argument("--day", metavar="YYYY-MM-DD", help="Day visits began, in UTC+8")
    parser.add_argument("--limit", type=int, default=25, help="Maximum terminal log rows")
    parser.add_argument("--html", action="store_true", help="Also create the private local HTML report")
    args = parser.parse_args()
    if args.log or args.offline or args.day or args.html:
        from reading_log import PRIVATE, print_log, read_log, write_html
        data = read_log(offline=args.offline, day=args.day)
        if args.html:
            path = PRIVATE / "reading-log.html"
            write_html(data, path)
            if not args.json:
                print(path)
        if args.json:
            print(json.dumps(data, ensure_ascii=False, indent=2))
        else:
            print_log(data, max(0, args.limit))
        return

    data = fetch_summary(args.url)
    if args.json:
        print(json.dumps(data, ensure_ascii=False, indent=2))
        return

    pages: dict[str, int] = data.get("pages", {})
    finishes: dict[str, int] = data.get("finishes", {})
    idx_pv = pages.get("index", 0)
    ep01_pv = pages.get("ep01", 0)
    conv = f"{(ep01_pv / idx_pv * 100):.1f}%" if idx_pv > 0 else "—"

    print(f"=== 阅读统计 ({data.get('day', '')}) ===")
    print(f"全站累计访问  {data.get('siteViews', 0):,} 次")
    print(f"今日独立访客  {data.get('todayUv', 0):,} 人 (匿名日 UV)")
    print(f"当前在线人数  {data.get('onlineNow', 0):,} 人")
    print(f"第一册目录 → 第一章  {conv} ({idx_pv} → {ep01_pv})")
    print()
    print(f"{'页面':<18} {'累计阅读':>8} {'完读次数':>8} {'完读率':>8}")
    print("-" * 46)
    for k, v in sorted(pages.items(), key=lambda kv: (-kv[1], kv[0])):
        fin = finishes.get(k, 0)
        rate = f"{(fin / v * 100):.0f}%" if (v > 0 and fin > 0) else "—"
        print(f"{k:<18} {v:>8} {fin:>8} {rate:>8}")


if __name__ == "__main__":
    main()
