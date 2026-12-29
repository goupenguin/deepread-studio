# 📚 深度阅读（DeepRead Studio）v4.0

> 把一本难啃的外文原著、商业传记或非虚构纪实，拆成 **「零 AI 腔深度长文 × 原位 2x 信息图卡 × 电影级卷首封面 × 全案作战室与全站秒搜 × 零后端静态互动杂志站（GitHub Pages 直出）× SQLite/JSON 本地知识库」** 的开源数字出版引擎。

🌐 **创刊 01 号旗舰成品 · 在线互动阅读站（四卷 24 集 · 12.7 万字 · 4 张卷首插画 · 23 张 2x 信息图 · 12 个交互实验台）**：
👉 **[https://goupenguin.github.io/deepread-studio/](https://goupenguin.github.io/deepread-studio/)**
🕸️ **全案作战室（8 位人物关系图谱 × 15 年可筛选时间轴 × 106.8 亿资金流向）**：
👉 **[https://goupenguin.github.io/deepread-studio/dashboard.html](https://goupenguin.github.io/deepread-studio/dashboard.html)**

读到章末或选中一段文字，可以分享原文到朋友圈、微博和 X。书签中的私人批注不会随摘录分享。站点维护者可查看[阅读日志与统计口径](worker/README.md)。

[v4.0 核心能力](#一v40-旗舰架构从单书拆解到个人开源数字出版社) · [创刊号《熔ける》24 集全案](#二创刊-01-号旗舰全案熔ける24-集四卷本--127-万字) · [四大零依赖工具](#三四大零依赖命令行工具) · [安装与使用](#四安装与使用方法) · [English Overview](#-english-overview)

---

## 🚀 一、v4.0 旗舰架构：从单书拆解到个人开源数字出版社

把一本十几万字的外文原著丢给 AI，常见结果要么停在“三分钟听书摘要”，要么满纸都是“赋能 / 底层逻辑 / 综上所述 / 值得注意的是”的 AI 腔，甚至把提示词、脚本和工作流黑话直接糊到读者脸上。

**DeepRead Studio v4.0** 提供了一套零外部依赖的完整工程流水线：

1. 🛡️ **前后台严格隔离（Reader Purity Redline）**：给读者看的正文、合订本、信息图卡和在线阅读网站，**零 AI 黑话、零工具术语、零内部课号泄漏**。读者只沉浸在自然人话、一手考据与交互实验里；所有工程规范收进开发者文档与 `tools/`。
2. 🎬 **四角色虚拟编辑部 + 量化去 AI 门禁**：考据员（原书切章 + 外部司法/财报/跨案核实）→ 主讲人（自然白话长文 + 三币种换算）→ 视觉导演（卷首插画 + 2x 信息图卡 + 互动沙盒）→ 冷血去 AI 主编（融合 `blader/humanizer` × `op7418/Humanizer-zh` × `hardikpandya/stop-slop` 规则，强制过 `python tools/slop_scorer.py --reader-mode --min-score 85`）。
3. 🕸️ **全案作战室 + 纯静态秒搜 + 阅读进度与金句笔记**：[`tools/build_site.py`](tools/build_site.py) 一次性编出多书书架架构（`library.json`）、全局案件作战室（`dashboard.html`）、`Ctrl+K` 毫秒级全文搜索（`search_index.json`）、本地已读打勾进度条与划词摘录 Markdown 导出，以及 **12 个原生 JS 互动实验台**——全程纯静态零后端，推上 GitHub Pages 即可直接访问。
4. 📥 **通用电子书切片器 + 严格版权隔离**：[`tools/ingest_book.py`](tools/ingest_book.py) 零依赖切分本地 EPUB / TXT（支持可选 PDF 库）到 `.gitignore` 隔离目录，生成仅含目录结构、字数与高频金额年份的 `manifest.json`，**绝不把任何原书文件或大段版权正文提交进 Git**。
5. 🗄️ **可扩展多书 SQLite + JSON 资料库**：6 张表结构化沉淀书目、原书小标题索引、外部卷宗、跨案对照、公开媒体时间线与分集资产，配套 CI 质检模板（[`templates/github-audit-workflow.yml`](templates/github-audit-workflow.yml)）。

```mermaid
flowchart LR
    A["📥 通用切书器<br/>ingest_book.py (本地版权隔离)<br/>+ 外部判例与跨案档案"] --> B["🎬 四角色编辑部<br/>考据 → 主讲 → 视觉 → 去AI主编"]
    B --> C["🧪 量化门禁<br/>slop_scorer.py --reader-mode ≥ 85"]
    C --> D["🌐 旗舰静态互动杂志站<br/>build_site.py → docs/ (GitHub Pages)<br/>书架 + 24集 + 作战室 + Ctrl+K秒搜 + 12沙盒"]
    C --> E["🗄️ SQLite + JSON 资料库<br/>init_vault.py / vault_cli.py"]
```

---

## 📖 二、创刊 01 号旗舰全案：《熔ける》24 集四卷本 · 12.7 万字

我们在大王纸业前会长井川意高的双册回忆录《熔ける 増補完全版》（11 章、115 个原书小标题）、续篇《熔ける 再び》与 2023 新书《熔ける日本の会社》上跑通了 v4.0 全链路，把故事跨度拉满 **15 年（2011—2026）**，并加入 **德勤审计与特搜部制度深潜、300 亿可转债十年公司法商战、跨案法医对照水原一平（2024–2025）与巴林银行里森 / Archegos 比尔·黄**，最终产出 **四卷 24 集、超 12.7 万中文字**。

- **在线互动阅读站（强烈推荐）**：[https://goupenguin.github.io/deepread-studio/](https://goupenguin.github.io/deepread-studio/)
- **全案作战室（人物图谱 × 时间轴 × 资金流向）**：[https://goupenguin.github.io/deepread-studio/dashboard.html](https://goupenguin.github.io/deepread-studio/dashboard.html)
- **24 集全书目录**：[`examples/tokeru-daio-paper/BOOK_INDEX.md`](examples/tokeru-daio-paper/BOOK_INDEX.md)
- **单文件合订典藏本（12.7 万字）**：[`examples/tokeru-daio-paper/MASTER_BOOK.md`](examples/tokeru-daio-paper/MASTER_BOOK.md)
- **去 AI 量化体检成绩**：全部 **24 集** 在 `slop_scorer.py --reader-mode` 中拿下 **24/24 满分 100.0/100**（禁用 AI 词 0 命中、读者面黑话 0 泄漏）。

以下是其中 3 张真实落地的视觉样张：

### 样张 1｜第一卷电影级卷首插画：新加坡金沙雨夜 VIP 房
![第一卷卷首插画新加坡金沙雨夜](examples/tokeru-daio-paper/assets/vol1_cover_singapore.jpg)

### 样张 2｜7 家法定子公司 106.8 亿日元精确抽血账单（第 07 集）
![7家法定合并子公司106.8亿精确账单](examples/tokeru-daio-paper/assets/ep4_card1_7subs_2x.png)

### 样张 3｜跨案法医对照：井川意高 × 水原一平（第 19 集）
![井川意高与水原一平跨案对照](examples/tokeru-daio-paper/assets/ep19_card_mizuhara_2x.png)

---

## 🛠️ 三、四大零依赖命令行工具

全部工具均仅使用 Python 标准库编写，无需 `pip install` 即可直接运行：

```powershell
# 1. 切分本地电子书到 .gitignore 隔离目录，生成结构化 manifest.json（严禁提交原书）
python tools/ingest_book.py raw_books/my_book.epub --out raw_books/my_book_chapters

# 2. 对读者向文稿运行去 AI 腔 + 读者纯净度量化门禁（目标 ≥ 85 分）
python tools/slop_scorer.py examples/tokeru-daio-paper/episodes --reader-mode --min-score 85

# 3. 一键生成多书书架、全案作战室、全站秒搜与 12 沙盒到 docs/（直出 GitHub Pages）
python tools/build_site.py

# 4. 初始化 / 检索多书 SQLite + JSON 本地知识库
python tools/init_vault.py
python tools/vault_cli.py status
python tools/vault_cli.py search 2009
```

---

## 📦 四、安装与使用方法

### 方式一：作为 Agent Skill 安装（Antigravity / T3 Code / Claude Code / Codex）

将本仓库的 [`SKILL.md`](SKILL.md)、[`PROMPT.md`](PROMPT.md) 和 [`templates/`](templates/) 复制到你的本机 Skills 目录：
- Antigravity：`~/.gemini/config/skills/deepread-studio/`
- Codex：`~/.codex/skills/deepread-studio/`
- Claude Code：`~/.claude/skills/deepread-studio/`

### 方式二：无 Skill 环境直接粘贴 `PROMPT.md`

打开 [**PROMPT.md**](PROMPT.md)，复制对应模板直接粘贴进任意大模型对话窗口即可使用。

---

## 📂 五、仓库目录结构

- [`SKILL.md`](SKILL.md)：DeepRead Studio v4.0 完整执行规范（四卷全案模式、多书书架、全案作战室、Reader Purity 红线）
- [`PROMPT.md`](PROMPT.md)：无 Skill 环境单文件提示词
- [`tools/ingest_book.py`](tools/ingest_book.py)：通用零依赖电子书切片器（EPUB / TXT / 可选 PDF）
- [`tools/slop_scorer.py`](tools/slop_scorer.py)：中英双语去 AI 腔与读者黑话泄漏量化检测器
- [`tools/build_site.py`](tools/build_site.py)：零后端旗舰静态杂志站生成器（多书书架 + 全案作战室 + `Ctrl+K` 秒搜 + 阅读进度/书签 + 12 互动实验台）
- [`tools/init_vault.py`](tools/init_vault.py) & [`tools/vault_cli.py`](tools/vault_cli.py)：6 表 SQLite + JSON 资料库建库与检索 CLI
- [`docs/`](docs/)：已编译好的 GitHub Pages 静态互动阅读站（24 集、`dashboard.html`、`search_index.json`、`library.json`、27 张视觉资产）
- [`examples/tokeru-daio-paper/`](examples/tokeru-daio-paper/)：创刊 01 号完整案例（24 集 12.7 万字、`BOOK_INDEX.md`、`MASTER_BOOK.md`）
- [`templates/`](templates/)：2x Retina 静卡母版、互动沙盒母版、单集大纲母版与 GitHub Actions 质检模板（`github-audit-workflow.yml`）
- [`marketing/twitter-launch-thread.md`](marketing/twitter-launch-thread.md)：开源发布中英文长推文草稿
- [`LICENSE`](LICENSE)：MIT License

---

## 🌍 English Overview

**DeepRead Studio v4.0** is a zero-dependency open-source reading workflow, anti-slop quality gate, and static interactive digital-magazine generator that turns dense foreign nonfiction and biographies into publication-grade multi-volume editions on GitHub Pages—with **zero AI or workflow jargon ever exposed to readers**.

- **Strict Reader Purity Redline**: Engineering scripts, prompts, and course codes live strictly in developer docs; reader pages, illustrations, and interactive sandboxes deliver pure storytelling, verified financial/court dossiers, and natural human prose.
- **Quantitative Anti-Slop Gate (`tools/slop_scorer.py`)**: Synthesizes rules from `blader/humanizer`, `op7418/Humanizer-zh`, and `hardikpandya/stop-slop` with a `--reader-mode` meta-jargon detector; all 24 showcase episodes passed at **100.0/100**.
- **Zero-Backend Digital Magazine Platform (`tools/build_site.py`)**: Generates a multi-book library shell (`library.json`), a global **Case Dashboard** (`dashboard.html` with clickable character network, filterable 2010–2026 timeline & capital-flow visualizer), instant `Ctrl+K` client-side search (`search_index.json`), local reading progress + highlight-to-Markdown bookmarks, and **12 vanilla-JS interactive sandboxes**.
- **Flagship Showcase (*Tokeru* 4-Volume, 24-Episode Full-Case Edition, ~127k Chinese chars)**: Spanning 15 years (2011–2026) of Mototaka Ikawa's 10.68B JPY Daio Paper meltdown, Deloitte audit & Tokuso justice deep dive, 10-year 30B JPY CB corporate law war, forensic parallels with Ippei Mizuhara, Nick Leeson (Barings) & Bill Hwang (Archegos), and his 2022–2026 self-media era—live at **[https://goupenguin.github.io/deepread-studio/](https://goupenguin.github.io/deepread-studio/)**.
