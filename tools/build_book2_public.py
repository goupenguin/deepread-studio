#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build Book 2 (《本垒失守》) directly into the public main site at `docs/mizuhara/`.

Pure Python standard library, 100% self-contained from `examples/mizuhara-homeplate/`
(never depends on gitignored raw_books/ or private case.db).
Features:
  - Quiet Luxury hardcover serif typography + 4 reading themes + click-in-prose tri-currency switcher
  - Fact-checked 16-entry inline entity mini-dossier popovers (1911 vs 0373 fixed)
  - 9 interactive `对读` courtroom tab exhibits + 8 collapsible federal courtroom proof sheets (13 PNGs)
  - 3 Interactive Brain Anatomy SVG + Keynote/PPT Lecture Slide Labs (EP02, EP03, EP07)
  - Finalized signed 4:5 cinema cover + OpenGraph / Twitter Card meta tags
  - Live Cloudflare Worker stats & 88% completion funnel tracking (`b2_index`, `b2_ep01`..`b2_ep08`)
"""
from __future__ import annotations

from html import escape
import json
from pathlib import Path
import re
import shutil

REPO_ROOT = Path(__file__).resolve().parent.parent
TOOLS_DIR = Path(__file__).resolve().parent
EX2_DIR = REPO_ROOT / "examples" / "mizuhara-homeplate"
SITE_BASE_URL = "https://goupenguin.github.io/deepread-studio"
STATS_API_URL = "https://deepread-stats.freshfeed.workers.dev/api/stats"
AUTHOR_NAME = "挖矿小企鹅"
AUTHOR_X_HANDLE = "@goupenguin"
AUTHOR_X_URL = "https://x.com/goupenguin"

SHORT_TITLE = "本垒失守"
SERIES_SHORT = "天价赌局"
SERIES_FULL = "天价赌局：全球真实豪赌与崩盘实录"

VOLUMES = [
    {
        "id": "vol1",
        "code": "VOL 01",
        "cn": "第一卷",
        "title": "第一卷｜球场边的暗账",
        "range": "第 01–04 章",
        "sub": "从首尔更衣室的那场会议倒带，还原六年信任、24 通冒名电话、一万九千次下注，以及 32.5 万美元球员卡包裹的去向。",
        "theme": "vol-theme-2",
        "eps": [1, 2, 3, 4],
    },
    {
        "id": "vol2",
        "code": "VOL 02",
        "cn": "第二卷",
        "title": "第二卷｜证物、谎言与落槌",
        "range": "第 05–08 章",
        "sub": "拆开 0373 验证码、1911 汇款链与拉斯维加斯反洗钱线、四页求情信里的真假账本、联邦量刑交锋，以及 57 个月实刑与入狱后续。",
        "theme": "vol-theme-1",
        "eps": [5, 6, 7, 8],
    },
]

# Fact-checked 16-entry inline entity dossiers (1911 vs 0373 fixed!)
BOOK2_ENTITIES = [
    {
        "names": ["水原一平", "水原"],
        "title": "水原一平（Ippei Mizuhara）",
        "role": "大谷翔平前贴身翻译 · 本案被告",
        "bio": "2018 年随大谷赴美担任专职翻译与生活助手。2021 年秋至 2024 年 1 月累计向地下庄家下注约 19,000 次、净输约 4,068 万美元，冒名从大谷 5848 账户转走 1,697.5 万美元，2025 年 2 月被判 57 个月联邦实刑，2025 年 6 月 16 日正式入狱服刑。",
        "links": [{"label": "EP 01 首尔夜", "href": "ep01.html"}, {"label": "EP 07 量刑落槌", "href": "ep07.html"}],
    },
    {
        "names": ["大谷翔平", "大谷"],
        "title": "大谷翔平（Shohei Ohtani）",
        "role": "MLB 道奇队球星 · 本案被害人",
        "bio": "2018 年在凤凰城由水原协助开立尾号 5848 的工资主账户，长期未开通网银也未向财务团队开放查看权限。联邦调查确认其对赌博与盗转毫不知情，法院裁定退还其被窃球员卡及 1,697.5 万美元赔偿。",
        "links": [{"label": "EP 02 私人账户", "href": "ep02.html"}, {"label": "EP 04 球员卡包裹", "href": "ep04.html"}],
    },
    {
        "names": ["马修·鲍耶", "鲍耶"],
        "title": "马修·鲍耶（Mathew Bowyer）",
        "role": "南加州非法体育博彩庄家（一号庄家）",
        "bio": "经营地下体育博彩网并长期向水原提供高额赊账额度，单笔下注最高达 16 万美元。水原连发三天索要“最后一次”加额时，鲍耶只盯着周一汇款是否到账。",
        "links": [{"label": "EP 03 最后一次", "href": "ep03.html"}, {"label": "EP 05 拉斯维加斯", "href": "ep05.html"}],
    },
    {
        "names": ["内兹·巴莱洛", "巴莱洛"],
        "title": "内兹·巴莱洛（Nez Balelo）",
        "role": "CAA 经纪公司大谷首席经纪人",
        "bio": "2018 年起长期负责大谷商业与球场合约。因不讲日语，日常沟通高度依赖水原转述；多次询问 5848 账户时，被水原以“大谷想保留隐私”挡在门外。",
        "links": [{"label": "EP 02 私人账户", "href": "ep02.html"}],
    },
    {
        "names": ["安德鲁·弗里德曼", "弗里德曼"],
        "title": "安德鲁·弗里德曼（Andrew Friedman）",
        "role": "洛杉矶道奇队棒球运营总裁",
        "bio": "2024 年 3 月 20 日首尔开幕战赛后，在更衣室面对全队通报水原涉赌风波；球队随后连夜解雇水原。",
        "links": [{"label": "EP 01 首尔更衣室", "href": "ep01.html"}],
    },
    {
        "names": ["5848"],
        "title": "尾号 5848 支票账户",
        "role": "大谷翔平在凤凰城开立的 MLB 工资账户",
        "bio": "2018 年 3 月在亚利桑那开立，专门接收天使队薪资。水原在 2021 年 10 月擅自为其开通网银，改绑至自己的邮箱与尾号 0373 手机号，并先后约 24 次冒充大谷致电银行通过核验。",
        "links": [{"label": "EP 02 银行防线", "href": "ep02.html"}, {"label": "EP 05 设备与线路", "href": "ep05.html"}],
    },
    {
        "names": ["0373"],
        "title": "尾号 0373 手机号",
        "role": "水原一平用于接收 5848 银行验证码的个人号码",
        "bio": "水原将大谷 5848 账户的联系手机号偷偷改绑为自己名下的尾号 0373 手机，使银行在电话核验时发出的六位数短信验证码直接落入水原自己手中。",
        "links": [{"label": "EP 02 银行核验", "href": "ep02.html"}, {"label": "EP 05 数字追踪", "href": "ep05.html"}],
    },
    {
        "names": ["1911"],
        "title": "尾号 1911 账户",
        "role": "地下庄家关联方的核心收款账户",
        "bio": "一号庄家鲍耶指定用来接收巨额赌债电汇的关联方账户之一。从大谷 5848 户划出的多笔 50 万美元电汇先汇入 1911，随后经尾号 1530 等通道流向拉斯维加斯赌场结算筹码。",
        "links": [{"label": "EP 05 拉斯维加斯洗钱链", "href": "ep05.html"}],
    },
    {
        "names": ["647519282"],
        "title": "DeviceID 647519282",
        "role": "联邦调查员锁定的甲银行网银登录设备号",
        "bio": "同一台设备编号先后登录了水原个人银行账户与大谷的 5848 工资户，并与 35966 赌球网共享同一住宅 IP，成为排除了大谷本人操作的关键技术证据。",
        "links": [{"label": "EP 05 同设备铁链", "href": "ep05.html"}],
    },
    {
        "names": ["35966"],
        "title": "35966 号地下赌球账号",
        "role": "水原在鲍耶博彩网站使用的专属投注编号",
        "bio": "2021 年 12 月至 2024 年 1 月间记录约 19,000 笔体育投注，账面净输 40,678,436.94 美元；记录中未发现任何棒球赛事投注。",
        "links": [{"label": "EP 03 19,000 次下注", "href": "ep03.html"}],
    },
    {
        "names": ["Jay Min"],
        "title": "Jay Min（水原网购化名）",
        "role": "球员卡快递收件人假名",
        "bio": "2024 年 1 月至 3 月间，水原盗用 5848 账户资金在 eBay 和 Whatnot 购入约 32.5 万美元棒球卡，全部寄给化名“Jay Min”并直接送往道奇队更衣室。",
        "links": [{"label": "EP 04 寄给 Jay Min 的包裹", "href": "ep04.html"}],
    },
    {
        "names": ["直美", "Naomi"],
        "title": "直美（Naomi Mizuhara）",
        "role": "水原一平妻子",
        "bio": "2018 年与水原结婚。水原在求情信中提及妻子每日做饭及 2022 年在洛杉矶机场被海关拘留遣返；量刑阶段她向法官提交求情信，恳请从轻发落。",
        "links": [{"label": "EP 06 四页求情信", "href": "ep06.html"}, {"label": "EP 08 五月十二日之后", "href": "ep08.html"}],
    },
    {
        "names": ["约翰·霍尔科姆", "霍尔科姆"],
        "title": "约翰·霍尔科姆（John W. Holcomb）",
        "role": "美国加州中区联邦地区法院主审法官",
        "bio": "2024 年 6 月主持认罪听证、2025 年 2 月 6 日宣判 57 个月联邦监禁与 1,812.4 万美元赔偿，并于 2 月 25 日签署命令批准向大谷返还涉案球员卡。",
        "links": [{"label": "EP 01 庭审开场", "href": "ep01.html"}, {"label": "EP 07 宣判现场", "href": "ep07.html"}],
    },
    {
        "names": ["克雷格·惠廷", "惠廷博士", "惠廷"],
        "title": "克雷格·惠廷博士（Dr. Craig Whiting）",
        "role": "辩方聘请的临床心理评估专家",
        "bio": "在量刑阶段为水原出具心理评估报告，主张其符合重度赌博障碍并建议从轻判处 18 个月；检方指出水原在向其陈述收入与家庭状况时同样隐瞒了关键数字。",
        "links": [{"label": "EP 06 四页求情信", "href": "ep06.html"}, {"label": "EP 07 三个刑期数字", "href": "ep07.html"}],
    },
    {
        "names": ["25 级", "总犯罪等级 25"],
        "title": "联邦量刑指南 25 级（初犯第一类）",
        "role": "决定本案 57–71 个月参考刑期的核心算式",
        "bio": "银行欺诈基础 7 级 + 损失 950 万至 2,500 万美元（+20）+ 金融机构所得超 100 万（+2）+ 数罪并罚（+1）− 极早认罪（-3）− 零分初犯（-2）= 25 级，对应 57 至 71 个月。",
        "links": [{"label": "EP 07 量刑指南算分台", "href": "ep07.html"}],
    },
    {
        "names": ["井川意高"],
        "title": "井川意高（本系列第一册主角）",
        "role": "大王制纸前会长 · 跨案镜像对照",
        "bio": "2010–2011 年挪用子公司 106.8 亿日元投入澳门与新加坡赌桌并获 4 年实刑。与水原隔着十三年，同样在信用赊账、熬夜追损与单一信任黑箱里坠落。",
        "links": [{"label": "EP 08 终章对照", "href": "ep08.html"}, {"label": "翻看第一册《百亿深渊》", "href": "../bookshelf.html"}],
    },
]

# Interactive Brain Anatomy + Keynote/PPT Lecture Labs placement (inserted after end of target section!)
BRAIN_LAB_PLACEMENTS = {
    2: ("c2s05", "b2-ep02"),  # End of EP02 Section 5 (Hot-Cold Empathy Gap + Bystander Diffusion)
    3: ("c3s02", "b2-ep03"),  # End of EP03 Section 2 (4 Core Gambling Neuroscience Circuits)
    7: ("c7s02", "b2-ep07"),  # End of EP07 Section 2 (Brain Remodeling + U.S.S.G. Level 25)
}

SVG_MENU = '<svg class="ed-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" aria-hidden="true"><path d="M2.6 4.2h10.8M2.6 8h10.8M2.6 11.8h10.8"/></svg>'
SVG_MUTE = '<svg class="ed-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.2h2.4L8.6 3.5v9L5.4 9.8H3V6.2Z"/><path d="M11.2 6.2l2.5 3.6M13.7 6.2l-2.5 3.6"/></svg>'
SVG_SEARCH = '<svg class="ed-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.2" cy="7.2" r="4.4"/><path d="M10.5 10.5L13.6 13.6"/></svg>'
SVG_BM = '<svg class="ed-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.2 2.6h7.6v11L8 10.7l-3.8 2.9v-11Z"/></svg>'

EXTRA_CSS = """
/* =========================================================
 * BOOK 2 QUIET LUXURY EDITION (Hardcover Serif + Brain PPT Labs)
 * ========================================================= */
