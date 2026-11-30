# 架构接线报告 · fixture-pnpm

生成于 2026-11-30T11:55:04.171Z

## 结论
- 组件：3 个（1 app / 0 阶段模块 / 2 共享包）
- 工作区声明：pnpm-workspace.yaml
- import 接线：1 条
- 孤立组件（没有任何组件 import）：packages/ui

## 项目状态

- 判定：基本接通，但有需要人看一眼的地方（孤立组件或无调用方的端点）
- 产物接线：这个仓库没有可识别的契约表，只有 import 与 HTTP 两层
- HTTP：0 个端点，0 个有调用方，0 个无调用方，0 个调用没有端点
- 孤立组件：packages/ui

## 组件

| 组件 | 类型 | 文件 | vendor | 被依赖 | 依赖 |
|---|---|---|---|---|---|
| apps/web | apps | 1 | 0 | — | packages/core(1) |
| packages/core | packages | 1 | 0 | apps/web(1) | — |
| packages/ui | packages | 0 | 0 | — | — |

## 产物接线

| 状态 | 产物 | 上游 | 下游 | 说明 |
|---|---|---|---|---|
