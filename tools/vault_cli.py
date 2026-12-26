#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Zero-Dependency CLI Manager for DeepRead Studio (深度阅读资料库管家).

Commands:
  python tools/vault_cli.py status
  python tools/vault_cli.py book list
  python tools/vault_cli.py book show <book_id>
  python tools/vault_cli.py search <keyword>
  python tools/vault_cli.py dossiers [keyword]
  python tools/vault_cli.py science [lesson_or_keyword]
  python tools/vault_cli.py export
"""

import argparse
import json
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent.parent
DB_PATH = ROOT / "data" / "deepread_vault.db"
EXPORT_DIR = ROOT / "data" / "exports"

TABLES = [
    "books",
    "chapters",
    "external_dossiers",
    "public_media_timeline",
    "science_mappings",
    "episodes",
]


def now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def get_conn() -> sqlite3.Connection:
    if not DB_PATH.exists():
        print(f"[ERROR] Database not found at {DB_PATH}. Run `python tools/init_vault.py` first.")
        sys.exit(1)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def cmd_status(conn: sqlite3.Connection) -> None:
    print("=== 深度阅读（DeepRead Studio）｜SQLite 资料库状态面板 ===")
    print(f"数据库路径 : {DB_PATH}")
    print(f"JSON 镜像  : {EXPORT_DIR}")
    print("----------------------------------------------------------")
    for tbl in TABLES:
        cnt = conn.execute(f"SELECT COUNT(*) FROM {tbl}").fetchone()[0]
        print(f"  {tbl:22s} : {cnt:>3d} 条")

    total_subs = conn.execute("SELECT SUM(subheading_count) FROM chapters").fetchone()[0] or 0
    total_cards = 0
    for r in conn.execute("SELECT card_paths_json FROM episodes"):
        total_cards += len(json.loads(r["card_paths_json"]))
    print("----------------------------------------------------------")
    print(f"  原书结构化小标题索引   : {total_subs} 条")
    print(f"  已登记 2x Retina 图卡  : {total_cards} 张")
    print("  已收录书目:")
    for b in conn.execute("SELECT book_id, title_zh, chapter_count, fx_baseline FROM books ORDER BY publish_year"):
        print(f"    • [{b['book_id']}] {b['title_zh']}（{b['chapter_count']} 章｜基准：{b['fx_baseline']}）")


def cmd_book(conn: sqlite3.Connection, action: str, book_id: str | None) -> None:
    if action == "list":
        rows = conn.execute("SELECT * FROM books ORDER BY publish_year").fetchall()
        for r in rows:
            print(f"[{r['book_id']}] {r['title_zh']} / {r['title_original']}")
            print(f"  作者/出版 : {r['author']} ｜ {r['publisher']} ({r['publish_year']})")
            print(f"  规模/模式 : {r['chapter_count']} 章 / {r['subheading_count']} 小标题 ｜ {r['input_mode']}")
            print(f"  汇率基准  : {r['fx_baseline']}")
            print(f"  版权边界  : {r['copyright_boundary']}")
            print()
    elif action == "show":
        if not book_id:
            print("[ERROR] 请提供 book_id，例如 tokeru-2013")
            sys.exit(1)
        b = conn.execute("SELECT * FROM books WHERE book_id = ?", (book_id,)).fetchone()
        if not b:
            print(f"[ERROR] 未找到书目: {book_id}")
            sys.exit(1)
        print(f"=== [{b['book_id']}] {b['title_zh']} ===")
        print(f"原书名   : {b['title_original']}")
        print(f"版本说明 : {b['edition_note']}")
        print(f"汇率基准 : {b['fx_baseline']}")
        print("--- 章节目录 ---")
        chs = conn.execute(
            "SELECT chapter_id, title_original, char_count, subheading_count, factual_summary FROM chapters WHERE book_id = ? ORDER BY seq_order",
            (book_id,),
        ).fetchall()
        for c in chs:
            chars_txt = f"{c['char_count']} 字" if c["char_count"] else "公开摘要"
            print(f"  [{c['chapter_id']}] {c['title_original']} ({chars_txt}, {c['subheading_count']} 小标题)")
            print(f"      {c['factual_summary']}")


def cmd_search(conn: sqlite3.Connection, keyword: str) -> None:
    q = f"%{keyword}%"
    print(f"=== 全局检索关键词：「{keyword}」 ===")
    total_hits = 0

    # 1. chapters
    rows = conn.execute(
        """
        SELECT chapter_id, book_id, title_original, factual_summary, key_anchors
        FROM chapters
        WHERE title_original LIKE ? OR title_zh LIKE ? OR subheadings_json LIKE ?
           OR factual_summary LIKE ? OR key_anchors LIKE ?
        ORDER BY book_id, seq_order
        """,
        (q, q, q, q, q),
    ).fetchall()
    if rows:
        print(f"\n[chapters 命中 {len(rows)} 条]")
        for r in rows:
            print(f"  • [{r['chapter_id']}] {r['title_original']} — {r['factual_summary']}")
        total_hits += len(rows)

    # 2. external_dossiers
    rows = conn.execute(
        """
        SELECT dossier_id, event_date, entity_name, amount_tri_currency, summary
        FROM external_dossiers
        WHERE entity_name LIKE ? OR category LIKE ? OR amount_tri_currency LIKE ?
           OR summary LIKE ? OR cross_check_note LIKE ? OR event_date LIKE ?
        ORDER BY event_date, dossier_id
        """,
        (q, q, q, q, q, q),
    ).fetchall()
    if rows:
        print(f"\n[external_dossiers 命中 {len(rows)} 条]")
        for r in rows:
            amt = f" | {r['amount_tri_currency']}" if r["amount_tri_currency"] else ""
            print(f"  • [{r['dossier_id']}] ({r['event_date']}) {r['entity_name']}{amt}")
            print(f"      {r['summary']}")
        total_hits += len(rows)

    # 3. public_media_timeline
    rows = conn.execute(
        """
        SELECT event_id, event_date, topic, summary
        FROM public_media_timeline
        WHERE event_date LIKE ? OR channel_or_outlet LIKE ? OR topic LIKE ?
           OR summary LIKE ? OR controversy_or_impact LIKE ?
        ORDER BY event_date
        """,
        (q, q, q, q, q),
    ).fetchall()
    if rows:
        print(f"\n[public_media_timeline 命中 {len(rows)} 条]")
        for r in rows:
            print(f"  • [{r['event_id']}] ({r['event_date']}) {r['topic']} — {r['summary']}")
        total_hits += len(rows)

    # 4. science_mappings
    rows = conn.execute(
        """
        SELECT mapping_id, course_ref, lesson_id, concept_name, book_anchor_event, plain_mechanism
        FROM science_mappings
        WHERE lesson_id LIKE ? OR concept_name LIKE ? OR primary_literature LIKE ?
           OR book_anchor_event LIKE ? OR plain_mechanism LIKE ?
        ORDER BY lesson_id
        """,
        (q, q, q, q, q),
    ).fetchall()
    if rows:
        print(f"\n[science_mappings 命中 {len(rows)} 条]")
        for r in rows:
            print(f"  • [{r['course_ref']}·{r['lesson_id']}] {r['concept_name']} — {r['book_anchor_event']}")
            print(f"      机制: {r['plain_mechanism']}")
        total_hits += len(rows)

    # 5. episodes
    rows = conn.execute(
        """
        SELECT episode_id, title, markdown_path, summary
        FROM episodes
        WHERE title LIKE ? OR covered_chapters LIKE ? OR linked_lessons LIKE ? OR summary LIKE ?
        ORDER BY ep_number
        """,
        (q, q, q, q),
    ).fetchall()
    if rows:
        print(f"\n[episodes 命中 {len(rows)} 条]")
        for r in rows:
            print(f"  • [{r['episode_id']}] {r['title']} ({r['markdown_path']})")
            print(f"      {r['summary']}")
        total_hits += len(rows)

    print(f"\n--- 共命中 {total_hits} 条记录 ---")


def cmd_dossiers(conn: sqlite3.Connection, keyword: str | None) -> None:
    if keyword:
        q = f"%{keyword}%"
        rows = conn.execute(
            """
            SELECT * FROM external_dossiers
            WHERE entity_name LIKE ? OR category LIKE ? OR summary LIKE ? OR event_date LIKE ?
            ORDER BY event_date, dossier_id
            """,
            (q, q, q, q),
        ).fetchall()
    else:
        rows = conn.execute("SELECT * FROM external_dossiers ORDER BY event_date, dossier_id").fetchall()
    print(f"=== 外部调查卷宗与司法档案（共 {len(rows)} 条）===")
    for r in rows:
        amt = f" ｜ {r['amount_tri_currency']}" if r["amount_tri_currency"] else ""
        print(f"[{r['dossier_id']}] ({r['event_date']}) [{r['category']}] {r['entity_name']}{amt}")
        print(f"  事实: {r['summary']}")
        print(f"  对账: {r['cross_check_note']}")


def cmd_science(conn: sqlite3.Connection, keyword: str | None) -> None:
    if keyword:
        q = f"%{keyword}%"
        rows = conn.execute(
            """
            SELECT * FROM science_mappings
            WHERE lesson_id LIKE ? OR concept_name LIKE ? OR primary_literature LIKE ?
               OR book_anchor_event LIKE ? OR plain_mechanism LIKE ?
            ORDER BY lesson_id
            """,
            (q, q, q, q, q),
        ).fetchall()
    else:
        rows = conn.execute("SELECT * FROM science_mappings ORDER BY lesson_id").fetchall()
    print(f"=== 跨库学术教材映射（GPF-301 × 原书案例，共 {len(rows)} 条）===")
    for r in rows:
        print(f"[{r['course_ref']}·{r['lesson_id']}] {r['concept_name']}")
        print(f"  原典: {r['primary_literature']}")
        print(f"  书内: {r['book_anchor_event']}")
        print(f"  机制: {r['plain_mechanism']}")
        print(f"  边界: {r['boundary_note']}")


def cmd_export(conn: sqlite3.Connection) -> None:
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)
    summary = {"generated_at": now_iso(), "database": "data/deepread_vault.db", "tables": {}}
    for tbl in TABLES:
        rows = [dict(r) for r in conn.execute(f"SELECT * FROM {tbl}")]
        out_path = EXPORT_DIR / f"{tbl}.json"
        out_path.write_text(json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf-8")
        summary["tables"][tbl] = len(rows)
    (EXPORT_DIR / "vault_summary.json").write_text(
        json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"[OK] Exported {len(TABLES) + 1} JSON files to {EXPORT_DIR}")
    for tbl, cnt in summary["tables"].items():
        print(f"  - {tbl}.json ({cnt} rows)")


def main() -> None:
    parser = argparse.ArgumentParser(description="DeepRead Studio SQLite/JSON Vault CLI")
    sub = parser.add_subparsers(dest="cmd", required=True)

    sub.add_parser("status", help="Show vault statistics and indexed books")
    sub.add_parser("export", help="Export all 6 tables to data/exports/*.json")

    p_book = sub.add_parser("book", help="List or inspect indexed books")
    p_book.add_argument("action", choices=["list", "show"])
    p_book.add_argument("book_id", nargs="?")

    p_search = sub.add_parser("search", help="Search across all tables")
    p_search.add_argument("keyword", help="Keyword to match")

    p_dos = sub.add_parser("dossiers", help="Inspect external investigation & court dossiers")
    p_dos.add_argument("keyword", nargs="?")

    p_sci = sub.add_parser("science", help="Inspect cross-repo science mappings (e.g. GPF-301)")
    p_sci.add_argument("keyword", nargs="?")

    args = parser.parse_args()
    conn = get_conn()
    try:
        if args.cmd == "status":
            cmd_status(conn)
        elif args.cmd == "book":
            cmd_book(conn, args.action, args.book_id)
        elif args.cmd == "search":
            cmd_search(conn, args.keyword)
        elif args.cmd == "dossiers":
            cmd_dossiers(conn, args.keyword)
        elif args.cmd == "science":
            cmd_science(conn, args.keyword)
        elif args.cmd == "export":
            cmd_export(conn)
    finally:
        conn.close()


if __name__ == "__main__":
    main()