:root {
  --font-serif: "Newsreader", "Noto Serif SC", "Source Han Serif SC", "STZhongsong", "Songti SC", Georgia, serif;
  --body-size: 17.5px;
  --body-lh: 1.94;
}
html[data-theme="dark"] {
  --ink: #e4d9c7;
  --ink-soft: #c5b7a1;
  --muted: #8f8270;
}
html[data-theme="oled"] {
  --ink: #ddd2c0;
  --ink-soft: #beb09b;
}
html[data-font="serif"] .article-body,
html[data-font="serif"] .cover-lead,
html[data-font="serif"] .episode-card-excerpt,
html[data-font="editorial"] .article-body,
html[data-font="editorial"] .cover-lead {
  font-family: var(--font-serif);
  letter-spacing: 0.024em;
  line-break: strict;
}
html[data-font="sans"] .article-body,
html[data-font="sans"] .cover-lead {
  font-family: var(--font-sans);
  letter-spacing: 0.01em;
}
.article-body { font-variant-numeric: tabular-nums; }
.article-body p { text-wrap: pretty; }
.article-body h4 {
  font-family: var(--font-serif);
  font-size: 1.08em;
  font-weight: 600;
  color: var(--ink);
  margin: 1.7em 0 0.6em;
}
.article-body ul, .article-body ol {
  margin: 1em 0 1.4em;
  padding-left: 1.4em;
}
.article-body li {
  margin-bottom: 0.6em;
  line-height: 1.88;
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

.article-body h2 {
  font-family: var(--font-serif) !important; font-weight: 600 !important; letter-spacing: 0.04em;
  margin-top: 2.8em !important; border-bottom: none !important; padding-bottom: 0 !important;
}
.article-body h2::before { content: ""; display: block; width: 28px; height: 1px; background: var(--accent); opacity: 0.72; margin-bottom: 14px; }

/* Diegetic Inline Currency Switcher */
.tri-amt { cursor: pointer; border-bottom: 1px dotted rgba(215, 178, 122, 0.62); padding-bottom: 1px; border-radius: 2px; transition: color 0.16s ease, border-color 0.16s ease, background-color 0.16s ease; }
html[data-theme="light"] .tri-amt, html[data-theme="sepia"] .tri-amt { border-bottom-color: rgba(159, 47, 34, 0.45); }
.tri-amt:hover, .tri-amt:focus-visible { color: var(--accent); border-bottom-style: solid; border-bottom-color: var(--accent); background: var(--accent-soft); outline: none; }
.tri-amt .amt-main { font-weight: 600; color: inherit; }
.tri-amt .amt-sub { display: none !important; }
.tri-amt.is-flashing { background: var(--accent-soft); color: var(--accent); }
.cur-pop {
  position: fixed; z-index: 160; pointer-events: none; padding: 7px 13px; border-radius: 999px;
  background: rgba(18, 15, 12, 0.94); border: 1px solid rgba(215, 178, 122, 0.36); color: #f2e8d8;
  font-family: var(--font-sans); font-size: 12.5px; letter-spacing: 0.02em; box-shadow: 0 12px 30px rgba(0, 0, 0, 0.42);
  opacity: 0; transform: translate(-50%, 6px); transition: opacity 0.2s ease, transform 0.22s ease;
  white-space: nowrap; max-width: calc(100vw - 24px); overflow: hidden; text-overflow: ellipsis;
}
.cur-pop.show { opacity: 1; transform: translate(-50%, 0); }
.cur-pop strong { color: #e4be82; font-weight: 600; }

.article-rail { opacity: 0.40; transition: opacity 0.25s ease; }
.article-rail:hover, .article-rail:focus-within { opacity: 1; }

/* Book 2 Golden 660px Chinese Reading Column + Sticky Right Rail (matching Book 1) */
.content-wrap {
  max-width: 1020px;
  margin: 0 auto;
  padding: 28px 24px 80px;
}
.content-wrap.has-rail {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  gap: 36px;
}
.article-col {
  width: 100%;
  max-width: 660px;
  min-width: 0;
  margin: 0 auto;
}
@media (min-width: 1220px) {
  .content-wrap.has-rail .article-col { margin: 0; }
}
@media (max-width: 720px) {
  .content-wrap { padding: 18px 16px 96px; }
}

/* Sidebar Clean Vertical Stack & Book 2 Portrait Hero Grid */
.sidebar-head { position: relative; display: flex; flex-direction: column; gap: 6px; padding: 18px 16px 14px; border-bottom: 1px solid var(--border); }
.sidebar-head .brand-title { font-family: var(--font-serif); font-size: 20px; font-weight: 600; color: var(--ink); text-decoration: none; letter-spacing: 0.04em; padding-right: 28px; }
.sidebar-head .brand-sub { font-size: 12px; color: var(--muted); }
.sidebar-head .sidebar-close { position: absolute; top: 14px; right: 12px; }
.aa-sound-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 4px; }
.aa-sound-btn {
  display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 8px;
  border: 1px solid var(--border); background: var(--surface-alt); color: var(--ink-soft);
  font-size: 12.5px; cursor: pointer; transition: all 0.15s ease;
}
.aa-sound-btn:hover, .aa-sound-btn[aria-pressed="true"] { border-color: var(--accent); color: var(--accent); background: var(--accent-soft); }
.sidebar-body { display: flex; flex-direction: column; gap: 2px; padding: 14px 12px 24px; }
.sidebar-body .nav-group-label { font-size: 11px; font-weight: 600; letter-spacing: 0.08em; color: var(--accent); padding: 12px 10px 6px; opacity: 0.85; }
.sidebar-body .nav-link {
  display: flex; align-items: baseline; gap: 9px; padding: 7px 10px; border-radius: 8px;
  text-decoration: none; color: var(--ink-soft); font-size: 13.5px; line-height: 1.48;
  transition: background-color 0.15s ease, color 0.15s ease;
}
.sidebar-body .nav-link:hover { background: var(--surface-alt); color: var(--ink); }
.sidebar-body .nav-link.active { background: var(--accent-soft); color: var(--accent); font-weight: 600; }
.sidebar-body .nav-ep-num { font-family: "Newsreader", Georgia, serif; font-style: italic; font-size: 14px; color: var(--accent); min-width: 20px; }
.sidebar-body .nav-ep-title { flex: 1; }
.sidebar-foot { padding: 14px 18px; border-top: 1px solid var(--border); font-size: 12px; color: var(--muted); }
.sidebar-foot a { color: var(--accent); text-decoration: none; }

.cover-hero.has-cover-art {
  display: grid !important; grid-template-columns: minmax(0, 1fr) 290px; gap: 36px; align-items: center;
}
@media (max-width: 960px) {
  .cover-hero.has-cover-art { grid-template-columns: minmax(0, 1fr) !important; gap: 20px; }
}
.hero-stats-inline { display: flex; flex-wrap: wrap; gap: 8px 18px; margin-top: 18px; font-size: 13px; color: var(--ink-soft); }
.hero-stats-inline strong { color: var(--accent); font-weight: 600; }

/* Book 2 Portrait 4:5 Cinema Poster Hero Cover */
.cover-title { font-family: var(--font-serif) !important; font-weight: 600 !important; letter-spacing: 0.06em !important; }
.cover-subtitle { margin: -4px 0 18px; font-family: var(--font-serif); font-size: clamp(16.5px, 1.9vw, 21px); font-weight: 500; line-height: 1.58; color: var(--accent); }
.hero-cover-art.is-poster-cover {
  display: block; position: relative; border-radius: 10px; overflow: hidden;
  border: 1px solid rgba(218, 186, 134, 0.28); box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
  background: #06090e; aspect-ratio: 4 / 5; max-width: 290px; width: 100%; justify-self: center; align-self: center;
}
.hero-cover-art.is-poster-cover img { display: block; width: 100%; height: 100%; object-fit: cover; transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1); }
.hero-cover-art.is-poster-cover:hover img { transform: scale(1.025); }
@media (max-width: 960px) {
  .hero-cover-art.is-poster-cover { max-width: 260px !important; margin: 0 auto 10px !important; order: -1; }
}
.episode-card { border-radius: 12px !important; border-color: var(--border) !important; }
.episode-kicker.is-serif-num { font-family: "Newsreader", Georgia, serif; font-style: italic; font-size: 20px; font-weight: 500; color: var(--accent); background: none; border: none; padding: 0; letter-spacing: 0; }
.episode-card-title { font-family: var(--font-serif) !important; font-weight: 600 !important; letter-spacing: 0.02em; }

