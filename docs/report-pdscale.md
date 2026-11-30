# 架构接线报告 · PDScale

生成于 2026-11-30T11:55:04.101Z

## 结论
- 组件：63 个（0 app / 0 阶段模块 / 63 共享包）
- 工作区声明：无（按 package.json 目录探测）
- import 接线：128 条
- HTTP：服务端 23 个端点，UI 调用 10 个，21 个端点无 UI 调用（/api/product-stages、/api/product-decks、/api/product-decks/open、/api/product-decks/close、/api/state、/api/export-pptx、/api/editability、/api/candidate、/api/apply、/api/cancel、/api/undo、/api/redo、/api/media-assets、/state、/events、/api/same-role-targets、/api/batch-candidate、/editor、/sources.json、/review、/api/projects）
- 孤立组件（没有任何组件 import）：architecture-reviews/ARCHIFY-ARCH-REVIEW-01、capabilities/composition-plan-candidate、capabilities/content-relation-set、project-control/feedback、project-control/m8-export、project-control/release-evidence/m3-dt-002-visual-review、project-control/release-evidence/m3-dt-002-visual-review/vis-02、project-control/release-evidence/m3-dt-002-visual-review/vis-03、project-control/release-evidence/m3-dt-002-visual-review/vis-04r、project-control/release-evidence/product-m6-decision-core-rebuild-01、project-control/release-evidence/product-m6-decision-rebuild-audit-01、project-control/release-evidence/product-m6-decision-selection-r1-01、project-control/release-evidence/product-m6-design-mechanism-transfer-01、project-control/release-evidence/product-m6-design-model-eval-01、project-control/release-evidence/task-product-l2-media-evidence-footprint-visual-qualification-01/harness、project-control/release-evidence/task-product-m6-visual-validation-minimum-01、prototypes/ai-ppt-web、work/presentation-master

## 项目状态

- 判定：基本接通，但有需要人看一眼的地方（孤立组件或无调用方的端点）
- 产物接线：这个仓库没有可识别的契约表，只有 import 与 HTTP 两层
- HTTP：23 个端点，2 个有调用方，21 个无调用方，0 个调用没有端点
- 孤立组件：architecture-reviews/ARCHIFY-ARCH-REVIEW-01、capabilities/composition-plan-candidate、capabilities/content-relation-set、project-control/feedback、project-control/m8-export、project-control/release-evidence/m3-dt-002-visual-review、project-control/release-evidence/m3-dt-002-visual-review/vis-02、project-control/release-evidence/m3-dt-002-visual-review/vis-03、project-control/release-evidence/m3-dt-002-visual-review/vis-04r、project-control/release-evidence/product-m6-decision-core-rebuild-01、project-control/release-evidence/product-m6-decision-rebuild-audit-01、project-control/release-evidence/product-m6-decision-selection-r1-01、project-control/release-evidence/product-m6-design-mechanism-transfer-01、project-control/release-evidence/product-m6-design-model-eval-01、project-control/release-evidence/task-product-l2-media-evidence-footprint-visual-qualification-01/harness、project-control/release-evidence/task-product-m6-visual-validation-minimum-01、prototypes/ai-ppt-web、work/presentation-master

## 组件

