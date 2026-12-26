# 🐦 深度阅读（DeepRead Studio）开源宣发长推文草稿（中文 + English）

> **写法原则**：像一个认真拆完两本书、搭完一套顺手工具的人在跟朋友分享笔记。不喊口号，不吹“改变世界”，用具体细节说话。

---

## 🇨🇳 中文版 Thread（6 条）

### 1/6｜从一本 14.3 万字的日文原书说起
前阵子为了把井川意高的日文原著《熔ける 増補完全版》和续篇《熔ける 再び》真正读透，顺手把我用 AI 深读长书的一套工作流重铸开源了：`goupenguin/deepread-studio`（深度阅读）。

以前让 AI 读长书，出来的大多是“3 分钟总结”，不仅味同嚼蜡，还容易跟着回忆录作者的自辩一路跑偏。

拿到 14.3 万字日文原书切章细核后，挖出来一堆二手中文报道里根本没提的细节。比如：2009 年秋天他其实已经把之前输的钱全赢回来了，账面彻底打平——真正要命的是那次没收手，到了 2010 年才开始从子公司抽钱。

📎 配图：`examples/tokeru-daio-paper/assets/ep1_card1_funnel_2x.png`

---

### 2/6｜有些细节，不读原书和卷宗根本拼不齐
另一个让我印象特别深的细节在文库版增补章《出所》里：

他在喜连川监狱服刑 3 年 2 个月，囚号是 **2815**。点名喊到自己编号的那一秒，他脑子里的第一反应居然是把这四个数字两两拆开算百家乐点数。物理关禁闭关住了手脚，根本没洗掉大脑里刻下的奖赏回路。

光看回忆录也不够。我们把 **2011 年 10 月 27 日特别调查委员会报告** 里 7 家子公司 26 次借款的明细账（27.5 / 24.5 / 22.8 / 22.5 / 5.5 / 3.0 / 1.0 亿日元，合计 106.8 亿）、2015 年 300 亿可转债稀释战、2018 年东京地裁一审，还有老父井川高雄离世后在书房留下的字条，全部跟原书并排对账。

📎 配图：`examples/tokeru-daio-paper/assets/ep4_card1_7subs_2x.png`

---

### 3/6｜把隔壁 16 讲脑科学教材和新闻卷宗装进同一个 SQLite 库
这次升级最顺手的一件事，是把拆书和自己平时学的学科教材打通了。

我本地刚好有一套 16 讲赌徒心理与神经金融课（`GPF-301`）。于是顺手建了一个 6 表 SQLite 数据库（`data/deepread_vault.db`）外加 JSON 镜像，把两本书的 19 章结构化目录、外部司法卷宗、2013～2026 年公开报道，以及 16 讲里的顶刊实验全装在了一起：

- 桌上堆着 20 亿日元（=2500万美元=1.7亿人民币）不走 → Kahneman & Tversky 前景理论 + Lesieur 追损螺旋
- 通宵死磕停不下来 → Venkatraman (2007) 熬夜实验 + Kuhnen & Knutson (2005) 伏隔核抢跑
- 听见囚号算点数 → Robinson & Berridge “想要 ≠ 喜欢”通路分离
- 把家族控股权推上赌桌 → Ole Peters (2019) 遍历性吸收壁

敲一行 `python tools/vault_cli.py search 2009`，原书节点、外部档案和顶刊映射一次全搜出来。

📎 配图：`examples/tokeru-daio-paper/assets/ep7_card2_neuro_2x.png`

---

### 4/6｜为什么图卡要按「方案 C」插在正文里，而不是堆在顶部
在支持 HTML 渲染的对话客户端里踩过一个很实际的坑：把所有图表全塞在顶部 `html_render` 里，看三屏文字还得滑回最上面找图，读着很累。

现在的做法叫「方案 C 混合双打」：
- 静态账单、时间线、机制对照表 → 拆成独立单卡，按 1456px（`zoom: 2` / `body: 712px`）导出 2x Retina PNG，逐张肉眼检查零重叠，精准插在讲到的那一段正下方；
- 顶部只留 1 个真正能拖滑块调参数的互动沙盒，跟正文静卡不重复。

同时严格做好版权隔离：电子书原文件和切章文本全部写进 `.gitignore`，仓库和数据库里只留结构化小标题索引、事实笔记、外部公开档案和个人解读。

📎 配图：`examples/tokeru-daio-paper/assets/ep8_card2_quadrant_2x.png`

---

### 5/6｜还有一条自己定死的规矩：彻底戒掉 AI 腔
用 AI 写长文，最怕满屏“抓手、赋能、底层逻辑、降维打击、综上所述、细思极恐”。