.chapter-lede-box { margin: 0 0 14px; padding: 4px 0 4px 18px; border-left: 2px solid var(--accent); background: transparent; font-family: var(--font-serif); font-size: calc(var(--body-size) * 1.05); line-height: 1.88; color: var(--ink); }
.rate-note { margin: 0 0 28px; font-size: 12.5px; line-height: 1.75; color: var(--muted); padding-bottom: 18px; border-bottom: 1px solid var(--border); }

/* Interactive Comparison Exhibit (对读) */
.exhibit { margin: 34px 0; padding: 24px 24px 20px; background: var(--surface-alt); border: 1px solid var(--border); border-radius: 12px; box-shadow: var(--shadow-sm); }
.exhibit figcaption { font-family: var(--font-serif); font-size: 18.5px; font-weight: 600; line-height: 1.5; color: var(--ink); margin: 0 0 16px; }
.exhibit .fig { display: inline-block; font-family: var(--font-mono); font-size: 11px; font-weight: 600; letter-spacing: 0.14em; color: var(--accent); background: var(--accent-soft); padding: 2px 8px; border-radius: 999px; margin-right: 10px; vertical-align: 2px; }
.exhibit .switch { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; padding-bottom: 10px; border-bottom: 1px solid var(--border); }
.exhibit .switch button { appearance: none; border: 1px solid transparent; background: transparent; color: var(--muted); font-family: var(--font-sans); font-size: 13.5px; font-weight: 500; padding: 6px 12px; border-radius: 6px; cursor: pointer; transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease; }
.exhibit .switch button:hover { color: var(--ink); background: var(--surface); }
.exhibit .switch button[aria-selected="true"] { background: var(--accent-soft); border-color: rgba(215, 178, 122, 0.42); color: var(--accent); font-weight: 600; }
.exhibit .panel[hidden] { display: none !important; }
.exhibit .panel h4 { display: none; }
.exhibit .fact { display: grid; grid-template-columns: minmax(96px, 132px) minmax(0, 1fr); gap: 14px; padding: 11px 0; border-bottom: 1px solid var(--border); font-size: 15px; line-height: 1.72; color: var(--ink); }
.exhibit .fact:last-child { border-bottom: 0; }
.exhibit .fact > span:first-child { color: var(--accent); font-weight: 600; font-size: 13.5px; }
.exhibit#clock .fact > span:first-child { font-family: var(--font-mono); font-size: 12.5px; white-space: pre-line; }
.exhibit aside { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--border); font-size: 13px; line-height: 1.72; color: var(--ink-soft); }
.exhibit aside small { display: block; margin-top: 6px; font-size: 12px; color: var(--muted); }

