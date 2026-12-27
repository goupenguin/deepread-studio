#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
stats_report.py — One-command real-time reading funnel report from Cloudflare Worker.

Usage:
  python tools/stats_report.py
  python tools/stats_report.py --url https://deepread-stats.freshfeed.workers.dev/api/summary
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
            "User-Agent": "DeepReadStudio-StatsReport/5.0",
        },
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main() -> None:
    parser = argparse.ArgumentParser(description="Print real-time reading stats & completion funnel.")
    parser.add_argument("--url", default=DEFAULT_SUMMARY_URL, help="Worker /api/summary URL")
    parser.add_argument("--json", action="store_true", help="Print raw JSON")
    args = parser.parse_args()

    data = fetch_summary(args.url)
    if args.json:
        print(json.dumps(data, ensure_ascii=False, indent=2))
        return

    pages: dict[str, int] = data.get("pages", {})
    finishes: dict[str, int] = data.get("finishes", {})
    idx_pv = pages.get("index", 0)
    ep01_pv = pages.get("ep01", 0)
    conv = f"{(ep01_pv / idx_pv * 100):.1f}%" if idx_pv > 0 else "—"

    print(f"=== 实时阅读战报 ({data.get('day', '')}) ===")
    print(f"全站累计阅读 : {data.get('siteViews', 0):,} 次")
    print(f"今日独立访客 : {data.get('todayUv', 0):,} 人 (匿名日 UV)")
    print(f"当前在线人数 : {data.get('onlineNow', 0):,} 人")
    print(f"首页 -> EP01 : {conv} ({idx_pv} -> {ep01_pv})")
    print()
    print(f"{'页面':<18} {'累计阅读':>8} {'完读次数':>8} {'完读率':>8}")
    print("-" * 46)
    for k, v in sorted(pages.items(), key=lambda kv: (-kv[1], kv[0])):
        fin = finishes.get(k, 0)
        rate = f"{(fin / v * 100):.0f}%" if (v > 0 and fin > 0) else "—"
        print(f"{k:<18} {v:>8} {fin:>8} {rate:>8}")


if __name__ == "__main__":
    main()
