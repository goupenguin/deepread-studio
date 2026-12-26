# 🐦 DeepRead Studio v3.0 开源发布推文草稿（中文 + 英文）

> 说明：发布前只需核对 GitHub Pages 链接可打开即可。每条已标注推荐配图，风格保持克制、高信息密度、去 AI 腔。

---

## 🇨🇳 中文版长推（6 条）

### 1/6（开篇钩子｜推荐配图：在线阅读站首页截图 或 `ep1_card1_funnel_2x.png`）
想读日本大王纸业前会长井川意高的日文回忆录《熔ける》，啃原书太累，丢给 AI 又只会吐出三分钟鸡汤摘要。

索性搭了一套开源的 **深度阅读（DeepRead Studio）**，顺手把这本 14 万字原著、续篇《熔ける 再び》、2011 特别调查报告和 2022–2026 近况，做成了一部 **12 集、6.7 万字、带 9 个可动手交互实验台的在线阅读站**。

直接在线读：https://goupenguin.github.io/deepread-studio/
开源仓库：https://github.com/goupenguin/deepread-studio

### 2/6（原书最震撼的 3 个冷门真相｜推荐配图：`ep04_card_turnaround_2x.png`）
深挖 14 万字日文原著后，发现中文网上流传的版本漏掉了最精彩的东西：

1️⃣ 他根本不是草包富三代：27 岁接手负债 900 亿日元的名古屋纸浆扭亏为盈，把无偿加班改名“黑加班”精确管到 1 分钟，砸 200 亿收购宝洁 Attento。
2️⃣ 2009 年秋他其实已经把赌债全额赢回来了，只差收手一步。
3️⃣ 全书最痛的一句自白藏在第八章末尾：他在大王纸业干了 20 年，“从来没有快乐过，工作纯粹只是痛苦”。

### 3/6（跨度 15 年的尾声：从澳门包厢到流量老虎机｜推荐配图：`ep12_card_selfmedia_2x.png`）
我们把故事一直追到了 2026 年：
• 2016 年底出狱立誓绝不再犯，18 个月后拎着 3000 万冲进首尔华克山庄，四天翻到 9 亿又一个月清零；
• 叔父倒戈、300 亿可转债稀释，老父 2019 年抱憾离世留下“与佐光同归于尽也在所不惜”的绝笔；
• 2022–2026 转战自媒体，YouTube 做到 30 万订阅，却在 2025 年 6 月因 X 平台辱骂参议员败诉赔 55 万日元，10 月和当年坐牢送坐垫的挚友堀江贵文公开翻脸。

同一颗追求即时反馈的大脑，只是换了一台零本金的老虎机。

### 4/6（为什么读起来不像 AI 写的？｜推荐配图：`ep4_card1_7subs_2x.png`）
这次给整个工作流装了两条硬规矩：

• **前后台彻底隔离**：读者页面绝不允许出现任何 AI、提示词、数据库或工程术语，只留纯故事、真账单和心理学机制。
• **量化去 AI 门禁**：把 GitHub 上高星去 AI 项目整合成零依赖检测脚本 `slop_scorer.py`，自动抓“底层逻辑 / 综上所述 / 不是 X 而是 Y / 破折号泛滥 / 内部黑话”。12 集全部打回重写到 100/100 才放行。

### 5/6（开源了什么工具？｜推荐配图：`ep11_card_neuro_clean_2x.png`）
仓库里全部工具都是纯 Python 标准库零依赖，MIT 协议直接拿走就能拆你自己的书：

• `tools/ingest_book.py`：本地 EPUB/TXT 切章并生成结构化索引（严格版权隔离，原书不进 Git）
• `tools/slop_scorer.py`：中英双语去 AI 腔与黑话泄漏评分器
• `tools/build_site.py`：一键把分集 Markdown + 2x 信息图 + 原生 JS 互动实验台编译成 GitHub Pages 静态杂志站
• `tools/vault_cli.py`：多书 SQLite + JSON 本地知识库检索

### 6/6（收尾行动号召｜推荐配图：`ep12_card_six_rules_2x.png`）
井川意高入狱前在书尾写下一句话：“最不能信任的，就是自己。”

全书最后一集把澳门赌场当年对他用过的 6 套顺滑收割术全部倒过来用，写成了普通人也能照做的 6 道“笨规矩”和在线自检清单。

欢迎试读、提 Issue，或者用这套 Skill 拆下一本你想啃的厚书：
👉 阅读站：https://goupenguin.github.io/deepread-studio/
👉 GitHub：https://github.com/goupenguin/deepread-studio

---

## 🇬🇧 English Launch Thread (4 Posts)

### 1/4
I wanted to read Mototaka Ikawa’s 140k-char Japanese memoir *Tokeru* (how the 3rd-gen Daio Paper chairman burned 10.68B JPY / ~$133.5M in Macau & Singapore VIP rooms)—without settling for a shallow 3-minute AI summary.

So I built **DeepRead Studio v3.0**: an open-source deep-reading pipeline + zero-backend interactive magazine generator.

Live 12-episode interactive showcase (with 9 vanilla-JS sandboxes):
https://goupenguin.github.io/deepread-studio/
GitHub: https://github.com/goupenguin/deepread-studio

### 2/4
Two engineering rules changed everything:

1. **Strict Reader Purity**: Zero AI/workflow jargon ever leaks into reader prose or the web UI—readers get pure narrative, verified 7-subsidiary ledgers, and neuroscience/behavioral finance woven in naturally.
2. **Quantitative Anti-Slop Gate (`tools/slop_scorer.py`)**: Combines rules from top anti-AI-writing projects into a zero-dependency scorer + GitHub Actions CI check. Every episode must pass ≥ 85/100 before publishing (all 12 hit 100/100).

### 3/4
Everything in the repo runs on Python standard library alone (MIT license):
• `tools/ingest_book.py` — local EPUB/TXT chapter slicer with strict copyright isolation (raw books never touch Git)
• `tools/slop_scorer.py` — bilingual AI-slop & meta-jargon detector
• `tools/build_site.py` — compiles episodes, 2x Retina cards, and interactive JS sandboxes into a GitHub Pages static site (`docs/`)
• `tools/vault_cli.py` — reusable multi-book SQLite + JSON knowledge vault

### 4/4
In the showcase, we tracked Ikawa across 15 years (2011–2026): from 48-hour Marina Bay Sands binges and Kitsuregawa prison (#2815) to his 2018 Seoul relapse, family boardroom coup, and 2022–2026 self-media era—closing with 6 practical friction rules for everyday decisions.

Try the live reader or fork the workflow for your own books:
https://github.com/goupenguin/deepread-studio