/* Collapsible Courtroom Facsimile Proof (看原页) */
.archive { margin: 28px 0; border: 1px solid var(--border); border-radius: 10px; background: var(--surface-alt); padding: 4px 18px; }
.archive summary { list-style: none; cursor: pointer; padding: 12px 0; font-size: 14px; font-weight: 500; color: var(--ink); display: flex; align-items: center; gap: 10px; }
.archive summary::-webkit-details-marker { display: none; }
.archive summary::after { content: "展开 ▾"; margin-left: auto; font-size: 12px; color: var(--muted); }
.archive[open] summary::after { content: "收起 ▴"; }
.archive summary span { display: inline-block; font-size: 11px; font-weight: 600; letter-spacing: 0.08em; color: var(--accent); background: var(--accent-soft); padding: 2px 8px; border-radius: 999px; }
.archive .slip { margin: 10px 0 16px; }
.archive .slip small { display: block; font-size: 12px; color: var(--muted); margin-bottom: 8px; }
.archive .figure-trigger { position: relative; display: block; width: 100%; padding: 0; border: 1px solid var(--border-strong); border-radius: 6px; overflow: hidden; background: #ffffff; cursor: zoom-in; }
.archive .figure-trigger img { display: block; width: 100%; height: auto; }
html[data-theme="dark"] .archive .figure-trigger img, html[data-theme="oled"] .archive .figure-trigger img { filter: sepia(0.10) brightness(0.90); }
.archive aside { margin: 8px 0 14px; font-size: 13.5px; line-height: 1.75; color: var(--ink-soft); }
.slip-zh { margin-top: 10px; padding: 10px 14px; border-left: 2px solid var(--accent); background: var(--surface); border-radius: 0 6px 6px 0; font-family: var(--font-serif); font-size: 14px; line-height: 1.78; color: var(--ink); }
.slip-zh-label { display: inline-block; margin-right: 8px; font-family: var(--font-sans); font-size: 11px; font-weight: 600; letter-spacing: 0.08em; color: var(--accent); vertical-align: 1px; }

.footnotes-box { margin: 42px 0 22px; padding: 22px 24px; background: var(--surface-alt); border: 1px solid var(--border); border-left: 2px solid var(--accent); border-radius: 10px; }
.footnotes-box h3 { margin: 0 0 14px !important; font-family: var(--font-serif); font-size: 18px !important; font-weight: 600 !important; color: var(--accent) !important; }
.footnotes-box p { margin: 0 0 12px; font-size: 15.5px; line-height: 1.88; color: var(--ink-soft); }
.footnotes-box p:last-child { margin-bottom: 0; }
.refs-box { margin: 22px 0 36px; border: 1px solid var(--border); border-radius: 10px; padding: 4px 18px; background: transparent; }
.refs-box summary { cursor: pointer; padding: 13px 0; font-size: 14px; font-weight: 500; color: var(--ink-soft); }
.refs-box ul { margin: 4px 0 16px; padding-left: 1.25em; }
.refs-box li { font-size: 13.5px; line-height: 1.8; color: var(--muted); margin-bottom: 10px; }
.refs-box a { word-break: break-word; }

.aa-seg-row.two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.aa-sound-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.aa-sound-btn { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface-alt); color: var(--ink-soft); font-size: 13px; cursor: pointer; }
.aa-sound-btn.is-playing { border-color: var(--accent); color: var(--accent); background: var(--accent-soft); }
@media (max-width: 1024px) { .mobile-bottom-bar { display: flex !important; } }
"""

TAG_RE = re.compile(r"<[^>]+>")


def plain(html_str: str) -> str:
    return re.sub(r"\s+", " ", TAG_RE.sub("", html_str)).strip()


def external_links(html_str: str) -> str:
    return re.sub(
        r'<a href="(https?://[^"]+)">',
        r'<a href="\1" target="_blank" rel="noopener noreferrer">',
        html_str,
    )


def render_exhibit(data: dict, idx: int) -> str:
    key = escape(data["key"])
    tabs = data["tabs"]
    buttons = []
    panels = []
    for i, (label, rows) in enumerate(tabs):
        tid = f"{key}-t{i}"
        pid = f"{key}-p{i}"
        sel = "true" if i == 0 else "false"
        tidx = "0" if i == 0 else "-1"
        buttons.append(
            f'<button type="button" role="tab" id="{tid}" aria-controls="{pid}" '
            f'aria-selected="{sel}" tabindex="{tidx}">{escape(label)}</button>'
        )
        facts = "".join(
            f'<div class="fact"><span>{escape(a)}</span><span>{escape(b)}</span></div>'
            for a, b in rows
        )
        hid = "" if i == 0 else " hidden"
        panels.append(
            f'<div class="panel" role="tabpanel" id="{pid}" aria-labelledby="{tid}"{hid}>'
            f'<h4>{escape(label)}</h4>{facts}</div>'
        )
    return (
        f'<figure class="exhibit" id="{key}" data-exhibit="{key}">'
        f'<figcaption><span class="fig">对读 {idx:02d}</span>{escape(data["title"])}</figcaption>'
        f'<div class="switch" role="tablist" aria-label="{escape(data["title"])}">{"".join(buttons)}</div>'
        f'{"".join(panels)}'
        f'<aside>{escape(data["caption"])}<small>{escape(data["ref"])}</small></aside>'
        f"</figure>"
    )


def render_archive(data: dict) -> str:
    slips = []
    for ln in data["lines"]:
        src = f'./assets/proofs/{ln["file"]}'
        alt = escape(ln["alt"])
        label = f'{escape(ln["label"])} · PDF 第 {ln["pdfpage"]} 页'
        url = escape(ln["url"], quote=True)
        zh = ln.get("zh", "")
        zh_block = (
            f'<div class="slip-zh"><span class="slip-zh-label">中文对照</span>'
            f'{escape(zh).replace(chr(10), "<br>")}</div>'
            if zh
            else ""
        )
        slips.append(
            f'<div class="slip">'
            f'<small>{label} · <a href="{url}#page={ln["pdfpage"]}" target="_blank" rel="noopener noreferrer">查看原始法院 PDF ↗</a></small>'
            f'<button type="button" class="figure-trigger" data-zoom-src="{src}" data-zoom-alt="{alt}">'
            f'<img src="{src}" alt="{alt}" loading="lazy"></button>'
            f"{zh_block}"
            f"</div>"
        )
    return (
        f'<details class="archive" id="proof-{escape(data["key"])}">'
        f'<summary><span>法庭原页</span>{escape(data["title"])}</summary>'
        f'<aside>{escape(data["note"])}</aside>'
        f'{"".join(slips)}'
        f"</details>"
    )


def adapt_book2_sandboxes(src_js: Path, dst_js: Path, full_title: str, title: str) -> None:
    js = src_js.read_text(encoding="utf-8")

    replacements = [
        ('var STORAGE_READ = "mag-read-eps-v1";', 'var STORAGE_READ = "b2-mag-read-eps-v1";'),
        ('var STORAGE_BM = "mag-bookmarks-v1";', 'var STORAGE_BM = "b2-mag-bookmarks-v1";'),
        ('var STORAGE_LAST = "mag-last-read-v2";', 'var STORAGE_LAST = "b2-mag-last-read-v2";'),
        ('"mag-sidebar-collapsed"', '"b2-mag-sidebar-collapsed"'),
        ('"mag-currency"', '"b2-mag-currency"'),
        ('"mag-theme"', '"b2-mag-theme"'),
        ('"mag-theme-gen"', '"b2-mag-theme-gen"'),
        ('"mag-font"', '"b2-mag-font"'),
        ('"mag-size"', '"b2-mag-size"'),
        ('"mag-lh"', '"b2-mag-lh"'),
        ('"mag-ambient"', '"b2-mag-ambient"'),
        ('"mag-pos-"', '"b2-mag-pos-"'),
        ('var CUR_ORDER = ["JPY", "USD", "CNY"];', 'var CUR_ORDER = ["USD", "CNY", "JPY"];'),
        ('var curFont = root.getAttribute("data-font") || "editorial";', 'var curFont = root.getAttribute("data-font") || "serif";'),
        ('var curCurrency = root.getAttribute("data-currency") || "JPY";', 'var curCurrency = root.getAttribute("data-currency") || "USD";'),
        ('var cur = root.getAttribute("data-currency") || "JPY";', 'var cur = root.getAttribute("data-currency") || "USD";'),
        (
            '      if (pctEl && document.body.getAttribute("data-page") === "episode") {\n        pctEl.textContent = Math.round(pct) + "%";\n      }',
            '      if (pctEl && document.body.getAttribute("data-page") === "episode") {\n        var r = Math.round(pct);\n        pctEl.textContent = r > 0 ? (r + "%") : "";\n        pctEl.classList.toggle("is-zero", r === 0);\n      }',
        ),
        (
            '      document.querySelectorAll("[data-bm-count]").forEach(function (el) {\n        el.textContent = String(arr.length);\n      });',
            '      document.querySelectorAll("[data-bm-count]").forEach(function (el) {\n        el.textContent = String(arr.length);\n        el.setAttribute("data-empty", arr.length === 0 ? "1" : "0");\n      });',
        ),
        ('var currentEpUrl = document.body.getAttribute("data-ep-url") || "bookshelf.html";', 'var currentEpUrl = document.body.getAttribute("data-ep-url") || "index.html";'),
        (
            'var lines = ["# 《百亿深渊》个人阅读摘录与笔记", "出品：挖矿小企鹅（https://x.com/goupenguin） · https://goupenguin.github.io/deepread-studio/", ""];',
            f'var lines = ["# 《{full_title}》个人阅读摘录与笔记", "出品：{AUTHOR_NAME}（{AUTHOR_X_URL}） · {SITE_BASE_URL}/mizuhara/", ""];',
        ),
        ('ctx.fillText("EX LIBRIS  ·  天价赌局  ·  VOL. I", 112, 144);', 'ctx.fillText("EX LIBRIS  ·  天价赌局  ·  VOL. II", 112, 144);'),
        (
            'ctx.fillText("《百亿深渊：大王制纸第三代掌门人井川意高如何把 106.8 亿日元融化在牌桌上》", 112, H - 210);',
            f'ctx.fillText("《{title}》", 112, H - 210);',
        ),
        (
            'ctx.fillText("挖矿小企鹅 X @goupenguin  ·  goupenguin.github.io/deepread-studio", 112, H - 114);',
            f'ctx.fillText("{AUTHOR_NAME} X {AUTHOR_X_HANDLE}  ·  goupenguin.github.io/deepread-studio", 112, H - 114);',
        ),
        ('ctx.fillText("渊", sx + ss / 2, sy + ss / 2 + 2);', 'ctx.fillText("守", sx + ss / 2, sy + ss / 2 + 2);'),
        ('ctx.fillText("渊", wx, wy + 1);', 'ctx.fillText("守", wx, wy + 1);'),
        ('a.download = "tokeru-quote-card.png";', 'a.download = "benlei-shishou-quote-card.png";'),
        (
            'var str = "“" + qText + "”\\n——《百亿深渊：大王制纸第三代掌门人井川意高如何把 106.8 亿日元融化在牌桌上》（" + currentEpLabel + "）\\n出品：挖矿小企鹅 https://x.com/goupenguin\\n在线阅读：https://goupenguin.github.io/deepread-studio/";',
            f'var str = "“" + qText + "”\\n——《{full_title}》（" + currentEpLabel + "）\\n出品：{AUTHOR_NAME} {AUTHOR_X_URL}\\n在线阅读：{SITE_BASE_URL}/mizuhara/";',
        ),
        ('a.download = "tokeru-reading-notes.md";', 'a.download = "benlei-shishou-notes.md";'),
        ('el.textContent = "已读 " + count + " / " + totalEps + " 集";', 'el.textContent = "已读 " + count + " / " + totalEps + " 章";'),
        ('if (tx) tx.textContent = done ? "本集已读" : "标记本集已读";', 'if (tx) tx.textContent = done ? "本章已读" : "标记本章已读";'),
        (
            'meta.textContent = "已索引 " + entries.length + " 个章节与作战室切片 · 试试搜索“赤平制纸”“可转债”“水原一平”“华克山庄”";',
            'meta.textContent = "已索引 " + entries.length + " 个章节切片 · 试试搜索“5848”“0373”“Jay Min”“195,113”“鲍耶”";',
        ),
        ('if (!/^ep\\d{2}\\.html$/.test(href) && href !== "bookshelf.html") return;', 'if (!/^ep\\d{2}\\.html$/.test(href) && href !== "index.html") return;'),
        ('var totalEps = Number(body.getAttribute("data-total-eps") || "24") || 24;', 'var totalEps = Number(body.getAttribute("data-total-eps") || "8") || 8;'),
        (
            '      var file = "bg_tokyo_warm.jpg";\n      if (amb === "rain") file = "bg_tokyo_neon.jpg";\n      else if (scene === "ginza") file = light === "off" ? "bg_ginza_dim.jpg" : "bg_ginza_warm.jpg";',
            '      var file = "bg_locker_warm.jpg";\n      if (amb === "rain") file = "bg_tokyo_neon.jpg";\n      else if (scene === "locker") file = light === "off" ? "bg_locker_dim.jpg" : "bg_locker_warm.jpg";',
        ),
        # Fix relative study-plate path because Book 2 lives under docs/mizuhara/!
        ("url('./assets/study/", "url('../assets/study/"),
        ('src="./assets/study/', 'src="../assets/study/'),
        ('"./assets/study/', '"../assets/study/'),
    ]
    for old, new in replacements:
        if old in js:
            js = js.replace(old, new)

    # Replace initTriCurrencySwitcher with Book 2 USD-first click-in-prose switcher
    old_tri_start = "  function initTriCurrencySwitcher() {"
    old_tri_end = "  /* =========================================================\n   * INLINE CHARACTER & ENTITY MINI-DOSSIER POPOVERS"
    i0 = js.index(old_tri_start)
    i1 = js.index(old_tri_end)
    new_tri = """  function initTriCurrencySwitcher() {
    var body = document.getElementById("articleBody");
    if (!body) return;

    var TRI_RE = /((?:约\\s*)?[\\d.,]+(?:\\s*[万亿])?\\s*美元)\\s*[（(]\\s*(?:=\\s*([^=）)]+?日元)\\s*=\\s*([^）)]+?人民币)|约合\\s*([^、）)]+?日元)\\s*[、=]\\s*([^）)]+?人民币))\\s*[）)]/g;
    var ORDER = ["USD", "CNY", "JPY"];
    var NAMES = { USD: "美元", CNY: "人民币", JPY: "日元" };

    var walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    var node;
    while ((node = walker.nextNode())) {
      if (!node.nodeValue || node.nodeValue.indexOf("人民币") === -1) continue;
      var p = node.parentNode;
      if (!p || p.closest("code, pre, script, style, .sandbox-card, .brain-ppt-lab, .tri-amt")) continue;
      nodes.push(node);
    }

    var amtSpans = [];
    nodes.forEach(function (textNode) {
      var val = textNode.nodeValue;
      TRI_RE.lastIndex = 0;
      if (!TRI_RE.test(val)) return;
      TRI_RE.lastIndex = 0;
      var frag = document.createDocumentFragment();
      var lastIdx = 0;
      var m;
      while ((m = TRI_RE.exec(val)) !== null) {
        if (m.index > lastIdx) frag.appendChild(document.createTextNode(val.slice(lastIdx, m.index)));
        var usd = (m[1] || "").trim();
        var jpy = (m[2] || m[4] || "").trim();
        var cny = (m[3] || m[5] || "").trim();
        var span = document.createElement("span");
        span.className = "tri-amt";
        span.setAttribute("role", "button");
        span.setAttribute("tabindex", "0");
        span.setAttribute("title", "点击切换币种：" + usd + " / " + cny + " / " + jpy);
        span.setAttribute("data-usd", usd);
        span.setAttribute("data-jpy", jpy);
        span.setAttribute("data-cny", cny);
        var mainEl = document.createElement("span");
        mainEl.className = "amt-main";
        var subEl = document.createElement("span");
        subEl.className = "amt-sub";
        span.appendChild(mainEl);
        span.appendChild(subEl);
        frag.appendChild(span);
        amtSpans.push(span);
        lastIdx = m.index + m[0].length;
      }
      if (lastIdx < val.length) frag.appendChild(document.createTextNode(val.slice(lastIdx)));
      textNode.parentNode.replaceChild(frag, textNode);
    });

    var pop = document.getElementById("currencyPop");
    var popTimer = null;
    function showPop(target, mode) {
      if (!pop || !target) return;
      var usd = target.getAttribute("data-usd");
      var cny = target.getAttribute("data-cny");
      var jpy = target.getAttribute("data-jpy");
      var others = mode === "CNY" ? (usd + " · " + jpy) : (mode === "JPY" ? (usd + " · " + cny) : (cny + " · " + jpy));
      pop.innerHTML = "已切为 <strong>" + NAMES[mode] + "</strong> · " + escHtml(others);
      var rect = target.getBoundingClientRect();
      var cx = Math.min(window.innerWidth - 130, Math.max(130, rect.left + rect.width / 2));
      var top = rect.top - 42;
      if (top < 58) top = rect.bottom + 10;
      pop.style.left = cx + "px";
      pop.style.top = top + "px";
      pop.classList.add("show");
      clearTimeout(popTimer);
      popTimer = setTimeout(function () { pop.classList.remove("show"); }, 2200);
    }

    function applyCurrency(mode) {
      amtSpans.forEach(function (span) {
        var usd = span.getAttribute("data-usd");
        var jpy = span.getAttribute("data-jpy");
        var cny = span.getAttribute("data-cny");
        var mainEl = span.querySelector(".amt-main");
        var subEl = span.querySelector(".amt-sub");
        if (!mainEl || !subEl) return;
        if (mode === "CNY") { mainEl.textContent = cny; subEl.textContent = "（" + usd + " · " + jpy + "）"; }
        else if (mode === "JPY") { mainEl.textContent = jpy; subEl.textContent = "（" + usd + " · " + cny + "）"; }
        else { mainEl.textContent = usd; subEl.textContent = "（" + cny + " · " + jpy + "）"; }
      });
    }

    function cycleFromInline(target) {
      var cur = document.documentElement.getAttribute("data-currency") || "USD";
      var next = ORDER[(ORDER.indexOf(cur) + 1) % ORDER.length];
      document.documentElement.setAttribute("data-currency", next);
      try { localStorage.setItem("b2-mag-currency", next); } catch (e) {}
      document.querySelectorAll("[data-set-currency]").forEach(function (b) { b.classList.toggle("active", b.getAttribute("data-set-currency") === next); });
      document.querySelectorAll("[data-cur-label]").forEach(function (el) { el.textContent = next; });
      applyCurrency(next);
      target.classList.add("is-flashing");
      setTimeout(function () { target.classList.remove("is-flashing"); }, 360);
      showPop(target, next);
    }

    body.addEventListener("click", function (e) {
      var amt = e.target.closest(".tri-amt");
      if (!amt) return;
      e.stopPropagation();
      cycleFromInline(amt);
    });
    body.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      var amt = e.target.closest(".tri-amt");
      if (!amt) return;
      e.preventDefault();
      cycleFromInline(amt);
    });
    window.addEventListener("scroll", function () { if (pop) pop.classList.remove("show"); }, { passive: true });

    onCurrencyUpdated = applyCurrency;
    applyCurrency(document.documentElement.getAttribute("data-currency") || "USD");
  }