我们直接把“熟人聊天检验法”和一份禁用词黑名单写进了 `SKILL.md`：写完默念一遍，坐桌对面绝不会对朋友说的话立刻删掉；外币数字一律统一换算成 `原币（=XX美元=XX人民币）`，文首写死汇率基准；结尾不写空鸡汤，只留 `看到 X → 背后是 Y → 立刻做 Z` 的具体规矩。

---

### 6/6｜MIT 开源，可以直接拿去拆你书架上的下一本书
整套工具已经整理好开源：
- `SKILL.md`（适合 T3 Code / Antigravity / Claude Code / Codex）
- `PROMPT.md`（任意网页对话框直接复制使用）
- 2x Retina 静卡与顶部互动沙盒 HTML 模板
- 零依赖 SQLite + JSON 资料库脚本（`tools/init_vault.py` & `tools/vault_cli.py`）
- 完整的《熔ける》+《熔ける 再び》8 集示范案例与 17 张 2x 静卡

🔗 https://github.com/goupenguin/deepread-studio

如果你书架上也有一本买了很久、一直没啃完的外文非虚构或商业传记，拿这套骨架试试，读完顺手还能攒出一个能长期检索的个人资料库。

---

## 🇬🇧 English Version Thread (5 Tweets)

### 1/5
I rebuilt and open-sourced my workflow for deeply reading dense foreign nonfiction into a full skill + SQLite knowledge vault: **DeepRead Studio** (`goupenguin/deepread-studio`).

Standard AI book summaries flatten everything into 3-minute bullet points and blindly repeat a memoir author's self-defense.

When we split Mototaka Ikawa's 143k-character Japanese memoir *Tokeru* (Expanded Edition) chapter by chapter and checked it against external records, real details surfaced that secondary articles rarely mention—like how he actually broke completely even in autumn 2009 before crossing the line in 2010, and how hearing his prison number **2815** during roll call still made his brain reflexively calculate baccarat points.

📎 Media: `examples/tokeru-daio-paper/assets/ep1_card1_funnel_2x.png`

---

### 2/5
DeepRead Studio runs a 4-track engine on every episode:
1. Primary text immersion (strictly following real chapter/subheading structure; zero copyright text copied into Git, zero fabricated quotes when no ebook is available)
2. External dossier fact-checking (2011 investigation committee's exact 7-subsidiary ledger totaling ¥10.68B, 2015 ¥30B CB dilution battle, 2018 Tokyo District Court ruling)
3. Cross-repo behavioral & neuroscience linking
4. Corporate governance & boardroom power dynamics

📎 Media: `examples/tokeru-daio-paper/assets/ep4_card1_7subs_2x.png`

---

### 3/5
My favorite upgrade in 2.0: putting the book index, external filings, 2013–2026 public-media timeline, and a 16-lecture behavioral/neuroscience curriculum (`GPF-301`) into the same zero-dependency **SQLite + JSON vault** (`data/deepread_vault.db`).

One CLI search (`python tools/vault_cli.py search 2009`) pulls matching chapter notes, official investigation numbers, and peer-reviewed papers (Kahneman & Tversky, Clark's insula lesion study, Robinson & Berridge, Ole Peters's ergodicity absorbing barrier) together.

📎 Media: `examples/tokeru-daio-paper/assets/ep7_card2_neuro_2x.png`

---

### 4/5
We also standardized **Plan C Hybrid Visuals** to stop split-attention in AI chat UIs:
- Static ledgers, timelines, and frameworks → single-topic 2x Retina PNG cards (`width: 1456`, `zoom: 2`, `body: 712px`), visually checked for zero overlap and placed inline right below the paragraph that explains them.
- Interactive sandboxes → at most one compact slider/toggle widget pinned at the top, never duplicating inline cards.
- Plus strict anti-AI-slop writing rules and consistent multi-currency formatting (`Original (=USD =CNY)`).

📎 Media: `examples/tokeru-daio-paper/assets/ep8_card2_quadrant_2x.png`

---

### 5/5
Everything is MIT-licensed:
- `SKILL.md` for Agent Skill runtimes + `PROMPT.md` for any web chat UI
- Reusable 2x Retina card & interactive sandbox HTML templates
- 6-table SQLite builder & CLI (`tools/init_vault.py`, `tools/vault_cli.py`)
- Complete 8-episode *Tokeru* + *Tokeru Futatabi* showcase with 17 2x PNG cards

🔗 https://github.com/goupenguin/deepread-studio
