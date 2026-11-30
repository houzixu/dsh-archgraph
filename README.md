# dsh-archgraph

DeepSeek Harness 插件：从一个仓库的代码里**推导**它的架构组件和组件之间「应该有」的接线，再逐条判断这些接线到底通没通，最后给一个项目级结论。

界面双语（中/英），报告目前是中文。

> Architecture wiring for DSH: derive a repository's components and the wires they are supposed to have, then judge each wire — connected, broken, or never produced — and report a project-level verdict.

![Coslide 的架构接线](docs/previews/coslide.jpg)

## 它回答什么问题

不是画 import 图，而是回答三件事：

1. **架构是什么** —— 组件从工作区声明里来（`package.json` 的 `workspaces`、`pnpm-workspace.yaml`、`lerna.json`、`rush.json`），没有任何声明时退化为「带 `package.json` 的目录，最多 4 层」。
2. **应该通哪几条线** —— 目标不是写死的模块名。仓库自己的契约表（`TYPE` + owner 映射）决定有哪些产物，编排器里谁读、谁写、谁把结果往下传，决定这条线该不该通。
3. **通没通** —— 每条接线六种状态之一：

| 状态 | 含义 |
|---|---|
| `connected` | 写入方写了，读取方拿去做下一步 |
| `gated` | 读之前有门禁（审批、校验） |
| `routed` | 经过变更/路由后传下去 |
| `derived` | 由上游派生出下游 |
| `consumer` | 只读不传（展示型消费者） |
| `broken` | 有人读了，但没有把结果交给下游 |
| `missing` | 有人要读，但没有任何阶段写入 |
| `unproduced` | 契约表声明了，但没有阶段写入 |
| `runtime-owned` | 静态分析看不到，由运行时写（单独计数，不算失败） |

项目级判定：`healthy` / `review` / `attention` / `unsupported` / `empty`。

## 安装

```bash
# 直接从 Release 安装（推荐）
plugin_manager install_bundle \
  target=https://github.com/houzixu/dsh-archgraph/releases/download/v0.1.0/dsh-archgraph-0.1.0.tgz

# 或者 clone 后指向目录（改代码时用这个）
git clone https://github.com/houzixu/dsh-archgraph.git
plugin_manager install_bundle target=./dsh-archgraph
```

下载 tgz 时如果卡在 `UND_ERR_CONNECT_TIMEOUT`，重试一次即可（本机到 GitHub 的直连会偶发超时）。

npm 包尚未发布。

装好后在设置里启用，刷新页面（Cmd+R / Ctrl+R），侧栏出现「架构接线」。

要求 DSH `>=0.2.2-rc.3 <0.3.0`。

## 使用

1. 侧栏打开「架构接线」
2. 路径栏填仓库根目录（支持 `~/`），点「扫描」
3. 顶部胶囊是项目判定，右侧栏是逐条结论与「下一步」
4. 「导出报告」下载 Markdown

最近扫描过的 12 个仓库记在 `$DSH_HOME/archgraph/state.json`，面板顶部可直接点回去；目录已不存在的会被跳过，不会让你打开面板先吃一个报错。

## 边界（写清楚，不假装）

- **只解析 JS/TS**（`.mjs/.cjs/.js/.jsx/.ts/.tsx/.vue/.svelte`）。Python / Go / Rust 等仓库会明确返回 `unsupported` 并列出发现了什么，而不是「0 组件，请检查路径」。
- **产物接线需要契约表**。没有 `TYPE` + owner 映射的仓库，只能给 import 层依赖和 HTTP 接线，面板会明说「没有可识别的契约表」。
- **HTTP 推导是启发式**：识别 `app|router|server|route|api|fastify|koa|http.get/post/…`、`pathname ===`、`startsWith`、`endsWith` 四种服务端写法，以及 `fetch`/`axios`/带前缀的 helper 调用；不是运行时追踪。
- 静态分析看不到运行时写入，这类接线单独标 `runtime-owned`，不计入通过率。

## 报告

`GET /api/archgraph/report?repo=<路径>` 返回 Markdown：结论、项目状态、组件表、产物接线表（含位置与「下一步」）、HTTP 表、声明但未 import。样例在 [`docs/report-coslide.md`](docs/report-coslide.md)。

## 自检

不需要真实仓库，自己生成一个项目再走宿主 API：

```bash
node test/e2e.mjs     # 36 项断言
```

宿主地址默认 `http://127.0.0.1:64989`，可用 `DSH_WEB_URL` 覆盖。

## 文档

- [`docs/DETAIL.md`](docs/DETAIL.md) —— 判定规则、六态、四档状态、过滤、位置定位
- `docs/preview-*.png` —— 各场景截图（不随 npm 包发布）

## 开发

```bash
node test/e2e.mjs          # 走宿主 API 自检（38 项）
node scan.mjs <repo>        # 命令行扫描，--json / --markdown
```

## License

MIT
