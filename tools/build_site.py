#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build_site.py — DeepRead Studio v4.0 Zero-Backend Static Interactive Magazine Engine.

Pure Python standard library (zero third-party Markdown dependencies).
Converts `examples/<slug>/episodes/*.md` and `assets/*` into a standalone,
GitHub Pages-ready multi-book editorial reading platform under `docs/`:
  - docs/index.html                  (Private study)
  - docs/bookshelf.html              ( 4-volume 24-episode visual magazine cover)
  - docs/dashboard.html          (Global Case War Room: character network, 15-yr timeline, 106.8B flow)
  - docs/ep01.html .. ep24.html  (Longform reading pages with progress, quote clipper & 12 sandboxes)
  - docs/library.json            (Extensible multi-book publisher catalog)
  - docs/search_index.json       (Static full-text search index for Ctrl/Cmd+K modal)
  - docs/assets/*                (Copied .png / .jpg / .jpeg / .webp / .svg visual assets)
  - docs/style.css               (Paper-ink light / darkroom dark editorial stylesheet)
  - docs/sandboxes.js            (Global UI + War Room + 12 native JS interactive experiments)
  - docs/.nojekyll

Usage:
  python tools/build_site.py
  python tools/build_site.py --book-dir examples/tokeru-daio-paper --out-dir docs
"""

from __future__ import annotations

import argparse
import html
import json
import re
import shutil
import sys
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent.parent
TOOLS_DIR = Path(__file__).resolve().parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))
from bookshelf_template import render_sanctuary_bookshelf_html  # noqa: E402
from build_book2_public import build_book2_public  # noqa: E402
from pack_books import pack_books, SCRIPTS
from daio_sources import DRAWERS, add_sources
from reader_ui import READER_DIALOGS, SHARE_EPISODE, reader_nav, reserve_illustrations  # noqa: E402

DEFAULT_BOOK_DIR = ROOT / "examples" / "tokeru-daio-paper"
DEFAULT_OUT_DIR = ROOT / "docs"
REPO_URL = "https://github.com/goupenguin/deepread-studio"
AUTHOR_NAME = "挖矿小企鹅"
AUTHOR_X_HANDLE = "@goupenguin"
AUTHOR_X_URL = "https://x.com/goupenguin"

# Optional Cloudflare Worker endpoint for real-time per-page views + live concurrent readers.
# Leave empty ("") to automatically fall back to Busuanzi real cumulative per-page views on GitHub Pages.
# Once you deploy `worker/stats-worker.js`, paste e.g. "https://deepread-stats.<subdomain>.workers.dev/api/stats"
STATS_API_URL = "https://deepread-stats.freshfeed.workers.dev/api/stats"

SERIES_TITLE = "天价赌局：全球真实豪赌与崩盘实录"
SERIES_SUBTITLE = "真实崩盘档案 × 赌博心理学 × 神经科学交叉精读书系"

# Minimalist 1.25px monochrome editorial SVG icons (matching sanctuary bookshelf visual language)
UI_SHELF_SVG = '<svg class="ed-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 3h3v10h-3zM6.5 3h3v10h-3zM10.5 3.6l2.6-.5 1.4 9.6-2.6.5z"/></svg>'
UI_SEARCH_SVG = '<svg class="ed-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.2" cy="7.2" r="4.4"/><path d="M10.5 10.5L13.6 13.6"/></svg>'
UI_BM_SVG = '<svg class="ed-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.2 2.6h7.6v11L8 10.7l-3.8 2.9v-11Z"/></svg>'
UI_MENU_SVG = '<svg class="ed-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" aria-hidden="true"><path d="M2.6 4.2h10.8M2.6 8h10.8M2.6 11.8h10.8"/></svg>'
UI_MUTE_SVG = '<svg class="ed-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.2h2.4L8.6 3.5v9L5.4 9.8H3V6.2Z"/><path d="M11.2 6.2l2.5 3.6M13.7 6.2l-2.5 3.6"/></svg>'
UI_SOUND_SVG = '<svg class="ed-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.2h2.4L8.6 3.5v9L5.4 9.8H3V6.2Z"/><path d="M11 5.8a3.2 3.2 0 0 1 0 4.4"/><path d="M12.7 4.2a5.4 5.4 0 0 1 0 7.6"/></svg>'

# Multi-book digital publisher catalog (written to docs/library.json & rendered in index.html)
# Note: Upcoming issues stay intentionally sealed/mysterious until published.
BOOKS_CATALOG: list[dict[str, Any]] = [
    {
        "slug": "tokeru-daio-paper",
        "issue": "创刊 01 号",
        "protagonist": "井川意高",
        "source_book": "《熔ける》＋《熔ける 再び》",
        "title": "百亿深渊",
        "short_title": "百亿深渊",
        "subtitle": "大王制纸第三代掌门人井川意高如何把 106.8 亿日元融化在牌桌上",
        "neuro_focus": "筹码痛感脱敏 × 熬夜脑岛宕机 × 前景理论参照点锁定 × 多巴胺剪刀差",
        "status": "published",
        "status_label": "已完结 · 全 4 卷 24 集",
        "volumes_count": 4,
        "planned_episodes": 24,
        "fx_base": "1 美元 = 80 日元 = 6.8 人民币",
        "cover_image": "./assets/book_cover_abyss.png",
        "cover_theme": "cover-theme-1",
        "entry_url": "bookshelf.html",
        "dashboard_url": "dashboard.html",
    },
    {
        "slug": "mizuhara-homeplate",
        "issue": "第 02 号",
        "protagonist": "水原一平",
        "source_book": "美国加州中区联邦法院 16 份公开案卷（189 页）",
        "title": "本垒失守：大谷翔平如何被最信任的贴身翻译从私人账户掏空 1,697 万美元",
        "short_title": "本垒失守",
        "subtitle": "大谷翔平最信任的贴身翻译，从尾号 5848 工资户冒名打通 24 通银行电话、累计下注约 19,000 次、盗转 1,697.5 万美元（=25.46 亿日元=1.22 亿元人民币），最终获刑 57 个月。",
        "neuro_focus": "脑岛痛觉消音 × 50% 悬念多巴胺峰值 × 渴望/快感剪刀差 × ACC 追损失灵 × 奖赏钝化",
        "status": "published",
        "status_label": "已完结 · 全 2 卷 8 章",
        "volumes_count": 2,
        "planned_episodes": 8,
        "fx_base": "1 美元 = 150 日元 = 7.20 人民币",
        "cover_image": "./assets/book_cover_homeplate.png",
        "cover_theme": "cover-theme-2",
        "entry_url": "mizuhara/index.html",
        "dashboard_url": "mizuhara/index.html",
    },
    {
        "slug": "mystery-03",
        "issue": "第 03 号 · 待揭晓",
        "protagonist": "神秘档案 NO.03",
        "source_book": "外文原著精读 · 封存中",
        "title": "未公开档案：待启封",
        "short_title": "神秘档案 03",
        "subtitle": "全新样本正在核验一手资料，成书后将同步配齐专属人物图谱、时间轴与原生交互实验台，直接上架本座书架。",
        "neuro_focus": "全新行为金融与大脑机制专题 · 敬请期待",
        "status": "upcoming",
        "status_label": "敬请期待",
        "volumes_count": 0,
        "planned_episodes": 0,
        "fx_base": "随刊公布",
        "cover_image": "",
        "cover_theme": "cover-theme-3",
        "entry_url": "",
        "dashboard_url": "",
    },
    {
        "slug": "mystery-04",
        "issue": "第 04 号 · 待揭晓",
        "protagonist": "神秘档案 NO.04",
        "source_book": "外文原著精读 · 封存中",
        "title": "未公开档案：待启封",
        "short_title": "神秘档案 04",
        "subtitle": "系列持续更新，每一册只讲一种截然不同的真实博弈命运与脑科学切片，欢迎在 X 上留言推荐你想看的外文神书。",
        "neuro_focus": "全新跨学科实验模块 · 敬请期待",
        "status": "upcoming",
        "status_label": "敬请期待",
        "volumes_count": 0,
        "planned_episodes": 0,
        "fx_base": "随刊公布",
        "cover_image": "",
        "cover_theme": "cover-theme-4",
        "entry_url": "",
        "dashboard_url": "",
    },
]

# 4-Volume structure for Issue 01 (6 episodes per volume, 24 episodes total)
VOLUMES_CATALOG: list[dict[str, Any]] = [
    {
        "vol_id": "vol1",
        "vol_num": 1,
        "ep_start": 1,
        "ep_end": 6,
        "range_label": "第 01–06 集",
        "short_title": "第一卷｜熔炉与前半生",
        "full_title": "第 01–06 集：第一卷｜熔炉与前半生",
        "subtitle": "从新加坡 48 小时百亿豪赌倒带，拆开澳门叠码信贷、爱媛铁腕家风、900 亿赤字翻身仗与多巴胺阈值失控。",
        "cover_file": "vol1_cover_singapore.jpg",
        "fallback_theme": "vol-theme-1",
    },
    {
        "vol_id": "vol2",
        "vol_num": 2,
        "ep_start": 7,
        "ep_end": 12,
        "range_label": "第 07–12 集",
        "short_title": "第二卷｜雪崩、特搜部与铁窗",
        "full_title": "第 07–12 集：第二卷｜雪崩、特搜部与铁窗",
        "subtitle": "直击 7 家子公司 106.8 亿日元抽血账本、内控全面失守、东京地检特搜部立案、长野铁窗与博彩数学真相。",
        "cover_file": "vol2_cover_courthouse.jpg",
        "fallback_theme": "vol-theme-2",
    },
    {
        "vol_id": "vol3",
        "vol_num": 3,
        "ep_start": 13,
        "ep_end": 18,
        "range_label": "第 13–18 集",
        "short_title": "第三卷｜复赌、十年商战与股权清洗",
        "full_title": "第 13–18 集：第三卷｜复赌、十年商战与股权清洗",
        "subtitle": "出狱后华克山庄 30 天从 3000 万飙到 9 亿再归零；与此同时，东京总部正上演 300 亿可转债股权攻防战。",
        "cover_file": "vol3_cover_boardroom.jpg",
        "fallback_theme": "vol-theme-3",
    },
    {
        "vol_id": "vol4",
        "vol_num": 4,
        "ep_start": 19,
        "ep_end": 24,
        "range_label": "第 19–24 集",
        "short_title": "第四卷｜全球对照、流量下半场与普通人护身符",
        "full_title": "第 19–24 集：第四卷｜全球对照、流量下半场与普通人护身符",
        "subtitle": "把井川放进水原一平、巴林银行与 Archegos 全球爆仓坐标系，复盘自媒体下半场，落脚普通人 6 道硬防线。",
        "cover_file": "vol4_cover_neon_phone.jpg",
        "fallback_theme": "vol-theme-4",
    },
]

# 12 Native JS Interactive Experiments mapped to exact episodes in the 24-episode edition
SANDBOX_CATALOG: dict[str, dict[str, str]] = {
    "ep01": {
        "title": "筹码脱敏与参照点锁定模拟器",
        "subtitle": "拖动赢钱峰值与回撤幅度，看大脑如何把最高点锁成“本来就属于我的钱”",
    },
    "ep02": {
        "title": "“魔法时刻”与大数吞噬 500 把实验台",
        "subtitle": "按 1.06% 庄家优势连打 20 / 100 / 500 把，看短期暴涨如何被长期抽水抹平",
    },
    "ep05": {
        "title": "控制错觉小测试（技能盘 vs 随机盘）",
        "subtitle": "3 道 10 秒直觉选择，测出你在“技能盘”与“随机盘”之间的心理落差",
    },
    "ep06": {
        "title": "多巴胺阈值爬升与“想要/喜欢”剪刀差演示器",
        "subtitle": "滑动累计下注与连赢次数，看单把胃口如何被推高、“想要”与“快乐”如何分叉",
    },
    "ep07": {
        "title": "7 家公司的借款账本",
        "subtitle": "拖动月份，点公司查 26 笔放款和 9 笔还本。紫线标出经爱璐儿商工转账的部分。",
    },
    "ep08": {
        "title": "企业内控与审计失守模拟器",
        "subtitle": "逐一开关 5 道企业防线，实时测算违规拆借能藏匿几个月才会被发现",
    },
    "ep12": {
        "title": "四大博彩隐形抽水对比器",
        "subtitle": "输入本金并拖动轮次，对比彩票（55%）、赛马（25%）、柏青哥（15%）与赌场（1.06%）的衰减曲线",
    },
    "ep14": {
        "title": "华克山庄 30 天过山车与冷热共情仪表盘",
        "subtitle": "从 Day 1 的 3000 万到 Day 4 的 9 亿再到 Day 30 归零，看冷静誓言在牌桌前如何瓦解",
    },
    "ep16": {
        "title": "300 亿可转债股权稀释模拟器",
        "subtitle": "拖动转股价和转股比例，看假设持股 21.2% 的股东何时会跌破 20%",
    },
    "ep18": {
        "title": "熬夜＋连胜大脑三区与双激素驾驶舱",
        "subtitle": "同时拖动清醒时长、连赢把数与已亏金额，观察前额叶刹车、脑岛警报与冲动油门的实时失衡",
    },
    "ep20": {
        "title": "井川 × 水原一平 × 里森 × 比尔·黄 四大爆仓案交互对照台",
        "subtitle": "切换四桩历史大案，横向拆解涉案金额、杠杆/赊账来源、单点风控漏洞与共同心理机制",
    },
    "ep24": {
        "title": "普通人防失控 6 道“笨规矩”自检清单",
        "subtitle": "逐项勾选个人防线，实时生成评估结果并一键复制个人防熔断契约",
    },
}

IMAGE_ALT_CLEAN_RE = re.compile(
    r"^(?:2x\s*超清卡|2x\s*Retina\s*静?卡|静态?图卡|信息卡)[①②③④⑤⑥⑦⑧⑨0-9]*\s*[｜|：:\-—]?\s*",
    re.IGNORECASE,
)


@dataclass
class SectionAnchor:
    anchor_id: str
    title: str


@dataclass
class EpisodeDoc:
    ep_key: str          # e.g. "ep01"
    ep_num: int          # e.g. 1
    out_filename: str    # e.g. "ep01.html"
    source_path: Path
    title: str
    display_title: str
    excerpt: str
    reading_minutes: int
    char_count: int
    html_body: str
    raw_md: str
    vol_id: str
    vol_short_title: str
    sections: list[SectionAnchor] = field(default_factory=list)
    has_sandbox: bool = False


def load_book_config(book_dir: Path) -> dict[str, Any]:
    """Load per-book configuration from `book.json` if present, else fall back to built-in Issue 01 defaults."""
    cfg_path = book_dir / "book.json"
    if cfg_path.exists():
        data = json.loads(cfg_path.read_text(encoding="utf-8"))
        if isinstance(data, dict):
            return data
    return {
        "slug": book_dir.name,
        "issue": BOOKS_CATALOG[0]["issue"],
        "title": BOOKS_CATALOG[0]["title"],
        "short_title": BOOKS_CATALOG[0]["short_title"],
        "hero_lead": BOOKS_CATALOG[0]["subtitle"],
        "fx_base": BOOKS_CATALOG[0]["fx_base"],
        "cover_image": "book_cover_abyss.png",
        "root_output": True,
        "volumes": VOLUMES_CATALOG,
        "sandboxes": SANDBOX_CATALOG,
        "entities": [],
    }


def _find_volume_for_ep(ep_num: int, volumes: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    vols = volumes or VOLUMES_CATALOG
    for vol in vols:
        if vol["ep_start"] <= ep_num <= vol["ep_end"]:
            return vol
    return vols[-1]


def _clean_caption(alt_text: str) -> str:
    cleaned = IMAGE_ALT_CLEAN_RE.sub("", alt_text.strip()).strip()
    cleaned = re.sub(r"\b2x\s*Retina\b", "", cleaned, flags=re.IGNORECASE).strip()
    return cleaned or "专题图示"


def _rewrite_asset_src(raw_src: str) -> str:
    src = raw_src.strip()
    if re.match(r"^(?:https?:)?//|^data:", src, re.IGNORECASE):
        return src
    norm = src.replace("\\", "/")
    if "/assets/" in norm:
        return "./assets/" + norm.split("/assets/", 1)[1]
    if norm.startswith("assets/"):
        return "./" + norm
    return norm


def _render_inline(text: str) -> str:
    """Convert inline Markdown constructs safely with HTML escaping."""
    code_tokens: list[str] = []

    def _stash_code(match: re.Match[str]) -> str:
        code_html = f"<code>{html.escape(match.group(1))}</code>"
        idx = len(code_tokens)
        code_tokens.append(code_html)
        return f"\x00CODE{idx}\x00"

    text = re.sub(r"`([^`\n]+)`", _stash_code, text)
    escaped = html.escape(text, quote=True)

    # Inline images ![alt](src)
    def _repl_img(m: re.Match[str]) -> str:
        alt = _clean_caption(html.unescape(m.group(1)))
        src = _rewrite_asset_src(html.unescape(m.group(2)))
        return (
            f'<img class="inline-img" src="{html.escape(src, quote=True)}" '
            f'alt="{html.escape(alt, quote=True)}" loading="lazy">'
        )

    escaped = re.sub(r"!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)", _repl_img, escaped)

    # Links [label](url) — auto-normalize internal ./epXX_*.md links to epXX.html
    def _repl_link(m: re.Match[str]) -> str:
        label = m.group(1)
        href = html.unescape(m.group(2)).strip()
        m_ep_md = re.match(r"^(?:\./)?ep0*(\d+)(?:_[^#?]*)?\.md(#.*)?$", href, re.IGNORECASE)
        if m_ep_md:
            href = f"ep{int(m_ep_md.group(1)):02d}.html{m_ep_md.group(2) or ''}"
        is_ext = href.startswith(("http://", "https://"))
        extra = ' target="_blank" rel="noopener noreferrer"' if is_ext else ""
        return f'<a href="{html.escape(href, quote=True)}"{extra}>{label}</a>'

    escaped = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", _repl_link, escaped)

    # Bold + italic, bold, italic, strikethrough
    escaped = re.sub(r"\*\*\*([^\*\n]+?)\*\*\*", r"<strong><em>\1</em></strong>", escaped)
    escaped = re.sub(r"\*\*([^\*\n]+?)\*\*", r"<strong>\1</strong>", escaped)
    escaped = re.sub(r"__([^_\n]+?)__", r"<strong>\1</strong>", escaped)
    escaped = re.sub(r"(?<!\*)\*([^\*\n]+?)\*(?!\*)", r"<em>\1</em>", escaped)
    escaped = re.sub(r"~~([^~\n]+?)~~", r"<del>\1</del>", escaped)

    for idx, code_html in enumerate(code_tokens):
        escaped = escaped.replace(f"\x00CODE{idx}\x00", code_html)
    return escaped


def _split_table_row(line: str) -> list[str]:
    stripped = line.strip()
    if stripped.startswith("|"):
        stripped = stripped[1:]
    if stripped.endswith("|"):
        stripped = stripped[:-1]
    cells: list[str] = []
    buf: list[str] = []
    i = 0
    while i < len(stripped):
        if stripped[i] == "\\" and i + 1 < len(stripped) and stripped[i + 1] == "|":
            buf.append("|")
            i += 2
        elif stripped[i] == "|":
            cells.append("".join(buf).strip())
            buf = []
            i += 1
        else:
            buf.append(stripped[i])
            i += 1
    cells.append("".join(buf).strip())
    return cells


def _is_table_sep(line: str) -> bool:
    s = line.strip()
    if "|" not in s:
        return False
    cells = _split_table_row(s)
    if not cells:
        return False
    return all(bool(re.match(r"^:?-{2,}:?$", c.replace(" ", ""))) for c in cells)


def _parse_alignments(sep_line: str) -> list[str]:
    aligns: list[str] = []
    for cell in _split_table_row(sep_line):
        c = cell.replace(" ", "")
        if c.startswith(":") and c.endswith(":"):
            aligns.append("center")
        elif c.endswith(":"):
            aligns.append("right")
        else:
            aligns.append("left")
    return aligns


class MarkdownConverter:
    """Zero-dependency editorial Markdown to HTML converter."""

    def __init__(self, ep_key: str = "") -> None:
        self.ep_key = ep_key
        self.title: str = ""
        self.excerpt: str = ""
        self.sections: list[SectionAnchor] = []
        self._sec_counter = 0

    def convert(self, md_text: str) -> str:
        lines = md_text.replace("\r\n", "\n").replace("\r", "\n").split("\n")
        return self._render_blocks(lines, top_level=True)

    def _render_blocks(self, lines: list[str], top_level: bool = False) -> str:
        out: list[str] = []
        i = 0
        n = len(lines)

        while i < n:
            line = lines[i]
            stripped = line.strip()

            if not stripped:
                i += 1
                continue

            # Fenced code block
            fence_m = re.match(r"^(`{3,}|~{3,})\s*([A-Za-z0-9_+-]*)\s*$", stripped)
            if fence_m:
                fence_char = fence_m.group(1)[0]
                fence_len = len(fence_m.group(1))
                lang = fence_m.group(2)
                code_lines: list[str] = []
                i += 1
                while i < n:
                    if re.match(rf"^{re.escape(fence_char)}{{{fence_len},}}\s*$", lines[i].strip()):
                        i += 1
                        break
                    code_lines.append(lines[i])
                    i += 1
                cls = f' class="language-{html.escape(lang)}"' if lang else ""
                code_body = html.escape("\n".join(code_lines))
                out.append(f"<pre><code{cls}>{code_body}</code></pre>")
                continue

            # Horizontal rule
            if re.match(r"^(?:[-*_]\s*){3,}$", stripped):
                out.append('<hr class="editorial-rule">')
                i += 1
                continue

            # Standalone image line -> lightbox-enabled editorial figure
            img_m = re.match(r'^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)\s*$', stripped)
            if img_m:
                raw_alt = img_m.group(1)
                raw_src = img_m.group(2)
                caption = _clean_caption(raw_alt)
                src = _rewrite_asset_src(raw_src)
                src_esc = html.escape(src, quote=True)
                cap_esc = html.escape(caption, quote=True)
                out.append(
                    '<figure class="editorial-figure">'
                    f'<button type="button" class="figure-trigger" data-lightbox-src="{src_esc}" '
                    f'data-lightbox-caption="{cap_esc}" aria-label="点击放大查看：{cap_esc}">'
                    f'<img src="{src_esc}" alt="{cap_esc}" loading="lazy">'
                    '<span class="figure-zoom-hint">点击放大</span>'
                    "</button>"
                    f"<figcaption>{cap_esc}</figcaption>"
                    "</figure>"
                )
                i += 1
                continue

            # ATX Headings
            head_m = re.match(r"^(#{1,6})\s+(.+?)\s*#*\s*$", stripped)
            if head_m:
                level = len(head_m.group(1))
                raw_heading = head_m.group(2).strip()
                if top_level and level == 1 and not self.title:
                    self.title = raw_heading
                    i += 1
                    continue
                if level == 2 and top_level:
                    self._sec_counter += 1
                    aid = f"sec-{self._sec_counter}"
                    plain_h = re.sub(r"\*\*|__|`|~~", "", raw_heading)
                    self.sections.append(SectionAnchor(anchor_id=aid, title=plain_h))
                    out.append(f'<h2 id="{aid}">{_render_inline(raw_heading)}</h2>')
                else:
                    out.append(f"<h{level}>{_render_inline(raw_heading)}</h{level}>")
                i += 1
                continue

            # Blockquote
            if stripped.startswith(">"):
                quote_lines: list[str] = []
                while i < n and lines[i].strip().startswith(">"):
                    q = re.sub(r"^\s*>\s?", "", lines[i])
                    quote_lines.append(q)
                    i += 1
                inner = self._render_blocks(quote_lines, top_level=False)
                out.append(f"<blockquote>{inner}</blockquote>")
                continue

            # GFM Table
            if "|" in stripped and i + 1 < n and _is_table_sep(lines[i + 1]):
                headers = _split_table_row(lines[i])
                aligns = _parse_alignments(lines[i + 1])
                i += 2
                rows: list[list[str]] = []
                while i < n and lines[i].strip() and "|" in lines[i]:
                    rows.append(_split_table_row(lines[i]))
                    i += 1
                ths = []
                for idx, cell in enumerate(headers):
                    al = aligns[idx] if idx < len(aligns) else "left"
                    ths.append(f'<th style="text-align:{al}">{_render_inline(cell)}</th>')
                body_rows = []
                for row in rows:
                    tds = []
                    for idx in range(len(headers)):
                        val = row[idx] if idx < len(row) else ""
                        al = aligns[idx] if idx < len(aligns) else "left"
                        tds.append(f'<td style="text-align:{al}">{_render_inline(val)}</td>')
                    body_rows.append("<tr>" + "".join(tds) + "</tr>")
                out.append(
                    '<div class="table-wrap"><table>'
                    "<thead><tr>" + "".join(ths) + "</tr></thead>"
                    "<tbody>" + "".join(body_rows) + "</tbody>"
                    "</table></div>"
                )
                continue

            # Unordered or Ordered List
            ul_m = re.match(r"^\s*[-*+]\s+(.+)$", line)
            ol_m = re.match(r"^\s*\d+[.)]\s+(.+)$", line)
            if ul_m or ol_m:
                is_ol = bool(ol_m)
                tag = "ol" if is_ol else "ul"
                item_pat = re.compile(r"^\s*\d+[.)]\s+(.+)$") if is_ol else re.compile(r"^\s*[-*+]\s+(.+)$")
                items: list[str] = []
                while i < n:
                    cur = lines[i]
                    m = item_pat.match(cur)
                    if m:
                        items.append(m.group(1).strip())
                        i += 1
                    elif items and cur.startswith(("  ", "\t")) and cur.strip():
                        items[-1] += " " + cur.strip()
                        i += 1
                    else:
                        break
                lis = "".join(f"<li>{_render_inline(it)}</li>" for it in items)
                out.append(f"<{tag}>{lis}</{tag}>")
                continue

            # Paragraph
            para_lines: list[str] = []
            while i < n:
                cur = lines[i]
                cs = cur.strip()
                if not cs:
                    break
                if (
                    re.match(r"^#{1,6}\s+", cs)
                    or re.match(r"^(`{3,}|~{3,})", cs)
                    or re.match(r"^(?:[-*_]\s*){3,}$", cs)
                    or cs.startswith(">")
                    or re.match(r"^\s*[-*+]\s+", cur)
                    or re.match(r"^\s*\d+[.)]\s+", cur)
                    or re.match(r'^!\[[^\]]*\]\([^)\s]+(?:\s+"[^"]*")?\)\s*$', cs)
                    or ("|" in cs and i + 1 < n and _is_table_sep(lines[i + 1]))
                ):
                    break
                para_lines.append(cs)
                i += 1

            if para_lines:
                joined = " ".join(para_lines)
                if top_level and not self.excerpt and len(re.sub(r"\s+", "", joined)) >= 24:
                    plain = re.sub(r"\*\*|__|`|~~|\[([^\]]+)\]\([^)]+\)", r"\1", joined)
                    self.excerpt = plain[:118] + ("…" if len(plain) > 118 else "")
                out.append(f"<p>{_render_inline(joined)}</p>")

        return "\n".join(out)


def _strip_md_for_search(text: str) -> str:
    text = re.sub(r"```[\s\S]*?```", " ", text)
    text = re.sub(r"!\[([^\]]*)\]\([^)]+\)", " ", text)
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    text = re.sub(r"[#>*`~_|]+", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def _build_search_index(episodes: list[EpisodeDoc]) -> dict[str, Any]:
    """Full chapter text, with section links into the published reader."""
    entries: list[dict[str, Any]] = []

    # Episode entries sliced by H2 section for pinpoint anchor jumps
    for ep in episodes:
        lines = ep.raw_md.replace("\r\n", "\n").replace("\r", "\n").split("\n")
        sec_idx = 0
        cur_anchor = ""
        cur_heading = ep.display_title
        buf: list[str] = []

        def _flush() -> None:
            plain = _strip_md_for_search("\n".join(buf))
            if not plain and cur_anchor:
                return
            url = f"{ep.out_filename}#{cur_anchor}" if cur_anchor else ep.out_filename
            entries.append(
                {
                    "id": f"{ep.ep_key}:{cur_anchor or 'intro'}",
                    "type": "episode",
                    "ep_key": ep.ep_key,
                    "badge": f"EP {ep.ep_num:02d}",
                    "volume": ep.vol_short_title,
                    "title": ep.display_title,
                    "heading": cur_heading,
                    "url": url,
                    "text": plain,
                }
            )

        for line in lines:
            st = line.strip()
            h1 = re.match(r"^#\s+.+$", st)
            if h1 and sec_idx == 0 and not buf:
                continue
            h2 = re.match(r"^##\s+(.+?)\s*#*\s*$", st)
            if h2:
                if buf:
                    _flush()
                sec_idx += 1
                cur_anchor = f"sec-{sec_idx}"
                cur_heading = re.sub(r"\*\*|__|`|~~", "", h2.group(1).strip())
                buf = []
            else:
                buf.append(line)
        if buf or sec_idx == 0:
            _flush()

    return {
        "book": BOOKS_CATALOG[0]["title"],
        "total_episodes": len(episodes),
        "entries": entries,
    }


def _inject_sandbox_slot(body_html: str, ep_key: str) -> str:
    """Place the interactive experiment container gracefully after the first major section."""
    if ep_key not in SANDBOX_CATALOG:
        return body_html
    meta = SANDBOX_CATALOG[ep_key]
    slot_html = (
        f'\n<section class="sandbox-card" data-sandbox="{ep_key}" aria-label="{html.escape(meta["title"], quote=True)}">'
        '<div class="sandbox-head">'
        '<span class="sandbox-badge">互动实验台</span>'
        f'<h3 class="sandbox-title">{html.escape(meta["title"])}</h3>'
        f'<p class="sandbox-sub">{html.escape(meta["subtitle"])}</p>'
        "</div>"
        f'<div class="sandbox-mount" id="sandbox-{ep_key}"></div>'
        "</section>\n"
    )
    h2_matches = list(re.finditer(r"<h2\b[^>]*>", body_html))
    if len(h2_matches) >= 2:
        pos = h2_matches[1].start()
        return body_html[:pos] + slot_html + body_html[pos:]
    if len(h2_matches) == 1:
        pos = h2_matches[0].start()
        return body_html[:pos] + slot_html + body_html[pos:]
    return slot_html + body_html


def _extract_episode_number(path: Path, fallback_idx: int) -> int:
    m = re.search(r"ep0*(\d+)", path.stem, re.IGNORECASE)
    if m:
        return int(m.group(1))
    m2 = re.search(r"(\d+)", path.stem)
    return int(m2.group(1)) if m2 else fallback_idx


def _clean_display_title(raw_title: str, ep_num: int) -> str:
    t = re.sub(r"^[\U0001F300-\U0001FAFF\u2600-\u27BF\s]+", "", raw_title).strip()
    t = re.sub(r"^第\s*\d+\s*集\s*[｜|：:\-—]?\s*", "", t).strip()
    return t or f"第 {ep_num:02d} 集"


def load_episodes(episodes_dir: Path) -> list[EpisodeDoc]:
    if not episodes_dir.exists():
        return []
    md_files = sorted(episodes_dir.glob("*.md"), key=lambda p: (_extract_episode_number(p, 999), p.name))
    docs: list[EpisodeDoc] = []

    for idx, md_path in enumerate(md_files, 1):
        ep_num = _extract_episode_number(md_path, idx)
        ep_key = f"ep{ep_num:02d}"
        raw_md = md_path.read_text(encoding="utf-8", errors="replace")

        converter = MarkdownConverter(ep_key=ep_key)
        body_html = converter.convert(raw_md)
        body_html = _inject_sandbox_slot(body_html, ep_key)

        raw_title = converter.title or md_path.stem
        display_title = _clean_display_title(raw_title, ep_num)
        zh_chars = len(re.findall(r"[\u4e00-\u9fff]", raw_md))
        en_words = len(re.findall(r"\b[A-Za-z]{2,}\b", raw_md))
        total_units = zh_chars + en_words
        reading_mins = max(1, round(total_units / 450))
        vol = _find_volume_for_ep(ep_num)

        docs.append(
            EpisodeDoc(
                ep_key=ep_key,
                ep_num=ep_num,
                out_filename=f"{ep_key}.html",
                source_path=md_path,
                title=raw_title,
                display_title=display_title,
                excerpt=converter.excerpt or "深入原书现场与外部卷宗的逐章纪实精读。",
                reading_minutes=reading_mins,
                char_count=zh_chars,
                html_body=body_html,
                raw_md=raw_md,
                vol_id=vol["vol_id"],
                vol_short_title=vol["short_title"],
                sections=converter.sections,
                has_sandbox=(ep_key in SANDBOX_CATALOG),
            )
        )
    return docs


X_SVG = (
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">'
    '<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>'
    "</svg>"
)

GITHUB_SVG = (
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">'
    '<path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55 '
    '0-.27-.01-1-.02-1.96-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 '
    '1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 '
    '0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.21-1.49 '
    '3.18-1.18 3.18-1.18.63 1.59.23 2.77.11 3.06.74.81 1.19 1.84 1.19 3.1 0 4.41-2.69 5.39-5.26 5.67.42.36.79 '
    '1.07.79 2.16 0 1.56-.01 2.82-.01 3.2 0 .31.21.66.79.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/>'
    "</svg>"
)


def _render_sidebar(episodes: list[EpisodeDoc], active_key: str) -> str:
    total_eps = len(episodes) or 24
    items: list[str] = [
        f'<a class="nav-item nav-home-study{" active" if active_key == "bookshelf" else ""}" href="index.html">'
        '<span class="nav-num">← 首页</span><span class="nav-label">返回私人书房</span></a>',
        f'<a class="nav-item{" active" if active_key == "index" else ""}" href="bookshelf.html">'
        '<span class="nav-num">目录</span><span class="nav-label">01 号 · 《百亿深渊》封面</span></a>',
        '<a class="nav-item" href="mizuhara/index.html">'
        '<span class="nav-num">02 号</span><span class="nav-label">翻看第二册《本垒失守》</span></a>',
    ]

    # Group episodes by volume for crisp navigation
    by_vol: dict[str, list[EpisodeDoc]] = {}
    for ep in episodes:
        by_vol.setdefault(ep.vol_id, []).append(ep)

    for vol in VOLUMES_CATALOG:
        vol_eps = by_vol.get(vol["vol_id"], [])
        if not vol_eps:
            continue
        items.append(f'<div class="nav-vol-head">{html.escape(vol["short_title"])}</div>')
        for ep in vol_eps:
            is_active = ep.ep_key == active_key
            badge = '<span class="nav-dot" title="含互动实验台"></span>' if ep.has_sandbox else ""
            items.append(
                f'<a class="nav-item{" active" if is_active else ""}" href="{ep.out_filename}" data-ep-nav="{ep.ep_key}">'
                f'<span class="nav-num">EP {ep.ep_num:02d}</span>'
                f'<span class="nav-label">{html.escape(ep.display_title)}</span>'
                '<span class="nav-read-mark" aria-hidden="true"></span>'
                f"{badge}</a>"
            )

    return (
        '<aside class="sidebar" id="sidebar" aria-label="章节目录">'
        '<div class="sidebar-head">'
        '<a class="brand" href="bookshelf.html">'
        '<span class="brand-kicker">天价赌局 · VOL. I</span>'
        '<span class="brand-title">百亿深渊 · 大王制纸百亿崩塌实录</span>'
        "</a>"
        '<button type="button" class="sidebar-close" id="sidebarClose" aria-label="关闭目录">✕</button>'
        "</div>"
        '<div class="sidebar-tools">'
        '<button type="button" class="tool-pill" data-open-search aria-label="全站搜索">'
        f'<span>{UI_SEARCH_SVG} 全站搜索</span><kbd>Ctrl+K</kbd>'
        "</button>"
        '<button type="button" class="tool-pill compact" data-open-bookmarks aria-label="我的书签与笔记">'
        f'{UI_BM_SVG}<span class="bm-badge" data-bm-count data-empty="1"></span>'
        "</button>"
        "</div>"
        '<div class="sidebar-progress">'
        '<div class="sp-row"><span>阅读进度</span><strong data-read-summary>已读 0 / '
        f"{total_eps} 集</strong></div>"
        '<div class="sp-track"><div class="sp-fill" data-read-bar style="width:0%"></div></div>'
        "</div>"
        f"{reader_nav()}"
        '<nav class="sidebar-nav">' + "".join(items) + "</nav>"
        '<div class="sidebar-foot">'
        f'<a class="sidebar-author-link" href="{AUTHOR_X_URL}" target="_blank" rel="noopener noreferrer" aria-label="关注作者 X {AUTHOR_X_HANDLE}">'
        f'<span class="sal-left">{X_SVG}<span>{AUTHOR_NAME} {AUTHOR_X_HANDLE}</span></span>'
        '<span class="sal-arrow">关注 →</span>'
        "</a>"
        '<button type="button" class="theme-btn" data-open-aa aria-label="打开阅读排版与护眼设置">'
        '<span class="theme-icon">Aa</span><span class="theme-text">排版 · 护眼 · 币种</span>'
        "</button>"
        "</div>"
        "</aside>"
        '<div class="sidebar-backdrop" id="sidebarBackdrop"></div>'
    )


def _render_shell(
    *,
    page_title: str,
    episodes: list[EpisodeDoc],
    active_key: str,
    main_html: str,
    footer_nav_html: str,
    page_kind: str = "article",
    vol_id: str = "",
    ep_meta: dict[str, str] | None = None,
    next_ep_url: str = "",
    prev_ep_url: str = "",
) -> str:
    sidebar_html = _render_sidebar(episodes, active_key)
    og_image = f"og/vol1-{active_key}.jpg" if ep_meta else "book_cover_abyss.png"
    show_lab = active_key in SANDBOX_CATALOG
    total_eps = len(episodes)
    ep_attrs = ""
    if ep_meta:
        ep_attrs = (
            f' data-ep-key="{html.escape(ep_meta["ep_key"], quote=True)}"'
            f' data-ep-label="{html.escape(ep_meta["ep_label"], quote=True)}"'
            f' data-ep-url="{html.escape(ep_meta["ep_url"], quote=True)}"'
        )
    vol_attr = f' data-vol="{html.escape(vol_id, quote=True)}"' if vol_id else ""
    ep_keys_json = html.escape(json.dumps([e.ep_key for e in episodes]), quote=True)

    # Bottom mobile reading bar (episode pages — clean 1.25px SVG icons, 44px touch targets)
    mobile_bottom_html = ""
    if page_kind == "episode":
        prev_btn = (
            f'<a class="mb-btn" href="{html.escape(prev_ep_url, quote=True)}" aria-label="上一集">‹ 上集</a>'
            if prev_ep_url
            else '<a class="mb-btn mb-study-btn" href="index.html" aria-label="返回私人书房">← 书房</a>'
        )
        next_btn = (
            f'<a class="mb-btn primary" href="{html.escape(next_ep_url, quote=True)}" aria-label="下一集">下集 ›</a>'
            if next_ep_url
            else '<a class="mb-btn primary" href="mizuhara/index.html" aria-label="继续读第二册">第二册 ›</a>'
        )
        mobile_bottom_html = f"""
  <nav class="mobile-bottom-bar" id="mobileBottomBar" aria-label="阅读快捷工具栏">
    {prev_btn}
    <button type="button" class="mb-btn" id="mobileBottomMenu" aria-label="目录">{UI_MENU_SVG} 目录</button>
    <button type="button" class="mb-btn" data-open-aa aria-label="排版与护眼">Aa</button>
    <button type="button" class="mb-btn" data-open-bookmarks aria-label="书签与批注">书签<span class="bm-badge" data-bm-count data-empty="1"></span></button>
    {next_btn}
  </nav>"""

    return f"""<!DOCTYPE html>
<html lang="zh-CN" data-theme="dark" data-ambient="warm" data-font="serif" data-size="17" data-lh="1.88" data-currency="JPY">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>{html.escape(page_title)}</title>
  <link rel="canonical" href="https://goupenguin.github.io/deepread-studio/{ep_meta["ep_url"] if ep_meta else "bookshelf.html"}">
  <meta property="og:url" content="https://goupenguin.github.io/deepread-studio/{ep_meta["ep_url"] if ep_meta else "bookshelf.html"}">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="{html.escape(SERIES_TITLE, quote=True)}">
  <meta property="og:title" content="{html.escape(page_title, quote=True)}">
  <meta property="og:image" content="https://goupenguin.github.io/deepread-studio/assets/{og_image}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:creator" content="{AUTHOR_X_HANDLE}">
  <meta name="twitter:title" content="{html.escape(page_title, quote=True)}">
  <meta name="twitter:image" content="https://goupenguin.github.io/deepread-studio/assets/{og_image}">
  <link rel="stylesheet" href="passage.css">
  <script src="passage.js" defer blocking="render"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="manifest" href="shelf.webmanifest">
<link rel="apple-touch-icon" href="shelf-192.png">
<link rel="stylesheet" media="print" onload="this.media='all'" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400&family=Noto+Serif+SC:wght@400;500;600;700;900&display=swap">
  <link rel="stylesheet" href="style.css">
  <link rel="stylesheet" href="brain-labs.css">
  <link rel="stylesheet" href="reader-pockets.css">
{'<link rel="stylesheet" href="lab-scenes.css">' if show_lab else ''}
{'<link rel="stylesheet" href="daio.css"><script defer src="daio.js"></script>' if active_key in DRAWERS else ''}
  <script>
    (function() {{
      try {{
        var root = document.documentElement;
        // Paint defaults immediately, but only a page the reader actually
        // opens may migrate settings. Respect a newer choice in another tab.
        function rememberDefault(key, before, value) {{
          function save() {{
            try {{
              if (localStorage.getItem(key) === before) localStorage.setItem(key, value);
            }} catch (e) {{}}
          }}
          if (document.prerendering) document.addEventListener('prerenderingchange', save, {{once:true}});
          else save();
        }}
        var t = localStorage.getItem('mag-theme');
        var themeGen = localStorage.getItem('mag-theme-gen');
        if (themeGen !== 'night') {{
          if (!t || t === 'light') {{
            root.setAttribute('data-theme', 'dark');
            rememberDefault('mag-theme', t, 'dark');
          }} else if (t === 'sepia' || t === 'dark' || t === 'oled') {{
            root.setAttribute('data-theme', t);
          }}
          rememberDefault('mag-theme-gen', themeGen, 'night');
        }} else if (t === 'light' || t === 'sepia' || t === 'dark' || t === 'oled') {{
          root.setAttribute('data-theme', t);
        }}
        var f = localStorage.getItem('mag-font');
        if (f === 'editorial' || f === 'serif' || f === 'sans') root.setAttribute('data-font', f);
        var s = localStorage.getItem('mag-size');
        if (s === '15' || s === '17' || s === '19' || s === '21') root.setAttribute('data-size', s);
        var lh = localStorage.getItem('mag-lh');
        if (lh === '1.72' || lh === '1.88' || lh === '2.05') root.setAttribute('data-lh', lh);
        var cur = localStorage.getItem('mag-currency');
        if (cur === 'JPY' || cur === 'USD' || cur === 'CNY') root.setAttribute('data-currency', cur);
        var sc = localStorage.getItem('mag-sidebar-collapsed');
        if (sc === '1' || (sc === null && '{page_kind}' === 'episode')) {{
          root.classList.add('sidebar-collapsed');
        }}
        var amb = localStorage.getItem('mag-ambient');
        var ambGen = localStorage.getItem('mag-ambient-gen');
        if (ambGen !== 'warm-default') {{
          if (!amb || amb === 'pure') {{
            root.setAttribute('data-ambient', 'warm');
            rememberDefault('mag-ambient', amb, 'warm');
          }} else if (amb === 'warm' || amb === 'rain') {{
            root.setAttribute('data-ambient', amb);
          }}
          rememberDefault('mag-ambient-gen', ambGen, 'warm-default');
        }} else if (amb === 'warm' || amb === 'rain' || amb === 'pure') {{
          root.setAttribute('data-ambient', amb);
        }}
        var roomScene = 'tokyo';
        var roomLight = 'on';
        var rs = localStorage.getItem('dr-study-scene');
        var rl = localStorage.getItem('dr-study-light');
        if (rs === 'locker' || rs === 'ginza' || rs === 'tokyo' || rs === 'mayfair' || rs === 'manhattan') roomScene = rs === 'ginza' ? 'locker' : rs;
        if (rl === 'on' || rl === 'off') roomLight = rl;
        root.setAttribute('data-room', roomScene);
        root.setAttribute('data-room-light', roomLight);
        var wideRoom = window.matchMedia && window.matchMedia('(min-width: 961px)').matches;
        var saveRoom = navigator.connection && navigator.connection.saveData;
        var themeNow = root.getAttribute('data-theme');
        var ambNow = root.getAttribute('data-ambient') || 'warm';
        if (wideRoom && !saveRoom && ambNow !== 'pure' && (themeNow === 'dark' || themeNow === 'oled')) {{
          var plate = 'bg_tokyo_warm.jpg';
          if (ambNow === 'rain') plate = 'bg_tokyo_neon.jpg';
          else if (roomScene === 'locker') plate = roomLight === 'off' ? 'bg_locker_dim.jpg' : 'bg_locker_warm.jpg';
          else if (roomScene === 'mayfair') plate = roomLight === 'off' ? 'bg_mayfair_dim.jpg' : 'bg_mayfair_warm.jpg';
          else if (roomScene === 'manhattan') plate = roomLight === 'off' ? 'bg_manhattan_dim.jpg' : 'bg_manhattan_warm.jpg';
          else plate = roomLight === 'off' ? 'bg_tokyo_neon.jpg' : 'bg_tokyo_warm.jpg';
          root.style.setProperty('--room-plate', "url('./assets/study/" + plate + "')");
          root.setAttribute('data-room-photo', '1');
        }}
      }} catch (e) {{}}
    }})();
  </script>
</head>
<body data-page="{html.escape(page_kind, quote=True)}"{vol_attr} data-stat-key="{html.escape(active_key, quote=True)}" data-stats-api="{html.escape(STATS_API_URL, quote=True)}" data-total-eps="{total_eps}" data-ep-keys="{ep_keys_json}"{ep_attrs}>
  <div class="room-plate" id="roomPlate" aria-hidden="true">
    <div class="room-view">
      <div class="reader-ambient-rain" id="readerAmbientRain" hidden></div>
    </div>
  </div>
  <div class="progress-bar" id="progressBar" aria-hidden="true"></div>
  <div class="reader-ambient-glow" aria-hidden="true"></div>

  <!-- Slim Top Reader Utility Bar (Desktop — 1.25px Monochrome Editorial Icons) -->
  <header class="desktop-topbar" id="desktopTopbar">
    <div class="dt-left">
      <a class="dt-btn dt-shelf-btn" href="index.html" title="返回私人书房首页">← 返回书房</a>
      <button type="button" class="dt-btn" id="desktopSidebarToggle" aria-label="展开或收起目录栏">
        {UI_MENU_SVG}<span class="dt-lbl" id="desktopSidebarLabel">目录</span>
      </button>
      <a class="dt-crumb" href="bookshelf.html">百亿深渊</a>
      <span class="dt-pct is-zero" id="desktopPct" aria-hidden="true"></span>
    </div>
    <div class="dt-right">
      <button type="button" class="dt-btn" data-open-search title="全书搜索 (Ctrl+K)" aria-label="全书搜索">{UI_SEARCH_SVG}</button>
      <button type="button" class="dt-btn" data-open-bookmarks title="我的书签与批注" aria-label="我的书签与批注">{UI_BM_SVG}<span class="bm-badge" data-bm-count data-empty="1"></span></button>
      <button type="button" class="dt-btn" data-open-aa title="字体、纸色、币种与伴读氛围" aria-label="阅读设置"><strong>Aa</strong></button>
    </div>
  </header>

  <!-- Mobile Top Header (Auto-hides while reading down — 1.25px SVG icons) -->
  <header class="mobile-bar" id="mobileBar">
    <div class="mobile-left">
      <a class="icon-btn mobile-study-btn" href="index.html" aria-label="返回私人书房" title="返回私人书房">← 书房</a>
      <button type="button" class="icon-btn" id="menuToggle" aria-label="打开章节目录">{UI_MENU_SVG} 目录</button>
    </div>
    <a class="mobile-brand" href="bookshelf.html">百亿深渊</a>
    <div class="mobile-actions">
      <button type="button" class="icon-btn" data-open-search aria-label="全站搜索">{UI_SEARCH_SVG}</button>
      <button type="button" class="icon-btn" data-open-aa aria-label="排版与护眼设置">Aa</button>
    </div>
  </header>

  <div class="layout">
    {sidebar_html}
    <main class="main">
      {main_html}
      <footer class="site-footer">
        {footer_nav_html}
        <div class="footer-meta">
          <span>非虚构长文精读 · 出品：<a class="footer-author-link" href="{AUTHOR_X_URL}" target="_blank" rel="noopener noreferrer">{AUTHOR_NAME}（{AUTHOR_X_HANDLE}）</a> · <a class="footer-author-link" href="index.html">{UI_SHELF_SVG} 系列书架</a><span class="footer-stat is-hidden" id="footerSiteStat"> · 全站累计 <strong id="statSiteViews">—</strong> 次阅读</span></span>
          <div class="footer-socials">
            <a class="gh-link x-social-link" href="{AUTHOR_X_URL}" target="_blank" rel="noopener noreferrer" aria-label="关注作者 X {AUTHOR_X_HANDLE}" title="X ({AUTHOR_X_HANDLE})">
              {X_SVG}
            </a>
            <a class="gh-link" href="{REPO_URL}" target="_blank" rel="noopener noreferrer" aria-label="开源仓库" title="GitHub">
              {GITHUB_SVG}
            </a>
          </div>
        </div>
      </footer>
    </main>
  </div>
  {mobile_bottom_html}

  <!-- Aa Reading Comfort Panel (4 Eye-Care Themes, Font, Size, Line-Height, Currency) -->
  <div class="aa-backdrop" id="aaBackdrop" aria-hidden="true"></div>
  <div class="aa-panel" id="aaPanel" role="dialog" aria-modal="true" aria-hidden="true" aria-label="阅读排版与护眼设置">
    <div class="aa-head">
      <strong>Aa 阅读舒适度设置</strong>
      <button type="button" class="modal-close" id="aaClose" aria-label="关闭设置">✕</button>
    </div>
    <div class="aa-group">
      <span class="aa-label">护眼纸色</span>
      <div class="aa-theme-grid">
        <button type="button" class="aa-theme-chip" data-set-theme="dark"><span class="swatch sw-dark"></span>暗房暖纸</button>
        <button type="button" class="aa-theme-chip" data-set-theme="oled"><span class="swatch sw-oled"></span>深夜纯黑</button>
        <button type="button" class="aa-theme-chip" data-set-theme="sepia"><span class="swatch sw-sepia"></span>暖羊皮纸</button>
        <button type="button" class="aa-theme-chip" data-set-theme="light"><span class="swatch sw-light"></span>纯白纸墨</button>
      </div>
    </div>
    <div class="aa-group">
      <span class="aa-label">排版字体</span>
      <div class="aa-seg-row three">
        <button type="button" class="aa-seg" data-set-font="editorial">杂志混排</button>
        <button type="button" class="aa-seg" data-set-font="serif">精装宋体</button>
        <button type="button" class="aa-seg" data-set-font="sans">极简黑体</button>
      </div>
    </div>
    <div class="aa-group">
      <span class="aa-label">字号大小</span>
      <div class="aa-seg-row four">
        <button type="button" class="aa-seg" data-set-size="15">小</button>
        <button type="button" class="aa-seg" data-set-size="17">标准</button>
        <button type="button" class="aa-seg" data-set-size="19">大号</button>
        <button type="button" class="aa-seg" data-set-size="21">特大</button>
      </div>
    </div>
    <div class="aa-group">
      <span class="aa-label">行距松紧</span>
      <div class="aa-seg-row three">
        <button type="button" class="aa-seg" data-set-lh="1.72">紧凑</button>
        <button type="button" class="aa-seg" data-set-lh="1.88">舒适</button>
        <button type="button" class="aa-seg" data-set-lh="2.05">宽松</button>
      </div>
    </div>
    <div class="aa-group">
      <span class="aa-label">点正文虚线金额也能切换币种</span>
      <div class="aa-seg-row three">
        <button type="button" class="aa-seg" data-set-currency="JPY">日元</button>
        <button type="button" class="aa-seg" data-set-currency="USD">美元</button>
        <button type="button" class="aa-seg" data-set-currency="CNY">人民币</button>
      </div>
      <small class="aa-fx-note">本册按 1 美元 = 80 日元 = 6.8 人民币换算</small>
    </div>
    <div class="aa-group">
      <span class="aa-label">伴读氛围</span>
      <div class="aa-seg-row three">
        <button type="button" class="aa-seg" data-set-ambient="warm">暖光</button>
        <button type="button" class="aa-seg" data-set-ambient="rain">冬雨</button>
        <button type="button" class="aa-seg" data-set-ambient="pure">纯净</button>
      </div>
    </div>
    <div class="aa-group aa-sound-row">
      <span class="aa-label" style="margin:0">环境声与翻页声</span>
      <button type="button" class="aa-sound-btn" id="readerAudioToggle" aria-label="伴读音效开关">{UI_MUTE_SVG}</button>
    </div>
  </div>

  <div class="cur-pop" id="currencyPop" role="status" aria-live="polite"></div>

  <!-- Inline Character / Entity Popover -->
  <div class="entity-popover" id="entityPopover" role="dialog" aria-hidden="true">
    <div class="epop-head">
      <div>
        <strong id="epopName"></strong>
        <span id="epopRole"></span>
      </div>
      <button type="button" class="epop-close" id="epopClose" aria-label="关闭档案卡">✕</button>
    </div>
    <p class="epop-bio" id="epopBio"></p>
    <div class="epop-foot" id="epopLinks"></div>
  </div>

  <!-- Seamless Resume Toast -->
  <div class="resume-toast" id="resumeToast" role="status" aria-live="polite">
    <span id="resumeToastMsg">已回到上次阅读位置</span>
    <button type="button" class="resume-toast-btn" id="resumeToastTop">回顶部</button>
  </div>

  <!-- Image Lightbox -->
  <div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-hidden="true">
    <button type="button" class="lightbox-close" id="lightboxClose" aria-label="关闭大图">✕</button>
    <div class="lightbox-inner">
      <img id="lightboxImg" src="" alt="">
      <p id="lightboxCaption"></p>
    </div>
  </div>

  <!-- Global Full-Text Search Modal (Ctrl/Cmd+K) -->
  <div class="modal-backdrop" id="searchModal" role="dialog" aria-modal="true" aria-hidden="true">
    <div class="search-dialog">
      <div class="search-head">
        <span class="search-ico" aria-hidden="true">{UI_SEARCH_SVG}</span>
        <input type="search" id="searchInput" placeholder="搜索人物、金额、年份、子公司或心理学机制（如：赤平制纸、可转债、水原一平）" autocomplete="off">
        <button type="button" class="modal-close" id="searchClose" aria-label="关闭搜索">Esc</button>
      </div>
      <div class="search-meta" id="searchMeta">输入关键词即时检索全书全部章节与细节</div>
      <div class="search-results" id="searchResults"></div>
      <div class="search-foot">
        <span>支持多词空格组合检索</span>
        <span>↑ ↓ 切换 · Enter 跳转 · Esc 关闭</span>
      </div>
    </div>
  </div>

{READER_DIALOGS}

  <script src="study-sound.js" defer></script>
  <script src="reading-clock.js" defer></script>
  <script src="reader-share.js" defer></script>
  <script src="reader-anchor.js" defer></script>
  <script src="reader-journey.js" defer></script>
  <script src="reader-atlas.js" defer></script>
  <script src="reader-diary.js" defer></script>
  <script src="sandboxes.js" defer></script>
{'<script src="lab-scenes.js" defer></script>' if show_lab else ''}
  <script src="brain-labs.js" defer></script>
</body>
</html>
"""


def _render_library_shelf() -> str:
    pills: list[str] = []
    for book in BOOKS_CATALOG[:4]:
        if book["status"] == "published":
            pills.append(
                f'<a class="shelf-book active" href="{html.escape(book["entry_url"], quote=True)}">'
                f'<span class="shelf-issue">{html.escape(book["issue"])}</span>'
                f'<span class="shelf-title">{html.escape(book["title"])}</span>'
                f'<span class="shelf-status live">{html.escape(book["status_label"])}</span>'
                "</a>"
            )
        else:
            pills.append(
                '<a class="shelf-book upcoming" href="index.html">'
                f'<span class="shelf-issue">{html.escape(book["issue"])}</span>'
                f'<span class="shelf-title">{html.escape(book["protagonist"])} · {html.escape(book["short_title"])}</span>'
                f'<span class="shelf-status">{html.escape(book["status_label"])}</span>'
                "</a>"
            )
    return (
        '<section class="library-shelf compact-shelf" aria-label="系列书架预览">'
        '<div class="shelf-head">'
        f'<span class="shelf-brand">{UI_SHELF_SVG} {html.escape(SERIES_TITLE)}（持续连载）</span>'
        '<a class="text-link-btn" href="index.html">进入书架大厅 →</a>'
        "</div>"
        '<div class="shelf-track">' + "".join(pills) + "</div>"
        "</section>"
    )


def render_bookshelf_page(episodes: list[EpisodeDoc], available_assets: set[str]) -> str:
    total_chars = sum(ep.char_count for ep in episodes)
    sandbox_count = sum(1 for ep in episodes if ep.has_sandbox)
    return render_sanctuary_bookshelf_html(
        series_title=SERIES_TITLE,
        author_name=AUTHOR_NAME,
        author_x_handle=AUTHOR_X_HANDLE,
        author_x_url=AUTHOR_X_URL,
        stats_api_url=STATS_API_URL,
        episode_count=len(episodes),
        total_chars=total_chars,
        sandbox_count=sandbox_count,
    )


def _render_volume_banner(vol: dict[str, Any], ep_count: int, available_assets: set[str]) -> str:
    cover_file = vol["cover_file"]
    has_img = cover_file in available_assets
    range_lbl = html.escape(vol["range_label"])
    short_title = html.escape(vol["short_title"])
    subtitle = html.escape(vol["subtitle"])
    fallback_cls = html.escape(vol["fallback_theme"])

    if has_img:
        src = html.escape(f"./assets/{cover_file}", quote=True)
        return (
            f'<div class="volume-banner has-image {fallback_cls}">'
            f'<img class="volume-cover-img" src="{src}" alt="{short_title}" loading="lazy" '
            'onerror="this.parentNode.classList.remove(\'has-image\');this.parentNode.classList.add(\'fallback-banner\');this.remove();">'
            '<div class="volume-scrim"></div>'
            '<div class="volume-content">'
            f'<div class="volume-kicker">VOL 0{vol["vol_num"]} · {range_lbl} · 本卷 {ep_count} 集</div>'
            f'<h3 class="volume-title">{short_title}</h3>'
            f'<p class="volume-sub">{subtitle}</p>'
            "</div>"
            "</div>"
        )

    return (
        f'<div class="volume-banner fallback-banner {fallback_cls}">'
        '<div class="volume-content">'
        f'<div class="volume-kicker">VOL 0{vol["vol_num"]} · {range_lbl} · 本卷 {ep_count} 集</div>'
        f'<h3 class="volume-title">{short_title}</h3>'
        f'<p class="volume-sub">{subtitle}</p>'
        "</div>"
        "</div>"
    )


def render_index_page(episodes: list[EpisodeDoc], available_assets: set[str]) -> str:
    total_chars = sum(ep.char_count for ep in episodes)
    sandbox_count = sum(1 for ep in episodes if ep.has_sandbox)
    total_eps = len(episodes)

    by_vol: dict[str, list[EpisodeDoc]] = {}
    for ep in episodes:
        by_vol.setdefault(ep.vol_id, []).append(ep)

    if episodes:
        vol_jump_pills: list[str] = []
        vol_sections: list[str] = []

        for vol in VOLUMES_CATALOG:
            vol_eps = by_vol.get(vol["vol_id"], [])
            if not vol_eps:
                continue
            vol_jump_pills.append(
                f'<a class="vol-pill" href="#{vol["vol_id"]}">'
                f'<span>VOL 0{vol["vol_num"]}</span> {html.escape(vol["short_title"].split("｜")[-1])}</a>'
            )

            cards: list[str] = []
            for ep in vol_eps:
                pills_html = ""
                if ep.ep_key in ("ep01", "ep06", "ep18"):
                    pills_html += '<span class="card-pill">3D 大脑解剖课件</span>'
                if ep.has_sandbox:
                    pills_html += f'<span class="card-pill">{html.escape(SANDBOX_CATALOG[ep.ep_key]["title"])}</span>'
                sandbox_tag = pills_html
                cards.append(
                    f'<a class="episode-card" href="{ep.out_filename}" data-ep-card="{ep.ep_key}">'
                    '<div class="episode-card-top">'
                    f'<span class="episode-kicker">EP {ep.ep_num:02d}</span>'
                    '<span class="episode-status-wrap">'
                    '<span class="card-read-badge" aria-hidden="true">✓ 已读</span>'
                    f'<span class="episode-meta">约 {ep.reading_minutes} 分钟</span>'
                    "</span>"
                    "</div>"
                    f'<h4 class="episode-card-title">{html.escape(ep.display_title)}</h4>'
                    f'<p class="episode-card-excerpt">{html.escape(ep.excerpt)}</p>'
                    f'<div class="episode-card-foot">{sandbox_tag}<span class="read-more">阅读 →</span></div>'
                    "</a>"
                )

            banner_html = _render_volume_banner(vol, len(vol_eps), available_assets)
            vol_sections.append(
                f'<section class="volume-section" id="{vol["vol_id"]}" aria-label="{html.escape(vol["full_title"], quote=True)}">'
                f"{banner_html}"
                '<div class="episode-grid">' + "".join(cards) + "</div>"
                "</section>"
            )

        catalog_html = (
            '<div class="vol-jump-bar">' + "".join(vol_jump_pills) + "</div>"
            + "".join(vol_sections)
        )
        first_href = episodes[0].out_filename
        first_label = f"开始阅读：第 {episodes[0].ep_num:02d} 集 →"
        footer_nav = (
            '<div class="footer-nav">'
            '<a class="footer-btn" href="index.html">回到私人书房</a>'
            f'<a class="footer-btn primary" href="{first_href}">{first_label}</a>'
            "</div>"
        )
    else:
        catalog_html = (
            '<div class="empty-state">'
            "<h2>连载排版筹备中</h2>"
            "<p>当前目录尚未放入分集文稿，正文就绪后刷新站点即可呈现全部章节与互动实验台。</p>"
            "</div>"
        )
        first_href = "index.html"
        first_label = "进入私人书房 →"
        footer_nav = '<div class="footer-nav"><a class="footer-btn primary" href="index.html">进入私人书房</a></div>'

    shelf_html = _render_library_shelf()
    has_real_book = "study/book01_tokeru_real.png" in available_assets
    has_book_cover = has_real_book or ("book_cover_abyss.png" in available_assets)
    if has_real_book:
        cover_media_html = (
            f'<a class="hero-cover-art is-physical-book" href="{first_href}" title="点击翻开阅读第 01 集">'
            '<img src="./assets/study/book01_tokeru_real.png" alt="《百亿深渊》实体精装书" loading="eager">'
            '<span class="hero-book-shadow" aria-hidden="true"></span>'
            "</a>"
        )
    elif has_book_cover:
        cover_media_html = (
            '<div class="hero-cover-art">'
            '<img src="./assets/book_cover_abyss.png" alt="《百亿深渊》封面" loading="eager">'
            "</div>"
        )
    else:
        cover_media_html = ""
    hero_cls = "cover-hero split-hero" if has_book_cover else "cover-hero"

    main_html = f"""
      <div class="cover-wrap">
        <header class="{hero_cls}">
          <div class="hero-copy">
            <div class="cover-eyebrow">天价赌局 · VOL. I · 四卷 24 集</div>
            <h1 class="cover-title">百亿深渊</h1>
            <p class="cover-subtitle">大王制纸第三代掌门人井川意高如何把 106.8 亿日元融化在牌桌上</p>
            <p class="cover-lead">
              东大毕业的大王制纸三代目井川意高，曾在 4 个半小时把 1.88 万美元赌成 2750 万美元，
              最终却挪用 7 家子公司 106.8 亿日元（=1.335 亿美元=9.08 亿人民币）入狱、复赌归零并彻底失去家族企业。
              把原书、续集、商战卷宗与神经科学论文放进同一张台面，逐集拆解精英大脑失控的完整链条。
            </p>

            <div class="hero-meta-strip">
              <span><strong>{total_eps} 集</strong> · 每集约 10 分钟</span>
              <span>·</span>
              <span><strong>{total_chars // 10000} 万字</strong> 原创精读</span>
              <span>·</span>
              <span><strong>3 组</strong> 大脑解剖互动课件</span>
              <span>·</span>
              <span><strong>{sandbox_count} 个</strong> 互动实验台</span>
              <span>·</span>
              <a class="hero-author-tag" href="{AUTHOR_X_URL}" target="_blank" rel="noopener noreferrer">{X_SVG}<span>出品：{AUTHOR_NAME} {AUTHOR_X_HANDLE}</span></a>
              <span class="meta-stat is-hidden" id="pageStatBadge"><span>·</span> <strong id="statPageViews">—</strong> 次阅读<span class="stat-online-wrap is-hidden" id="statOnlineWrap"> · <span class="live-dot" aria-hidden="true"></span><strong id="statOnlineNow">—</strong> 人在线</span></span>
            </div>

            <div class="hero-actions">
              <a class="hero-cta" id="heroPrimaryCta" href="{first_href}">{first_label}</a>
              <a class="hero-cta secondary" href="index.html">进入私人书房</a>
            </div>

            {reader_nav()}
            <div class="hero-sub-tools">
              <button type="button" class="text-link-btn" data-open-aa>Aa 排版与币种</button>
              <span aria-hidden="true">·</span>
              <button type="button" class="text-link-btn" data-open-search>{UI_SEARCH_SVG} 全站搜索</button>
              <span aria-hidden="true">·</span>
              <button type="button" class="text-link-btn" data-open-bookmarks>{UI_BM_SVG} 我的书签 <span class="bm-badge" data-bm-count data-empty="1"></span></button>
              <span aria-hidden="true">·</span>
              <a class="text-link-btn" href="{AUTHOR_X_URL}" target="_blank" rel="noopener noreferrer">关注 X {AUTHOR_X_HANDLE} 追更 →</a>
            </div>

            <div class="hero-progress-box is-hidden" id="heroProgressBox">
              <div class="hp-top">
                <span id="heroResumeHint">阅读进度</span>
                <strong data-read-summary>已读 0 / {total_eps or 24} 集</strong>
              </div>
              <div class="sp-track"><div class="sp-fill" data-read-bar style="width:0%"></div></div>
            </div>
          </div>
          {cover_media_html}
        </header>

        <section class="toc-section" aria-label="四卷章节目录">
          <div class="section-bar">
            <h2>四卷完整目录</h2>
            <span>每集 10 分钟轻盈连载 · 划词可摘录笔记或生成金句图卡</span>
          </div>
          {catalog_html}
        </section>

        {shelf_html}
      </div>
    """

    return _render_shell(
        page_title="百亿深渊：大王制纸第三代掌门人井川意高如何把 106.8 亿日元融化在牌桌上 · 非虚构深度连载",
        episodes=episodes,
        active_key="index",
        main_html=main_html,
        footer_nav_html=footer_nav,
        page_kind="index",
    )


def render_dashboard_page(episodes: list[EpisodeDoc]) -> str:
    """Graceful zero-404 redirect stub so any legacy link to dashboard.html lands smoothly on bookshelf.html."""
    return """<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta http-equiv="refresh" content="0; url=bookshelf.html">
  <title>正在前往正文目录 · 百亿深渊</title>
</head>
<body>
  <p>正在前往 <a href="bookshelf.html">《百亿深渊》全书目录</a>…</p>
  <script>window.location.replace("bookshelf.html");</script>
</body>
</html>
"""


def render_episode_page(
    ep: EpisodeDoc,
    episodes: list[EpisodeDoc],
    idx: int,
    book_entities: list[dict[str, Any]] | None = None,
) -> str:
    prev_ep = episodes[idx - 1] if idx > 0 else None
    next_ep = episodes[idx + 1] if idx + 1 < len(episodes) else None

    prev_link = (
        f'<a class="footer-btn" href="{prev_ep.out_filename}">← 上一集：EP {prev_ep.ep_num:02d}</a>'
        if prev_ep
        else '<a class="footer-btn" href="bookshelf.html">← 回到目录</a>'
    )
    mid_link = '<a class="footer-btn subtle" href="index.html">私人书房</a>'
    next_link = (
        f'<a class="footer-btn primary" href="{next_ep.out_filename}">下一集：EP {next_ep.ep_num:02d} →</a>'
        if next_ep
        else '<a class="footer-btn primary" href="index.html">已至终章 · 回到书房</a>'
    )

    footer_nav = f'<div class="footer-nav">{prev_link}{mid_link}{next_link}</div>'
    sandbox_pill = (
        f'<a class="ep-lab-link" href="#sandbox-{ep.ep_key}">互动实验 ↓</a>' if ep.has_sandbox else ""
    )

    # Ambient right-side section outline rail (desktop wide screens)
    rail_html = ""
    if ep.sections:
        rail_items = "".join(
            f'<a class="rail-link" href="#{sec.anchor_id}" data-rail-target="{sec.anchor_id}">{html.escape(sec.title)}</a>'
            for sec in ep.sections
        )
        rail_html = (
            '<aside class="article-rail" aria-label="本集小节导航">'
            '<div class="rail-inner">'
            '<div class="rail-title">本集小节</div>'
            f'<nav class="rail-nav">{rail_items}</nav>'
            "</div>"
            "</aside>"
        )

    # Netflix-style Next Episode Teaser Card (replaces homework check card)
    if next_ep:
        next_sb_tag = (
            f'<span class="next-sb-pill">{html.escape(SANDBOX_CATALOG[next_ep.ep_key]["title"])}</span>'
            if next_ep.has_sandbox
            else ""
        )
        next_card_html = f"""
        <section class="next-ep-card" aria-label="下一集预告">
          <div class="next-ep-kicker">接下来读 · EP {next_ep.ep_num:02d} / {len(episodes):02d} · 约 {next_ep.reading_minutes} 分钟</div>
          <h3 class="next-ep-title">{html.escape(next_ep.display_title)}</h3>
          <p class="next-ep-excerpt">{html.escape(next_ep.excerpt)}</p>
          <div class="next-ep-foot">
            {next_sb_tag}
            <a class="hero-cta" href="{next_ep.out_filename}">继续读第 {next_ep.ep_num:02d} 集 →</a>
          </div>
          <div class="next-ep-subtle">
            <button type="button" class="text-link-btn" data-toggle-read="{ep.ep_key}">
              <span class="read-chip-icon">○</span> <span class="read-chip-text">标记本集已读</span>
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" class="text-link-btn" data-quick-note>写一条本集笔记</button>
            <span aria-hidden="true">·</span>
            <a class="text-link-btn author-x-inline" href="{AUTHOR_X_URL}" target="_blank" rel="noopener noreferrer">{X_SVG} 关注 {AUTHOR_NAME}（{AUTHOR_X_HANDLE}）追更下一本</a>
          </div>
        </section>"""
    else:
        next_card_html = f"""
        <section class="next-ep-card finale" aria-label="全书终章">
          <div class="next-ep-kicker">全 4 卷 · 24 集阅读收官</div>
          <h3 class="next-ep-title">你已读完《百亿深渊》十五年完整档案</h3>
          <p class="next-ep-excerpt">同系列第二册《本垒失守：大谷翔平如何被最信任的贴身翻译从私人账户掏空 1,697 万美元》现已启封上线，可继续连读；也可在右上角书签抽屉里一键导出你的个人笔记。</p>
          <div class="next-ep-foot">
            <a class="hero-cta" href="mizuhara/index.html">继续读第二册《本垒失守》 →</a>
            <a class="hero-cta secondary" href="index.html">回到私人书房</a>
            <button type="button" class="hero-cta ghost" data-open-bookmarks>导出我的笔记</button>
          </div>
          <div class="next-ep-subtle">
            <a class="text-link-btn author-x-inline" href="{AUTHOR_X_URL}" target="_blank" rel="noopener noreferrer">{X_SVG} 关注 {AUTHOR_NAME}（{AUTHOR_X_HANDLE}）追更下一本</a>
          </div>
        </section>"""

    entities_script = ""
    if book_entities:
        safe_json = json.dumps(book_entities, ensure_ascii=False).replace("</", "<\\/")
        entities_script = f'<script id="bookEntitiesData" type="application/json">{safe_json}</script>'

    # Apply letterpress drop-cap strictly to the first body paragraph starting with a CJK character (never splitting years like "2011"!)
    body_with_dropcap = re.sub(
        r"<p>(?=[\u4e00-\u9fff])",
        '<p class="has-dropcap">',
        ep.html_body,
        count=1,
    )

    body_with_dropcap = add_sources(ep.ep_key, body_with_dropcap)

    # Mount High-Res 3D Medical Brain Atlas + Interactive Keynote/PPT Labs at Book 1's neuroscience sections
    b1_brain_labs = {
        "ep01": (r'<h2\s+id="sec-4">[^<]*隐秘的制度黑洞', "b1-ep01"),
        "ep06": (r'<h2\s+id="sec-5">[^<]*前六集收束', "b1-ep06"),
        "ep18": (r'<h2\s+id="sec-3">[^<]*金融交易室同款双激素陷阱', "b1-ep18"),
    }
    if ep.ep_key in b1_brain_labs:
        anchor_pat, lab_id = b1_brain_labs[ep.ep_key]
        lab_section = (
            f'\n<section class="brain-ppt-lab" id="lab-{lab_id}" '
            f'data-brain-lab="{lab_id}" data-brain-base="./assets/brain/"></section>\n'
        )
        m_lab = re.search(anchor_pat, body_with_dropcap)
        if m_lab:
            body_with_dropcap = body_with_dropcap[: m_lab.start()] + lab_section + body_with_dropcap[m_lab.start() :]
        else:
            body_with_dropcap = body_with_dropcap + lab_section

    main_html = f"""
      <div class="article-stage">
        <article class="article-wrap">
          <!-- Living Woven Crimson Silk Bookmark Ribbon (Desktop >= 1100px only, zero mobile clutter!) -->
          <button type="button" class="silk-ribbon" id="silkRibbon" title="点击将当前阅读段落夹入书签（随阅读进度自然伸长）" aria-label="真丝书签：收藏当前段落">
            <span class="silk-weave" aria-hidden="true"></span>
            <span class="silk-tip" aria-hidden="true">夹入书签</span>
          </button>

          <header class="article-header is-editorial-clean">
            <div class="ep-kicker-row">
              <a href="bookshelf.html#{html.escape(ep.vol_id, quote=True)}">{html.escape(ep.vol_short_title)}</a>
              <span class="ep-kicker-sep">·</span>
              <span>第 {ep.ep_num:02d} 集</span>
              {sandbox_pill}
            </div>
            <h1 class="article-title">{html.escape(ep.display_title)}</h1>
            <div class="ep-subline">
              <span>约 {ep.reading_minutes} 分钟 · {ep.char_count:,} 字</span>
              <span class="ep-currency-tip">点金额切换币种</span>
              <button type="button" class="ep-read-toggle" data-toggle-read="{ep.ep_key}" title="标记本集已读">
                <span class="read-chip-icon">○</span> <span class="read-chip-text">标记已读</span>
              </button>
              <span class="meta-stat is-hidden" id="pageStatBadge"><strong id="statPageViews">—</strong> 次阅读<span class="stat-online-wrap is-hidden" id="statOnlineWrap"> · <span class="live-dot" aria-hidden="true"></span><strong id="statOnlineNow">—</strong> 人在线</span></span>
            </div>
            {reader_nav()}
          </header>

          <div class="article-body" id="articleBody">
            {body_with_dropcap}
          </div>

          {SHARE_EPISODE}
          {next_card_html}
          {entities_script}
        </article>
        {rail_html}
      </div>
    """

    return _render_shell(
        page_title=f"EP {ep.ep_num:02d}｜{ep.display_title} · 百亿深渊",
        episodes=episodes,
        active_key=ep.ep_key,
        main_html=main_html,
        footer_nav_html=footer_nav,
        page_kind="episode",
        vol_id=ep.vol_id,
        ep_meta={
            "ep_key": ep.ep_key,
            "ep_label": f"EP {ep.ep_num:02d}｜{ep.display_title}",
            "ep_url": ep.out_filename,
        },
        next_ep_url=next_ep.out_filename if next_ep else "",
        prev_ep_url=prev_ep.out_filename if prev_ep else "",
    )


STYLE_CSS = r"""/* Editorial Non-Fiction Longform Magazine Platform v5.0 */
:root {
  --bg: #faf8f4;
  --surface: #ffffff;
  --surface-alt: #f3efe7;
  --ink: #1c1917;
  --ink-soft: #44403c;
  --muted: #78716c;
  --border: #e7e2d9;
  --border-strong: #d6cec0;
  --accent: #b33a2b;
  --accent-soft: rgba(179, 58, 43, 0.09);
  --amber: #b45309;
  --emerald: #15803d;
  --emerald-soft: rgba(21, 128, 61, 0.12);
  --blue: #1d4ed8;
  --purple: #7e22ce;
  --shadow-sm: 0 2px 10px rgba(28, 25, 23, 0.045);
  --shadow-md: 0 12px 32px rgba(28, 25, 23, 0.08);
  --shadow-lg: 0 24px 60px rgba(15, 17, 22, 0.22);
  --font-serif: "Newsreader", "Noto Serif SC", "Source Han Serif SC", "Songti SC", "STZhongsong", Georgia, serif;
  --font-sans: "Inter", "PingFang SC", "Hiragino Sans GB", "MiSans", "HarmonyOS Sans SC", "Microsoft YaHei UI", system-ui, -apple-system, sans-serif;
  --font-mono: "Inter", ui-monospace, "Cascadia Code", "SFMono-Regular", Menlo, Consolas, monospace;
  --sidebar-w: 288px;
  --body-size: 17px;
  --body-lh: 1.88;
}

html[data-theme="sepia"] {
  --bg: #f4ecd8;
  --surface: #fbf6e9;
  --surface-alt: #ece2ca;
  --ink: #2b2319;
  --ink-soft: #4e4234;
  --muted: #7a6c5a;
  --border: #dfd3b8;
  --border-strong: #cbbba0;
  --accent: #9f2f22;
  --accent-soft: rgba(159, 47, 34, 0.10);
  --amber: #a16207;
  --emerald: #166534;
  --emerald-soft: rgba(22, 101, 52, 0.12);
  --shadow-sm: 0 2px 10px rgba(43, 35, 25, 0.06);
  --shadow-md: 0 14px 34px rgba(43, 35, 25, 0.10);
}

html[data-theme="dark"] {
  --bg: #0c0a08;
  --surface: #16130f;
  --surface-alt: #1e1a15;
  --ink: #f0e6d4;
  --ink-soft: #d5c7b0;
  --muted: #9c8e7b;
  --border: rgba(214, 186, 140, 0.14);
  --border-strong: rgba(214, 186, 140, 0.28);
  --accent: #d7b27a;
  --accent-soft: rgba(215, 178, 122, 0.16);
  --amber: #e0b15a;
  --emerald: #7dbea2;
  --emerald-soft: rgba(125, 190, 162, 0.16);
  --blue: #8eb4d8;
  --purple: #c4a4de;
  --shadow-sm: 0 2px 12px rgba(0, 0, 0, 0.32);
  --shadow-md: 0 18px 44px rgba(0, 0, 0, 0.46);
  --shadow-lg: 0 32px 80px rgba(0, 0, 0, 0.62);
  color-scheme: dark;
}

html[data-theme="oled"] {
  --bg: #050403;
  --surface: #0c0a08;
  --surface-alt: #14110e;
  --ink: #e7dcc8;
  --ink-soft: #cbbba4;
  --muted: #8d8070;
  --border: rgba(214, 186, 140, 0.12);
  --border-strong: rgba(214, 186, 140, 0.24);
  --accent: #d7b27a;
  --accent-soft: rgba(215, 178, 122, 0.14);
  --amber: #d7a84e;
  --emerald: #6eaf94;
  --emerald-soft: rgba(110, 175, 148, 0.14);
  --blue: #7ea6cc;
  --purple: #b898d2;
  --shadow-sm: 0 2px 12px rgba(0, 0, 0, 0.55);
  --shadow-md: 0 16px 38px rgba(0, 0, 0, 0.72);
  --shadow-lg: 0 28px 70px rgba(0, 0, 0, 0.85);
  color-scheme: dark;
}

*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; }

body {
  margin: 0;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--font-sans);
  font-size: 16.5px;
  line-height: 1.85;
  -webkit-font-smoothing: antialiased;
  transition: background-color 0.2s ease, color 0.2s ease;
}

a { color: var(--accent); text-decoration: none; }
a:hover { text-decoration: underline; }

/* Reading Progress Bar */
.progress-bar {
  position: fixed;
  top: 0;
  left: 0;
  width: 0%;
  height: 3px;
  background: linear-gradient(90deg, var(--accent), var(--amber));
  z-index: 120;
  transition: width 0.08s linear;
}

/* Mobile Header */
.mobile-bar {
  display: none;
  position: sticky;
  top: 0;
  z-index: 90;
  height: 54px;
  padding: 0 12px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.mobile-brand {
  font-family: var(--font-serif);
  font-weight: 700;
  font-size: 14.5px;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mobile-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.icon-btn {
  appearance: none;
  background: var(--surface-alt);
  color: var(--ink);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

/* Layout */
.layout {
  display: flex;
  min-height: 100vh;
}

/* Sidebar */
.sidebar {
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  width: var(--sidebar-w);
  background: var(--surface);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  z-index: 100;
}

.sidebar-head {
  padding: 18px 16px 14px;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.brand {
  display: flex;
  flex-direction: column;
  gap: 3px;
  color: var(--ink);
}
.brand:hover { text-decoration: none; }

.brand-kicker {
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--accent);
  font-weight: 700;
}

.brand-title {
  font-family: var(--font-serif);
  font-size: 15.8px;
  font-weight: 700;
  line-height: 1.35;
}

.sidebar-close {
  display: none;
  background: transparent;
  border: none;
  color: var(--muted);
  font-size: 18px;
  cursor: pointer;
  padding: 2px 6px;
}

.sidebar-tools {
  display: flex;
  gap: 6px;
  padding: 10px 12px 8px;
}

.tool-pill {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 9px;
  border-radius: 8px;
  background: var(--surface-alt);
  border: 1px solid var(--border);
  color: var(--ink-soft);
  font-size: 12.3px;
  font-weight: 600;
  cursor: pointer;
}
.tool-pill:hover { border-color: var(--accent); color: var(--ink); }
.tool-pill.compact { flex: 0 0 auto; }
.tool-pill kbd {
  font-family: var(--font-mono);
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--muted);
}

.bm-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
}

.sidebar-progress {
  padding: 6px 14px 12px;
  border-bottom: 1px solid var(--border);
}

.sp-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-size: 11.8px;
  color: var(--muted);
  margin-bottom: 5px;
}
.sp-row strong {
  color: var(--ink);
  font-family: var(--font-mono);
  font-size: 11.8px;
}

.sp-track {
  width: 100%;
  height: 6px;
  border-radius: 999px;
  background: var(--surface-alt);
  border: 1px solid var(--border);
  overflow: hidden;
}

.sp-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--emerald), var(--amber));
  transition: width 0.25s ease;
}

.sidebar-nav {
  flex: 1;
  overflow-y: auto;
  padding: 10px 10px 18px;
}

.nav-vol-head {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--muted);
  padding: 12px 10px 5px;
  border-top: 1px dashed var(--border);
  margin-top: 8px;
}

.nav-item {
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding: 7px 10px;
  border-radius: 8px;
  color: var(--ink-soft);
  font-size: 13.2px;
  line-height: 1.45;
  margin-bottom: 2px;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.nav-item:hover {
  background: var(--surface-alt);
  color: var(--ink);
  text-decoration: none;
}

.nav-item.active {
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 700;
}

.nav-num {
  flex: 0 0 auto;
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.03em;
  color: var(--muted);
  min-width: 40px;
}

.nav-item.active .nav-num { color: var(--accent); }
.nav-label { flex: 1; min-width: 0; }

.nav-read-mark {
  flex: 0 0 auto;
  font-size: 11.5px;
  font-weight: 800;
  color: var(--emerald);
  display: none;
}
.nav-item.is-read .nav-read-mark { display: inline; }
.nav-item.is-read .nav-read-mark::before { content: "✓"; }

.nav-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--amber);
  flex: 0 0 auto;
  align-self: center;
}

.nav-sub-list {
  margin: 2px 0 8px 46px;
  padding-left: 10px;
  border-left: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.nav-sub-item {
  font-size: 12px;
  line-height: 1.4;
  color: var(--muted);
  padding: 2px 0;
}
.nav-sub-item:hover { color: var(--ink); text-decoration: none; }

.sidebar-foot {
  padding: 10px 12px;
  border-top: 1px solid var(--border);
}

.theme-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 9px;
  background: var(--surface-alt);
  border: 1px solid var(--border);
  color: var(--ink);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.theme-btn:hover { border-color: var(--border-strong); }

.sidebar-backdrop {
  display: none;
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  z-index: 95;
}

/* Main Reading Area */
.main {
  flex: 1;
  margin-left: var(--sidebar-w);
  min-width: 0;
  padding: 38px 36px 72px;
}

/* Library Shelf Bar */
.library-shelf {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 14px 18px 16px;
  margin-bottom: 22px;
  box-shadow: var(--shadow-sm);
}

.shelf-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.shelf-brand {
  font-family: var(--font-serif);
  font-size: 14.5px;
  font-weight: 700;
  color: var(--ink);
}

.shelf-hint {
  font-size: 12px;
  color: var(--muted);
}

.shelf-track {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.shelf-book {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 11px 14px;
  border-radius: 11px;
  border: 1px solid var(--border);
  background: var(--surface-alt);
  color: var(--ink);
  transition: border-color 0.16s ease, transform 0.16s ease;
}

.shelf-book.active {
  border-color: var(--accent);
  background: var(--accent-soft);
}
.shelf-book.active:hover { text-decoration: none; transform: translateY(-1px); }
.shelf-book.upcoming { opacity: 0.72; border-style: dashed; }

.shelf-issue {
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  color: var(--accent);
}
.shelf-book.upcoming .shelf-issue { color: var(--muted); }

.shelf-title {
  font-family: var(--font-serif);
  font-size: 14.2px;
  font-weight: 700;
  line-height: 1.35;
}

.shelf-status {
  font-size: 11.5px;
  color: var(--muted);
}
.shelf-status.live { color: var(--emerald); font-weight: 700; }

/* Cover / Index & Dashboard Container */
.cover-wrap, .dashboard-wrap {
  max-width: 960px;
  margin: 0 auto;
}

.cover-hero, .dash-hero {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 18px;
  padding: 36px 40px 32px;
  box-shadow: var(--shadow-sm);
  margin-bottom: 32px;
}

.cover-eyebrow {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: var(--accent);
  margin-bottom: 10px;
}

.cover-title {
  font-family: var(--font-serif);
  font-size: clamp(28px, 3.8vw, 40px);
  font-weight: 700;
  line-height: 1.26;
  margin: 0 0 10px;
  letter-spacing: 0.04em;
}

.cover-subtitle {
  margin: 0 0 18px;
  font-family: var(--font-serif);
  font-size: clamp(16.5px, 1.9vw, 21px);
  font-weight: 500;
  line-height: 1.58;
  color: var(--accent);
}

.cover-lead {
  font-size: 16px;
  line-height: 1.85;
  color: var(--ink-soft);
  margin: 0 0 22px;
  max-width: 780px;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 24px;
}

.hero-cta {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 10px 20px;
  border-radius: 999px;
  background: var(--accent);
  border: 1px solid var(--accent);
  color: #ffffff;
  font-weight: 700;
  font-size: 14px;
  cursor: pointer;
}
.hero-cta:hover { text-decoration: none; opacity: 0.92; }
.hero-cta.secondary {
  background: var(--ink);
  border-color: var(--ink);
  color: var(--bg);
}
.hero-cta.ghost {
  background: var(--surface-alt);
  border-color: var(--border-strong);
  color: var(--ink);
}
.hero-cta.ghost:hover { border-color: var(--accent); color: var(--accent); }

.cover-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 18px;
}

.stat-box {
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stat-box strong {
  font-family: var(--font-serif);
  font-size: 20px;
  color: var(--ink);
  line-height: 1.2;
}

.stat-box span {
  font-size: 12px;
  color: var(--muted);
}

.hero-progress-box {
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 12px 16px;
}

.hp-top, .hp-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.hp-top { font-size: 13px; margin-bottom: 7px; }
.hp-foot { font-size: 12px; color: var(--muted); margin-top: 8px; }

.text-link-btn {
  background: transparent;
  border: none;
  padding: 0;
  color: var(--accent);
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
}
.text-link-btn:hover { text-decoration: underline; }

.section-bar {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

.section-bar h2 {
  font-family: var(--font-serif);
  font-size: 22px;
  margin: 0;
}

.section-bar span {
  font-size: 13px;
  color: var(--muted);
}

.vol-jump-bar, .dash-anchor-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 22px;
}

.vol-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 13px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  color: var(--ink-soft);
  font-size: 12.8px;
  font-weight: 600;
  cursor: pointer;
}
.vol-pill span {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--accent);
  font-weight: 700;
}
.vol-pill:hover { border-color: var(--accent); color: var(--accent); text-decoration: none; }
.vol-pill.btn-pill { background: var(--surface-alt); }

/* Volume Sections & 16:9 Cinema Cover Banners */
.volume-section {
  margin-bottom: 42px;
  scroll-margin-top: 24px;
}

.volume-banner {
  position: relative;
  border-radius: 16px;
  overflow: hidden;
  margin-bottom: 18px;
  border: 1px solid var(--border);
  box-shadow: var(--shadow-md);
}

.volume-banner.has-image {
  aspect-ratio: 16 / 9;
  display: flex;
  align-items: flex-end;
  background: #14171f;
}

.volume-cover-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.volume-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(12, 14, 19, 0.12) 0%, rgba(12, 14, 19, 0.56) 55%, rgba(12, 14, 19, 0.90) 100%);
}

.volume-banner.has-image .volume-content {
  position: relative;
  z-index: 2;
  padding: 28px 30px;
  color: #f8fafc;
  width: 100%;
}

.volume-banner.has-image .volume-kicker {
  color: #fbbf24;
}

.volume-banner.has-image .volume-sub {
  color: rgba(241, 245, 249, 0.88);
}

/* Composite just the lead image separately from its rounded frame.
   Narrow screens gain little from an extra texture. */
@media (min-width: 961px) {
  .hero-cover-art.is-poster-cover img,
  .volume-section:first-of-type .volume-cover-img {
    will-change: transform;
  }
}

/* Graceful Fallback Pure-Color Editorial Volume Banner */
.volume-banner.fallback-banner {
  padding: 26px 30px;
  color: #f8fafc;
}

.vol-theme-1.fallback-banner { background: linear-gradient(135deg, #2b1815 0%, #6d261d 55%, #1d1a1a 100%); }
.vol-theme-2.fallback-banner { background: linear-gradient(135deg, #16202e 0%, #2b3f5c 55%, #141821 100%); }
.vol-theme-3.fallback-banner { background: linear-gradient(135deg, #1c241d 0%, #374b38 55%, #151917 100%); }
.vol-theme-4.fallback-banner { background: linear-gradient(135deg, #24192e 0%, #4b2a63 55%, #141622 100%); }

.volume-kicker {
  font-family: var(--font-mono);
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: #fcd34d;
  margin-bottom: 6px;
}

.volume-title {
  font-family: var(--font-serif);
  font-size: clamp(21px, 2.8vw, 28px);
  line-height: 1.3;
  margin: 0 0 8px;
}

.volume-sub {
  margin: 0;
  font-size: 14px;
  line-height: 1.65;
  color: rgba(241, 245, 249, 0.86);
  max-width: 740px;
}

.episode-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.episode-card {
  display: flex;
  flex-direction: column;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 18px 20px;
  color: var(--ink);
  box-shadow: var(--shadow-sm);
  transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}

.episode-card:hover {
  transform: translateY(-2px);
  border-color: var(--accent);
  box-shadow: var(--shadow-md);
  text-decoration: none;
}

.episode-card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.episode-status-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.card-read-badge {
  display: none;
  font-size: 11px;
  font-weight: 700;
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--emerald-soft);
  color: var(--emerald);
}
.episode-card.is-read .card-read-badge { display: inline-block; }

.episode-kicker {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 700;
  color: var(--accent);
  background: var(--accent-soft);
  padding: 2px 9px;
  border-radius: 999px;
}

.episode-meta { font-size: 12px; color: var(--muted); }

.episode-card-title {
  font-family: var(--font-serif);
  font-size: 18px;
  line-height: 1.4;
  margin: 0 0 8px;
}

.episode-card-excerpt {
  font-size: 13.8px;
  line-height: 1.7;
  color: var(--muted);
  margin: 0 0 14px;
  flex: 1;
}

.episode-card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding-top: 11px;
  border-top: 1px dashed var(--border);
}

.card-pill {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--amber);
  background: rgba(180, 83, 9, 0.10);
  padding: 2px 9px;
  border-radius: 999px;
}

.read-more { font-size: 13px; font-weight: 700; color: var(--accent); margin-left: auto; }

.empty-state {
  background: var(--surface);
  border: 1px dashed var(--border-strong);
  border-radius: 14px;
  padding: 40px 28px;
  text-align: center;
  color: var(--muted);
}

/* Dashboard / War Room */
.war-section {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 18px;
  padding: 26px 28px;
  box-shadow: var(--shadow-sm);
  margin-bottom: 28px;
  scroll-margin-top: 20px;
}

.war-sec-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  margin-bottom: 18px;
}

.war-sec-head h2 {
  font-family: var(--font-serif);
  font-size: 22px;
  margin: 4px 0 6px;
}

.war-sec-head p {
  margin: 0;
  font-size: 13.8px;
  color: var(--muted);
  line-height: 1.65;
}

.war-count-pill {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 700;
  padding: 5px 11px;
  border-radius: 999px;
  background: var(--surface-alt);
  border: 1px solid var(--border);
  color: var(--ink-soft);
}

.war-network-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.95fr);
  gap: 18px;
  align-items: start;
}

.network-stage {
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 12px;
}

.network-svg-wrap svg {
  display: block;
  width: 100%;
  height: auto;
}

.net-edge {
  stroke: var(--border-strong);
  stroke-width: 1.6;
  fill: none;
  transition: stroke 0.16s ease, stroke-width 0.16s ease, opacity 0.16s ease;
}
.net-edge.active {
  stroke: var(--accent);
  stroke-width: 2.5;
}
.net-edge.dim { opacity: 0.25; }

.net-edge-lbl {
  font-size: 10.5px;
  fill: var(--muted);
  text-anchor: middle;
  pointer-events: none;
}

.net-node { cursor: pointer; }
.net-node circle {
  transition: transform 0.16s ease, stroke-width 0.16s ease;
  transform-box: fill-box;
  transform-origin: center;
}
.net-node:hover circle { transform: scale(1.06); }
.net-node.selected circle { stroke-width: 3.5; filter: drop-shadow(0 4px 12px rgba(179, 58, 43, 0.35)); }
.net-node text {
  font-size: 12px;
  font-weight: 700;
  text-anchor: middle;
  pointer-events: none;
}

.network-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed var(--border);
}

.char-dossier {
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-top: 3px solid var(--accent);
  border-radius: 14px;
  padding: 18px 20px;
}

.dossier-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.dossier-name {
  font-family: var(--font-serif);
  font-size: 21px;
  font-weight: 700;
  margin: 0;
}

.dossier-role {
  font-size: 12px;
  font-weight: 700;
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent);
}

.dossier-block {
  margin: 12px 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--surface);
  border: 1px solid var(--border);
  font-size: 13.6px;
  line-height: 1.65;
}

.dossier-block-k {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--muted);
  margin-bottom: 3px;
}

.dossier-eps {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 12px;
}

.ep-jump-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 11px;
  border-radius: 999px;
  background: var(--accent);
  color: #ffffff;
  font-size: 12.2px;
  font-weight: 700;
}
.ep-jump-chip:hover { text-decoration: none; opacity: 0.9; color: #ffffff; }

/* War Room Timeline */
.war-timeline {
  position: relative;
  padding-left: 22px;
  border-left: 2px solid var(--border-strong);
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 14px;
}

.tl-item {
  position: relative;
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 14px 16px;
}

.tl-item::before {
  content: "";
  position: absolute;
  left: -29px;
  top: 18px;
  width: 12px;
  height: 12px;
  border-radius: 999px;
  background: var(--accent);
  border: 2px solid var(--surface);
}

.tl-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 6px;
}

.tl-date {
  font-family: var(--font-mono);
  font-size: 12.5px;
  font-weight: 800;
  color: var(--accent);
}

.tl-cat {
  font-size: 11.5px;
  font-weight: 700;
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--ink-soft);
}

.tl-title {
  font-family: var(--font-serif);
  font-size: 16.5px;
  font-weight: 700;
  margin: 0 0 5px;
}

.tl-desc {
  font-size: 13.8px;
  line-height: 1.65;
  color: var(--ink-soft);
  margin: 0 0 8px;
}

.tl-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  font-size: 12.2px;
}

.tl-money {
  font-family: var(--font-mono);
  color: var(--amber);
  font-weight: 700;
}

/* Article Typography (max-width 760px) */
.article-wrap {
  max-width: 760px;
  margin: 0 auto;
}

.article-header {
  padding-bottom: 20px;
  margin-bottom: 28px;
  border-bottom: 1px solid var(--border);
}

.article-breadcrumb {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: var(--muted);
  margin-bottom: 10px;
}
.article-breadcrumb a { color: var(--muted); }
.article-breadcrumb a:hover { color: var(--accent); }

.article-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 12px;
}

.meta-pill {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 700;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--surface-alt);
  border: 1px solid var(--border);
  color: var(--ink-soft);
}

.meta-pill.accent {
  background: var(--accent-soft);
  border-color: transparent;
  color: var(--accent);
  font-family: var(--font-sans);
}

.meta-text { font-size: 13px; color: var(--muted); }

.article-title {
  font-family: var(--font-serif);
  font-size: clamp(26px, 3.6vw, 35px);
  line-height: 1.32;
  margin: 0 0 16px;
  letter-spacing: -0.01em;
}

.article-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.action-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 999px;
  background: var(--surface-alt);
  border: 1px solid var(--border-strong);
  color: var(--ink);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}
.action-chip:hover { border-color: var(--accent); color: var(--accent); }
.action-chip.is-read {
  background: var(--emerald-soft);
  border-color: var(--emerald);
  color: var(--emerald);
}

.action-tip {
  font-size: 12px;
  color: var(--muted);
  margin-left: auto;
}

.article-body {
  font-size: 17px;
  line-height: 1.85;
  color: var(--ink);
}

.article-body h2 {
  font-family: var(--font-serif);
  font-size: 23px;
  line-height: 1.4;
  margin: 42px 0 16px;
  padding-top: 18px;
  border-top: 1px solid var(--border);
  scroll-margin-top: 24px;
}

.article-body h3 {
  font-family: var(--font-serif);
  font-size: 19px;
  line-height: 1.45;
  margin: 28px 0 12px;
  color: var(--ink);
}

.article-body h4 {
  font-size: 16.5px;
  margin: 20px 0 8px;
}

.article-body p { margin: 0 0 18px; }
.article-body ul, .article-body ol { margin: 0 0 20px; padding-left: 1.55em; }
.article-body li { margin-bottom: 8px; }

.article-body blockquote {
  position: relative;
  margin: 22px 0;
  padding: 14px 18px;
  background: var(--surface-alt);
  border-left: 4px solid var(--accent);
  border-radius: 0 10px 10px 0;
  color: var(--ink-soft);
  font-size: 15.5px;
}

.article-body blockquote p:last-child { margin-bottom: 0; }

.bq-clip-btn {
  display: inline-flex;
  align-items: center;
  margin-top: 8px;
  padding: 2px 9px;
  border-radius: 999px;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--muted);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
}
.bq-clip-btn:hover { border-color: var(--accent); color: var(--accent); }

.article-body code {
  font-family: var(--font-mono);
  font-size: 0.88em;
  background: var(--surface-alt);
  border: 1px solid var(--border);
  padding: 1px 6px;
}

.article-body pre {
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 14px 16px;
  overflow-x: auto;
  margin: 20px 0;
}
.article-body pre code { border: none; padding: 0; background: transparent; }

.editorial-rule {
  border: none;
  border-top: 1px solid var(--border);
  margin: 32px 0;
}

.ep-finish-card {
  margin-top: 38px;
  padding: 18px 20px;
  border-radius: 14px;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}

.ep-finish-left {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.ep-finish-left strong { font-size: 15px; }
.ep-finish-left span { font-size: 12.8px; color: var(--muted); }
.ep-finish-right { display: flex; gap: 8px; flex-wrap: wrap; }

/* Tables */
.table-wrap {
  width: 100%;
  overflow-x: auto;
  margin: 24px 0;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface);
}

.table-wrap table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14.5px;
  line-height: 1.65;
}

.table-wrap th {
  background: var(--surface-alt);
  font-weight: 700;
  padding: 11px 14px;
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}

.table-wrap td {
  padding: 11px 14px;
  border-bottom: 1px solid var(--border);
  vertical-align: top;
}

.table-wrap tr:last-child td { border-bottom: none; }

/* Figures & Lightbox */
.editorial-figure { margin: 30px 0; text-align: center; }

.figure-trigger {
  position: relative;
  display: block;
  width: 100%;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: 14px;
  overflow: hidden;
  background: var(--surface);
  box-shadow: var(--shadow-md);
  cursor: zoom-in;
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}

.figure-trigger:hover { transform: translateY(-2px); }
.figure-trigger img { display: block; width: 100%; height: auto; }

.figure-zoom-hint {
  position: absolute;
  right: 12px;
  bottom: 12px;
  font-size: 11.5px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(17, 19, 24, 0.76);
  color: #f8fafc;
  opacity: 0;
  transition: opacity 0.15s ease;
}
.figure-trigger:hover .figure-zoom-hint { opacity: 1; }
.editorial-figure figcaption { margin-top: 10px; font-size: 13px; color: var(--muted); }

.lightbox {
  display: none;
  position: fixed;
  inset: 0;
  z-index: 220;
  background: rgba(10, 12, 16, 0.90);
  padding: 28px;
  align-items: center;
  justify-content: center;
}
.lightbox.open { display: flex; }

.lightbox-close {
  position: fixed;
  top: 18px;
  right: 22px;
  width: 40px;
  height: 40px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.12);
  color: #ffffff;
  font-size: 18px;
  cursor: pointer;
}

.lightbox-inner {
  max-width: min(1220px, 94vw);
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}
.lightbox-inner img {
  max-width: 100%;
  max-height: 82vh;
  border-radius: 10px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);
}
.lightbox-inner p { margin: 0; color: #e2e8f0; font-size: 13.5px; text-align: center; }

/* Search Modal & Note Modal */
.modal-backdrop {
  display: none;
  position: fixed;
  inset: 0;
  z-index: 230;
  background: rgba(10, 12, 16, 0.62);
  backdrop-filter: blur(3px);
  padding: 54px 16px 24px;
  align-items: flex-start;
  justify-content: center;
}
.modal-backdrop.open { display: flex; }

#searchModal, #noteModal {
  bottom: auto;
  height: 100vh;
  height: 100dvh;
  padding: clamp(8px, 6vh, 54px) 16px clamp(8px, 3vh, 24px);
  padding-top: max(env(safe-area-inset-top), clamp(8px, 6dvh, 54px));
  padding-bottom: max(env(safe-area-inset-bottom), clamp(8px, 3dvh, 24px));
  padding-inline: max(12px, env(safe-area-inset-left)) max(12px, env(safe-area-inset-right));
  overflow-y: auto;
  overscroll-behavior: contain;
}

.search-dialog, .note-dialog {
  width: 100%;
  min-width: 0;
  max-width: 680px;
  max-height: 100%;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: 16px;
  box-shadow: var(--shadow-lg);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.search-dialog > :not(.search-results), .note-dialog > :not(.note-body) {
  flex: none;
}
.search-results, .note-body {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.search-head, .note-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--border);
}

.note-head { justify-content: space-between; }
.note-head h3 { margin: 0; font-family: var(--font-serif); font-size: 17px; }

.search-head input {
  flex: 1;
  min-width: 0;
  border: none;
  background: transparent;
  color: var(--ink);
  font-size: 16px;
  outline: none;
  font-family: var(--font-sans);
}

.modal-close {
  background: var(--surface-alt);
  border: 1px solid var(--border);
  color: var(--muted);
  border-radius: 7px;
  padding: 4px 9px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}
.modal-close:hover { color: var(--ink); border-color: var(--border-strong); }

.search-meta {
  padding: 8px 16px;
  font-size: 12px;
  color: var(--muted);
  background: var(--surface-alt);
  border-bottom: 1px solid var(--border);
}

.search-results {
  max-height: min(56vh, 440px);
  overflow-wrap: anywhere;
  padding: 8px;
}

.search-item {
  display: block;
  padding: 10px 12px;
  border-radius: 10px;
  color: var(--ink);
  border: 1px solid transparent;
  margin-bottom: 4px;
}
.search-item:hover, .search-item.active {
  background: var(--surface-alt);
  border-color: var(--accent);
  text-decoration: none;
}

.search-item-top {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 3px;
}

.search-badge {
  flex: none;
  white-space: nowrap;
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent);
}

.search-item-title { font-weight: 700; font-size: 14px; }
.search-item-sub { font-size: 12px; color: var(--muted); }
.search-item-snip { font-size: 13px; color: var(--ink-soft); line-height: 1.55; margin-top: 4px; }
.search-item mark {
  background: rgba(245, 158, 11, 0.30);
  color: var(--ink);
  padding: 0 2px;
  border-radius: 3px;
}

.search-foot {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 12px;
  justify-content: space-between;
  padding: 9px 16px;
  font-size: 11.5px;
  color: var(--muted);
  border-top: 1px solid var(--border);
  background: var(--surface-alt);
}

/* Bookmarks Drawer */
.drawer-backdrop {
  display: none;
  position: fixed;
  inset: 0;
  z-index: 210;
  background: rgba(10, 12, 16, 0.48);
}
.drawer-backdrop.open { display: block; }

.bookmarks-drawer {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: min(440px, 94vw);
  background: var(--surface);
  border-left: 1px solid var(--border);
  box-shadow: var(--shadow-lg);
  z-index: 215;
  display: flex;
  flex-direction: column;
  transform: translateX(104%);
  transition: transform 0.22s ease;
}
.bookmarks-drawer.open { transform: translateX(0); }

.drawer-head {
  padding: 18px 18px 14px;
  border-bottom: 1px solid var(--border);
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}
.drawer-head h3 { margin: 0 0 3px; font-family: var(--font-serif); font-size: 18px; }
.drawer-head p { margin: 0; font-size: 12.2px; color: var(--muted); }

.drawer-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  padding: 12px 18px;
  border-bottom: 1px solid var(--border);
  background: var(--surface-alt);
}

.drawer-body {
  flex: 1;
  overflow-y: auto;
  padding: 14px 18px 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.bm-card {
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-left: 3px solid var(--accent);
  border-radius: 10px;
  padding: 12px 14px;
}

.bm-card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.bm-src { font-size: 12px; font-weight: 700; color: var(--accent); }
.bm-del {
  background: transparent;
  border: none;
  color: var(--muted);
  font-size: 12px;
  cursor: pointer;
}
.bm-del:hover { color: var(--accent); }

.bm-quote {
  font-size: 13.8px;
  line-height: 1.65;
  color: var(--ink);
  margin: 0 0 6px;
}

.bm-note {
  font-size: 12.6px;
  color: var(--ink-soft);
  padding: 6px 9px;
  border-radius: 6px;
  background: var(--surface);
  border: 1px solid var(--border);
  margin-bottom: 6px;
}

.bm-time { font-size: 11px; color: var(--muted); font-family: var(--font-mono); }

/* Floating Selection Clipper */
.selection-pop {
  display: none;
  position: fixed;
  z-index: 205;
  padding: 6px 12px;
  border-radius: 999px;
  background: var(--ink);
  color: var(--bg);
  border: 1px solid var(--border-strong);
  box-shadow: var(--shadow-md);
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
}
.selection-pop.visible { display: inline-flex; align-items: center; }

.note-body { padding: 14px 16px; display: flex; flex-direction: column; gap: 8px; }
.note-label { font-size: 12.5px; font-weight: 700; color: var(--ink-soft); }
.note-body textarea {
  width: 100%;
  flex: none;
  border-radius: 9px;
  border: 1px solid var(--border-strong);
  background: var(--surface-alt);
  color: var(--ink);
  padding: 9px 11px;
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 1.55;
  resize: vertical;
}
.note-foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid var(--border);
  background: var(--surface-alt);
}

@media (max-width: 680px), (pointer: coarse) {
  .note-body textarea { font-size: 16px; }
}
#searchModal.compact, #noteModal.compact {
  padding-block: max(6px, env(safe-area-inset-top)) max(6px, env(safe-area-inset-bottom));
}
.compact :is(.search-head, .note-head, .search-foot, .note-foot, .search-meta, .note-body) {
  padding: 6px 12px;
}
.compact .modal-close { min-height: 32px; }

/* When a keyboard leaves very little space, let the entire panel scroll too. */
.compact :is(.search-dialog, .note-dialog) {
  min-height: 200px;
}

/* Interactive Sandbox Cards */
.sandbox-card {
  margin: 32px 0;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-top: 3px solid var(--accent);
  border-radius: 16px;
  padding: 22px 24px 24px;
  box-shadow: var(--shadow-sm);
}

.sandbox-head { margin-bottom: 18px; }

.sandbox-badge {
  display: inline-block;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--accent);
  background: var(--accent-soft);
  padding: 2px 9px;
  border-radius: 999px;
  margin-bottom: 8px;
}

.sandbox-title {
  font-family: var(--font-serif) !important;
  font-size: 20px !important;
  margin: 0 0 6px !important;
  line-height: 1.35 !important;
}

.sandbox-sub {
  font-size: 13.5px !important;
  color: var(--muted) !important;
  margin: 0 !important;
  line-height: 1.6 !important;
}

.sb-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 12px;
  margin-bottom: 14px;
}

.sb-box {
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: 11px;
  padding: 12px 14px;
}

.sb-label {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
  font-size: 13px;
  font-weight: 700;
  margin-bottom: 8px;
}

.sb-label .sb-val {
  font-family: var(--font-mono);
  color: var(--accent);
}

.sb-range {
  width: 100%;
  accent-color: var(--accent);
  cursor: pointer;
}

.sb-kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(165px, 1fr));
  gap: 10px;
  margin: 14px 0;
}

.sb-kpi {
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 11px 13px;
}

.sb-kpi-k { font-size: 11.5px; color: var(--muted); margin-bottom: 3px; }
.sb-kpi-v { font-size: 16px; font-weight: 800; line-height: 1.3; }
.sb-kpi-sub { font-size: 11.5px; color: var(--muted); margin-top: 2px; }

.sb-btn-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
}

.sb-btn {
  appearance: none;
  padding: 7px 13px;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--surface-alt);
  color: var(--ink);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.14s ease;
}

.sb-btn:hover { border-color: var(--accent); color: var(--accent); text-decoration: none; }
.sb-btn.active, .sb-btn.primary {
  background: var(--accent);
  border-color: var(--accent);
  color: #ffffff;
}

.sb-meter-row { margin: 10px 0; }
.sb-meter-head {
  display: flex;
  justify-content: space-between;
  font-size: 12.8px;
  font-weight: 700;
  margin-bottom: 5px;
}

.sb-track {
  position: relative;
  width: 100%;
  height: 10px;
  border-radius: 999px;
  background: var(--surface-alt);
  border: 1px solid var(--border);
  overflow: hidden;
}

.sb-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.2s ease, background-color 0.2s ease;
}

.sb-note {
  margin-top: 12px;
  padding: 12px 14px;
  border-radius: 10px;
  background: var(--surface-alt);
  border-left: 3px solid var(--amber);
  font-size: 13.8px;
  line-height: 1.65;
  color: var(--ink-soft);
}

.sb-canvas-wrap {
  width: 100%;
  margin: 12px 0;
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: 11px;
  padding: 10px;
}

.sb-canvas { display: block; width: 100%; height: 220px; }

.sb-ledger-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 12px 0;
}

.sb-ledger-item {
  width: 100%;
  text-align: left;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--surface-alt);
  color: var(--ink);
  cursor: pointer;
  transition: border-color 0.14s ease, opacity 0.14s ease;
}
.sb-ledger-item.selected { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
.sb-ledger-item.dimmed { opacity: 0.42; }

.sb-ledger-top {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 13.2px;
  font-weight: 700;
  margin-bottom: 6px;
}

.sb-quiz-opts { display: flex; flex-direction: column; gap: 8px; margin: 12px 0; }
.sb-quiz-opt {
  text-align: left;
  padding: 11px 14px;
  border-radius: 10px;
  border: 1px solid var(--border-strong);
  background: var(--surface-alt);
  color: var(--ink);
  font-size: 14px;
  line-height: 1.55;
  cursor: pointer;
}
.sb-quiz-opt:hover { border-color: var(--accent); }
.sb-quiz-opt.picked { border-color: var(--accent); background: var(--accent-soft); }

.sb-check-list { display: flex; flex-direction: column; gap: 9px; margin: 12px 0; }

.sb-check-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 11px 13px;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--surface-alt);
  cursor: pointer;
  font-size: 14px;
  line-height: 1.55;
}

.sb-check-item input[type="checkbox"] {
  margin-top: 4px;
  width: 17px;
  height: 17px;
  accent-color: var(--accent);
  cursor: pointer;
}

.sb-check-item.checked { border-color: var(--emerald); }

.sb-case-card {
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 16px 18px;
  margin-bottom: 12px;
}

.sb-case-meta {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin: 12px 0;
}

/* Footer */
.site-footer {
  max-width: 760px;
  margin: 56px auto 0;
  padding-top: 26px;
  border-top: 1px solid var(--border);
}

.cover-wrap + .site-footer,
.dashboard-wrap + .site-footer { max-width: 960px; }

.footer-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 24px;
}

.footer-btn {
  display: inline-flex;
  align-items: center;
  padding: 9px 16px;
  border-radius: 9px;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--ink);
  font-size: 13.8px;
  font-weight: 600;
}

.footer-btn:hover { border-color: var(--accent); color: var(--accent); text-decoration: none; }
.footer-btn.primary { background: var(--accent); border-color: var(--accent); color: #ffffff; }
.footer-btn.primary:hover { opacity: 0.92; color: #ffffff; }
.footer-btn.subtle { border-color: transparent; background: transparent; color: var(--muted); }

.footer-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 12.8px;
  color: var(--muted);
}

.gh-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 999px;
  color: var(--muted);
  border: 1px solid var(--border);
}
.gh-link:hover { color: var(--ink); border-color: var(--border-strong); text-decoration: none; }

/* Responsive */
@media (max-width: 1080px) {
  .war-network-grid { grid-template-columns: 1fr; }
}

@media (max-width: 1024px) {
  .mobile-bar { display: flex; }
  .desktop-topbar { display: none !important; }
  .sidebar {
    transform: translateX(-102%);
    transition: transform 0.22s ease;
    box-shadow: var(--shadow-md);
  }
  .sidebar.open { transform: translateX(0); }
  .sidebar-close { display: inline-block; }
  .sidebar-backdrop.open { display: block; }
  .main { margin-left: 0 !important; padding: 22px 16px 88px !important; }
  .cover-hero, .dash-hero { padding: 24px 20px; }
  .cover-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .episode-grid, .shelf-track, .sb-case-meta { grid-template-columns: 1fr; }
  .war-section { padding: 20px 18px; }
  .action-tip { margin-left: 0; width: 100%; }
  .split-hero { grid-template-columns: 1fr !important; gap: 22px !important; }
  .hero-cover-art { max-width: 260px; margin: 0 auto; order: -1; }
  .article-rail { display: none !important; }
}

/* =========================================================
 * v5.0 EDITORIAL READING UPGRADE (Typography, Immersion, Aa,
 * Currency De-Noising, Entity Popovers, Next-Ep, Quote Card)
 * ========================================================= */

/* User Font Size & Line-Height Preferences */
html[data-size="15"] { --body-size: 15.5px; }
html[data-size="17"] { --body-size: 17px; }
html[data-size="19"] { --body-size: 19px; }
html[data-size="21"] { --body-size: 21px; }

html[data-lh="1.72"] { --body-lh: 1.72; }
html[data-lh="1.88"] { --body-lh: 1.88; }
html[data-lh="2.05"] { --body-lh: 2.05; }

/* 3 Luxury Font Modes: Editorial (Serif Display + Crisp Sans Body) / Book Serif / Clean Sans */
html[data-font="serif"] .article-body,
html[data-font="serif"] .cover-lead,
html[data-font="serif"] .episode-card-excerpt {
  font-family: var(--font-serif);
  letter-spacing: 0.024em;
  line-break: strict;
}
html[data-font="sans"] .cover-title,
html[data-font="sans"] .article-title,
html[data-font="sans"] .article-body h2,
html[data-font="sans"] .article-body h3,
html[data-font="sans"] .episode-card-title,
html[data-font="sans"] .next-ep-title {
  font-family: var(--font-sans);
  letter-spacing: -0.015em;
}
html[data-font="editorial"] .article-body blockquote {
  font-family: var(--font-serif);
}

/* Luxury Editorial Typography Micro-Details */
.cover-title, .article-title, .article-body h2, .article-body h3, .next-ep-title {
  text-wrap: balance;
  font-feature-settings: "kern" 1, "liga" 1;
}
.article-title {
  font-weight: 900;
  letter-spacing: -0.02em;
  line-height: 1.3;
}
.article-body {
  font-size: var(--body-size);
  line-height: var(--body-lh);
  letter-spacing: 0.015em;
  font-variant-numeric: tabular-nums;
}
.article-body p {
  margin: 0 0 1.25em;
  text-align: justify;
  text-justify: inter-ideograph;
  hanging-punctuation: first allow-end;
}
.article-body strong {
  font-weight: 700;
  color: var(--ink);
}
.article-body h2 {
  font-weight: 700;
  letter-spacing: -0.015em;
  font-size: clamp(21px, 2.4vw, 25px);
}
.meta-pill, .episode-kicker, .nav-num, .stat-box strong, .sp-row strong, .amt-main, .amt-sub {
  font-variant-numeric: tabular-nums;
}

/* Slim Desktop Reader Topbar & Collapsible Sidebar */
.desktop-topbar {
  position: sticky;
  top: 0;
  z-index: 85;
  height: 50px;
  padding: 0 20px;
  margin-left: var(--sidebar-w);
  background: color-mix(in srgb, var(--bg) 86%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  transition: margin-left 0.22s ease, background-color 0.2s ease;
}
.dt-left, .dt-right {
  display: flex;
  align-items: center;
  gap: 8px;
}
.dt-crumb {
  font-family: var(--font-serif);
  font-weight: 700;
  font-size: 14.5px;
  color: var(--ink);
  margin-left: 4px;
}
.dt-crumb:hover { text-decoration: none; color: var(--accent); }
.dt-pct {
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--muted);
  margin-left: 4px;
}
.dt-btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 8px;
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--ink-soft);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease, background-color 0.15s ease;
}
.dt-btn:hover { border-color: var(--accent); color: var(--ink); }
.dt-btn kbd {
  font-family: var(--font-mono);
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 4px;
  background: var(--surface-alt);
  border: 1px solid var(--border);
  color: var(--muted);
}

.sidebar {
  transition: transform 0.22s ease;
}
.main {
  transition: margin-left 0.22s ease;
  padding-top: 30px;
}

@media (min-width: 1025px) {
  html.sidebar-collapsed .sidebar {
    transform: translateX(-100%);
  }
  html.sidebar-collapsed .main,
  html.sidebar-collapsed .desktop-topbar {
    margin-left: 0;
  }
}

/* Cinematic Split Homepage Hero */
.split-hero {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(240px, 310px);
  gap: 34px;
  align-items: center;
  padding: 36px 38px;
}
.hero-copy { min-width: 0; }
.hero-cover-art {
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid var(--border-strong);
  box-shadow: var(--shadow-lg);
  background: #0d1016;
  aspect-ratio: 4 / 5;
}
.hero-cover-art img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.hero-meta-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
  color: var(--muted);
  margin: 0 0 20px;
}
.hero-meta-strip strong { color: var(--ink); font-weight: 700; }
.hero-sub-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  color: var(--muted);
  margin-top: -6px;
}
.hero-progress-box { margin-top: 18px; }
.is-hidden { display: none !important; }
.compact-shelf {
  margin-top: 40px;
  margin-bottom: 0;
  opacity: 0.92;
}

/* Golden Chinese Reading Column (660px = ~34-36 CJK chars/line) + Ambient Right Rail */
.article-stage {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  gap: 36px;
  max-width: 1020px;
  margin: 0 auto;
}
.article-wrap {
  width: 100%;
  max-width: 660px;
  min-width: 0;
  margin: 0 auto;
}
.site-footer { max-width: 660px; }

.article-rail {
  width: 210px;
  flex: 0 0 210px;
  position: sticky;
  top: 76px;
  max-height: calc(100vh - 104px);
  overflow-y: auto;
  overflow-x: hidden;
  display: none;
}
@media (min-width: 1220px) {
  .article-rail { display: block; }
  .article-stage { justify-content: center; }
  .article-wrap { margin: 0; }
}
.rail-inner {
  border-left: 1px solid var(--border);
  padding-left: 14px;
}
.rail-title {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: var(--muted);
  margin-bottom: 10px;
}
.rail-nav {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.rail-link {
  font-size: 12.2px;
  line-height: 1.45;
  color: var(--muted);
  padding: 2px 0;
  transition: color 0.15s ease, transform 0.15s ease;
}
.rail-link:hover { color: var(--ink); text-decoration: none; }
.rail-link.active {
  color: var(--accent);
  font-weight: 700;
  transform: translateX(2px);
}

/* Visual De-Noising for Tri-Currency Amounts */
.tri-amt {
  cursor: pointer;
  border-bottom: 1px dotted color-mix(in srgb, var(--accent) 72%, transparent);
  padding-bottom: 1px;
  transition: color .16s, border-color .16s, background-color .16s;
  touch-action: manipulation;
}
.tri-amt:hover, .tri-amt:focus-visible {
  color: var(--accent);
  border-bottom-color: currentColor;
  border-bottom-style: solid;
  background: var(--accent-soft);
}
.tri-amt:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
.tri-amt .amt-main { font-weight: 600; color: inherit; }
.tri-amt .amt-sub { display: none; }
.cur-pop {
  position: fixed; z-index: 160; pointer-events: none; padding: 7px 13px; border-radius: 12px;
  background: #17130ff7; border: 1px solid #d7b27a66; color: #f2e8d8;
  font: 12.5px/1.55 var(--font-sans); box-shadow: 0 5px 24px #0806035e;
  opacity: 0; transform: translate(-50%, 4px); transition: opacity .16s, transform .18s;
  width: max-content; max-width: calc(100vw - 28px); text-align: center; text-wrap: balance;
}
.cur-pop.show { opacity: 1; transform: translate(-50%,0); }
@media (prefers-reduced-motion: reduce) { .tri-amt, .cur-pop {transition: none} }

/* Inline Character / Entity Dotted Highlight & Floating Mini Dossier */
.entity-ref {
  border-bottom: 1.5px dotted color-mix(in srgb, var(--accent) 55%, var(--muted));
  cursor: pointer;
  padding-bottom: 1px;
  transition: background-color 0.14s ease, border-color 0.14s ease;
}
.entity-ref:hover {
  background: var(--accent-soft);
  border-bottom-color: var(--accent);
}
.entity-popover {
  position: fixed;
  z-index: 210;
  width: min(330px, calc(100vw - 24px));
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-top: 3px solid var(--accent);
  border-radius: 13px;
  padding: 14px 16px;
  box-shadow: var(--shadow-lg);
  opacity: 0;
  pointer-events: none;
  transform: translateY(6px);
  transition: opacity 0.15s ease, transform 0.15s ease;
}
.entity-popover.open {
  opacity: 1;
  pointer-events: auto;
  transform: translateY(0);
}
.epop-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}
.epop-head strong {
  display: block;
  font-family: var(--font-serif);
  font-size: 16px;
  color: var(--ink);
}
.epop-head span {
  display: block;
  font-size: 12px;
  color: var(--accent);
  font-weight: 600;
  margin-top: 2px;
}
.epop-close {
  background: transparent;
  border: none;
  color: var(--muted);
  cursor: pointer;
  font-size: 15px;
  padding: 0 4px;
}
.epop-bio {
  font-size: 13.4px;
  line-height: 1.65;
  color: var(--ink-soft);
  margin: 0 0 10px;
}
.epop-foot {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.epop-link {
  font-size: 11.8px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--surface-alt);
  border: 1px solid var(--border);
  color: var(--ink);
}
.epop-link:hover { border-color: var(--accent); color: var(--accent); text-decoration: none; }

/* Netflix-Style Next Episode Teaser Card */
.next-ep-card {
  margin-top: 48px;
  padding: 26px 28px 22px;
  border-radius: 16px;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-left: 4px solid var(--accent);
  box-shadow: var(--shadow-sm);
}
.next-ep-kicker {
  font-family: var(--font-mono);
  font-size: 11.8px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--accent);
  margin-bottom: 8px;
}
.next-ep-title {
  font-family: var(--font-serif);
  font-size: clamp(20px, 2.5vw, 24px);
  line-height: 1.35;
  margin: 0 0 10px;
  color: var(--ink);
}
.next-ep-excerpt {
  font-size: 14.5px;
  line-height: 1.7;
  color: var(--ink-soft);
  margin: 0 0 18px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.next-ep-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.next-sb-pill {
  font-size: 12px;
  font-weight: 600;
  color: var(--amber);
  background: rgba(180, 83, 9, 0.10);
  padding: 4px 11px;
  border-radius: 999px;
}
.next-ep-subtle {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px dashed var(--border);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  font-size: 12.5px;
  color: var(--muted);
}

/* Mobile Auto-Hide Top Bar & Floating Bottom Reader Bar */
.mobile-bar {
  transition: transform 0.24s ease;
}
.mobile-bar.nav-hidden {
  transform: translateY(-105%);
}
.mobile-bottom-bar {
  display: none;
  position: fixed;
  left: 10px;
  right: 10px;
  bottom: max(10px, env(safe-area-inset-bottom));
  z-index: 92;
  padding: 6px 8px;
  border-radius: 14px;
  background: color-mix(in srgb, var(--surface) 92%, transparent);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid var(--border-strong);
  box-shadow: var(--shadow-lg);
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  transition: transform 0.24s ease, opacity 0.2s ease;
}
.mobile-bottom-bar.nav-hidden {
  transform: translateY(130%);
  opacity: 0;
  pointer-events: none;
}
.mb-btn {
  appearance: none;
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  padding: 7px 4px;
  border-radius: 9px;
  border: none;
  background: transparent;
  color: var(--ink);
  font-size: 12.2px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}
.mb-btn:hover { text-decoration: none; background: var(--surface-alt); }
.mb-btn.primary {
  background: var(--accent);
  color: #ffffff;
}

/* Aa Reading Comfort Panel */
.aa-backdrop {
  display: none;
  position: fixed;
  inset: 0;
  z-index: 215;
  background: rgba(0, 0, 0, 0.35);
}
.aa-backdrop.open { display: block; }
.aa-panel {
  display: none;
  position: fixed;
  top: 60px;
  right: 20px;
  z-index: 220;
  width: min(360px, calc(100vw - 24px));
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: 16px;
  padding: 18px 18px 16px;
  box-shadow: var(--shadow-lg);
}
.aa-panel.open { display: block; }
@media (max-width: 1024px) {
  .aa-panel {
    top: auto;
    right: 10px;
    left: 10px;
    bottom: max(12px, env(safe-area-inset-bottom));
    width: auto;
  }
}
.aa-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
  font-size: 14.5px;
}
.aa-group { margin-bottom: 13px; }
.aa-group:last-child { margin-bottom: 0; }
.aa-label {
  display: block;
  font-size: 11.8px;
  font-weight: 700;
  color: var(--muted);
  margin-bottom: 7px;
}
.aa-theme-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.aa-theme-chip {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1.5px solid var(--border);
  background: var(--surface-alt);
  color: var(--ink);
  font-size: 12.6px;
  font-weight: 600;
  cursor: pointer;
}
.aa-theme-chip.active { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
.swatch {
  width: 16px;
  height: 16px;
  border-radius: 999px;
  border: 1px solid rgba(128, 128, 128, 0.45);
  flex: 0 0 auto;
}
.sw-light { background: #faf8f4; }
.sw-sepia { background: #f4ecd8; }
.sw-dark { background: linear-gradient(160deg, #2a2118, #100e0c); }
.sw-oled { background: #050608; }

.aa-seg-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.aa-fx-note { display:block; margin-top:8px; font-size:12px; line-height:1.6; color:var(--muted); }
.aa-seg-row.three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.aa-seg-row.four { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.aa-seg {
  padding: 7px 6px;
  border-radius: 9px;
  border: 1.5px solid var(--border);
  background: var(--surface-alt);
  color: var(--ink-soft);
  font-size: 12.2px;
  font-weight: 600;
  cursor: pointer;
}
.aa-seg.active {
  border-color: var(--accent);
  background: var(--accent-soft);
  color: var(--accent);
}

.reader-pockets {display:flex;flex-wrap:wrap;align-items:center;gap:0 17px;margin:4px 0 10px;font:500 13px/1.5 var(--font-sans);}
.reader-pockets a,.reader-pockets button {background:none;color:var(--ink-soft);border:0;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;padding:7px 0;min-height:40px;text-decoration:none;font:inherit;white-space:nowrap;}
.reader-pockets a:hover,.reader-pockets button:hover {color:var(--accent);text-decoration:underline;text-underline-offset:4px;}
.sidebar .reader-pockets {flex:none;margin:0 16px;border-bottom:1px solid var(--border);justify-content:space-around;gap:2px;font-size:12px;}
.reader-return {position:fixed;z-index:889;left:50%;transform:translateX(-50%);bottom:calc(78px + env(safe-area-inset-bottom));display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:0 10px;width:max-content;max-width:calc(100vw - 24px);padding:4px 13px;border:1px solid #cfa87470;border-radius:19px;background:#211d19;color:#fff3da;box-shadow:0 6px 24px #0003;font:13px/1.45 var(--font-sans);}
.reader-return button,.bm-jump {background:none;border:0;cursor:pointer;font:inherit;color:inherit;padding:0 5px;min-height:42px;}
.reader-return button:last-child {color:#e2c28a;font-size:12px;}
.reader-return span {width:100%;padding:5px 4px 0;text-align:center;font-size:12px;}
.bm-card:has(.bm-jump) {cursor:pointer;}
.bm-card .bm-time {flex-wrap:wrap;}
.bm-jump {color:var(--accent);font-size:12px;min-height:36px;}
@media(max-width: 760px) {
  #articleBody > p {hanging-punctuation:first;}
}
/* Resume Toast */
.resume-toast {
  position: fixed;
  width: max-content;
  max-width: calc(100vw - 24px);
  left: 50%;
  bottom: 72px;
  z-index: 205;
  transform: translate(-50%, 24px);
  opacity: 0;
  pointer-events: none;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 9px 14px;
  border-radius: 999px;
  background: var(--ink);
  color: var(--bg);
  font-size: 12.8px;
  font-weight: 600;
  box-shadow: var(--shadow-lg);
  transition: opacity 0.22s ease, transform 0.22s ease;
}
.resume-toast.show {
  opacity: 1;
  pointer-events: auto;
  transform: translate(-50%, 0);
}
.resume-toast-btn {
  flex: none;
  white-space: nowrap;
  background: transparent;
  border: 1px solid currentColor;
  color: inherit;
  border-radius: 999px;
  padding: 2px 9px;
  font-size: 11.5px;
  font-weight: 700;
  cursor: pointer;
}

/* Upgraded Dual-Action Floating Selection Pill & Quote Share Card Modal */
html { background: var(--bg); }

@media (max-width: 640px) {
  .volume-banner.has-image {
    aspect-ratio: 4 / 3;
    min-height: 224px;
  }
  .volume-banner.has-image .volume-content {
    padding: 18px 18px;
  }
  .volume-title { font-size: 20px; }
  .volume-sub { font-size: 13px; line-height: 1.55; }
}

.selection-pop {
  display: none;
  align-items: center;
  gap: 0;
  padding: 3px;
  border-radius: 999px;
  background: #171a21;
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: var(--shadow-lg);
}
.selection-pop.visible {
  display: inline-flex;
}
.sel-pop-btn {
  appearance: none;
  background: transparent;
  border: none;
  color: #f8fafc;
  font-size: 12.2px;
  font-weight: 700;
  padding: 6px 11px;
  border-radius: 999px;
  cursor: pointer;
  white-space: nowrap;
}
.sel-pop-btn:hover { background: rgba(255, 255, 255, 0.12); }
.sel-pop-btn.accent { color: #fbbf24; }
.sel-pop-sep {
  width: 1px;
  height: 15px;
  background: rgba(255, 255, 255, 0.22);
}

.qcard-dialog {
  width: min(460px, calc(100vw - 24px));
  max-height: 92vh;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: var(--shadow-lg);
}
.qcard-body {
  padding: 14px 18px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.qcard-controls {
  display: flex;
  gap: 8px;
  justify-content: center;
}
.qcard-preview-wrap {
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 10px;
  display: flex;
  justify-content: center;
}
#qcardCanvas {
  width: 100%;
  max-width: 340px;
  height: auto;
  border-radius: 8px;
  box-shadow: var(--shadow-md);
}

/* Subtle Editorial Author X (@goupenguin) Signatures */
.dt-x-pill {
  color: var(--ink);
  text-decoration: none;
}
.dt-x-pill:hover {
  text-decoration: none;
  border-color: var(--ink);
  background: var(--surface-alt);
}
.icon-x-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 6px 9px;
  color: var(--ink);
}
.icon-x-btn:hover { text-decoration: none; border-color: var(--ink); }

.sidebar-author-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 11px;
  margin-bottom: 7px;
  border-radius: 9px;
  background: var(--surface-alt);
  border: 1px solid var(--border);
  color: var(--ink);
  font-size: 12.4px;
  font-weight: 600;
}
.sidebar-author-link:hover {
  border-color: var(--ink);
  text-decoration: none;
}
.sal-left {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.sal-arrow {
  font-size: 11.5px;
  color: var(--accent);
}

.hero-author-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--ink);
  font-weight: 600;
}
.hero-author-tag:hover { color: var(--accent); text-decoration: none; }

.meta-author-x {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
  padding: 2px 9px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--surface-alt);
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 600;
}
.meta-author-x:hover {
  border-color: var(--ink);
  color: var(--ink);
  text-decoration: none;
}

.author-x-inline {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.footer-author-link {
  color: var(--ink);
  font-weight: 600;
}
.footer-author-link:hover { color: var(--accent); }
.footer-socials {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex: 0 0 auto;
}
.x-vol-pill {
  border-color: var(--ink-soft);
  color: var(--ink);
}

/* Subtle Real-Time Visitor & Online Reader Stats */
.meta-stat {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12.2px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.meta-stat strong {
  color: var(--ink);
  font-weight: 700;
}
.stat-online-wrap {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.live-dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--emerald);
  box-shadow: 0 0 0 3px var(--emerald-soft);
  animation: livePulse 2.2s ease-in-out infinite;
}
@keyframes livePulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.55; transform: scale(0.86); }
}
.footer-stat strong {
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}

/* Dedicated Multi-Book Hardcover Bookshelf Page (index.html) */
.dt-shelf-btn {
  color: var(--accent);
  background: var(--accent-soft);
  border-color: var(--border-strong);
  font-weight: 600;
  text-decoration: none;
  gap: 5px;
}
.dt-shelf-btn:hover {
  text-decoration: none;
  border-color: var(--accent);
  color: var(--ink);
  background: var(--accent-soft);
}
.nav-item.nav-home-study {
  background: var(--accent-soft);
  border: 1px solid var(--border-strong);
  margin-bottom: 6px;
}
.nav-item.nav-home-study .nav-num,
.nav-item.nav-home-study .nav-label {
  color: var(--accent);
  font-weight: 600;
}
.mobile-left {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.mobile-study-btn {
  color: var(--accent) !important;
  border-color: var(--border-strong) !important;
  background: var(--accent-soft) !important;
  font-weight: 600;
  white-space: nowrap;
}
.mb-study-btn {
  color: var(--accent) !important;
  font-weight: 600;
}

.bookshelf-wrap { max-width: 1020px; }
.bookshelf-hero { margin-bottom: 28px; }

.bs-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 22px;
}
@media (max-width: 860px) {
  .bs-grid { grid-template-columns: 1fr; }
}

.bs-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 20px;
  display: grid;
  grid-template-columns: 152px minmax(0, 1fr);
  gap: 20px;
  align-items: start;
  box-shadow: var(--shadow-sm);
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
}
.bs-card.is-live {
  border-color: color-mix(in srgb, var(--accent) 45%, var(--border));
}
.bs-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}
@media (max-width: 560px) {
  .bs-card {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  .bs-cover { max-width: 210px; margin: 0 auto; width: 100%; }
}

.bs-cover {
  position: relative;
  width: 100%;
  height: auto;
  align-self: start;
  border-radius: 6px 11px 11px 6px;
  overflow: hidden;
  aspect-ratio: 4 / 5;
  box-shadow: -3px 6px 18px rgba(0, 0, 0, 0.22);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 14px 13px 14px 18px;
  color: #f8fafc;
}
.bs-cover.has-art { padding: 0; }
.bs-cover.has-art img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.icon-btn { white-space: nowrap; flex: 0 0 auto; }
@media (max-width: 440px) {
  .mobile-bar { padding: 0 10px; gap: 6px; }
  .mobile-actions { gap: 4px; }
  .icon-btn { padding: 5px 7px; font-size: 12.5px; }
}
.bs-spine {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 10px;
  background: linear-gradient(90deg, rgba(255,255,255,0.22), rgba(0,0,0,0.28) 55%, rgba(255,255,255,0.08));
  pointer-events: none;
  z-index: 2;
}
.bs-typo-top {
  display: flex;
  justify-content: space-between;
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.08em;
  opacity: 0.82;
}
.bs-typo-main {
  font-family: var(--font-serif);
  font-size: 19px;
  font-weight: 900;
  line-height: 1.28;
  letter-spacing: -0.01em;
  text-wrap: balance;
}
.bs-typo-src {
  font-size: 10.5px;
  line-height: 1.45;
  opacity: 0.78;
}
.bs-badge {
  position: absolute;
  left: 14px;
  bottom: 10px;
  z-index: 3;
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  backdrop-filter: blur(8px);
}
.bs-badge.live {
  background: rgba(21, 128, 61, 0.90);
  color: #ffffff;
}
.bs-badge.upcoming {
  position: static;
  align-self: flex-start;
  background: rgba(255, 255, 255, 0.14);
  color: #f8fafc;
  border: 1px solid rgba(255, 255, 255, 0.22);
}

.cover-theme-1 { background: linear-gradient(155deg, #1b1114 0%, #3d181c 55%, #111318 100%); }
.cover-theme-2 { background: linear-gradient(155deg, #0d1f3c 0%, #1c3d6e 55%, #0c1424 100%); }
.cover-theme-3 { background: linear-gradient(155deg, #0e2a23 0%, #1d4d3e 55%, #0a1815 100%); }
.cover-theme-4 { background: linear-gradient(155deg, #1d222c 0%, #373f50 55%, #12151c 100%); }
.cover-theme-5 { background: linear-gradient(155deg, #321222 0%, #5e1d36 55%, #180c13 100%); }
.cover-theme-6 { background: linear-gradient(155deg, #101914 0%, #1f3c2d 55%, #090e0c 100%); }

.bs-info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.bs-issue {
  font-family: var(--font-mono);
  font-size: 11.5px;
  font-weight: 700;
  color: var(--accent);
  margin-bottom: 5px;
}
.bs-title {
  font-family: var(--font-serif);
  font-size: 18.5px;
  line-height: 1.35;
  margin: 0 0 6px;
  color: var(--ink);
}
.bs-source {
  font-size: 12px;
  color: var(--muted);
  margin-bottom: 8px;
}
.bs-desc {
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--ink-soft);
  margin: 0 0 10px;
}
.bs-neuro {
  font-size: 12.2px;
  line-height: 1.55;
  color: var(--muted);
  background: var(--surface-alt);
  border: 1px solid var(--border);
  border-radius: 9px;
  padding: 7px 10px;
  margin-bottom: 14px;
}
.bs-neuro strong { color: var(--ink); }
.bs-actions {
  margin-top: auto;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
.bs-actions .hero-cta {
  padding: 8px 15px;
  font-size: 13px;
}

/* =========================================================
 * LUXURY SKEUOMORPHIC WALNUT STUDY BOOKSHELF & PHYSICS PROPS
 * ========================================================= */
.study-page {
  max-width: 1040px;
  margin: 0 auto;
}
.study-cabinet {
  position: relative;
  overflow: hidden;
  border-radius: 22px;
  padding: 40px 40px 36px;
  background:
    radial-gradient(ellipse 85% 48% at 50% 0%, rgba(255, 204, 138, 0.17), transparent 68%),
    linear-gradient(180deg, #1b1512 0%, #14100d 55%, #110d0b 100%);
  border: 1px solid rgba(224, 188, 138, 0.16);
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 232, 198, 0.10);
  color: #f2ebe1;
  transition: background 0.55s ease, color 0.35s ease, border-color 0.35s ease;
}
.study-page[data-lamp="daylight"] .study-cabinet {
  background:
    radial-gradient(ellipse 88% 55% at 24% 0%, rgba(255, 251, 240, 0.85), transparent 65%),
    linear-gradient(180deg, #efe7d8 0%, #e4d8c3 58%, #dacbb2 100%);
  border-color: rgba(120, 92, 62, 0.28);
  box-shadow: 0 24px 60px rgba(55, 38, 22, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.7);
  color: #261e17;
}

/* Subtle analog paper/film grain to remove flat digital sheen */
.study-noise {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.045;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 160 160' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  z-index: 1;
}

/* Mouse-tracked warm gallery spotlight */
.study-spotlight {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 2;
  background: radial-gradient(
    520px circle at var(--spot-x, 50%) var(--spot-y, 26%),
    rgba(255, 214, 152, 0.16),
    transparent 65%
  );
  transition: opacity 0.4s ease;
}
.study-page[data-lamp="daylight"] .study-spotlight {
  background: radial-gradient(
    520px circle at var(--spot-x, 30%) var(--spot-y, 20%),
    rgba(255, 255, 255, 0.34),
    transparent 65%
  );
}

/* Hanging Brass Pull-Chain Lamp Switch */
.lamp-pull {
  position: absolute;
  top: 0;
  right: 34px;
  z-index: 12;
  display: flex;
  flex-direction: column;
  align-items: center;
  background: transparent;
  border: none;
  padding: 0 8px 10px;
  cursor: pointer;
  color: inherit;
}
.lamp-cord {
  width: 2.5px;
  height: 54px;
  background: repeating-linear-gradient(180deg, #d7b26a 0 4px, #8c6b2f 4px 7px);
  box-shadow: 1px 2px 4px rgba(0, 0, 0, 0.45);
  transition: height 0.14s cubic-bezier(0.22, 1, 0.36, 1);
}
.lamp-pull.pulled .lamp-cord { height: 74px; }
.lamp-handle {
  width: 14px;
  height: 22px;
  border-radius: 7px 7px 9px 9px;
  background: linear-gradient(135deg, #f3d79b 0%, #b88a3c 55%, #6f4f1c 100%);
  border: 1px solid rgba(255, 240, 200, 0.45);
  box-shadow: 0 5px 12px rgba(0, 0, 0, 0.45);
}
.lamp-tip {
  margin-top: 6px;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.05em;
  opacity: 0.62;
  white-space: nowrap;
}
.lamp-pull:hover .lamp-tip { opacity: 1; }

.study-header {
  position: relative;
  z-index: 4;
  max-width: 680px;
  margin-bottom: 34px;
}
.study-eyebrow {
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #d9a15b;
  margin-bottom: 10px;
}
.study-page[data-lamp="daylight"] .study-eyebrow { color: #8c4b1e; }
.study-title {
  font-family: var(--font-serif);
  font-size: clamp(26px, 3.6vw, 38px);
  font-weight: 900;
  line-height: 1.24;
  margin: 0 0 12px;
  letter-spacing: -0.02em;
}
.study-sub {
  font-size: 14.8px;
  line-height: 1.75;
  opacity: 0.80;
  margin: 0 0 14px;
}
.study-meta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 12.8px;
  opacity: 0.78;
}
.study-meta-row strong { opacity: 1; }

/* Solid Walnut Shelf Tiers */
.walnut-tier {
  position: relative;
  z-index: 4;
  margin-bottom: 40px;
}
.tier-stage {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 28px;
  padding: 16px 26px 0;
  min-height: 274px;
  position: relative;
  z-index: 3;
}
.tier-books {
  display: flex;
  align-items: flex-end;
  gap: 34px;
  flex-wrap: wrap;
}
.walnut-plank {
  position: relative;
  z-index: 2;
  margin-top: -4px;
}
.plank-top {
  height: 12px;
  border-radius: 3px 3px 0 0;
  background: linear-gradient(
    180deg,
    rgba(255, 226, 184, 0.16) 0%,
    #4c3322 18%,
    #362216 100%
  );
  box-shadow: inset 0 1px 0 rgba(255, 232, 198, 0.22);
}
.plank-front {
  height: 20px;
  border-radius: 0 0 6px 6px;
  background:
    repeating-linear-gradient(
      90deg,
      rgba(255, 224, 180, 0.03) 0 18px,
      rgba(0, 0, 0, 0.08) 18px 42px
    ),
    linear-gradient(180deg, #3c2618 0%, #26170e 65%, #1a0f09 100%);
  box-shadow:
    0 18px 34px rgba(0, 0, 0, 0.58),
    0 4px 10px rgba(0, 0, 0, 0.45),
    inset 0 1px 0 rgba(255, 214, 165, 0.14);
}
.study-page[data-lamp="daylight"] .plank-top {
  background: linear-gradient(180deg, #d7b992 0%, #b48c5f 100%);
}
.study-page[data-lamp="daylight"] .plank-front {
  background: linear-gradient(180deg, #9d754a 0%, #7d5935 72%, #634426 100%);
  box-shadow: 0 14px 26px rgba(68, 46, 24, 0.28), 0 4px 8px rgba(68, 46, 24, 0.22);
}

/* 3D Physical Hardcover Books */
.sb3d-slot {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  perspective: 1100px;
}
.sb3d-book {
  appearance: none;
  position: relative;
  width: 176px;
  height: 228px;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
  transform-style: preserve-3d;
  transform-origin: center bottom;
  will-change: transform;
  z-index: 3;
}
.sb3d-cover {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 3px 9px 9px 3px;
  overflow: hidden;
  box-shadow:
    -6px 10px 22px rgba(0, 0, 0, 0.52),
    inset 1px 1px 0 rgba(255, 255, 255, 0.20),
    inset -2px 0 4px rgba(0, 0, 0, 0.35);
}
.sb3d-book.cover-theme-1 .sb3d-cover { background: #141013; }
.sb3d-book.cover-theme-2 .sb3d-cover { background: linear-gradient(155deg, #132238 0%, #0d1726 100%); }
.sb3d-book.cover-theme-3 .sb3d-cover { background: linear-gradient(155deg, #122a22 0%, #0b1a15 100%); }
.sb3d-book.cover-theme-4 .sb3d-cover { background: linear-gradient(155deg, #22252d 0%, #13151a 100%); }

.sb3d-art {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.sb3d-spine {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 13px;
  z-index: 4;
  border-radius: 3px 0 0 3px;
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0.22) 0%,
    rgba(0, 0, 0, 0.34) 38%,
    rgba(255, 255, 255, 0.14) 68%,
    rgba(0, 0, 0, 0.22) 100%
  );
  pointer-events: none;
}
.sb3d-pages {
  position: absolute;
  top: 4px;
  bottom: 4px;
  right: -6px;
  width: 7px;
  border-radius: 0 3px 3px 0;
  background: repeating-linear-gradient(
    90deg,
    #e8e0cf 0 1px,
    #c7bda8 1px 2px
  );
  box-shadow: 2px 4px 8px rgba(0, 0, 0, 0.35);
  z-index: 1;
  pointer-events: none;
}
.sb3d-sheen {
  position: absolute;
  inset: -30%;
  pointer-events: none;
  z-index: 5;
  background: linear-gradient(
    115deg,
    transparent 35%,
    rgba(255, 240, 215, 0.22) 50%,
    transparent 65%
  );
  transform: translateX(var(--sheen-x, -120%));
  transition: opacity 0.2s ease;
}
.sb3d-pill {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 6;
  font-size: 10px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(21, 128, 61, 0.90);
  color: #ffffff;
  backdrop-filter: blur(6px);
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.35);
}

/* Sealed Mystery Archive Buckram + 3D Crimson Wax Seal */
.sb3d-foil-frame {
  position: relative;
  height: 100%;
  margin: 12px 12px 12px 18px;
  padding: 14px 10px;
  border: 1px solid rgba(217, 173, 102, 0.36);
  border-radius: 3px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  text-align: center;
  color: #e4c997;
}
.sb3d-foil-no {
  font-family: var(--font-mono);
  font-size: 9.5px;
  letter-spacing: 0.14em;
  opacity: 0.78;
}
.sb3d-foil-title {
  font-family: var(--font-serif);
  font-size: 15px;
  font-weight: 700;
  line-height: 1.35;
  white-space: nowrap;
  color: #f4dfb4;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.6);
}
.sb3d-wax-seal {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: radial-gradient(circle at 32% 30%, #c93b2b 0%, #8f1d14 62%, #590d08 100%);
  box-shadow:
    0 5px 12px rgba(0, 0, 0, 0.52),
    inset 0 2px 4px rgba(255, 195, 180, 0.35),
    inset 0 -3px 6px rgba(45, 5, 2, 0.65);
  border: 2px solid rgba(190, 58, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-serif);
  font-size: 17px;
  font-weight: 900;
  color: rgba(255, 224, 194, 0.88);
  text-shadow: 0 -1px 1px rgba(60, 5, 2, 0.8);
}
.sb3d-foil-sub {
  font-size: 10px;
  letter-spacing: 0.08em;
  opacity: 0.72;
}
.sb3d-shadow {
  width: 162px;
  height: 12px;
  margin-top: -2px;
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(0, 0, 0, 0.68) 0%, transparent 72%);
  pointer-events: none;
  z-index: 2;
}
.sb3d-label {
  display: none;
}

/* Interactive Gambling Desk Props (Chips, Die, Playing Card) */
.study-props {
  display: flex;
  align-items: flex-end;
  gap: 24px;
  padding-bottom: 6px;
  position: relative;
  z-index: 4;
}

/* Clay Casino Chip Stack */
.prop-chips {
  position: relative;
  width: 82px;
  height: 82px;
  background: transparent;
  border: none;
  padding: 0;
  cursor: pointer;
}
.chip {
  position: absolute;
  left: 8px;
  width: 64px;
  height: 22px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-mono);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.04em;
  color: rgba(255, 245, 220, 0.92);
  border: 2.5px dashed rgba(246, 224, 178, 0.85);
  will-change: transform;
}
.chip em { font-style: normal; }
.chip-1 {
  bottom: 24px;
  background: radial-gradient(ellipse at 35% 30%, #c83d2e, #841c13 72%);
  box-shadow: 0 5px 0 #5b110b, 0 9px 14px rgba(0, 0, 0, 0.55);
  z-index: 3;
}
.chip-2 {
  bottom: 14px;
  left: 12px;
  background: radial-gradient(ellipse at 35% 30%, #2f3542, #12151c 75%);
  box-shadow: 0 5px 0 #090b0f, 0 9px 14px rgba(0, 0, 0, 0.55);
  z-index: 2;
}
.chip-3 {
  bottom: 4px;
  left: 6px;
  background: radial-gradient(ellipse at 35% 30%, #c89d4e, #7c591e 75%);
  box-shadow: 0 5px 0 #4d350f, 0 10px 16px rgba(0, 0, 0, 0.60);
  z-index: 1;
}

/* Weighted Ivory Die */
.prop-die {
  position: relative;
  width: 56px;
  height: 58px;
  background: transparent;
  border: none;
  padding: 0;
  cursor: pointer;
}
.die-body {
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: repeat(3, 1fr);
  place-items: center;
  width: 46px;
  height: 46px;
  margin: 0 auto 4px;
  padding: 7px;
  border-radius: 10px;
  background: linear-gradient(145deg, #fffdf7 0%, #eae0cb 68%, #cfc2a7 100%);
  border: 1px solid rgba(255, 255, 255, 0.8);
  box-shadow:
    inset -3px -4px 6px rgba(130, 108, 76, 0.35),
    inset 2px 2px 4px rgba(255, 255, 255, 0.9),
    0 8px 16px rgba(0, 0, 0, 0.50);
  will-change: transform;
}
.pip {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #221d18;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.7);
  opacity: 0;
}
.prop-die[data-face="1"] .p5 { opacity: 1; width: 10px; height: 10px; background: #b3261e; }
.prop-die[data-face="2"] .p1, .prop-die[data-face="2"] .p9 { opacity: 1; }
.prop-die[data-face="3"] .p1, .prop-die[data-face="3"] .p5, .prop-die[data-face="3"] .p9 { opacity: 1; }
.prop-die[data-face="4"] .p1, .prop-die[data-face="4"] .p3, .prop-die[data-face="4"] .p7, .prop-die[data-face="4"] .p9 { opacity: 1; background: #b3261e; }
.prop-die[data-face="5"] .p1, .prop-die[data-face="5"] .p3, .prop-die[data-face="5"] .p5, .prop-die[data-face="5"] .p7, .prop-die[data-face="5"] .p9 { opacity: 1; }
.prop-die[data-face="6"] .p1, .prop-die[data-face="6"] .p3, .prop-die[data-face="6"] .p4, .prop-die[data-face="6"] .p6, .prop-die[data-face="6"] .p7, .prop-die[data-face="6"] .p9 { opacity: 1; }

/* Vintage Linen Playing Card */
.prop-card {
  position: relative;
  width: 68px;
  height: 94px;
  background: transparent;
  border: none;
  padding: 0;
  cursor: pointer;
  perspective: 700px;
}
.pcard-inner {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
  transform: rotate(-6deg);
}
.prop-card.flipped .pcard-inner {
  transform: rotate(5deg) rotateY(180deg);
}
.pcard-face {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  border-radius: 7px;
  background: linear-gradient(155deg, #fbf7ec 0%, #ebe1cb 100%);
  border: 1px solid rgba(170, 148, 114, 0.55);
  box-shadow: 0 8px 18px rgba(0, 0, 0, 0.45), inset 0 1px 0 #ffffff;
  color: #1c1917;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 5px 6px;
}
.pcard-back { transform: rotateY(180deg); }
.pc-corner {
  font-family: var(--font-serif);
  font-size: 11px;
  font-weight: 800;
  line-height: 1.05;
  text-align: left;
}
.pc-corner.bot { transform: rotate(180deg); }
.pc-corner.red, .pc-center.red { color: #a9231b; }
.pc-center {
  font-family: var(--font-serif);
  font-size: 28px;
  font-weight: 900;
  line-height: 1;
  text-align: center;
}
.pc-tag {
  font-family: var(--font-mono);
  font-size: 8px;
  font-weight: 800;
  letter-spacing: 0.1em;
  color: #a9231b;
  text-align: center;
}
.prop-shadow {
  position: absolute;
  left: 6px;
  right: 6px;
  bottom: -2px;
  height: 9px;
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(0, 0, 0, 0.65) 0%, transparent 72%);
  pointer-events: none;
}

/* Brass Desk Note Plaque */
.brass-plaque {
  width: 260px;
  padding: 16px 18px;
  margin-bottom: 12px;
  border-radius: 10px;
  background: linear-gradient(155deg, rgba(217, 173, 102, 0.16), rgba(90, 62, 24, 0.20));
  border: 1px solid rgba(217, 173, 102, 0.34);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.30), inset 0 1px 0 rgba(255, 232, 185, 0.18);
  font-size: 12.6px;
  line-height: 1.6;
}
.study-page[data-lamp="daylight"] .brass-plaque {
  background: linear-gradient(155deg, rgba(255, 250, 240, 0.78), rgba(226, 206, 174, 0.65));
  border-color: rgba(132, 92, 46, 0.30);
}
.plaque-kicker {
  font-family: var(--font-mono);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: #d9a15b;
  margin-bottom: 6px;
}
.study-page[data-lamp="daylight"] .plaque-kicker { color: #8c4b1e; }
.brass-plaque p { margin: 0 0 10px; opacity: 0.88; }
.plaque-x {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 700;
  color: #f3c87b;
}
.study-page[data-lamp="daylight"] .plaque-x { color: #9f2f22; }

/* Bottom Archival Book Inspector */
.study-inspector {
  position: relative;
  z-index: 4;
  margin-top: 8px;
  padding: 20px 24px;
  border-radius: 14px;
  background: rgba(255, 250, 242, 0.06);
  border: 1px solid rgba(224, 188, 138, 0.20);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
}
.study-page[data-lamp="daylight"] .study-inspector {
  background: rgba(255, 253, 248, 0.78);
  border-color: rgba(132, 92, 46, 0.24);
}
.ins-left { flex: 1; min-width: 240px; }
.ins-issue {
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  color: #e08d58;
  display: block;
  margin-bottom: 5px;
}
.study-page[data-lamp="daylight"] .ins-issue { color: #9f2f22; }
.ins-title {
  font-family: var(--font-serif);
  font-size: 20px;
  margin: 0 0 7px;
  line-height: 1.32;
}
.ins-desc {
  font-size: 13.5px;
  line-height: 1.65;
  opacity: 0.84;
  margin: 0 0 8px;
}
.ins-neuro {
  font-size: 12.2px;
  opacity: 0.78;
}
.ins-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

@media (max-width: 820px) {
  .study-cabinet { padding: 26px 16px 24px; border-radius: 16px; }
  .study-header { padding-right: 58px; margin-bottom: 24px; }
  .lamp-pull { right: 10px; }
  .lamp-cord { height: 32px; }
  .lamp-pull.pulled .lamp-cord { height: 48px; }
  .tier-stage {
    flex-direction: column;
    align-items: center;
    padding: 10px 4px 0;
    min-height: 0;
    gap: 18px;
  }
  .tier-books {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    justify-items: center;
    gap: 14px;
  }
  .sb3d-book { width: 138px; height: 182px; }
  .sb3d-foil-frame { margin: 9px 9px 9px 15px; padding: 10px 6px; }
  .sb3d-foil-title { font-size: 13.5px; }
  .sb3d-wax-seal { width: 38px; height: 38px; font-size: 15px; }
  .sb3d-shadow { width: 128px; }
  .brass-plaque { width: 100%; margin-bottom: 8px; }
  .study-inspector { padding: 16px 16px; }
}

/* ---------- V6 TACTILE READING ROOM: FINE-ART PAPER + PHYSICAL HERO BOOK + AMBIENT COMPANION + PAGE-TURN ---------- */
body::before {
  content: "";
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  opacity: 0.028;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='p'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23p)'/%3E%3C/svg%3E");
}
html[data-theme="dark"] body::before,
html[data-theme="oled"] body::before { opacity: 0.04; }

.hero-cover-art.is-physical-book {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  box-shadow: none;
  overflow: visible;
  aspect-ratio: auto;
  position: relative;
  perspective: 1200px;
  cursor: pointer;
}
.hero-cover-art.is-physical-book img {
  width: 100%;
  max-width: 278px;
  height: auto;
  object-fit: contain;
  filter: drop-shadow(0 26px 38px rgba(18, 12, 6, 0.34));
  transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), filter 0.55s ease;
}
html[data-theme="dark"] .hero-cover-art.is-physical-book img,
html[data-theme="oled"] .hero-cover-art.is-physical-book img {
  filter: drop-shadow(0 28px 44px rgba(0, 0, 0, 0.78));
}
.hero-cover-art.is-physical-book:hover img {
  transform: translateY(-8px) rotateY(-7deg) scale(1.025);
  filter: drop-shadow(10px 34px 46px rgba(18, 12, 6, 0.42));
}
.hero-book-shadow {
  width: 72%;
  height: 16px;
  margin-top: -18px;
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(20, 14, 8, 0.34) 0%, transparent 72%);
  filter: blur(5px);
  pointer-events: none;
}

/* Peripheral Reading Room Ambient Companion (Strictly in outer margins, NEVER interfering with 660px reading text!) */
.reader-ambient-rain {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: .88;
}
.reader-ambient-glow {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 1;
  opacity: 0;
  transition: opacity 0.65s ease;
  background:
    radial-gradient(ellipse 68% 46% at 50% -4%, rgba(220, 162, 82, 0.12) 0%, transparent 70%),
    radial-gradient(ellipse 95% 95% at 50% 50%, transparent 56%, rgba(28, 17, 9, 0.16) 100%);
}
html[data-theme="dark"][data-ambient="warm"] .reader-ambient-glow,
html[data-theme="oled"][data-ambient="warm"] .reader-ambient-glow {
  background:
    radial-gradient(ellipse 65% 42% at 50% -4%, rgba(226, 168, 86, 0.16) 0%, transparent 70%),
    radial-gradient(ellipse 95% 95% at 50% 50%, transparent 52%, rgba(0, 0, 0, 0.42) 100%);
}
html[data-ambient="warm"] .reader-ambient-glow { opacity: 1; }

/* ---------- V7 MUSEUM PRINT CRAFT: 1.25px SVG ICONS + 4-VOLUME EMOTIONAL PALETTE + DROP CAP + LIVING SILK RIBBON ---------- */
.ed-ico {
  width: 14px;
  height: 14px;
  display: inline-block;
  flex: 0 0 auto;
  vertical-align: -2px;
  opacity: 0.86;
}
.dt-audio-btn { padding-left: 8px; padding-right: 8px; }
.dt-audio-btn.is-on { color: var(--accent); border-color: var(--accent); }

/* 4-Volume Emotional Accent Shifts (Subtle bookbinder palette following the 15-year story arc) */
body[data-vol="vol1"] { --accent: #a86c22; --accent-soft: rgba(168, 108, 34, 0.11); }
body[data-vol="vol2"] { --accent: #942626; --accent-soft: rgba(148, 38, 38, 0.11); }
body[data-vol="vol3"] { --accent: #245b49; --accent-soft: rgba(36, 91, 73, 0.11); }
body[data-vol="vol4"] { --accent: #2d4f78; --accent-soft: rgba(45, 79, 120, 0.11); }

html[data-theme="dark"] body[data-vol="vol1"],
html[data-theme="oled"] body[data-vol="vol1"] { --accent: #dfa75b; --accent-soft: rgba(223, 167, 91, 0.16); }
html[data-theme="dark"] body[data-vol="vol2"],
html[data-theme="oled"] body[data-vol="vol2"] { --accent: #e06d5e; --accent-soft: rgba(224, 109, 94, 0.16); }
html[data-theme="dark"] body[data-vol="vol3"],
html[data-theme="oled"] body[data-vol="vol3"] { --accent: #56b595; --accent-soft: rgba(86, 181, 149, 0.16); }
html[data-theme="dark"] body[data-vol="vol4"],
html[data-theme="oled"] body[data-vol="vol4"] { --accent: #7cb0e8; --accent-soft: rgba(124, 176, 232, 0.16); }

/* Editorial Print Folio Header Ornament */
.folio-ornament {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 18px;
  color: var(--accent);
}
.folio-rule {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--border-strong), transparent);
}
.folio-label {
  font-family: "Newsreader", Georgia, "Noto Serif SC", serif;
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  white-space: nowrap;
  opacity: 0.92;
}

/* True Letterpress Print Drop Cap strictly on first CJK-opening paragraph (never splits digits like 2011!) */
.article-body p.has-dropcap::first-letter {
  float: left;
  font-family: "Noto Serif SC", "Songti SC", "STZhongsong", Georgia, serif;
  font-size: 3.28em;
  line-height: 0.88;
  font-weight: 700;
  color: var(--accent);
  padding: 5px 10px 2px 0;
  margin-right: 2px;
}

/* Living Woven Crimson Silk Bookmark Ribbon (Desktop wide screens >= 1120px ONLY — cleanly tucked at far right edge!) */
.article-wrap { position: relative; }
.silk-ribbon {
  position: fixed;
  top: 52px;
  right: 22px;
  width: 24px;
  height: 72px;
  z-index: 35;
  border: none;
  padding: 0;
  background: transparent;
  cursor: pointer;
  transition: height 0.22s ease-out, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  display: none;
}
@media (min-width: 1120px) {
  .silk-ribbon { display: block; }
}
.silk-weave {
  display: block;
  width: 100%;
  height: 100%;
  background:
    repeating-linear-gradient(135deg, rgba(255,255,255,0.06) 0 2px, transparent 2px 4px),
    linear-gradient(90deg, #5e1114 0%, #8e1d22 38%, #a6252a 56%, #6a1317 100%);
  clip-path: polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - 11px), 0 100%);
  box-shadow: inset 1px 0 0 rgba(255, 210, 190, 0.22), inset -1px 0 0 rgba(0, 0, 0, 0.35);
  filter: drop-shadow(0 8px 14px rgba(18, 6, 6, 0.38));
}
.silk-ribbon:hover { transform: translateY(6px); }
.silk-ribbon.is-pulled { transform: translateY(14px); }
.silk-tip {
  position: absolute;
  right: 32px;
  bottom: 8px;
  white-space: nowrap;
  padding: 4px 10px;
  border-radius: 999px;
  font-family: "Inter", "PingFang SC", sans-serif;
  font-size: 11px;
  color: #f7f1e8;
  background: rgba(18, 14, 12, 0.88);
  border: 1px solid rgba(226, 186, 122, 0.24);
  opacity: 0;
  transform: translateX(6px);
  pointer-events: none;
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.silk-ribbon:hover .silk-tip { opacity: 1; transform: translateX(0); }

/* Mobile Performance & Touch Comfort Safeguards */
@media (max-width: 960px) {
  .reader-ambient-rain { display: none !important; }
  .folio-label { font-size: 10.5px; letter-spacing: 0.08em; white-space: normal; text-align: center; line-height: 1.45; }
  .article-body p.has-dropcap::first-letter { font-size: 2.95em; padding: 4px 8px 0 0; }
}

/* ---------- NIGHT FOLIO: the open book stays inside the study ---------- */
html[data-theme="dark"] body,
html[data-theme="oled"] body {
  background-color: var(--bg);
  background-image:
    radial-gradient(ellipse 46% 42% at -6% -8%, rgba(214, 148, 68, 0.22), transparent 62%),
    radial-gradient(ellipse 38% 56% at 108% 6%, rgba(96, 132, 176, 0.10), transparent 60%),
    radial-gradient(ellipse 80% 46% at 50% 118%, rgba(0, 0, 0, 0.55), transparent 58%);
}
html[data-theme="dark"][data-ambient="pure"] body,
html[data-theme="oled"][data-ambient="pure"] body {
  background-image: none;
}
html[data-theme="dark"][data-ambient="rain"] body,
html[data-theme="oled"][data-ambient="rain"] body {
  background-image:
    radial-gradient(ellipse 28% 36% at -4% -6%, rgba(180, 110, 48, 0.10), transparent 70%),
    radial-gradient(ellipse 48% 70% at 112% 0%, rgba(126, 164, 214, 0.18), transparent 62%),
    radial-gradient(ellipse 80% 50% at 50% 120%, rgba(0, 0, 0, 0.62), transparent 60%);
}
html[data-theme="dark"] body::before,
html[data-theme="oled"] body::before { opacity: 0.05; }

.layout { position: relative; }
.layout > .main { position: relative; z-index: 2; }

html[data-theme="dark"] .desktop-topbar,
html[data-theme="oled"] .desktop-topbar {
  height: 54px;
  padding: 0 22px;
  background: rgba(12, 10, 8, 0.62);
  border-bottom: 1px solid rgba(214, 186, 140, 0.12);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}
html[data-theme="dark"] .dt-btn,
html[data-theme="oled"] .dt-btn {
  background: transparent;
  border-color: transparent;
  color: #cbbba4;
  border-radius: 999px;
}
html[data-theme="dark"] .dt-btn:hover,
html[data-theme="oled"] .dt-btn:hover {
  background: rgba(214, 186, 140, 0.08);
  border-color: rgba(214, 186, 140, 0.22);
  color: #f6efe4;
}
html[data-theme="dark"] .dt-crumb,
html[data-theme="oled"] .dt-crumb {
  letter-spacing: 0.04em;
}
html[data-theme="dark"] .sidebar,
html[data-theme="oled"] .sidebar {
  background: #100e0c;
  border-right: 1px solid rgba(214, 186, 140, 0.12);
}
html[data-theme="dark"] .mobile-bar,
html[data-theme="oled"] .mobile-bar {
  background: rgba(12, 10, 8, 0.92);
  border-bottom: 1px solid rgba(214, 186, 140, 0.12);
}
html[data-theme="dark"] .icon-btn,
html[data-theme="oled"] .icon-btn {
  background: transparent;
  border-color: rgba(214, 186, 140, 0.18);
}
html[data-theme="dark"] .progress-bar,
html[data-theme="oled"] .progress-bar {
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--accent) 8%, var(--accent));
}
html[data-theme="dark"] ::selection,
html[data-theme="oled"] ::selection {
  background: rgba(215, 178, 122, 0.32);
  color: #fff8ee;
}

html[data-theme="dark"] .article-wrap,
html[data-theme="oled"] .article-wrap {
  isolation: isolate;
  padding: 8px 2px 4px;
}
html[data-theme="dark"] .article-wrap::before,
html[data-theme="oled"] .article-wrap::before {
  content: "";
  position: absolute;
  z-index: -1;
  inset: -6px -36px 0;
  pointer-events: none;
  border-radius: 2px;
  background:
    linear-gradient(180deg, rgba(255, 232, 196, 0.045), transparent 140px),
    linear-gradient(90deg, rgba(255, 244, 220, 0.03), transparent 7%, transparent 93%, rgba(0, 0, 0, 0.22)),
    #17140f;
  border: 1px solid rgba(214, 186, 140, 0.16);
  box-shadow:
    inset 0 1px 0 rgba(255, 228, 190, 0.07),
    0 30px 70px rgba(0, 0, 0, 0.42);
}
html[data-theme="dark"] .article-header,
html[data-theme="oled"] .article-header {
  border-bottom-color: rgba(214, 186, 140, 0.16);
}
html[data-theme="dark"] .article-title,
html[data-theme="oled"] .article-title {
  font-weight: 700;
  letter-spacing: -0.015em;
}
html[data-theme="dark"] .article-body,
html[data-theme="oled"] .article-body {
  color: var(--ink);
  font-feature-settings: "kern" 1;
}
html[data-theme="dark"] .article-body h2,
html[data-theme="oled"] .article-body h2 {
  border-top: none;
  padding-top: 4px;
}
html[data-theme="dark"] .article-body h2::before,
html[data-theme="oled"] .article-body h2::before {
  content: "";
  display: block;
  width: 28px;
  height: 1px;
  margin-bottom: 14px;
  background: var(--accent);
  opacity: 0.9;
}
html[data-theme="dark"] .article-body blockquote,
html[data-theme="oled"] .article-body blockquote {
  background: transparent;
  border-left: 1px solid var(--accent);
  border-radius: 0;
  padding: 2px 0 2px 18px;
  color: var(--ink-soft);
}
html[data-theme="dark"] .article-body p.has-dropcap::first-letter,
html[data-theme="oled"] .article-body p.has-dropcap::first-letter {
  text-shadow: 0 10px 24px rgba(0, 0, 0, 0.35);
}
html[data-theme="dark"] .action-chip,
html[data-theme="oled"] .action-chip,
html[data-theme="dark"] .meta-pill,
html[data-theme="oled"] .meta-pill {
  background: transparent;
  border-color: rgba(214, 186, 140, 0.22);
  color: #d9ccb8;
}
html[data-theme="dark"] .next-ep-card,
html[data-theme="oled"] .next-ep-card {
  background: transparent;
  border: none;
  border-top: 1px solid rgba(214, 186, 140, 0.2);
  border-left: none;
  border-radius: 0;
  box-shadow: none;
  padding: 28px 0 8px;
}
html[data-theme="dark"] .cover-hero,
html[data-theme="oled"] .cover-hero,
html[data-theme="dark"] .library-shelf,
html[data-theme="oled"] .library-shelf {
  background: transparent;
  border-color: rgba(214, 186, 140, 0.14);
  box-shadow: none;
}
html[data-theme="dark"] .episode-card,
html[data-theme="oled"] .episode-card {
  background: rgba(22, 19, 15, 0.72);
  border-color: rgba(214, 186, 140, 0.14);
}
html[data-theme="dark"] .hero-cta:not(.secondary):not(.ghost),
html[data-theme="oled"] .hero-cta:not(.secondary):not(.ghost),
html[data-theme="dark"] .hero-cta:not(.secondary):not(.ghost):hover,
html[data-theme="oled"] .hero-cta:not(.secondary):not(.ghost):hover,
html[data-theme="dark"] .mb-btn.primary,
html[data-theme="oled"] .mb-btn.primary,
html[data-theme="dark"] .footer-btn.primary,
html[data-theme="oled"] .footer-btn.primary,
html[data-theme="dark"] .footer-btn.primary:hover,
html[data-theme="oled"] .footer-btn.primary:hover {
  color: #1a120c;
}
html[data-theme="dark"] .hero-cta.secondary,
html[data-theme="oled"] .hero-cta.secondary,
html[data-theme="dark"] .hero-cta.ghost,
html[data-theme="oled"] .hero-cta.ghost {
  background: transparent;
  border-color: rgba(214, 186, 140, 0.4);
  color: #f0e6d4;
}
html[data-theme="dark"] .mobile-bottom-bar,
html[data-theme="oled"] .mobile-bottom-bar {
  background: rgba(16, 14, 12, 0.9);
  border-color: rgba(214, 186, 140, 0.2);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.45);
}
html[data-theme="dark"][data-ambient="warm"] .reader-ambient-glow,
html[data-theme="oled"][data-ambient="warm"] .reader-ambient-glow {
  background:
    radial-gradient(ellipse 36% 48% at 0% 0%, rgba(214, 148, 68, 0.22), transparent 70%),
    radial-gradient(ellipse 90% 80% at 72% 40%, transparent 42%, rgba(0, 0, 0, 0.28) 100%);
}
html[data-theme="dark"][data-ambient="rain"] .reader-ambient-glow,
html[data-theme="oled"][data-ambient="rain"] .reader-ambient-glow {
  opacity: 1;
  background:
    radial-gradient(ellipse 42% 68% at 100% 0%, rgba(140, 176, 220, 0.16), transparent 64%),
    radial-gradient(ellipse 28% 40% at 0% 0%, rgba(180, 110, 48, 0.08), transparent 70%);
}

@media (max-width: 960px) {
  html[data-theme="dark"] .article-wrap::before,
  html[data-theme="oled"] .article-wrap::before {
    inset: -4px 0 0;
    box-shadow: none;
    border-left: none;
    border-right: none;
    background: transparent;
  }
  html[data-theme="dark"] body,
  html[data-theme="oled"] body {
    background-image:
      radial-gradient(ellipse 80% 28% at 50% -4%, rgba(214, 148, 68, 0.16), transparent 70%);
  }
  html[data-theme="dark"][data-ambient="rain"] body,
  html[data-theme="oled"][data-ambient="rain"] body {
    background-image:
      radial-gradient(ellipse 90% 32% at 80% -6%, rgba(126, 164, 214, 0.16), transparent 72%);
  }
}

.desktop-topbar {
  background: rgba(16, 13, 10, 0.72) !important;
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-bottom: 1px solid rgba(214, 186, 140, 0.10) !important;
}
html[data-theme="light"] .desktop-topbar {
  background: rgba(250, 248, 244, 0.84) !important;
  border-bottom-color: var(--border) !important;
}
html[data-theme="sepia"] .desktop-topbar {
  background: rgba(244, 236, 216, 0.86) !important;
  border-bottom-color: var(--border) !important;
}
.desktop-topbar .dt-btn {
  background: transparent; border-color: transparent; color: var(--ink-soft); padding: 5px 9px;
}
.desktop-topbar .dt-btn:hover { background: var(--surface-alt); border-color: var(--border); color: var(--ink); }
.desktop-topbar .dt-btn.dt-shelf-btn {
  background: transparent; border-color: rgba(215, 178, 122, 0.28); color: var(--accent); font-weight: 500; padding: 5px 11px;
}
.desktop-topbar .dt-btn.dt-shelf-btn:hover { background: var(--accent-soft); border-color: var(--accent); color: var(--ink); }
.dt-pct:empty, .dt-pct.is-zero { display: none; }
.bm-badge[data-empty="1"] { display: none !important; }

.article-header.is-editorial-clean { padding-bottom: 24px; margin-bottom: 30px; border-bottom: 1px solid var(--border); }
.ep-kicker-row {
  display: flex; align-items: center; gap: 10px; margin-bottom: 14px;
  font-family: var(--font-sans); font-size: 12px; letter-spacing: 0.16em; color: var(--accent); text-transform: uppercase;
}
.ep-kicker-row a { color: var(--accent); text-decoration: none; }
.ep-kicker-row a:hover { text-decoration: underline; }
.ep-kicker-sep { opacity: 0.45; }
.article-header.is-editorial-clean .article-title {
  font-family: var(--font-serif); font-weight: 600; letter-spacing: 0.04em; line-height: 1.38; margin: 0 0 14px;
}
.ep-subline { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; font-size: 13px; color: var(--muted); font-variant-numeric: tabular-nums; }
.ep-subline .ep-read-toggle { appearance: none; background: none; border: none; padding: 0; font: inherit; color: var(--muted); cursor: pointer; margin-left: auto; transition: color 0.15s ease; }
.ep-subline .ep-read-toggle:hover, .ep-subline .ep-read-toggle.is-read { color: var(--accent); }


.ep-lab-link {margin-left:auto;letter-spacing:.05em;white-space:nowrap}
.ep-kicker-row {flex-wrap:wrap;letter-spacing:.08em}
.article-header .ep-subline {font-size:12.5px;gap:4px 14px}
.ep-subline .ep-read-toggle {min-height:34px;white-space:nowrap}
.ep-subline .meta-stat:not(.is-hidden) {flex-basis:100%}
.article-body {font-variant-numeric:tabular-nums}
.article-body p {text-wrap:pretty}
html[data-font=sans] .article-header.is-editorial-clean .article-title {font-family:var(--font-sans)}
.desktop-topbar .dt-right .dt-btn {min-width:40px;min-height:40px;justify-content:center}
.aa-panel {max-height:calc(100vh - 78px);max-height:calc(100dvh - 78px);overflow-y:auto;overscroll-behavior:contain}
.aa-sound-row {display:flex;align-items:center;justify-content:space-between;gap:10px}
.aa-sound-btn {display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:6px 12px;border-radius:8px;border:1px solid var(--border);background:var(--surface-alt);color:var(--ink-soft);font-size:13px;cursor:pointer}
.aa-sound-btn::after {content:"已静音"}
.aa-sound-btn[aria-pressed=true]::after {content:"已开启"}
.aa-sound-btn:disabled::after {content:"设备不支持"}
.aa-sound-btn[aria-pressed=true] {background:var(--accent-soft);color:var(--accent);border-color:var(--accent)}
@media (max-width:1024px) {
  .mobile-bottom-bar {display:flex}
  .mobile-bottom-bar .mb-btn {min-height:40px}
  .article-body, .article-header {line-break:strict}
  .ep-kicker-row .ep-lab-link {min-height:32px;display:inline-flex;align-items:center}
  .article-header .ep-kicker-row {min-height:32px}
  .aa-panel {max-height:calc(100dvh - 32px - env(safe-area-inset-bottom))}
  .article-header.is-editorial-clean {padding-bottom:16px;margin-bottom:22px}
  .article-header .ep-subline {gap:2px 10px;font-size:12px}
  .article-header .ep-kicker-row {gap:8px;margin-bottom:12px}
  .mobile-actions .icon-btn {min-width:38px;min-height:38px}
}
@media(max-width:365px) {
  .article-header .ep-currency-tip {display:none}
  .mobile-bottom-bar {left:6px;right:6px;gap:0;padding-inline:4px}
  .mobile-bottom-bar .mb-btn {padding-inline:2px}
  .mobile-bottom-bar .bm-badge {font-size:10px;min-width:12px;padding:0 2px}
}
@media (prefers-reduced-motion:reduce) {
  .mobile-bottom-bar, .mobile-bar, .desktop-topbar, .sidebar, .main {transition:none!important}
}

/* The open page keeps the study photograph in the gutters. Text stays on the sheet. Desktop only. */
.room-plate { display: none; }
html[data-room-photo="1"] .room-plate {
  display: block;
  position: fixed;
  inset: -3%;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
  filter: saturate(0.84) brightness(0.5);
  transform: scale(1.04);
}
/* Cover the 106% plate once. The photo and the glass travel together as the
   reader scrolls. All of this remains below the paper and the navigation. */
html[data-room-photo="1"] .room-view {
  position: absolute;
  width: max(100%, calc(106vh * 16 / 9));
  aspect-ratio: 16 / 9;
  left: 50%;
  top: var(--room-y, 40%);
  transform: translate(-50%, calc(-1 * var(--room-y, 40%)));
  background: var(--room-plate) center / 100% 100% no-repeat;
}
html[data-room-photo="1"]:is([data-theme="light"],[data-theme="sepia"]) .room-plate {
  opacity: .13;
}
html[data-room-photo="1"] .room-plate::after {
  content: "";
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse 36% 68% at 50% 42%, rgba(8, 6, 5, 0.84) 0%, rgba(8, 6, 5, 0.5) 46%, rgba(8, 6, 5, 0.12) 78%),
    linear-gradient(180deg, rgba(8, 6, 5, 0.45), transparent 18%, transparent 78%, rgba(8, 6, 5, 0.55));
}
html[data-room-photo="1"] body[data-page="index"] .cover-hero {
  background: rgba(12, 10, 8, 0.58);
  border-color: rgba(214, 186, 140, 0.16);
}
@media (max-width: 960px) {
  html[data-room-photo="1"] .room-plate { display: none !important; }
}
"""


SANDBOXES_JS = r"""/* Editorial Reading Platform Runtime: Search, Progress, Bookmarks, War Room & 12 Experiments */
(function () {
  "use strict";

  var FX_USD_PER_JPY = 1 / 80;
  var FX_CNY_PER_JPY = 6.8 / 80;
  var STORAGE_READ = "mag-read-eps-v1";
  var STORAGE_BM = "mag-bookmarks-v1";
  var STORAGE_LAST = "mag-last-read-v2";

  function fmt(n, digits) {
    var d = digits === undefined ? 2 : digits;
    return Number(n.toFixed(d)).toString();
  }

  function escHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function triFromOku(oku) {
    var sign = oku < 0 ? "-" : "";
    var abs = Math.abs(oku);
    var usdWan = abs * 10000 * FX_USD_PER_JPY;
    var cnyOku = abs * FX_CNY_PER_JPY;
    var usdStr = usdWan >= 10000 ? fmt(usdWan / 10000, 3) + "亿美元" : fmt(usdWan, 1) + "万美元";
    var cnyStr = cnyOku >= 1 ? fmt(cnyOku, 2) + "亿人民币" : fmt(cnyOku * 10000, 0) + "万人民币";
    return sign + fmt(abs, 1) + "亿日元（=" + sign + usdStr + "=" + sign + cnyStr + "）";
  }

  function triFromWan(wan) {
    var usd = wan * 10000 * FX_USD_PER_JPY;
    var cnyWan = wan * FX_CNY_PER_JPY;
    var usdStr = usd >= 10000 ? fmt(usd / 10000, 2) + "万美元" : fmt(usd, 0) + "美元";
    return fmt(wan, 0) + "万日元（=" + usdStr + "=" + fmt(cnyWan, 1) + "万人民币）";
  }

  function copyText(text, onDone) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      if (onDone) onDone();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (onDone) onDone();
      }).catch(fallback);
    } else {
      fallback();
    }
  }

  function themeColors() {
    var t = document.documentElement.getAttribute("data-theme") || "dark";
    var isDark = t === "dark" || t === "oled";
    return {
      grid: isDark ? "rgba(240,230,212,0.10)" : "rgba(31,28,24,0.10)",
      zero: isDark ? "rgba(240,230,212,0.28)" : "rgba(31,28,24,0.32)",
      text: isDark ? "#d5c7b0" : (t === "sepia" ? "#6d5f4d" : "#5e574e"),
      accent: isDark ? "#d7b27a" : (t === "sepia" ? "#9f2f22" : "#b33a2b"),
      amber: isDark ? "#e0b15a" : "#b45309",
      emerald: isDark ? "#7dbea2" : "#15803d",
      blue: isDark ? "#8eb4d8" : "#1d4ed8",
      purple: isDark ? "#c4a4de" : "#7e22ce"
    };
  }

  function prepCanvas(canvas) {
    var dpr = window.devicePixelRatio || 1;
    var w = Math.max(260, canvas.clientWidth || 620);
    var h = Math.max(180, canvas.clientHeight || 220);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx: ctx, w: w, h: h };
  }

  var redrawCallbacks = [];
  window.addEventListener("mag-theme-change", function () {
    redrawCallbacks.forEach(function (fn) { fn(); });
  });
  window.addEventListener("resize", function () {
    redrawCallbacks.forEach(function (fn) { fn(); });
  });

  /* =========================================================
   * GLOBAL SHELL: Collapsible Sidebar, Mobile Auto-Hide Bars,
   * Right Section Rail Scrollspy, Scroll Progress, Lightbox
   * ========================================================= */
  function initShell() {
    var root = document.documentElement;
    var bar = document.getElementById("progressBar");
    var pctEl = document.getElementById("desktopPct");
    var sidebar = document.getElementById("sidebar");
    var backdrop = document.getElementById("sidebarBackdrop");
    var deskToggle = document.getElementById("desktopSidebarToggle");
    var deskLbl = document.getElementById("desktopSidebarLabel");

    function syncDesktopSidebarLabel() {
      var collapsed = root.classList.contains("sidebar-collapsed");
      if (deskLbl) deskLbl.textContent = collapsed ? "展开目录" : "收起目录";
    }
    if (deskToggle) {
      deskToggle.addEventListener("click", function () {
        var nowCollapsed = root.classList.toggle("sidebar-collapsed");
        try { localStorage.setItem("mag-sidebar-collapsed", nowCollapsed ? "1" : "0"); } catch (e) {}
        syncDesktopSidebarLabel();
        setTimeout(function () {
          redrawCallbacks.forEach(function (fn) { fn(); });
        }, 250);
      });
    }
    syncDesktopSidebarLabel();

    function openMobileSidebar() {
      if (sidebar) sidebar.classList.add("open");
      if (backdrop) backdrop.classList.add("open");
    }
    function closeSidebar() {
      if (sidebar) sidebar.classList.remove("open");
      if (backdrop) backdrop.classList.remove("open");
    }
    var menuBtn = document.getElementById("menuToggle");
    var mbMenuBtn = document.getElementById("mobileBottomMenu");
    var closeBtn = document.getElementById("sidebarClose");
    if (menuBtn) menuBtn.addEventListener("click", openMobileSidebar);
    if (mbMenuBtn) mbMenuBtn.addEventListener("click", openMobileSidebar);
    if (closeBtn) closeBtn.addEventListener("click", closeSidebar);
    if (backdrop) backdrop.addEventListener("click", closeSidebar);
    if (sidebar) {
      sidebar.querySelectorAll("a").forEach(function (a) {
        a.addEventListener("click", closeSidebar);
      });
    }

    // Mobile auto-hide top & bottom bars when reading downward
    var mobileBar = document.getElementById("mobileBar");
    var mobileBottom = document.getElementById("mobileBottomBar");
    var lastY = window.scrollY || 0;
    var navHidden = false;
    function setMobileBarsHidden(hide) {
      navHidden = hide;
      if (mobileBar) mobileBar.classList.toggle("nav-hidden", hide);
      if (mobileBottom) mobileBottom.classList.toggle("nav-hidden", hide);
    }
    window.addEventListener("scroll", function () {
      if (window.innerWidth > 1024) return;
      var y = window.scrollY || 0;
      var delta = y - lastY;
      if (y < 64) {
        if (navHidden) setMobileBarsHidden(false);
      } else if (delta > 14 && !navHidden) {
        setMobileBarsHidden(true);
      } else if (delta < -14 && navHidden) {
        setMobileBarsHidden(false);
      }
      lastY = y;
    }, { passive: true });

    // Tap article body on mobile to toggle reading bars like Kindle/WeRead
    var articleBody = document.getElementById("articleBody");
    if (articleBody) {
      articleBody.addEventListener("click", function (e) {
        if (window.innerWidth > 1024) return;
        if (e.target.closest("a, button, input, select, .entity-ref, .tri-amt, .sandbox-card, figure")) return;
        var sel = window.getSelection ? window.getSelection().toString() : "";
        if (sel && sel.trim().length > 0) return;
        setMobileBarsHidden(!navHidden);
      });
    }

    // Ambient Right Section Rail Scrollspy
    var railLinks = Array.prototype.slice.call(document.querySelectorAll(".rail-link[data-rail-target]"));
    if (railLinks.length) {
      var headings = railLinks.map(function (a) {
        return document.getElementById(a.getAttribute("data-rail-target"));
      }).filter(Boolean);

      function updateRail() {
        var curId = headings[0] ? headings[0].id : "";
        var y = (window.scrollY || 0) + 120;
        for (var i = 0; i < headings.length; i++) {
          if (headings[i].offsetTop <= y) curId = headings[i].id;
        }
        railLinks.forEach(function (a) {
          a.classList.toggle("active", a.getAttribute("data-rail-target") === curId);
        });
      }
      window.addEventListener("scroll", updateRail, { passive: true });
      updateRail();
    }

    // Lightbox
    var lb = document.getElementById("lightbox");
    var lbImg = document.getElementById("lightboxImg");
    var lbCap = document.getElementById("lightboxCaption");
    var lbClose = document.getElementById("lightboxClose");

    function openLightbox(src, caption) {
      if (!lb) return;
      lbImg.src = src;
      lbImg.alt = caption || "";
      lbCap.textContent = caption || "";
      lb.classList.add("open");
      lb.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
    }
    function closeLightbox() {
      if (!lb) return;
      lb.classList.remove("open");
      lb.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }
    document.querySelectorAll(".figure-trigger").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openLightbox(btn.getAttribute("data-lightbox-src"), btn.getAttribute("data-lightbox-caption"));
      });
    });
    if (lbClose) lbClose.addEventListener("click", closeLightbox);
    if (lb) lb.addEventListener("click", function (e) {
      if (e.target === lb) closeLightbox();
    });

    function updateProgress() {
      var doc = document.documentElement;
      var scrollTop = doc.scrollTop || document.body.scrollTop;
      var maxScroll = doc.scrollHeight - doc.clientHeight;
      var pct = maxScroll > 0 ? Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100)) : 0;
      if (bar) bar.style.width = pct.toFixed(2) + "%";
      if (pctEl && document.body.getAttribute("data-page") === "episode") {
        const r = Math.round(pct);
        pctEl.textContent = r ? r + "%" : "";
        pctEl.classList.toggle("is-zero", !r);
      }
      return pct;
    }
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    updateProgress();

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeLightbox();
        closeSidebar();
      }
    });
  }

  /* =========================================================
   * Aa READING COMFORT PANEL (Theme, Font, Size, Line-Height, Currency)
   * ========================================================= */
  var onCurrencyUpdated = null;

  function initAaPanel() {
    var root = document.documentElement;
    var panel = document.getElementById("aaPanel");
    var backdrop = document.getElementById("aaBackdrop");
    var closeBtn = document.getElementById("aaClose");

    function syncActiveStates() {
      var curTheme = root.getAttribute("data-theme") || "dark";
      var curFont = root.getAttribute("data-font") || "serif";
      var curSize = root.getAttribute("data-size") || "17";
      var curLh = root.getAttribute("data-lh") || "1.88";
      var curCurrency = root.getAttribute("data-currency") || "JPY";

      document.querySelectorAll("[data-set-theme]").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-set-theme") === curTheme);
      });
      document.querySelectorAll("[data-set-font]").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-set-font") === curFont);
      });
      document.querySelectorAll("[data-set-size]").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-set-size") === curSize);
      });
      document.querySelectorAll("[data-set-lh]").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-set-lh") === curLh);
      });
      document.querySelectorAll("[data-set-currency]").forEach(function (b) {
        const active = b.dataset.setCurrency === curCurrency;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed",String(active));
      });
    }

    function setCurrency(nextCur) {
      root.setAttribute("data-currency", nextCur);
      try { localStorage.setItem("mag-currency", nextCur); } catch (e) {}
      syncActiveStates();
      if (onCurrencyUpdated) onCurrencyUpdated(nextCur);
    }

    function openAa() {
      syncActiveStates();
      if (panel) { panel.classList.add("open"); panel.setAttribute("aria-hidden", "false"); }
      if (backdrop) { backdrop.classList.add("open"); backdrop.setAttribute("aria-hidden", "false"); }
    }
    function closeAa() {
      if (panel) { panel.classList.remove("open"); panel.setAttribute("aria-hidden", "true"); }
      if (backdrop) { backdrop.classList.remove("open"); backdrop.setAttribute("aria-hidden", "true"); }
    }

    document.querySelectorAll("[data-open-aa]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (panel && panel.classList.contains("open")) closeAa(); else openAa();
      });
    });
    if (closeBtn) closeBtn.addEventListener("click", closeAa);
    if (backdrop) backdrop.addEventListener("click", closeAa);

    document.querySelectorAll("[data-set-theme]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var next = btn.getAttribute("data-set-theme");
        root.setAttribute("data-theme", next);
        try {
          localStorage.setItem("mag-theme", next);
          localStorage.setItem("mag-theme-gen", "night");
        } catch (e) {}
        syncActiveStates();
        window.dispatchEvent(new CustomEvent("mag-theme-change", { detail: { theme: next } }));
      });
    });

    document.querySelectorAll("[data-set-font]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var next = btn.getAttribute("data-set-font");
        root.setAttribute("data-font", next);
        try { localStorage.setItem("mag-font", next); } catch (e) {}
        syncActiveStates();
      });
    });

    document.querySelectorAll("[data-set-size]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var next = btn.getAttribute("data-set-size");
        root.setAttribute("data-size", next);
        try { localStorage.setItem("mag-size", next); } catch (e) {}
        syncActiveStates();
      });
    });

    document.querySelectorAll("[data-set-lh]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var next = btn.getAttribute("data-set-lh");
        root.setAttribute("data-lh", next);
        try { localStorage.setItem("mag-lh", next); } catch (e) {}
        syncActiveStates();
      });
    });

    document.querySelectorAll("[data-set-currency]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setCurrency(btn.getAttribute("data-set-currency"));
      });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeAa();
    });

    syncActiveStates();
    return setCurrency;
  }

  /* =========================================================
   * TRI-CURRENCY VISUAL DE-NOISING & ONE-CLICK SWITCHER (JPY/USD/CNY)
   * ========================================================= */
  function initTriCurrencySwitcher(setCurrency) {
    const body = document.getElementById("articleBody");
    if (!body) return;

    // Only collapse amounts with all three values already supplied by the author.
    // Leave the original SGD/HKD sum, rate notes, and partial conversions intact.
    const number = String.raw`\d[\d,]*(?:\.\d+)?\s*(?:多)?(?:万亿|[万亿])?`;
    const sum = "(?:约\\s*)?" + number + "(?:\\s*[至到～]\\s*" + number + ")?\\s*";
    const pair = "(" + sum + "(?:日元|美元))";
    const yuan = "(" + sum + "元?人民币)";
    const triplet = new RegExp(pair + "\\s*(?:[（(]\\s*(=|约合)\\s*" + pair +
      "\\s*[、=]\\s*" + yuan + "\\s*[）)]|，?\\s*=\\s*" + pair + "\\s*=\\s*" + yuan + ")", "g");
    const order = ["JPY", "USD", "CNY"];
    const names = {JPY:"日元", USD:"美元", CNY:"人民币"};
    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    const nodes = [], amounts = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.data.includes("人民币") || !node.data.includes("美元")) continue;
      if (!node.parentElement.closest("a, button, input, textarea, code, pre, script, style, .sandbox-card, .brain-ppt-lab, .tri-amt, .entity-ref, [contenteditable]"))
        nodes.push(node);
    }
    for (const node of nodes) {
      const frag = document.createDocumentFragment();
      let offset = 0;
      for (const m of node.data.matchAll(triplet)) {
        const first = m[1], second = m[3] || m[5], yuanText = m[4] || m[6];
        const yenFirst = first.endsWith("日元");
        if (yenFirst === second.endsWith("日元") || (!m[2] && !yenFirst)) continue;
        const values = {JPY:yenFirst ? first : second, USD:yenFirst ? second : first, CNY:yuanText};
        // Preserve the manuscript's qualifications when the source sum is hidden.
        const prefix = first.includes("多") ? "超过 " : first.startsWith("约") || m[2] === "约合" ? "约 " : "";
        for (const k of order) {
          if (values[k] !== first && !values[k].startsWith("约")) values[k] = prefix + values[k];
        }
        const span = document.createElement("span");
        span.className = "tri-amt";
        span.setAttribute("role", "button");
        span.tabIndex = 0;
        for (const k of order) span.dataset[k.toLowerCase()] = values[k];
        span.title = "切换币种 · " + order.map(k=>values[k]).join(" / ");
        const main = document.createElement("span"), other = document.createElement("span");
        main.className = "amt-main";
        other.className = "amt-sub";
        span.append(main, other);
        frag.append(node.data.slice(offset,m.index), span);
        amounts.push({span, main, other, values});
        offset = m.index + m[0].length;
      }
      if (offset) {
        frag.append(node.data.slice(offset));
        node.replaceWith(frag);
      }
    }

    const pop = document.getElementById("currencyPop");
    let popTimer, popY;
    const next = mode => order[(order.indexOf(mode)+1) % order.length];
    const selected = () => document.documentElement.dataset.currency;
    function applyCurrency(mode) {
      for (const {span, main, other, values} of amounts) {
        main.textContent = values[mode];
        // Keep the other amounts searchable by legacy bookmarks and quote links.
        other.textContent = "（" + order.filter(k=>k!==mode).map(k=>values[k]).join(" · ") + "）";
        span.setAttribute("aria-label", values[mode] + "，切换为" + names[next(mode)]);
      }
    }
    function dismiss() {
      clearTimeout(popTimer);
      pop?.classList.remove("show");
    }
    function cycle(target) {
      const top = target.getBoundingClientRect().top;
      const mode = next(selected());
      setCurrency(mode);
      // A different number of lines above must not move the sum under the finger.
      const shift = target.getBoundingClientRect().top - top;
      if (Math.abs(shift) > .5) window.scrollBy({top:shift,behavior:"instant"});
      if (!pop) return;
      const rect = target.getBoundingClientRect();
      pop.textContent = names[mode] + " · " + order.filter(k=>k!==mode).map(k=>target.dataset[k.toLowerCase()]).join(" / ");
      const w = pop.offsetWidth, h = pop.offsetHeight;
      const cx = Math.min(document.documentElement.clientWidth - w/2 - 10, Math.max(w/2 + 10, rect.left + rect.width/2));
      pop.style.left = cx + "px";
      pop.style.top = (rect.top > h + 66 ? rect.top - h - 9 : rect.bottom + 9) + "px";
      popY = window.scrollY;
      pop.classList.add("show");
      clearTimeout(popTimer);
      popTimer = setTimeout(dismiss,2400);
    }
    body.addEventListener("click", e=>{
      const target = e.target.closest(".tri-amt");
      if (!target || e.defaultPrevented || (e.detail && !window.getSelection()?.isCollapsed)) return;
      cycle(target);
    });
    body.addEventListener("keydown", e=>{
      if (e.key !== "Enter" && e.key !== " ") return;
      const target = e.target.closest(".tri-amt");
      if (!target) return;
      e.preventDefault();
      if (!e.repeat) cycle(target);
    });
    window.addEventListener("scroll", ()=>{ if (Math.abs(window.scrollY-popY)>1) dismiss(); }, {passive:true});
    window.addEventListener("resize",dismiss,{passive:true});
    window.addEventListener("pagehide",dismiss);
    onCurrencyUpdated = applyCurrency;
    applyCurrency(selected());
  }

  /* =========================================================
   * INLINE CHARACTER & ENTITY MINI-DOSSIER POPOVERS
   * ========================================================= */
  var ENTITY_PROFILES = [
    {
      names: ["井川髙雄", "井川高雄"],
      title: "井川髙雄（通用写作井川高雄）",
      role: "大王制纸二代掌门 · 井川意高之父",
      bio: "铁腕家长与造纸实业家。2011 年 3 月最早察觉儿子借出 20 亿日元；2019 年 9 月离世，三回忌后书房现绝笔字条，痛斥继任管理层夺走家族基业。",
      links: [{ label: "EP 03 爱媛家风", href: "ep03.html" }, { label: "EP 17 老父绝笔", href: "ep17.html" }]
    },
    {
      names: ["井川俊高"],
      title: "井川俊高",
      role: "老父井川高雄亲弟 · 意高亲叔父",
      bio: "大王制纸家族内部倒戈的关键人物。事发后与职业经理人佐光正义结盟，成为家族失去控股权的内部裂口。",
      links: [{ label: "EP 15 股权暗战", href: "ep15.html" }, { label: "全案作战室", href: "dashboard.html" }]
    },
    {
      names: ["佐光正义"],
      title: "佐光正义",
      role: "继任大王制纸社长 · 职业经理人派核心",
      bio: "井川意高离任后掌舵公司。2015 年 9 月主导突袭发行 300 亿日元可转债，一举稀释对手持股，彻底改写大王制纸权力版图。",
      links: [{ label: "EP 15–16 政变暗战", href: "ep16.html" }, { label: "全案作战室", href: "dashboard.html" }]
    },
    {
      names: ["北越纪州", "北越制纸"],
      title: "北越纪州制纸（现北越集团）",
      role: "同业劲敌 · 21% 持股大股东",
      bio: "2012 年联合井川家族吃进大王制纸逾 20% 股份并跻身权益法适用公司；2015 年遭 300 亿可转债突袭后，起诉大王 13 名董事索赔 88 亿日元，2018 年一审败诉。",
      links: [{ label: "EP 15 上篇", href: "ep15.html" }, { label: "EP 16 可转债战", href: "ep16.html" }]
    },
    {
      names: ["叠码仔 K 氏", "K 氏"],
      title: "叠码仔 K 氏（澳门贵宾厅中介）",
      role: "澳门银河顶层套房操盘人",
      bio: "以 800 万港币预存门槛、1% 洗码返点与无息复写纸借条为井川提供超高额度赊账，甚至无视他填写的空银行账户，打造零痛感信用陷阱。",
      links: [{ label: "EP 02 叠码江湖", href: "ep02.html" }]
    },
    {
      names: ["堀江贵文"],
      title: "堀江贵文（Livedoor 前社长）",
      role: "昔日狱友兼商业红人 · 2025 公开决裂",
      bio: "井川入狱时第一时间寄去东京拘置所厚坐垫；出狱后合写《东大から刑务所へ》并一起打剃光头麻将。2025 年 10 月因线上言论冲突与井川公开断交。",
      links: [{ label: "EP 12 出狱夜", href: "ep12.html" }, { label: "EP 22 公开决裂", href: "ep22.html" }]
    },
    {
      names: ["佐野真一"],
      title: "佐野真一",
      role: "日本著名非虚构作家",
      bio: "在丑闻爆发后抢先出版追踪报道书，却被井川意高在《熔ける》中逐条抓出“水蒸气烟囱”“写错父亲正字”“智利谣言”等多处硬伤。",
      links: [{ label: "EP 10 打假实录", href: "ep10.html" }]
    },
    {
      names: ["水原一平"],
      title: "水原一平",
      role: "大谷翔平前贴身翻译 · 跨案对照①",
      bio: "非法体育博彩累计下注约 19,000 次、净亏约 4,070 万美元，盗转近 1,700 万美元。2025 年 2 月被判 57 个月联邦实刑，与井川形成跨越十三年的镜像。",
      links: [{ label: "EP 19 跨案对照", href: "ep19.html" }, { label: "EP 20 四大案", href: "ep20.html" }]
    },
    {
      names: ["尼克·里森", "巴林银行"],
      title: "尼克·里森 × 巴林银行",
      role: "1995 年金融爆仓经典样本",
      bio: "借 88888 错误账户隐藏亏损、不断加仓翻本，1995 年阪神大地震后亏空 8.27 亿英镑（约 13 亿美元），击垮 233 年老牌投行。",
      links: [{ label: "EP 20 华尔街对照", href: "ep20.html" }]
    },
    {
      names: ["比尔·黄", "Archegos"],
      title: "比尔·黄 × Archegos",
      role: "2021 年百亿美元家族基金爆仓案",
      bio: "通过总收益互换（TRS）暗堆约 1,600 亿美元超高杠杆头寸，连胜时不停加仓，2021 年爆仓导致多家华尔街投行坏账超 90–100 亿美元，2024 年被判 18 年重刑。",
      links: [{ label: "EP 20 华尔街对照", href: "ep20.html" }]
    },
    {
      names: ["德勤"],
      title: "德勤审计法人（Deloitte Tohmatsu）",
      role: "大王制纸外部法定审计机构",
      bio: "2010–2011 年间三次对涉案财报与季报出具放行意见，未能穿透 7 家子公司的短期借贷资金流向，后成为日本公司治理改革的经典反面教材。",
      links: [{ label: "EP 08 审计失守", href: "ep08.html" }]
    },
    {
      names: ["大椿裕子"],
      title: "大椿裕子",
      role: "日本社民党参议员 · 2025 名誉侵权案原告",
      bio: "因井川意高在 X 平台的过激言论提起民事诉讼；2025 年 6 月法院判井川败诉并赔偿 55 万日元，成为流量时代“炎上失控”的标志节点。",
      links: [{ label: "EP 22 炎上代价", href: "ep22.html" }]
    }
  ];

  function initInlineEntities() {
    var body = document.getElementById("articleBody");
    var pop = document.getElementById("entityPopover");
    if (!body || !pop) return;

    // Prefer per-book entities injected from `book.json`, fall back to built-in list
    var profiles = ENTITY_PROFILES;
    var dataEl = document.getElementById("bookEntitiesData");
    if (dataEl && dataEl.textContent) {
      try {
        var parsed = JSON.parse(dataEl.textContent);
        if (Array.isArray(parsed) && parsed.length) profiles = parsed;
      } catch (e) {}
    }

    var nameMap = {};
    var allNames = [];
    profiles.forEach(function (prof, idx) {
      prof.names.forEach(function (n) {
        nameMap[n] = idx;
        allNames.push(n);
      });
    });
    allNames.sort(function (a, b) { return b.length - a.length; });
    var pat = new RegExp("(" + allNames.map(function (s) {
      return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }).join("|") + ")", "g");

    var seenCounts = {};
    var walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    var node;
    while ((node = walker.nextNode())) {
      if (!node.nodeValue || node.nodeValue.trim().length < 2) continue;
      var p = node.parentNode;
      if (!p || p.closest("h1, h2, h3, h4, a, button, code, pre, figcaption, .sandbox-card, .tri-amt, .entity-ref")) continue;
      nodes.push(node);
    }

    nodes.forEach(function (textNode) {
      var val = textNode.nodeValue;
      pat.lastIndex = 0;
      if (!pat.test(val)) return;
      pat.lastIndex = 0;
      var frag = document.createDocumentFragment();
      var lastIdx = 0;
      var matchedAny = false;
      var m;
      while ((m = pat.exec(val)) !== null) {
        var term = m[1];
        var pidx = nameMap[term];
        var count = seenCounts[pidx] || 0;
        if (count >= 2) continue; // Keep reading clean: annotate first 2 mentions per episode
        seenCounts[pidx] = count + 1;
        matchedAny = true;
        if (m.index > lastIdx) {
          frag.appendChild(document.createTextNode(val.slice(lastIdx, m.index)));
        }
        var sp = document.createElement("span");
        sp.className = "entity-ref";
        sp.setAttribute("tabindex", "0");
        sp.setAttribute("role", "button");
        sp.setAttribute("data-entity-idx", String(pidx));
        sp.textContent = term;
        frag.appendChild(sp);
        lastIdx = m.index + term.length;
      }
      if (!matchedAny) return;
      if (lastIdx < val.length) {
        frag.appendChild(document.createTextNode(val.slice(lastIdx)));
      }
      textNode.parentNode.replaceChild(frag, textNode);
    });

    var nameEl = document.getElementById("epopName");
    var roleEl = document.getElementById("epopRole");
    var bioEl = document.getElementById("epopBio");
    var linksEl = document.getElementById("epopLinks");
    var closeBtn = document.getElementById("epopClose");

    function closePop() {
      pop.classList.remove("open");
      pop.setAttribute("aria-hidden", "true");
    }

    function openPop(target) {
      var idx = Number(target.getAttribute("data-entity-idx"));
      var prof = profiles[idx];
      if (!prof) return;
      nameEl.textContent = prof.title;
      roleEl.textContent = prof.role;
      bioEl.textContent = prof.bio;
      linksEl.innerHTML = prof.links.map(function (lk) {
        return '<a class="epop-link" href="' + escHtml(lk.href) + '">' + escHtml(lk.label) + " →</a>";
      }).join("");

      pop.classList.add("open");
      pop.setAttribute("aria-hidden", "false");
      var rect = target.getBoundingClientRect();
      var pw = Math.min(330, window.innerWidth - 24);
      var ph = pop.offsetHeight || 190;
      var left = Math.min(window.innerWidth - pw - 12, Math.max(12, rect.left + rect.width / 2 - pw / 2));
      var top = rect.bottom + 10;
      if (top + ph > window.innerHeight - 16) {
        top = Math.max(12, rect.top - ph - 10);
      }
      pop.style.left = left + "px";
      pop.style.top = top + "px";
    }

    body.addEventListener("click", function (e) {
      var ref = e.target.closest(".entity-ref");
      if (ref) {
        e.stopPropagation();
        openPop(ref);
      }
    });
    if (closeBtn) closeBtn.addEventListener("click", closePop);
    document.addEventListener("click", function (e) {
      if (!pop.contains(e.target) && !e.target.closest(".entity-ref")) closePop();
    });
    window.addEventListener("scroll", closePop, { passive: true });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closePop();
    });
  }

  /* =========================================================
   * READING PROGRESS TRACKER (localStorage)
   * ========================================================= */
  function initReadingProgress() {
    var body = document.body;
    var totalEps = Number(body.getAttribute("data-total-eps") || "24") || 24;
    var currentEp = body.getAttribute("data-ep-key") || "";
    var validKeys = [];
    try {
      validKeys = JSON.parse(body.getAttribute("data-ep-keys") || "[]");
    } catch (e) { validKeys = []; }

    function loadReadSet() {
      try {
        var raw = localStorage.getItem(STORAGE_READ);
        var arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
      } catch (e) { return []; }
    }

    function saveReadSet(arr) {
      try { localStorage.setItem(STORAGE_READ, JSON.stringify(arr)); } catch (e) {}
    }

    function isRead(key) {
      return loadReadSet().indexOf(key) !== -1;
    }

    function setRead(key, flag) {
      var arr = loadReadSet().filter(function (x) { return x !== key; });
      if (flag) arr.push(key);
      saveReadSet(arr);
      syncUI();
      window.dispatchEvent(new Event("reader-read-change"));
    }

    function syncUI() {
      var arr = loadReadSet();
      var validRead = validKeys.length > 0
        ? arr.filter(function (k) { return validKeys.indexOf(k) !== -1; })
        : arr;
      var count = validRead.length;
      var pct = totalEps > 0 ? Math.min(100, Math.round((count / totalEps) * 100)) : 0;

      document.querySelectorAll("[data-read-summary]").forEach(function (el) {
        el.textContent = "已读 " + count + " / " + totalEps + " 集";
      });
      document.querySelectorAll("[data-read-bar]").forEach(function (el) {
        el.style.width = pct + "%";
      });
      document.querySelectorAll("[data-ep-nav]").forEach(function (el) {
        el.classList.toggle("is-read", arr.indexOf(el.getAttribute("data-ep-nav")) !== -1);
      });
      document.querySelectorAll("[data-ep-card]").forEach(function (el) {
        el.classList.toggle("is-read", arr.indexOf(el.getAttribute("data-ep-card")) !== -1);
      });

      if (currentEp) {
        var done = arr.indexOf(currentEp) !== -1;
        document.querySelectorAll("[data-toggle-read]").forEach(function (btn) {
          btn.classList.toggle("is-read", done);
          var ic = btn.querySelector(".read-chip-icon");
          var tx = btn.querySelector(".read-chip-text");
          if (ic) ic.textContent = done ? "✓" : "○";
          if (tx) tx.textContent = done ? "本集已读" : "标记本集已读";
        });
        var ft = document.getElementById("epFinishTitle");
        var fs = document.getElementById("epFinishSub");
        if (ft && fs) {
          ft.textContent = done ? "✓ 本集已收入你的阅读进度" : "读完本集了吗？";
          fs.textContent = done
            ? "左侧目录与首页卡片已同步打勾，当前总进度：" + count + " / " + totalEps + " 集。"
            : "滚动至文末会自动打勾，也可以随时点击右侧按钮手动切换状态。";
        }
      }
    }

    document.querySelectorAll("[data-toggle-read]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-toggle-read");
        if (!key) return;
        setRead(key, !isRead(key));
      });
    });

    // Auto-mark episode as read & save paragraph-level seamless resume position
    var pageKind = body.getAttribute("data-page") || "";

    function loadLastRead() {
      try {
        var raw = localStorage.getItem(STORAGE_LAST);
        return raw ? JSON.parse(raw) : null;
      } catch (e) { return null; }
    }

    var journey = window.DeepReadJourney;
    if (pageKind === "index") {
      var last = loadLastRead();
      var heroCta = document.getElementById("heroPrimaryCta");
      var heroBox = document.getElementById("heroProgressBox");
      var heroHint = document.getElementById("heroResumeHint");
      var readCount = loadReadSet().length;
      if (heroBox && (readCount > 0 || (last && last.epUrl))) {
        heroBox.classList.remove("is-hidden");
      }
      if (last && /^ep\d{2}\.html$/.test(last.epUrl) && heroCta) {
        var shortNum = (last.epKey || "").toUpperCase().replace("EP", "第 ") + (journey.activeBook === "b2" ? " 章" : " 集");
        var pctBadge = last.pct >= 1 && last.pct <= 92 ? " · 读至 " + last.pct + "%" : "";
        heroCta.href = last.epUrl + "?resume=1";
        heroCta.textContent = "继续阅读：" + shortNum + pctBadge + " →";
        if (heroHint) heroHint.textContent = "上次读到：" + (last.epLabel || shortNum);
      }
    }

    if (currentEp) {
      var epLabel = body.getAttribute("data-ep-label") || currentEp;
      var epUrl = body.getAttribute("data-ep-url") || (currentEp + ".html");
      var autoMarked = false;
      var dwellTimer = null;
      var savePosTimer = null;

      // A shared link can scroll by itself while a lab or an evidence page
      // expands. Treat that first jump as a lookup, not new reading progress.
      var protectLink = !!location.hash;
      var restoredY = null;
      var interacted = false;
      function takeControl() {
        protectLink = false;
        restoredY = null;
        interacted = true;
      }
      ["wheel", "pointerdown", "touchstart", "keydown"].forEach(function (type) {
        window.addEventListener(type, takeControl, {passive:true, once:true});
      });

      function saveScrollPos() {
        savePosTimer = null;
        if (document.prerendering || journey.looking() || protectLink || restoredY !== null && Math.abs(scrollY-restoredY)<2) return;
        var doc = document.documentElement;
        var scrollTop = doc.scrollTop || document.body.scrollTop;
        var maxScroll = doc.scrollHeight - doc.clientHeight;
        if (maxScroll <= 120) return;
        var pct = Math.min(100, Math.max(0, Math.round((scrollTop / maxScroll) * 100)));
        var place = journey.place();
        var payload = {
          epKey: currentEp,
          epUrl: epUrl,
          epLabel: epLabel,
          pct: pct,
          scrollTop: Math.round(scrollTop),
          anchor: place.anchor,
          block: place.block,
          tab: place.tab,
          width: place.width,
          height: place.height,
          range: place.range,
          updatedAt: Date.now()
        };
        try {
          localStorage.setItem(STORAGE_LAST, JSON.stringify(payload));
          localStorage.setItem("mag-pos-" + currentEp, JSON.stringify(payload));
        } catch (e) {}
      }

      // Run after the document listeners that populate figures, lab slides
      // and currency spans, before allowing a native transition to fade in.
      function returnToPlace() {
        if (location.hash || journey.pending() || journey.looking() || interacted) return;
        var saved, pin;
        try {
          if (new URLSearchParams(location.search).get("bookmark") === "1") {
            pin = JSON.parse(localStorage.getItem("dr-cover-pin-" + journey.activeBook));
          }
          saved = pin?.epKey === currentEp ? pin : JSON.parse(localStorage.getItem("mag-pos-" + currentEp)) || loadLastRead();
        } catch (e) { return; }
        if (!saved || saved.epKey !== currentEp || !Number.isFinite(saved.pct) ||
            saved.pct < 0 || saved.pct > 100 || saved !== pin && (saved.pct < 1 || saved.pct > 92)) return;
        function restore() {
          journey.restore(saved);
          restoredY = scrollY;
        }
        restore();
        var height = document.documentElement.scrollHeight;
        // A late font may change the line breaks. Never pull a reader back
        // once they have started navigating, selecting or scrolling.
        if (document.fonts) document.fonts.ready.then(function () {
          if (!interacted && !journey.looking() && !location.hash && height !== document.documentElement.scrollHeight) restore();
        });
        var toast = document.getElementById("resumeToast");
        var msg = document.getElementById("resumeToastMsg");
        var topBtn = document.getElementById("resumeToastTop");
        if (!toast || !msg) return;
        msg.textContent = (saved === pin ? "回到封面书签处 · " : "上次读到 ") + Math.round(saved.pct) + "%";
        toast.classList.add("show");
        if (topBtn) topBtn.onclick = function () {
          window.scrollTo({ top:0, behavior:matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
          toast.classList.remove("show");
        };
        setTimeout(function () { toast.classList.remove("show"); }, 4200);
      }
      if (document.prerendering) document.addEventListener("prerenderingchange",returnToPlace,{once:true});
      else if (document.readyState === "complete") returnToPlace();
      else window.addEventListener("DOMContentLoaded", returnToPlace, {once:true});

      window.addEventListener("reader-keep-place", function () {
        clearTimeout(savePosTimer);
        takeControl();
        saveScrollPos();
      });
      window.addEventListener("pagehide", function () {
        clearTimeout(dwellTimer);
        dwellTimer = null;
        if (savePosTimer !== null) { clearTimeout(savePosTimer); saveScrollPos(); }
      });
      window.addEventListener("scroll", function () {
        clearTimeout(savePosTimer);
        savePosTimer = null;
        if (journey.looking() || protectLink || restoredY !== null && Math.abs(scrollY-restoredY)<2) {
          clearTimeout(dwellTimer);
          dwellTimer = null;
          return;
        }
        savePosTimer = setTimeout(saveScrollPos, 320);

        if (autoMarked || isRead(currentEp)) return;
        var doc = document.documentElement;
        var maxScroll = doc.scrollHeight - doc.clientHeight;
        if (maxScroll <= 120) return;
        var ratio = (doc.scrollTop || document.body.scrollTop) / maxScroll;
        if (ratio >= 0.88 && document.visibilityState === "visible") {
          if (!dwellTimer) {
            dwellTimer = setTimeout(function () {
              dwellTimer = null;
              if (document.visibilityState !== "visible" || journey.looking()) return;
              autoMarked = true;
              setRead(currentEp, true);
              window.dispatchEvent(new CustomEvent("mag-ep-finished", { detail: { epKey: currentEp } }));
            }, 900);
          }
        } else {
          clearTimeout(dwellTimer);
          dwellTimer = null;
        }
      }, { passive: true });
    }

    syncUI();
  }

  // The keyboard can move and shrink the visual viewport without changing 100vh.
  function readerDialog(modal, label) {
    var viewport = window.visualViewport;
    var opener;
    modal.setAttribute("aria-label", label);
    function fit() {
      var height = viewport ? viewport.height : window.innerHeight;
      modal.classList.toggle("compact", height < 480);
      if (viewport) {
        modal.style.top = viewport.offsetTop + "px";
        modal.style.height = height + "px";
      }
    }
    function resize() {
      fit();
      var field = document.activeElement;
      if (modal.contains(field)) field.scrollIntoView({block: "nearest", behavior: "instant"});
    }
    modal.addEventListener("keydown", function (e) {
      if (e.key !== "Tab" || e.ctrlKey || e.metaKey || e.altKey) return;
      var items = Array.from(modal.querySelectorAll("input, textarea, button, a[href]"))
        .filter(function (el) { return !el.disabled && el.tabIndex >= 0 && el.getClientRects().length; });
      if (!items.length) return;
      e.preventDefault();
      var i = items.indexOf(document.activeElement);
      items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length].focus();
    });
    return {
      open: function (field, trigger) {
        opener = trigger || document.activeElement;
        modal.classList.add("open");
        modal.setAttribute("aria-hidden", "false");
        modal.scrollTop = 0;
        fit();
        (viewport || window).addEventListener("resize", resize);
        if (viewport) viewport.addEventListener("scroll", fit);
        field.focus({preventScroll: true});
        field.scrollIntoView({block: "nearest", behavior: "instant"});
      },
      close: function () {
        if (!modal.classList.contains("open")) return;
        (viewport || window).removeEventListener("resize", resize);
        if (viewport) viewport.removeEventListener("scroll", fit);
        modal.classList.remove("open");
        if (opener && opener.isConnected) opener.focus({preventScroll: true});
        opener = null;
        modal.setAttribute("aria-hidden", "true");
      }
    };
  }

  /* =========================================================
   * PERSONAL BOOKMARKS & QUOTE CLIPPER (localStorage + MD Export)
   * ========================================================= */
  function initBookmarks() {
    var drawer = document.getElementById("bookmarksDrawer");
    var backdrop = document.getElementById("bookmarksBackdrop");
    var listEl = document.getElementById("bookmarksList");
    var closeBtn = document.getElementById("bookmarksClose");
    var copyBtn = document.getElementById("bmCopyMd");
    var dlBtn = document.getElementById("bmDownloadMd");
    var clearBtn = document.getElementById("bmClearAll");

    var selPop = document.getElementById("selectionPop");
    var noteModal = document.getElementById("noteModal");
    var noteDialog = noteModal && readerDialog(noteModal, "保存摘录与笔记");
    var noteQuoteIn = document.getElementById("noteQuoteInput");
    var noteCommentIn = document.getElementById("noteCommentInput");
    var noteClose = document.getElementById("noteClose");
    var noteCancel = document.getElementById("noteCancel");
    var noteSave = document.getElementById("noteSave");

    // Reading pages only load the inspection renderer when the bookplate is requested.
    var actions = drawer?.querySelector(".drawer-actions");
    if (actions) {
      var inspect = document.createElement("button");
      inspect.type = "button";
      inspect.className = "sb-btn";
      inspect.id = "inspectCover";
      inspect.setAttribute("aria-haspopup", "dialog");
      inspect.textContent = "封面书签";
      var volume = window.DeepReadJourney.activeBook === "b2" ? 2 : 1;
      actions.prepend(inspect);
      inspect.addEventListener("click", function () {
        if (window.Bookplate) return window.Bookplate.open(volume, inspect);
        inspect.disabled = true;
        var script = document.createElement("script");
        script.src = (volume === 2 ? "../" : "./") + "bookplate.js";
        script.onload = function () {
          inspect.disabled = false;
          if (drawer.classList.contains("open")) window.Bookplate.open(volume, inspect);
        };
        script.onerror = function () {
          inspect.disabled = false;
          inspect.textContent = "重试打开书签";
          script.remove();
        };
        document.head.append(script);
      });
    }

    var share = window.DeepReadShare;
    var pendingQuote = "";
    var selectionAnchor = null, noteAnchor = null, noteTab = "";
    var currentEpLabel = document.body.getAttribute("data-ep-label") || "全案阅读笔记";
    var currentEpUrl = document.body.getAttribute("data-ep-url") || "bookshelf.html";

    function loadBookmarks() {
      try {
        var raw = localStorage.getItem(STORAGE_BM);
        var arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr : [];
      } catch (e) { return []; }
    }

    function saveBookmarks(arr) {
      try { localStorage.setItem(STORAGE_BM, JSON.stringify(arr)); } catch (e) {}
      renderDrawer();
    }

    function buildMarkdown(arr) {
      var lines = ["# 《百亿深渊》个人阅读摘录与笔记", "出品：挖矿小企鹅（https://x.com/goupenguin） · https://goupenguin.github.io/deepread-studio/", ""];
      if (!arr.length) {
        lines.push("（暂无摘录）");
        return lines.join("\n");
      }
      arr.forEach(function (item, idx) {
        lines.push("## " + (idx + 1) + ". " + item.epLabel);
        lines.push("> " + item.quote.replace(/\n+/g, "\n> "));
        if (item.note) {
          lines.push("");
          lines.push("**批注**：" + item.note);
        }
        lines.push("");
        lines.push("记录时间：" + item.createdAt);
        lines.push("");
      });
      return lines.join("\n");
    }

    function renderDrawer() {
      var arr = loadBookmarks();
      document.querySelectorAll("[data-bm-count]").forEach(function (el) {
        el.textContent = arr.length ? String(arr.length) : "";
        el.setAttribute("data-empty", arr.length ? "0" : "1");
      });
      if (!listEl) return;
      if (!arr.length) {
        listEl.innerHTML =
          '<div class="empty-state" style="padding:26px 16px;">' +
          '  <p style="margin:0 0 8px;font-weight:700;color:var(--ink);">还没有收藏任何摘录</p>' +
          '  <p style="margin:0;font-size:13px;">在任意正文页面，用鼠标划选一段打动你的句子，或点击引用块下方的“＋ 摘录金句”，即可收藏到这里并一键导出 Markdown 笔记。</p>' +
          "</div>";
        return;
      }
      var html = "";
      arr.forEach(function (item) {
        html +=
          '<div class="bm-card">' +
          '  <div class="bm-card-top">' +
          '    <a class="bm-src" href="' + escHtml(item.epUrl) + '">' + escHtml(item.epLabel) + "</a>" +
          '    <button type="button" class="bm-del" data-bm-del="' + escHtml(item.id) + '">删除</button>' +
          "  </div>" +
          '  <p class="bm-quote">“' + escHtml(item.quote) + '”</p>' +
          (item.note ? '<div class="bm-note">批注：' + escHtml(item.note) + "</div>" : "") +
          '  <div class="bm-time">' + escHtml(item.createdAt) +
          (share ? '<button type="button" class="bm-share" aria-haspopup="dialog">分享摘录</button>' : "") + "</div>" +
          "</div>";
      });
      listEl.innerHTML = html;
      listEl.querySelectorAll(".bm-card").forEach(function (card, index) {
        var entry = arr[index];
        var src = card.querySelector(".bm-src");
        if (!/^ep\d{2}\.html$/.test(entry.epUrl)) { src.removeAttribute("href"); return; }
        var jump = document.createElement("button");
        jump.className = "bm-jump";
        jump.type = "button";
        jump.textContent = "查看原句";
        card.querySelector(".bm-time").appendChild(jump);
        card.addEventListener("click", function (e) {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.target.closest(".bm-del,.bm-share") ||
              (!e.target.closest(".bm-src,.bm-jump") && window.getSelection()?.toString())) return;
          e.preventDefault();
          closeDrawer();
          window.DeepReadJourney.open(entry.epUrl,entry.quote,entry.anchor,entry.tab);
        });
      });
      listEl.querySelectorAll(".bm-share").forEach(function (btn, index) {
        btn.addEventListener("click", function () {
          var entry = arr[index];
          share.open(entry.quote, entry.epLabel, entry.epUrl);
        });
      });
      listEl.querySelectorAll("[data-bm-del]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-bm-del");
          saveBookmarks(loadBookmarks().filter(function (x) { return x.id !== id; }));
        });
      });
    }

    function openDrawer() {
      renderDrawer();
      if (drawer) {
        drawer.classList.add("open");
        drawer.setAttribute("aria-hidden", "false");
      }
      if (backdrop) {
        backdrop.classList.add("open");
        backdrop.setAttribute("aria-hidden", "false");
      }
    }

    function closeDrawer() {
      if (drawer) {
        drawer.classList.remove("open");
        drawer.setAttribute("aria-hidden", "true");
      }
      if (backdrop) {
        backdrop.classList.remove("open");
        backdrop.setAttribute("aria-hidden", "true");
      }
    }

    function openNoteModal(quoteText, anchor, trigger) {
      noteAnchor = anchor || null;
      noteTab = window.DeepReadJourney.activeTab();
      if (!noteModal) return;
      noteQuoteIn.value = quoteText || "";
      noteCommentIn.value = "";
      noteDialog.open(quoteText ? noteCommentIn : noteQuoteIn, trigger);
    }

    function closeNoteModal() {
      if (noteDialog) noteDialog.close();
    }

    document.querySelectorAll("[data-open-bookmarks]").forEach(function (btn) {
      btn.addEventListener("click", openDrawer);
    });
    if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
    if (backdrop) backdrop.addEventListener("click", closeDrawer);

    document.querySelectorAll("[data-quick-note]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        openNoteModal("", null, btn);
      });
    });

    if (noteClose) noteClose.addEventListener("click", closeNoteModal);
    if (noteCancel) noteCancel.addEventListener("click", closeNoteModal);
    if (noteModal) noteModal.addEventListener("click", function (e) {
      if (e.target === noteModal) closeNoteModal();
    });

    if (noteSave) {
      noteSave.addEventListener("click", function () {
        var q = (noteQuoteIn.value || "").trim();
        var n = (noteCommentIn.value || "").trim();
        if (!q) {
          noteQuoteIn.focus();
          return;
        }
        var now = new Date();
        var ts = now.getFullYear() + "-" +
          String(now.getMonth() + 1).padStart(2, "0") + "-" +
          String(now.getDate()).padStart(2, "0") + " " +
          String(now.getHours()).padStart(2, "0") + ":" +
          String(now.getMinutes()).padStart(2, "0");
        var arr = loadBookmarks();
        arr.unshift({
          id: "bm_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
          epLabel: currentEpLabel,
          epUrl: currentEpUrl,
          quote: Array.from(q).slice(0, 600).join(""),
          anchor: noteAnchor,
          tab: noteTab,
          note: n.slice(0, 400),
          createdAt: ts
        });
        saveBookmarks(arr);
        closeNoteModal();
        openDrawer();
      });
    }

    // Museum Ex Libris Quote Share Card Generator (3 Collector 2x PNG Skins!)
    var qModal = document.getElementById("quoteCardModal");
    var qCanvas = document.getElementById("qcardCanvas");
    var qClose = document.getElementById("qcardClose");
    var qDl = document.getElementById("qcardDownload");
    var qCopy = document.getElementById("qcardCopyText");
    var qShare = document.getElementById("qcardShare");
    if (qShare && share) qShare.addEventListener("click", function () {
      share.open(qText, currentEpLabel, currentEpUrl);
    });
    var qStyle = "ivory";
    var qText = "";

    function wrapCjkLines(ctx, text, maxW, maxLines) {
      var paras = String(text || "").replace(/\r/g, "").split(/\n+/);
      var lines = [];
      for (var p = 0; p < paras.length; p++) {
        var chars = Array.from(paras[p].trim());
        var line = "";
        for (var i = 0; i < chars.length; i++) {
          var test = line + chars[i];
          if (ctx.measureText(test).width > maxW && line.length > 0) {
            lines.push(line);
            line = chars[i];
            if (lines.length >= maxLines) break;
          } else {
            line = test;
          }
        }
        if (line && lines.length < maxLines) lines.push(line);
        if (lines.length >= maxLines) break;
      }
      if (lines.length === maxLines) {
        var last = lines[maxLines - 1];
        if (last.length > 2) lines[maxLines - 1] = last.slice(0, -1) + "…";
      }
      return lines;
    }

    function drawQuoteCard() {
      if (!qCanvas) return;
      var ctx = qCanvas.getContext("2d");
      var W = 1080;
      var H = 1350;
      qCanvas.width = W;
      qCanvas.height = H;

      var isIvory = qStyle === "ivory";
      var isGinza = qStyle === "ginza";
      var isTokyo = qStyle === "tokyo";

      // 1. Collector Skin Background
      if (isIvory) {
        var ig = ctx.createLinearGradient(0, 0, W, H);
        ig.addColorStop(0, "#faf6ee");
        ig.addColorStop(0.55, "#f5eee0");
        ig.addColorStop(1, "#ece2cf");
        ctx.fillStyle = ig;
        ctx.fillRect(0, 0, W, H);
        // Subtle fine handmade paper fibers
        ctx.fillStyle = "rgba(110, 88, 60, 0.032)";
        for (var k = 0; k < 280; k++) {
          var px = (k * 173.7) % W;
          var py = (k * 293.3) % H;
          ctx.fillRect(px, py, 2 + (k % 5), 1);
        }
      } else if (isGinza) {
        var gg = ctx.createRadialGradient(W * 0.5, H * 0.14, 40, W * 0.5, H * 0.35, 920);
        gg.addColorStop(0, "#2b1f16");
        gg.addColorStop(0.45, "#16100c");
        gg.addColorStop(1, "#090706");
        ctx.fillStyle = gg;
        ctx.fillRect(0, 0, W, H);
      } else {
        // Tokyo 45F Winter Rainy Night
        var tg = ctx.createLinearGradient(0, 0, W, H);
        tg.addColorStop(0, "#0c1420");
        tg.addColorStop(0.55, "#111b2a");
        tg.addColorStop(1, "#080d14");
        ctx.fillStyle = tg;
        ctx.fillRect(0, 0, W, H);
        // Distant warm Tokyo Tower bokeh orb + cool city glow
        var orb1 = ctx.createRadialGradient(W * 0.80, H * 0.20, 12, W * 0.80, H * 0.20, 340);
        orb1.addColorStop(0, "rgba(235, 112, 52, 0.26)");
        orb1.addColorStop(1, "rgba(235, 112, 52, 0)");
        ctx.fillStyle = orb1;
        ctx.fillRect(0, 0, W, H);
        var orb2 = ctx.createRadialGradient(W * 0.18, H * 0.72, 16, W * 0.18, H * 0.72, 360);
        orb2.addColorStop(0, "rgba(110, 162, 224, 0.18)");
        orb2.addColorStop(1, "rgba(110, 162, 224, 0)");
        ctx.fillStyle = orb2;
        ctx.fillRect(0, 0, W, H);
        // Subtle raindrop trails on card glass
        ctx.strokeStyle = "rgba(215, 232, 255, 0.08)";
        ctx.lineWidth = 1.5;
        for (var r = 0; r < 14; r++) {
          var rx = 95 + (r * 73) % (W - 190);
          var ry = 80 + (r * 137) % (H - 360);
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 4, ry + 78);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(rx - 4, ry + 82, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(240, 248, 255, 0.26)";
          ctx.fill();
        }
      }

      // 2. Museum Double Hairline Frame (Ex Libris Bookplate Border)
      var frameCol = isIvory ? "rgba(154, 118, 66, 0.44)" : (isGinza ? "rgba(216, 178, 112, 0.42)" : "rgba(182, 208, 238, 0.30)");
      var frameColIn = isIvory ? "rgba(154, 118, 66, 0.22)" : (isGinza ? "rgba(216, 178, 112, 0.20)" : "rgba(182, 208, 238, 0.15)");
      ctx.strokeStyle = frameCol;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(52, 52, W - 104, H - 104);
      ctx.strokeStyle = frameColIn;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(66, 66, W - 132, H - 132);

      // 3. Top Bookplate Folio Header
      var accentCol = isIvory ? "#9b2b22" : (isGinza ? "#d8ae66" : "#e3955a");
      ctx.font = '600 22px ui-monospace, Menlo, monospace';
      ctx.fillStyle = accentCol;
      ctx.fillText("EX LIBRIS  ·  天价赌局  ·  VOL. I", 112, 144);

      ctx.strokeStyle = frameCol;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(112, 168);
      ctx.lineTo(W - 112, 168);
      ctx.stroke();

      // Oversized literary quotation mark
      ctx.font = '700 138px Georgia, serif';
      ctx.fillStyle = isIvory ? "rgba(155, 43, 34, 0.16)" : (isGinza ? "rgba(216, 174, 102, 0.24)" : "rgba(227, 149, 90, 0.22)");
      ctx.fillText("“", 98, 314);

      // 4. Quote Body Typography (Noto Serif SC)
      var len = qText.length;
      var fSize = len > 165 ? 36 : (len > 95 ? 42 : 48);
      var lineH = Math.round(fSize * 1.68);
      ctx.font = '500 ' + fSize + 'px "Noto Serif SC", "Songti SC", "PingFang SC", serif';
      ctx.fillStyle = isIvory ? "#1e1a16" : (isGinza ? "#f5ede0" : "#eef4fb");
      var lines = wrapCjkLines(ctx, qText, W - 224, 10);
      var startY = 368;
      lines.forEach(function (ln, idx) {
        ctx.fillText(ln, 112, startY + idx * lineH);
      });

      // 5. Bottom Colophon & Authentic Stamp / Wax Seal Emblem
      ctx.strokeStyle = frameCol;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(112, H - 274);
      ctx.lineTo(W - 112, H - 274);
      ctx.stroke();

      ctx.font = '700 32px "Noto Serif SC", "Songti SC", serif';
      ctx.fillStyle = isIvory ? "#1c1814" : (isGinza ? "#f6e7c8" : "#f2f6fb");
      ctx.fillText((share ? share.book : "") + "   ·   挖矿小企鹅 @goupenguin", 112, H - 210, 525);

      ctx.font = '500 23px "Inter", "PingFang SC", sans-serif';
      ctx.fillStyle = isIvory ? "#6d6255" : (isGinza ? "#b09d84" : "#98acc4");
      var epTxt = currentEpLabel.length > 32 ? currentEpLabel.slice(0, 32) + "…" : currentEpLabel;
      ctx.fillText(epTxt, 112, H - 162, 525);

      ctx.font = '600 20px ui-monospace, Menlo, monospace';
      ctx.fillStyle = accentCol;
      if (share) {
        var source = share.urlFor(currentEpUrl);
        ctx.fillText(source.replace("https://", ""), 112, H - 114, 630);
        share.drawCode(ctx, source, W - 278, H - 248, 4);
      }

      // Authentic Collector Stamp / Wax Medallion at Bottom-Right!
      if (isIvory) {
        // Traditional Vermilion Square Chop Seal「熔」
        var sx = W - 414, sy = H - 238, ss = 82;
        ctx.save();
        ctx.fillStyle = "#a62922";
        ctx.fillRect(sx, sy, ss, ss);
        ctx.strokeStyle = "#f5eee0";
        ctx.lineWidth = 3;
        ctx.strokeRect(sx + 6, sy + 6, ss - 12, ss - 12);
        ctx.fillStyle = "#faf6ee";
        ctx.font = '700 44px "Noto Serif SC", "Songti SC", serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("渊", sx + ss / 2, sy + ss / 2 + 2);
        ctx.restore();
      } else if (isGinza) {
        // Sculpted Glossy Crimson Wax Seal Medallion
        var wx = W - 374, wy = H - 196, wr = 44;
        ctx.save();
        var wg = ctx.createRadialGradient(wx - 12, wy - 14, 6, wx, wy, wr + 6);
        wg.addColorStop(0, "#b82924");
        wg.addColorStop(0.55, "#7e1512");
        wg.addColorStop(1, "#440807");
        ctx.beginPath();
        ctx.arc(wx, wy, wr + 4, 0, Math.PI * 2);
        ctx.fillStyle = wg;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(wx, wy, wr - 7, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255, 212, 188, 0.35)";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "rgba(248, 224, 198, 0.78)";
        ctx.font = '700 28px "Noto Serif SC", serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("渊", wx, wy + 1);
        ctx.restore();
      } else {
        // Minimalist Tokyo Architectural Emblem Seal
        var tx = W - 374, ty = H - 196;
        ctx.save();
        ctx.strokeStyle = "rgba(227, 149, 90, 0.62)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(tx, ty, 38, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#e3955a";
        ctx.font = '600 18px ui-monospace, Menlo, monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("45F", tx, ty - 7);
        ctx.fillStyle = "#b8cde4";
        ctx.font = '500 13px ui-monospace, Menlo, monospace';
        ctx.fillText("TOKYO", tx, ty + 12);
        ctx.restore();
      }
    }

    function openQuoteCard(text) {
      if (!qModal) return;
      qText = (text || "").trim().slice(0, 260);
      if (!qText) return;
      drawQuoteCard();
      qModal.classList.add("open");
      qModal.setAttribute("aria-hidden", "false");
    }
    function closeQuoteCard() {
      if (!qModal) return;
      qModal.classList.remove("open");
      qModal.setAttribute("aria-hidden", "true");
    }
    if (qClose) qClose.addEventListener("click", closeQuoteCard);
    if (qModal) qModal.addEventListener("click", function (e) {
      if (e.target === qModal) closeQuoteCard();
    });
    document.querySelectorAll("[data-qcard-style]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        qStyle = btn.getAttribute("data-qcard-style") || "dark";
        document.querySelectorAll("[data-qcard-style]").forEach(function (b) {
          b.classList.toggle("active", b === btn);
        });
        drawQuoteCard();
      });
    });
    if (qDl) {
      qDl.addEventListener("click", function () {
        if (!qCanvas) return;
        var a = document.createElement("a");
        a.href = qCanvas.toDataURL("image/png");
        a.download = "tokeru-quote-card.png";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      });
    }
    if (qCopy) {
      qCopy.addEventListener("click", function () {
        var str = qText;
        if (share) {
          var info = share.payload(qText, currentEpLabel, currentEpUrl);
          str = info.full + "\n出品：挖矿小企鹅 https://x.com/goupenguin\n" + info.url;
        }
        copyText(str, function () {
          var old = qCopy.textContent;
          qCopy.textContent = "✓ 已复制";
          setTimeout(function () { qCopy.textContent = old; }, 1800);
        });
      });
    }

    // Add quick-clip & card buttons to every blockquote in article
    var articleBody = document.getElementById("articleBody");
    // Living Woven Crimson Silk Bookmark Ribbon (Desktop >= 1120px only!)
    var ribbon = document.getElementById("silkRibbon");
    if (articleBody && ribbon) {
      var updateRibbonLen = function () {
        if (window.innerWidth < 1120) return;
        var docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        var pct = Math.max(0, Math.min(1, (window.scrollY || 0) / docH));
        ribbon.style.height = Math.round(68 + pct * 124) + "px";
      };
      updateRibbonLen();
      window.addEventListener("scroll", updateRibbonLen, { passive: true });
      window.addEventListener("resize", updateRibbonLen);
      ribbon.addEventListener("click", function () {
        ribbon.classList.add("is-pulled");
        setTimeout(function () { ribbon.classList.remove("is-pulled"); }, 320);

        // Take the prose crossing the reading line, skipping controls and hidden panels.
        var line = window.innerHeight * 0.28;
        var best, distance = Infinity;
        articleBody.querySelectorAll(":scope > p").forEach(function (paragraph) {
          var box = paragraph.getBoundingClientRect();
          if (!box.height || !paragraph.textContent.trim()) return;
          var gap = Math.max(box.top - line, line - box.bottom, 0);
          if (gap < distance) { best = paragraph; distance = gap; }
        });
        if (!best) return openNoteModal("", null, ribbon);
        var range = document.createRange();
        range.selectNodeContents(best);
        openNoteModal(best.innerText.trim(), window.ReaderAnchor.capture(range), ribbon);
      });
    }

    if (articleBody) {
      articleBody.querySelectorAll("blockquote").forEach(function (bq) {
        var txt = (bq.textContent || "").trim();
        if (txt.length < 14 || txt.indexOf("汇率说明") !== -1) return;
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "bq-clip-btn";
        btn.textContent = "＋ 摘录金句";
        btn.addEventListener("click", function () {
          openNoteModal(txt, null, btn);
        });
        bq.appendChild(btn);

        var cbtn = document.createElement("button");
        cbtn.type = "button";
        cbtn.className = "bq-clip-btn";
        cbtn.style.marginLeft = "6px";
        cbtn.textContent = "生成分享卡";
        cbtn.addEventListener("click", function () {
          openQuoteCard(txt);
        });
        bq.appendChild(cbtn);
      });

      // Selection actions stay out of sight until the reader chooses text.
      var selNoteBtn = document.getElementById("selPopNote");
      var selCardBtn = document.getElementById("selPopCard");
      var selShareBtn = document.getElementById("selPopShare");
      if (selShareBtn && share) selShareBtn.addEventListener("click", function () {
        hideSelectionPop();
        if (pendingQuote) share.open(pendingQuote, currentEpLabel, currentEpUrl);
      });

      function hideSelectionPop() {
        if (selPop) {
          selPop.classList.remove("visible");
          selPop.setAttribute("aria-hidden", "true");
        }
      }

      function checkSelection() {
        if (!selPop) return;
        var sel = window.getSelection ? window.getSelection() : null;
        if (!sel || sel.isCollapsed || !sel.rangeCount) {
          hideSelectionPop();
          return;
        }
        var txt = sel.toString().trim();
        if (txt.length < 8 || !articleBody.contains(sel.getRangeAt(0).commonAncestorContainer)) {
          hideSelectionPop();
          return;
        }
        pendingQuote = Array.from(txt).slice(0, 600).join("");
        selectionAnchor = window.ReaderAnchor.capture();
        var rect = sel.getRangeAt(0).getBoundingClientRect();
        selPop.classList.add("visible");
        var width = selPop.offsetWidth, height = selPop.offsetHeight;
        var top = rect.top - height - 8;
        if (top < 8) top = Math.min(rect.bottom + 8, window.innerHeight - height - 8);
        var left = Math.min(window.innerWidth - width - 8, rect.left + (rect.width - width) / 2);
        selPop.style.top = Math.max(8, top) + "px";
        selPop.style.left = Math.max(8, left) + "px";
        selPop.setAttribute("aria-hidden", "false");
      }

      document.addEventListener("mouseup", function (e) {
        if (!selPop || !selPop.contains(e.target)) checkSelection();
      });
      document.addEventListener("touchend", function (e) {
        if (!articleBody.contains(e.target)) return;
        setTimeout(checkSelection, 120);
      });
      document.addEventListener("selectionchange", function () {
        if (window.getSelection().isCollapsed) hideSelectionPop();
      });

      if (selPop) {
        selPop.addEventListener("mousedown", function (e) { e.preventDefault(); });
      }
      if (selNoteBtn) {
        selNoteBtn.addEventListener("click", function () {
          hideSelectionPop();
          if (pendingQuote) openNoteModal(pendingQuote, selectionAnchor);
        });
      }
      if (selCardBtn) {
        selCardBtn.addEventListener("click", function () {
          hideSelectionPop();
          if (pendingQuote) openQuoteCard(pendingQuote);
        });
      }
      window.addEventListener("scroll", hideSelectionPop, { passive: true });
    }

    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        var md = buildMarkdown(loadBookmarks());
        copyText(md, function () {
          var old = copyBtn.textContent;
          copyBtn.textContent = "✓ 已复制 Markdown";
          setTimeout(function () { copyBtn.textContent = old; }, 2000);
        });
      });
    }

    if (dlBtn) {
      dlBtn.addEventListener("click", function () {
        var md = buildMarkdown(loadBookmarks());
        var blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "tokeru-reading-notes.md";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        if (!loadBookmarks().length) return;
        if (window.confirm("确定清空所有本地保存的书签与笔记吗？")) {
          saveBookmarks([]);
        }
      });
    }

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !e.isComposing && e.keyCode !== 229) {
        closeDrawer();
        closeNoteModal();
        closeQuoteCard();
      }
    });

    renderDrawer();
  }

  /* =========================================================
   * STATIC FULL-TEXT SEARCH MODAL (search_index.json + Ctrl/Cmd+K)
   * ========================================================= */
  function initSearch() {
    var modal = document.getElementById("searchModal");
    var input = document.getElementById("searchInput");
    var meta = document.getElementById("searchMeta");
    var resultsEl = document.getElementById("searchResults");
    var closeBtn = document.getElementById("searchClose");
    if (!modal || !input) return;

    var dialog = readerDialog(modal, "全文搜索");
    input.setAttribute("aria-label", "搜索本书");
    var indexCache = null;
    var activeIdx = 0;
    var lastHits = [];

    // Match the original text once. Never search inside markup or HTML entities.
    function highlighter(terms) {
      if (!terms.length) return escHtml;
      var pattern = new RegExp(terms.slice().sort(function (a, b) {
        return b.length - a.length;
      }).map(function (term) {
        return term.replace(/[.*+?^$()|[\]{}\\]/g, "\\$&");
      }).join("|"), "gi");
      return function (text) {
        var html = "", start = 0;
        for (var match of text.matchAll(pattern)) {
          html += escHtml(text.slice(start, match.index)) + "<mark>" + escHtml(match[0]) + "</mark>";
          start = match.index + match[0].length;
        }
        return html + escHtml(text.slice(start));
      };
    }

    function makeSnippet(text, terms, highlight) {
      if (!text) return "";
      var low = text.toLowerCase();
      var pos = -1;
      for (var i = 0; i < terms.length; i++) {
        var idx = low.indexOf(terms[i].toLowerCase());
        if (idx !== -1 && (pos === -1 || idx < pos)) pos = idx;
      }
      var start = pos > 40 ? pos - 38 : 0;
      var slice = text.slice(start, start + 150);
      return (start > 0 ? "…" : "") + highlight(slice) + (start + 150 < text.length ? "…" : "");
    }

    var loading = null;
    var querySeq = 0;
    meta.setAttribute("role", "status");
    function ensureIndex() {
      if (!loading) {
        loading = fetch("./search_index.json").then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json();
        }).then(function (data) {
          if (!Array.isArray(data?.entries) || !data.entries.every(function (entry) {
            return entry && ["title", "heading", "text", "url"].every(function (key) {
              return typeof entry[key] === "string";
            });
          })) throw new Error("invalid index");
          indexCache = data.entries;
        }).finally(function () {
          loading = null;
        });
      }
      return loading;
    }

    function showIndexError(error) {
      if (location.protocol === "file:") {
        meta.textContent = "直接打开本地文件时无法读取索引，请从书房网址打开本书。";
      } else if (navigator.onLine === false) {
        meta.textContent = "当前离线，未能读取本书索引。请联网后重试。";
      } else if (/^HTTP \d+$/.test(error.message)) {
        meta.textContent = "暂时无法加载本书索引（" + error.message + "），请稍后重试。";
      } else if (error instanceof TypeError) {
        meta.textContent = "未能连接到书房，请检查网络后重试。";
      } else {
        meta.textContent = "本书索引无法读取，请重新加载。";
      }
      var retry = document.createElement("button");
      retry.type = "button";
      retry.className = "sb-btn";
      retry.textContent = "重新加载";
      retry.addEventListener("click", function () {
        input.focus();
        runQuery();
      });
      resultsEl.replaceChildren(retry);
    }

    async function runQuery() {
      var seq = ++querySeq;
      var q = input.value.trim();
      if (!indexCache) {
        lastHits = [];
        resultsEl.replaceChildren();
        meta.textContent = "正在加载本书索引…";
        try {
          await ensureIndex();
        } catch (error) {
          if (seq === querySeq) showIndexError(error);
          return;
        }
        if (seq !== querySeq) return;
      }
      var entries = indexCache;
      if (!q) {
        lastHits = entries.slice(0, 8);
        meta.textContent = "已索引 " + entries.length + " 个小节 · 试试搜索“赤平制纸”“可转债”“水原一平”“华克山庄”";
        renderHits(lastHits, []);
        return;
      }
      var terms = Array.from(new Set(q.split(/\s+/)));
      var scored = [];
      entries.forEach(function (item) {
        var hayTitle = (item.title + " " + item.heading + " " + (item.badge || "")).toLowerCase();
        var hayText = (item.text || "").toLowerCase();
        var score = 0;
        var matchedAll = true;
        for (var i = 0; i < terms.length; i++) {
          var t = terms[i].toLowerCase();
          var inTitle = hayTitle.indexOf(t) !== -1;
          var inText = hayText.indexOf(t) !== -1;
          if (!inTitle && !inText) {
            matchedAll = false;
            break;
          }
          if (inTitle) score += 8;
          if (inText) score += 3;
        }
        if (matchedAll && score > 0) scored.push({ item: item, score: score });
      });
      scored.sort(function (a, b) { return b.score - a.score; });
      lastHits = scored.slice(0, 24).map(function (x) { return x.item; });
      activeIdx = 0;
      meta.textContent = "找到 " + scored.length + " 处相关匹配" + (scored.length > 24 ? "（展示前 24 条）" : "");
      renderHits(lastHits, terms);
    }

    function visitHit(item, terms) {
      closeModal();
      if (!item) return;
      var snippet = (item.text || "").toLowerCase();
      var first = terms.filter(function(t) {return snippet.includes(t.toLowerCase());})
        .sort(function(a,b) {return snippet.indexOf(a.toLowerCase()) - snippet.indexOf(b.toLowerCase());})[0];
      window.DeepReadJourney.open(item.url, first || (terms.length && item.url.includes("#") ? terms[0] : ""));
    }

    function renderHits(list, terms) {
      activeIdx = 0;
      resultsEl.scrollTop = 0;
      if (!list.length) {
        resultsEl.innerHTML = '<div style="padding:28px;text-align:center;color:var(--muted);font-size:14px;">没有找到匹配内容，换个关键词试试。</div>';
        return;
      }
      var highlight = highlighter(terms);
      var html = "";
      list.forEach(function (it, idx) {
        html +=
          '<a class="search-item' + (idx === activeIdx ? " active" : "") + '" href="' + escHtml(it.url) + '" data-sidx="' + idx + '">' +
          '  <div class="search-item-top">' +
          '    <span class="search-badge">' + escHtml(it.badge) + "</span>" +
          '    <span class="search-item-title">' + highlight(it.title) + "</span>" +
          "  </div>" +
          '  <div class="search-item-sub">' + escHtml(it.volume) + " · " + highlight(it.heading) + "</div>" +
          '  <div class="search-item-snip">' + makeSnippet(it.text, terms, highlight) + "</div>" +
          "</a>";
      });
      resultsEl.innerHTML = html;
      resultsEl.querySelectorAll(".search-item").forEach(function (a, idx) {
        a.addEventListener("focus", function () {
          activeIdx = idx;
          syncActive();
        });
        a.addEventListener("click", function (e) {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          visitHit(list[idx], terms);
        });
      });
    }

    function openModal(event) {
      dialog.open(input, event && event.currentTarget);
      input.select();
      runQuery();
    }

    function closeModal() {
      ++querySeq;
      dialog.close();
    }

    document.querySelectorAll("[data-open-search]").forEach(function (btn) {
      btn.addEventListener("click", openModal);
    });
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeModal();
    });
    input.addEventListener("input", runQuery);

    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (modal.classList.contains("open")) closeModal();
        else if (!document.querySelector('dialog[open], [aria-modal="true"][aria-hidden="false"]')) openModal();
        return;
      }
      if (!modal.classList.contains("open") || e.isComposing || e.keyCode === 229) return;
      if (e.key === "Escape") {
        e.preventDefault(); // A search field's native Escape would clear the query after closing.
        closeModal();
      } else if (e.target !== input) {
        return; // Tabbed links, the close button and retry use their native Enter action.
      } else if (e.key === "ArrowDown" && lastHits.length) {
        e.preventDefault();
        activeIdx = (activeIdx + 1) % lastHits.length;
        syncActive(true);
      } else if (e.key === "ArrowUp" && lastHits.length) {
        e.preventDefault();
        activeIdx = (activeIdx - 1 + lastHits.length) % lastHits.length;
        syncActive(true);
      } else if (e.key === "Enter" && lastHits[activeIdx]) {
        e.preventDefault();
        visitHit(lastHits[activeIdx], input.value.trim().split(/\s+/).filter(Boolean));
      }
    });

    function syncActive(reveal) {
      resultsEl.querySelectorAll(".search-item").forEach(function (el, idx) {
        el.classList.toggle("active", idx === activeIdx);
        if (reveal && idx === activeIdx) el.scrollIntoView({ block: "nearest" });
      });
    }
  }

  /* =========================================================
   * WAR ROOM DASHBOARD (docs/dashboard.html)
   * ========================================================= */
  function initDashboard() {
    var root = document.getElementById("dashboard-app");
    if (!root) return;

    var chars = [
      {
        id: "mototaka", name: "井川意高", short: "井川意高", role: "核心当事人 · 大王制纸前会长",
        x: 340, y: 215, r: 34, color: "#b33a2b",
        money: "累计拆借 106.8 亿日元（=1.335 亿美元=9.08 亿人民币）；起诉 55.3 亿日元（=6912.5 万美元=4.70 亿人民币）",
        turn: "东大法学部毕业，亲手带队打赢 900 亿赤字翻身仗；却在 16 个月内把 7 家子公司拖进澳门与新加坡牌桌，获实刑 4 年，出狱后华克山庄 30 天燃尽执念，最终转战自媒体。",
        relations: "井川髙雄（父子高压）、佐光正义（权力反噬）、澳门叠码仔 K 氏（信贷通道）、堀江贵文（长野狱友）",
        eps: [
          { label: "EP 01 · 新加坡 48 小时", url: "ep01.html" },
          { label: "EP 07 · 106.8 亿账本", url: "ep07.html" },
          { label: "EP 14 · 华克山庄 30 天", url: "ep14.html" },
          { label: "EP 22 · 自媒体下半场", url: "ep22.html" }
        ]
      },
      {
        id: "takao", name: "井川髙雄", short: "井川髙雄", role: "父亲 · 创业二代掌门",
        x: 170, y: 92, r: 26, color: "#b45309",
        money: "家族抵股还债约 29 亿日元（=3625 万美元=2.47 亿人民币），另筹措现金合计偿还 47.5 亿日元",
        turn: "大王制纸长期最高实权者。铁腕家风塑造了儿子的高压紧绷，也留下“家族一声令下、内控形同虚设”的公司文化；事发后被迫让出三代经营权。",
        relations: "井川意高（父子）、井川俊高（兄弟派系）、北越纪州制纸（股权出售对手方）",
        eps: [
          { label: "EP 03 · 爱媛铁腕家风", url: "ep03.html" },
          { label: "EP 04 · 翻身仗与接班", url: "ep04.html" },
          { label: "EP 15 · 股权裂变", url: "ep15.html" }
        ]
      },
      {
        id: "toshitaka", name: "井川俊高", short: "井川俊高", role: "叔父 · 大王制纸前社长",
        x: 110, y: 230, r: 24, color: "#9a3412",
        money: "家族派系持股分散，为北越收购超 20% 股份打开缺口",
        turn: "与兄长髙雄围绕经营权和接班人长期存在分歧。家族内部裂痕让外部资本和职业经理人各自找到借力点，彻底改写公司归属。",
        relations: "井川髙雄（兄弟博弈）、井川意高（叔侄）、佐光正义（管理层改组）",
        eps: [
          { label: "EP 03 · 家族权力格局", url: "ep03.html" },
          { label: "EP 15 · 十年商战序幕", url: "ep15.html" },
          { label: "EP 16 · 可转债攻防", url: "ep16.html" }
        ]
      },
      {
        id: "sako", name: "佐光正义", short: "佐光正义", role: "继任社长 · 职业经理人派",
        x: 525, y: 100, r: 26, color: "#15803d",
        money: "主导发行 300 亿日元（=3.75 亿美元=25.5 亿人民币）可转债，精准击穿北越 20% 红线",
        turn: "井川辞职后接手残局，一方面配合调查切割创始家族，另一方面在资本市场上与北越打响十年攻防战，把大王制纸彻底改造成无实控家族的现代上市公司。",
        relations: "井川意高（继任与切割）、北越纪州制纸（商战死敌）",
        eps: [
          { label: "EP 08 · 内控重建", url: "ep08.html" },
          { label: "EP 15 · 去家族化路线", url: "ep15.html" },
          { label: "EP 16 · 300 亿可转债", url: "ep16.html" },
          { label: "EP 17 · 股权清洗终局", url: "ep17.html" }
        ]
      },
      {
        id: "hokuetsu", name: "北越纪州制纸", short: "北越纪州", role: "战略股东 · 十年商战对手",
        x: 585, y: 240, r: 26, color: "#1d4ed8",
        money: "斥资承接井川家族股份一度持股超 21%，受 300 亿可转债稀释后跌穿 20% 权益法红线",
        turn: "本想借井川丑闻抄底大王制纸、推动日本制纸业大合并，却遭遇管理层强硬反击，在股东大会与金融工程博弈中陷入长达十年的股权僵局。",
        relations: "井川髙雄（受让家族股）、佐光正义（可转债稀释博弈）",
        eps: [
          { label: "EP 15 · 门口的野蛮人", url: "ep15.html" },
          { label: "EP 16 · 20% 权益法红线", url: "ep16.html" },
          { label: "EP 17 · 十年僵局收尾", url: "ep17.html" }
        ]
      },
      {
        id: "junket_k", name: "澳门叠码仔 K 氏", short: "叠码仔 K 氏", role: "贵宾厅中介 · 信用放水推手",
        x: 180, y: 365, r: 24, color: "#7e22ce",
        money: "单次电话即可调度数亿日元级泥码授信，让筹码彻底脱离银行卡痛感",
        turn: "以顶级私人服务和无上限信用授信将井川引入澳门贵宾厅核心圈，把赌局从“带多少玩多少”改写为“先赊筹码、回东京再填窟窿”的无底洞。",
        relations: "井川意高（贵宾厅信用绑架）",
        eps: [
          { label: "EP 02 · 澳门叠码与魔法时刻", url: "ep02.html" },
          { label: "EP 06 · 阈值爬升", url: "ep06.html" },
          { label: "EP 07 · 跨境填洞", url: "ep07.html" }
        ]
      },
      {
        id: "horie", name: "堀江贵文", short: "堀江贵文", role: "长野狱友 · 互联网风云人物",
        x: 345, y: 390, r: 23, color: "#0f766e",
        money: "因活力门事件入狱，与井川同处长野刑务所，出狱后共同成为日本自媒体顶流话题人物",
        turn: "在铁窗里与井川意高近距离交流，成为观察日本检方特搜制度、监狱改造日常与前商业精英重返舆论场的关键见证者。",
        relations: "井川意高（长野刑务所狱友与出狱对谈）",
        eps: [
          { label: "EP 10 · 庭审与入狱", url: "ep10.html" },
          { label: "EP 11 · 长野刑务所日常", url: "ep11.html" },
          { label: "EP 21 · 出狱后的舆论场", url: "ep21.html" }
        ]
      },
      {
        id: "mizuhara", name: "水原一平", short: "水原一平", role: "跨时代对照 · 大谷翔平前翻译",
        x: 520, y: 372, r: 24, color: "#be123c",
        money: "挪用约 1,700 万美元（按全书基准折算约 13.6 亿日元 / 1.156 亿人民币），判处联邦监禁 57 个月",
        turn: "2024 年爆发的跨国镜像案：同样依托单一信任黑箱与庄家赊账信用，在体育博彩中越陷越深，印证失控机制跨越国界与阶层。",
        relations: "井川意高（跨时代心理学与风控镜像对照）",
        eps: [
          { label: "EP 19 · 全球精英失控图谱", url: "ep19.html" },
          { label: "EP 20 · 四大爆仓案对照", url: "ep20.html" }
        ]
      }
    ];

    var edges = [
      { from: "mototaka", to: "takao", label: "父子/接班" },
      { from: "mototaka", to: "toshitaka", label: "叔侄/派系" },
      { from: "takao", to: "toshitaka", label: "家族裂痕" },
      { from: "mototaka", to: "sako", label: "辞职/去家族化" },
      { from: "sako", to: "hokuetsu", label: "300亿可转债攻防" },
      { from: "takao", to: "hokuetsu", label: "家族股权转让" },
      { from: "mototaka", to: "junket_k", label: "贵宾厅赊账信贷" },
      { from: "mototaka", to: "horie", label: "长野狱友" },
      { from: "mototaka", to: "mizuhara", label: "跨时代对照" }
    ];

    var selectedChar = "mototaka";
    var svgWrap = document.getElementById("warNetworkSvgWrap");
    var pillsWrap = document.getElementById("warNetworkPills");
    var dossierEl = document.getElementById("warCharDossier");

    function renderNetwork() {
      var byId = {};
      chars.forEach(function (c) { byId[c.id] = c; });

      var svgParts = ['<svg viewBox="0 0 680 450" role="img" aria-label="大王制纸案 8 位核心人物与机构关系图谱">'];
      edges.forEach(function (e) {
        var a = byId[e.from], b = byId[e.to];
        var active = e.from === selectedChar || e.to === selectedChar;
        var cls = "net-edge" + (active ? " active" : " dim");
        var mx = (a.x + b.x) / 2;
        var my = (a.y + b.y) / 2 - 6;
        svgParts.push('<line class="' + cls + '" x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"></line>');
        if (active) {
          svgParts.push('<text class="net-edge-lbl" x="' + mx + '" y="' + my + '">' + escHtml(e.label) + "</text>");
        }
      });

      chars.forEach(function (c) {
        var sel = c.id === selectedChar;
        svgParts.push(
          '<g class="net-node' + (sel ? " selected" : "") + '" data-char="' + c.id + '" tabindex="0" role="button" aria-label="查看' + escHtml(c.name) + '">' +
          '  <circle cx="' + c.x + '" cy="' + c.y + '" r="' + c.r + '" fill="' + c.color + '" stroke="' + (sel ? "#fbbf24" : "#ffffff") + '" stroke-width="' + (sel ? 3.5 : 2) + '"></circle>' +
          '  <text x="' + c.x + '" y="' + (c.y + 4) + '" fill="#ffffff">' + escHtml(c.short) + "</text>" +
          "</g>"
        );
      });
      svgParts.push("</svg>");
      svgWrap.innerHTML = svgParts.join("");

      pillsWrap.innerHTML = chars.map(function (c) {
        return '<button type="button" class="sb-btn' + (c.id === selectedChar ? " active" : "") + '" data-char="' + c.id + '">' + escHtml(c.name) + "</button>";
      }).join("");

      root.querySelectorAll("[data-char]").forEach(function (el) {
        el.addEventListener("click", function () {
          selectedChar = el.getAttribute("data-char");
          renderNetwork();
        });
      });

      var cur = byId[selectedChar];
      dossierEl.innerHTML =
        '<div class="dossier-head">' +
        '  <h3 class="dossier-name">' + escHtml(cur.name) + "</h3>" +
        '  <span class="dossier-role">' + escHtml(cur.role) + "</span>" +
        "</div>" +
        '<div class="dossier-block"><div class="dossier-block-k">关键资金与数据档案</div>' + escHtml(cur.money) + "</div>" +
        '<div class="dossier-block"><div class="dossier-block-k">命运转折与关键作用</div>' + escHtml(cur.turn) + "</div>" +
        '<div class="dossier-block"><div class="dossier-block-k">核心关系网</div>' + escHtml(cur.relations) + "</div>" +
        '<div class="dossier-block-k" style="margin-top:14px;">直达主要出场集数</div>' +
        '<div class="dossier-eps">' +
        cur.eps.map(function (ep) {
          return '<a class="ep-jump-chip" href="' + escHtml(ep.url) + '">' + escHtml(ep.label) + " →</a>";
        }).join("") +
        "</div>";
    }

    /* Module 2: 2010-2026 Timeline */
    var timelineData = [
      { date: "2010.05", cat: "casino", catLabel: "🎰 牌桌赌局", title: "澳门与新加坡贵宾厅首笔子公司资金入场", desc: "2010 年 5 月 12 日，首笔违规拆借落地。叠码授信叠加连赢“魔法时刻”，让筹码迅速脱离现金痛感。", money: "首阶段单笔突破数亿日元", ep: "ep01.html", epLbl: "EP 01" },
      { date: "2010.10", cat: "casino", catLabel: "🎰 牌桌赌局", title: "新加坡金沙 48 小时百亿豪赌", desc: "一度把筹码堆上 20 亿日元（=2500 万美元=1.70 亿人民币）峰值，随即大幅回撤，大脑参照点彻底锁死在最高点。", money: "峰值 20 亿日元（=2500 万美元=1.70 亿人民币）", ep: "ep01.html", epLbl: "EP 01" },
      { date: "2011.03", cat: "casino", catLabel: "🎰 牌桌赌局", title: "震后抽血提速：向 7 家子公司密集打电话调款", desc: "仅凭会长口头指令，26 次无担保汇款穿过公司财务，部分经由家族关联公司“爱璐儿商工”迂回划转。", money: "累计滑向 106.8 亿日元（=1.335 亿美元=9.08 亿人民币）", ep: "ep07.html", epLbl: "EP 07" },
      { date: "2011.09.07", cat: "justice", catLabel: "⚖️ 司法铁窗", title: "北海道赤平制纸出纳异常，全案引爆", desc: "9 月 6 日最后一笔汇款落地次日，赤平制纸财务汇报异常，大王制纸高层紧急成立特别调查委员会。", money: "未还残高 59.3 亿日元（=7412.5 万美元=5.04 亿人民币）", ep: "ep08.html", epLbl: "EP 08" },
      { date: "2011.09.16", cat: "corporate", catLabel: "🏛️ 股权商战", title: "井川意高辞去会长职务，佐光正义接掌局势", desc: "辞任后公司启动全面自查，并由职业经理人团队主导“去家族化”治理改革。", money: "调查核定未还本金 59.3 亿日元（=7412.5 万美元=5.04 亿人民币）", ep: "ep09.html", epLbl: "EP 09" },
      { date: "2011.11.22", cat: "justice", catLabel: "⚖️ 司法铁窗", title: "东京地检特搜部正式逮捕并提起公诉", desc: "以违反《公司法》（特别背任罪）正式起诉，成为当年震动东京资本市场的最大企业丑闻。", money: "起诉额 55.3 亿日元（=6912.5 万美元=4.70 亿人民币）", ep: "ep09.html", epLbl: "EP 09" },
      { date: "2012.06", cat: "corporate", catLabel: "🏛️ 股权商战", title: "北越纪州制纸大举接盘井川家族持股", desc: "井川家族为清偿债务与套现出让股份，北越持股突破 20% 成为大王制纸第一大股东，引发十年控制权大战。", money: "持股跃升至约 21%（跨过权益法门槛）", ep: "ep15.html", epLbl: "EP 15" },
      { date: "2012.10", cat: "justice", catLabel: "⚖️ 司法铁窗", title: "东京地方法院一审判处实刑 4 年", desc: "次年二审及最高裁维持原判，井川意高于 2013 年进入长野刑务所服刑，与堀江贵文成为狱友。", money: "最终实刑 4 年（未获缓刑）", ep: "ep10.html", epLbl: "EP 10" },
      { date: "2013.11", cat: "media", catLabel: "📱 自媒体与对照", title: "自传《熔ける》出版大卖，引发社会热议", desc: "入狱前夕出版的赤裸自白迅速成为畅销书，把贵宾厅赌局细节与精英失控心理第一次摊在公众眼前。", money: "累计发行数十万册", ep: "ep11.html", epLbl: "EP 11" },
      { date: "2015.09", cat: "corporate", catLabel: "🏛️ 股权商战", title: "大王制纸祭出 300 亿日元可转债稀释防线", desc: "若全部按初始价格转股，潜在新增股份约为原有股份的 14.20%。", money: "发债规模 300 亿日元（=3.75 亿美元=25.5 亿人民币）", ep: "ep16.html", epLbl: "EP 16" },
      { date: "2016.12", cat: "justice", catLabel: "⚖️ 司法铁窗", title: "假释出狱，结束三年多铁窗生活", desc: "离开长野刑务所时立下远离牌桌的誓言，却很快直面“冷热共情鸿沟”的残酷考验。", money: "服刑约 3 年 2 个月", ep: "ep13.html", epLbl: "EP 13" },
      { date: "2017–2018", cat: "casino", catLabel: "🎰 牌桌赌局", title: "首尔华克山庄 30 天复赌：3000 万 → 9 亿 → 归零", desc: "出狱后重返牌桌，4 天翻 30 倍站上 9 亿日元巅峰，随后 26 天回吐归零，终于在情绪彻底燃尽后告别赌场。", money: "3000 万日元 → 9 亿日元（=1125 万美元=7650 万人民币）→ 0", ep: "ep14.html", epLbl: "EP 14" },
      { date: "2022.06", cat: "media", catLabel: "📱 自媒体与对照", title: "续篇《熔ける 再び》问世，复盘出狱与复赌", desc: "十年回望，坦白出狱后的二次坠落与家族彻底切割的余波，补齐前后十年的完整脉络。", money: "双册纪实完整拼图", ep: "ep17.html", epLbl: "EP 17" },
      { date: "2023–2024", cat: "media", catLabel: "📱 自媒体与对照", title: "转战 YouTube 与 X，化身百万人气毒舌博主", desc: "以“百亿败家会长”的稀缺经历切入流量经济，高频输出犀利时评，完成从豪门继承人到流量网红的剧烈转身。", money: "多平台订阅与播放破亿级", ep: "ep22.html", epLbl: "EP 22" },
      { date: "2024.03–2025", cat: "media", catLabel: "📱 自媒体与对照", title: "全球镜像：水原一平赌球案与比尔·黄宣判", desc: "大谷翔平前翻译挪用近 1700 万美元获刑 57 个月，Archegos 创始人比尔·黄获刑 18 年，为井川案写下跨国注脚。", money: "水原 1700 万美元 / Archegos 200 亿美元爆仓", ep: "ep20.html", epLbl: "EP 20" },
      { date: "2025–2026", cat: "corporate", catLabel: "🏛️ 股权商战", title: "大王制纸彻底去家族化，普通人护身符沉淀", desc: "大王制纸走出十年股权纠葛；十五年全案留给普通读者的，不是猎奇谈资，而是 6 道可执行的防失控硬规矩。", money: "三代祖业终章与 6 道防线", ep: "ep24.html", epLbl: "EP 24" }
    ];

    var activeCat = "all";
    var tlList = document.getElementById("warTimelineList");
    var tlCount = document.getElementById("warTimelineCount");

    function renderTimeline() {
      var filtered = activeCat === "all"
        ? timelineData
        : timelineData.filter(function (x) { return x.cat === activeCat; });
      tlCount.textContent = "显示 " + filtered.length + " / " + timelineData.length + " 个节点";
      tlList.innerHTML = filtered.map(function (it) {
        return (
          '<div class="tl-item">' +
          '  <div class="tl-top">' +
          '    <span class="tl-date">' + escHtml(it.date) + "</span>" +
          '    <span class="tl-cat">' + escHtml(it.catLabel) + "</span>" +
          "  </div>" +
          '  <h3 class="tl-title">' + escHtml(it.title) + "</h3>" +
          '  <p class="tl-desc">' + escHtml(it.desc) + "</p>" +
          '  <div class="tl-foot">' +
          '    <span class="tl-money">' + escHtml(it.money) + "</span>" +
          '    <a class="read-more" href="' + escHtml(it.ep) + '">前往 ' + escHtml(it.epLbl) + " →</a>" +
          "  </div>" +
          "</div>"
        );
      }).join("");
    }

    root.querySelectorAll("[data-tl-cat]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeCat = btn.getAttribute("data-tl-cat");
        root.querySelectorAll("[data-tl-cat]").forEach(function (b) {
          b.classList.toggle("active", b === btn);
        });
        renderTimeline();
      });
    });

    /* Module 3: 7 Statutory Subsidiaries Fund Flow */
    var flowMount = document.getElementById("warFlowMount");
    var subsFlow = [
      { name: "爱璐儿纸业科技（エリエールペーパーテック）", amt: 27.5, note: "7 家中拆借额最高，单家占比超四分之一。" },
      { name: "大王纸品加工（ダイオーペーパーコンバーティング）", amt: 24.5, note: "井川年轻时亲手打赢的纸尿裤拳头业务，最终沦为最大提款机之一。" },
      { name: "大宫制纸（大宮製紙）", amt: 22.8, note: "前 3 家子公司合计被抽走 74.8 亿日元，占 106.8 亿总额的 70.0%。" },
      { name: "磐城大王制纸（いわき大王製紙）", amt: 22.5, note: "两笔进井川本人账户，一笔汇给他指定的 LVS 账户。经爱璐儿商工的四笔出自上面三家公司。" },
      { name: "爱璐儿特克赛尔（エリエールテクセル）", amt: 5.5, note: "特种纸子公司同样一通电话即放款，内控完全失灵。" },
      { name: "赤平制纸（赤平製紙）", amt: 3.0, note: "2011 年 9 月 7 日最先上报出纳异常，成为全案引爆点。" },
      { name: "富士纸业供应（富士ペーパーサプライ）", amt: 1.0, note: "拆借额最小，但 7 家精确加总恰好为 106.8 亿日元。" }
    ];
    var selFlowIdx = 0;

    function renderFlow() {
      var barsHtml = subsFlow.map(function (s, idx) {
        var pct = (s.amt / 106.8) * 100;
        var w = (s.amt / 27.5) * 100;
        return (
          '<button type="button" class="sb-ledger-item' + (idx === selFlowIdx ? " selected" : "") + '" data-flow-idx="' + idx + '">' +
          '  <div class="sb-ledger-top"><span>' + (idx + 1) + ". " + escHtml(s.name) + '</span><span style="color:var(--accent);">' + fmt(s.amt, 1) + " 亿日元（" + fmt(pct, 1) + "%）</span></div>" +
          '  <div class="sb-track" style="height:8px;margin-bottom:5px;"><div class="sb-fill" style="width:' + w.toFixed(1) + '%;background:' + (idx === 5 ? "var(--amber)" : "var(--accent)") + ';"></div></div>' +
          '  <div style="font-size:12px;color:var(--muted);">' + triFromOku(s.amt) + "</div>" +
          "</button>"
        );
      }).join("");

      var cur = subsFlow[selFlowIdx];
      flowMount.innerHTML =
        '<div class="sb-kpi-grid">' +
        '  <div class="sb-kpi"><div class="sb-kpi-k">① 26 次累计违规拆借</div><div class="sb-kpi-v">106.8 亿日元</div><div class="sb-kpi-sub">=1.335 亿美元=9.08 亿人民币</div></div>' +
        '  <div class="sb-kpi"><div class="sb-kpi-k">② 归还本金</div><div class="sb-kpi-v">47.5 亿日元</div><div class="sb-kpi-sub">=5937.5 万美元=4.04 亿人民币</div></div>' +
        '  <div class="sb-kpi"><div class="sb-kpi-k">③ 事发确认未还残高</div><div class="sb-kpi-v">59.3 亿日元</div><div class="sb-kpi-sub">已还 47.5 亿（含 29 亿抵股）</div></div>' +
        '  <div class="sb-kpi"><div class="sb-kpi-k">④ 特搜部正式起诉额</div><div class="sb-kpi-v">55.3 亿日元</div><div class="sb-kpi-sub">=6912.5 万美元=4.70 亿人民币</div></div>' +
        "</div>" +
        '<div class="sb-ledger-list">' + barsHtml + "</div>" +
        '<div class="sb-note"><strong>' + escHtml(cur.name) + "：</strong>" + triFromOku(cur.amt) + "（占比 " + fmt((cur.amt / 106.8) * 100, 1) + "%）。" + escHtml(cur.note) + "</div>";

      flowMount.querySelectorAll("[data-flow-idx]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          selFlowIdx = Number(btn.getAttribute("data-flow-idx"));
          renderFlow();
        });
      });
    }

    renderNetwork();
    renderTimeline();
    renderFlow();
  }

  /* =========================================================
   * 12 INTERACTIVE READING EXPERIMENTS
   * ========================================================= */

  /* 1. EP01: 筹码脱敏与参照点锁定模拟器 */
  function initEp01(el) {
    el.innerHTML =
      '<div class="sb-btn-row">' +
      '  <button type="button" class="sb-btn active" data-p="20,0">刚赢到 20 亿</button>' +
      '  <button type="button" class="sb-btn" data-p="20,40">回吐四成（剩 12 亿）</button>' +
      '  <button type="button" class="sb-btn" data-p="20,85">跌回本金边缘（剩 3 亿）</button>' +
      "</div>" +
      '<div class="sb-grid">' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>曾摸到的赢钱峰值</span><span class="sb-val" id="ep01PeakLbl">20 亿日元</span></div>' +
      '    <input class="sb-range" id="ep01Peak" type="range" min="2" max="40" step="1" value="20">' +
      "  </div>" +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>从峰值回撤幅度</span><span class="sb-val" id="ep01DropLbl">0%</span></div>' +
      '    <input class="sb-range" id="ep01Drop" type="range" min="0" max="95" step="5" value="0">' +
      "  </div>" +
      "</div>" +
      '<div class="sb-kpi-grid">' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">手里实剩筹码</div><div class="sb-kpi-v" id="ep01Now">-</div><div class="sb-kpi-sub" id="ep01NowFx"></div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">大脑记账的“亏损”</div><div class="sb-kpi-v" id="ep01Loss">-</div><div class="sb-kpi-sub" id="ep01LossFx"></div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">追损加倍冲动</div><div class="sb-kpi-v" id="ep01Urge">-</div><div class="sb-kpi-sub" id="ep01Mult"></div></div>' +
      "</div>" +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>筹码脱敏与“赢回最高点”执念</span><span id="ep01Pct">12%</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep01Bar" style="width:12%"></div></div>' +
      "</div>" +
      '<div class="sb-note" id="ep01Note"></div>';

    var peakIn = el.querySelector("#ep01Peak");
    var dropIn = el.querySelector("#ep01Drop");
    var btns = el.querySelectorAll("[data-p]");

    function render() {
      var peak = Number(peakIn.value);
      var dropPct = Number(dropIn.value);
      var lost = peak * (dropPct / 100);
      var remain = peak - lost;
      var urge = Math.min(99, Math.round(12 + dropPct * 0.85 + Math.min(12, peak * 0.3)));
      var suggestMult = dropPct < 20 ? "1x（正常下注）" : dropPct < 55 ? "2x～4x（试图一把捞回）" : "5x～10x（押上全部信用）";

      el.querySelector("#ep01PeakLbl").textContent = peak + " 亿日元";
      el.querySelector("#ep01DropLbl").textContent = dropPct + "%";
      el.querySelector("#ep01Now").textContent = fmt(remain, 1) + " 亿日元";
      el.querySelector("#ep01NowFx").textContent = triFromOku(remain).replace(/^[^（]+/, "");
      el.querySelector("#ep01Loss").textContent = lost > 0 ? "-" + fmt(lost, 1) + " 亿日元" : "0 亿日元";
      el.querySelector("#ep01LossFx").textContent = lost > 0 ? "参照点已钉死在 " + peak + " 亿" : "尚未产生回撤痛感";
      el.querySelector("#ep01Urge").textContent = urge + " / 100";
      el.querySelector("#ep01Mult").textContent = "典型加注倾向：" + suggestMult;
      el.querySelector("#ep01Pct").textContent = urge + "%";

      var bar = el.querySelector("#ep01Bar");
      bar.style.width = urge + "%";
      bar.style.background = urge < 35 ? "var(--emerald)" : urge < 68 ? "var(--amber)" : "var(--accent)";

      var note = el.querySelector("#ep01Note");
      if (dropPct === 0) {
        note.innerHTML = "<strong>当前状态：</strong>账面停在最高点 " + triFromOku(peak) + "。筹码叠成塑料砖块后，大脑对亿级现金已经开始麻木，但还没有触发追损开关。";
      } else if (dropPct < 50) {
        note.innerHTML = "<strong>参照点漂移：</strong>虽然手里还剩 " + triFromOku(remain) + "，但大脑早把峰值 " + peak + " 亿当成了“本来就属于我的钱”。眼下少掉的 " + fmt(lost, 1) + " 亿被算成实打实的割肉，停手等于认赔。";
      } else {
        note.innerHTML = "<strong>追损红灯：</strong>从 " + peak + " 亿跌到 " + fmt(remain, 1) + " 亿，大脑的疼痛感远高于当年白手起家赚到这笔钱的喜悦。此时最危险的念头出现：“只要再连赢两把回到 " + peak + " 亿，我就彻底收手。”";
      }
    }

    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        var parts = b.getAttribute("data-p").split(",");
        peakIn.value = parts[0];
        dropIn.value = parts[1];
        btns.forEach(function (x) { x.classList.toggle("active", x === b); });
        render();
      });
    });
    peakIn.addEventListener("input", render);
    dropIn.addEventListener("input", render);
    render();
  }

  /* 2. EP02: “魔法时刻”与大数吞噬 500 把实验台 */
  function initEp02(el) {
    el.innerHTML =
      '<div class="sb-btn-row">' +
      '  <button type="button" class="sb-btn primary" data-run="20">连打 20 把</button>' +
      '  <button type="button" class="sb-btn" data-run="100">连打 100 把</button>' +
      '  <button type="button" class="sb-btn" data-run="500">连打 500 把</button>' +
      '  <button type="button" class="sb-btn" id="ep02Reset">重置清零</button>' +
      "</div>" +
      '<div class="sb-canvas-wrap"><canvas class="sb-canvas" id="ep02Canvas"></canvas></div>' +
      '<div class="sb-kpi-grid">' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">累计局数</div><div class="sb-kpi-v" id="ep02Hands">0 把</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">途中最高盈利（魔法时刻）</div><div class="sb-kpi-v" id="ep02Peak">+0 亿日元</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">当前净盈亏（每把 1000 万）</div><div class="sb-kpi-v" id="ep02Now">0 亿日元</div></div>' +
      "</div>" +
      '<div class="sb-note" id="ep02Note">点击上方按钮，按百家乐真实庄家概率（胜 45.86% 扣 5% 水、负 44.62%、和 9.52%，长期庄家优势 1.06%）模拟实战曲线。</div>';

    var canvas = el.querySelector("#ep02Canvas");
    var history = [0];
    var stakeWan = 1000;

    function stepOnce() {
      var r = Math.random();
      var prev = history[history.length - 1];
      if (r < 0.458597) return prev + stakeWan * 0.95;
      if (r < 0.458597 + 0.446247) return prev - stakeWan;
      return prev;
    }

    function draw() {
      var c = prepCanvas(canvas);
      var ctx = c.ctx, w = c.w, h = c.h;
      var col = themeColors();
      var pad = { l: 54, r: 16, t: 16, b: 26 };
      var n = history.length;

      var minV = 0, maxV = 0, peakV = 0, peakIdx = 0;
      for (var i = 0; i < n; i++) {
        var expV = -i * stakeWan * 0.0106;
        if (history[i] > maxV) maxV = history[i];
        if (history[i] < minV) minV = history[i];
        if (expV < minV) minV = expV;
        if (history[i] > peakV) { peakV = history[i]; peakIdx = i; }
      }
      var span = Math.max(4000, maxV - minV);
      maxV += span * 0.12;
      minV -= span * 0.12;

      function sx(idx) { return pad.l + (n <= 1 ? 0 : (idx / (n - 1)) * (w - pad.l - pad.r)); }
      function sy(val) { return pad.t + ((maxV - val) / (maxV - minV)) * (h - pad.t - pad.b); }

      ctx.strokeStyle = col.grid;
      ctx.lineWidth = 1;
      for (var g = 0; g <= 4; g++) {
        var gy = pad.t + (g / 4) * (h - pad.t - pad.b);
        ctx.beginPath(); ctx.moveTo(pad.l, gy); ctx.lineTo(w - pad.r, gy); ctx.stroke();
      }
      var y0 = sy(0);
      ctx.strokeStyle = col.zero;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(pad.l, y0); ctx.lineTo(w - pad.r, y0); ctx.stroke();

      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = col.amber;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(sx(0), sy(0));
      ctx.lineTo(sx(n - 1), sy(-(n - 1) * stakeWan * 0.0106));
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = col.accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (var j = 0; j < n; j++) {
        var px = sx(j), py = sy(history[j]);
        if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      if (peakV > 0) {
        ctx.fillStyle = col.emerald;
        ctx.beginPath();
        ctx.arc(sx(peakIdx), sy(peakV), 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = col.text;
      ctx.font = "11px sans-serif";
      ctx.fillText("0 基准", 6, Math.min(h - 30, Math.max(16, y0 + 4)));
      ctx.fillText("+" + Math.round(maxV / 100) / 100 + "亿", 6, pad.t + 10);
      ctx.fillText(Math.round(minV / 100) / 100 + "亿", 6, h - pad.b);
      ctx.fillText("实线：实际手气  |  虚线：1.06% 抽水理论线", pad.l, h - 7);

      var hands = n - 1;
      var cur = history[n - 1];
      var expLoss = hands * stakeWan * 0.0106;
      el.querySelector("#ep02Hands").textContent = hands + " 把";
      el.querySelector("#ep02Peak").textContent = "+" + fmt(peakV / 10000, 2) + " 亿日元";
      el.querySelector("#ep02Now").textContent = (cur >= 0 ? "+" : "") + fmt(cur / 10000, 2) + " 亿日元";

      if (hands > 0) {
        el.querySelector("#ep02Note").innerHTML =
          "已模拟 <strong>" + hands + " 把</strong>（累计流水 " + fmt((hands * stakeWan) / 10000, 1) + " 亿日元）。" +
          "理论上赌场仅靠 1.06% 抽水就会安静吸走 <strong>" + triFromWan(expLoss) + "</strong>。" +
          (hands <= 40
            ? "前几十把里波动远大于抽水，极容易撞上让人误以为“找到手气规律”的魔法时刻。"
            : "把数一拉长，短期好运的毛刺会被那条斜向下的虚线一点点拖向零线以下。");
      }
    }

    el.querySelectorAll("[data-run]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cnt = Number(btn.getAttribute("data-run"));
        for (var k = 0; k < cnt; k++) history.push(stepOnce());
        if (history.length > 2500) history = history.slice(history.length - 2500);
        draw();
      });
    });
    el.querySelector("#ep02Reset").addEventListener("click", function () {
      history = [0];
      draw();
      el.querySelector("#ep02Note").textContent = "已重置。试着先连打 20 把看短期运气，再连打 500 把看大数规律。";
    });
    redrawCallbacks.push(draw);
    draw();
  }

  /* 3. EP05: 控制错觉小测试（技能盘 vs 随机盘） */
  function initEp05(el) {
    var questions = [
      {
        q: "场景 1（随机盘）：在澳门贵宾厅，发牌荷官允许你亲手把牌角慢慢掰开“咪牌”。你觉得亲手咪牌 vs 荷官直接翻牌，哪边赢面更大？",
        opts: [
          { t: "亲手咪牌感觉能“把好牌吹出来”，胜率至少多一成", score: 2, fb: "这是典型的控制错觉：牌从牌靴滑出的那一毫秒，点数已经锁死。慢动作仪式感只改变心跳，不改变 1% 的概率。" },
          { t: "理智知道概率一样，但真坐上桌还是想自己动手才踏实", score: 1, fb: "绝大多数高智商赢家都卡在这一档：脑子懂概率，身体却把“参与动作”误认成“施加影响”。" },
          { t: "完全一样，谁翻都是既定结果", score: 0, fb: "你守住了第一道清醒边界：没有把动作参与当成因果控制。" }
        ]
      },
      {
        q: "场景 2（技能盘迁移）：你刚靠精细算账和谈判打赢一场 900 亿赤字翻身仗。晚上走进赌场，桌上连开 6 把“庄”。此时你更偏向？",
        opts: [
          { t: "“我直觉准，这波明显要断龙”，直接重注反买闲", score: 2, fb: "商战里靠经验识破对手确实管用，但每副新牌没有记忆。把技能盘的自信平移到随机盘，正是成功者最容易中招的盲点。" },
          { t: "看看大路单走势，小注试探顺着押一把", score: 1, fb: "路单纸是赌场最精明的心理道具：它把纯随机序列画成看似有规律的红蓝图谱，诱惑你去“找趋势”。" },
          { t: "前面 6 把不影响第 7 把概率，不看路单也不加注", score: 0, fb: "清醒判断：能把“有反馈的商业能力”和“无记忆的随机事件”严格分开。" }
        ]
      },
      {
        q: "场景 3（运气归因）：同样投入 1000 万，你连续两晚赢了 3 亿。回酒店路上，你心里冒出的第一句话更接近？",
        opts: [
          { t: "“我摸到这套节奏了，比普通赌客冷静得多”", score: 2, fb: "心理学把这叫做“结果偏见”：把小概率好运错记到个人能力账上，接下来往往就是加码失控的前奏。" },
          { t: "“运气占大头，但我止盈点抓得也不错”", score: 1, fb: "半清醒状态最容易埋下隐患——只要有一半功劳归给自己，下次连输时就想证明自己没看走眼。" },
          { t: "“纯属落在正态分布右侧的运气，今天不走明天就得还回去”", score: 0, fb: "极佳的概率自觉：你把短期结果和决策质量彻底剥离了。" }
        ]
      }
    ];
    var answers = [null, null, null];

    function render() {
      var answered = answers.filter(function (x) { return x !== null; }).length;
      var html = "";
      questions.forEach(function (item, qi) {
        html += '<div class="sb-box" style="margin-bottom:10px;">';
        html += '<div style="font-weight:700;font-size:14px;margin-bottom:8px;">' + item.q + "</div>";
        html += '<div class="sb-quiz-opts">';
        item.opts.forEach(function (op, oi) {
          var picked = answers[qi] === oi;
          html += '<button type="button" class="sb-quiz-opt' + (picked ? " picked" : "") + '" data-q="' + qi + '" data-o="' + oi + '">' + op.t + "</button>";
        });
        html += "</div>";
        if (answers[qi] !== null) {
          html += '<div class="sb-note" style="margin-top:6px;">' + item.opts[answers[qi]].fb + "</div>";
        }
        html += "</div>";
      });

      if (answered === questions.length) {
        var total = answers.reduce(function (acc, oi, qi) { return acc + questions[qi].opts[oi].score; }, 0);
        var verdict = total <= 1
          ? "🟢 <strong>边界清醒型（" + total + "/6 分）：</strong>你能把现实世界里的专业能力与牌桌随机性切开，不易被仪式感和连胜冲昏头。"
          : total <= 3
            ? "🟡 <strong>半清醒易滑坡型（" + total + "/6 分）：</strong>平时很懂概率，但一旦进入真实情绪场或刚刚大胜过，身体依然容易被“掌控感”牵着走。"
            : "🔴 <strong>高危“技能迁移”型（" + total + "/6 分）：</strong>现实中越习惯靠自己扭转局势的人，越容易在纯随机游戏里产生强烈控制错觉——这正是井川意高跌落的心理起点。";
        html += '<div class="sb-note" style="border-left-color:var(--accent);">' + verdict +
          ' <button type="button" class="sb-btn" id="ep05Retry" style="margin-left:10px;">重测一次</button></div>';
      } else {
        html += '<div class="sb-note">已完成 ' + answered + " / " + questions.length + " 题：选完 3 题即时生成心理画像。</div>";
      }

      el.innerHTML = html;
      el.querySelectorAll("[data-q]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          answers[Number(btn.getAttribute("data-q"))] = Number(btn.getAttribute("data-o"));
          render();
        });
      });
      var retry = el.querySelector("#ep05Retry");
      if (retry) retry.addEventListener("click", function () { answers = [null, null, null]; render(); });
    }
    render();
  }

  /* 4. EP06: 多巴胺阈值爬升与“想要/喜欢”剪刀差演示器 */
  function initEp06(el) {
    el.innerHTML =
      '<div class="sb-grid">' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>累计下注总流水</span><span class="sb-val" id="ep06VolLbl">1 亿日元</span></div>' +
      '    <input class="sb-range" id="ep06Vol" type="range" min="1" max="100" step="1" value="1">' +
      "  </div>" +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>大额刺激/连赢轮次</span><span class="sb-val" id="ep06StreakLbl">2 次</span></div>' +
      '    <input class="sb-range" id="ep06Streak" type="range" min="1" max="30" step="1" value="2">' +
      "  </div>" +
      "</div>" +
      '<div class="sb-kpi-grid">' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">重现首次心跳所需单把筹码</div><div class="sb-kpi-v" id="ep06Need">-</div><div class="sb-kpi-sub" id="ep06NeedFx"></div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">“想要”冲动 vs “喜欢”实感剪刀差</div><div class="sb-kpi-v" id="ep06Gap">-</div><div class="sb-kpi-sub">差值越大，越停不下来</div></div>' +
      "</div>" +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>🔥 “想要”（追逐下注的渴求强度）</span><span id="ep06WantLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep06WantBar"></div></div>' +
      "</div>" +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>🙂 “喜欢”（赢钱瞬间的真实愉悦）</span><span id="ep06LikeLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep06LikeBar"></div></div>' +
      "</div>" +
      '<div class="sb-note" id="ep06Note"></div>';

    var volIn = el.querySelector("#ep06Vol");
    var stIn = el.querySelector("#ep06Streak");

    function render() {
      var vol = Number(volIn.value);
      var st = Number(stIn.value);
      var needWan = Math.round(10 * Math.pow(1.22, st) * (1 + vol * 0.28));
      var cappedWan = Math.min(20000, needWan);
      var want = Math.min(98, Math.round(35 + st * 1.9 + vol * 0.25));
      var like = Math.max(12, Math.round(86 - st * 2.1 - vol * 0.35));
      var gap = Math.max(0, want - like);

      el.querySelector("#ep06VolLbl").textContent = vol + " 亿日元";
      el.querySelector("#ep06StreakLbl").textContent = st + " 次";
      el.querySelector("#ep06Need").textContent = cappedWan >= 10000 ? fmt(cappedWan / 10000, 2) + " 亿日元 / 把" : cappedWan + " 万日元 / 把";
      el.querySelector("#ep06NeedFx").textContent = triFromWan(cappedWan).replace(/^[^（]+/, "");
      el.querySelector("#ep06Gap").textContent = gap + " 点剪刀差";

      el.querySelector("#ep06WantLbl").textContent = want + "%";
      el.querySelector("#ep06LikeLbl").textContent = like + "%";
      var wb = el.querySelector("#ep06WantBar");
      var lb = el.querySelector("#ep06LikeBar");
      wb.style.width = want + "%"; wb.style.background = "var(--accent)";
      lb.style.width = like + "%"; lb.style.background = "var(--emerald)";

      el.querySelector("#ep06Note").innerHTML =
        gap < 20
          ? "<strong>早期蜜月期：</strong>小额筹码还能换来真切的兴奋，大脑里的“想要”和“喜欢”基本同步。"
          : "<strong>神经耐受与脱钩：</strong>同样是一把 100 万，已经激不起任何波澜。单把胃口被迫推到 <strong>" +
            (cappedWan >= 10000 ? fmt(cappedWan / 10000, 2) + " 亿日元" : cappedWan + " 万日元") +
            "</strong>——嘴上说不觉得快乐了，身体却比任何时候都更“想要”再押一把。";
    }
    volIn.addEventListener("input", render);
    stIn.addEventListener("input", render);
    render();
  }

  /* 5. EP07: 7 家公司的借款账本 */
  function initEp07(el) {
    var data = document.getElementById("daioLedger");
    if (!data) return;
    // Appendix 3. Keep principal flows in integer millions of yen, excluding
    // interest. Company IDs follow this book's display order, not the PDF rows.
    var rows = JSON.parse(data.dataset.rows);
    var names = ["爱璐儿纸业科技", "大王纸品加工", "大宫制纸", "磐城大王制纸", "爱璐儿特克赛尔", "赤平制纸", "富士纸业供应"];
    var paths = {direct:"井川本人账户", via:"经爱璐儿商工", lvs:"LVS 名义账户", cash:"现金归还", stock:"购股款抵偿"};
    var months = Array.from({length:17}, function (_, i) {
      return new Date(Date.UTC(2010, 4 + i, 1)).toISOString().slice(0, 7);
    });
    var selected = 0;
    el.innerHTML =
      '<div class="sb-box" style="margin-bottom:12px;">' +
      '  <label for="ep07Time" class="sb-label"><span>借款与归还 · 按月查账</span><span class="sb-val" id="ep07DateLbl"></span></label>' +
      '  <input class="sb-range" id="ep07Time" type="range" min="0" max="16" step="1" value="16">' +
      '  <div id="ep07LedgerVal" aria-live="polite"></div></div>' +
      '<div class="sb-btn-row" id="ep07Filters"></div>' +
      '<div class="sb-ledger-list" id="ep07List"></div>' +
      '<div class="sb-note" id="ep07Note"></div>' +
      '<details id="ep07Lines"><summary></summary><div id="ep07Events" tabindex="0" role="region" aria-label="放款与还本流水"></div></details>' +
      '<div class="sb-kpi-grid">' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">全期累计放款</div><div class="sb-kpi-v">106.8 亿日元</div><div class="sb-kpi-sub">=1.335 亿美元=9.08 亿人民币</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">其中经爱璐儿商工</div><div class="sb-kpi-v">22.5 亿日元</div><div class="sb-kpi-sub">=2812.5 万美元=1.91 亿人民币</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">全期归还本金</div><div class="sb-kpi-v">47.5 亿日元</div><div class="sb-kpi-sub">=5937.5 万美元=4.04 亿人民币</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">期末未还本金</div><div class="sb-kpi-v">59.3 亿日元</div><div class="sb-kpi-sub">=7412.5 万美元=5.04 亿人民币</div></div>' +
      '</div><div class="sb-note">本金不含利息。1 美元 = 80 日元 = 6.8 人民币。<a href="#daio-loans">核对调查报告原表 ↑</a></div>';
    var timeIn = el.querySelector("#ep07Time");
    var filters = el.querySelector("#ep07Filters");
    var list = el.querySelector("#ep07List");
    var lines = el.querySelector("#ep07Lines");
    var events = el.querySelector("#ep07Events");
    filters.innerHTML = ["全部 7 家"].concat(names).map(function (name, i) {
      return '<button type="button" class="sb-btn" data-f="' + (i ? "s" + i : "all") +
        '" aria-label="' + name + '">' + (i ? "#" + i : name) + '</button>';
    }).join("");
    list.innerHTML = names.map(function (name, i) {
      return '<button type="button" class="sb-ledger-item" data-sub="s' + (i + 1) + '">' +
        '<span class="sb-ledger-top"><span>' + (i + 1) + '. ' + name + '</span><span></span></span>' +
        '<span class="sb-track" style="display:block;height:6px;margin-bottom:5px"><span class="sb-fill" style="display:block;background:var(--accent)"></span></span>' +
        '<span class="sb-kpi-sub"></span></button>';
    }).join("");
    function money(millions) {
      // Repayments such as 643 and 207 million require two decimal places.
      return triFromOku(millions / 100).replace(/^[\d.,]+/, String(millions / 100));
    }
    function render() {
      var month = months[Number(timeIn.value)];
      var until = rows.filter(function (row) { return row[0].slice(0, 7) <= month; });
      var focus = until.filter(function (row) { return !selected || row[1] === selected; });
      var lent = focus.filter(function (row) {return row[2] > 0;});
      var total = lent.reduce(function (sum, r) {return sum + r[2];}, 0);
      var balance = focus.reduce(function (sum, r) {return sum + r[2];}, 0);
      timeIn.setAttribute("aria-valuetext", "截至 " + month);
      el.querySelector("#ep07DateLbl").textContent = "截至 " + month.replace("-", ".");
      el.querySelector("#ep07LedgerVal").textContent = (names[selected - 1] || "全部公司") +
        " · 累计 " + lent.length + " 笔，放款 " + (total / 100) + " 亿，已还 " +
        ((total - balance) / 100) + " 亿，未还 " + (balance / 100) + " 亿日元";
      Array.from(filters.children).forEach(function (b, i) {
        b.classList.toggle("active", i === selected);
        b.setAttribute("aria-pressed", String(i === selected));
      });
      Array.from(list.children).forEach(function (b, i) {
        var entries = until.filter(function (row) { return row[1] === i + 1 && row[2] > 0; });
        var amount = entries.reduce(function (sum, r) {return sum + r[2];}, 0);
        var via = entries.reduce(function (sum, r) {return sum + (r[3] === "via" ? r[2] : 0);}, 0);
        b.dataset.amount = amount;
        b.dataset.via = via;
        b.classList.toggle("selected", i + 1 === selected);
        b.classList.toggle("dimmed", selected > 0 && i + 1 !== selected);
        b.setAttribute("aria-pressed", String(i + 1 === selected));
        b.querySelector(".sb-ledger-top span:last-child").textContent = fmt(amount / 100, 1) + " 亿日元";
        b.querySelector(".sb-fill").style.width = (amount / 2750 * 100) + "%";
        b.querySelector(".sb-kpi-sub").textContent = entries.length ?
          entries.length + " 笔 · " + money(amount).split("（=")[1].slice(0,-1).replace("=", " · ") : "尚未放款";
      });
      var routed = lent.filter(function (row) {return row[3] === "via";});
      var routeSum = routed.reduce(function (sum, row) {return sum + row[2];}, 0);
      el.querySelector("#ep07Note").textContent = total ?
        "累计放款 " + money(total) + "。其中 " + routed.length + " 笔经爱璐儿商工" +
        (routeSum ? "，合计 " + money(routeSum) : "") + "。汇款去向仅指收款账户。" :
        "截至这个月，调查表里还没有这家公司的放款记录。";
      lines.querySelector("summary").textContent = "查逐笔流水 · 放款 " + lent.length + " 笔，归还本金 " + (focus.length - lent.length) + " 笔";
      events.innerHTML = focus.map(function (r) {
        return '<div class="loan-entry"><time>' + r[0] + '</time><span>' + names[r[1] - 1] +
          '<small>' + paths[r[3]] + (r[2] > 0 ? (r[4] ? " · 事后批准" : " · 未获批准") : "") + '</small></span>' +
          '<span>' + (r[2] > 0 ? "放款 " : "还本 ") + (Math.abs(r[2])/100) + ' 亿日元<small>' +
          money(Math.abs(r[2])).split("（")[1].slice(0,-1) + '</small></span></div>';
      }).join("") || "本月及以前没有记录。";
      events.scrollTop = 0;
    }
    filters.addEventListener("click", function (event) {
      var button = event.target.closest("[data-f]");
      if (!button) return;
      selected = Number(button.dataset.f.slice(1)) || 0;
      render();
    });
    list.addEventListener("click", function (event) {
      var button = event.target.closest("[data-sub]");
      if (!button) return;
      var index = Number(button.dataset.sub.slice(1));
      selected = index === selected ? 0 : index;
      render();
    });
    timeIn.addEventListener("input", render);
    render();
  }


  /* 6. EP08 (NEW): 企业内控与审计失守模拟器 */
  function initEp08(el) {
    var defenses = [
      { id: "d1", name: "① 独立印章与网银双人复核", cut: 5.5, desc: "子公司公章、付款 U 盾与审批权限彻底分离，大额非经营转账必须经集团财务部双人复核。" },
      { id: "d2", name: "② 关联方穿透审计", cut: 4.0, desc: "季度审计强制穿透核查“爱璐儿商工”等家族关联实体往来款，堵死迂回过桥通道。" },
      { id: "d3", name: "③ 独立董事与监事会实权否决", cut: 2.8, desc: "向实控人或关联方提供任何资金拆借，必须事先召开董事会并获独立董事书面同意。" },
      { id: "d4", name: "④ 子公司财务负责人强制轮岗", cut: 1.9, desc: "子公司出纳与财务主管由总部垂直派遣并定期轮换，打破“只听会长一个人电话”的人情绑架。" },
      { id: "d5", name: "⑤ 独立外部匿名举报通道", cut: 1.3, desc: "一线会计发现异常凭条时，可直接向独立审计委员会与外部律师事务所匿名触发红灯。" }
    ];

    var html =
      '<div class="sb-btn-row">' +
      '  <button type="button" class="sb-btn active" data-preset="0">大王制纸 2010 真实状态（0/5）</button>' +
      '  <button type="button" class="sb-btn" data-preset="3">常规上市公司及格线（3/5）</button>' +
      '  <button type="button" class="sb-btn" data-preset="5">满配硬隔离防线（5/5）</button>' +
      "</div>" +
      '<div class="sb-check-list">';
    defenses.forEach(function (d) {
      html +=
        '<label class="sb-check-item" data-dwrap="' + d.id + '">' +
        '  <input type="checkbox" value="' + d.id + '" data-cut="' + d.cut + '">' +
        '  <div><strong>' + d.name + '</strong><div style="font-size:12.6px;color:var(--muted);margin-top:2px;">' + d.desc + "</div></div>" +
        "</label>";
    });
    html +=
      "</div>" +
      '<div class="sb-kpi-grid">' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">违规拆借最长可藏匿时长</div><div class="sb-kpi-v" id="ep08Months">16.0 个月</div><div class="sb-kpi-sub" id="ep08Detect">直到资金链耗尽才意外暴露</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">暴露前预计最高资金敞口</div><div class="sb-kpi-v" id="ep08Risk">106.8 亿日元</div><div class="sb-kpi-sub" id="ep08RiskFx"></div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">内控有效拦截率</div><div class="sb-kpi-v" id="ep08Rate">0%</div><div class="sb-kpi-sub" id="ep08Tier">防线全面失守</div></div>' +
      "</div>" +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>🛡️ 公司治理防御完整度</span><span id="ep08BarLbl">0%</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep08Bar" style="width:0%"></div></div>' +
      "</div>" +
      '<div class="sb-note" id="ep08Note"></div>';

    el.innerHTML = html;
    var checks = el.querySelectorAll('input[type="checkbox"]');
    var presets = el.querySelectorAll("[data-preset]");

    function render() {
      var cutSum = 0;
      var activeCount = 0;
      var activeNames = [];
      checks.forEach(function (cb, idx) {
        var wrap = el.querySelector('[data-dwrap="' + cb.value + '"]');
        if (wrap) wrap.classList.toggle("checked", cb.checked);
        if (cb.checked) {
          activeCount++;
          cutSum += Number(cb.getAttribute("data-cut"));
          activeNames.push(defenses[idx].name);
        }
      });

      var hideMonths = Math.max(0.5, 16.0 - cutSum);
      var leakOku = activeCount === 0 ? 106.8 : Math.max(1.5, Number((106.8 * Math.pow(hideMonths / 16.0, 1.35)).toFixed(1)));
      var rate = Math.round(((16.0 - hideMonths) / 15.5) * 100);

      el.querySelector("#ep08Months").textContent = fmt(hideMonths, 1) + " 个月";
      el.querySelector("#ep08Risk").textContent = fmt(leakOku, 1) + " 亿日元";
      el.querySelector("#ep08RiskFx").textContent = triFromOku(leakOku).replace(/^[^（]+/, "");
      el.querySelector("#ep08Rate").textContent = rate + "%";
      el.querySelector("#ep08BarLbl").textContent = rate + "%";

      var bar = el.querySelector("#ep08Bar");
      bar.style.width = rate + "%";
      bar.style.background = rate < 35 ? "var(--accent)" : rate < 75 ? "var(--amber)" : "var(--emerald)";

      var detectEl = el.querySelector("#ep08Detect");
      var tierEl = el.querySelector("#ep08Tier");
      var noteEl = el.querySelector("#ep08Note");

      if (activeCount === 0) {
        detectEl.textContent = "复现 2010.05 → 2011.09 真实失控周期";
        tierEl.textContent = "🔴 5 道防线全部形同虚设";
        noteEl.innerHTML = "<strong>大王制纸真实病灶：</strong>当 5 道制度开关全关时，子公司财务不敢质疑创始家族会长的口头电话，资金还能绕道家族关联公司，106.8 亿日元就这样在眼皮底下流走了整整 16 个月，直到赤平制纸出纳纸包不住火。";
      } else if (activeCount <= 2) {
        detectEl.textContent = "约 " + fmt(hideMonths, 1) + " 个月内触发首轮财务警报";
        tierEl.textContent = "🟡 局部设防，仍存绕行漏洞";
        noteEl.innerHTML = "已开启 <strong>" + activeCount + " / 5</strong> 道防线，藏匿周期被压缩至 <strong>" + fmt(hideMonths, 1) + " 个月</strong>，潜在资金敞口降至约 " + triFromOku(leakOku) + "。但单靠一两条规定，仍可能被实控人通过关联公司或亲信绕过。";
      } else if (activeCount < 5) {
        detectEl.textContent = "大概率在首笔或首个季报前被截停";
        tierEl.textContent = "🟢 有效纵深防御";
        noteEl.innerHTML = "已开启 <strong>" + activeCount + " / 5</strong> 道防线，违规拆借很难熬过第一个季度复核（预计 <strong>" + fmt(hideMonths, 1) + " 个月</strong>内曝光），风险被锁在 " + triFromOku(leakOku) + " 以内。";
      } else {
        detectEl.textContent = "首笔转账即在银行审批端当场拦截";
        tierEl.textContent = "🛡️ 5 道硬隔离全部就位";
        noteEl.innerHTML = "<strong>铁律结论：</strong>哪怕当事人手握最高头衔，只要独立印章复核、穿透审计、独董否决、轮岗与匿名举报同时在线，挪用款项连 2 周都藏不住——靠制度拦住人性，比事后指望个人自律可靠一万倍。";
      }
    }

    checks.forEach(function (cb) { cb.addEventListener("change", render); });
    presets.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cnt = Number(btn.getAttribute("data-preset"));
        presets.forEach(function (b) { b.classList.toggle("active", b === btn); });
        checks.forEach(function (cb, idx) { cb.checked = idx < cnt; });
        render();
      });
    });
    render();
  }

  /* 7. EP12: 四大博彩隐形抽水对比器 */
  function initEp12(el) {
    el.innerHTML =
      '<div class="sb-grid">' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>初始投入本金</span><span class="sb-val" id="ep12CapLbl">100 万日元</span></div>' +
      '    <input class="sb-range" id="ep12Cap" type="range" min="10" max="1000" step="10" value="100">' +
      "  </div>" +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>反复投入轮次</span><span class="sb-val" id="ep12RndLbl">10 轮</span></div>' +
      '    <input class="sb-range" id="ep12Rnd" type="range" min="1" max="50" step="1" value="10">' +
      "  </div>" +
      "</div>" +
      '<div class="sb-canvas-wrap"><canvas class="sb-canvas" id="ep12Canvas"></canvas></div>' +
      '<div class="sb-kpi-grid" id="ep12Kpis"></div>' +
      '<div class="sb-note" id="ep12Note"></div>';

    var capIn = el.querySelector("#ep12Cap");
    var rndIn = el.querySelector("#ep12Rnd");
    var canvas = el.querySelector("#ep12Canvas");
    var games = [
      { name: "日本彩票（抽水 55%）", retain: 0.45, colorKey: "accent" },
      { name: "日本赛马（抽水 25%）", retain: 0.75, colorKey: "amber" },
      { name: "柏青哥（抽水 15%）", retain: 0.85, colorKey: "purple" },
      { name: "赌场百家乐（抽水 1.06%）", retain: 0.9894, colorKey: "blue" }
    ];

    function render() {
      var cap = Number(capIn.value);
      var rounds = Number(rndIn.value);
      el.querySelector("#ep12CapLbl").textContent = cap + " 万日元";
      el.querySelector("#ep12RndLbl").textContent = rounds + " 轮";

      var c = prepCanvas(canvas);
      var ctx = c.ctx, w = c.w, h = c.h;
      var col = themeColors();
      var pad = { l: 48, r: 16, t: 16, b: 26 };

      ctx.strokeStyle = col.grid;
      ctx.lineWidth = 1;
      for (var g = 0; g <= 4; g++) {
        var gy = pad.t + (g / 4) * (h - pad.t - pad.b);
        ctx.beginPath(); ctx.moveTo(pad.l, gy); ctx.lineTo(w - pad.r, gy); ctx.stroke();
      }

      var kpiHtml = "";
      games.forEach(function (gm) {
        ctx.strokeStyle = col[gm.colorKey];
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (var r = 0; r <= rounds; r++) {
          var rem = cap * Math.pow(gm.retain, r);
          var x = pad.l + (r / rounds) * (w - pad.l - pad.r);
          var y = pad.t + (1 - rem / cap) * (h - pad.t - pad.b);
          if (r === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        var finalRem = cap * Math.pow(gm.retain, rounds);
        var pct = (finalRem / cap) * 100;
        kpiHtml +=
          '<div class="sb-kpi">' +
          '  <div class="sb-kpi-k" style="color:' + col[gm.colorKey] + ';font-weight:700;">' + gm.name + "</div>" +
          '  <div class="sb-kpi-v">' + fmt(finalRem, 1) + " 万日元</div>" +
          '  <div class="sb-kpi-sub">剩余 ' + fmt(pct, 1) + "% 本金</div>" +
          "</div>";
      });

      ctx.fillStyle = col.text;
      ctx.font = "11px sans-serif";
      ctx.fillText("100%", 8, pad.t + 10);
      ctx.fillText("50%", 12, pad.t + (h - pad.t - pad.b) / 2 + 4);
      ctx.fillText("0%", 18, h - pad.b);
      ctx.fillText("横轴：资金循环投入 0 → " + rounds + " 轮（按期望返还率复利衰减）", pad.l, h - 7);

      el.querySelector("#ep12Kpis").innerHTML = kpiHtml;
      var bacAfter = cap * Math.pow(0.9894, rounds);
      el.querySelector("#ep12Note").innerHTML =
        "本金 <strong>" + triFromWan(cap) + "</strong> 循环押注 <strong>" + rounds + " 轮</strong> 后：彩票和赛马几轮就会见底，" +
        "而百家乐表面还剩 <strong>" + fmt(bacAfter, 1) + " 万日元</strong>。正因为 1.06% 看起来最“温和”，赌场才敢让你一小时打 60 把，用超高周转速度把温水煮成沸水。";
    }
    capIn.addEventListener("input", render);
    rndIn.addEventListener("input", render);
    redrawCallbacks.push(render);
    render();
  }

  /* 8. EP14: 华克山庄 30 天过山车与冷热共情仪表盘 */
  function initEp14(el) {
    var curve = [
      0.3, 1.4, 4.6, 9.0, 8.2, 6.8, 7.5, 5.9, 6.4, 4.8,
      5.1, 3.9, 4.3, 3.1, 2.7, 3.4, 2.2, 1.9, 2.4, 1.5,
      1.3, 1.7, 1.0, 0.8, 1.1, 0.5, 0.4, 0.2, 0.1, 0.0
    ];

    el.innerHTML =
      '<div class="sb-btn-row">' +
      '  <button type="button" class="sb-btn active" data-day="1">Day 1 · 3000 万入场</button>' +
      '  <button type="button" class="sb-btn" data-day="4">Day 4 · 飙至 9 亿巅峰</button>' +
      '  <button type="button" class="sb-btn" data-day="15">Day 15 · 剧烈回吐</button>' +
      '  <button type="button" class="sb-btn" data-day="30">Day 30 · 归零燃尽</button>' +
      "</div>" +
      '<div class="sb-box" style="margin-bottom:12px;">' +
      '  <div class="sb-label"><span>华克山庄驻场天数</span><span class="sb-val" id="ep14DayLbl">Day 1</span></div>' +
      '  <input class="sb-range" id="ep14Day" type="range" min="1" max="30" step="1" value="1">' +
      "</div>" +
      '<div class="sb-canvas-wrap"><canvas class="sb-canvas" id="ep14Canvas"></canvas></div>' +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>❄️ 出狱前的“冷静誓言”约束力</span><span id="ep14ColdLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep14ColdBar"></div></div>' +
      "</div>" +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>🔥 牌桌现场的“热态脉冲”</span><span id="ep14HotLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep14HotBar"></div></div>' +
      "</div>" +
      '<div class="sb-note" id="ep14Note"></div>';

    var dayIn = el.querySelector("#ep14Day");
    var canvas = el.querySelector("#ep14Canvas");
    var btns = el.querySelectorAll("[data-day]");

    function render() {
      var day = Number(dayIn.value);
      var bal = curve[day - 1];
      el.querySelector("#ep14DayLbl").textContent = "Day " + day + " · 账面 " + fmt(bal, 1) + " 亿日元";

      var cold = day === 1 ? 82 : day <= 4 ? Math.max(12, 82 - (day - 1) * 23) : day < 28 ? 8 : 65;
      var hot = day === 1 ? 38 : day <= 4 ? Math.min(97, 45 + day * 13) : day < 28 ? Math.max(70, 96 - (day - 4) * 1.1) : 15;

      el.querySelector("#ep14ColdLbl").textContent = Math.round(cold) + "%";
      el.querySelector("#ep14HotLbl").textContent = Math.round(hot) + "%";
      var cb = el.querySelector("#ep14ColdBar");
      var hb = el.querySelector("#ep14HotBar");
      cb.style.width = cold + "%"; cb.style.background = "var(--blue)";
      hb.style.width = hot + "%"; hb.style.background = "var(--accent)";

      var c = prepCanvas(canvas);
      var ctx = c.ctx, w = c.w, h = c.h;
      var col = themeColors();
      var pad = { l: 44, r: 16, t: 16, b: 26 };

      ctx.strokeStyle = col.grid;
      for (var g = 0; g <= 3; g++) {
        var gy = pad.t + (g / 3) * (h - pad.t - pad.b);
        ctx.beginPath(); ctx.moveTo(pad.l, gy); ctx.lineTo(w - pad.r, gy); ctx.stroke();
      }
      function sx(i) { return pad.l + (i / 29) * (w - pad.l - pad.r); }
      function sy(v) { return pad.t + (1 - v / 9.5) * (h - pad.t - pad.b); }

      ctx.strokeStyle = col.grid;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (var i = 0; i < 30; i++) {
        if (i === 0) ctx.moveTo(sx(i), sy(curve[i])); else ctx.lineTo(sx(i), sy(curve[i]));
      }
      ctx.stroke();

      ctx.strokeStyle = col.accent;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (var j = 0; j < day; j++) {
        if (j === 0) ctx.moveTo(sx(j), sy(curve[j])); else ctx.lineTo(sx(j), sy(curve[j]));
      }
      ctx.stroke();

      ctx.fillStyle = day === 4 ? col.emerald : col.accent;
      ctx.beginPath();
      ctx.arc(sx(day - 1), sy(bal), 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = col.text;
      ctx.font = "11px sans-serif";
      ctx.fillText("9亿", 10, pad.t + 10);
      ctx.fillText("0亿", 10, h - pad.b);
      ctx.fillText("Day 1", pad.l, h - 7);
      ctx.fillText("Day 4 (9亿)", sx(3) - 22, h - 7);
      ctx.fillText("Day 30", w - pad.r - 36, h - 7);

      var note = el.querySelector("#ep14Note");
      if (day === 1) {
        note.innerHTML = "<strong>Day 1：</strong>仅带 " + triFromOku(0.3) + " 入场。刚坐完三年多牢，理智上还记得“只玩小一点”，但脚已经踏进了熟悉的灯光与筹码声里。";
      } else if (day <= 4) {
        note.innerHTML = "<strong>Day " + day + " 狂飙期（" + triFromOku(bal) + "）：</strong>3000 万在 4 天内翻到 9 亿（30 倍）。热态情绪瞬间碾碎冷静誓言——大脑觉得自己回到了人生巅峰。";
      } else if (day < 28) {
        note.innerHTML = "<strong>Day " + day + " 拉锯回吐（" + triFromOku(bal) + "）：</strong>距离 9 亿高点已经回撤 " + fmt(9.0 - bal, 1) + " 亿。冷热共情鸿沟彻底撕裂：冷静时发过的毒誓，在牌桌热态下毫无防卫力。";
      } else {
        note.innerHTML = "<strong>Day " + day + " 燃尽归零：</strong>一个月的过山车回到原点，却意外把盘踞十年的执念烧成了灰。靠意志力硬扛没能停下，直到情绪彻底枯竭才走出牌桌。";
      }
    }

    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        dayIn.value = b.getAttribute("data-day");
        btns.forEach(function (x) { x.classList.toggle("active", x === b); });
        render();
      });
    });
    dayIn.addEventListener("input", render);
    redrawCallbacks.push(render);
    render();
  }

  /* 9. EP16 (NEW): 300 亿可转债股权稀释模拟器 */
  function initEp16(el) {
    // Approximate pre-issue denominator implied by the issuer's 14.20% disclosure.
    // The 21.2% stake is a scenario, not an audited ownership figure.
    var baseSharesWan = (300 * 10000 / 1443) / 0.142;
    var hokuetsuSharesWan = baseSharesWan * 0.212;
    el.dataset.baseSharesWan = baseSharesWan;
    el.dataset.holderSharesWan = hokuetsuSharesWan;

    el.innerHTML =
      '<div class="sb-btn-row">' +
      '  <button type="button" class="sb-btn" data-cb="300,1443,0">未转股（假设持股 21.2%）</button>' +
      '  <button type="button" class="sb-btn active" data-cb="300,1443,100">公告初始价格 · 全部转股</button>' +
      '  <button type="button" class="sb-btn" data-cb="300,1600,50">高转股价＋半数转股</button>' +
      "</div>" +
      '<div class="sb-grid">' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>可转债发行规模</span><span class="sb-val" id="ep16SizeLbl">300 亿日元</span></div>' +
      '    <input class="sb-range" id="ep16Size" type="range" min="100" max="500" step="20" value="300">' +
      "  </div>" +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>转股价格（日元/股）</span><span class="sb-val" id="ep16PriceLbl">1,443 日元</span></div>' +
      '    <input class="sb-range" id="ep16Price" type="range" min="750" max="1800" step="1" value="1443">' +
      "  </div>" +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>假设转股比例</span><span class="sb-val" id="ep16ConvLbl">100%</span></div>' +
      '    <input class="sb-range" id="ep16Conv" type="range" min="0" max="100" step="5" value="100">' +
      "  </div>" +
      "</div>" +
      '<div class="sb-canvas-wrap"><canvas class="sb-canvas" id="ep16Canvas" style="height:175px;"></canvas></div>' +
      '<div class="sb-kpi-grid">' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">新增发行股数</div><div class="sb-kpi-v" id="ep16New">-</div><div class="sb-kpi-sub" id="ep16Total"></div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">北越稀释后持股比例</div><div class="sb-kpi-v" id="ep16Stake">-</div><div class="sb-kpi-sub">假设初始持股 21.20%</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">与 20% 比较</div><div class="sb-kpi-v" id="ep16Verdict">-</div><div class="sb-kpi-sub" id="ep16VerdictSub"></div></div>' +
      "</div>" +
      '<div class="sb-note" id="ep16Note"></div>';

    var sizeIn = el.querySelector("#ep16Size");
    var priceIn = el.querySelector("#ep16Price");
    var convIn = el.querySelector("#ep16Conv");
    var canvas = el.querySelector("#ep16Canvas");
    var btns = el.querySelectorAll("[data-cb]");

    function render() {
      var sizeOku = Number(sizeIn.value);
      var price = Number(priceIn.value);
      var convPct = Number(convIn.value);

      // 1 亿日元 = 10000 万日元; shares (万股) = (sizeOku * 10000) / price
      var newSharesWan = (sizeOku * 10000 / price) * (convPct / 100);
      var totalSharesWan = baseSharesWan + newSharesWan;
      var beforePct = (hokuetsuSharesWan / baseSharesWan) * 100;
      var afterPct = (hokuetsuSharesWan / totalSharesWan) * 100;
      var breached = afterPct < 20.0;

      el.querySelector("#ep16SizeLbl").textContent = sizeOku + " 亿日元";
      el.querySelector("#ep16PriceLbl").textContent = price.toLocaleString() + " 日元";
      el.querySelector("#ep16ConvLbl").textContent = convPct + "%";
      el.querySelector("#ep16New").textContent = "+" + fmt(newSharesWan, 0) + " 万股";
      el.querySelector("#ep16Total").textContent = "总股本扩至 " + fmt(totalSharesWan / 10000, 2) + " 亿股";
      el.querySelector("#ep16Stake").textContent = fmt(afterPct, 2) + "%";
      el.querySelector("#ep16Verdict").textContent = breached ? "低于 20%" : "达到 20%";
      el.querySelector("#ep16Verdict").style.color = breached ? "var(--accent)" : "var(--emerald)";
      el.querySelector("#ep16VerdictSub").textContent = breached
        ? "低于参考线 " + fmt(20.0 - afterPct, 2) + " 个百分点"
        : "高出参考线 " + fmt(afterPct - 20.0, 2) + " 个百分点";

      // Draw visual horizontal bar chart with 20% red threshold
      var c = prepCanvas(canvas);
      var ctx = c.ctx, w = c.w, h = c.h;
      var col = themeColors();
      var pad = { l: w < 410 ? 73 : 96, r: 48, t: 26, b: 30 };
      var maxPct = 26;
      function sx(p) { return pad.l + (p / maxPct) * (w - pad.l - pad.r); }

      // Grid
      ctx.strokeStyle = col.grid;
      ctx.lineWidth = 1;
      [0, 5, 10, 15, 20, 25].forEach(function (tick) {
        var x = sx(tick);
        ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, h - pad.b); ctx.stroke();
        ctx.fillStyle = col.text;
        ctx.font = "11px sans-serif";
        ctx.fillText(tick + "%", x - 9, h - 10);
      });

      // Bars
      var y1 = pad.t + 16;
      var y2 = pad.t + 68;
      var bh = 28;

      ctx.fillStyle = col.blue;
      ctx.fillRect(pad.l, y1, sx(beforePct) - pad.l, bh);
      ctx.fillStyle = breached ? col.accent : col.emerald;
      ctx.fillRect(pad.l, y2, sx(afterPct) - pad.l, bh);

      // 20% Threshold vertical dashed line
      var x20 = sx(20);
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = col.amber;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x20, pad.t - 8); ctx.lineTo(x20, h - pad.b); ctx.stroke();
      ctx.restore();

      ctx.fillStyle = col.amber;
      ctx.font = "bold 11.5px sans-serif";
      ctx.fillText("20% 参考线", x20 - 44, pad.t - 10);

      ctx.fillStyle = col.text;
      ctx.font = "bold 12px sans-serif";
      ctx.fillText("稀释前持股", 10, y1 + 18);
      ctx.fillText("稀释后持股", 10, y2 + 18);

      ctx.fillStyle = col.text;
      ctx.font = "bold 12px monospace";
      ctx.fillText(fmt(beforePct, 2) + "%", sx(beforePct) + 6, y1 + 18);
      ctx.fillText(fmt(afterPct, 2) + "%", sx(afterPct) + 6, y2 + 18);

      var dilution = newSharesWan / baseSharesWan * 100;
      el.querySelector("#ep16Note").innerHTML = "按 " + triFromOku(sizeOku) +
        " 的发行规模估算，新增股份相当于原股数的 <strong>" + fmt(dilution, 2) +
        "%</strong>。假设这位股东不增持，持股比例从 21.20% 变为 " + fmt(afterPct, 2) +
        "%。原股数按公告 14.20% 反推，结果为近似值。能否继续适用权益法，还要看实际影响力。" +
        ' <a href="#daio-bond">核对发行公告 ↑</a>';
      btns.forEach(function (b) {
        b.classList.toggle("active", b.dataset.cb === [sizeOku, price, convPct].join(","));
      });
    }

    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        var p = b.getAttribute("data-cb").split(",");
        sizeIn.value = p[0]; priceIn.value = p[1]; convIn.value = p[2];
        btns.forEach(function (x) { x.classList.toggle("active", x === b); });
        render();
      });
    });
    sizeIn.addEventListener("input", render);
    priceIn.addEventListener("input", render);
    convIn.addEventListener("input", render);
    redrawCallbacks.push(render);
    render();
  }

  /* 10. EP18: 熬夜＋连胜大脑三区与双激素驾驶舱 */
  function initEp18(el) {
    el.innerHTML =
      '<div class="sb-grid">' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>连续清醒小时数</span><span class="sb-val" id="ep18HrLbl">12 小时</span></div>' +
      '    <input class="sb-range" id="ep18Hr" type="range" min="0" max="48" step="2" value="12">' +
      "  </div>" +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>连赢把数（睾酮＋多巴胺叠加）</span><span class="sb-val" id="ep18WinLbl">2 把</span></div>' +
      '    <input class="sb-range" id="ep18Win" type="range" min="0" max="12" step="1" value="2">' +
      "  </div>" +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>累计已亏金额</span><span class="sb-val" id="ep18LossLbl">0 亿日元</span></div>' +
      '    <input class="sb-range" id="ep18Loss" type="range" min="0" max="50" step="2" value="0">' +
      "  </div>" +
      "</div>" +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>🛑 前额叶理性刹车（自我控制与冷静核算）</span><span id="ep18BrakeLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep18BrakeBar"></div></div>' +
      "</div>" +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>⚡ 脑岛损失警报（对亏损与风险的痛感）</span><span id="ep18PainLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep18PainBar"></div></div>' +
      "</div>" +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>🚀 纹状体冲动油门（多巴胺＋睾酮驱动加注）</span><span id="ep18GasLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep18GasBar"></div></div>' +
      "</div>" +
      '<div class="sb-note" id="ep18Note"></div>';

    var hrIn = el.querySelector("#ep18Hr");
    var winIn = el.querySelector("#ep18Win");
    var lossIn = el.querySelector("#ep18Loss");

    function render() {
      var hr = Number(hrIn.value);
      var win = Number(winIn.value);
      var loss = Number(lossIn.value);

      var brake = Math.max(5, Math.round(96 - hr * 1.55 - win * 1.8 - loss * 0.55));
      var pain = Math.max(6, Math.round(92 - hr * 1.15 - win * 3.0 - loss * 0.85));
      var gas = Math.min(99, Math.round(18 + hr * 0.95 + win * 4.2 + loss * 1.05));

      el.querySelector("#ep18HrLbl").textContent = hr + " 小时";
      el.querySelector("#ep18WinLbl").textContent = win + " 把";
      el.querySelector("#ep18LossLbl").textContent = loss + " 亿日元";

      el.querySelector("#ep18BrakeLbl").textContent = brake + "%";
      el.querySelector("#ep18PainLbl").textContent = pain + "%";
      el.querySelector("#ep18GasLbl").textContent = gas + "%";

      var bBar = el.querySelector("#ep18BrakeBar");
      var pBar = el.querySelector("#ep18PainBar");
      var gBar = el.querySelector("#ep18GasBar");
      bBar.style.width = brake + "%"; bBar.style.background = brake > 55 ? "var(--emerald)" : brake > 30 ? "var(--amber)" : "var(--accent)";
      pBar.style.width = pain + "%"; pBar.style.background = pain > 50 ? "var(--blue)" : "var(--amber)";
      gBar.style.width = gas + "%"; gBar.style.background = gas < 45 ? "var(--emerald)" : gas < 72 ? "var(--amber)" : "var(--accent)";

      var note = el.querySelector("#ep18Note");
      if (brake >= 60 && gas < 50) {
        note.innerHTML = "🟢 <strong>大脑驾驶舱：安全巡航。</strong>睡眠充足且情绪平稳，前额叶还能按住纹状体冲动，脑岛风险警报灵敏在线。";
      } else if (brake >= 30) {
        note.innerHTML = "🟡 <strong>大脑驾驶舱：黄灯失真。</strong>疲劳与连胜带来的双激素上升正在调低脑岛痛感——此时极易把“加一把翻盘”误判为理性决策。";
      } else {
        note.innerHTML = "🔴 <strong>大脑驾驶舱：刹车失灵。</strong>连续清醒 " + hr + " 小时叠加 " + (loss > 0 ? triFromOku(loss) + " 亏损压力" : "高亢双激素") +
          "，前额叶刹车仅剩 " + brake + "%，纹状体油门却飙到 " + gas + "%。此刻绝不能靠“再咬牙冷静一下”，唯一有效动作是立刻物理离场去睡觉。";
      }
    }
    hrIn.addEventListener("input", render);
    winIn.addEventListener("input", render);
    lossIn.addEventListener("input", render);
    render();
  }

  /* 11. EP20 (NEW): 四大爆仓案交互对照台 */
  function initEp20(el) {
    var cases = [
      {
        id: "ikawa",
        name: "井川意高",
        org: "日本 · 大王制纸前会长（2010–2011）",
        amount: "106.8 亿日元（=1.335 亿美元=9.08 亿人民币）",
        source: "7 家法定子公司无担保电话拆借＋关联公司迂回＋贵宾厅泥码赊账",
        flaw: "家族创始实控人权威凌驾公司财务审核，缺乏独立印章与关联穿透审计",
        sentence: "日本东京地院实刑 4 年（服刑约 3 年 2 个月后假释）",
        psych: "高位参照点锁定＋商战“技能盘”自信误迁入随机盘＋多巴胺阈值失控",
        scores: { leverage: 78, blindspot: 92, concealMonths: 16 }
      },
      {
        id: "mizuhara",
        name: "水原一平",
        org: "美国 · 大谷翔平前随行翻译（2021–2024）",
        amount: "约 1,700 万美元（按全书基准折算 ≈13.6 亿日元≈1.156 亿人民币）",
        source: "非法体育庄家高额赊账信用＋冒充雇主致电银行更改安全联络方式",
        flaw: "跨语言与高度私交形成的单人信息黑箱，银行与财务团队无交叉核验",
        sentence: "美国联邦法院判处监禁 57 个月（近 5 年）并责令全额赔偿",
        psych: "赊账数字脱敏＋双轨隐瞒焦虑＋“赢一把就填回账户”的追损循环",
        scores: { leverage: 72, blindspot: 96, concealMonths: 28 }
      },
      {
        id: "leeson",
        name: "尼克·里森",
        org: "新加坡 · 巴林银行交易部主管（1992–1995）",
        amount: "约 8.27 亿英镑（≈13 亿美元≈1040 亿日元≈88.4 亿人民币）",
        source: "新加坡与大阪交易所日经 225 期货及跨式期权高杠杆保证金",
        flaw: "交易前台下单与清算后台记账（88888 误差账户）竟由同一人兼任",
        sentence: "新加坡法院判处有期徒刑 6 年半（服刑约 3 年半获释），百年巴林银行倒闭",
        psych: "掩盖初期小错→加倍对赌企图翻盘→被沉没成本彻底绑架",
        scores: { leverage: 94, blindspot: 98, concealMonths: 31 }
      },
      {
        id: "hwang",
        name: "比尔·黄（Bill Hwang）",
        org: "美国 · Archegos 家族办公室（2020–2021）",
        amount: "数日蒸发约 200 亿美元（≈1.6 万亿日元≈1360 亿人民币），多家投行巨亏超 100 亿美元",
        source: "同时向瑞信、野村、摩根士丹利等投行签订总收益互换（TRS）叠加 5 倍以上隐形杠杆",
        flaw: "家族办公室免于常规持仓公开披露，各投行彼此看不见同一客户的叠加杠杆",
        sentence: "美国联邦法院以欺诈与操纵市场罪判处 18 年监禁",
        psych: "暴涨峰值锚定＋极度集中押注＋把市场流动性幻觉当成个人洞见",
        scores: { leverage: 99, blindspot: 90, concealMonths: 12 }
      }
    ];
    var activeId = "ikawa";
    var showMatrix = false;

    function render() {
      var navHtml = '<div class="sb-btn-row">';
      cases.forEach(function (c) {
        navHtml += '<button type="button" class="sb-btn' + (!showMatrix && activeId === c.id ? " active" : "") + '" data-case="' + c.id + '">' + c.name + "</button>";
      });
      navHtml += '<button type="button" class="sb-btn' + (showMatrix ? " active" : "") + '" id="ep20MatrixBtn">📊 四案横向总览表</button>';
      navHtml += "</div>";

      var bodyHtml = "";
      if (showMatrix) {
        bodyHtml =
          '<div class="table-wrap" style="margin:8px 0;"><table>' +
          "<thead><tr><th>当事人</th><th>涉案规模</th><th>单点风控漏洞</th><th>获刑结果</th></tr></thead><tbody>" +
          cases.map(function (c) {
            return "<tr><td><strong>" + c.name + '</strong><div style="font-size:11.5px;color:var(--muted);">' + c.org + "</div></td>" +
              "<td>" + c.amount + "</td><td>" + c.flaw + "</td><td>" + c.sentence + "</td></tr>";
          }).join("") +
          "</tbody></table></div>";
      } else {
        var cur = cases.find(function (x) { return x.id === activeId; }) || cases[0];
        var monthsBar = Math.min(100, Math.round((cur.scores.concealMonths / 36) * 100));
        bodyHtml =
          '<div class="sb-case-card">' +
          '  <div class="dossier-head"><h4 class="dossier-name" style="font-size:19px;">' + cur.name + '</h4><span class="dossier-role">' + cur.org + "</span></div>" +
          '  <div class="sb-case-meta">' +
          '    <div class="sb-kpi"><div class="sb-kpi-k">涉案与爆仓规模</div><div class="sb-kpi-v" style="font-size:14.2px;">' + cur.amount + "</div></div>" +
          '    <div class="sb-kpi"><div class="sb-kpi-k">司法终局</div><div class="sb-kpi-v" style="font-size:14.2px;">' + cur.sentence + "</div></div>" +
          "  </div>" +
          '  <div class="dossier-block"><div class="dossier-block-k">杠杆 / 赊账资金来源</div>' + cur.source + "</div>" +
          '  <div class="dossier-block"><div class="dossier-block-k">单点风控失守漏洞</div>' + cur.flaw + "</div>" +
          '  <div class="dossier-block"><div class="dossier-block-k">核心心理失控机制</div>' + cur.psych + "</div>" +
          '  <div class="sb-meter-row"><div class="sb-meter-head"><span>杠杆 / 赊账放大倍数</span><span>' + cur.scores.leverage + ' / 100</span></div><div class="sb-track"><div class="sb-fill" style="width:' + cur.scores.leverage + '%;background:var(--accent);"></div></div></div>' +
          '  <div class="sb-meter-row"><div class="sb-meter-head"><span>风控单点盲区严重度</span><span>' + cur.scores.blindspot + ' / 100</span></div><div class="sb-track"><div class="sb-fill" style="width:' + cur.scores.blindspot + '%;background:var(--amber);"></div></div></div>' +
          '  <div class="sb-meter-row"><div class="sb-meter-head"><span>暗箱隐藏持续周期</span><span>约 ' + cur.scores.concealMonths + ' 个月</span></div><div class="sb-track"><div class="sb-fill" style="width:' + monthsBar + '%;background:var(--blue);"></div></div></div>' +
          "</div>";
      }

      bodyHtml +=
        '<div class="sb-note"><strong>四案共同公式：</strong>无论是东京上市公司会长、洛杉矶明星翻译、新加坡银行主管还是华尔街基金大鳄，崩塌前都凑齐了同一组零件——<strong>无痛赊账/隐形杠杆 + 无人核查的信任暗箱 + 亏损后的翻盘执念</strong>。</div>';

      el.innerHTML = navHtml + bodyHtml;
      el.querySelectorAll("[data-case]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          showMatrix = false;
          activeId = btn.getAttribute("data-case");
          render();
        });
      });
      var mBtn = el.querySelector("#ep20MatrixBtn");
      if (mBtn) mBtn.addEventListener("click", function () { showMatrix = !showMatrix; render(); });
    }
    render();
  }

  /* 12. EP24: 普通人防失控 6 道“笨规矩”自检清单 */
  function initEp24(el) {
    var rules = [
      { id: "r1", title: "1. 物理隔离资金账户", desc: "家庭生活费、长期储蓄与可波动资金分属不同银行卡，关闭一键信用透支与高额临时提额。" },
      { id: "r2", title: "2. 进场前写死单日硬上限", desc: "任何带概率波动的投入，事前写明“亏到多少自动停手、赢到多少立刻落袋”，绝不临时改线。" },
      { id: "r3", title: "3. 熬夜、酒后、大喜大悲禁做大额决定", desc: "连续清醒超过 16 小时或情绪剧烈波动时，一律锁死交易与大额转账权限。" },
      { id: "r4", title: "4. 大额支出强制 24 小时冷却期", desc: "超过个人月收入 30% 的临时决策，必须隔夜睡一觉再执行，拒绝在热态下拍板。" },
      { id: "r5", title: "5. 引入外部双签或透明见证人", desc: "关键资产变动让配偶、合伙人或财务伙伴同步收到提醒，拆掉“独自瞒着所有人翻盘”的暗室。" },
      { id: "r6", title: "6. 把“蒙赢了”当成警报而不是奖状", desc: "定期复盘结果与过程：凡是靠违背纪律侥幸赚到的钱，第一时间减仓降杠杆，不把它算作稳定能力。" }
    ];

    var html = '<div class="sb-check-list">';
    rules.forEach(function (r) {
      html +=
        '<label class="sb-check-item" data-wrap="' + r.id + '">' +
        '  <input type="checkbox" value="' + r.id + '">' +
        '  <div><strong>' + r.title + '</strong><div style="font-size:12.8px;color:var(--muted);margin-top:2px;">' + r.desc + "</div></div>" +
        "</label>";
    });
    html +=
      "</div>" +
      '<div class="sb-kpi-grid">' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">当前防熔断防线得分</div><div class="sb-kpi-v" id="ep24Score">0 / 100 分</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">风险等级判断</div><div class="sb-kpi-v" id="ep24Tier">裸奔状态</div></div>' +
      "</div>" +
      '<div class="sb-btn-row">' +
      '  <button type="button" class="sb-btn primary" id="ep24Copy">一键复制我的防熔断契约</button>' +
      '  <button type="button" class="sb-btn" id="ep24All">全部勾选</button>' +
      "</div>" +
      '<div class="sb-note" id="ep24Note"></div>';

    el.innerHTML = html;
    var checks = el.querySelectorAll('input[type="checkbox"]');
    var copyBtn = el.querySelector("#ep24Copy");
    var allBtn = el.querySelector("#ep24All");

    function update() {
      var done = 0;
      checks.forEach(function (cb) {
        var wrap = el.querySelector('[data-wrap="' + cb.value + '"]');
        if (wrap) wrap.classList.toggle("checked", cb.checked);
        if (cb.checked) done++;
      });
      var score = Math.round((done / rules.length) * 100);
      el.querySelector("#ep24Score").textContent = score + " / 100 分";
      var tier = done <= 1 ? "🔴 高度裸奔" : done <= 3 ? "🟡 防线有缺口" : done <= 5 ? "🟢 稳健防线" : "🛡️ 六道锁全开";
      el.querySelector("#ep24Tier").textContent = tier;
      el.querySelector("#ep24Note").innerHTML =
        done === 0
          ? "还没勾上任何一道规矩。真正管用的防线从来不是“到时候我一定克制”，而是趁现在清醒先把退路焊死。"
          : done < 6
            ? "已启用 <strong>" + done + " / 6</strong> 道防线。建议优先补上“物理隔离资金”和“外部见证人”这两道不靠意志力的硬锁。"
            : "6 道“笨规矩”全部就位！点击上方按钮可把个人防熔断契约复制到备忘录，或发给信任的人共同见证。";
    }

    checks.forEach(function (cb) { cb.addEventListener("change", update); });
    allBtn.addEventListener("click", function () {
      var target = Array.prototype.some.call(checks, function (c) { return !c.checked; });
      checks.forEach(function (c) { c.checked = target; });
      allBtn.textContent = target ? "取消全选" : "全部勾选";
      update();
    });

    copyBtn.addEventListener("click", function () {
      var lines = ["【个人防熔断契约 · 6 道笨规矩】"];
      rules.forEach(function (r, idx) {
        var checked = checks[idx].checked;
        lines.push((checked ? "[✓] " : "[ ] ") + r.title + " — " + r.desc);
      });
      copyText(lines.join("\n"), function () {
        var old = copyBtn.textContent;
        copyBtn.textContent = "✓ 已复制到剪贴板";
        setTimeout(function () { copyBtn.textContent = old; }, 2200);
      });
    });

    update();
  }

  var SANDBOX_REGISTRY = {
    ep01: initEp01,
    ep02: initEp02,
    ep05: initEp05,
    ep06: initEp06,
    ep07: initEp07,
    ep08: initEp08,
    ep12: initEp12,
    ep14: initEp14,
    ep16: initEp16,
    ep18: initEp18,
    ep20: initEp20,
    ep24: initEp24
  };

  /* =========================================================
   * DUAL-MODE VISITOR & LIVE ONLINE READER STATS
   * Mode 1: Cloudflare Worker (Real PV + Real 90s Live Online Readers)
   * Mode 2: Busuanzi Zero-Config Fallback (Real Per-Page & Site PV)
   * ========================================================= */
  function initVisitorStats() {
    var body = document.body;
    var badge = document.getElementById("pageStatBadge");
    var pvEl = document.getElementById("statPageViews");
    var onlineWrap = document.getElementById("statOnlineWrap");
    var onlineEl = document.getElementById("statOnlineNow");
    var siteStatEl = document.getElementById("footerSiteStat");
    var sitePvEl = document.getElementById("statSiteViews");
    var apiUrl = (body.getAttribute("data-stats-api") || "").trim();
    var statKey = body.getAttribute("data-stat-key") || "index";

    function fmtNum(n) {
      var num = Number(n);
      if (!isFinite(num) || num <= 0) return "";
      return num.toLocaleString("en-US");
    }

    function showStats(pageViews, siteViews, onlineNow) {
      if (!badge || !pvEl) return;
      var pvTxt = fmtNum(pageViews);
      if (pvTxt) {
        pvEl.textContent = pvTxt;
        badge.classList.remove("is-hidden");
      }
      var svTxt = fmtNum(siteViews);
      if (svTxt && siteStatEl && sitePvEl) {
        sitePvEl.textContent = svTxt;
        siteStatEl.classList.remove("is-hidden");
      }
      var onTxt = fmtNum(onlineNow);
      if (onlineWrap) onlineWrap.classList.toggle("is-hidden", !onTxt);
      if (onTxt && onlineWrap && onlineEl) {
        onlineEl.textContent = onTxt;
        onlineWrap.classList.remove("is-hidden");
        badge.classList.remove("is-hidden");
      }
    }

    if (apiUrl) {
      if (window.DeepReadClock) {
        window.DeepReadClock.start(apiUrl, statKey, function (d) {
          showStats(d.pageViews, d.siteViews, d.onlineNow);
        }, window.DeepReadDiary?.tick);
      }
      return;
    }

    // Mode 2: Busuanzi Zero-Config Fallback (Real Cumulative Per-Page & Site PV)
    if (window.location.protocol !== "http:" && window.location.protocol !== "https:") return;

    var sink = document.createElement("div");
    sink.style.display = "none";
    sink.setAttribute("aria-hidden", "true");
    sink.innerHTML =
      '<span id="busuanzi_value_page_pv"></span>' +
      '<span id="busuanzi_value_site_pv"></span>';
    document.body.appendChild(sink);

    var tries = 0;
    var poll = setInterval(function () {
      tries += 1;
      var pEl = document.getElementById("busuanzi_value_page_pv");
      var sEl = document.getElementById("busuanzi_value_site_pv");
      var pv = pEl ? Number((pEl.textContent || "").replace(/,/g, "").trim()) : 0;
      var sv = sEl ? Number((sEl.textContent || "").replace(/,/g, "").trim()) : 0;
      if (pv > 0 || sv > 0) {
        showStats(pv, sv, 0);
        clearInterval(poll);
      } else if (tries >= 30) {
        clearInterval(poll);
      }
    }, 300);

    var sc = document.createElement("script");
    sc.async = true;
    sc.src = "https://busuanzi.ibruce.info/busuanzi/2.3/busuanzi.pure.mini.js";
    sc.onerror = function () { clearInterval(poll); };
    document.head.appendChild(sc);
  }

  /* =========================================================
   * LUXURY SKEUOMORPHIC WALNUT BOOKSHELF & 60FPS SPRING PHYSICS
   * ========================================================= */
  function initStudyBookshelf() {
    var page = document.getElementById("studyPage");
    var cabinet = document.getElementById("studyCabinet");
    if (!page || !cabinet) return;

    var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var toastEl = document.getElementById("propToast");
    function setDeskNote(msg) {
      if (toastEl) toastEl.textContent = msg;
    }

    // 1. Mouse-tracked warm gallery spotlight
    cabinet.addEventListener("mousemove", function (e) {
      var rect = cabinet.getBoundingClientRect();
      var x = ((e.clientX - rect.left) / rect.width) * 100;
      var y = ((e.clientY - rect.top) / rect.height) * 100;
      cabinet.style.setProperty("--spot-x", x.toFixed(1) + "%");
      cabinet.style.setProperty("--spot-y", y.toFixed(1) + "%");
    });

    // 2. Hanging Brass Pull-Chain Lamp Switch (Night Warm Lamp <-> Afternoon Daylight)
    var lampPull = document.getElementById("lampPull");
    var lampTip = document.getElementById("lampTip");
    function applyLamp(mode) {
      page.setAttribute("data-lamp", mode);
      if (lampTip) lampTip.textContent = mode === "warm" ? "拉绳切午后光" : "拉绳切暖灯";
    }
    try {
      var savedLamp = localStorage.getItem("mag-study-lamp");
      if (savedLamp === "warm" || savedLamp === "daylight") applyLamp(savedLamp);
    } catch (e) {}
    if (lampPull) {
      lampPull.addEventListener("click", function () {
        lampPull.classList.add("pulled");
        setTimeout(function () { lampPull.classList.remove("pulled"); }, 180);
        var next = page.getAttribute("data-lamp") === "warm" ? "daylight" : "warm";
        applyLamp(next);
        try { localStorage.setItem("mag-study-lamp", next); } catch (e) {}
        setDeskNote(next === "warm" ? "💡 深夜暖灯已开：银座书房暗房光影。" : "☀️ 午后窗光已开：原木层板自然光影。");
      });
    }

    // 3. Hooke's-Law Spring Physics for 3D Hardcover Books + Inspector Drawer
    var books = Array.prototype.slice.call(cabinet.querySelectorAll(".sb3d-book"));
    var insIssue = document.getElementById("insIssue");
    var insTitle = document.getElementById("insTitle");
    var insDesc = document.getElementById("insDesc");
    var insNeuro = document.getElementById("insNeuro");
    var insActions = document.getElementById("insActions");

    var springStates = books.map(function (el) {
      return {
        el: el,
        lift: 0, vLift: 0, tLift: 0,
        rotY: 0, vRotY: 0, tRotY: 0,
        rotX: 0, vRotX: 0, tRotX: 0,
        shake: 0, vShake: 0
      };
    });

    function selectBook(el) {
      if (!insTitle) return;
      var isLive = el.getAttribute("data-live") === "1";
      var href = el.getAttribute("data-href") || "bookshelf.html";
      insIssue.textContent = (el.getAttribute("data-issue") || "") + " · " + (el.getAttribute("data-protag") || "");
      insTitle.textContent = el.getAttribute("data-title") || "";
      insDesc.textContent = el.getAttribute("data-desc") || "";
      insNeuro.innerHTML = "<strong>🧠 脑科学主线：</strong>" + escHtml(el.getAttribute("data-neuro") || "");
      if (isLive) {
        insActions.innerHTML =
          '<a class="hero-cta" href="' + escHtml(href) + '">翻开阅读 →</a>' +
          '<a class="sb-btn" href="https://x.com/goupenguin" target="_blank" rel="noopener noreferrer">@goupenguin</a>';
      } else {
        insActions.innerHTML =
          '<a class="hero-cta" href="https://x.com/goupenguin" target="_blank" rel="noopener noreferrer">关注 @goupenguin 等启封 →</a>';
      }
    }

    springStates.forEach(function (st) {
      st.el.addEventListener("mouseenter", function () {
        st.tLift = -14;
        st.tRotY = -12;
        st.tRotX = 4;
        st.el.style.setProperty("--sheen-x", "120%");
      });
      st.el.addEventListener("mousemove", function (e) {
        var r = st.el.getBoundingClientRect();
        var nx = ((e.clientX - r.left) / r.width) * 2 - 1;
        var ny = ((e.clientY - r.top) / r.height) * 2 - 1;
        st.tRotY = -nx * 14;
        st.tRotX = ny * 7;
        st.el.style.setProperty("--sheen-x", Math.round(nx * 95) + "%");
      });
      st.el.addEventListener("mouseleave", function () {
        st.tLift = 0;
        st.tRotY = 0;
        st.tRotX = 0;
        st.el.style.setProperty("--sheen-x", "-120%");
      });
      st.el.addEventListener("click", function () {
        selectBook(st.el);
        var isLive = st.el.getAttribute("data-live") === "1";
        if (isLive) {
          var href = st.el.getAttribute("data-href");
          if (href) window.location.href = href;
        } else {
          // Sealed wax recoil spring impulse
          st.vShake = 280;
          st.vLift = -180;
          setDeskNote("🔒 " + (st.el.getAttribute("data-protag") || "神秘档案") + " 尚在封蜡保密中，关注 @goupenguin 第一时间启封。");
        }
      });
    });

    // 4. Interactive Clay Casino Chip Stack (Spring Scatter & Restack)
    var chipsBtn = document.getElementById("propChips");
    var chipNodes = chipsBtn ? Array.prototype.slice.call(chipsBtn.querySelectorAll(".chip")) : [];
    var chipSprings = chipNodes.map(function (el) {
      return { el: el, x: 0, vx: 0, y: 0, vy: 0, r: 0, vr: 0 };
    });
    var chipQuotes = [
      "🎰 100M 筹码脱敏效应：塑料片抹掉了掏现金时大脑脑岛的疼痛警报。",
      "🎰 桌面筹码只要还没离开赌场，在数学上只是庄家暂借给你的道具。",
      "🎰 拨开这三枚筹码很容易，但在牌桌上把赢来的筹码收进兜里极难。"
    ];
    var chipClickCount = 0;
    if (chipsBtn) {
      chipsBtn.addEventListener("click", function () {
        chipClickCount += 1;
        chipSprings.forEach(function (cs, idx) {
          var dir = idx === 0 ? -1 : (idx === 1 ? 1 : -0.4);
          cs.vx += dir * (160 + Math.random() * 140);
          cs.vy -= 140 + idx * 55;
          cs.vr += dir * (140 + Math.random() * 110);
        });
        setDeskNote(chipQuotes[chipClickCount % chipQuotes.length]);
      });
    }

    // 5. Physics-Thrown Ivory Die (Gravity + Bounce Restitution + Spin)
    var dieBtn = document.getElementById("propDie");
    var dieBody = document.getElementById("dieBody");
    var diePhys = { y: 0, vy: 0, x: 0, vx: 0, rot: 0, vrot: 0, active: false };
    var dieNotes = [
      "独立随机事件，上一把的结果不会改变下一把的概率。",
      "骰子没有记忆，但赌徒的大脑总爱在随机里脑补规律。",
      "连出三次大，下一次出小的概率依然是 50%。"
    ];
    if (dieBtn && dieBody) {
      dieBtn.addEventListener("click", function () {
        diePhys.active = true;
        diePhys.vy = -340;
        diePhys.vx = (Math.random() - 0.5) * 90;
        diePhys.vrot = (Math.random() > 0.5 ? 1 : -1) * (540 + Math.random() * 240);
        var nextFace = Math.floor(Math.random() * 6) + 1;
        setTimeout(function () {
          dieBtn.setAttribute("data-face", String(nextFace));
          setDeskNote("🎲 掷出 " + nextFace + " 点 · " + dieNotes[nextFace % dieNotes.length]);
        }, 220);
      });
    }

    // 6. Vintage Linen Playing Card Flip
    var cardBtn = document.getElementById("propCard");
    if (cardBtn) {
      cardBtn.addEventListener("click", function () {
        var flipped = cardBtn.classList.toggle("flipped");
        setDeskNote(flipped
          ? "🃏 翻出红桃 9 点（Natural 9）：百家乐里最容易触发“魔法时刻”错觉的一张牌。"
          : "🃏 黑桃 A 盖回桌面：所有暴富幻觉，最后都要还给大数定律。");
      });
    }

    // Unified 60fps spring & physics loop
    if (!reducedMotion) {
      var lastTs = performance.now();
      function step(ts) {
        var dt = Math.min(0.032, Math.max(0.004, (ts - lastTs) / 1000));
        lastTs = ts;

        // Books spring update
        var k = 190, d = 17;
        for (var i = 0; i < springStates.length; i++) {
          var s = springStates[i];
          s.vLift += ((s.tLift - s.lift) * k - s.vLift * d) * dt;
          s.lift += s.vLift * dt;
          s.vRotY += ((s.tRotY - s.rotY) * k - s.vRotY * d) * dt;
          s.rotY += s.vRotY * dt;
          s.vRotX += ((s.tRotX - s.rotX) * k - s.vRotX * d) * dt;
          s.rotX += s.vRotX * dt;
          s.vShake += (-s.shake * 420 - s.vShake * 18) * dt;
          s.shake += s.vShake * dt;

          if (Math.abs(s.lift) > 0.02 || Math.abs(s.rotY) > 0.02 || Math.abs(s.shake) > 0.02 || Math.abs(s.vLift) > 0.02) {
            s.el.style.transform =
              "translate3d(" + s.shake.toFixed(2) + "px," + s.lift.toFixed(2) + "px,0) " +
              "rotateY(" + s.rotY.toFixed(2) + "deg) rotateX(" + s.rotX.toFixed(2) + "deg)";
          }
        }

        // Clay chips spring scatter & return
        for (var c = 0; c < chipSprings.length; c++) {
          var cs = chipSprings[c];
          cs.vx += (-cs.x * 110 - cs.vx * 9) * dt;
          cs.vy += (-cs.y * 140 - cs.vy * 10) * dt;
          cs.vr += (-cs.r * 95 - cs.vr * 8) * dt;
          cs.x += cs.vx * dt;
          cs.y += cs.vy * dt;
          cs.r += cs.vr * dt;
          if (Math.abs(cs.x) > 0.05 || Math.abs(cs.y) > 0.05 || Math.abs(cs.r) > 0.05) {
            cs.el.style.transform = "translate3d(" + cs.x.toFixed(1) + "px," + cs.y.toFixed(1) + "px,0) rotate(" + cs.r.toFixed(1) + "deg)";
          }
        }

        // Die bounce gravity physics
        if (diePhys.active && dieBody) {
          diePhys.vy += 1280 * dt;
          diePhys.y += diePhys.vy * dt;
          diePhys.x += diePhys.vx * dt;
          diePhys.vx *= 0.94;
          diePhys.rot += diePhys.vrot * dt;
          diePhys.vrot *= 0.95;
          if (diePhys.y > 0) {
            diePhys.y = 0;
            if (Math.abs(diePhys.vy) > 45) {
              diePhys.vy = -diePhys.vy * 0.48;
            } else {
              diePhys.vy = 0;
              diePhys.vrot = 0;
              diePhys.rot = Math.round(diePhys.rot / 90) * 90;
              diePhys.x *= 0.7;
              if (Math.abs(diePhys.x) < 0.4) {
                diePhys.x = 0;
                diePhys.active = false;
              }
            }
          }
          dieBody.style.transform = "translate3d(" + diePhys.x.toFixed(1) + "px," + diePhys.y.toFixed(1) + "px,0) rotate(" + diePhys.rot.toFixed(1) + "deg)";
        }

        requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
  }

  function initReaderAtmosphereAndPageTurn() {
    var root = document.documentElement;
    var modes = ["pure", "warm", "rain"];
    var prefersReduced = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false;

    var cur = root.getAttribute("data-ambient") || "pure";
    if (modes.indexOf(cur) < 0) cur = "pure";

    function syncAmbButtons() {
      document.querySelectorAll("[data-set-ambient]").forEach(function (btn) {
        const active = btn.dataset.setAmbient === cur;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-pressed",String(active));
      });
    }
    // Only a wide window in winter-rain mode needs a renderer. A late decode
    // after a theme change, a fold or a slow connection cannot reopen the pane.
    const glassHost = document.getElementById("readerAmbientRain");
    const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
    let rendererLoad, rainSurface, rainImage, generation = 0;
    function loadGlass() {
      if (window.StudyRain) return Promise.resolve(window.StudyRain);
      if (!rendererLoad) rendererLoad = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "rain-glass.js";
        script.onload = () => resolve(window.StudyRain);
        script.onerror = () => { script.remove(); rendererLoad = null; reject(); };
        document.head.appendChild(script);
      });
      return rendererLoad;
    }
    function syncGlass(active) {
      const key = ++generation;
      if (!active || !glassHost || motionQuery.matches) {
        rainSurface?.configure(null);
        return;
      }
      if (!rainImage) {
        rainImage = new Image();
        rainImage.src = "./assets/study/bg_tokyo_neon.jpg";
      }
      Promise.all([loadGlass(), rainImage.decode()]).then(([api]) => {
        if (key !== generation || !api) return;
        rainSurface ||= api.makeSurface(glassHost, true);
        rainSurface.configure(rainImage, false);
      }).catch(() => {
        if (key === generation) { rainImage = null; rainSurface?.configure(null); }
      });
    }
    function syncRoomPlate() {
      var theme = root.getAttribute("data-theme");
      var scene = root.getAttribute("data-room") || "tokyo";
      var light = root.getAttribute("data-room-light") || "on";
      var amb = root.getAttribute("data-ambient") || "warm";
      var wide = window.innerWidth > 960;
      var save = navigator.connection && navigator.connection.saveData;
      if (!wide || save || amb === "pure" || (amb !== "rain" && theme !== "dark" && theme !== "oled")) {
        syncGlass(false);
        root.removeAttribute("data-room-photo");
        return;
      }
      var file = "bg_tokyo_warm.jpg";
      if (amb === "rain") file = "bg_tokyo_neon.jpg";
      else if (scene === "locker" || scene === "ginza") file = light === "off" ? "bg_locker_dim.jpg" : "bg_locker_warm.jpg";
      else if (scene === "mayfair") file = light === "off" ? "bg_mayfair_dim.jpg" : "bg_mayfair_warm.jpg";
      else if (scene === "manhattan") file = light === "off" ? "bg_manhattan_dim.jpg" : "bg_manhattan_warm.jpg";
      else file = light === "off" ? "bg_tokyo_neon.jpg" : "bg_tokyo_warm.jpg";
      root.style.setProperty("--room-plate", "url('./assets/study/" + file + "')");
      root.setAttribute("data-room-photo", "1");
      syncGlass(amb === "rain");
    }
    syncAmbButtons();
    syncRoomPlate();
    window.addEventListener("mag-theme-change", syncRoomPlate);
    let resizeFrame = 0;
    window.addEventListener("resize", () => {
      if (resizeFrame) return;
      resizeFrame = requestAnimationFrame(() => { resizeFrame = 0; syncRoomPlate(); });
    }, {passive:true});
    navigator.connection?.addEventListener?.("change", syncRoomPlate);
    motionQuery.addEventListener?.("change", () => {
      prefersReduced = motionQuery.matches;
      syncRoomPlate();
    });
    {
      var roomPlate = document.getElementById("roomPlate");
      var roomTick = false;
      window.addEventListener("scroll", function () {
        if (prefersReduced || !roomPlate || root.getAttribute("data-room-photo") !== "1" || roomTick) return;
        roomTick = true;
        requestAnimationFrame(function () {
          roomTick = false;
          if (document.hidden) return;
          var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
          var p = Math.max(0, Math.min(1, (window.scrollY || 0) / max));
          roomPlate.style.setProperty("--room-y", (36 + p * 10).toFixed(2) + "%");
        });
      }, { passive: true });
    }

    var ICO_MUTE = '<svg class="ed-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.2h2.4L8.6 3.5v9L5.4 9.8H3V6.2Z"/><path d="M11.2 6.2l2.5 3.6M13.7 6.2l-2.5 3.6"/></svg>';
    var ICO_SOUND = '<svg class="ed-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.2h2.4L8.6 3.5v9L5.4 9.8H3V6.2Z"/><path d="M11 5.8a3.2 3.2 0 0 1 0 4.4"/><path d="M12.7 4.2a5.4 5.4 0 0 1 0 7.6"/></svg>';

    const readingSound = window.StudySound?.attach(document.getElementById("readerAudioToggle"), ICO_SOUND, ICO_MUTE);

    document.querySelectorAll("[data-set-ambient]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const next = btn.dataset.setAmbient;
        if (!modes.includes(next) || cur === next) return;
        cur = next;
        root.setAttribute("data-ambient", cur);
        try { localStorage.setItem("mag-ambient", cur); } catch (e) {}
        syncAmbButtons();
        syncRoomPlate();
        readingSound?.scene();
      });
    });

  }

  function boot() {
    initShell();
    const setCurrency = initAaPanel();
    initTriCurrencySwitcher(setCurrency);
    initInlineEntities();
    window.DeepReadJourney.init();
    initReadingProgress();
    initBookmarks();
    initSearch();
    initDashboard();
    if (document.prerendering) document.addEventListener("prerenderingchange",initVisitorStats,{once:true});
    else initVisitorStats();
    initStudyBookshelf();
    initReaderAtmosphereAndPageTurn();

    Object.keys(SANDBOX_REGISTRY).forEach(function (key) {
      var mount = document.getElementById("sandbox-" + key);
      if (mount) SANDBOX_REGISTRY[key](mount);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
"""


def build_site(book_dir: Path, out_dir: Path) -> None:
    episodes_dir = book_dir / "episodes"
    assets_src = book_dir / "assets"
    assets_dst = out_dir / "assets"

    out_dir.mkdir(parents=True, exist_ok=True)
    assets_dst.mkdir(parents=True, exist_ok=True)

    # Copy nested visual assets and the opt-in study sound effects.
    copied_assets = 0
    available_assets: set[str] = set()
    if assets_src.exists():
        for img in sorted(assets_src.rglob("*")):
            if img.is_file() and img.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp", ".svg", ".mp3"}:
                rel = img.relative_to(assets_src)
                target_file = assets_dst / rel
                target_file.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(img, target_file)
                available_assets.add(rel.as_posix())
                copied_assets += 1

    # Load per-book configuration from book.json (volumes, sandboxes, entities)
    book_cfg = load_book_config(book_dir)
    book_entities = book_cfg.get("entities", [])

    # Load and convert episodes (gracefully handles partial or full 24-episode directories)
    episodes = load_episodes(episodes_dir)

    # Remove stale ep*.html that no longer exist
    valid_ep_files = {ep.out_filename for ep in episodes}
    for old_ep in out_dir.glob("ep*.html"):
        if old_ep.name not in valid_ep_files:
            old_ep.unlink()

    # Build extensible docs/library.json
    library_payload = {
        "publisher": "天价赌局 · 深度阅读书架",
        "active_slug": BOOKS_CATALOG[0]["slug"],
        "books": [
            {
                **b,
                "rendered_episodes": len(episodes) if b["slug"] == "tokeru-daio-paper" else (b["planned_episodes"] if b["status"] == "published" else 0),
                "sandboxes_count": sum(1 for e in episodes if e.has_sandbox) if b["slug"] == "tokeru-daio-paper" else (3 if b["slug"] == "mizuhara-homeplate" else 0),
                "volumes": [
                    {
                        "vol_id": v["vol_id"],
                        "title": v["full_title"],
                        "cover_image": f"./assets/{v['cover_file']}" if v["cover_file"] in available_assets else "",
                    }
                    for v in VOLUMES_CATALOG
                ]
                if b["slug"] == "tokeru-daio-paper"
                else (
                    [
                        {"vol_id": "vol1", "title": "第 01–04 章：第一卷｜球场边的暗账", "cover_image": ""},
                        {"vol_id": "vol2", "title": "第 05–08 章：第二卷｜证物、谎言与落槌", "cover_image": ""},
                    ]
                    if b["slug"] == "mizuhara-homeplate"
                    else []
                ),
            }
            for b in BOOKS_CATALOG
        ],
    }

    # Build static full-text search index (docs/search_index.json)
    search_payload = _build_search_index(episodes)

    # Write static assets & data JSON
    for script in SCRIPTS:
        shutil.copy2(Path(__file__).with_name(script), out_dir / script)
    (out_dir / ".nojekyll").write_text("", encoding="utf-8")
    share_css = (TOOLS_DIR / "reader-share.css").read_text(encoding="utf-8")
    (out_dir / "style.css").write_text(STYLE_CSS.strip() + "\n" + share_css, encoding="utf-8")
    share_js = (TOOLS_DIR / "reader-share.js").read_text(encoding="utf-8")
    codes = (TOOLS_DIR / "share-qr.json").read_text(encoding="utf-8").strip()
    (out_dir / "reader-share.js").write_text(
        share_js.replace("/* PUBLIC_QR */ {}", codes), encoding="utf-8")
    (out_dir / "sandboxes.js").write_text(SANDBOXES_JS.strip() + "\n", encoding="utf-8")
    (out_dir / "library.json").write_text(
        json.dumps(library_payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    (out_dir / "search_index.json").write_text(
        json.dumps(search_payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )

    # Write index.html, bookshelf.html, dashboard.html, and each episode page
    (out_dir / "index.html").write_text(
        render_bookshelf_page(episodes, available_assets), encoding="utf-8"
    )
    (out_dir / "bookshelf.html").write_text(
        render_index_page(episodes, available_assets), encoding="utf-8"
    )
    (out_dir / "dashboard.html").write_text(
        render_dashboard_page(episodes), encoding="utf-8"
    )
    for idx, ep in enumerate(episodes):
        ep_html = render_episode_page(ep, episodes, idx, book_entities=book_entities)
        (out_dir / ep.out_filename).write_text(reserve_illustrations(ep_html, out_dir), encoding="utf-8")

    # Build Book 2 (《本垒失守》) cleanly into docs/mizuhara/
    if (ROOT / "examples" / "mizuhara-homeplate" / "book2_data.json").is_file():
        build_book2_public(out_dir)
    pack_books(out_dir, full_edition=book_dir.resolve() == DEFAULT_BOOK_DIR.resolve())

    sandbox_hits = sum(1 for ep in episodes if ep.has_sandbox)
    print(f"[OK] Built static magazine platform at: {out_dir}")
    print(f"     Episodes rendered : {len(episodes)}")
    print(f"     Sandboxes mounted : {sandbox_hits} / {len(SANDBOX_CATALOG)}")
    print(f"     Search chunks     : {len(search_payload['entries'])}")
    print(f"     Assets copied     : {copied_assets}")
    if not episodes:
        print("[INFO] `episodes/` currently has no Markdown files; generated cover & dashboard shell.")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Build zero-backend static interactive magazine platform into `docs/`."
    )
    parser.add_argument(
        "--book-dir",
        type=Path,
        default=DEFAULT_BOOK_DIR,
        help="Book directory containing `episodes/` and `assets/` (default: examples/tokeru-daio-paper)",
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=DEFAULT_OUT_DIR,
        help="Static site output directory (default: docs/)",
    )
    args = parser.parse_args()
    build_site(args.book_dir.resolve(), args.out_dir.resolve())


if __name__ == "__main__":
    main()
