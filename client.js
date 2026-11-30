/**
 * dsh-archgraph — browser half.
 *
 * One page: pick a repository, scan it, look at the architecture the scanner
 * derived from the code, and read which wires are connected and which are not.
 * Everything on screen comes from the host route /api/archgraph/scan.
 *
 * Plain ESM for the DSH module loader; no build step, no JSX.
 */
window.__ModuleLoader__.load({
  id: 'dsh-archgraph',
  factory: (require) => {
    const module = { exports: {} }
    const exports = module.exports
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState } = React

    const NS = 'archgraph'
    const PANEL_ID = 'archgraph'
    const API = 'api/archgraph'

    const zh = {
      'entry.label': '架构接线',
      'entry.hint': '从代码推导架构，判定每条接线通没通',
      title: '架构接线',
      subtitle: '自动推导 · 只读',
      'action.scan': '扫描',
      'action.scanning': '扫描中…',
      'action.fit': '适配',
      'action.switch': '切换',
      'action.report': '导出报告',
      'repo.label': '仓库',
      'repo.placeholder': '/path/to/repository',
      'toggle.imports': 'import 依赖',
      'toggle.artifacts': '产物接线',
      'empty.title': '还没有选择仓库',
      'empty.body': '填一个本地仓库路径，扫描器会读出它的组件、组件之间应有的接线，以及每条接线当前的状态。不会修改任何文件。',
      'detail.empty': '点一个方框看这个组件的细节',
      'detail.deps': '依赖',
      'detail.importedBy': '被依赖',
      'detail.wires': '产物接线',
      'detail.declared': '契约表',
      'locale.sep': '、',
      'filter.placeholder': '过滤组件…',
      'filter.clear': '清除',
      'filter.none': '没有匹配的组件',
      'detail.files': '文件',
      'detail.vendor': 'vendor',
      'detail.none': '—',
      'issues.title': '问题',
      'issues.broken': '断点',
      'issues.missing': '未生产',
      'issues.orphan': '孤立组件',
      'issues.duplicate': '重复代码',
      'issues.clean': '没有断点',
      'http.title': 'HTTP 端点',
      'http.unused': '没有 UI 调用',
      'http.missing': '没有对应端点',
      'legend.connected': '已接',
      'legend.gated': '门禁',
      'legend.derived': '派生',
      'legend.routed': '变更',
      'legend.consumer': '只读',
      'legend.broken': '断路',
      'legend.missing': '缺失',
      'legend.import': 'import 依赖',
      'state.connected': '已接',
      'state.gated': '门禁',
      'state.derived': '派生',
      'state.routed': '变更',
      'state.consumer': '只读',
      'state.broken': '断路',
      'state.missing': '缺失',
      'state.unproduced': '无人生产',
      'state.runtime-owned': '运行时持有',
      'kind.apps': '应用',
      'kind.modules': '模块',
      'kind.packages': '共享包',
      'band.apps': 'APPS',
      'band.modules': 'MODULES',
      'band.packages': 'SHARED PACKAGES',
      'error.prefix': '扫描失败：',
      'meta.components': '组件',
      'meta.wires': '接线',
      'meta.connected': '已接',
      'meta.status': '状态',
      'status.healthy': '健康',
      'status.review': '待看',
      'status.attention': '需处理',
      'status.empty': '空',
      'status.unsupported': '读不了',
      'detail.status': '组件状态',
      'meta.broken': '断点',
      'overview.title': '项目状态',
      'empty.none': '这个目录下没有找到组件：没有 package.json，也没有 index.html。填仓库根目录再试。',
      'empty.unsupported': '这个仓库没有 JS/TS 源码，本插件只解析 JS/TS',
      'empty.found': '实际发现：',
      'empty.noWires': '这个仓库没有可识别的契约表：产物接线为空，图上画的是 import 依赖。',
      'recent.title': '最近扫描',
    }

    const en = {
      'entry.label': 'Architecture wiring',
      'entry.hint': 'Derive a repo architecture and judge every wire',
      title: 'Architecture wiring',
      subtitle: 'Derived from code · read only',
      'action.scan': 'Scan',
      'action.scanning': 'Scanning…',
      'action.fit': 'Fit',
      'action.switch': 'Open',
      'action.report': 'Report',
      'repo.label': 'Repository',
      'repo.placeholder': '/path/to/repository',
      'toggle.imports': 'import edges',
      'toggle.artifacts': 'artifact wires',
      'empty.title': 'No repository yet',
      'empty.body': 'Point at a local repository: the scanner reads its components, the wires that should exist between them, and the state of each wire. It never writes to the repo.',
      'detail.empty': 'Select a box to inspect that component',
      'detail.deps': 'Imports',
      'detail.importedBy': 'Imported by',
      'detail.wires': 'Artifact wires',
      'detail.declared': 'contracts',
      'locale.sep': ', ',
      'filter.placeholder': 'Filter components…',
      'filter.clear': 'Clear',
      'filter.none': 'No component matches',
      'detail.files': 'files',
      'detail.vendor': 'vendor',
      'detail.none': '—',
      'issues.title': 'Issues',
      'issues.broken': 'Broken',
      'issues.missing': 'Unproduced',
      'issues.orphan': 'Orphan',
      'issues.duplicate': 'Duplicated',
      'issues.clean': 'No broken wire',
      'http.title': 'HTTP endpoints',
      'http.unused': 'no UI caller',
      'http.missing': 'no endpoint',
      'legend.connected': 'connected',
      'legend.gated': 'gated',
      'legend.derived': 'derived',
      'legend.routed': 'rewritten',
      'legend.consumer': 'read only',
      'legend.broken': 'broken',
      'legend.missing': 'missing',
      'legend.import': 'import edge',
      'state.connected': 'connected',
      'state.gated': 'gated',
      'state.derived': 'derived',
      'state.routed': 'rewritten',
      'state.consumer': 'read only',
      'state.broken': 'broken',
      'state.missing': 'missing',
      'state.unproduced': 'unproduced',
      'state.runtime-owned': 'runtime owned',
      'kind.apps': 'app',
      'kind.modules': 'module',
      'kind.packages': 'package',
      'band.apps': 'APPS',
      'band.modules': 'MODULES',
      'band.packages': 'SHARED PACKAGES',
      'error.prefix': 'Scan failed: ',
      'meta.components': 'components',
      'meta.wires': 'wires',
      'meta.connected': 'connected',
      'meta.status': 'state',
      'status.healthy': 'healthy',
      'status.review': 'review',
      'status.attention': 'needs work',
      'status.empty': 'empty',
      'status.unsupported': 'unsupported',
      'detail.status': 'Status',
      'meta.broken': 'broken',
      'overview.title': 'Project state',
      'empty.none': 'No components found here: no package.json and no index.html. Try the repository root.',
      'empty.unsupported': 'No JS/TS sources in this repository: the scanner only parses JS/TS',
      'empty.found': 'Found instead: ',
      'empty.noWires': 'No recognizable contract table here: artifact wires are empty, and the lines shown are import dependencies.',
      'recent.title': 'Recent',
    }

    let locale = zh
    function tr(key) {
      return locale[key] ?? zh[key] ?? key
    }

    function detectZh() {
      try {
        const tag = String(navigator.language || navigator.languages?.[0] || '')
        return tag.toLowerCase().startsWith('zh')
      } catch {
        return true
      }
    }

    async function readJson(response) {
      const text = await response.text()
      if (!text) return null
      try {
        return JSON.parse(text)
      } catch {
        return null
      }
    }

    async function apiGet(path) {
      const response = await fetch(`${API}/${path}`, {
        headers: { accept: 'application/json' },
        cache: 'no-store',
        credentials: 'same-origin',
      })
      const body = await readJson(response)
      if (!response.ok || !body || (body.ok !== true && body.generatedAt === undefined)) {
        throw new Error(body?.error?.message || `HTTP ${response.status}`)
      }
      return body
    }

    async function apiPost(path, payload) {
      const response = await fetch(`${API}/${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload || {}),
      })
      const body = await readJson(response)
      if (!response.ok || !body) throw new Error(body?.error?.message || `HTTP ${response.status}`)
      return body
    }

    function Icon({ size = 18 }) {
      return h(
        'svg',
        { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', 'data-dsh-panel-entry': PANEL_ID },
        h('rect', { x: 3, y: 4, width: 7, height: 6, rx: 1.5 }),
        h('rect', { x: 14, y: 4, width: 7, height: 6, rx: 1.5 }),
        h('rect', { x: 8.5, y: 15, width: 7, height: 6, rx: 1.5 }),
        h('path', { d: 'M6.5 10v2.2c0 .9.7 1.6 1.6 1.6h.9M17.5 10v2.2c0 .9-.7 1.6-1.6 1.6h-.9' }),
      )
    }

    /* ------------------------------------------------------------- geometry */

    const BOX_W = 146
    const BOX_H = 50
    const GAP_X = 16
    const BAND_ORDER = ['apps', 'modules', 'packages']
    const BAND_Y = { apps: 40, modules: 330, packages: 660 }

    function shortId(id) {
      const cut = String(id).split('/')
      return cut.length > 1 ? cut.slice(1).join('/') : String(id)
    }

    function kindOf(component) {
      const kind = String(component.kind || '')
      return BAND_ORDER.includes(kind) ? kind : 'packages'
    }

    const STATE_COLOR = {
      connected: 'var(--dsw-alias-state-success-primary, #22a06b)',
      gated: 'var(--dsw-alias-brand-primary)',
      derived: 'var(--dsw-alias-brand-primary)',
      routed: 'var(--dsw-alias-brand-primary)',
      consumer: 'var(--dsw-alias-label-tertiary)',
      broken: 'var(--dsw-alias-state-error-primary, #d93025)',
      missing: 'var(--dsw-alias-state-warning-primary, #b57a00)',
      unproduced: 'var(--dsw-alias-state-warning-primary, #b57a00)',
      'runtime-owned': 'var(--dsw-alias-label-tertiary)',
    }

    const STATE_RANK = { broken: 0, missing: 1, unproduced: 2, gated: 3, derived: 4, routed: 5, consumer: 6, connected: 7, 'runtime-owned': 8 }

    function worstState(states) {
      let worst = 'connected'
      for (const state of states) if ((STATE_RANK[state] ?? 9) < (STATE_RANK[worst] ?? 9)) worst = state
      return worst
    }

    function buildGeometry(data) {
      const components = Array.isArray(data?.components) ? data.components : []
      const MAX_PER_ROW = 11
      const ROW_GAP = 22
      const groups = new Map()
      for (const component of components) {
        const kind = kindOf(component)
        if (!groups.has(kind)) groups.set(kind, [])
        groups.get(kind).push(component)
      }
      for (const list of groups.values()) list.sort((a, b) => String(a.id).localeCompare(String(b.id), 'en', { numeric: true }))
      const bands = BAND_ORDER.filter((kind) => groups.has(kind))
      let maxWidth = 0
      for (const kind of bands) {
        const rows = Math.min(MAX_PER_ROW, Math.max(1, groups.get(kind).length))
        maxWidth = Math.max(maxWidth, rows * BOX_W + (rows - 1) * GAP_X + (groups.get(kind).length > MAX_PER_ROW ? 46 : 0))
      }
      const width = Math.max(860, maxWidth + 140)
      const boxes = new Map()
      const bandTops = new Map()
      let cursor = BAND_Y.apps ?? 40
      for (const kind of bands) {
        const list = groups.get(kind)
        bandTops.set(kind, cursor)
        const rowCount = Math.ceil(list.length / MAX_PER_ROW)
        for (let row = 0; row < rowCount; row += 1) {
          const slice = list.slice(row * MAX_PER_ROW, row * MAX_PER_ROW + MAX_PER_ROW)
          const total = slice.length * BOX_W + (slice.length - 1) * GAP_X
          let x = (width - total) / 2
          for (const component of slice) {
            boxes.set(component.id, { id: component.id, kind, x, y: cursor + row * (BOX_H + ROW_GAP), w: BOX_W, h: BOX_H, component })
            x += BOX_W + GAP_X
          }
        }
        cursor += rowCount * (BOX_H + ROW_GAP) + 120
      }
      const labels = new Map()
      const take = (id, depth) => {
        const parts = String(id).split('/').filter(Boolean)
        if (!parts.length) return '.'
        return parts.slice(Math.max(0, parts.length - depth)).join('/')
      }
      const base = new Map()
      for (const box of boxes.values()) base.set(box.id, take(box.id, 1))
      const seen = new Map()
      for (const value of base.values()) seen.set(value, (seen.get(value) ?? 0) + 1)
      for (const [id, value] of base) labels.set(id, (seen.get(value) ?? 0) > 1 ? take(id, 2) : value)
      for (const box of boxes.values()) box.label = labels.get(box.id) ?? box.id
      const height = (bands.length ? cursor - 120 : 200) + BOX_H + 60
      return { boxes, bands, width, height }
    }

    function wirePairs(data) {
      const wires = Array.isArray(data?.wires) ? data.wires : []
      const pairs = new Map()
      for (const wire of wires) {
        const from = wire.fromModule
        const to = wire.toModule
        if (!from || !to) continue
        const key = `${from}→${to}`
        if (!pairs.has(key)) pairs.set(key, { from, to, types: [], states: [], wires: [] })
        const entry = pairs.get(key)
        entry.types.push(wire.type)
        entry.states.push(wire.state)
        entry.wires.push(wire)
      }
      return [...pairs.values()].map((entry) => ({ ...entry, state: worstState(entry.states) }))
    }

    function arcPath(box, target, tier) {
      const x1 = box.x + box.w / 2
      const y1 = box.y
      const x2 = target.x + target.w / 2
      const y2 = target.y
      if (box.id === target.id) {
        const r = 26 + tier * 6
        return { d: `M${x1 + 10} ${y1 - 4} C${x1 + r} ${y1 - r} ${x1 - r} ${y1 - r} ${x1 - 10} ${y1 - 4}`, labelX: x1, labelY: y1 - r - 2 }
      }
      const span = Math.abs(x2 - x1)
      const lift = 46 + Math.min(4, Math.round(span / 260)) * 22 + tier * 10
      const cy = Math.max(24, y1 - lift)
      const d = `M${x1} ${y1} C${x1} ${cy} ${x2} ${cy} ${x2} ${y2}`
      return { d, labelX: (x1 + x2) / 2, labelY: cy - 4 }
    }

    function straightPath(box, target) {
      const cx1 = box.x + box.w / 2
      const cy1 = box.y + box.h / 2
      const cx2 = target.x + target.w / 2
      const cy2 = target.y + target.h / 2
      const dx = cx2 - cx1
      const dy = cy2 - cy1
      const len = Math.hypot(dx, dy) || 1
      const pad = 8
      const startX = cx1 + (dx / len) * (box.w / 2 + pad)
      const startY = cy1 + (dy / len) * (box.h / 2 + pad)
      const endX = cx2 - (dx / len) * (target.w / 2 + pad)
      const endY = cy2 - (dy / len) * (target.h / 2 + pad)
      return `M${startX} ${startY} L${endX} ${endY}`
    }

    /* ---------------------------------------------------------------- styles */

    const CSS = `
    .ag-page{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12px}
    .ag-bar{display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid var(--dsw-alias-border-l1);flex:0 0 auto;flex-wrap:wrap}
    .ag-title{font-size:13.5px;font-weight:650;letter-spacing:.01em}
    .ag-sub{font-size:10.5px;color:var(--dsw-alias-label-tertiary)}
    .ag-repo{display:flex;align-items:center;gap:6px;margin-left:auto}
    .ag-input{width:280px;padding:5px 8px;border-radius:7px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;outline:none}
    .ag-input:focus{border-color:var(--dsw-alias-brand-primary)}
    .ag-empty-found{font-size:12px;color:var(--dsw-alias-label-tertiary);margin-top:6px}
    .ag-filterbar{display:flex;align-items:center;gap:8px;padding:0 16px 8px}
    .ag-filterbar .ag-input{width:200px;font-size:12px;padding:4px 8px}
    .ag-btn{display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border-radius:7px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:11.5px;cursor:pointer;white-space:nowrap}
    .ag-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}
    .ag-btn:disabled{opacity:.55;cursor:default}
    .ag-btn.is-primary{background:var(--dsw-alias-brand-primary);border-color:transparent;color:#fff}
    .ag-chips{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:8px 14px;border-bottom:1px solid var(--dsw-alias-border-l1);flex:0 0 auto}
    .ag-chip{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);font-size:10.5px;color:var(--dsw-alias-label-secondary)}
    .ag-chip b{color:var(--dsw-alias-label-primary);font-weight:600;font-variant-numeric:tabular-nums}
    .ag-chip.is-bad{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 45%,transparent);color:var(--dsw-alias-state-error-primary)}
    .ag-chip.is-good{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 45%,transparent);color:var(--dsw-alias-state-success-primary)}
    .ag-chip.is-warn{border-color:color-mix(in srgb,var(--dsw-alias-state-warning-primary,#b57a00) 45%,transparent);color:var(--dsw-alias-state-warning-primary,#b57a00)}
    .ag-toggles{margin-left:auto;display:flex;gap:6px}
    .ag-body{display:grid;grid-template-columns:minmax(0,1fr) 320px;min-height:0;flex:1 1 auto}
    .ag-canvas{position:relative;overflow:hidden;background:radial-gradient(circle at 30% 20%,color-mix(in srgb,var(--dsw-alias-brand-primary) 5%,transparent),transparent 60%),var(--dsw-alias-bg-layer-1);cursor:grab}
    .ag-canvas.is-panning{cursor:grabbing}
    .ag-svg{display:block;width:100%;height:100%;user-select:none}
    .ag-node{cursor:pointer}
    .ag-node rect{fill:var(--dsw-alias-bg-layer-2);stroke:var(--dsw-alias-border-l2);stroke-width:1}
    .ag-node.is-selected rect{stroke:var(--dsw-alias-brand-primary);stroke-width:1.6}
    .ag-node.is-orphan rect{stroke:var(--dsw-alias-state-error-primary);stroke-dasharray:4 3}
    .ag-node text{fill:var(--dsw-alias-label-primary);font-size:10.5px;pointer-events:none}
    .ag-node .ag-node-kind{fill:var(--dsw-alias-label-tertiary);font-size:8.5px;letter-spacing:.08em;text-transform:uppercase}
    .ag-node .ag-node-meta{fill:var(--dsw-alias-label-tertiary);font-size:8.5px}
    .ag-band-label{fill:var(--dsw-alias-label-tertiary);font-size:8.5px;letter-spacing:.16em}
    .ag-wire{fill:none;stroke-width:1.3}
    .ag-wire-label{font-size:8.5px;fill:var(--dsw-alias-label-tertiary);text-anchor:middle}
    .ag-import{stroke:var(--dsw-alias-label-tertiary);stroke-width:.9;opacity:.3;fill:none}
    .ag-side{display:flex;flex-direction:column;min-height:0;border-left:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
    .ag-scroll{overflow:auto;padding:10px 12px;min-height:0}
    .ag-side-head{padding:9px 12px;border-bottom:1px solid var(--dsw-alias-border-l1);font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--dsw-alias-label-tertiary)}
    .ag-kv{display:flex;justify-content:space-between;gap:10px;padding:3px 0;font-size:10.5px;color:var(--dsw-alias-label-tertiary);border-bottom:1px dashed var(--dsw-alias-border-l1)}
    .ag-kv span:last-child{color:var(--dsw-alias-label-secondary);text-align:right;word-break:break-word}
    .ag-h{font-size:12px;font-weight:650;margin:0 0 2px}
    .ag-mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10.5px;color:var(--dsw-alias-label-secondary)}
    .ag-section{margin-top:12px;font-size:9.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--dsw-alias-label-tertiary)}
    .ag-tag{display:inline-block;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:9px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;padding:1px 7px;color:var(--dsw-alias-label-secondary);margin:2px 3px 0 0}
    .ag-wire-row{display:flex;align-items:center;gap:6px;padding:4px 0;border-bottom:1px dashed var(--dsw-alias-border-l1);font-size:10.5px}
    .ag-dot{width:7px;height:7px;border-radius:50%;flex:0 0 auto}
    .ag-wire-row .ag-wire-type{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--dsw-alias-label-primary)}
    .ag-wire-row .ag-wire-dir{color:var(--dsw-alias-label-tertiary);font-size:9.5px;white-space:nowrap}
    .ag-wire-row .ag-wire-at{margin-left:auto;max-width:46%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:9.5px;color:var(--dsw-alias-label-tertiary);opacity:.85}
    .ag-issue{display:flex;align-items:center;gap:7px;width:100%;padding:5px 6px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:10.5px;text-align:left;cursor:pointer}
    .ag-issue:hover{background:var(--dsw-alias-interactive-bg-hover)}
    .ag-issue .ag-issue-meta{margin-left:auto;color:var(--dsw-alias-label-tertiary);font-size:9px}
    .ag-hint{position:absolute;left:50%;top:18px;transform:translateX(-50%);padding:6px 12px;border-radius:999px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:11px;z-index:2}
    .ag-empty{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;height:100%;padding:40px;text-align:center;color:var(--dsw-alias-label-tertiary)}
    .ag-empty h2{margin:0;font-size:14px;color:var(--dsw-alias-label-primary);font-weight:650}
    .ag-empty p{margin:0;max-width:420px;line-height:1.65;font-size:11.5px}
    .ag-error{padding:8px 14px;color:var(--dsw-alias-state-error-primary);font-size:11px;border-bottom:1px solid var(--dsw-alias-border-l1)}
    .ag-recent{display:flex;align-items:center;gap:6px;padding:6px 14px;border-bottom:1px solid var(--dsw-alias-border-l1);overflow-x:auto;flex:0 0 auto}
    .ag-recent-label{font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--dsw-alias-label-tertiary);flex:0 0 auto}
    .ag-recent-chip{border:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;padding:2px 8px;border-radius:999px;cursor:pointer;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .ag-recent-chip:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l2)}
    .ag-recent-chip.is-current{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent)}
    .ag-legend{position:absolute;left:14px;bottom:12px;display:flex;gap:12px;flex-wrap:wrap;padding:6px 10px;border-radius:8px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 88%,transparent);border:1px solid var(--dsw-alias-border-l1);font-size:9.5px;color:var(--dsw-alias-label-tertiary)}
    .ag-legend i{display:inline-block;width:14px;height:0;border-top:2px solid currentColor;vertical-align:middle;margin-right:5px}
    .ag-verdict{display:flex;flex-direction:column;gap:2px;font-size:10.5px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
    .ag-verdict span::before{content:'·';margin-right:6px;color:var(--dsw-alias-label-tertiary)}
    @media (max-width:1000px){.ag-body{grid-template-columns:minmax(0,1fr)}.ag-side{display:none}}
    `

    /* ------------------------------------------------------------- components */

    function Toolbar({ repo, setRepo, onScan, busy, onSwitch, onReport, toggles, setToggles }) {
      return h(
        'div',
        { className: 'ag-bar' },
        h('div', null, h('div', { className: 'ag-title' }, tr('title')), h('div', { className: 'ag-sub' }, tr('subtitle'))),
        h(
          'div',
          { className: 'ag-repo' },
          h('input', {
            className: 'ag-input',
            value: repo,
            spellCheck: false,
            placeholder: tr('repo.placeholder'),
            onChange: (event) => setRepo(event.target.value),
            onKeyDown: (event) => {
              if (event.key === 'Enter') onScan()
            },
          }),
          h('button', { className: 'ag-btn', disabled: busy || !repo.trim(), onClick: onSwitch, title: tr('action.switch') }, tr('action.switch')),
          h('button', { className: 'ag-btn', disabled: busy || !repo.trim(), onClick: onReport, title: tr('action.report') }, tr('action.report')),
          h('button', { className: 'ag-btn is-primary', disabled: busy || !repo.trim(), onClick: onScan }, busy ? tr('action.scanning') : tr('action.scan')),
        ),
      )
    }

    function Chips({ data, onScan, busy }) {
      if (!data) return null
      const components = data.components || []
      const wires = data.wires || []
      const broken = wires.filter((wire) => wire.state === 'broken').length
      const missing = wires.filter((wire) => wire.state === 'missing').length
      const unproduced = wires.filter((wire) => wire.state === 'unproduced').length
      const connected = wires.filter((wire) => ['connected', 'gated', 'derived', 'routed', 'consumer'].includes(wire.state)).length
      const orphans = components.filter((component) => component.kind !== 'apps' && (component.importedBy || []).length === 0)
      const project = data.project || null
      const chips = []
      if (project) {
        const cls = project.status === 'attention' ? 'ag-chip is-bad' : project.status === 'review' || project.status === 'unsupported' ? 'ag-chip is-warn' : 'ag-chip is-good'
        chips.push(h('div', { className: cls, key: 's' }, tr('meta.status'), h('b', null, tr(`status.${project.status}`))))
      }
      chips.push(
        h('div', { className: 'ag-chip', key: 'c' }, tr('meta.components'), h('b', null, String(components.length))),
        h('div', { className: 'ag-chip', key: 'w' }, tr('meta.wires'), h('b', null, String(wires.length))),
        h('div', { className: 'ag-chip', key: 'k' }, tr('meta.connected'), h('b', null, String(connected))),
      )
      if (broken) chips.push(h('div', { className: 'ag-chip is-bad', key: 'b' }, tr('meta.broken'), h('b', null, String(broken))))
      if (missing || unproduced) chips.push(h('div', { className: 'ag-chip is-warn', key: 'm' }, tr('state.missing'), h('b', null, String(missing + unproduced))))
      if (orphans.length) chips.push(h('div', { className: 'ag-chip is-warn', key: 'o' }, tr('issues.orphan'), h('b', null, String(orphans.length))))
      return h('div', { className: 'ag-chips' }, ...chips)
    }

    const clip = (text, max) => {
      const value = String(text ?? '')
      return value.length > max ? `${value.slice(0, max - 1)}…` : value
    }

    function Node({ box, selected, dim, orphan, onSelect, onHover }) {
      const width = box.w
      const component = box.component
      const files = component.files ?? 0
      const vendor = component.vendorFiles ?? 0
      return h(
        'g',
        {
          className: `ag-node${selected ? ' is-selected' : ''}${orphan ? ' is-orphan' : ''}`,
          style: { opacity: dim ? 0.3 : 1 },
          onClick: (event) => {
            event.stopPropagation()
            onSelect(box.id)
          },
          onMouseEnter: () => onHover(box.id),
          onMouseLeave: () => onHover(null),
        },
        h('rect', { x: box.x, y: box.y, width, height: box.h, rx: 7 }),
        h('rect', { x: box.x, y: box.y, width: 2.5, height: box.h, rx: 1.2, fill: box.kind === 'modules' ? 'var(--dsw-alias-brand-primary)' : box.kind === 'apps' ? 'var(--dsw-alias-state-success-primary, #22a06b)' : 'var(--dsw-alias-label-tertiary)', stroke: 'none' }),
        h('text', { x: box.x + 11, y: box.y + 18 }, clip(box.label ?? shortId(box.id), 19)),
        h('text', { className: 'ag-node-meta', x: box.x + 11, y: box.y + 33 }, `${tr(`kind.${box.kind}`)} · ${files} ${tr('detail.files')}${vendor ? ` · vendor ${vendor}` : ''}`),
      )
    }

    function Diagram({ data, selected, onSelect, filter }) {
      const [view, setView] = useState(null)
      const [hover, setHover] = useState(null)
      const [panning, setPanning] = useState(false)
      const [showImports, setShowImports] = useState(() => !(data?.wires || []).length)
      const drag = useRef(null)
      const canvasRef = useRef(null)
      const [size, setSize] = useState({ w: 0, h: 0 })
      const geom = useMemo(() => buildGeometry(data), [data])
      const pairs = useMemo(() => wirePairs(data), [data])

      useEffect(() => {
        const node = canvasRef.current
        if (!node || typeof ResizeObserver === 'undefined') return undefined
        const observer = new ResizeObserver((entries) => {
          const rect = entries[0]?.contentRect
          if (rect) setSize({ w: rect.width, h: rect.height })
        })
        observer.observe(node)
        const rect = node.getBoundingClientRect()
        setSize({ w: rect.width, h: rect.height })
        return () => observer.disconnect()
      }, [])

      const fitView = (w, h, geometry) => {
        if (!w || !h) return { k: 1, x: 24, y: 24 }
        const k = Math.min((w - 48) / geometry.width, (h - 48) / geometry.height)
        return { k, x: (w - geometry.width * k) / 2, y: (h - geometry.height * k) / 2 }
      }

      useEffect(() => {
        if (!size.w || !size.h || !data) return
        setView(fitView(size.w, size.h, geom))
      }, [size.w, size.h, data?.generatedAt])

      const focus = selected || hover
      const neighbours = useMemo(() => {
        const set = new Set()
        if (!focus) return set
        for (const pair of pairs) {
          if (pair.from === focus) set.add(pair.to)
          if (pair.to === focus) set.add(pair.from)
        }
        return set
      }, [focus, pairs])

      const onWheel = (event) => {
        event.preventDefault()
        const rect = event.currentTarget.getBoundingClientRect()
        const factor = Math.exp(-event.deltaY * 0.0016)
        setView((prev) => {
          const k = Math.min(2.6, Math.max(0.4, prev.k * factor))
          const mx = event.clientX - rect.left
          const my = event.clientY - rect.top
          const scale = k / prev.k
          return { k, x: mx - (mx - prev.x) * scale, y: my - (my - prev.y) * scale }
        })
      }

      const onDown = (event) => {
        if (event.button !== 0) return
        drag.current = { x: event.clientX, y: event.clientY, vx: current.x, vy: current.y }
        setPanning(true)
      }
      const onMove = (event) => {
        const start = drag.current
        if (!start) return
        setView((prev) => ({ ...prev, x: start.vx + (event.clientX - start.x), y: start.vy + (event.clientY - start.y) }))
      }
      const onUp = () => {
        drag.current = null
        setPanning(false)
      }

      const columns = useMemo(() => {
        const map = new Map()
        for (const box of geom.boxes.values()) map.set(box.id, Math.round(box.x / (BOX_W + GAP_X)))
        return map
      }, [geom])

      const fit = () => {
        if (size.w && size.h) setView(fitView(size.w, size.h, geom))
      }
      const current = view ?? { k: 1, x: 0, y: 0 }

      const arcs = pairs
        .map((pair, index) => {
          const box = geom.boxes.get(pair.from)
          const target = geom.boxes.get(pair.to)
          if (!box || !target) return null
          const path = arcPath(box, target, index % 3)
          return { pair, box, target, path }
        })
        .filter(Boolean)

      const imports = showImports
        ? (data.edges || [])
            .map((edge) => {
              const box = geom.boxes.get(edge.from)
              const target = geom.boxes.get(edge.to)
              if (!box || !target) return null
              return { edge, d: straightPath(box, target) }
            })
            .filter(Boolean)
        : []

      const needle = String(filter ?? '').trim().toLowerCase()
      const matches = needle
        ? new Set([...geom.boxes.values()].filter((box) => `${box.id} ${box.label ?? ''}`.toLowerCase().includes(needle)).map((box) => box.id))
        : null

      const orphans = new Set(
        (data.components || [])
          .filter((component) => component.kind !== 'apps' && (component.importedBy || []).length === 0)
          .map((component) => component.id),
      )

      const componentCount = (data?.components || []).length
      const wireCount = (data?.wires || []).length
      const languages = (data?.project?.languages || []).map(([language, count]) => `${language} ${count}`).join(tr('locale.sep'))
      const emptyNote = matches && matches.size === 0
        ? h('div', { className: 'ag-hint' }, tr('filter.none'))
        : componentCount === 0
        ? h(
            'div',
            { className: 'ag-empty' },
            h('p', null, tr(languages ? 'empty.unsupported' : 'empty.none')),
            languages ? h('p', { className: 'ag-empty-found' }, `${tr('empty.found')}${languages}`) : null,
          )
        : wireCount === 0
          ? h('div', { className: 'ag-hint' }, tr('empty.noWires'))
          : null

      return h(
        'div',
        {
          className: `ag-canvas${panning ? ' is-panning' : ''}`,
          ref: canvasRef,
          onWheel,
          onMouseDown: onDown,
          onMouseMove: onMove,
          onMouseUp: onUp,
          onMouseLeave: onUp,
          onClick: () => onSelect(null),
        },
        emptyNote,
        h(
          'svg',
          { className: 'ag-svg', style: emptyNote && componentCount === 0 ? { visibility: 'hidden' } : undefined },
          h(
            'g',
            { transform: `translate(${current.x} ${current.y}) scale(${current.k})`, style: { transition: panning ? 'none' : 'transform .12s ease-out' } },
            geom.bands.map((kind) => {
              const top = Math.min(...[...geom.boxes.values()].filter((box) => box.kind === kind).map((box) => box.y))
              return h('text', { key: `band-${kind}`, className: 'ag-band-label', x: 24, y: top - 12 }, tr(`band.${kind}`))
            }),
            imports.map((item, index) =>
              h('path', { key: `imp-${index}`, className: 'ag-import', d: item.d }),
            ),
            arcs.map((item, index) => {
              const active = (focus ? item.pair.from === focus || item.pair.to === focus : true) && (!matches || matches.has(item.pair.from) || matches.has(item.pair.to))
              const label = item.pair.types.slice(0, 2).join(' · ') + (item.pair.types.length > 2 ? ` +${item.pair.types.length - 2}` : '')
              const span = Math.abs((columns.get(item.pair.from) ?? 0) - (columns.get(item.pair.to) ?? 0))
              const nearby = Boolean(focus) && (item.pair.from === focus || item.pair.to === focus)
              const showLabel = nearby || (span <= 1 && !focus) || (span <= 1 && active)
              return h(
                'g',
                { key: `arc-${index}`, style: { opacity: active ? 1 : 0.16 } },
                h('path', { className: 'ag-wire', d: item.path.d, stroke: STATE_COLOR[item.pair.state] ?? 'var(--dsw-alias-label-tertiary)' }),
                showLabel ? h('text', { className: 'ag-wire-label', x: item.path.labelX, y: item.path.labelY }, label) : null,
              )
            }),
            [...geom.boxes.values()].map((box) =>
              h(Node, {
                key: box.id,
                box,
                selected: selected === box.id,
                dim: (Boolean(focus) && focus !== box.id && !neighbours.has(box.id)) || (matches ? !matches.has(box.id) : false),
                orphan: orphans.has(box.id),
                onSelect,
                onHover: setHover,
              }),
            ),
          ),
        ),
        h(
          'div',
          { className: 'ag-legend' },
          ['connected', 'gated', 'derived', 'broken', 'missing'].map((state) =>
            h('span', { key: state, style: { color: STATE_COLOR[state] } }, h('i', null), tr(`legend.${state}`)),
          ),
          h(
            'label',
            { style: { display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--dsw-alias-label-tertiary)', cursor: 'pointer' }, onClick: (event) => event.stopPropagation() },
            h('input', { type: 'checkbox', checked: showImports, onChange: (event) => setShowImports(event.target.checked) }),
            tr('legend.import'),
          ),
          h('button', { className: 'ag-btn', style: { padding: '1px 8px', fontSize: 9.5 }, onClick: (event) => { event.stopPropagation(); fit() } }, tr('action.fit')),
        ),
      )
    }

    function Detail({ data, selected, onSelect }) {
      if (!data) {
        return h('div', { className: 'ag-side' }, h('div', { className: 'ag-side-head' }, tr('detail.wires')), h('div', { className: 'ag-empty' }, h('p', null, tr('empty.body'))))
      }
      const component = (data.components || []).find((item) => item.id === selected) || null
      const http = data.httpWire || []
      if (!component) {
        return h(
          'div',
          { className: 'ag-side' },
          h('div', { className: 'ag-side-head' }, tr('overview.title')),
          h(
            'div',
            { className: 'ag-scroll' },
            h('div', { className: 'ag-verdict' }, ...(data.verdict || []).map((line, index) => h('span', { key: index }, line))),
            h('div', { className: 'ag-section' }, tr('http.title')),
            ...http.map((item, index) =>
              h(
                'div',
                { className: 'ag-wire-row', key: `http-${index}-${item.route}` },
                h('span', { className: 'ag-dot', style: { background: item.state === 'called' ? STATE_COLOR.connected : STATE_COLOR.missing } }),
                h('span', { className: 'ag-wire-type' }, item.label ?? item.route),
                h('span', { className: 'ag-wire-dir' }, item.state === 'called' ? (item.callers || []).join(', ') : tr(item.state === 'missing-endpoint' ? 'http.missing' : 'http.unused')),
              ),
            ),
            h('div', { className: 'ag-section' }, tr('issues.title')),
            ...(data.duplicates || []).map((item) =>
              h(
                'button',
                { className: 'ag-issue', key: `dup-${item.component}`, onClick: () => onSelect(item.component) },
                h('span', { className: 'ag-dot', style: { background: STATE_COLOR.missing } }),
                h('span', null, `${item.component} ≈ ${(item.matches || []).join(', ')}`),
                h('span', { className: 'ag-issue-meta' }, String(item.files)),
              ),
            ),
            h('div', { className: 'ag-section' }, tr('detail.empty')),
          ),
        )
      }
      const wires = (data.wires || []).filter((wire) => wire.fromModule === component.id || wire.toModule === component.id)
      const outbound = wires.filter((wire) => wire.fromModule === component.id)
      const inbound = wires.filter((wire) => wire.toModule === component.id)
      const row = (wire, direction) =>
        h(
          'div',
          { className: 'ag-wire-row', key: `${direction}-${wire.type}-${wire.line}-${wire.to}-${wire.from}` },
          h('span', { className: 'ag-dot', style: { background: STATE_COLOR[wire.state] ?? 'var(--dsw-alias-label-tertiary)' } }),
          h('span', { className: 'ag-wire-type' }, wire.type),
          h('span', { className: 'ag-wire-dir' }, direction === 'out' ? `${wire.to ?? '?'}${wire.consumer ? ` · ${wire.consumer}` : ''}` : `${wire.from ?? '?'} → ${wire.to ?? '?'}`),
          h('span', { className: 'ag-wire-at', title: wire.advice ? `${wire.reason}\n→ ${wire.advice}` : wire.reason }, wire.at ? `${wire.at.file}:${wire.at.line}` : tr('detail.declared')),
        )
      return h(
        'div',
        { className: 'ag-side' },
        h('div', { className: 'ag-side-head' }, tr('detail.wires')),
        h(
          'div',
          { className: 'ag-scroll' },
          h('div', { className: 'ag-h' }, shortId(component.id)),
          h('div', { className: 'ag-mono' }, component.name || component.id),
          h(
            'div',
            { style: { marginTop: 6 } },
            h('div', { className: 'ag-kv' }, h('span', null, tr('kind.modules')), h('span', null, tr(`kind.${kindOf(component)}`))),
            h('div', { className: 'ag-kv' }, h('span', null, tr('detail.files')), h('span', null, `${component.files ?? 0}${component.vendorFiles ? ` (vendor ${component.vendorFiles})` : ''}`)),
          ),
          (() => {
            const status = (data.componentStatus || []).find((entry) => entry.id === component.id)
            if (!status) return null
            return h(
              'div',
              { className: 'ag-section' },
              `${tr('detail.status')} · ${tr(`status.${status.state === 'orphan' ? 'attention' : status.state === 'unused-dep' ? 'review' : 'healthy'}`)}`,
              status.note ? h('div', { className: 'ag-mono', style: { marginTop: 4 } }, status.note) : null,
            )
          })(),
          h('div', { className: 'ag-section' }, tr('detail.importedBy')),
          h('div', null, ...((component.importedBy || []).length ? component.importedBy.map((dep) => h('button', { className: 'ag-tag', key: dep, onClick: () => onSelect(dep.replace(/\(\d+\)$/, '')) }, dep)) : [h('span', { className: 'ag-tag' }, tr('detail.none'))])),
          h('div', { className: 'ag-section' }, tr('detail.deps')),
          h('div', null, ...((component.imports || []).length ? component.imports.map((dep) => h('span', { className: 'ag-tag', key: dep }, dep)) : [h('span', { className: 'ag-tag' }, tr('detail.none'))])),
          h('div', { className: 'ag-section' }, `${tr('detail.wires')} · ${tr('detail.deps')} ${outbound.length}`),
          ...outbound.map((wire) => row(wire, 'out')),
          h('div', { className: 'ag-section' }, `${tr('detail.wires')} · ${tr('detail.importedBy')} ${inbound.length}`),
          ...inbound.map((wire) => row(wire, 'in')),
        ),
      )
    }

    function Page() {
      const [repo, setRepo] = useState('')
      const [data, setData] = useState(null)
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState('')
      const [selected, setSelected] = useState(null)
      const [filter, setFilter] = useState('')
      const [recent, setRecent] = useState([])

      const refreshRecent = useCallback(async () => {
        try {
          const state = await apiGet('state')
          if (Array.isArray(state.recent)) setRecent(state.recent)
        } catch {
          /* recent list is a convenience: never fail the panel over it */
        }
      }, [])

      const runScan = useCallback(async (target, force) => {
        const path = (target ?? '').trim()
        if (!path) return
        setBusy(true)
        setError('')
        try {
          const body = force
            ? await apiPost('repo', { repo: path })
            : await apiGet(`scan?repo=${encodeURIComponent(path)}`)
          setData(body)
          if (force) refreshRecent()
        } catch (caught) {
          setError(tr('error.prefix') + (caught?.message || String(caught)))
        } finally {
          setBusy(false)
        }
      }, [refreshRecent])

      const scan = useCallback((force) => runScan(repo, force), [repo, runScan])

      useEffect(() => {
        let alive = true
        ;(async () => {
          try {
            const state = await apiGet('state')
            if (!alive) return
            const next = state.activeRepo || ''
            setRepo(next)
            if (Array.isArray(state.recent)) setRecent(state.recent)
            if (next) {
              setBusy(true)
              const body = await apiGet(`scan?repo=${encodeURIComponent(next)}`)
              if (alive) setData(body)
            }
          } catch (caught) {
            if (alive) setError(tr('error.prefix') + (caught?.message || String(caught)))
          } finally {
            if (alive) setBusy(false)
          }
        })()
        return () => {
          alive = false
        }
      }, [])

      const exportReport = async () => {
        if (!repo.trim()) return
        setBusy(true)
        setError('')
        try {
          const response = await fetch(`${API}/report?repo=${encodeURIComponent(repo.trim())}`, {
            headers: { accept: 'text/markdown' },
            credentials: 'same-origin',
          })
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          const text = await response.text()
          const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' })
          const url = URL.createObjectURL(blob)
          const anchor = document.createElement('a')
          anchor.href = url
          anchor.download = `archgraph-${repo.trim().split('/').filter(Boolean).pop() || 'report'}.md`
          document.body.appendChild(anchor)
          anchor.click()
          anchor.remove()
          setTimeout(() => URL.revokeObjectURL(url), 1000)
        } catch (caught) {
          setError(tr('error.prefix') + (caught?.message || String(caught)))
        } finally {
          setBusy(false)
        }
      }

      const openRepo = async () => {
        if (!repo.trim()) return
        setBusy(true)
        setError('')
        try {
          const body = await apiPost('repo', { repo: repo.trim() })
          setData(body)
          refreshRecent()
        } catch (caught) {
          setError(tr('error.prefix') + (caught?.message || String(caught)))
        } finally {
          setBusy(false)
        }
      }

      return h(
        'div',
        { className: 'ag-page' },
        h(Toolbar, { repo, setRepo, onScan: () => scan(true), busy, onSwitch: openRepo, onReport: exportReport }),
        error ? h('div', { className: 'ag-error' }, error) : null,
        recent.length
          ? h(
              'div',
              { className: 'ag-recent' },
              h('span', { className: 'ag-recent-label' }, tr('recent.title')),
              ...recent.map((path) =>
                h(
                  'button',
                  {
                    key: path,
                    type: 'button',
                    className: `ag-recent-chip${path === repo ? ' is-current' : ''}`,
                    title: path,
                    onClick: () => {
                      setRepo(path)
                      runScan(path, true)
                    },
                  },
                  path.split('/').filter(Boolean).slice(-2).join('/'),
                ),
              ),
            )
          : null,
        h(Chips, { data, busy }),
        data
          ? h(
              'div',
              { className: 'ag-filterbar' },
              h('input', {
                className: 'ag-input',
                value: filter,
                placeholder: tr('filter.placeholder'),
                onChange: (event) => setFilter(event.target.value),
              }),
              filter
                ? h('button', { className: 'ag-recent-chip', type: 'button', onClick: () => setFilter('') }, tr('filter.clear'))
                : null,
            )
          : null,
        data
          ? h(
              'div',
              { className: 'ag-body' },
              h(Diagram, { data, selected, onSelect: setSelected, filter }),
              h(Detail, { data, selected, onSelect: setSelected }),
            )
          : h(
              'div',
              { className: 'ag-body' },
              h(
                'div',
                { className: 'ag-empty' },
                h('h2', null, tr('empty.title')),
                h('p', null, tr('empty.body')),
              ),
            ),
      )
    }

    /* --------------------------------------------------------------- plugin */

    function apply(ctx) {
      if (ctx.locale && typeof ctx.locale.register === 'function') {
        try {
          ctx.locale.register(NS, { zh, en })
        } catch {
          /* a repeated apply keeps the first dictionary */
        }
      }

      locale = detectZh() ? zh : en

      if (typeof document !== 'undefined') {
        const style = document.createElement('style')
        style.dataset.dshArchgraph = ''
        style.textContent = CSS
        document.head.appendChild(style)
        ctx.effect(() => () => {
          if (style.parentNode) style.parentNode.removeChild(style)
        }, 'archgraph: styles')
      }

      const PanelIcon = ({ size = 18, active }) =>
        h(
          'span',
          { style: { color: active ? 'var(--dsw-alias-brand-primary)' : 'inherit', display: 'inline-flex' } },
          h(Icon, { size }),
        )

      const disposers = []
      disposers.push(
        ctx.slots.inject('sidebar.panellist', () =>
          ctx.slots.register(
            { name: 'sidebar.panellist', id: PANEL_ID, order: 34, label: () => tr('entry.label') },
            PanelIcon,
          ),
        ),
      )
      disposers.push(
        ctx.slots.inject('main', () =>
          ctx.slots.register({ name: 'main', key: PANEL_ID, children: {} }, Page),
        ),
      )
      ctx.effect(() => () => {
        for (const dispose of disposers) {
          try {
            if (typeof dispose === 'function') dispose()
          } catch {
            /* the slot owner may already be gone */
          }
        }
      }, 'archgraph: panel')
    }

    exports.inject = ['slots', 'locale']
    exports.apply = apply
    return module.exports
  },
})