"""
    js = js[:i0] + new_tri + js[i1:]

    # Strip Book 1's hardcoded ENTITY_PROFILES
    ep_start = js.index("  var ENTITY_PROFILES = [")
    ep_end = js.index("  function initInlineEntities() {")
    js = js[:ep_start] + "  var ENTITY_PROFILES = [];\n\n" + js[ep_end:]

    # Keep initVisitorStats live! Strip only Book 1's War Room Dashboard & Book 1 sandboxes
    dash_start = js.index("  function initDashboard() {")
    stats_start = js.index("  function initVisitorStats() {")
    book2_exhibits_js = """  /* =========================================================
   * BOOK 2 INTERACTIVE EXHIBITS (对读 Tab Switcher)
   * ========================================================= */
  function initDashboard() {}
  var SANDBOX_REGISTRY = {};

  function initExhibits() {
    document.querySelectorAll("[data-exhibit]").forEach(function (box) {
      var tabs = Array.prototype.slice.call(box.querySelectorAll('[role="tab"]'));
      var panels = Array.prototype.slice.call(box.querySelectorAll('[role="tabpanel"]'));
      if (!tabs.length) return;
      function activate(idx) {
        tabs.forEach(function (btn, i) {
          var on = i === idx;
          btn.setAttribute("aria-selected", on ? "true" : "false");
          btn.setAttribute("tabindex", on ? "0" : "-1");
        });
        panels.forEach(function (pan, i) { pan.hidden = i !== idx; });
      }
      tabs.forEach(function (btn, idx) {
        btn.addEventListener("click", function () { activate(idx); });
        btn.addEventListener("keydown", function (e) {
          if (e.key === "ArrowRight") { e.preventDefault(); var n = (idx + 1) % tabs.length; activate(n); tabs[n].focus(); }
          else if (e.key === "ArrowLeft") { e.preventDefault(); var pr = (idx - 1 + tabs.length) % tabs.length; activate(pr); tabs[pr].focus(); }
        });
      });
      activate(0);
    });
  }

"""
    js = js[:dash_start] + book2_exhibits_js + js[stats_start:]

    # Strip unused legacy study bookshelf helper while preserving initVisitorStats & initReaderAtmosphereAndPageTurn
    sb_start = js.index("  function initStudyBookshelf() {")
    atm_start = js.index("  function initReaderAtmosphereAndPageTurn() {")
    js = js[:sb_start] + "  function initStudyBookshelf() {}\n\n" + js[atm_start:]

    # Wire [data-set-ambient] segmented buttons inside Aa panel
    old_amb_click = '    document.querySelectorAll("[data-cycle-ambient]").forEach(function (btn) {'
    new_amb_click = (
        '    function syncAmbSegs() {\n'
        '      document.querySelectorAll("[data-set-ambient]").forEach(function (b) {\n'
        '        b.classList.toggle("active", b.getAttribute("data-set-ambient") === cur);\n'
        '      });\n'
        '    }\n'
        '    syncAmbSegs();\n'
        '    document.querySelectorAll("[data-set-ambient]").forEach(function (btn) {\n'
        '      btn.addEventListener("click", function () {\n'
        '        var next = btn.getAttribute("data-set-ambient") || "warm";\n'
        '        if (modes.indexOf(next) < 0) return;\n'
        '        cur = next;\n'
        '        root.setAttribute("data-ambient", cur);\n'
        '        try { localStorage.setItem("b2-mag-ambient", cur); } catch (e) {}\n'
        '        syncAmbButtons(); syncAmbSegs(); syncRoomPlate(); readingSound?.scene();\n'
        '      });\n'
        '    });\n'
        '    document.querySelectorAll("[data-cycle-ambient]").forEach(function (btn) {'
    )
    if old_amb_click in js:
        js = js.replace(old_amb_click, new_amb_click, 1)

    js = js.replace(
        "    initReaderAtmosphereAndPageTurn();",
        "    initExhibits();\n    initReaderAtmosphereAndPageTurn();",
        1,
    )
    # Remember returning to study opens Locker Room cleanly
    js += '\ndocument.addEventListener("click",function(e){var a=e.target.closest("a[href=\'../index.html\']");if(a){try{localStorage.setItem("dr-study-scene","locker");}catch(_){}}});\n'
    dst_js.write_text(js, encoding="utf-8")


def render_shell_head(page_title: str, page_desc: str, canonical_path: str, page_kind: str) -> str:
    og_img = f"{SITE_BASE_URL}/assets/book_cover_homeplate.png"
    og_url = f"{SITE_BASE_URL}/mizuhara/{canonical_path}" if canonical_path else f"{SITE_BASE_URL}/mizuhara/"
    return f"""<!DOCTYPE html>
<html lang="zh-CN" data-theme="dark" data-ambient="warm" data-font="serif" data-size="17" data-lh="1.88" data-currency="USD">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{escape(page_title)}</title>
  <meta name="description" content="{escape(page_desc, quote=True)}">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="{escape(SERIES_FULL, quote=True)}">
  <meta property="og:title" content="{escape(page_title, quote=True)}">
  <meta property="og:description" content="{escape(page_desc, quote=True)}">
  <meta property="og:url" content="{escape(og_url, quote=True)}">
  <meta property="og:image" content="{escape(og_img, quote=True)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:creator" content="{AUTHOR_X_HANDLE}">
  <meta name="twitter:title" content="{escape(page_title, quote=True)}">
  <meta name="twitter:description" content="{escape(page_desc, quote=True)}">
  <meta name="twitter:image" content="{escape(og_img, quote=True)}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400&family=Noto+Serif+SC:wght@400;500;600;700&display=swap">
  <link rel="stylesheet" href="./style.css">
  <link rel="stylesheet" href="./brain-labs.css">
  <script>
    (function () {{
      try {{
        var root = document.documentElement;
        var t = localStorage.getItem('b2-mag-theme');
        if (t === 'light' || t === 'sepia' || t === 'dark' || t === 'oled') root.setAttribute('data-theme', t);
        var f = localStorage.getItem('b2-mag-font');
        if (f === 'serif' || f === 'sans' || f === 'editorial') root.setAttribute('data-font', f === 'editorial' ? 'serif' : f);
        var s = localStorage.getItem('b2-mag-size');
        if (s === '15' || s === '17' || s === '19' || s === '21') root.setAttribute('data-size', s);
        var lh = localStorage.getItem('b2-mag-lh');
        if (lh === '1.72' || lh === '1.88' || lh === '2.05') root.setAttribute('data-lh', lh);
        var cur = localStorage.getItem('b2-mag-currency');
        if (cur === 'USD' || cur === 'JPY' || cur === 'CNY') root.setAttribute('data-currency', cur);
        var sc = localStorage.getItem('b2-mag-sidebar-collapsed');
        if (sc === '1' || (sc === null && '{page_kind}' === 'episode')) root.classList.add('sidebar-collapsed');
        var amb = localStorage.getItem('b2-mag-ambient');
        if (amb === 'warm' || amb === 'rain' || amb === 'pure') root.setAttribute('data-ambient', amb);
        var roomScene = localStorage.getItem('dr-study-scene') || 'locker';
        var roomLight = localStorage.getItem('dr-study-light') || 'on';
        if (roomScene !== 'locker' && roomScene !== 'tokyo' && roomScene !== 'mayfair' && roomScene !== 'manhattan') roomScene = 'locker';
        if (roomLight !== 'on' && roomLight !== 'off') roomLight = 'on';
        root.setAttribute('data-room', roomScene);
        root.setAttribute('data-room-light', roomLight);
        var wideRoom = window.matchMedia && window.matchMedia('(min-width: 961px)').matches;
        var saveRoom = navigator.connection && navigator.connection.saveData;
        var themeNow = root.getAttribute('data-theme');
        var ambNow = root.getAttribute('data-ambient') || 'warm';
        if (wideRoom && !saveRoom && ambNow !== 'pure' && (themeNow === 'dark' || themeNow === 'oled')) {{
          var plate = roomLight === 'off' ? 'bg_locker_dim.jpg' : 'bg_locker_warm.jpg';
          if (ambNow === 'rain') plate = 'bg_tokyo_neon.jpg';
          else if (roomScene === 'mayfair') plate = roomLight === 'off' ? 'bg_mayfair_dim.jpg' : 'bg_mayfair_warm.jpg';
          else if (roomScene === 'manhattan') plate = roomLight === 'off' ? 'bg_manhattan_dim.jpg' : 'bg_manhattan_warm.jpg';
          else if (roomScene === 'tokyo') plate = roomLight === 'off' ? 'bg_tokyo_neon.jpg' : 'bg_tokyo_warm.jpg';
          root.style.setProperty('--room-plate', "url('../assets/study/" + plate + "')");
          root.setAttribute('data-room-photo', '1');
        }}
      }} catch (e) {{}}
    }})();
  </script>
