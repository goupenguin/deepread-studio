#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build_site.py — Zero-Backend Static Interactive Magazine Generator.

Pure Python standard library (zero third-party Markdown dependencies).
Converts `examples/<slug>/episodes/*.md` and `assets/*.png` into a standalone,
GitHub Pages-ready editorial reading site under `docs/`:
  - docs/index.html
  - docs/ep01.html .. docs/ep12.html
  - docs/assets/*.png
  - docs/style.css
  - docs/sandboxes.js
  - docs/.nojekyll

Usage:
  python tools/build_site.py
  python tools/build_site.py --book-dir examples/tokeru-daio-paper --out-dir docs
"""

from __future__ import annotations

import argparse
import html
import re
import shutil
import sys
from dataclasses import dataclass, field
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_BOOK_DIR = ROOT / "examples" / "tokeru-daio-paper"
DEFAULT_OUT_DIR = ROOT / "docs"
REPO_URL = "https://github.com/goupenguin/deepread-studio"

SANDBOX_CATALOG: dict[str, dict[str, str]] = {
    "ep01": {
        "title": "筹码脱敏与参照点模拟器",
        "subtitle": "拖动赢钱峰值与回撤幅度，看大脑如何把最高点锁成“本来就属于我的钱”",
    },
    "ep02": {
        "title": "“魔法时刻”与大数吞噬实验台",
        "subtitle": "按 1.06% 庄家优势连打 20 / 100 / 500 把，看短期暴涨如何被长期抽水抹平",
    },
    "ep05": {
        "title": "控制错觉小测试",
        "subtitle": "3 道 10 秒直觉选择，测出你在“技能盘”与“随机盘”之间的心理落差",
    },
    "ep06": {
        "title": "多巴胺阈值爬升演示器",
        "subtitle": "滑动累计下注与连赢次数，看单把胃口如何被推高、“想要”与“快乐”如何分叉",
    },
    "ep07": {
        "title": "7 家子公司 106.8 亿抽血交互账本",
        "subtitle": "按时间轴回放 26 次违规拆借，点击子公司核对三币种与四套官方口径",
    },
    "ep09": {
        "title": "四大博彩隐形抽水对比器",
        "subtitle": "输入本金并拖动轮次，对比彩票、赛马、柏青哥与赌场百家乐的资金衰减",
    },
    "ep10": {
        "title": "华克山庄 30 天过山车与冷热共情仪表盘",
        "subtitle": "从 Day 1 的 3000 万到 Day 4 的 9 亿再到 Day 30 归零，看冷静誓言在牌桌前如何瓦解",
    },
    "ep11": {
        "title": "熬夜＋连胜大脑驾驶舱",
        "subtitle": "同时拖动清醒时长、连赢把数与已亏金额，观察理性刹车与冲动油门的实时失衡",
    },
    "ep12": {
        "title": "普通人防失控 6 道“笨规矩”自检清单",
        "subtitle": "逐项勾选个人防线，实时生成评估结果并一键复制防失控契约",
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
    sections: list[SectionAnchor] = field(default_factory=list)
    has_sandbox: bool = False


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

    # Links [label](url)
    def _repl_link(m: re.Match[str]) -> str:
        label = m.group(1)
        href = html.unescape(m.group(2)).strip()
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
                    # Rendered cleanly in the article header hero, skip duplicate H1 in body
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
    # Insert before the second <h2> if present, else after the first <h2>, else at top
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
                sections=converter.sections,
                has_sandbox=(ep_key in SANDBOX_CATALOG),
            )
        )
    return docs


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
    items = [
        f'<a class="nav-item{" active" if active_key == "index" else ""}" href="index.html">'
        '<span class="nav-num">目录</span><span class="nav-label">全书封面与导览</span></a>'
    ]
    for ep in episodes:
        is_active = ep.ep_key == active_key
        badge = '<span class="nav-dot" title="含互动实验台"></span>' if ep.has_sandbox else ""
        items.append(
            f'<a class="nav-item{" active" if is_active else ""}" href="{ep.out_filename}">'
            f'<span class="nav-num">EP {ep.ep_num:02d}</span>'
            f'<span class="nav-label">{html.escape(ep.display_title)}</span>{badge}</a>'
        )
        if is_active and ep.sections:
            sub_links = "".join(
                f'<a class="nav-sub-item" href="#{sec.anchor_id}">{html.escape(sec.title)}</a>'
                for sec in ep.sections
            )
            items.append(f'<div class="nav-sub-list">{sub_links}</div>')

    return (
        '<aside class="sidebar" id="sidebar" aria-label="章节目录">'
        '<div class="sidebar-head">'
        '<a class="brand" href="index.html">'
        '<span class="brand-kicker">非虚构深度连载</span>'
        '<span class="brand-title">熔ける · 大王制纸百亿崩塌实录</span>'
        "</a>"
        '<button type="button" class="sidebar-close" id="sidebarClose" aria-label="关闭目录">✕</button>'
        "</div>"
        '<nav class="sidebar-nav">' + "".join(items) + "</nav>"
        '<div class="sidebar-foot">'
        '<button type="button" class="theme-btn" data-theme-toggle aria-label="切换深浅阅读主题">'
        '<span class="theme-icon">◐</span><span class="theme-text">切换暗房模式</span>'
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
    include_sandboxes: bool = False,
) -> str:
    sidebar_html = _render_sidebar(episodes, active_key)
    sandbox_script = '<script src="sandboxes.js" defer></script>' if include_sandboxes else ""
    return f"""<!DOCTYPE html>
<html lang="zh-CN" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{html.escape(page_title)}</title>
  <link rel="stylesheet" href="style.css">
  <script>
    (function() {{
      try {{
        var saved = localStorage.getItem('mag-theme');
        if (saved === 'dark' || saved === 'light') {{
          document.documentElement.setAttribute('data-theme', saved);
        }}
      }} catch (e) {{}}
    }})();
  </script>
</head>
<body>
  <div class="progress-bar" id="progressBar" aria-hidden="true"></div>

  <header class="mobile-bar">
    <button type="button" class="icon-btn" id="menuToggle" aria-label="打开章节目录">☰ 目录</button>
    <a class="mobile-brand" href="index.html">熔ける · 百亿崩塌实录</a>
    <button type="button" class="icon-btn" data-theme-toggle aria-label="切换深浅主题">◐</button>
  </header>

  <div class="layout">
    {sidebar_html}
    <main class="main">
      {main_html}
      <footer class="site-footer">
        {footer_nav_html}
        <div class="footer-meta">
          <span>非虚构长文精读 · 井川意高《熔ける》双册深度档案</span>
          <a class="gh-link" href="{REPO_URL}" target="_blank" rel="noopener noreferrer" aria-label="GitHub 仓库" title="GitHub">
            {GITHUB_SVG}
          </a>
        </div>
      </footer>
    </main>
  </div>

  <div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-hidden="true">
    <button type="button" class="lightbox-close" id="lightboxClose" aria-label="关闭大图">✕</button>
    <div class="lightbox-inner">
      <img id="lightboxImg" src="" alt="">
      <p id="lightboxCaption"></p>
    </div>
  </div>

  {sandbox_script}
  <script>
    (function() {{
      var root = document.documentElement;
      var bar = document.getElementById('progressBar');
      var sidebar = document.getElementById('sidebar');
      var backdrop = document.getElementById('sidebarBackdrop');

      function syncThemeLabels() {{
        var isDark = root.getAttribute('data-theme') === 'dark';
        document.querySelectorAll('.theme-text').forEach(function(el) {{
          el.textContent = isDark ? '切换纸墨浅色' : '切换暗房模式';
        }});
      }}

      function toggleTheme() {{
        var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        root.setAttribute('data-theme', next);
        try {{ localStorage.setItem('mag-theme', next); }} catch (e) {{}}
        syncThemeLabels();
        window.dispatchEvent(new CustomEvent('mag-theme-change', {{ detail: {{ theme: next }} }}));
      }}

      document.querySelectorAll('[data-theme-toggle]').forEach(function(btn) {{
        btn.addEventListener('click', toggleTheme);
      }});
      syncThemeLabels();

      function closeSidebar() {{
        sidebar.classList.remove('open');
        backdrop.classList.remove('open');
      }}
      var menuBtn = document.getElementById('menuToggle');
      var closeBtn = document.getElementById('sidebarClose');
      if (menuBtn) menuBtn.addEventListener('click', function() {{
        sidebar.classList.add('open');
        backdrop.classList.add('open');
      }});
      if (closeBtn) closeBtn.addEventListener('click', closeSidebar);
      if (backdrop) backdrop.addEventListener('click', closeSidebar);
      sidebar.querySelectorAll('a').forEach(function(a) {{
        a.addEventListener('click', closeSidebar);
      }});

      function updateProgress() {{
        var doc = document.documentElement;
        var scrollTop = doc.scrollTop || document.body.scrollTop;
        var maxScroll = doc.scrollHeight - doc.clientHeight;
        var pct = maxScroll > 0 ? Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100)) : 0;
        if (bar) bar.style.width = pct.toFixed(2) + '%';
      }}
      window.addEventListener('scroll', updateProgress, {{ passive: true }});
      window.addEventListener('resize', updateProgress);
      updateProgress();

      // Lightbox
      var lb = document.getElementById('lightbox');
      var lbImg = document.getElementById('lightboxImg');
      var lbCap = document.getElementById('lightboxCaption');
      var lbClose = document.getElementById('lightboxClose');

      function openLightbox(src, caption) {{
        lbImg.src = src;
        lbImg.alt = caption || '';
        lbCap.textContent = caption || '';
        lb.classList.add('open');
        lb.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
      }}
      function closeLightbox() {{
        lb.classList.remove('open');
        lb.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
      }}
      document.querySelectorAll('.figure-trigger').forEach(function(btn) {{
        btn.addEventListener('click', function() {{
          openLightbox(btn.getAttribute('data-lightbox-src'), btn.getAttribute('data-lightbox-caption'));
        }});
      }});
      if (lbClose) lbClose.addEventListener('click', closeLightbox);
      if (lb) lb.addEventListener('click', function(e) {{
        if (e.target === lb) closeLightbox();
      }});
      document.addEventListener('keydown', function(e) {{
        if (e.key === 'Escape') {{
          closeLightbox();
          closeSidebar();
        }}
      }});
    }})();
  </script>
</body>
</html>
"""


def render_index_page(episodes: list[EpisodeDoc]) -> str:
    total_chars = sum(ep.char_count for ep in episodes)
    total_mins = sum(ep.reading_minutes for ep in episodes)
    sandbox_count = sum(1 for ep in episodes if ep.has_sandbox)

    if episodes:
        cards = []
        for ep in episodes:
            sandbox_tag = (
                f'<span class="card-pill">互动实验 · {html.escape(SANDBOX_CATALOG[ep.ep_key]["title"])}</span>'
                if ep.has_sandbox
                else ""
            )
            cards.append(
                f'<a class="episode-card" href="{ep.out_filename}">'
                '<div class="episode-card-top">'
                f'<span class="episode-kicker">EP {ep.ep_num:02d}</span>'
                f'<span class="episode-meta">约 {ep.reading_minutes} 分钟</span>'
                "</div>"
                f'<h2 class="episode-card-title">{html.escape(ep.display_title)}</h2>'
                f'<p class="episode-card-excerpt">{html.escape(ep.excerpt)}</p>'
                f'<div class="episode-card-foot">{sandbox_tag}<span class="read-more">开始阅读 →</span></div>'
                "</a>"
            )
        grid_html = '<div class="episode-grid">' + "".join(cards) + "</div>"
        start_btn = f'<a class="hero-cta" href="{episodes[0].out_filename}">从第 01 集开始阅读 →</a>'
        footer_nav = (
            '<div class="footer-nav">'
            '<span class="footer-spacer"></span>'
            f'<a class="footer-btn primary" href="{episodes[0].out_filename}">开始阅读：第 {episodes[0].ep_num:02d} 集 →</a>'
            "</div>"
        )
    else:
        grid_html = (
            '<div class="empty-state">'
            "<h2>连载排版筹备中</h2>"
            "<p>当前目录尚未放入分集文稿，正文就绪后刷新站点即可呈现全部章节与交互实验台。</p>"
            "</div>"
        )
        start_btn = ""
        footer_nav = '<div class="footer-nav"><a class="footer-btn" href="index.html">回到目录</a></div>'

    main_html = f"""
      <div class="cover-wrap">
        <header class="cover-hero">
          <div class="cover-eyebrow">非虚构长文深度连载 · 双册纪实与调查卷宗对照</div>
          <h1 class="cover-title">熔ける：百亿日元是如何融化在牌桌上的</h1>
          <p class="cover-lead">
            大王制纸前会长井川意高在 16 个月内从 7 家子公司违规拆借 106.8 亿日元（=1.335 亿美元=9.08 亿人民币），
            随后入狱、复赌、彻底失去三代祖业。本连载将《熔ける》与续篇《熔ける 再び》放进调查委员会报告、
            东京地检起诉书与行为心理学研究的交叉视野里，逐章拆开一场精英失控的完整链条。
          </p>
          <div class="cover-stats">
            <div class="stat-box"><strong>{len(episodes)}</strong><span>完整分集</span></div>
            <div class="stat-box"><strong>{total_chars:,}</strong><span>中文精读字数</span></div>
            <div class="stat-box"><strong>{sandbox_count}</strong><span>原生互动实验台</span></div>
            <div class="stat-box"><strong>≈ {total_mins} 分钟</strong><span>全篇预计阅读</span></div>
          </div>
          <div class="cover-note">全篇金额统一换算基准：1 美元 = 80 日元 = 6.8 人民币</div>
          {start_btn}
        </header>

        <section class="toc-section" aria-label="全部章节">
          <div class="section-bar">
            <h2>全书章节目录</h2>
            <span>点击任意一集进入沉浸阅读</span>
          </div>
          {grid_html}
        </section>
      </div>
    """

    return _render_shell(
        page_title="熔ける：百亿日元是如何融化在牌桌上的 · 非虚构深度连载",
        episodes=episodes,
        active_key="index",
        main_html=main_html,
        footer_nav_html=footer_nav,
        include_sandboxes=False,
    )


def render_episode_page(ep: EpisodeDoc, episodes: list[EpisodeDoc], idx: int) -> str:
    prev_ep = episodes[idx - 1] if idx > 0 else None
    next_ep = episodes[idx + 1] if idx + 1 < len(episodes) else None

    prev_link = (
        f'<a class="footer-btn" href="{prev_ep.out_filename}">← 上一集：EP {prev_ep.ep_num:02d}</a>'
        if prev_ep
        else '<a class="footer-btn" href="index.html">← 回到目录</a>'
    )
    mid_link = '<a class="footer-btn subtle" href="index.html">回到目录</a>'
    next_link = (
        f'<a class="footer-btn primary" href="{next_ep.out_filename}">下一集：EP {next_ep.ep_num:02d} →</a>'
        if next_ep
        else '<a class="footer-btn primary" href="index.html">已至终章 · 回到目录</a>'
    )

    footer_nav = f'<div class="footer-nav">{prev_link}{mid_link}{next_link}</div>'
    sandbox_pill = (
        '<span class="meta-pill accent">含互动实验台</span>' if ep.has_sandbox else ""
    )

    main_html = f"""
      <article class="article-wrap">
        <header class="article-header">
          <div class="article-meta">
            <span class="meta-pill">EP {ep.ep_num:02d} / {len(episodes):02d}</span>
            <span class="meta-text">约 {ep.reading_minutes} 分钟阅读 · {ep.char_count:,} 字</span>
            {sandbox_pill}
          </div>
          <h1 class="article-title">{html.escape(ep.display_title)}</h1>
        </header>

        <div class="article-body">
          {ep.html_body}
        </div>
      </article>
    """

    return _render_shell(
        page_title=f"EP {ep.ep_num:02d}｜{ep.display_title} · 熔ける",
        episodes=episodes,
        active_key=ep.ep_key,
        main_html=main_html,
        footer_nav_html=footer_nav,
        include_sandboxes=ep.has_sandbox,
    )


STYLE_CSS = r"""/* Editorial Non-Fiction Longform Magazine Theme */
:root {
  --bg: #faf8f4;
  --surface: #ffffff;
  --surface-alt: #f3efe7;
  --ink: #1f1c18;
  --ink-soft: #433e37;
  --muted: #6e675d;
  --border: #e6dfd4;
  --border-strong: #d4cab9;
  --accent: #b33a2b;
  --accent-soft: rgba(179, 58, 43, 0.10);
  --amber: #b45309;
  --emerald: #15803d;
  --blue: #1d4ed8;
  --shadow-sm: 0 2px 10px rgba(31, 28, 24, 0.05);
  --shadow-md: 0 12px 32px rgba(31, 28, 24, 0.08);
  --font-serif: "Noto Serif SC", "Source Han Serif SC", "Songti SC", "STSong", "SimSun", Georgia, serif;
  --font-sans: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", system-ui, -apple-system, sans-serif;
  --font-mono: ui-monospace, "Cascadia Code", "SFMono-Regular", Menlo, Consolas, monospace;
  --sidebar-w: 286px;
}

