# 架构接线报告 · fixture-http

生成于 2026-11-30T11:55:04.139Z

## 结论
- 组件：2 个（2 app / 0 阶段模块 / 0 共享包）
- 工作区声明：package.json
- import 接线：0 条
- HTTP：服务端 3 个端点，UI 调用 3 个，1 个调用没有对应端点，1 个端点无 UI 调用（POST /api/users）

## 项目状态

- 判定：需要处理：存在断路、无人生产、或调了却不存在的端点
- 产物接线：这个仓库没有可识别的契约表，只有 import 与 HTTP 两层
- HTTP：3 个端点，2 个有调用方，1 个无调用方，1 个调用没有端点

## 组件

| 组件 | 类型 | 文件 | vendor | 被依赖 | 依赖 |
|---|---|---|---|---|---|
| apps/api | apps | 1 | 0 | — | — |
| apps/web | apps | 1 | 0 | — | — |

## 产物接线

| 状态 | 产物 | 上游 | 下游 | 说明 |
|---|---|---|---|---|

## HTTP

| 端点 | 状态 | 调用方 |
|---|---|---|
| GET /api/health | called | apps/web |
| GET /api/users | called | apps/web |
| POST /api/users | unused-by-ui |  |
| GET /api/orders | missing-endpoint | apps/web |