</head>"""


def render_shell_chrome(sidebar_html: str, active_title: str) -> tuple[str, str]:
    top_chrome = f"""  <div class="room-plate" id="roomPlate" aria-hidden="true">
    <div class="room-view"><div class="reader-ambient-rain" id="readerAmbientRain" hidden></div></div>
  </div>
  <div class="progress-bar" id="progressBar" aria-hidden="true"></div>
  <div class="reader-ambient-glow" aria-hidden="true"></div>
  <div class="page-turn-curtain" id="pageTurnCurtain" aria-hidden="true"></div>

  <header class="desktop-topbar" id="desktopTopbar">
    <div class="dt-left">
      <a class="dt-btn dt-shelf-btn" href="../index.html" title="返回私人书房">← 返回书房</a>
      <button type="button" class="dt-btn" id="desktopSidebarToggle" aria-label="展开或收起目录栏">
        {SVG_MENU}<span class="dt-lbl" id="desktopSidebarLabel">目录</span>
      </button>
      <a class="dt-crumb" href="index.html">{escape(SHORT_TITLE)}</a>
      <span class="dt-pct is-zero" id="desktopPct" aria-hidden="true"></span>
    </div>
    <div class="dt-right">
      <button type="button" class="dt-btn" data-open-search title="全书搜索 (Ctrl+K)" aria-label="全书搜索">{SVG_SEARCH}</button>
      <button type="button" class="dt-btn" data-open-bookmarks title="我的书签与批注" aria-label="我的书签与批注">{SVG_BM}<span class="bm-badge" data-bm-count data-empty="1">0</span></button>
      <button type="button" class="dt-btn" data-open-aa title="字体、纸色、币种与伴读氛围"><strong>Aa</strong></button>
    </div>
  </header>

  <header class="mobile-bar" id="mobileBar">
    <div class="mobile-left">
      <a class="icon-btn mobile-study-btn" href="../index.html" aria-label="返回书房">← 书房</a>
      <button type="button" class="icon-btn" id="menuToggle" aria-label="打开目录">{SVG_MENU} 目录</button>
    </div>
    <a class="mobile-brand" href="index.html">{escape(SHORT_TITLE)}</a>
    <div class="mobile-actions">
      <button type="button" class="icon-btn" data-open-search aria-label="搜索">{SVG_SEARCH}</button>
      <button type="button" class="icon-btn" data-open-aa aria-label="排版设置">Aa</button>
    </div>
  </header>

  <div class="layout">
    <aside class="sidebar" id="sidebar" aria-label="全书目录">
      <div class="sidebar-head">
        <a class="brand-title" href="index.html">{escape(SHORT_TITLE)}</a>
        <div class="brand-sub">{escape(SERIES_SHORT)} · 第二册 · 共 8 章</div>
        <button type="button" class="sidebar-close" id="sidebarClose" aria-label="关闭目录">✕</button>
      </div>
      <div class="sidebar-progress">
        <div class="sp-row"><span>阅读进度</span><strong data-read-summary>已读 0 / 8 章</strong></div>
        <div class="sp-track"><div class="sp-fill" data-read-bar style="width:0%"></div></div>
      </div>
      <div class="sidebar-body">
        <div class="nav-group-label">全书总览</div>
        <a class="nav-link" href="../index.html">← 返回私人书房</a>
        <a class="nav-link" href="index.html">本书封面与两卷目录</a>
        <a class="nav-link" href="../bookshelf.html">翻看第一册《百亿深渊》</a>
        {sidebar_html}
      </div>
      <div class="sidebar-foot">
        <span>出品：<a href="{AUTHOR_X_URL}" target="_blank" rel="noopener noreferrer">{AUTHOR_NAME} {AUTHOR_X_HANDLE}</a></span>
      </div>
    </aside>
    <div class="sidebar-backdrop" id="sidebarBackdrop" aria-hidden="true"></div>"""

    modals_html = f"""  <!-- Aa Reading Comfort Panel (Canonical sandboxes.js IDs + Book 2 Ambient/Audio) -->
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
      <span class="aa-label">正文字体</span>
      <div class="aa-seg-row two">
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
      <span class="aa-label">金额主显示币种（也可直接点正文金额切换）</span>
      <div class="aa-seg-row three">
        <button type="button" class="aa-seg" data-set-currency="USD">🇺🇸 美元</button>
        <button type="button" class="aa-seg" data-set-currency="CNY">🇨🇳 人民币</button>
        <button type="button" class="aa-seg" data-set-currency="JPY">🇯🇵 日元</button>
      </div>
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
      <span class="aa-label" style="margin:0">环境白噪音</span>
      <button type="button" class="aa-sound-btn" id="readerAudioToggle" aria-label="伴读音效开关">{SVG_MUTE}<span>静音</span></button>
    </div>
  </div>
  <div class="cur-pop" id="currencyPop" role="status" aria-live="polite"></div>

  <!-- Inline Character & Key Account Dossier Popover (16 Book 2 Entities!) -->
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

  <!-- Courtroom Proof Lightbox -->
  <div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-hidden="true">
    <button type="button" class="lightbox-close" id="lightboxClose" aria-label="关闭预览">✕</button>
    <div class="lightbox-inner">
      <img id="lightboxImg" src="" alt="">
      <p id="lightboxCaption"></p>
    </div>
  </div>

  <!-- Global Full-Text Search Modal (Ctrl/Cmd+K) -->
  <div class="modal-backdrop" id="searchModal" role="dialog" aria-modal="true" aria-hidden="true">
    <div class="search-dialog">
      <div class="search-head">
        <span class="search-ico" aria-hidden="true">{SVG_SEARCH}</span>
        <input type="search" id="searchInput" placeholder="搜索全书章节、人物、金额或案卷编号（如：5848、0373、Jay Min、鲍耶）" autocomplete="off">
        <button type="button" class="modal-close" id="searchClose" aria-label="关闭搜索">Esc</button>
      </div>
      <div class="search-meta" id="searchMeta">输入关键词即时检索全书八章与案卷细节</div>
      <div class="search-results" id="searchResults"></div>
      <div class="search-foot">
        <span>支持多词空格组合检索</span>
        <span>↑ ↓ 切换 · Enter 跳转 · Esc 关闭</span>
      </div>
    </div>
  </div>

  <!-- Personal Bookmarks & Notes Drawer -->
  <div class="drawer-backdrop" id="bookmarksBackdrop" aria-hidden="true"></div>
  <aside class="bookmarks-drawer" id="bookmarksDrawer" role="dialog" aria-modal="true" aria-hidden="true" aria-label="我的书签与摘录笔记">
    <div class="drawer-head">
      <div>
        <h3>我的书签与摘录笔记</h3>
        <p id="bookmarksSub">划选正文任意段落可摘录笔记或生成金句图卡</p>
      </div>
      <button type="button" class="modal-close" id="bookmarksClose" aria-label="关闭书签栏">✕</button>
    </div>
    <div class="drawer-actions">
      <button type="button" class="sb-btn primary" id="bmCopyMd">一键复制 Markdown</button>
      <button type="button" class="sb-btn" id="bmDownloadMd">下载 .md 笔记</button>
      <button type="button" class="sb-btn" id="bmClearAll">清空</button>
    </div>
    <div class="drawer-body" id="bookmarksList"></div>
  </aside>

  <!-- Floating Text Selection Action Pill (Note + Quote Card) -->
  <div class="selection-pop" id="selectionPop" aria-hidden="true">
    <button type="button" class="sel-pop-btn" id="selPopNote">摘录笔记</button>
    <span class="sel-pop-sep" aria-hidden="true"></span>
    <button type="button" class="sel-pop-btn accent" id="selPopCard">生成金句卡</button>
  </div>

  <!-- Quick Note Modal -->
  <div class="modal-backdrop" id="noteModal" role="dialog" aria-modal="true" aria-hidden="true">
    <div class="note-dialog">
      <div class="note-head">
        <h3>保存摘录与批注</h3>
        <button type="button" class="modal-close" id="noteClose" aria-label="关闭">✕</button>
      </div>
      <div class="note-body">
        <label class="note-label" for="noteQuoteInput">摘录原文</label>
        <textarea id="noteQuoteInput" rows="3" placeholder="粘贴或输入想收藏的段落金句..."></textarea>
        <label class="note-label" for="noteCommentInput">个人批注（选填）</label>
        <textarea id="noteCommentInput" rows="2" placeholder="写下你的想法或联想到的问题..."></textarea>
      </div>
      <div class="note-foot">
        <button type="button" class="sb-btn" id="noteCancel">取消</button>
        <button type="button" class="sb-btn primary" id="noteSave">保存到我的书签</button>
      </div>
    </div>
  </div>

  <!-- Museum Ex Libris 2x Quote Share Card Generator Modal -->
  <div class="modal-backdrop" id="quoteCardModal" role="dialog" aria-modal="true" aria-hidden="true">
    <div class="qcard-dialog">
      <div class="note-head">
        <h3>藏书票 · 2x 高清金句分享卡</h3>
        <button type="button" class="modal-close" id="qcardClose" aria-label="关闭">✕</button>
      </div>
      <div class="qcard-body">
        <div class="qcard-controls">
          <button type="button" class="sb-btn active" data-qcard-style="ivory">象牙手抄纸 · 朱砂印</button>
          <button type="button" class="sb-btn" data-qcard-style="ginza">胡桃暗金箔 · 火漆</button>
          <button type="button" class="sb-btn" data-qcard-style="tokyo">更衣室夜雨 · 冷金</button>
        </div>
        <div class="qcard-preview-wrap">
          <canvas id="qcardCanvas" width="1080" height="1350"></canvas>
        </div>
      </div>
      <div class="note-foot">
        <button type="button" class="sb-btn" id="qcardCopyText">复制纯文字</button>
        <button type="button" class="sb-btn primary" id="qcardDownload">下载 2x 典藏 PNG</button>
      </div>
    </div>
  </div>"""

    return top_chrome, modals_html


def build_book2_public(docs_dir: Path) -> None:
    data = json.loads((EX2_DIR / "book2_data.json").read_text(encoding="utf-8"))
    title = data["title"]
    subtitle = data["subtitle"]
    full_title = f"{title}：{subtitle}"
    chapters = data["chapters"]

    out_dir = docs_dir / "mizuhara"
    proofs_dst = out_dir / "assets" / "proofs"
    if out_dir.exists():
        shutil.rmtree(out_dir)
    proofs_dst.mkdir(parents=True, exist_ok=True)

    # Copy 13 courtroom proof PNGs
    for p in sorted((EX2_DIR / "assets" / "proofs").glob("*.png")):
        shutil.copy2(p, proofs_dst / p.name)

    # Copy Brain Anatomy PPT Lab assets + study scripts
    shutil.copy2(TOOLS_DIR / "brain-labs.js", out_dir / "brain-labs.js")
    shutil.copy2(TOOLS_DIR / "brain-labs.css", out_dir / "brain-labs.css")
    for s in ("study-sound.js", "rain-glass.js"):
        shutil.copy2(TOOLS_DIR / s, out_dir / s)

    # Style & adapted JS based on docs/style.css & docs/sandboxes.js
    base_css = (docs_dir / "style.css").read_text(encoding="utf-8")
    (out_dir / "style.css").write_text(base_css + "\n" + EXTRA_CSS, encoding="utf-8")
    adapt_book2_sandboxes(docs_dir / "sandboxes.js", out_dir / "sandboxes.js", full_title, title)

    vol_by_ep = {ep_n: v for v in VOLUMES for ep_n in v["eps"]}
    ep_keys = [f"ep{c['n']:02d}" for c in chapters]
    ep_keys_attr = escape(json.dumps(ep_keys))
    entities_json = json.dumps(BOOK2_ENTITIES, ensure_ascii=False)

    # Build sidebar HTML helper
    def build_sidebar(active_ek: str = "") -> str:
        parts = []
        for v in VOLUMES:
            parts.append(f'<div class="nav-group-label">{escape(v["title"])}</div>')
            for ch in chapters:
                if ch["n"] not in v["eps"]:
                    continue
                ek = f"ep{ch['n']:02d}"
                cls = "nav-link active" if ek == active_ek else "nav-link"
                parts.append(
                    f'<a class="{cls}" href="{ek}.html" data-nav-ep="{ek}">'
                    f'<span class="nav-ep-num">{ch["n"]:02d}</span>'
                    f'<span class="nav-ep-title">{escape(ch["title"])}</span>'
                    f'<span class="nav-read-dot" aria-hidden="true"></span></a>'
                )
        return "\n        ".join(parts)

    search_entries = []
    chapter_meta = []
    exhibit_counter = 0
    total_chars = 0

    for idx, ch in enumerate(chapters):
        n = ch["n"]
        ek = f"ep{n:02d}"
        vol = vol_by_ep[n]
        lab_spec = BRAIN_LAB_PLACEMENTS.get(n)

        zh_chars = sum(
            len(re.findall(r"[\u4e00-\u9fff]", plain(item["data"])))
            for item in ch["prose"]
            if item["kind"] in ("head", "par")
        ) + len(re.findall(r"[\u4e00-\u9fff]", plain(ch["how"])))
        total_chars += zh_chars
        read_min = max(5, round(zh_chars / 420))

        first_excerpt = ""
        exhibit_count = 0
        proof_count = 0
        body_chunks = [
            f'<div class="chapter-lede-box">{ch["quote"]}</div>',
            f'<p class="rate-note">{ch["rate"]} 点击文中带点线的金额，可随时切换美元、人民币与日元。</p>',
        ]

        cur_sec_id = "intro"
        cur_sec_heading = ch["title"]
        cur_sec_buf = [plain(ch["quote"])]
        lab_inserted = False

        def flush_search() -> None:
            txt = " ".join(x for x in cur_sec_buf if x).strip()
            if txt:
                url = f"{ek}.html" if cur_sec_id == "intro" else f"{ek}.html#{cur_sec_id}"
                search_entries.append({
                    "id": f"{ek}:{cur_sec_id}",
                    "type": "episode",
                    "ep_key": ek,
                    "badge": f"EP {n:02d}",
                    "volume": vol["title"],
                    "title": ch["title"],
                    "heading": cur_sec_heading,
                    "url": url,
                    "text": txt,
                })

        for item in ch["prose"]:
            kind, ident, d = item["kind"], item["ident"], item["data"]
            if kind == "head":
                # If previous section was our Brain Lab target, inject the lab cleanly right before the next H2!
                if lab_spec and cur_sec_id == lab_spec[0] and not lab_inserted:
                    body_chunks.append(f'<section class="brain-ppt-lab" id="lab-{lab_spec[1]}" data-brain-lab="{lab_spec[1]}" data-brain-base="../assets/brain/"></section>')
                    lab_inserted = True
                flush_search()
                cur_sec_id = ident
                cur_sec_heading = plain(d)
                cur_sec_buf = []
                body_chunks.append(f'<h2 id="{ident}">{d}</h2>')
            elif kind == "par":
                p_txt = plain(d)
                if not first_excerpt and len(p_txt) >= 24:
                    first_excerpt = p_txt[:108] + ("…" if len(p_txt) > 108 else "")
                cur_sec_buf.append(p_txt)
                body_chunks.append(external_links(d.replace("<p>", f'<p id="{ident}">', 1)))
            elif kind == "proof":
                proof_count += 1
                cur_sec_buf.append(d["title"] + " " + d["note"])
                body_chunks.append(render_archive(d))
            else:
                exhibit_counter += 1
                exhibit_count += 1
                ex_text = [d["title"], d["caption"]]
                for tab, rows in d["tabs"]:
                    ex_text.append(tab)
                    for a, b in rows:
                        ex_text.append(f"{a} {b}")
                cur_sec_buf.append(" ".join(ex_text))
                body_chunks.append(render_exhibit(d, exhibit_counter))

        # If Brain Lab target was the last section of the chapter (e.g. c2s05 in EP02), inject right before takeaways!
        if lab_spec and not lab_inserted:
            body_chunks.append(f'<section class="brain-ppt-lab" id="lab-{lab_spec[1]}" data-brain-lab="{lab_spec[1]}" data-brain-base="../assets/brain/"></section>')
            lab_inserted = True

        flush_search()
        body_chunks.append(f'<section class="footnotes-box" id="take{n}">{external_links(ch["how"])}</section>')
        ref_count = ch["refs"].count("<li>")
        body_chunks.append(
            f'<details class="refs-box" id="ref{n}">'
            f'<summary>本章案卷出处与注释（{ref_count} 条）</summary>'
            f'{external_links(ch["refs"])}</details>'
        )

        if idx + 1 < len(chapters):
            nxt = chapters[idx + 1]
            nxt_ek = f"ep{nxt['n']:02d}"
            nxt_quote = plain(nxt["quote"])
            next_card = f"""        <section class="next-ep-card" aria-label="下一章预告">
          <div class="next-ep-kicker">接下来读 · {escape(nxt['number'])}</div>
          <h3 class="next-ep-title">{escape(nxt['title'])}</h3>
          <p class="next-ep-excerpt">{escape(nxt_quote)}</p>
          <div class="next-ep-foot"><a class="hero-cta" href="{nxt_ek}.html">继续读第 {nxt['n']:02d} 章 →</a></div>
          <div class="next-ep-subtle">
            <button type="button" class="text-link-btn" data-toggle-read="{ek}"><span class="read-chip-icon">○</span> <span class="read-chip-text">标记本章已读</span></button>
            <span aria-hidden="true">·</span>
            <button type="button" class="text-link-btn" data-quick-note>记一条批注</button>
            <span aria-hidden="true">·</span>
            <a class="text-link-btn" href="../index.html">← 返回私人书房</a>
          </div>
        </section>"""
            next_foot = f'<a class="footer-btn primary" href="{nxt_ek}.html">下一章：EP {nxt["n"]:02d} →</a>'
            mobile_next = f'<a class="mb-btn primary" href="{nxt_ek}.html" aria-label="下一章">下章 ›</a>'
        else:
            next_card = f"""        <section class="next-ep-card" aria-label="全书完结">
          <div class="next-ep-kicker">全书完结 · 第八章</div>
          <h3 class="next-ep-title">已读完《{escape(title)}》全八章</h3>
          <p class="next-ep-excerpt">全书八章、3 组大脑解剖互动课件、9 组对读档案与 8 处联邦法庭原页节选均已归档。你可以返回私人书房，或继续翻看第一册《百亿深渊》。</p>
          <div class="next-ep-foot">
            <a class="hero-cta" href="../index.html">← 返回私人书房</a>
            <a class="hero-cta secondary" href="../bookshelf.html">翻看第一册《百亿深渊》</a>
          </div>
          <div class="next-ep-subtle">
            <button type="button" class="text-link-btn" data-toggle-read="{ek}"><span class="read-chip-icon">○</span> <span class="read-chip-text">标记本章已读</span></button>
            <span aria-hidden="true">·</span>
            <button type="button" class="text-link-btn" data-open-bookmarks>查看阅读笔记</button>
          </div>
        </section>"""
            next_foot = '<a class="footer-btn primary" href="../index.html">← 返回私人书房</a>'
            mobile_next = '<a class="mb-btn primary" href="index.html" aria-label="本书目录">目录</a>'

        prev_foot = f'<a class="footer-btn" href="ep{chapters[idx - 1]["n"]:02d}.html">← 上一章：EP {chapters[idx - 1]["n"]:02d}</a>' if idx > 0 else '<a class="footer-btn" href="index.html">← 本书目录</a>'
        mobile_prev = f'<a class="mb-btn" href="ep{chapters[idx - 1]["n"]:02d}.html" aria-label="上一章">‹ 上章</a>' if idx > 0 else '<a class="mb-btn" href="index.html" aria-label="本书目录">目录</a>'

        rail_links = "".join(f'<a class="rail-link" href="#{hid}" data-rail-target="{hid}">{escape(hlbl)}</a>' for hid, hlbl in ch["heads"])
        pills = []
        if lab_spec:
            pills.append("大脑解剖互动课件")
        if exhibit_count:
            pills.append(f"{exhibit_count} 组对读")
        if proof_count:
            pills.append("法庭原页")
        pill_label = " · ".join(pills)

        ep_label = f"EP {n:02d}｜{ch['title']}"
        chapter_meta.append({
            "n": n, "ek": ek, "vol": vol, "title": ch["title"], "read_min": read_min,
            "excerpt": first_excerpt, "pill": pill_label,
        })

        top_chrome, modals_html = render_shell_chrome(build_sidebar(ek), ch["title"])
        ep_head = render_shell_head(
            f"EP {n:02d}｜{ch['title']} · {title}",
            f"{plain(ch['quote'])[:140]}",
            f"{ek}.html",
            "episode",
        )
        ep_html = f"""{ep_head}