| 组件 | 类型 | 文件 | vendor | 被依赖 | 依赖 |
|---|---|---|---|---|---|
| architecture-reviews/ARCHIFY-ARCH-REVIEW-01 | packages | 163 | 21 | — | architecture-reviews/ARCHIFY-ARCH-REVIEW-01/algorithm-flows(74)<br>architecture-reviews/ARCHIFY-ARCH-REVIEW-01/tool/archify(277) |
| architecture-reviews/ARCHIFY-ARCH-REVIEW-01/algorithm-flows | packages | 22 | 0 | architecture-reviews/ARCHIFY-ARCH-REVIEW-01(74) | — |
| architecture-reviews/ARCHIFY-ARCH-REVIEW-01/tool/archify | packages | 104 | 21 | architecture-reviews/ARCHIFY-ARCH-REVIEW-01(277) | — |
| capabilities/composition-capability-compatibility-evidence | packages | 7 | 0 | capabilities/composition-capability-model(3)<br>governed-runtime-core(6) | capabilities/m2-l1-l5-capability-fact(1)<br>capabilities/composition-pattern-requirement(2)<br>capabilities/composition-capability-definition-set(2) |
| capabilities/composition-capability-definition-set | packages | 4 | 0 | capabilities/composition-capability-compatibility-evidence(2)<br>capabilities/composition-capability-model(2) | — |
| capabilities/composition-capability-model | packages | 9 | 0 | capabilities/design-fact-identity(2)<br>governed-runtime-core(13) | capabilities/composition-pattern-requirement(3)<br>capabilities/composition-capability-definition-set(2)<br>capabilities/composition-capability-compatibility-evidence(3)<br>capabilities/m2-l1-l5-capability-fact(3) |
| capabilities/composition-pattern-requirement | packages | 36 | 0 | capabilities/composition-capability-compatibility-evidence(2)<br>capabilities/composition-capability-model(3)<br>governed-runtime-core(14) | capabilities/content-relation-instance(14)<br>capabilities/controlled-semantic-content-projection(4)<br>capabilities/semantic-relation-graph(9)<br>capabilities/semantic-type-lock(7)<br>capabilities/content-relation-lifecycle-resolution(4)<br>capabilities/semantic-deck-plan(1)<br>capabilities/semantic-deck-plan-admission(1)<br>capabilities/semantic-pattern-candidate(2) |
| capabilities/composition-plan-candidate | packages | 5 | 0 | — | capabilities/semantic-deck-plan-admission(1)<br>capabilities/semantic-type-lock(1)<br>capabilities/template-pipeline(1)<br>capabilities/style-pipeline(1)<br>capabilities/content-component-binding-reference(1) |
| capabilities/content-brain | packages | 8 | 0 | capabilities/semantic-relation-graph(1)<br>governed-runtime-core(9)<br>project-control/release-evidence/task-product-m6-visual-validation-minimum-01(2) | governed-runtime-core(1)<br>capabilities/content-source-reference(1) |
| capabilities/content-component-binding-reference | packages | 5 | 0 | capabilities/composition-plan-candidate(1) | capabilities/semantic-type-lock(1)<br>capabilities/template-pipeline(1) |
| capabilities/content-participant-role-projection | packages | 5 | 0 | capabilities/content-relation-instance(9)<br>governed-runtime-core(3) | capabilities/content-source-reference(2)<br>capabilities/content-relation-vocabulary(1)<br>capabilities/semantic-type-lock(1)<br>capabilities/content-relation-instance(1) |
| capabilities/content-relation-instance | packages | 43 | 0 | capabilities/composition-pattern-requirement(14)<br>capabilities/content-participant-role-projection(1)<br>capabilities/content-relation-lifecycle(1)<br>capabilities/content-relation-lifecycle-resolution(1)<br>capabilities/content-relation-set(1)<br>capabilities/controlled-m1-content-projection-eligibility-manifest(9)<br>capabilities/controlled-m3-semantic-address-set(2)<br>capabilities/m2-l1-l5-capability-fact(1)<br>capabilities/semantic-relation-graph(8)<br>capabilities/semantic-structure-projection(1)<br>governed-runtime-adapters/m1(1)<br>governed-runtime-core(9) | capabilities/content-source-reference(17)<br>governed-runtime-core(6)<br>capabilities/semantic-relation-graph(1)<br>capabilities/content-relation-vocabulary(11)<br>capabilities/content-participant-role-projection(9)<br>capabilities/semantic-type-lock(9) |
| capabilities/content-relation-lifecycle | packages | 5 | 0 | capabilities/content-relation-lifecycle-resolution(1) | capabilities/content-relation-instance(1) |
| capabilities/content-relation-lifecycle-resolution | packages | 5 | 0 | capabilities/composition-pattern-requirement(4)<br>capabilities/controlled-m1-content-projection-eligibility-manifest(5)<br>capabilities/controlled-m3-semantic-address-set(2)<br>capabilities/semantic-relation-validation-evidence(1)<br>governed-runtime-core(3) | capabilities/content-relation-instance(1)<br>capabilities/content-relation-lifecycle(1) |
| capabilities/content-relation-set | packages | 5 | 0 | — | capabilities/content-source-reference(2)<br>capabilities/content-relation-instance(1)<br>capabilities/semantic-type-lock(1) |
| capabilities/content-relation-vocabulary | packages | 3 | 0 | capabilities/content-participant-role-projection(1)<br>capabilities/content-relation-instance(11)<br>capabilities/semantic-pattern-definition-set(2)<br>capabilities/semantic-pattern-grammar(2)<br>capabilities/semantic-requirement-layer-classification(1) | — |
| capabilities/content-source-reference | packages | 11 | 0 | capabilities/content-brain(1)<br>capabilities/content-participant-role-projection(2)<br>capabilities/content-relation-instance(17)<br>capabilities/content-relation-set(2)<br>capabilities/controlled-m1-content-projection-eligibility-manifest(2)<br>capabilities/controlled-semantic-content-projection(4)<br>capabilities/semantic-relation-graph(1)<br>governed-runtime-core(8) | — |
| capabilities/controlled-m1-content-projection-eligibility-manifest | packages | 14 | 0 | capabilities/controlled-m3-semantic-address-set(7)<br>capabilities/controlled-semantic-content-projection(1)<br>governed-runtime-core(12) | capabilities/content-relation-instance(9)<br>governed-runtime-core(3)<br>capabilities/content-relation-lifecycle-resolution(5)<br>capabilities/content-source-reference(2) |
| capabilities/controlled-m3-semantic-address-set | packages | 13 | 0 | capabilities/controlled-semantic-content-projection(6)<br>governed-runtime-core(12) | capabilities/controlled-m1-content-projection-eligibility-manifest(7)<br>capabilities/content-relation-instance(2)<br>capabilities/content-relation-lifecycle-resolution(2)<br>capabilities/semantic-type-lock(3) |
| capabilities/controlled-semantic-content-projection | packages | 13 | 0 | capabilities/composition-pattern-requirement(4)<br>governed-runtime-core(13) | capabilities/controlled-m3-semantic-address-set(6)<br>capabilities/content-source-reference(4)<br>capabilities/controlled-m1-content-projection-eligibility-manifest(1) |
| capabilities/design-fact-identity | packages | 5 | 0 | capabilities/m2-l1-l5-capability-fact(2)<br>governed-runtime-core(15) | capabilities/composition-capability-model(2) |
| capabilities/m2-l1-l5-capability-fact | packages | 18 | 0 | capabilities/composition-capability-compatibility-evidence(1)<br>capabilities/composition-capability-model(3)<br>capabilities/page-semantic-classification(2)<br>governed-runtime-core(16) | capabilities/content-relation-instance(1)<br>capabilities/design-fact-identity(2)<br>capabilities/pdf-style-intelligence-candidate(2) |
| capabilities/page-semantic-classification | packages | 5 | 0 | capabilities/semantic-type-lock(2) | integration-preflight/content-style-template(1)<br>capabilities/m2-l1-l5-capability-fact(2) |
| capabilities/pdf-style-intelligence-candidate | packages | 9 | 0 | capabilities/m2-l1-l5-capability-fact(2) | — |
| capabilities/semantic-deck-plan | packages | 5 | 0 | capabilities/composition-pattern-requirement(1)<br>capabilities/semantic-deck-plan-admission(2) | integration-preflight/content-style-template(1)<br>capabilities/semantic-type-lock(1) |
| capabilities/semantic-deck-plan-admission | packages | 4 | 0 | capabilities/composition-pattern-requirement(1)<br>capabilities/composition-plan-candidate(1) | capabilities/semantic-deck-plan(2)<br>governed-runtime-core(4) |
| capabilities/semantic-pattern-candidate | packages | 8 | 0 | capabilities/composition-pattern-requirement(2) | capabilities/semantic-pattern-definition-set(3)<br>capabilities/semantic-relation-validation-evidence(1)<br>capabilities/semantic-pattern-grammar(2) |
| capabilities/semantic-pattern-definition-set | packages | 12 | 0 | capabilities/semantic-pattern-candidate(3) | capabilities/semantic-pattern-grammar(6)<br>capabilities/semantic-type-lock(3)<br>capabilities/content-relation-vocabulary(2)<br>capabilities/semantic-requirement-layer-classification(2)<br>capabilities/semantic-structure-projection(1) |
| capabilities/semantic-pattern-grammar | packages | 10 | 0 | capabilities/semantic-pattern-candidate(2)<br>capabilities/semantic-pattern-definition-set(6) | capabilities/semantic-structure-projection(3)<br>capabilities/content-relation-vocabulary(2)<br>capabilities/semantic-requirement-layer-classification(2) |
| capabilities/semantic-relation-graph | packages | 27 | 0 | capabilities/composition-pattern-requirement(9)<br>capabilities/content-relation-instance(1)<br>governed-runtime-adapters/m1(1)<br>governed-runtime-core(6) | capabilities/content-relation-instance(8)<br>capabilities/content-source-reference(1)<br>governed-runtime-core(2)<br>capabilities/content-brain(1) |
| capabilities/semantic-relation-validation-evidence | packages | 4 | 0 | capabilities/semantic-pattern-candidate(1)<br>capabilities/semantic-structure-projection(2) | capabilities/semantic-requirement-layer-classification(1)<br>capabilities/content-relation-lifecycle-resolution(1) |
| capabilities/semantic-requirement-layer-classification | packages | 4 | 0 | capabilities/semantic-pattern-definition-set(2)<br>capabilities/semantic-pattern-grammar(2)<br>capabilities/semantic-relation-validation-evidence(1) | capabilities/semantic-type-lock(2)<br>capabilities/content-relation-vocabulary(1) |
| capabilities/semantic-structure-projection | packages | 9 | 0 | capabilities/semantic-pattern-definition-set(1)<br>capabilities/semantic-pattern-grammar(3) | capabilities/content-relation-instance(1)<br>capabilities/semantic-relation-validation-evidence(2) |
| capabilities/semantic-type-lock | packages | 5 | 0 | capabilities/composition-pattern-requirement(7)<br>capabilities/composition-plan-candidate(1)<br>capabilities/content-component-binding-reference(1)<br>capabilities/content-participant-role-projection(1)<br>capabilities/content-relation-instance(9)<br>capabilities/content-relation-set(1)<br>capabilities/controlled-m3-semantic-address-set(3)<br>capabilities/semantic-deck-plan(1)<br>capabilities/semantic-pattern-definition-set(3)<br>capabilities/semantic-requirement-layer-classification(2)<br>capabilities/template-pipeline(1) | capabilities/page-semantic-classification(2) |
| capabilities/style-pipeline | packages | 7 | 0 | capabilities/composition-plan-candidate(1)<br>project-control/release-evidence/m3-dt-002-visual-review(4)<br>project-control/release-evidence/m3-dt-002-visual-review/vis-02(1)<br>project-control/release-evidence/m3-dt-002-visual-review/vis-03(1)<br>project-control/release-evidence/m3-dt-002-visual-review/vis-03a(1) | — |
| capabilities/template-pipeline | packages | 6 | 0 | capabilities/composition-plan-candidate(1)<br>capabilities/content-component-binding-reference(1) | capabilities/semantic-type-lock(1) |
| governed-runtime-adapters/m0 | packages | 2 | 0 | governed-runtime-adapters/m1(1)<br>governed-runtime-core(1) | governed-runtime-core(1) |
| governed-runtime-adapters/m1 | packages | 4 | 0 | governed-runtime-adapters/m3(1) | governed-runtime-core(4)<br>capabilities/semantic-relation-graph(1)<br>capabilities/content-relation-instance(1)<br>governed-runtime-adapters/m0(1) |
| governed-runtime-adapters/m2 | packages | 17 | 0 | governed-runtime-adapters/m4(3) | governed-runtime-core(16)<br>governed-runtime-adapters/m4(2) |
| governed-runtime-adapters/m3 | packages | 3 | 0 | governed-runtime-adapters/m4(1) | governed-runtime-core(3)<br>governed-runtime-adapters/m1(1) |
| governed-runtime-adapters/m4 | packages | 10 | 0 | governed-runtime-adapters/m2(2) | governed-runtime-core(14)<br>governed-runtime-adapters/m2(3)<br>governed-runtime-adapters/m3(1) |
| governed-runtime-core | packages | 104 | 0 | capabilities/content-brain(1)<br>capabilities/content-relation-instance(6)<br>capabilities/controlled-m1-content-projection-eligibility-manifest(3)<br>capabilities/semantic-deck-plan-admission(4)<br>capabilities/semantic-relation-graph(2)<br>governed-runtime-adapters/m0(1)<br>governed-runtime-adapters/m1(4)<br>governed-runtime-adapters/m2(16)<br>governed-runtime-adapters/m3(3)<br>governed-runtime-adapters/m4(14)<br>project-control/release-evidence/m3-dt-002-visual-review(2)<br>project-control/release-evidence/m3-dt-002-visual-review/vis-02(1)<br>project-control/release-evidence/m3-dt-002-visual-review/vis-03a(1)<br>project-control/release-evidence/task-product-m6-visual-validation-minimum-01(2) | capabilities/design-fact-identity(15)<br>capabilities/composition-capability-model(13)<br>capabilities/m2-l1-l5-capability-fact(16)<br>capabilities/composition-pattern-requirement(14)<br>capabilities/content-brain(9)<br>capabilities/controlled-m1-content-projection-eligibility-manifest(12)<br>capabilities/controlled-m3-semantic-address-set(12)<br>capabilities/controlled-semantic-content-projection(13)<br>capabilities/content-source-reference(8)<br>capabilities/content-participant-role-projection(3)<br>capabilities/content-relation-instance(9)<br>capabilities/content-relation-lifecycle-resolution(3)<br>capabilities/semantic-relation-graph(6)<br>capabilities/composition-capability-compatibility-evidence(6)<br>governed-runtime-adapters/m0(1) |
| integration-preflight/content-style-template | packages | 3 | 0 | capabilities/page-semantic-classification(1)<br>capabilities/semantic-deck-plan(1) | — |
| project-control/feedback | packages | 0 | 0 | — | — |
| project-control/m8-export | packages | 0 | 0 | — | — |
| project-control/release-evidence/design-bridge-001a | packages | 957 | 0 | project-control/release-evidence/design-bridge-001a/snapshot/governed-runtime-core(162) | project-control/release-evidence/design-bridge-001a/snapshot/governed-runtime-core(519) |
| project-control/release-evidence/design-bridge-001a/snapshot/governed-runtime-core | packages | 104 | 0 | project-control/release-evidence/design-bridge-001a(519) | project-control/release-evidence/design-bridge-001a(162) |
| project-control/release-evidence/m3-dt-002-visual-review | packages | 2892 | 0 | — | capabilities/style-pipeline(4)<br>governed-runtime-core(2)<br>project-control/release-evidence/m3-dt-002-visual-review/vis-03a(13)<br>project-control/release-evidence/m3-dt-002-visual-review/vis-05-oss-01(4952)<br>project-control/release-evidence/m3-dt-002-visual-review/vis-05-oss-02(2483) |
| project-control/release-evidence/m3-dt-002-visual-review/vis-02 | packages | 3 | 0 | — | capabilities/style-pipeline(1)<br>governed-runtime-core(1) |
| project-control/release-evidence/m3-dt-002-visual-review/vis-03 | packages | 2 | 0 | — | capabilities/style-pipeline(1) |
| project-control/release-evidence/m3-dt-002-visual-review/vis-03a | packages | 11 | 0 | project-control/release-evidence/m3-dt-002-visual-review(13)<br>project-control/release-evidence/m3-dt-002-visual-review/vis-04r(1) | capabilities/style-pipeline(1)<br>governed-runtime-core(1) |
| project-control/release-evidence/m3-dt-002-visual-review/vis-04r | packages | 8 | 0 | — | project-control/release-evidence/m3-dt-002-visual-review/vis-03a(1) |
| project-control/release-evidence/m3-dt-002-visual-review/vis-05-oss-01 | packages | 1905 | 0 | project-control/release-evidence/m3-dt-002-visual-review(4952) | — |
| project-control/release-evidence/m3-dt-002-visual-review/vis-05-oss-02 | packages | 960 | 0 | project-control/release-evidence/m3-dt-002-visual-review(2483) | — |
| project-control/release-evidence/product-m6-decision-core-rebuild-01 | packages | 13 | 0 | — | — |
| project-control/release-evidence/product-m6-decision-rebuild-audit-01 | packages | 1 | 1 | — | — |
| project-control/release-evidence/product-m6-decision-selection-r1-01 | packages | 1 | 1 | — | — |
| project-control/release-evidence/product-m6-design-mechanism-transfer-01 | packages | 0 | 0 | — | — |
| project-control/release-evidence/product-m6-design-model-eval-01 | packages | 0 | 0 | — | — |
| project-control/release-evidence/task-product-l2-media-evidence-footprint-visual-qualification-01/harness | packages | 7 | 0 | — | — |
| project-control/release-evidence/task-product-m6-visual-validation-minimum-01 | packages | 5 | 0 | — | governed-runtime-core(2)<br>capabilities/content-brain(2) |
| prototypes/ai-ppt-web | packages | 5 | 0 | — | — |
| work/presentation-master | packages | 6 | 0 | — | — |