html[data-theme="dark"] {
  --bg: #111318;
  --surface: #171a21;
  --surface-alt: #1e232d;
  --ink: #ece8e1;
  --ink-soft: #cbc5bc;
  --muted: #959ba8;
  --border: #282e3a;
  --border-strong: #394152;
  --accent: #e06c58;
  --accent-soft: rgba(224, 108, 88, 0.16);
  --amber: #f59e0b;
  --emerald: #34d399;
  --blue: #60a5fa;
  --shadow-sm: 0 2px 12px rgba(0, 0, 0, 0.28);
  --shadow-md: 0 16px 38px rgba(0, 0, 0, 0.42);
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
  padding: 0 14px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.mobile-brand {
  font-family: var(--font-serif);
  font-weight: 700;
  font-size: 15px;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.icon-btn {
  appearance: none;
  background: var(--surface-alt);
  color: var(--ink);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 6px 11px;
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
  padding: 22px 18px 16px;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.brand {
  display: flex;
  flex-direction: column;
  gap: 4px;
  color: var(--ink);
}
.brand:hover { text-decoration: none; }

.brand-kicker {
  font-size: 11px;
  letter-spacing: 0.12em;
  color: var(--accent);
  font-weight: 700;
}

.brand-title {
  font-family: var(--font-serif);
  font-size: 16.5px;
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

.sidebar-nav {
  flex: 1;
  overflow-y: auto;
  padding: 12px 10px 18px;
}

.nav-item {
  display: flex;
  align-items: baseline;
  gap: 9px;
  padding: 8px 10px;
  border-radius: 8px;
  color: var(--ink-soft);
  font-size: 13.5px;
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
  letter-spacing: 0.04em;
  color: var(--muted);
  min-width: 38px;
}

.nav-item.active .nav-num { color: var(--accent); }
.nav-label { flex: 1; min-width: 0; }

.nav-dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--amber);
  flex: 0 0 auto;
  align-self: center;
}

.nav-sub-list {
  margin: 2px 0 8px 48px;
  padding-left: 10px;
  border-left: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.nav-sub-item {
  font-size: 12.2px;
  line-height: 1.4;
  color: var(--muted);
  padding: 2px 0;
}
.nav-sub-item:hover { color: var(--ink); text-decoration: none; }

.sidebar-foot {
  padding: 12px 14px;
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
  padding: 46px 36px 72px;
}

/* Cover / Index */
.cover-wrap {
  max-width: 920px;
  margin: 0 auto;
}

.cover-hero {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 18px;
  padding: 40px 42px 36px;
  box-shadow: var(--shadow-sm);
  margin-bottom: 36px;
}

.cover-eyebrow {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.14em;
  color: var(--accent);
  margin-bottom: 12px;
}

.cover-title {
  font-family: var(--font-serif);
  font-size: clamp(28px, 4vw, 40px);
  line-height: 1.28;
  margin: 0 0 18px;
  letter-spacing: -0.01em;
}

.cover-lead {
  font-size: 16.5px;
  line-height: 1.85;
  color: var(--ink-soft);
  margin: 0 0 26px;
  max-width: 720px;
}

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
  padding: 13px 14px;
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

.cover-note {
  font-size: 13px;
  color: var(--muted);
  margin-bottom: 22px;
}

.hero-cta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 11px 22px;
  border-radius: 999px;
  background: var(--accent);
  color: #ffffff;
  font-weight: 700;
  font-size: 14.5px;
}
.hero-cta:hover { text-decoration: none; opacity: 0.92; }

.section-bar {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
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

.episode-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.episode-card {
  display: flex;
  flex-direction: column;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 20px 22px;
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
  margin-bottom: 10px;
}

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
  font-size: 18.5px;
  line-height: 1.4;
  margin: 0 0 10px;
}

.episode-card-excerpt {
  font-size: 14px;
  line-height: 1.7;
  color: var(--muted);
  margin: 0 0 16px;
  flex: 1;
}

.episode-card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding-top: 12px;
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

/* Article Typography (max-width 760px) */
.article-wrap {
  max-width: 760px;
  margin: 0 auto;
}

.article-header {
  padding-bottom: 24px;
  margin-bottom: 30px;
  border-bottom: 1px solid var(--border);
}

.article-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 14px;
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
  margin: 0;
  letter-spacing: -0.01em;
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

.article-body p {
  margin: 0 0 18px;
}

.article-body ul, .article-body ol {
  margin: 0 0 20px;
  padding-left: 1.55em;
}

.article-body li {
  margin-bottom: 8px;
}

.article-body blockquote {
  margin: 22px 0;
  padding: 14px 18px;
  background: var(--surface-alt);
  border-left: 4px solid var(--accent);
  border-radius: 0 10px 10px 0;
  color: var(--ink-soft);
  font-size: 15.5px;
}

.article-body blockquote p:last-child { margin-bottom: 0; }

.article-body code {
  font-family: var(--font-mono);
  font-size: 0.88em;
  background: var(--surface-alt);
  border: 1px solid var(--border);
  padding: 1px 6px;
  border-radius: 5px;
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
.editorial-figure {
  margin: 30px 0;
  text-align: center;
}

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

.figure-trigger img {
  display: block;
  width: 100%;
  height: auto;
}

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

.editorial-figure figcaption {
  margin-top: 10px;
  font-size: 13px;
  color: var(--muted);
}

.lightbox {
  display: none;
  position: fixed;
  inset: 0;
  z-index: 200;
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

.lightbox-inner p {
  margin: 0;
  color: #e2e8f0;
  font-size: 13.5px;
  text-align: center;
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

.sb-btn:hover { border-color: var(--accent); color: var(--accent); }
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

.sb-canvas {
  display: block;
  width: 100%;
  height: 220px;
}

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

.sb-quiz-opts {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 12px 0;
}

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

.sb-check-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin: 12px 0;
}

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

.sb-check-item.checked {
  border-color: var(--emerald);
}

/* Footer */
.site-footer {
  max-width: 760px;
  margin: 56px auto 0;
  padding-top: 26px;
  border-top: 1px solid var(--border);
}

.cover-wrap + .site-footer { max-width: 920px; }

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
@media (max-width: 1024px) {
  .mobile-bar { display: flex; }
  .sidebar {
    transform: translateX(-102%);
    transition: transform 0.22s ease;
    box-shadow: var(--shadow-md);
  }
  .sidebar.open { transform: translateX(0); }
  .sidebar-close { display: inline-block; }
  .sidebar-backdrop.open { display: block; }
  .main { margin-left: 0; padding: 28px 18px 56px; }
  .cover-hero { padding: 26px 22px; }
  .cover-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .episode-grid { grid-template-columns: 1fr; }
}
"""


SANDBOXES_JS = r"""/* Interactive Reading Experiments (Zero external dependencies) */
(function () {
  "use strict";

  var FX_USD_PER_JPY = 1 / 80;
  var FX_CNY_PER_JPY = 6.8 / 80;

  function fmt(n, digits) {
    var d = digits === undefined ? 2 : digits;
    return Number(n.toFixed(d)).toString();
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

  function themeColors() {
    var isDark = document.documentElement.getAttribute("data-theme") === "dark";
    return {
      grid: isDark ? "rgba(255,255,255,0.10)" : "rgba(31,28,24,0.10)",
      zero: isDark ? "rgba(255,255,255,0.30)" : "rgba(31,28,24,0.32)",
      text: isDark ? "#b8becb" : "#5e574e",
      accent: isDark ? "#e06c58" : "#b33a2b",
      amber: isDark ? "#f59e0b" : "#b45309",
      emerald: isDark ? "#34d399" : "#15803d",
      blue: isDark ? "#60a5fa" : "#1d4ed8",
      purple: isDark ? "#c084fc" : "#7e22ce"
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

  /* 1. EP01: 筹码脱敏与参照点模拟器 */
  function initEp01(el) {
    el.innerHTML =
      '<div class="sb-btn-row">' +
      '  <button type="button" class="sb-btn active" data-p="20,0">刚赢到 20 亿</button>' +
      '  <button type="button" class="sb-btn" data-p="20,40">回吐四成（剩 12 亿）</button>' +
      '  <button type="button" class="sb-btn" data-p="20,85">跌回本金边缘（剩 3 亿）</button>' +
      '</div>' +
      '<div class="sb-grid">' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>曾摸到的赢钱峰值</span><span class="sb-val" id="ep01PeakLbl">20 亿日元</span></div>' +
      '    <input class="sb-range" id="ep01Peak" type="range" min="2" max="40" step="1" value="20">' +
      '  </div>' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>从峰值回撤幅度</span><span class="sb-val" id="ep01DropLbl">0%</span></div>' +
      '    <input class="sb-range" id="ep01Drop" type="range" min="0" max="95" step="5" value="0">' +
      '  </div>' +
      '</div>' +
      '<div class="sb-kpi-grid">' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">手里实剩筹码</div><div class="sb-kpi-v" id="ep01Now">-</div><div class="sb-kpi-sub" id="ep01NowFx"></div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">大脑记账的“亏损”</div><div class="sb-kpi-v" id="ep01Loss">-</div><div class="sb-kpi-sub" id="ep01LossFx"></div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">追损加倍冲动</div><div class="sb-kpi-v" id="ep01Urge">-</div><div class="sb-kpi-sub" id="ep01Mult"></div></div>' +
      '</div>' +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>筹码脱敏与“赢回最高点”执念</span><span id="ep01Pct">12%</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep01Bar" style="width:12%"></div></div>' +
      '</div>' +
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

  /* 2. EP02: “魔法时刻”与大数吞噬实验台 */
  function initEp02(el) {
    el.innerHTML =
      '<div class="sb-btn-row">' +
      '  <button type="button" class="sb-btn primary" data-run="20">连打 20 把</button>' +
      '  <button type="button" class="sb-btn" data-run="100">连打 100 把</button>' +
      '  <button type="button" class="sb-btn" data-run="500">连打 500 把</button>' +
      '  <button type="button" class="sb-btn" id="ep02Reset">重置清零</button>' +
      '</div>' +
      '<div class="sb-canvas-wrap"><canvas class="sb-canvas" id="ep02Canvas"></canvas></div>' +
      '<div class="sb-kpi-grid">' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">累计局数</div><div class="sb-kpi-v" id="ep02Hands">0 把</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">途中最高盈利（魔法时刻）</div><div class="sb-kpi-v" id="ep02Peak">+0 万日元</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">当前净盈亏（每把 1000 万）</div><div class="sb-kpi-v" id="ep02Now">0 万日元</div></div>' +
      '</div>' +
      '<div class="sb-note" id="ep02Note">点击上方按钮，按百家乐真实庄家概率（胜 45.86% 扣 5% 水、负 44.62%、和 9.52%，长期庄家优势 1.06%）模拟实战曲线。</div>';

    var canvas = el.querySelector("#ep02Canvas");
    var history = [0];
    var stakeWan = 1000; // 每把 1000 万日元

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

      function sx(idx) {
        return pad.l + (n <= 1 ? 0 : (idx / (n - 1)) * (w - pad.l - pad.r));
      }
      function sy(val) {
        return pad.t + ((maxV - val) / (maxV - minV)) * (h - pad.t - pad.b);
      }

      // Grid & zero line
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

      // Expected drift line (-1.06% per hand)
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = col.amber;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(sx(0), sy(0));
      ctx.lineTo(sx(n - 1), sy(-(n - 1) * stakeWan * 0.0106));
      ctx.stroke();
      ctx.restore();

      // Actual path
      ctx.strokeStyle = col.accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (var j = 0; j < n; j++) {
        var px = sx(j), py = sy(history[j]);
        if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Peak dot
      if (peakV > 0) {
        ctx.fillStyle = col.emerald;
        ctx.beginPath();
        ctx.arc(sx(peakIdx), sy(peakV), 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Labels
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

  /* 3. EP05: 控制错觉小测试 */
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

  /* 4. EP06: 多巴胺阈值爬升演示器 */
  function initEp06(el) {
    el.innerHTML =
      '<div class="sb-grid">' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>累计下注总流水</span><span class="sb-val" id="ep06VolLbl">1 亿日元</span></div>' +
      '    <input class="sb-range" id="ep06Vol" type="range" min="1" max="100" step="1" value="1">' +
      '  </div>' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>大额刺激/连赢轮次</span><span class="sb-val" id="ep06StreakLbl">2 次</span></div>' +
      '    <input class="sb-range" id="ep06Streak" type="range" min="1" max="30" step="1" value="2">' +
      '  </div>' +
      '</div>' +
      '<div class="sb-kpi-grid">' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">重现首次心跳所需单把筹码</div><div class="sb-kpi-v" id="ep06Need">-</div><div class="sb-kpi-sub" id="ep06NeedFx"></div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">“想要”冲动 vs “快乐”实感剪刀差</div><div class="sb-kpi-v" id="ep06Gap">-</div><div class="sb-kpi-sub">差值越大，越停不下来</div></div>' +
      '</div>' +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>🔥 “想要”（追逐下注的渴求强度）</span><span id="ep06WantLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep06WantBar"></div></div>' +
      '</div>' +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>🙂 “快乐”（赢钱瞬间的真实愉悦）</span><span id="ep06LikeLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep06LikeBar"></div></div>' +
      '</div>' +
      '<div class="sb-note" id="ep06Note"></div>';

    var volIn = el.querySelector("#ep06Vol");
    var stIn = el.querySelector("#ep06Streak");

    function render() {
      var vol = Number(volIn.value);
      var st = Number(stIn.value);
      var baseWan = 10; // 初次 10 万日元心跳
      var needWan = Math.round(baseWan * Math.pow(1.22, st) * (1 + vol * 0.28));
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
      wb.style.width = want + "%";
      wb.style.background = "var(--accent)";
      lb.style.width = like + "%";
      lb.style.background = "var(--emerald)";

      el.querySelector("#ep06Note").innerHTML =
        gap < 20
          ? "<strong>早期蜜月期：</strong>小额筹码还能换来真切的兴奋，大脑里的“想要”和“快乐”基本同步。"
          : "<strong>神经耐受与脱钩：</strong>同样是一把 100 万，已经激不起任何波澜。单把胃口被迫推到 <strong>" +
            (cappedWan >= 10000 ? fmt(cappedWan / 10000, 2) + " 亿日元" : cappedWan + " 万日元") +
            "</strong>——嘴上说不觉得快乐了，身体却比任何时候都更“想要”再押一把。";
    }

    volIn.addEventListener("input", render);
    stIn.addEventListener("input", render);
    render();
  }

  /* 5. EP07: 7 家子公司 106.8 亿抽血交互账本 */
  function initEp07(el) {
    var subs = [
      { id: "s1", name: "エリエールペーパーテック（爱璐儿 PaperTech）", amt: 27.5, month: 4, note: "7 家子公司中被违规拆借额最高的一家，单独承担 27.5 亿日元。" },
      { id: "s2", name: "ダイオーペーパーコンバーティング（纸尿裤加工）", amt: 24.5, month: 7, note: "井川年轻时亲手打赢对手的拳头业务，最终反被用来填赌洞。" },
      { id: "s3", name: "大宮製紙（家庭用纸子公司）", amt: 22.8, month: 10, note: "前三家子公司合计抽走 74.8 亿日元，占 106.8 亿总额的 70.0%。" },
      { id: "s4", name: "いわき大王製紙（福岛磐城·经爱璐儿商工迂回）", amt: 22.5, month: 12, note: "部分资金经家族关联公司“爱璐儿商工”迂回划转，规避常规审计。" },
      { id: "s5", name: "エリエールテクセル（不干胶特种纸）", amt: 5.5, month: 14, note: "连体量较小的特种纸子公司也被直接打电话抽血，内控形同虚设。" },
      { id: "s6", name: "赤平製紙（北海道·9月7日事发引爆点）", amt: 3.0, month: 16, note: "2011 年 9 月 6 日最后一笔落地后，次日赤平制纸出纳异常引爆全案。" },
      { id: "s7", name: "富士ペーパーサプライ（家庭纸加工）", amt: 1.0, month: 15, note: "7 家中拆借额最小的一家；七项相加恰好等于 106.8 亿日元，分毫不差。" }
    ];
    var months = [
      "2010.05", "2010.06", "2010.07", "2010.08", "2010.09", "2010.10",
      "2010.11", "2010.12", "2011.01", "2011.02", "2011.03", "2011.04",
      "2011.05", "2011.06", "2011.07", "2011.08", "2011.09"
    ];
    var selectedId = "all";

    el.innerHTML =
      '<div class="sb-box" style="margin-bottom:12px;">' +
      '  <div class="sb-label"><span>时间轴回放（2010.05.12 → 2011.09.06，共 26 次）</span><span class="sb-val" id="ep07DateLbl">截至 2011.09（全案引爆）</span></div>' +
      '  <input class="sb-range" id="ep07Time" type="range" min="1" max="16" step="1" value="16">' +
      '</div>' +
      '<div class="sb-btn-row" id="ep07Filters"></div>' +
      '<div class="sb-ledger-list" id="ep07List"></div>' +
      '<div class="sb-kpi-grid">' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">① 26 次累计拆借</div><div class="sb-kpi-v">106.8 亿日元</div><div class="sb-kpi-sub">=1.335 亿美元=9.08 亿人民币</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">② 公司刑事告发额</div><div class="sb-kpi-v">85.8 亿日元</div><div class="sb-kpi-sub">=1.073 亿美元=7.29 亿人民币</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">③ 事发确认未还残高</div><div class="sb-kpi-v">59.3 亿日元</div><div class="sb-kpi-sub">已还 47.5 亿（含 29 亿抵股）</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">④ 特搜部正式起诉额</div><div class="sb-kpi-v">55.3 亿日元</div><div class="sb-kpi-sub">=6912.5 万美元=4.70 亿人民币</div></div>' +
      '</div>' +
      '<div class="sb-note" id="ep07Note"></div>';

    var timeIn = el.querySelector("#ep07Time");
    var filtersEl = el.querySelector("#ep07Filters");
    var listEl = el.querySelector("#ep07List");
    var noteEl = el.querySelector("#ep07Note");

    function renderFilters() {
      var html = '<button type="button" class="sb-btn' + (selectedId === "all" ? " active" : "") + '" data-f="all">全部 7 家（106.8 亿）</button>';
      subs.forEach(function (s, idx) {
        html += '<button type="button" class="sb-btn' + (selectedId === s.id ? " active" : "") + '" data-f="' + s.id + '">#' + (idx + 1) + " " + s.amt + "亿</button>";
      });
      filtersEl.innerHTML = html;
      filtersEl.querySelectorAll("[data-f]").forEach(function (b) {
        b.addEventListener("click", function () {
          selectedId = b.getAttribute("data-f");
          render();
        });
      });
    }

    function render() {
      renderFilters();
      var mIdx = Number(timeIn.value);
      el.querySelector("#ep07DateLbl").textContent = "截至 " + months[mIdx] + (mIdx === 16 ? "（全案引爆）" : "");
      var activeSum = 0;
      var html = "";
      subs.forEach(function (s) {
        var unlocked = s.month <= mIdx;
        var ratio = unlocked ? 1 : Math.max(0.15, mIdx / s.month);
        var shownAmt = mIdx === 16 ? s.amt : Math.round(s.amt * (unlocked ? 1 : Math.max(0, (mIdx - 1) / s.month)) * 10) / 10;
        activeSum += shownAmt;
        var isSel = selectedId === s.id;
        var isDim = selectedId !== "all" && !isSel;
        var barW = Math.min(100, (shownAmt / 27.5) * 100);
        html +=
          '<button type="button" class="sb-ledger-item' + (isSel ? " selected" : "") + (isDim ? " dimmed" : "") + '" data-sub="' + s.id + '">' +
          '  <div class="sb-ledger-top"><span>' + s.name + '</span><span style="color:var(--accent);">' + fmt(shownAmt, 1) + " 亿日元</span></div>" +
          '  <div class="sb-track" style="height:7px;margin-bottom:5px;"><div class="sb-fill" style="width:' + barW.toFixed(1) + '%;background:' + (s.id === "s6" ? "var(--amber)" : "var(--accent)") + ';"></div></div>' +
          '  <div style="font-size:12px;color:var(--muted);">' + triFromOku(shownAmt) + "</div>" +
          "</button>";
      });
      listEl.innerHTML = html;
      listEl.querySelectorAll("[data-sub]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-sub");
          selectedId = selectedId === id ? "all" : id;
          render();
        });
      });

      var chosen = subs.find(function (x) { return x.id === selectedId; });
      if (chosen) {
        noteEl.innerHTML = "<strong>" + chosen.name + "：</strong>" + triFromOku(chosen.amt) + "（占总额 " + fmt((chosen.amt / 106.8) * 100, 1) + "%）。" + chosen.note;
      } else {
        noteEl.innerHTML = "当前时间节点累计推演拆借约 <strong>" + triFromOku(activeSum) + "</strong>。点击上方任意一家子公司，可单独查看其占比与调查报告档案说明。";
      }
    }

    timeIn.addEventListener("input", render);
    render();
  }

  /* 6. EP09: 四大博彩隐形抽水对比器 */
  function initEp09(el) {
    el.innerHTML =
      '<div class="sb-grid">' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>初始投入本金</span><span class="sb-val" id="ep09CapLbl">100 万日元</span></div>' +
      '    <input class="sb-range" id="ep09Cap" type="range" min="10" max="1000" step="10" value="100">' +
      '  </div>' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>反复投入轮次</span><span class="sb-val" id="ep09RndLbl">10 轮</span></div>' +
      '    <input class="sb-range" id="ep09Rnd" type="range" min="1" max="50" step="1" value="10">' +
      '  </div>' +
      '</div>' +
      '<div class="sb-canvas-wrap"><canvas class="sb-canvas" id="ep09Canvas"></canvas></div>' +
      '<div class="sb-kpi-grid" id="ep09Kpis"></div>' +
      '<div class="sb-note" id="ep09Note"></div>';

    var capIn = el.querySelector("#ep09Cap");
    var rndIn = el.querySelector("#ep09Rnd");
    var canvas = el.querySelector("#ep09Canvas");
    var games = [
      { name: "日本彩票（抽水 55%）", retain: 0.45, colorKey: "accent" },
      { name: "日本赛马（抽水 25%）", retain: 0.75, colorKey: "amber" },
      { name: "柏青哥（抽水 15%）", retain: 0.85, colorKey: "purple" },
      { name: "赌场百家乐（抽水 1.06%）", retain: 0.9894, colorKey: "blue" }
    ];

    function render() {
      var cap = Number(capIn.value);
      var rounds = Number(rndIn.value);
      el.querySelector("#ep09CapLbl").textContent = cap + " 万日元";
      el.querySelector("#ep09RndLbl").textContent = rounds + " 轮";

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

      el.querySelector("#ep09Kpis").innerHTML = kpiHtml;
      var bacAfter = cap * Math.pow(0.9894, rounds);
      el.querySelector("#ep09Note").innerHTML =
        "本金 <strong>" + triFromWan(cap) + "</strong> 循环押注 <strong>" + rounds + " 轮</strong> 后：彩票和赛马几轮就会见底，" +
        "而百家乐表面还剩 <strong>" + fmt(bacAfter, 1) + " 万日元</strong>。正因为 1.06% 看起来最“温和”，赌场才敢让你一小时打 60 把，用超高周转速度把温水煮成沸水。";
    }

    capIn.addEventListener("input", render);
    rndIn.addEventListener("input", render);
    redrawCallbacks.push(render);
    render();
  }

  /* 7. EP10: 华克山庄 30 天过山车与冷热共情仪表盘 */
  function initEp10(el) {
    // 30-day stylized trajectory anchored on real milestones: Day 1 (0.3亿) -> Day 4 (9.0亿) -> Day 30 (0亿)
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
      '</div>' +
      '<div class="sb-box" style="margin-bottom:12px;">' +
      '  <div class="sb-label"><span>华克山庄驻场天数</span><span class="sb-val" id="ep10DayLbl">Day 1</span></div>' +
      '  <input class="sb-range" id="ep10Day" type="range" min="1" max="30" step="1" value="1">' +
      '</div>' +
      '<div class="sb-canvas-wrap"><canvas class="sb-canvas" id="ep10Canvas"></canvas></div>' +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>❄️ 出狱前的“冷静誓言”约束力</span><span id="ep10ColdLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep10ColdBar"></div></div>' +
      '</div>' +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>🔥 牌桌现场的“热态脉冲”</span><span id="ep10HotLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep10HotBar"></div></div>' +
      '</div>' +
      '<div class="sb-note" id="ep10Note"></div>';

    var dayIn = el.querySelector("#ep10Day");
    var canvas = el.querySelector("#ep10Canvas");
    var btns = el.querySelectorAll("[data-day]");

    function render() {
      var day = Number(dayIn.value);
      var bal = curve[day - 1];
      el.querySelector("#ep10DayLbl").textContent = "Day " + day + " · 账面 " + fmt(bal, 1) + " 亿日元";

      var cold = day === 1 ? 82 : day <= 4 ? Math.max(12, 82 - (day - 1) * 23) : day < 28 ? 8 : 65;
      var hot = day === 1 ? 38 : day <= 4 ? Math.min(97, 45 + day * 13) : day < 28 ? Math.max(70, 96 - (day - 4) * 1.1) : 15;

      el.querySelector("#ep10ColdLbl").textContent = Math.round(cold) + "%";
      el.querySelector("#ep10HotLbl").textContent = Math.round(hot) + "%";
      var cb = el.querySelector("#ep10ColdBar");
      var hb = el.querySelector("#ep10HotBar");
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

      // Full ghost curve
      ctx.strokeStyle = col.grid;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (var i = 0; i < 30; i++) {
        if (i === 0) ctx.moveTo(sx(i), sy(curve[i])); else ctx.lineTo(sx(i), sy(curve[i]));
      }
      ctx.stroke();

      // Active curve up to current day
      ctx.strokeStyle = col.accent;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (var j = 0; j < day; j++) {
        if (j === 0) ctx.moveTo(sx(j), sy(curve[j])); else ctx.lineTo(sx(j), sy(curve[j]));
      }
      ctx.stroke();

      // Current marker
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

      var note = el.querySelector("#ep10Note");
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

  /* 8. EP11: 熬夜＋连胜大脑驾驶舱 */
  function initEp11(el) {
    el.innerHTML =
      '<div class="sb-grid">' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>连续清醒小时数</span><span class="sb-val" id="ep11HrLbl">12 小时</span></div>' +
      '    <input class="sb-range" id="ep11Hr" type="range" min="0" max="48" step="2" value="12">' +
      '  </div>' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>连赢把数</span><span class="sb-val" id="ep11WinLbl">2 把</span></div>' +
      '    <input class="sb-range" id="ep11Win" type="range" min="0" max="12" step="1" value="2">' +
      '  </div>' +
      '  <div class="sb-box">' +
      '    <div class="sb-label"><span>累计已亏金额</span><span class="sb-val" id="ep11LossLbl">0 亿日元</span></div>' +
      '    <input class="sb-range" id="ep11Loss" type="range" min="0" max="50" step="2" value="0">' +
      '  </div>' +
      '</div>' +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>🛑 理性刹车（前额叶自控力）</span><span id="ep11BrakeLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep11BrakeBar"></div></div>' +
      '</div>' +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>⚡ 损失痛感（对风险的警觉）</span><span id="ep11PainLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep11PainBar"></div></div>' +
      '</div>' +
      '<div class="sb-meter-row">' +
      '  <div class="sb-meter-head"><span>🚀 冲动油门（加注与翻盘冲动）</span><span id="ep11GasLbl">-</span></div>' +
      '  <div class="sb-track"><div class="sb-fill" id="ep11GasBar"></div></div>' +
      '</div>' +
      '<div class="sb-note" id="ep11Note"></div>';

    var hrIn = el.querySelector("#ep11Hr");
    var winIn = el.querySelector("#ep11Win");
    var lossIn = el.querySelector("#ep11Loss");

    function render() {
      var hr = Number(hrIn.value);
      var win = Number(winIn.value);
      var loss = Number(lossIn.value);

      var brake = Math.max(5, Math.round(96 - hr * 1.55 - win * 1.8 - loss * 0.55));
      var pain = Math.max(6, Math.round(92 - hr * 1.15 - win * 3.0 - loss * 0.85));
      var gas = Math.min(99, Math.round(18 + hr * 0.95 + win * 4.2 + loss * 1.05));

      el.querySelector("#ep11HrLbl").textContent = hr + " 小时";
      el.querySelector("#ep11WinLbl").textContent = win + " 把";
      el.querySelector("#ep11LossLbl").textContent = loss + " 亿日元";

      el.querySelector("#ep11BrakeLbl").textContent = brake + "%";
      el.querySelector("#ep11PainLbl").textContent = pain + "%";
      el.querySelector("#ep11GasLbl").textContent = gas + "%";

      var bBar = el.querySelector("#ep11BrakeBar");
      var pBar = el.querySelector("#ep11PainBar");
      var gBar = el.querySelector("#ep11GasBar");
      bBar.style.width = brake + "%"; bBar.style.background = brake > 55 ? "var(--emerald)" : brake > 30 ? "var(--amber)" : "var(--accent)";
      pBar.style.width = pain + "%"; pBar.style.background = pain > 50 ? "var(--blue)" : "var(--amber)";
      gBar.style.width = gas + "%"; gBar.style.background = gas < 45 ? "var(--emerald)" : gas < 72 ? "var(--amber)" : "var(--accent)";

      var note = el.querySelector("#ep11Note");
      if (brake >= 60 && gas < 50) {
        note.innerHTML = "🟢 <strong>驾驶舱状态：安全巡航。</strong>睡眠充足且情绪平稳，前额叶还能按住冲动，可以做出正常风控判断。";
      } else if (brake >= 30) {
        note.innerHTML = "🟡 <strong>驾驶舱状态：黄灯失真。</strong>疲劳与连胜激素正在联手调低风险警觉度——此时最容易把“加一把试试”当成理性决策。";
      } else {
        note.innerHTML = "🔴 <strong>驾驶舱状态：刹车失灵。</strong>连续清醒 " + hr + " 小时叠加 " + (loss > 0 ? triFromOku(loss) + " 亏损压力" : "高亢连胜激素") +
          "，刹车只剩 " + brake + "%，油门却飙到 " + gas + "%。此刻绝不能靠“再咬牙冷静一下”，唯一有效动作是物理离场去睡觉。";
      }
    }

    hrIn.addEventListener("input", render);
    winIn.addEventListener("input", render);
    lossIn.addEventListener("input", render);
    render();
  }

  /* 9. EP12: 普通人防失控 6 道“笨规矩”自检清单 */
  function initEp12(el) {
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
      '  <div class="sb-kpi"><div class="sb-kpi-k">当前防失控防线得分</div><div class="sb-kpi-v" id="ep12Score">0 / 100 分</div></div>' +
      '  <div class="sb-kpi"><div class="sb-kpi-k">风险等级判断</div><div class="sb-kpi-v" id="ep12Tier">裸奔状态</div></div>' +
      "</div>" +
      '<div class="sb-btn-row">' +
      '  <button type="button" class="sb-btn primary" id="ep12Copy">一键复制我的防失控契约</button>' +
      '  <button type="button" class="sb-btn" id="ep12All">全部勾选</button>' +
      "</div>" +
      '<div class="sb-note" id="ep12Note"></div>';

    el.innerHTML = html;
    var checks = el.querySelectorAll('input[type="checkbox"]');
    var copyBtn = el.querySelector("#ep12Copy");
    var allBtn = el.querySelector("#ep12All");

    function update() {
      var done = 0;
      checks.forEach(function (cb) {
        var wrap = el.querySelector('[data-wrap="' + cb.value + '"]');
        if (wrap) wrap.classList.toggle("checked", cb.checked);
        if (cb.checked) done++;
      });
      var score = Math.round((done / rules.length) * 100);
      el.querySelector("#ep12Score").textContent = score + " / 100 分";
      var tier = done <= 1 ? "🔴 高度裸奔" : done <= 3 ? "🟡 防线有缺口" : done <= 5 ? "🟢 稳健护栏" : "🛡️ 六道锁全开";
      el.querySelector("#ep12Tier").textContent = tier;
      el.querySelector("#ep12Note").innerHTML =
        done === 0
          ? "还没勾上任何一道规矩。真正管用的防线从来不是“到时候我一定克制”，而是趁现在清醒先把退路焊死。"
          : done < 6
            ? "已启用 <strong>" + done + " / 6</strong> 道防线。建议优先补上“物理隔离资金”和“外部见证人”这两道不靠意志力的硬锁。"
            : "6 道“笨规矩”全部就位！点击上方按钮可把契约复制到备忘录或发给信任的人共同见证。";
    }

    checks.forEach(function (cb) { cb.addEventListener("change", update); });
    allBtn.addEventListener("click", function () {
      var target = Array.prototype.some.call(checks, function (c) { return !c.checked; });
      checks.forEach(function (c) { c.checked = target; });
      allBtn.textContent = target ? "取消全选" : "全部勾选";
      update();
    });

    copyBtn.addEventListener("click", function () {
      var lines = ["【个人防失控契约 · 6 道笨规矩】"];
      rules.forEach(function (r, idx) {
        var checked = checks[idx].checked;
        lines.push((checked ? "[✓] " : "[ ] ") + r.title + " — " + r.desc);
      });
      var text = lines.join("\n");
      function doneToast() {
        var old = copyBtn.textContent;
        copyBtn.textContent = "✓ 已复制到剪贴板";
        setTimeout(function () { copyBtn.textContent = old; }, 2200);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(doneToast).catch(function () {
          fallbackCopy(text);
          doneToast();
        });
      } else {
        fallbackCopy(text);
        doneToast();
      }
    });

    function fallbackCopy(txt) {
      var ta = document.createElement("textarea");
      ta.value = txt;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
    }

    update();
  }

  var REGISTRY = {
    ep01: initEp01,
    ep02: initEp02,
    ep05: initEp05,
    ep06: initEp06,
    ep07: initEp07,
    ep09: initEp09,
    ep10: initEp10,
    ep11: initEp11,
    ep12: initEp12
  };

  function boot() {
    Object.keys(REGISTRY).forEach(function (key) {
      var mount = document.getElementById("sandbox-" + key);
      if (mount) REGISTRY[key](mount);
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

    # Copy visual assets
    copied_assets = 0
    if assets_src.exists():
        for img in sorted(assets_src.iterdir()):
            if img.is_file() and img.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp", ".svg"}:
                shutil.copy2(img, assets_dst / img.name)
                copied_assets += 1

    # Load and convert episodes (gracefully handles empty or partial directories)
    episodes = load_episodes(episodes_dir)

    # Remove stale ep*.html that no longer exist
    valid_ep_files = {ep.out_filename for ep in episodes}
    for old_ep in out_dir.glob("ep*.html"):
        if old_ep.name not in valid_ep_files:
            old_ep.unlink()

    # Write static assets
    (out_dir / ".nojekyll").write_text("", encoding="utf-8")
    (out_dir / "style.css").write_text(STYLE_CSS.strip() + "\n", encoding="utf-8")
    (out_dir / "sandboxes.js").write_text(SANDBOXES_JS.strip() + "\n", encoding="utf-8")

    # Write index.html and each episode page
    (out_dir / "index.html").write_text(render_index_page(episodes), encoding="utf-8")
    for idx, ep in enumerate(episodes):
        ep_html = render_episode_page(ep, episodes, idx)
        (out_dir / ep.out_filename).write_text(ep_html, encoding="utf-8")

    sandbox_hits = sum(1 for ep in episodes if ep.has_sandbox)
    print(f"[OK] Built static magazine site at: {out_dir}")
    print(f"     Episodes rendered : {len(episodes)}")
    print(f"     Sandboxes mounted : {sandbox_hits}")
    print(f"     Assets copied     : {copied_assets}")
    if not episodes:
        print("[INFO] `episodes/` currently has no Markdown files; generated empty-ready cover shell.")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Build zero-backend static interactive magazine site into `docs/`."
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