<body data-page="episode" data-vol="{vol['id']}" data-stat-key="b2_{ek}" data-stats-api="{STATS_API_URL}" data-total-eps="8" data-ep-keys="{ep_keys_attr}" data-ep-key="{ek}" data-ep-url="{ek}.html" data-ep-label="{escape(ep_label, quote=True)}">
{top_chrome}
    <main class="main" id="main">
      <div class="content-wrap has-rail">
        <article class="article-col">
          <div class="article-header is-editorial-clean">
            <div class="ep-kicker-row">
              <a href="index.html#{vol['id']}">{escape(vol['cn'])}</a>
              <span class="ep-kicker-sep">·</span>
              <span>第 {n:02d} 章</span>
            </div>
            <h1 class="article-title">{escape(ch['title'])}</h1>
            <div class="ep-subline">
              <span>约 {read_min} 分钟 · {zh_chars:,} 字</span>
              <span aria-hidden="true">·</span>
              <span>点击金额切换币种</span>
              <span class="meta-stat is-hidden" id="pageStatBadge"><strong id="statPageViews">—</strong> 次阅读<span class="stat-online-wrap is-hidden" id="statOnlineWrap"> · <span class="live-dot" aria-hidden="true"></span><strong id="statOnlineNow">—</strong> 人在线</span></span>
              <button type="button" class="ep-read-toggle" data-toggle-read="{ek}" title="标记本章已读">
                <span class="read-chip-icon">○</span> <span class="read-chip-text">标记已读</span>
              </button>
            </div>
          </div>

          <div class="article-body" id="articleBody">
            {"".join(body_chunks)}
          </div>

          {next_card}

          <nav class="footer-nav" aria-label="章节翻页">
            {prev_foot}
            <a class="footer-btn subtle" href="index.html">本书目录</a>
            {next_foot}
          </nav>

          <footer class="site-footer">
            <span>{escape(SERIES_FULL)} · 出品：<a class="footer-author-link" href="{AUTHOR_X_URL}" target="_blank" rel="noopener noreferrer">{AUTHOR_NAME} {AUTHOR_X_HANDLE}</a></span>
          </footer>
        </article>

        <aside class="article-rail" aria-label="本章小节导航">
          <div class="rail-inner">
            <div class="rail-title">本章小节</div>
            <nav class="rail-nav">{rail_links}</nav>
          </div>
        </aside>
      </div>
    </main>
  </div>

  <nav class="mobile-bottom-bar" id="mobileBottomBar" aria-label="手机阅读工具条">
    {mobile_prev}
    <button type="button" class="mb-btn" id="mobileBottomMenu" aria-label="目录">{SVG_MENU} 目录</button>
    <button type="button" class="mb-btn" data-open-aa>Aa</button>
    <button type="button" class="mb-btn" data-open-bookmarks>书签</button>
    {mobile_next}
  </nav>
{modals_html}
  <script id="bookEntitiesData" type="application/json">{entities_json}</script>
  <script src="./study-sound.js"></script>
  <script src="./rain-glass.js"></script>
  <script src="../reading-clock.js"></script>
  <script src="./sandboxes.js"></script>
  <script src="./brain-labs.js"></script>
