#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
slop_scorer.py — Zero-dependency AI-slop & human-voice detector (CN + EN).
Synthesized from blader/humanizer (84.6k⭐), op7418/Humanizer-zh (25.6k⭐),
hardikpandya/stop-slop (19.8k⭐), and local PEDAGOGY_STANDARD.md.

Usage:
  python slop_scorer.py <file_or_dir> [--min-score 85] [--json]
"""

import argparse
import json
import math
import re
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

BANNED_WORDS_CN = [
    "抓手", "赋能", "底座", "管线", "颗粒度", "闭环", "护栏工程",
    "殿堂级", "核爆级", "宇宙级", "降维打击", "底层逻辑", "终极密码",
    "综上所述", "由此可见", "值得注意的是", "深刻揭示了", "不言而喻",
    "毋庸置疑", "毫无疑问", "值得一提的是", "总而言之", "归根结底",
    "在当今这个", "在瞬息万变的", "随着社会的发展", "不禁让人深思",
    "引发了广泛的关注", "具有深远的意义", "如同一把双刃剑",
    "全链路", "脱胎换骨", "磨刀砍柴", "垂直护城河", "满配拉满",
]

# Gen-2 subtle AI / self-media pseudo-colloquialisms (flagged cleanly in tweet/prose checks)
SUBTLE_AI_CN = [
    "劝退了", "挺上头的", "真上头", "最魔幻的是", "值得琢磨",
    "干货满满", "一眼看懂", "不得不说", "说白了就是",
]

BANNED_WORDS_EN = [
    "delve", "tapestry", "testament", "pivotal", "landscape", "underscore",
    "foster", "intricate", "vibrant", "seamlessly", "game-changer",
    "in conclusion", "it is worth noting", "in today's fast-paced",
]

# Patterns for structural AI tells
RE_NOT_BUT_CN = re.compile(r"(?:不是|并非|不只是|不仅仅)[^。！？\n]{1,28}(?:而是|更是|也是)")
RE_SURFACE_ESSENCE = re.compile(r"(?:表面[上是]?|看似)[^。！？\n]{1,24}(?:本质[上是]?|实则|其实)")
RE_NOT_ONLY_BUT = re.compile(r"(?:不仅|不光)[^。！？\n]{1,30}(?:而且|还|更)")
RE_PAST_VS_NOW = re.compile(r"以前[^。！？\n]{2,26}[，,。]\s*(?:现在|如今)")
RE_JINXING_VERB = re.compile(r"进行[\u4e00-\u9fff]{2,4}")
RE_STACKED_DE = re.compile(r"的[\u4e00-\u9fff]{1,6}的[\u4e00-\u9fff]{1,6}的")
RE_NOT_BUT_EN = re.compile(r"\bnot\s+(?:just|only|merely)?\s*[^.!?\n]{1,40},\s*but\b", re.I)

# Tech/meta jargon leak check for reader-facing books
READER_META_LEAKS = [
    "方案 C", "方案C", "2x Retina", "2x超清", "html_render", "html_preview",
    "SQLite", "EPUB", "SKILL.md", "GPF-301", "轨道 A", "轨道 B", "轨道 C", "轨道 D",
    "四轨并行", "双轨输入", "Mode A", "Mode B", "隔壁教材", "deepread-studio",
    "Micro-Scene Zoom", "slop_scorer", "去 AI 味", "去AI味",
]


def strip_markdown_noise(text: str) -> str:
    # Remove fenced code blocks and image/link URLs before prose scoring
    text = re.sub(r"```[\s\S]*?```", "", text)
    text = re.sub(r"!\[[^\]]*\]\([^)]+\)", "", text)
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    return text


def analyze_file(path: Path, reader_mode: bool = False, tweet_mode: bool = False) -> dict:
    raw = path.read_text(encoding="utf-8", errors="replace")
    clean = strip_markdown_noise(raw)
    lines = clean.splitlines()

    zh_chars = len(re.findall(r"[\u4e00-\u9fff]", clean))
    en_words = len(re.findall(r"\b[A-Za-z]{2,}\b", clean))
    unit_k = max(0.5, (zh_chars + en_words * 1.5) / 1000.0)

    issues = []

    # 1. Banned words & Gen-2 subtle AI phrases
    banned_hits = 0
    subtle_hits = 0
    for idx, line in enumerate(lines, 1):
        for w in BANNED_WORDS_CN:
            if w in line:
                banned_hits += line.count(w)
                issues.append({"line": idx, "type": "banned_word_cn", "token": w, "snippet": line.strip()[:90]})
        for w in SUBTLE_AI_CN:
            if w in line:
                subtle_hits += line.count(w)
                issues.append({"line": idx, "type": "subtle_ai_cn", "token": w, "snippet": line.strip()[:90]})
        low = line.lower()
        for w in BANNED_WORDS_EN:
            if re.search(r"\b" + re.escape(w) + r"\b", low):
                banned_hits += 1
                issues.append({"line": idx, "type": "banned_word_en", "token": w, "snippet": line.strip()[:90]})

    # 2. Formulaic patterns
    not_but_hits = 0
    not_only_hits = 0
    past_now_hits = 0
    jinxing_hits = 0
    stacked_de_hits = 0
    for idx, line in enumerate(lines, 1):
        for m in RE_NOT_BUT_CN.finditer(line):
            not_but_hits += 1
            issues.append({"line": idx, "type": "not_x_but_y", "token": m.group(0)[:24], "snippet": line.strip()[:90]})
        for m in RE_SURFACE_ESSENCE.finditer(line):
            not_but_hits += 1
            issues.append({"line": idx, "type": "surface_vs_essence", "token": m.group(0)[:24], "snippet": line.strip()[:90]})
        for m in RE_NOT_BUT_EN.finditer(line):
            not_but_hits += 1
            issues.append({"line": idx, "type": "not_x_but_y_en", "token": m.group(0)[:28], "snippet": line.strip()[:90]})
        for m in RE_NOT_ONLY_BUT.finditer(line):
            not_only_hits += 1
            issues.append({"line": idx, "type": "not_only_but", "token": m.group(0)[:24], "snippet": line.strip()[:90]})
        for m in RE_PAST_VS_NOW.finditer(line):
            past_now_hits += 1
            issues.append({"line": idx, "type": "past_vs_now_cliche", "token": m.group(0)[:24], "snippet": line.strip()[:90]})
        for m in RE_JINXING_VERB.finditer(line):
            jinxing_hits += 1
            issues.append({"line": idx, "type": "jinxing_verb", "token": m.group(0), "snippet": line.strip()[:90]})
        for m in RE_STACKED_DE.finditer(line):
            stacked_de_hits += 1
            issues.append({"line": idx, "type": "stacked_de", "token": m.group(0), "snippet": line.strip()[:90]})

    # 3. Punctuation crutches (em-dashes & exclamation marks per 1000 chars)
    em_dashes = clean.count("——") + clean.count("—")
    exclaims = clean.count("！") + clean.count("!")
    bold_spans = len(re.findall(r"\*\*[^*\n]{2,40}\*\*", clean))
    dash_per_k = round(em_dashes / unit_k, 2)
    exclaim_per_k = round(exclaims / unit_k, 2)
    bold_per_k = round(bold_spans / unit_k, 2)

    # 4. Burstiness (sentence length std dev)
    prose_lines = [l.strip() for l in lines if l.strip() and not l.strip().startswith(("#", "|", ">", "---"))]
    sents = [s.strip() for s in re.split(r"[。！？!?;\n]+", "\n".join(prose_lines)) if len(s.strip()) >= 6]
    if len(sents) >= 5:
        lens = [len(s) for s in sents]
        mean_l = sum(lens) / len(lens)
        std_l = math.sqrt(sum((x - mean_l) ** 2 for x in lens) / len(lens))
        cv = round(std_l / max(1.0, mean_l), 3)
    else:
        mean_l, std_l, cv = 0.0, 0.0, 0.5

    # 5. Reader-facing meta-jargon leak check (optional --reader-mode)
    meta_leaks = []
    if reader_mode:
        for idx, line in enumerate(lines, 1):
            if tweet_mode and ("http://" in line or "https://" in line):
                continue
            for kw in READER_META_LEAKS:
                if kw in line:
                    meta_leaks.append({"line": idx, "token": kw, "snippet": line.strip()[:90]})

    # 6. Tweet-mode specific checks (length, preachy closer, audience callout)
    tweet_penalties = 0.0
    if tweet_mode:
        if zh_chars > 320:
            tweet_penalties += 8.0
            issues.append({"line": 1, "type": "tweet_too_long", "token": f"{zh_chars}字", "snippet": "单条短推建议控制在 140–280 字内"})
        for idx, line in enumerate(lines, 1):
            if re.search(r"(?:现在会用\s*AI|有了\s*AI.*没[啥什么]?门槛|币圈天天|你们在交易所)", line):
                tweet_penalties += 6.0
                issues.append({"line": idx, "type": "tweet_preachy_or_callout", "token": line.strip()[:22], "snippet": line.strip()[:90]})

    # Scoring (start at 100, deduct penalties)
    score = 100.0
    score -= banned_hits * 6.0
    score -= subtle_hits * 4.5
    score -= max(0, not_but_hits - int(unit_k * 1.2)) * 3.0
    score -= max(0, not_only_hits - int(unit_k * 1.0)) * 2.5
    score -= past_now_hits * 4.0
    score -= jinxing_hits * 2.0
    score -= stacked_de_hits * 1.5
    score -= tweet_penalties
    if dash_per_k > 6.0:
        score -= (dash_per_k - 6.0) * 1.5
    if exclaim_per_k > 5.0:
        score -= (exclaim_per_k - 5.0) * 1.5
    if bold_per_k > 18.0:
        score -= (bold_per_k - 18.0) * 0.6
    if len(sents) >= 10 and cv < 0.35:
        score -= (0.35 - cv) * 40.0
    if reader_mode:
        score -= len(meta_leaks) * 8.0

    score = max(0, min(100, round(score, 1)))
    return {
        "file": str(path),
        "score": score,
        "zh_chars": zh_chars,
        "en_words": en_words,
        "metrics": {
            "banned_hits": banned_hits,
            "subtle_ai_hits": subtle_hits,
            "not_x_but_y": not_but_hits,
            "not_only_but": not_only_hits,
            "past_vs_now": past_now_hits,
            "jinxing_verb": jinxing_hits,
            "stacked_de": stacked_de_hits,
            "dash_per_1k": dash_per_k,
            "exclaim_per_1k": exclaim_per_k,
            "bold_per_1k": bold_per_k,
            "sentence_cv": cv,
            "reader_meta_leaks": len(meta_leaks),
        },
        "issues_preview": issues[:12],
        "meta_leaks": meta_leaks[:12],
    }


def main():
    parser = argparse.ArgumentParser(description="Score prose for AI slop and human-voice quality.")
    parser.add_argument("target", help="Markdown/text file or directory to inspect")
    parser.add_argument("--min-score", type=float, default=85.0, help="Pass threshold (default: 85)")
    parser.add_argument("--reader-mode", action="store_true", help="Also fail on internal workflow/AI-tool jargon leaks")
    parser.add_argument("--tweet-mode", action="store_true", help="Enable short-tweet tension, preachy-closer and length checks")
    parser.add_argument("--json", action="store_true", help="Output JSON")
    args = parser.parse_args()

    t = Path(args.target)
    files = [t] if t.is_file() else sorted(p for p in t.rglob("*.md") if ".git" not in p.parts)
    results = [analyze_file(f, reader_mode=args.reader_mode, tweet_mode=args.tweet_mode) for f in files]

    if args.json:
        print(json.dumps(results, ensure_ascii=False, indent=2))
    else:
        for r in results:
            status = "PASS" if r["score"] >= args.min_score else "WARN"
            m = r["metrics"]
            print(
                f"[{status}] {r['score']:5.1f}/100 | {Path(r['file']).name} "
                f"(zh={r['zh_chars']}, banned={m['banned_hits']}, not_but={m['not_x_but_y']}, "
                f"dash/k={m['dash_per_1k']}, !/k={m['exclaim_per_1k']}, cv={m['sentence_cv']}, meta={m['reader_meta_leaks']})"
            )
            for iss in r["issues_preview"][:5]:
                print(f"    L{iss['line']} [{iss['type']}] {iss['token']} -> {iss['snippet']}")
            for ml in r["meta_leaks"][:5]:
                print(f"    L{ml['line']} [READER_META_LEAK] {ml['token']} -> {ml['snippet']}")

    failed = [r for r in results if r["score"] < args.min_score]
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
