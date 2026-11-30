# 架构接线报告 · Coslide

生成于 2026-11-30T12:32:54.966Z

## 结论
- 组件：18 个（3 app / 9 阶段模块 / 6 共享包）
- 工作区声明：package.json
- import 接线：26 条
- 产物接线：30 条，通 29 条（直连 26 / 门禁 2 / 变更 0 / 派生 1 / 只读 0），断 0 条，无人生产 0 条，运行时写入 1 条
- HTTP：服务端 5 个端点，UI 调用 12 个，2 个端点无 UI 调用（/admin、/contracts）
- 孤立组件（没有任何组件 import）：packages/ccsk、packages/semantic-core
- 重复代码：packages/ccsk 与 packages/semantic-core 的 vendor 树一致率 >90%（847 个文件）

## 项目状态

- 判定：基本接通，但有需要人看一眼的地方（孤立组件或无调用方的端点）
- 产物接线：29/29 条已接（100%），另有 1 条由运行时写入
- HTTP：4 个端点，2 个有调用方，2 个无调用方，0 个调用没有端点
- 孤立组件：packages/ccsk、packages/semantic-core

## 组件

| 组件 | 类型 | 文件 | vendor | 被依赖 | 依赖 |
|---|---|---|---|---|---|
| packages/ccsk | packages | 848 | 847 | — | — |
| packages/contracts | packages | 1 | 0 | packages/governed-runtime(1)<br>packages/model-host(1)<br>packages/semantic-core(1)<br>modules/m0-brief(1)<br>modules/m1-content(1)<br>modules/m2-storyline(1)<br>modules/m3-design(1)<br>modules/m4-layout(1)<br>modules/m5-confirm(1)<br>modules/m6-visual(1)<br>modules/m7-editor(1)<br>modules/m8-delivery(1)<br>apps/api(1) | — |
| packages/governed-runtime | packages | 1 | 0 | apps/api(1) | packages/contracts(1) |
| packages/model-host | packages | 8 | 7 | apps/api(1) | packages/contracts(1) |
| packages/renderer | packages | 1 | 0 | modules/m8-delivery(1)<br>apps/api(1) | — |
| packages/semantic-core | packages | 842 | 841 | — | packages/contracts(1) |
| modules/m0-brief | modules | 1 | 0 | apps/api(1) | packages/contracts(1) |
| modules/m1-content | modules | 1 | 0 | apps/api(1) | packages/contracts(1) |
| modules/m2-storyline | modules | 1 | 0 | apps/api(1) | packages/contracts(1) |
| modules/m3-design | modules | 275 | 274 | apps/api(1) | packages/contracts(1) |
| modules/m4-layout | modules | 1 | 0 | apps/api(1) | packages/contracts(1) |
| modules/m5-confirm | modules | 1 | 0 | apps/api(1) | packages/contracts(1) |
| modules/m6-visual | modules | 67 | 66 | apps/api(1) | packages/contracts(1) |
| modules/m7-editor | modules | 19 | 18 | apps/api(1) | packages/contracts(1) |
| modules/m8-delivery | modules | 1 | 0 | apps/api(1) | packages/contracts(1)<br>packages/renderer(1) |
| apps/admin | apps | 1 | 0 | — | — |
| apps/api | apps | 1 | 0 | — | packages/governed-runtime(1)<br>packages/model-host(1)<br>packages/contracts(1)<br>modules/m0-brief(1)<br>modules/m1-content(1)<br>modules/m2-storyline(1)<br>modules/m3-design(1)<br>modules/m4-layout(1)<br>modules/m5-confirm(1)<br>modules/m6-visual(1)<br>modules/m7-editor(1)<br>modules/m8-delivery(1)<br>packages/renderer(1) |
| apps/web | apps | 1 | 0 | — | — |

## 产物接线

