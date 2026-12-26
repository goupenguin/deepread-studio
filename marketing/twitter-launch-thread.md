# 🐦 DeepRead Studio v4.0 开源发布推文草稿（中文 + 英文）

> 说明：面向 24 集四卷本旗舰版与在线全案作战室（GitHub Pages 已上线）。风格克制、高信息密度、零 AI 腔。

---

## 🇨🇳 中文版长推（6 条）

### 1/6（开篇钩子｜推荐配图：`vol1_cover_singapore.jpg` 或在线阅读站首页截图）
原本只想啃完大王纸业前会长井川意高的日文回忆录《熔ける》，结果越挖越停不下来。

最后搭出一整套开源数字出版工具 **深度阅读（DeepRead Studio v4.0）**，顺手把这桩横跨 15 年（2011–2026）的百亿赌债大案，做成了一部 **四卷 24 集、12.7 万字、自带“全案作战室”与 12 个交互实验台的免费在线阅读站**。

直接在线读：https://goupenguin.github.io/deepread-studio/
开源仓库：https://github.com/goupenguin/deepread-studio

### 2/6（原书与卷宗里最扎心的 4 个冷门真相｜推荐配图：`ep4_card1_7subs_2x.png`）
逐章啃完 14 万字日文原著、特别调查报告与日本《公司法》判例后，发现了太多中文网没讲过的硬细节：

1️⃣ 他根本不是草包富三代：27 岁接手负债 900 亿的名古屋纸浆扭亏为盈，把无偿加班改名“黑加班”管到 1 分钟，砸 200 亿收下宝洁 Attento。
2️⃣ 2009 年秋他其实已经把赌债全额赢回来了，只差收手一步。
3️⃣ 16 个月 26 笔 106.8 亿抽血一路绿灯，德勤审计与监事会全程失明，最后是被北海道赤平制纸一笔 3 亿的基层邮件引爆。
4️⃣ 全书最痛的自白藏在第八章末：他在大王纸业干了 20 年，“从未快乐过，工作纯粹只是痛苦”。

### 3/6（跨度 15 年＋全球对照：从水原一平到华尔街｜推荐配图：`ep19_card_mizuhara_2x.png`）
24 集一路追到了 2026 年，还做了两组硬核跨案法医对照：

• ⚾ **井川意高 × 水原一平（2024–2025）**：相隔 13 年，两代日语赌徒靠身份信任打开零摩擦提款机，井川甚至在《集英社在线》亲口拆穿了水原“先借来翻本补窟窿”的心态；
• 📉 **澳门 VIP 厅 × 巴林银行里森 / Archegos 比尔·黄**：换掉筹码装上衍生品，烧的是同一套全能幻觉与追损回路；
• 📱 **2022–2026 自媒体下半场**：YouTube 30 万订阅，却在 2025.06 因 X 辱骂参议员败诉赔 55 万、10 月和当年坐牢送坐垫的挚友堀江贵文当众决裂。

### 4/6（网页端这次做成了真正的互动杂志｜推荐配图：全案作战室 `dashboard.html` 截图）
零后端纯静态，直接推上 GitHub Pages 就能丝滑逛：

• 🕸️ **全案作战室**：点一下佐光正义、井川俊高、北越、K 氏、堀江贵文，人物关系网直接展开三币种数据与出场集数；
• 🔍 **`Ctrl+K` 全站毫秒级秒搜** + 本地阅读打勾进度 + **划词摘录一键导出 Markdown 笔记**；
• 🎛️ **12 个原生 JS 实验台**：亲手测 500 把百家乐大数吞噬、300 亿可转债稀释北越持股、企业内控 5 防线失守模拟。

### 5/6（为什么读起来不像 AI 写的？｜推荐配图：`ep11_card_neuro_clean_2x.png`）
这次给整个开源工作流装了两条硬铁律：

• **前后台彻底隔离**：读者看的正文、图卡和网页里，严禁出现任何提示词、数据库、工作流或内部课号黑话，只留纯内容；
• **量化去 AI 门禁（`tools/slop_scorer.py`）**：整合高星去 AI 项目规则自动抓套话、破折号泛滥与黑话泄漏。24 集全部打磨到 **24/24 满分 100/100** 才上线。

全部工具纯 Python 标准库零依赖，MIT 开源，拿去就能拆你下一本想啃的厚书。

### 6/6（收尾｜推荐配图：`ep12_card_six_rules_2x.png`）
井川意高入狱前在书尾写下一句话：“最不能信任的，就是自己。”

第 24 集把澳门赌场当年对他用过的 6 套顺滑收割术全部倒过来用，做成了留给普通人的 6 道防失控“笨规矩”和在线契约清单。

欢迎试读、拍砖，或 Star 拿走整套开源引擎：
👉 在线阅读站：https://goupenguin.github.io/deepread-studio/
👉 全案作战室：https://goupenguin.github.io/deepread-studio/dashboard.html
👉 GitHub 仓库：https://github.com/goupenguin/deepread-studio

---

## 🇬🇧 English Launch Thread (4 Posts)

### 1/4
I started out wanting to read Mototaka Ikawa’s 140k-char Japanese gambling memoir *Tokeru* without settling for a shallow 3-minute AI summary.

It grew into **DeepRead Studio v4.0**—a zero-dependency open-source digital magazine engine—and a **4-volume, 24-episode (~127k Chinese chars)** interactive flagship edition tracking 15 years (2011–2026) of the Daio Paper 10.68B JPY meltdown.

Live interactive reader: https://goupenguin.github.io/deepread-studio/
Case Dashboard: https://goupenguin.github.io/deepread-studio/dashboard.html
GitHub: https://github.com/goupenguin/deepread-studio

### 2/4
What’s inside the 24-episode edition?
• Full 140k-char memoir + sequel + *Tokeru Nihon no Kaisha* + 2011 investigation report
• Deep dives into Deloitte audit blindness, Japan’s Tokuso “hostage justice,” Kitsuregawa PFI prison & the 30B JPY CB corporate law war
• Forensic parallels with Ippei Mizuhara ($17M), Nick Leeson (Barings £827M) & Bill Hwang (Archegos $160B)
• 2022–2026 self-media era (300k YouTube subs, 2025 defamation loss, Oct 2025 breakup with Takafumi Horie)

### 3/4
Built as a 100% static GitHub Pages magazine (zero backend, zero pip installs):
• **Global Case Dashboard**: clickable character network, filterable 2010–2026 timeline & 7-subsidiary capital-flow visualizer
• **Instant `Ctrl+K` full-text search**, local reading progress, and highlight-to-Markdown bookmarks
• **12 vanilla-JS interactive sandboxes** + 4 custom volume cover illustrations + 23 Retina data cards
• **Strict Reader Purity + Anti-Slop Gate (`tools/slop_scorer.py`)**: zero AI/workflow jargon exposed to readers; all 24 episodes passed 100/100.

### 4/4
Fork it to dissect any dense foreign nonfiction book into your own interactive digital library (strict copyright isolation built in—raw ebooks never touch Git).

Read online: https://goupenguin.github.io/deepread-studio/
Star / fork on GitHub: https://github.com/goupenguin/deepread-studio
