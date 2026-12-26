# 📚 深度阅读（DeepRead Studio）v3.0

> 把一本难啃的外文原著、商业传记或非虚构纪实，拆成 **「零 AI 腔深度长文 × 原位 2x 信息图卡 × 零后端静态互动杂志站（GitHub Pages 直出）× 外部卷宗对账 × SQLite/JSON 本地知识库」** 的开源阅读工程。

🌐 **首部全本实战成品 · 在线互动阅读站（12 集 · 6.7 万字 · 19 张 2x 信息图 · 9 个原生 JS 互动实验台）**：
👉 **[https://goupenguin.github.io/deepread-studio/](https://goupenguin.github.io/deepread-studio/)**

[v3.0 新特性](#一v30-核心架构前后台严格隔离--全链路自动化) · [首部实战案例《熔ける》](#二首部全本实战案例熔ける与熔ける-再び12-集--67-万字) · [四大零依赖工具](#三四大零依赖命令行工具) · [安装与使用](#四安装与使用方法) · [English Overview](#-english-overview)

---

## 🚀 一、v3.0 核心架构：前后台严格隔离 × 全链路自动化

把一本十几万字的外文原著丢给 AI，常见结果要么停在“三分钟听书摘要”，要么满纸都是“赋能 / 底层逻辑 / 综上所述 / 值得注意的是”的 AI 腔，甚至把提示词、脚本和工作流黑话直接糊到读者脸上。

**DeepRead Studio v3.0** 用一条完整工程流水线解决这四个痛点：

1. 🛡️ **前后台严格隔离（Reader Purity Redline）**：给读者看的正文、合订本、信息图卡和在线阅读网站，**零 AI 黑话、零工具术语、零内部课号泄漏**。读者只沉浸在自然人话、真实一手细节和可动手的交互实验里；所有工程规范严格收进开发者文档与 `tools/`。
2. 🎬 **四角色虚拟编辑部 + 量化去 AI 门禁**：考据员（原书切章 + 外部司法/财报核实）→ 主讲人（自然白话精讲 + 三币种换算）→ 视觉导演（2x 静卡 + 原生 JS 互动实验台）→ 冷血去 AI 主编（融合 `blader/humanizer` × `op7418/Humanizer-zh` × `hardikpandya/stop-slop` 规则，强制过 `python tools/slop_scorer.py --reader-mode --min-score 85`）。
3. 📥 **通用电子书切片器 + 严格版权隔离**：[`tools/ingest_book.py`](tools/ingest_book.py) 零依赖切分本地 EPUB / TXT（支持可选 PDF 库）到 `.gitignore` 隔离目录，生成仅含目录结构、字数与高频金额年份的 `manifest.json`，**绝不把任何原书文件或大段版权正文提交进 Git**。
4. 🌐 **零后端静态互动杂志站生成器**：[`tools/build_site.py`](tools/build_site.py) 一键把分集 Markdown、2x 信息图卡和原生 JS 互动沙盒打包成纯静态 `docs/`，直接推上 GitHub Pages 即可手机/电脑阅读（纸墨浅色 & 暗房深色切换、阅读进度条、灯箱看图、免后端服务器）。
5. 🗄️ **可扩展多书 SQLite + JSON 资料库 + CI 自动门禁**：6 张表结构化沉淀书目、原书小标题索引、外部卷宗、公开媒体时间线、跨学科原典与分集资产，配套 GitHub Actions 模板（[`templates/github-audit-workflow.yml`](templates/github-audit-workflow.yml)）在每次提交自动拦截版权文件、路径泄漏与 AI 腔超标。

```mermaid
flowchart LR
    A["📥 通用切书器<br/>ingest_book.py (本地版权隔离)<br/>+ 外部公开卷宗核实"] --> B["🎬 四角色编辑部<br/>考据 → 主讲 → 视觉 → 去AI主编"]
    B --> C["🧪 量化门禁<br/>slop_scorer.py --reader-mode ≥ 85"]
    C --> D["🌐 静态互动杂志站<br/>build_site.py → docs/ (GitHub Pages)<br/>12集正文 + 2x图卡 + 9个原生JS沙盒"]
    C --> E["🗄️ SQLite + JSON 资料库<br/>init_vault.py / vault_cli.py"]
```

---

## 📖 二、首部全本实战案例：《熔ける》与《熔ける 再び》（12 集 · 6.7 万字）

我们在大王纸业前会长井川意高的双册回忆录《熔ける 増補完全版》（11 章、115 个原书小标题）与续篇《熔ける 再び そして会社も失った》（8 章）上完整跑通了 v3.0 流水线，并把追踪时间线拉到了 **2022–2026 自媒体下半场**（含 4 本新书、专栏、借水原一平案复盘、2025.06 大椿裕子 55 万日元名誉侵权败诉案与 2025.10.21 与堀江贵文在 X 公开决裂）。

- **在线阅读（推荐，含全部 9 个可动手交互实验台）**：[https://goupenguin.github.io/deepread-studio/](https://goupenguin.github.io/deepread-studio/)
- **全书 12 集目录**：[`examples/tokeru-daio-paper/BOOK_INDEX.md`](examples/tokeru-daio-paper/BOOK_INDEX.md)
- **单文件合订本（6.7 万字）**：[`examples/tokeru-daio-paper/MASTER_BOOK.md`](examples/tokeru-daio-paper/MASTER_BOOK.md)
- **去 AI 量化体检成绩**：12 集在 `slop_scorer.py --reader-mode` 中实测 **12/12 满分 100.0/100**（禁用 AI 词 0 命中、读者面黑话 0 泄漏）。

以下是其中 3 张正文原位穿插的 2x Retina 信息图卡样张：

### 样张 1｜27 岁救火战绩：掉进赌场之前，他曾把烂摊子拉回正轨（第 04 集）
![27岁救火战绩与黑加班](examples/tokeru-daio-paper/assets/ep04_card_turnaround_2x.png)

### 样张 2｜7 家法定子公司 106.8 亿日元精确抽血账单（第 07 集）
![7家连结子公司106.8亿日元精确抽血账单](examples/tokeru-daio-paper/assets/ep4_card1_7subs_2x.png)

### 样张 3｜2022–2026 下半场：从澳门包厢到互联网流量老虎机（第 12 集）
![2022至2026下半场自媒体与流量老虎机](examples/tokeru-daio-paper/assets/ep12_card_selfmedia_2x.png)

---

## 🛠️ 三、四大零依赖命令行工具

全部工具均仅使用 Python 标准库编写，无需 `pip install` 即可直接运行：

```powershell
# 1. 切分本地电子书到 .gitignore 隔离目录，生成结构化 manifest.json（严禁提交原书）
python tools/ingest_book.py raw_books/my_book.epub --out raw_books/my_book_chapters

# 2. 对读者向文稿运行去 AI 腔 + 读者纯净度量化门禁（目标 ≥ 85 分）
python tools/slop_scorer.py examples/tokeru-daio-paper/episodes --reader-mode --min-score 85

# 3. 一键生成零后端静态互动杂志站到 docs/（可直接开启 GitHub Pages）
python tools/build_site.py

# 4. 初始化 / 检索多书 SQLite + JSON 本地知识库
python tools/init_vault.py
python tools/vault_cli.py status
python tools/vault_cli.py search 2009
```

---

## 📦 四、安装与使用方法

### 方式一：作为 Agent Skill 安装（Antigravity / T3 Code / Claude Code / Codex）

将本仓库的 [`SKILL.md`](SKILL.md)、[`PROMPT.md`](PROMPT.md) 和 [`templates/`](templates/) 复制到本机 Skills 目录：
- Antigravity：`~/.gemini/config/skills/deepread-studio/`
- Codex：`~/.codex/skills/deepread-studio/`
- Claude Code：`~/.claude/skills/deepread-studio/`

在对话里直接输入：
> “启用 `deepread-studio`，我想精读《【书名与作者】》（附本地电子书路径 / 或先联网核实原版目录），锁定汇率基准后按 3.0 流水线排片开讲，并生成在线阅读站。”

### 方式二：无 Skill 环境直接粘贴 `PROMPT.md`

打开 [**PROMPT.md**](PROMPT.md)，复制对应模板直接粘贴进任意大模型对话窗口即可使用。

---

## 📂 五、仓库目录结构

- [`SKILL.md`](SKILL.md)：DeepRead Studio v3.0 完整执行规范（四角色流水线、Reader Purity 红线、方案 C 视觉规范）
- [`PROMPT.md`](PROMPT.md)：无 Skill 环境单文件提示词
- [`tools/ingest_book.py`](tools/ingest_book.py)：通用零依赖电子书切片器（EPUB / TXT / 可选 PDF）
- [`tools/slop_scorer.py`](tools/slop_scorer.py)：中英双语去 AI 腔与读者黑话泄漏量化检测器
- [`tools/build_site.py`](tools/build_site.py)：零后端静态互动杂志站生成器（Markdown → GitHub Pages + 原生 JS 沙盒）
- [`tools/init_vault.py`](tools/init_vault.py) & [`tools/vault_cli.py`](tools/vault_cli.py)：6 表 SQLite + JSON 资料库建库与检索 CLI
- [`docs/`](docs/)：已编译好的 GitHub Pages 静态互动阅读站（12 集、22 张图卡、9 个交互实验台）
- [`examples/tokeru-daio-paper/`](examples/tokeru-daio-paper/)：首部全本实战案例（12 集 6.7 万字、`BOOK_INDEX.md`、`MASTER_BOOK.md`）
- [`templates/`](templates/)：2x Retina 静卡母版、顶部互动沙盒母版、单集大纲母版
- [`templates/github-audit-workflow.yml`](templates/github-audit-workflow.yml)：GitHub Actions 版权隔离 + 路径防泄 + 去 AI 评分 CI 模板（复制到 `.github/workflows/audit.yml` 即可启用）
- [`marketing/twitter-launch-thread.md`](marketing/twitter-launch-thread.md)：开源发布中英文长推文草稿
- [`LICENSE`](LICENSE)：MIT License

---

## 🌍 English Overview

**DeepRead Studio v3.0** is an open-source reading workflow, zero-dependency CLI toolkit, and static interactive magazine generator for turning dense foreign nonfiction and biographies into immersive, human-voiced multi-episode deep dives—published cleanly to GitHub Pages with **zero AI-workflow jargon exposed to readers**.

- **Strict Reader Purity Redline**: Engineering workflows, prompts, and course codes stay strictly in developer docs; reader-facing chapters, charts, and the web reader contain pure storytelling, verified records, and natural prose.
- **Quantitative Anti-Slop Gate (`tools/slop_scorer.py`)**: Synthesized from `blader/humanizer`, `op7418/Humanizer-zh`, and `hardikpandya/stop-slop` with a `--reader-mode` meta-jargon leak detector and GitHub Actions CI enforcement.
- **Universal Ebook Splitter (`tools/ingest_book.py`)**: Zero-dependency EPUB/TXT chapter slicer (plus optional PDF support) with strict copyright isolation—raw ebooks and copyrighted body text are gitignored and never committed.
- **Zero-Backend Interactive Magazine Site (`tools/build_site.py`)**: Compiles Markdown episodes, 2x Retina inline visual cards, and **9 interactive vanilla-JS sandboxes** into a responsive dark/light static site in `docs/` ready for GitHub Pages.
- **Live Showcase (*Tokeru* & *Tokeru Futatabi*, 12 Episodes, ~67k Chinese chars)**: Read the full 15-year (2011–2026) deep dive into former Daio Paper chairman Mototaka Ikawa's 10.68B JPY gambling meltdown, prison memoir, Seoul relapse, family coup, and 2022–2026 self-media era at **[https://goupenguin.github.io/deepread-studio/](https://goupenguin.github.io/deepread-studio/)**.
