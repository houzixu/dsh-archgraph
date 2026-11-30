# 架构接线报告 · orbit-demo

生成于 2026-11-30T12:00:43.193Z

## 结论
- 组件：6 个（2 app / 3 阶段模块 / 1 共享包）
- 工作区声明：package.json
- import 接线：4 条
- 产物接线：5 条，通 1 条（直连 1 / 门禁 0 / 变更 0 / 派生 0 / 只读 0），断 2 条，无人生产 1 条，运行时写入 1 条
- 要处理的断点：brief：makeDraft 读取 brief，但没有任何阶段写入；live（publish→tidy）：读取 live 后没有使用；retro：契约声明了 retro，但没有阶段写入
- HTTP：服务端 3 个端点，UI 调用 3 个，1 个调用没有对应端点，1 个端点无 UI 调用（GET /admin）

## 项目状态

- 判定：需要处理：存在断路、无人生产、或调了却不存在的端点
- 产物接线：1/4 条已接（25%），另有 1 条由运行时写入
- HTTP：3 个端点，2 个有调用方，1 个无调用方，1 个调用没有端点

## 组件

| 组件 | 类型 | 文件 | vendor | 被依赖 | 依赖 |
|---|---|---|---|---|---|
| apps/api | apps | 1 | 0 | — | modules/compose(1)<br>modules/publish(1)<br>modules/audit(1)<br>packages/contracts(1) |
| apps/web | apps | 1 | 0 | — | — |
| modules/audit | modules | 1 | 0 | apps/api(1) | — |
| modules/compose | modules | 1 | 0 | apps/api(1) | — |
| modules/publish | modules | 1 | 0 | apps/api(1) | — |
| packages/contracts | packages | 1 | 0 | apps/api(1) | — |

## 产物接线

| 状态 | 产物 | 上游 | 下游 | 位置 | 说明 | 下一步 |
|---|---|---|---|---|---|---|
| missing | brief | — | makeDraft | apps/api/server.mjs:8 | makeDraft 读取 brief，但没有任何阶段写入 | 在 makeDraft 之前补一次写入 brief（读取点在 apps/api/server.mjs:8），或者去掉这次读取 |
| connected | draft | makeDraft | publish | apps/api/server.mjs:14<br>写 apps/api/server.mjs:8 | 读取 draft 并传给 publishDraft(…) | — |
| broken | live | publish | tidy | apps/api/server.mjs:20<br>写 apps/api/server.mjs:14 | 读取 live 后没有使用 | tidy 在 apps/api/server.mjs:20 读了 live 却没有传给下游：把读取结果交给下一个阶段 |
| unproduced | retro | — | — | — | 契约声明了 retro，但没有阶段写入 | 要么补一个写入 retro 的阶段，要么把它从契约表里删掉（packages/contracts/index.mjs） |
| runtime-owned | approval | — | — | — | 由 governance 在运行时写入 | 确认 governance 在运行时真的会写 approval；静态分析看不到这一步 |

## HTTP

| 端点 | 状态 | 调用方 |
|---|---|---|
| GET /health | called | apps/web |
| GET /reports | called | apps/web |
| GET /admin | unused-by-ui |  |
| GET /api/v1/nope | missing-endpoint | apps/web |