</body>
</html>
"""
        (out_dir / f"{ek}.html").write_text(ep_html, encoding="utf-8")

    # Build Book 2 Directory Page (docs/mizuhara/index.html)
    vol_sections = []
    for v in VOLUMES:
        cards = []
        for m in chapter_meta:
            if m["n"] not in v["eps"]:
                continue
            cards.append(
                f'<a class="episode-card" href="{m["ek"]}.html" data-ep-card="{m["ek"]}">'
                f'<div class="episode-card-top">'
                f'<span class="episode-kicker is-serif-num">{m["n"]:02d}</span>'
                f'<span class="episode-status-wrap"><span class="card-read-badge" aria-hidden="true">✓ 已读</span>'
                f'<span class="episode-meta">约 {m["read_min"]} 分钟</span></span></div>'
                f'<h4 class="episode-card-title">{escape(m["title"])}</h4>'
                f'<p class="episode-card-excerpt">{escape(m["excerpt"])}</p>'
                f'<div class="episode-card-foot"><span class="card-pill">{escape(m["pill"])}</span></div></a>'
            )
        vol_sections.append(
            f'<section class="volume-section" id="{v["id"]}" aria-label="{escape(v["range"])}：{escape(v["title"])}">'
            f'<div class="volume-banner fallback-banner {v["theme"]}">'
            f'<div class="volume-content"><div class="volume-kicker">{v["code"]} · {escape(v["range"])}</div>'
            f'<h3 class="volume-title">{escape(v["title"])}</h3>'
            f'<p class="volume-sub">{escape(v["sub"])}</p></div></div>'
            f'<div class="episode-grid">{"".join(cards)}</div></section>'
        )

    top_chrome, modals_html = render_shell_chrome(build_sidebar(""), title)
    idx_head = render_shell_head(
        f"{full_title} · {SERIES_SHORT}",
        f"{subtitle} 全 2 卷 8 章，约 {total_chars / 10000:.1f} 万字，含 3 组大脑解剖互动课件、9 组案卷对读与 13 页美国联邦法庭原页。",
        "",
        "index",
    )
    index_html = f"""{idx_head}
<body data-page="index" data-stat-key="b2_index" data-stats-api="{STATS_API_URL}" data-total-eps="8" data-ep-keys="{ep_keys_attr}">
{top_chrome}
    <main class="main" id="main">
      <div class="content-wrap">
        <section class="cover-hero has-cover-art">
          <div class="cover-hero-main">
            <div class="cover-eyebrow">{escape(SERIES_SHORT)} · VOL. II · 全 8 章</div>
            <h1 class="cover-title">{escape(title)}</h1>
            <p class="cover-subtitle">{escape(subtitle)}</p>
            <p class="cover-lead">基于 16 份、189 页美国加州中区联邦法院公开案卷与多篇神经科学原典写成：从首尔赛后更衣室倒带，还原六年信任黑箱、24 通冒名电话、一万九千次下注、32.5 万美元球员卡包裹，以及 57 个月联邦实刑与 2025 年 6 月正式入狱。</p>
            <div class="hero-cta-row">
              <a class="hero-cta" id="primaryReadCta" href="ep01.html">开始读第一章 →</a>
              <a class="hero-cta secondary" href="../index.html">← 返回私人书房</a>
            </div>
            <div class="hero-stats-inline">
              <span class="meta-stat is-hidden" id="pageStatBadge"><strong id="statPageViews">—</strong> 次阅读<span class="stat-online-wrap is-hidden" id="statOnlineWrap"> · <span class="live-dot" aria-hidden="true"></span><strong id="statOnlineNow">—</strong> 人在线</span></span>
              <span><strong>2 卷 8 章</strong> · 约 {total_chars / 10000:.1f} 万字</span>
              <span><strong>3 组</strong> 大脑解剖互动课件</span>
              <span><strong>9 组</strong> 案卷对读 · <strong>13 页</strong> 法庭原页</span>
            </div>
          </div>
          <a class="hero-cover-art is-poster-cover" href="ep01.html" aria-label="开始读《{escape(title)}》第一章">
            <img src="../assets/book_cover_homeplate.png" alt="《{escape(title)}》封面" loading="eager">
          </a>
        </section>

        <section class="volumes-wrap" aria-label="两卷八章目录">
          {"".join(vol_sections)}
        </section>

        <footer class="site-footer">
          <span>{escape(SERIES_FULL)} · 出品：<a class="footer-author-link" href="{AUTHOR_X_URL}" target="_blank" rel="noopener noreferrer">{AUTHOR_NAME} {AUTHOR_X_HANDLE}</a></span>
        </footer>
      </div>
    </main>
  </div>

  <nav class="mobile-bottom-bar" id="mobileBottomBar" aria-label="手机目录工具条">
    <a class="mb-btn" href="../index.html">← 书房</a>
    <button type="button" class="mb-btn" data-open-aa>Aa 排版</button>
    <button type="button" class="mb-btn" data-open-bookmarks>书签</button>
    <a class="mb-btn primary" href="ep01.html">读第 01 章 ›</a>
  </nav>
{modals_html}
  <script src="./study-sound.js"></script>
  <script src="./rain-glass.js"></script>
  <script src="../reading-clock.js"></script>
  <script src="./sandboxes.js"></script>
</body>
</html>
"""
    (out_dir / "index.html").write_text(index_html, encoding="utf-8")
    (out_dir / "search_index.json").write_text(
        json.dumps({"entries": search_entries}, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    print(f"[OK] Built public Book 2 at: {out_dir}")
    print(f"     Chapters : {len(chapters)} ({total_chars:,} zh chars)")
    print(f"     Brain PPT: {len(BRAIN_LAB_PLACEMENTS)} interactive anatomy decks (EP02, EP03, EP07)")
    print(f"     Exhibits : {exhibit_counter} | Proofs: 13 PNGs | Entities: {len(BOOK2_ENTITIES)}")


if __name__ == "__main__":
    build_book2_public(REPO_ROOT / "docs")
