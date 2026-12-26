# 📚 深度阅读（DeepRead Studio）

> 把一本难啃的外文原著、商业传记或非虚构纪实，拆成 **「四轨并行多集精讲 × 方案 C 2x 原位图卡与顶部互动沙盒 × 外部卷宗对账 × 跨库学术联动 × SQLite/JSON 本地知识库」** 的开源阅读工程。

[为什么叫深度阅读](#一为什么叫深度阅读deepread-studio) · [方案 C 混合双打视觉](#二为什么坚持方案-c混合双打图文架构) · [首部实战案例《熔ける》](#三首部完整拆解案例熔ける与熔ける-再び) · [SQLite 资料库命令](#四sqlite--json-结构化资料库) · [安装与使用](#五安装与使用方法) · [English Overview](#-english-overview)

---

## 🎯 一、为什么叫「深度阅读（DeepRead Studio）」？

把一本十几万字的外文原著丢给 AI，常见结果大多停在“几分钟听书摘要”：书里最有质感的细节被磨平，人物怎么一步步走到悬崖边看不见，作者在回忆录里替自己找补的话也照单全收。

我们原本先做过一个单向拆书的原型，后来在真正读完井川意高 14.3 万字日文原著《熔ける 増補完全版》和续篇《熔ける 再び》的过程中，逐步加进了几样真正用得上的东西，于是正式升级重铸为 **深度阅读（DeepRead Studio）**：

1. 📥 **双轨输入 + 版权边界清晰**：有本地电子书（EPUB / PDF / TXT）时，用 Python 按章切到临时目录逐章核对一手细节，但严格隔离版权——**绝不把原书塞进 Git 仓库，也不整章搬运原文**；没有电子书时，先联网核查原语言目次、调查报告与法院判决，绝不替人物编引号对话。
2. 🧭 **四轨并行，不写流水账**：每一集同时推进 **原书现场 × 外部卷宗打假 × 跨学科/脑科学机制 × 商业权力暗战**，加上 **60 秒微观慢动作**、**跨时间线对照** 和结尾可执行的 **现实防坑规矩**（`看到 X → 背后是 Y → 立刻做 Z`）。
3. 🧬 **打通本地学术教材**：如果本机工作区里正好有相关领域的课程或文献库（例如隔壁的 `GPF-301` 赌徒心理、脑科学与金融圈 16 讲），直接把书里的真实节点和顶刊实验（前景理论、伏隔核抢跑、脑岛损伤、遍历性吸收壁）一一对上号。
4. 🗣️ **说正常人话**：引入「熟人聊天检验法」与禁用词清单，去掉常见 AI 黑话和营销号感叹词；所有外币金额统一写成 **`原币金额（=XX美元=XX人民币）`** 并在文首标明固定汇率基准。
5. 🗄️ **聊完不散，沉淀成库**：所有书目、原书小标题索引、外部调查报告、公开媒体时间线、学术映射与分集资产，统一收进 `data/deepread_vault.db`（SQLite）和 `data/exports/*.json`，跨会话、跨书都能随时检索。

```mermaid
flowchart LR
    A["📥 双轨输入<br/>Mode A 本地电子书切章(版权隔离)<br/>Mode B 联网核查一手档案"] --> B["🧭 四轨并行精讲<br/>原书现场 × 外部对账 × 学科机制 × 权力暗战"]
    L["🧬 跨库学术联动<br/>(如 GPF-301 16讲原典)"] --> B
    B --> C["🎨 方案 C 混合双打<br/>正文原位 2x 静卡 + 顶部单互动沙盒"]
    B --> D["🗄️ SQLite + JSON 资料库<br/>books / chapters / dossiers / media / science / episodes"]
    C --> E["📖 分集归档与合订本<br/>episodes/ + assets/ + MASTER_BOOK.md"]
```

---

## 🎨 二、为什么坚持「方案 C（混合双打）」图文架构？

在 T3 Code 等同时支持 Markdown 嵌图与 `html_render` 的环境里，把所有图表一股脑堆在回复顶部会带来明显的阅读割裂：看到第三屏文字时，读者得反复滑回顶部找对应图表。

DeepRead Studio 把视觉元素拆成两条线，各干各的活：

| 视觉模块 | 放哪里 | 解决什么问题 | 制作标准 |
| :--- | :--- | :--- | :--- |
| 🖼️ **2x Retina 静态信息卡** | **精准插在对应正文段落正下方** | 讲到资金账单、演化时间线或脑区机制时，眼睛不用跳来跳去 | `html_preview` 设 `width: 1456`，CSS `html { zoom: 2; }` + `body { width: 712px; }`；逐张肉眼检查 **0 压线、0 溢出、0 截断** 后存 PNG |
| 🎛️ **真·交互式沙盒** | **每集回复顶部（限 1 个）** | 适合亲手拖滑块体会临界点（如参照点锁定、仓位爆仓拐点） | `:root` CSS 变量适配浅/深色主题，内容绝不与正文静卡重复 |

母版源码位于 [`templates/card-2x-retina.template.html`](templates/card-2x-retina.template.html) 与 [`templates/interactive-sandbox.template.html`](templates/interactive-sandbox.template.html)。

---

## 📖 三、首部完整拆解案例：《熔ける》与《熔ける 再び》

我们在大王制纸前会长井川意高的双册回忆录《熔ける 増補完全版》（11 章、115 个原书小标题）与续篇《熔ける 再び そして会社も失った》（8 章）上完整跑通了这套方法，共产出 **8 集精讲、17 张 2x Retina 静态图卡、全书合订本 `MASTER_BOOK.md`**，并把 2011 年特别调查委员会报告、2015–2018 年可转债诉讼、2013–2026 年公开动态以及 `GPF-301` 16 讲脑科学文献全部装进了 SQLite 资料库。

完整导航见 [`examples/tokeru-daio-paper/README.md`](examples/tokeru-daio-paper/README.md) 与 [`examples/tokeru-daio-paper/BOOK_INDEX.md`](examples/tokeru-daio-paper/BOOK_INDEX.md)。以下是其中 3 张真实导出的 2x Retina 正文穿插样张：

### 样张 1｜抽血漏斗与司法四口径对照（第 1 集）
![2010.05至2011.09大王制纸106.8亿日元抽血漏斗与司法四口径](examples/tokeru-daio-paper/assets/ep1_card1_funnel_2x.png)

### 样张 2｜7 家连结子公司 106.8 亿日元精确分项账单（第 4 集）
![7家连结子公司106.8亿日元精确抽血账单](examples/tokeru-daio-paper/assets/ep4_card1_7subs_2x.png)

### 样张 3｜跨库学术合流：把书中现场对上 GPF-301 顶刊框架（第 7 集）
![跨学科合流GPF-301顶刊框架对照](examples/tokeru-daio-paper/assets/ep7_card2_neuro_2x.png)

---

## 🗄️ 四、SQLite + JSON 结构化资料库

仓库自带可扩展到任意多本书的 6 表关系库（`books`、`chapters`、`external_dossiers`、`public_media_timeline`、`science_mappings`、`episodes`）和命令行管家 [`tools/vault_cli.py`](tools/vault_cli.py)，全程零外部依赖（仅用 Python 标准库 `sqlite3` / `json` / `argparse`）。

```powershell
# 1. 初始化或重建 SQLite 数据库，并自动导出全部 JSON 镜像
python tools/init_vault.py

# 2. 查看全库统计面板（书目、章节、卷宗、公开动态、学术映射、分集数量）
python tools/vault_cli.py status

# 3. 列出已入库书目与版权/汇率声明
python tools/vault_cli.py book list

# 4. 跨 6 张表全局关键词检索（例如查 2009、2815、北越、脑岛）
python tools/vault_cli.py search 2009

# 5. 查看外部调查卷宗 / 跨学科顶刊映射
python tools/vault_cli.py dossiers
python tools/vault_cli.py science

# 6. 重新导出全部可读 JSON 快照至 data/exports/
python tools/vault_cli.py export
```

---

## 🛠️ 五、安装与使用方法

### 方式一：作为 Agent Skill 安装（T3 Code / Antigravity / Claude Code / Codex）

将本仓库的 [`SKILL.md`](SKILL.md)、[`PROMPT.md`](PROMPT.md) 和 [`templates/`](templates/) 复制到你的本机 Skills 目录：
- Antigravity：`~/.gemini/config/skills/deepread-studio/`
- Claude Code：`~/.claude/skills/deepread-studio/`
- Codex：`~/.codex/skills/deepread-studio/`

在对话里直接说明：
> “启用 `deepread-studio`，我想精读《【书名与作者】》（附本地电子书路径 / 或先联网核实原版目录），锁定汇率基准后按方案 C 排片并开讲第 1 集。”

### 方式二：无 Skill 环境直接粘贴 `PROMPT.md`

打开 [**PROMPT.md**](PROMPT.md)，复制对应版本直接粘贴进 ChatGPT / Claude / Gemini 任意网页对话框即可开工。

---

## 📂 六、仓库目录结构

- [`SKILL.md`](SKILL.md)：DeepRead Studio Skill 2.0 完整执行规范
- [`PROMPT.md`](PROMPT.md)：无 Skill 环境单文件提示词
- [`templates/`](templates/)：2x Retina 静卡母版、顶部互动沙盒母版、单集四轨写作母版
- [`tools/init_vault.py`](tools/init_vault.py) & [`tools/vault_cli.py`](tools/vault_cli.py)：SQLite 6 表建库脚本与命令行检索/导出管家
- [`data/deepread_vault.db`](data/deepread_vault.db) & [`data/exports/`](data/exports/)：本地资料库主库与可读 JSON 快照
- [`examples/tokeru-daio-paper/`](examples/tokeru-daio-paper/)：首部全书实战拆解案例（8 集精讲、17 张 2x PNG 资产、`BOOK_INDEX.md`、`MASTER_BOOK.md`）
- [`docs/twitter-launch-thread.md`](docs/twitter-launch-thread.md)：开源发布中英文长推文草稿
- [`LICENSE`](LICENSE)：MIT License

---

## 🌍 English Overview

**DeepRead Studio** is an open-source workflow and local SQLite/JSON knowledge vault for reading dense foreign nonfiction, business biographies, and behavioral science classics deeply—without collapsing them into shallow 3-minute summaries or echoing a memoir author's blind spots.

- **Dual-Track Input with Strict Copyright Hygiene**: Mode A splits local ebooks (EPUB/PDF/TXT) chapter-by-chapter in a scratch folder to verify granular facts while keeping raw books and verbatim body text strictly out of Git (`.gitignore` enforced). Mode B cross-checks primary-language tables of contents, court filings, and investigation reports online with zero fabricated dialogue quotes.
- **4-Track Narrative Engine + Cross-Repo Science Linking**: Every episode weaves together Primary Text Immersion, External Dossier Fact-Checking, Behavioral/Neuroscience Mechanisms (optionally linked to local curricula such as `GPF-301`), and Corporate Governance/Power Undercurrents—plus a 60-second micro-scene zoom, cross-timeline contrast, and actionable `See X → Mechanism Y → Action Z` playbooks.
- **Plan C Hybrid Visuals**: Single-purpose 2x Retina PNG cards (`width: 1456`, `html { zoom: 2; }`, `body { width: 712px; }`, visually checked for zero overlap) embedded inline right below the relevant paragraph, paired with at most one compact interactive `html_render` sandbox at the top.
- **Reusable SQLite + JSON Vault**: A 6-table schema (`books`, `chapters`, `external_dossiers`, `public_media_timeline`, `science_mappings`, `episodes`) managed via a zero-dependency Python CLI (`tools/vault_cli.py`).
- **First Full Showcase**: Mototaka Ikawa's *Tokeru* (Expanded Edition, 11 chapters / 115 subheadings) and its sequel *Tokeru Futatabi* (8 chapters)—packaged into 8 episodes, 17 2x PNG cards, verified 7-subsidiary financial ledgers, and 2013–2026 public-record tracking.