## 产物接线

| 状态 | 产物 | 上游 | 下游 | 说明 |
|---|---|---|---|---|

## HTTP

| 端点 | 状态 | 调用方 |
|---|---|---|
| /api/product-stages | unused-by-ui |  |
| /api/product-decks | unused-by-ui |  |
| /api/product-decks/open | unused-by-ui |  |
| /api/product-decks/close | unused-by-ui |  |
| /api/state | unused-by-ui |  |
| /api/export-pptx | unused-by-ui |  |
| /api/editability | unused-by-ui |  |
| /api/candidate | unused-by-ui |  |
| /api/apply | unused-by-ui |  |
| /api/cancel | unused-by-ui |  |
| /api/undo | unused-by-ui |  |
| /api/redo | unused-by-ui |  |
| /api/media-assets | unused-by-ui |  |
| /state | unused-by-ui |  |
| /events | unused-by-ui |  |
| /api/same-role-targets | unused-by-ui |  |
| /api/batch-candidate | unused-by-ui |  |
| /editor | unused-by-ui |  |
| /facts | called | project-control/release-evidence/design-bridge-001a, project-control/release-evidence/m3-dt-002-visual-review, project-control/release-evidence/m3-dt-002-visual-review/vis-05-oss-01, project-control/release-evidence/m3-dt-002-visual-review/vis-05-oss-02, project-control/release-evidence/task-product-l2-media-evidence-footprint-visual-qualification-01/harness |
| /save-observations | called | project-control/release-evidence/design-bridge-001a, project-control/release-evidence/m3-dt-002-visual-review, project-control/release-evidence/m3-dt-002-visual-review/vis-05-oss-01, project-control/release-evidence/m3-dt-002-visual-review/vis-05-oss-02, project-control/release-evidence/task-product-l2-media-evidence-footprint-visual-qualification-01/harness |
| /sources.json | unused-by-ui |  |
| /review | unused-by-ui |  |
| /api/projects | unused-by-ui |  |
