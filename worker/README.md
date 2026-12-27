# DeepRead Studio 实时阅读统计 Worker（免费 Cloudflare 版）

用于在纯静态 GitHub Pages 上同时提供 **真实每页累计阅读数** 与 **真实实时在线人数（90 秒活跃心跳）**，无需自建服务器，Cloudflare 免费版每天 10 万次请求。

## 2 分钟一键部署步骤

```bash
cd worker
# 1. 登录你的 Cloudflare 免费账号（浏览器弹出点确认）
npx wrangler login

# 2. 创建存储计数的 KV 命名空间，复制输出的 id 填入 wrangler.toml
npx wrangler kv namespace create READER_STATS

# 3. 发布 Worker（终端会返回类似 https://deepread-stats.<你的子域>.workers.dev 的地址）
npx wrangler deploy
```

## 绑定回静态站

把上一步得到的 Worker 地址填入仓库根目录下 `tools/build_site.py` 顶部的 `STATS_API_URL`（例如 `"https://deepread-stats.xxx.workers.dev/api/stats"`），重新运行：

```bash
python tools/build_site.py
```

提交推送 `docs/` 后，全站会自动从不蒜子兜底平滑切换为 **真·累计阅读数 ＋ 真·实时在线人数**。