| 状态 | 产物 | 上游 | 下游 | 位置 | 说明 | 下一步 |
|---|---|---|---|---|---|---|
| connected | brief | createM0 | createM1 | apps/api/server.mjs:179<br>写 apps/api/server.mjs:148 | 读取 brief 并传给 analyzeContent(…) | — |
| connected | brief | createM0 | createM2 | apps/api/server.mjs:199<br>写 apps/api/server.mjs:148 | 读取 brief 并传给 generateStoryline(…) | — |
| connected | content | createM1 | createM2 | apps/api/server.mjs:199<br>写 apps/api/server.mjs:179 | 读取 content 并传给 generateStoryline(…) | — |
| connected | storyline | createM2 | chooseM2 | apps/api/server.mjs:219<br>写 apps/api/server.mjs:199 | 读取 storyline 并传给 chooseDirection(…) | — |
| connected | brief | createM0 | createM3 | apps/api/server.mjs:240<br>写 apps/api/server.mjs:148 | 读取 brief 并传给 createDesignDirection(…) | — |
| connected | content | createM1 | createM3 | apps/api/server.mjs:240<br>写 apps/api/server.mjs:179 | 读取 content 并传给 createDesignDirection(…) | — |
| connected | storyline | createM2 | createM3 | apps/api/server.mjs:240<br>写 apps/api/server.mjs:199 | 读取 storyline 并传给 createDesignDirection(…) | — |
| connected | brief | createM0 | createM4 | apps/api/server.mjs:256<br>写 apps/api/server.mjs:148 | 读取 brief 并传给 composeDraft(…) | — |
| connected | content | createM1 | createM4 | apps/api/server.mjs:256<br>写 apps/api/server.mjs:179 | 读取 content 并传给 composeDraft(…) | — |
| connected | storyline | createM2 | createM4 | apps/api/server.mjs:256<br>写 apps/api/server.mjs:199 | 读取 storyline 并传给 composeDraft(…) | — |
| connected | design | createM3 | createM4 | apps/api/server.mjs:256<br>写 apps/api/server.mjs:240 | 读取 design 并传给 composeDraft(…) | — |
| connected | draft | createM4 | createM5 | apps/api/server.mjs:273<br>写 apps/api/server.mjs:256 | 读取 draft 并传给 createConfirmation(…) | — |
| connected | draft | createM4 | createM6 | apps/api/server.mjs:297<br>写 apps/api/server.mjs:256 | 读取 draft 并传给 generateVisualConcepts(…) | — |
| connected | design | createM3 | createM6 | apps/api/server.mjs:297<br>写 apps/api/server.mjs:240 | 读取 design 并传给 generateVisualConcepts(…) | — |
| connected | storyline | createM2 | createM6 | apps/api/server.mjs:297<br>写 apps/api/server.mjs:199 | 读取 storyline 并传给 generateVisualConcepts(…) | — |
| gated | confirmation | createM5 | createM6 | apps/api/server.mjs:297<br>写 apps/api/server.mjs:273 | 读取 confirmation 作为前置门禁 | — |
| connected | visualSelection | createM6 | updateSelection | apps/api/server.mjs:357<br>写 apps/api/server.mjs:297 | 读取 visualSelection 并传给 mutate(…) | — |
| connected | draft | createM4 | updateSelection | apps/api/server.mjs:357<br>写 apps/api/server.mjs:256 | 读取 draft 后在同一表达式里交给下游 | — |
| connected | draft | createM4 | compileM7 | apps/api/server.mjs:376<br>写 apps/api/server.mjs:256 | 读取 draft 并传给 compileEditorDocument(…) | — |
| connected | design | createM3 | compileM7 | apps/api/server.mjs:376<br>写 apps/api/server.mjs:240 | 读取 design 并传给 compileEditorDocument(…) | — |
| connected | storyline | createM2 | compileM7 | apps/api/server.mjs:376<br>写 apps/api/server.mjs:199 | 读取 storyline 并传给 compileEditorDocument(…) | — |
| connected | brief | createM0 | compileM7 | apps/api/server.mjs:376<br>写 apps/api/server.mjs:148 | 读取 brief 并传给 compileEditorDocument(…) | — |
| gated | confirmation | createM5 | compileM7 | apps/api/server.mjs:376<br>写 apps/api/server.mjs:273 | 读取 confirmation 作为前置门禁 | — |
| derived | visualSelection | createM6 | compileM7 | apps/api/server.mjs:376<br>写 apps/api/server.mjs:297 | 读取 visualSelection 后用于派生输入 | — |
| connected | editSession | compileM7 | editCommand | apps/api/server.mjs:429<br>写 apps/api/server.mjs:376 | 读取 editSession 并传给 fromSnapshot(…) | — |
| connected | draft | createM4 | createM8 | apps/api/server.mjs:489<br>写 apps/api/server.mjs:256 | 读取 draft 并传给 buildDelivery(…) | — |
| connected | design | createM3 | createM8 | apps/api/server.mjs:489<br>写 apps/api/server.mjs:240 | 读取 design 并传给 buildDelivery(…) | — |
| connected | confirmation | createM5 | createM8 | apps/api/server.mjs:489<br>写 apps/api/server.mjs:273 | 读取 confirmation 并传给 buildDelivery(…) | — |
| connected | visualSelection | createM6 | createM8 | apps/api/server.mjs:489<br>写 apps/api/server.mjs:297 | 读取 visualSelection 并传给 buildDelivery(…) | — |
| runtime-owned | approval | — | — | — | 由 governed-runtime 在运行时写入 | 确认 governed-runtime 在运行时真的会写 approval；静态分析看不到这一步 |

## HTTP

| 端点 | 状态 | 调用方 |
|---|---|---|
| /admin | unused-by-ui |  |
| /health | called | apps/web |
| /contracts | unused-by-ui |  |
| /projects | called | apps/web |
