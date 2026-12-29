# 阅读站统计和私人日志

公开页使用 Cloudflare Worker 和 D1。书房、两本书的目录以及 32 章正文共用计时脚本。访客只能读取累计访问、完读、当日访客与当前在线等汇总数字。逐次访问和每分钟在线峰值没有公开接口。用已有 Cloudflare 账号的 D1 权限在本机查询。

## 查看日志

Windows 双击 [查看阅读日志](../tools/查看阅读日志.pyw)，同步后在浏览器打开本地报表。重新打开可刷新数据。报表支持按北京时间、书和章节筛选。选择小时可以查看各分钟的最高在线人数。如果同步失败，会标明数据来自上次同步，错误写入本机的 `sync-error.log`。

在项目根目录也可以运行以下命令。

```powershell
python tools/stats_report.py
python tools/stats_report.py --log --html
python tools/stats_report.py --offline --day 2026-12-30 --limit 30
python tools/stats_report.py --log --json
```

- 第一条只读公开汇总，其余查询私人记录。`--offline` 不联网，`--day` 按访问开始日期筛选，`--limit` 只限制终端行数。
- 使用本机已安装或 npx 已缓存的 Wrangler 4 及其现有登录。新设备先在项目内运行 `npx wrangler login`，确认有目标 D1 的访问权限。不要把登录凭据填入网页或代码。
- 云端按最近一次上报时间保留约 30 天的明细，在有访问时分批清理。想保留历史，请至少每 30 天同步一次。本机增量保存到 `data/private-reading/reading-log.db`，HTML 是离线快照。该目录已由 Git 忽略，不要复制进公开的 `docs/`。
- 日志不保存原始 IP、User-Agent、笔记、选文或分享内容。随机浏览器编号按北京时间每日更换，服务端仅存摘要。公开统计无法验证来访者是否真人。允许访问本机文件或此 Cloudflare 账号中 D1 的人也能查看明细。

## 统计口径

- 每次打开页面有独立访问编号，上报累计前台秒数、顺序号和是否在线。相同访问的重复及过期上报不会叠加。书房和目录只算停留，正文另计。累计访问仍沿用每个浏览会话每页首次成功访问的计数规则，刷新会有新的一行日志。
- 页面可见且窗口聚焦时计时。切后台、失焦或连续 120 秒无操作会暂停，返回后继续。每约 40 秒上报一次，离开时再尝试发送。长时间静读、锁屏、断网、系统强关可能少计。完读依据滚动到约 88% 并停留约 0.9 秒的原有规则估算，已读章节不会自动重复计完读。
- 同一浏览器的标签页通过本地存储和 BroadcastChannel 协调。异常断开后最长约 90 秒从在线列表移除。多设备、隐私模式、禁用存储等会影响去重。按有报告的分钟记录在线峰值，没有记录的分钟不推断为零。
- 新版使用 `POST /api/stats`，旧版缓存页仍可使用 GET，其时长显示为“未计时”。`GET /api/summary` 只给汇总，`GET /api/health` 返回版本。旧 KV 的各页计数仅在初始化时导入一次，实际时长从接入新脚本开始记录。

## 维护

在 [wrangler.toml](wrangler.toml) 中核对目标实例。首次部署到自己的账号时创建独立的 D1 数据库，替换 `READING_DB` 的绑定，已有历史计数才需要保留对应的 `READER_STATS` 绑定。使用其他域名时同步修改 Worker 的允许来源、前端统计地址、分享网址和本地二维码缓存。请勿使用示例项目的生产地址做测试。

```powershell
node --test tests/reading-clock.test.cjs tests/stats-worker.test.mjs
python tests/test_reading_log.py
python tools/build_site.py
python tests/reader_stats.py
python tests/reader_share.py
npx wrangler d1 migrations apply READING_DB --local --config worker/wrangler.toml
npx wrangler deploy --dry-run --config worker/wrangler.toml
```

新增章节时同步更新 Worker 的页面列表和日志显示名称。仅更改章节网址或数量时，需要用安装了 Python qrcode 的环境运行 `python tools/share_qr.py` 重新生成二维码数据。默认构建使用已有缓存。二维码只编码公开原文网址，微博和 X 仅在读者选择相应平台时打开分享页。

确认授权及免费额度后，先对目标库执行 `npx wrangler d1 migrations apply READING_DB --remote --config worker/wrangler.toml`，再运行 `npx wrangler deploy --config worker/wrangler.toml`。先核对旧计数与汇总，再按站点流程更新静态页面。没有新增收费服务，超过套餐配额或服务中断时可能缺失日志，正文仍可阅读。
