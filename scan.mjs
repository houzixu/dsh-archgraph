#!/usr/bin/env node
/**
 * archgraph v0.3 — derive a repo's architecture and the wiring between its
 * parts from the code itself, then judge whether each wire is connected.
 *
 * Model
 *  - components: workspace packages/apps/modules (package.json or index.html)
 *  - import wires: static imports between components
 *  - artifact wires: contract types (TYPE + OWNER_OF_TYPE) flowing between
 *    stage handlers through requireLatest()/write()
 *  - http wires: endpoints the server defines vs endpoints the web app calls
 *
 * Wire states
 *  connected     consumer passes the artifact into a real call
 *  gated         consumer uses it only as a precondition (approval gate)
 *  routed        consumer re-writes it (mutation endpoint)
 *  consumer      read-only consumer (report/export)
 *  broken        read but dropped before any use
 *  missing       read a type nobody produces
 *  unproduced    contract type with no writer
 *
 * usage: node scan.mjs <repo> [--json] [--markdown <file>]  |  import { scanRepo }
 */
import fs from 'node:fs'
import path from 'node:path'

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.data', 'coverage', '.next', 'out', '.cache'])
const TEST_DIR_RE = /(^|\/)(tests?|__tests__|spec)(\/|$)/

/* ---------------------------------------------------------------- report */
// One Markdown report per scan: the same text the panel exports and the CLI writes.
export function reportMarkdown(result) {
  const lines = [`# 架构接线报告 · ${path.basename(result.repo)}`, '', `生成于 ${result.generatedAt}`, '', '## 结论', ...result.verdict.map((v) => `- ${v}`), '']
  lines.push('## 项目状态', '')
  lines.push(`- 判定：${{
    healthy: '健康（没有断路，没有无端点的调用）',
    review: '基本接通，但有需要人看一眼的地方（孤立组件或无调用方的端点）',
    attention: '需要处理：存在断路、无人生产、或调了却不存在的端点',
    empty: '空（这个目录里没有可识别的组件）',
    unsupported: '读不了：这个仓库没有 JS/TS 源码，本插件只解析 JS/TS',
  }[result.project.status]}`)
  if (result.project.languages) {
    lines.push(`- 发现的源码：${result.project.languages.map(([language, count]) => `${language} ${count} 个文件`).join('、')}`)
  }
  const judged = result.project.wires.total - result.project.wires.runtimeOwned
  lines.push(judged
    ? `- 产物接线：${result.project.wires.ok}/${judged} 条已接（${result.project.wires.health}%）${result.project.wires.runtimeOwned ? `，另有 ${result.project.wires.runtimeOwned} 条由运行时写入` : ''}`
    : '- 产物接线：这个仓库没有可识别的契约表，只有 import 与 HTTP 两层')
  lines.push(`- HTTP：${result.project.http.endpoints} 个端点，${result.project.http.called} 个有调用方，${result.project.http.unused} 个无调用方，${result.project.http.missing} 个调用没有端点`)
  if (result.project.orphans.length) lines.push(`- 孤立组件：${result.project.orphans.join('、')}`)
  lines.push('')
  lines.push('## 组件', '', '| 组件 | 类型 | 文件 | vendor | 被依赖 | 依赖 |', '|---|---|---|---|---|---|')
  for (const c of result.components) lines.push(`| ${c.id} | ${c.kind} | ${c.files} | ${c.vendorFiles} | ${c.importedBy.join('<br>') || '—'} | ${c.imports.join('<br>') || '—'} |`)
  lines.push('', '## 产物接线', '', '| 状态 | 产物 | 上游 | 下游 | 位置 | 说明 | 下一步 |', '|---|---|---|---|---|---|---|')
  const where = (w) => {
    const read = w.at ? `${w.at.file}:${w.at.line}` : null
    const write = w.writeAt ? `${w.writeAt.file}:${w.writeAt.line}` : null
    return [read, write ? `写 ${write}` : null].filter(Boolean).join('<br>') || '—'
  }
  for (const w of result.wires) lines.push(`| ${w.state} | ${w.type} | ${w.from ?? '—'} | ${w.to ?? '—'} | ${where(w)} | ${w.reason} | ${w.advice ?? '—'} |`)
  if ((result.httpWire || []).length) {
    lines.push('', '## HTTP', '', '| 端点 | 状态 | 调用方 |', '|---|---|---|')
    for (const h of result.httpWire) lines.push(`| ${h.label ?? h.route} | ${h.state} | ${(h.callers ?? []).join(', ')} |`)
  }
  if (result.declaredUnused.length) {
    lines.push('', '## 声明但未 import', '', '| 声明方 | 目标 | 类型 |', '|---|---|---|')
    for (const d of result.declaredUnused) lines.push(`| ${d.from} | ${d.to} | ${d.kind} |`)
  }
  return lines.join('\n') + '\n'
}

export function scanRepo(repoPath) {
const repo = path.resolve(repoPath)
const read = (p) => fs.readFileSync(p, 'utf8')
const exists = (p) => fs.existsSync(p)
const readJson = (p) => JSON.parse(read(p))

/* ------------------------------------------------------------------ files */
const LANGUAGE_OF_EXT = {
  py: 'Python', go: 'Go', rs: 'Rust', java: 'Java', kt: 'Kotlin', rb: 'Ruby',
  php: 'PHP', cs: 'C#', swift: 'Swift', c: 'C', cc: 'C++', cpp: 'C++', h: 'C',
}

function walk(dir, files = [], seen = null) {
  const counts = seen ?? { js: 0, other: {} }
  let entries
  try { entries = fs.readdirSync(dir, { withFileTypes: true }) } catch { return { files, counts } }
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      // Dot directories hold tool state (.agents, .turbo, .idea), not source.
      if (SKIP_DIRS.has(entry.name) || entry.name.startsWith('.')) continue
      walk(full, files, counts)
    } else if (/\.(mjs|cjs|js|jsx|ts|tsx|vue|svelte)$/.test(entry.name)) {
      // Checked-in bundles can be tens of megabytes; they never carry wiring.
      try { if (fs.statSync(full).size > 1_500_000) continue } catch { continue }
      counts.js += 1
      files.push(full)
    } else {
      const ext = entry.name.split('.').pop().toLowerCase()
      const language = LANGUAGE_OF_EXT[ext]
      if (language) counts.other[language] = (counts.other[language] ?? 0) + 1
    }
  }
  return { files, counts }
}

/* ------------------------------------------------------------- components */
const rootPkg = exists(path.join(repo, 'package.json')) ? readJson(path.join(repo, 'package.json')) : {}

// Workspace membership is declared in different files depending on the tool:
// package.json workspaces (npm/yarn/bun), pnpm-workspace.yaml, lerna.json, rush.json.
function stripJsonComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
}
function readWorkspaceGlobs() {
  const fromPkg = Array.isArray(rootPkg.workspaces) ? rootPkg.workspaces : rootPkg.workspaces?.packages ?? []
  if (fromPkg.length) return { globs: fromPkg, source: 'package.json' }

  const pnpmFile = path.join(repo, 'pnpm-workspace.yaml')
  if (exists(pnpmFile)) {
    const globs = []
    let inPackages = false
    for (const raw of read(pnpmFile).split('\n')) {
      const line = raw.replace(/#.*$/, '').trimEnd()
      if (/^packages\s*:/.test(line)) { inPackages = true; continue }
      if (!inPackages) continue
      const match = /^\s*-\s*['"]?([^'"\s]+)['"]?\s*$/.exec(line)
      if (match) globs.push(match[1])
      else if (/^\S/.test(line)) inPackages = false
    }
    if (globs.length) return { globs, source: 'pnpm-workspace.yaml' }
  }

  const lernaFile = path.join(repo, 'lerna.json')
  if (exists(lernaFile)) {
    try {
      const lerna = JSON.parse(stripJsonComments(read(lernaFile)))
      if (Array.isArray(lerna.packages) && lerna.packages.length) return { globs: lerna.packages, source: 'lerna.json' }
    } catch { /* malformed lerna.json falls through */ }
  }

  const rushFile = path.join(repo, 'rush.json')
  if (exists(rushFile)) {
    try {
      const rush = JSON.parse(stripJsonComments(read(rushFile)))
      const folders = (rush.projects || []).map((project) => project?.projectFolder).filter(Boolean)
      if (folders.length) return { globs: folders, source: 'rush.json' }
    } catch { /* malformed rush.json falls through */ }
  }

  return { globs: [], source: null }
}
const { globs, source: workspaceSource } = readWorkspaceGlobs()

function expandGlob(pattern) {
  const parts = pattern.split('/').filter(Boolean)
  let dirs = [repo]
  for (const part of parts) {
    const next = []
    for (const dir of dirs) {
      if (part === '*') {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          if (entry.isDirectory() && !SKIP_DIRS.has(entry.name) && !entry.name.startsWith('.')) next.push(path.join(dir, entry.name))
        }
      } else {
        const candidate = path.join(dir, part)
        if (exists(candidate)) next.push(candidate)
      }
    }
    dirs = next
  }
  return dirs
}

function discoverGeneric() {
  // Fallback for repos without a workspaces declaration: any directory that
  // carries a package.json, or a plain static app (index.html) at shallow depth.
  const found = []
  const limit = 4
  const walkDirs = (dir, depth) => {
    if (depth > limit) return
    let entries
    try { entries = fs.readdirSync(dir, { withFileTypes: true }) } catch { return }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue
      if (SKIP_DIRS.has(entry.name) || entry.name.startsWith('.') || entry.name === 'vendor' || entry.name === 'third_party') continue
      const full = path.join(dir, entry.name)
      const pkgFile = path.join(full, 'package.json')
      const hasPkg = exists(pkgFile)
      const hasHtml = exists(path.join(full, 'index.html'))
      if (hasPkg || (hasHtml && depth >= 1)) found.push(full)
      // A package boundary stops descent: nested packages are their own units.
      if (!hasPkg) walkDirs(full, depth + 1)
    }
  }
  walkDirs(repo, 0)

  if (!found.length && exists(path.join(repo, 'package.json'))) {
    found.push(repo)
  }

  const roots = found
  return roots.map((dir) => {
    const pkgFile = path.join(dir, 'package.json')
    let pkg = {}
    try { if (exists(pkgFile)) pkg = readJson(pkgFile) } catch { pkg = {} }
    const rel = path.relative(repo, dir) || '.'
    const segment = rel.split(path.sep)[0]
    const hasHtml = exists(path.join(dir, 'index.html'))
    const depth = rel === '.' ? 0 : rel.split(path.sep).length
    const looksApp = (hasHtml && depth === 1) || typeof pkg.scripts?.start === 'string' || Array.isArray(pkg.bin) ||
      /^(apps?|web|client|frontend|server|services?|gateway|api)$/i.test(segment)
    const kind = ['apps', 'modules', 'packages'].includes(segment)
      ? segment
      : looksApp ? 'apps' : 'packages'
    const entryField = typeof pkg.exports === 'string' ? pkg.exports : pkg.exports?.['.']?.import ?? pkg.exports?.['.'] ?? pkg.main
    return {
      id: rel,
      name: pkg.name ?? path.basename(dir),
      kind,
      dir,
      entry: typeof entryField === 'string' ? path.join(dir, entryField) : hasHtml ? path.join(dir, 'index.html') : null,
      deps: Object.keys({ ...(pkg.dependencies ?? {}), ...(pkg.peerDependencies ?? {}) }),
      devDeps: Object.keys(pkg.devDependencies ?? {}),
    }
  })
}

const components = []
for (const glob of globs) {
  for (const dir of expandGlob(glob)) {
    const pkgFile = path.join(dir, 'package.json')
    const hasPkg = exists(pkgFile)
    const hasHtml = exists(path.join(dir, 'index.html'))
    if (!hasPkg && !hasHtml) continue
    let pkg = {}
    try { if (hasPkg) pkg = readJson(pkgFile) } catch { pkg = {} }
    const kind = path.relative(repo, dir).split(path.sep)[0]
    const entryField = typeof pkg.exports === 'string' ? pkg.exports : pkg.exports?.['.']?.import ?? pkg.exports?.['.'] ?? pkg.main
    components.push({
      id: path.relative(repo, dir),
      name: pkg.name ?? path.basename(dir),
      kind,
      dir,
      entry: typeof entryField === 'string' ? path.join(dir, entryField) : hasHtml ? path.join(dir, 'index.html') : null,
      deps: Object.keys({ ...(pkg.dependencies ?? {}), ...(pkg.peerDependencies ?? {}) }),
      devDeps: Object.keys(pkg.devDependencies ?? {}),
    })
  }
}
if (components.length < 2) {
  components.length = 0
  components.push(...discoverGeneric())
}
const byName = new Map(components.map((c) => [c.name, c]))
const byDir = components.slice().sort((a, b) => b.dir.length - a.dir.length)

/* ------------------------------------------------------------ import wires */
const IMPORT_RE = /(?:^|\n)\s*import\s+([\s\S]*?)\s+from\s*['"]([^'"]+)['"]|(?:import|require)\s*\(\s*['"]([^'"]+)['"]\s*\)|\bexport\s+([\s\S]*?)\s+from\s*['"]([^'"]+)['"]|(?:^|\n)\s*import\s*['"]([^'"]+)['"]/g
const edges = new Map()
const compFiles = new Map(components.map((c) => [c.id, []]))
const vendorByComp = new Map(components.map((c) => [c.id, []]))

for (const comp of components) {
  for (const file of walk(comp.dir).files) {
    if (TEST_DIR_RE.test(path.relative(repo, file))) continue
    compFiles.get(comp.id).push(file)
    if (file.split(path.sep).includes('vendor')) vendorByComp.get(comp.id).push(file)
    let source
    try { source = read(file) } catch { continue }
    for (const match of source.matchAll(IMPORT_RE)) {
      const clause = match[1] ?? match[4] ?? ''
      const spec = match[2] ?? match[3] ?? match[5] ?? match[6]
      if (!spec || spec.startsWith('node:')) continue
      let target = null
      if (spec.startsWith('.')) {
        const resolved = path.resolve(path.dirname(file), spec)
        target = byDir.find((c) => resolved.startsWith(c.dir + path.sep) || resolved === c.dir) ?? null
      } else {
        const name = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]
        target = byName.get(name) ?? byName.get(spec) ?? null
      }
      if (!target || target === comp) continue
      const key = `${comp.id}→${target.id}`
      if (!edges.has(key)) edges.set(key, { from: comp.id, to: target.id, count: 0, files: new Set(), symbols: new Set() })
      const edge = edges.get(key)
      edge.count += 1
      edge.files.add(path.relative(repo, file))
      for (const symbol of clause.matchAll(/[{,]\s*([A-Za-z_$][\w$]*)/g)) edge.symbols.add(symbol[1])
      for (const symbol of clause.matchAll(/^\s*([A-Za-z_$][\w$]*)\s*(?:,|$)/gm)) edge.symbols.add(symbol[1])
    }
  }
}

const declaredUnused = []
for (const comp of components) {
  for (const [list, kind] of [[comp.deps, '运行时依赖从未被 import'], [comp.devDeps, 'devDependency 从未被 import']]) {
    for (const dep of list) {
      const target = byName.get(dep)
      if (target && !edges.has(`${comp.id}→${target.id}`)) declaredUnused.push({ from: comp.id, to: target.id, kind })
    }
  }
}

/* --------------------------------------------------------- source helpers */
function skipNoise(source, i) {
  const ch = source[i]
  if (ch === '"' || ch === "'" || ch === '`') {
    let j = i + 1
    while (j < source.length && source[j] !== ch) {
      if (source[j] === '\\') j += 1
      j += 1
    }
    return j + 1
  }
  if (ch === '/' && source[i + 1] === '/') {
    const end = source.indexOf('\n', i)
    return end === -1 ? source.length : end
  }
  if (ch === '/' && source[i + 1] === '*') {
    const end = source.indexOf('*/', i + 2)
    return end === -1 ? source.length : end + 2
  }
  return -1
}

function balanced(source, from, open = '{', close = '}') {
  let depth = 0
  for (let j = from; j < source.length; j += 1) {
    const skipped = skipNoise(source, j)
    if (skipped !== -1) { j = skipped - 1; continue }
    if (source[j] === open) depth += 1
    else if (source[j] === close) {
      depth -= 1
      if (depth === 0) return j
    }
  }
  return -1
}

function functions(source) {
  const out = []
  const re = /^(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/gm
  for (const match of source.matchAll(re)) {
    const paren = source.indexOf(')', match.index)
    const brace = source.indexOf('{', paren)
    if (brace === -1) continue
    const end = balanced(source, brace)
    if (end === -1) continue
    out.push({ name: match[1], line: source.slice(0, match.index).split('\n').length, body: source.slice(brace, end + 1) })
  }
  return out
}

function splitTopLevel(text) {
  const parts = []
  let depth = 0
  let current = ''
  for (let i = 0; i < text.length; i += 1) {
    const skipped = skipNoise(text, i)
    if (skipped !== -1) { current += text.slice(i, skipped); i = skipped - 1; continue }
    const ch = text[i]
    if ('([{'.includes(ch)) depth += 1
    if (')]}'.includes(ch)) depth -= 1
    if (ch === ',' && depth === 0) { parts.push(current.trim()); current = ''; continue }
    current += ch
  }
  if (current.trim()) parts.push(current.trim())
  return parts
}

/* ------------------------------------------------------------- artifacts */
function parseContracts() {
  for (const comp of components) {
    const file = ['index.mjs', 'index.js', 'index.ts'].map((f) => path.join(comp.dir, f)).find(exists)
    if (!file) continue
    const source = read(file)
    const typeBlock = /TYPE\s*=\s*Object\.freeze\(\{([\s\S]*?)\}\)/m.exec(source)
    if (!typeBlock) continue
    const types = [...typeBlock[1].matchAll(/([A-Za-z_$][\w$]*)\s*:\s*['"]([^'"]+)['"]/g)].map((m) => ({ key: m[1], value: m[2] }))
    const ownerBlock = /OWNER_OF_TYPE\s*=\s*Object\.freeze\(\{([\s\S]*?)\}\)/m.exec(source)
    const owners = {}
    if (ownerBlock) for (const m of ownerBlock[1].matchAll(/\[\s*TYPE\.([A-Za-z_$][\w$]*)\s*\]\s*:\s*['"]([^'"]+)['"]/g)) owners[m[1]] = m[2]
    return { file: path.relative(repo, file), types, owners }
  }
  return null
}

function findOrchestrator() {
  const startCmd = rootPkg.scripts?.start ?? ''
  const fromScript = /node\s+([^\s]+\.m?js)/.exec(startCmd)?.[1]
  if (fromScript && exists(path.join(repo, fromScript))) return path.join(repo, fromScript)
  let best = null
  for (const comp of components.filter((c) => c.kind === 'apps')) {
    const entry = comp.entry && exists(comp.entry) && comp.entry.endsWith('.mjs') ? comp.entry : null
    if (!entry) continue
    const count = [...edges.values()].filter((e) => e.from === comp.id && e.to.startsWith('modules/')).length
    if (!best || count > best.count) best = { entry, count }
  }
  return best?.entry ?? null
}

const contracts = parseContracts()
const orchestratorFile = findOrchestrator()
const readsType = (body) => {
  const out = []
  for (const m of body.matchAll(/(?:requireLatest|latest)\(\s*[\w$.]+\s*,\s*(?:TYPE\.([A-Za-z_$][\w$]*)|['"]([^'"]+)['"])/g)) {
    const raw = m[1] ?? m[2]
    out.push(contracts.types.find((t) => t.key === raw)?.value ?? raw)
  }
  return [...new Set(out)]
}
const writesType = (body) => {
  const out = []
  for (const m of body.matchAll(/type:\s*(?:TYPE\.([A-Za-z_$][\w$]*)|['"]([^'"]+)['"])/g)) {
    const raw = m[1] ?? m[2]
    out.push(contracts.types.find((t) => t.key === raw)?.value ?? raw)
  }
  return [...new Set(out)]
}

// What a human should change next, phrased for the failing state only.
function adviceFor(state, type, reader, writer, contracts) {
  const at = reader.at ? `${reader.at.file}:${reader.at.line}` : '它之前'
  if (state === 'missing') {
    return `在 ${reader.name} 之前补一次写入 ${type}（读取点在 ${at}），或者去掉这次读取`
  }
  if (state === 'broken') {
    return `${reader.name} 在 ${reader.at ? `${reader.at.file}:${reader.at.line}` : '这里'} 读了 ${type} 却没有传给下游：把读取结果交给下一个阶段`
  }
  if (state === 'unproduced') {
    return `要么补一个写入 ${type} 的阶段，要么把它从契约表里删掉（${contracts.file}）`
  }
  return null
}

let wires = []
let handlers = []
let httpWire = []

if (orchestratorFile && contracts) {
  const source = read(orchestratorFile)
  const orchComp = byDir.find((c) => orchestratorFile.startsWith(c.dir + path.sep)) ?? null
  const importedSymbols = new Map()
  for (const e of edges.values()) if (e.from === orchComp?.id) importedSymbols.set(e.to, [...e.symbols])
  // Which component owns a symbol the orchestrator imported?
  const moduleOfSymbol = (symbol) => {
    if (!symbol) return null
    for (const [compId, symbols] of importedSymbols) {
      if (compId === orchComp?.id) continue
      if (symbols.includes(symbol)) return compId
    }
    return null
  }
  // Which stage module does a handler actually drive? Count invocations, not
  // mentions, so a handler that merely passes TYPE.* around does not get
  // attributed to the contracts package.
  const invoked = (body, symbols) =>
    symbols.filter((symbol) => new RegExp(`(?<![\\w$.])${symbol}\\s*\\(`).test(body))
  const moduleOfCall = (body) => {
    let best = null
    for (const [compId, symbols] of importedSymbols) {
      if (compId === orchComp?.id || compId.startsWith('packages/')) continue
      const hits = invoked(body, symbols).length
      if (hits && (!best || hits > best.hits)) best = { compId, hits }
    }
    return best?.compId ?? null
  }
  const orchRel = path.relative(repo, orchestratorFile)
  handlers = functions(source).map((fn) => ({ name: fn.name, line: fn.line, at: { file: orchRel, line: fn.line }, body: fn.body, reads: readsType(fn.body), writes: writesType(fn.body), module: moduleOfCall(fn.body) }))
  const writerOf = new Map()
  for (const h of handlers) for (const t of h.writes) if (!writerOf.has(t)) writerOf.set(t, h)

  const callSites = (body) => {
    const out = []
    for (const m of body.matchAll(/\b([A-Za-z_$][\w$]*)\s*\(/g)) {
      const open = m.index + m[0].length - 1
      const close = balanced(body, open, '(', ')')
      if (close === -1) continue
      out.push({ fn: m[1], args: splitTopLevel(body.slice(open + 1, close)) })
    }
    return out
  }
  // Logging and collection helpers are not downstream consumers: a body that
  // only logs an artifact has not wired it anywhere.
  const NOT_CONSUMERS = new Set(['if', 'while', 'for', 'switch', 'catch', 'return', 'json', 'write', 'latest', 'requireLatest', 'refusal', 'String', 'Number', 'Boolean', 'assert', 'console', 'push', 'log', 'warn', 'error', 'info', 'debug', 'trace', 'keys', 'values', 'entries', 'stringify', 'includes', 'map', 'filter', 'reduce', 'slice', 'join', 'toFixed'])

  for (const reader of handlers) {
    for (const type of reader.reads) {
      const writer = writerOf.get(type) ?? null
      // The type can be given as a literal or as TYPE.KEY; build a matcher for both.
      const keyOf = contracts.types.find((t) => t.value === type)?.key
      const typeArg = keyOf ? `(?:'${type}'|"${type}"|TYPE\\.${keyOf})` : `(?:'${type}'|"${type}")`
      const assign = new RegExp(`(?:const|let)\\s+([A-Za-z_$][\\w$]*)\\s*=\\s*await\\s+(?:requireLatest|latest)\\([^)]*${typeArg}`).exec(reader.body)
      const inline = new RegExp(`\\w+\\([^()]*await\\s+(?:requireLatest|latest)\\([^)]*${typeArg}`).test(reader.body)
      let state = 'broken'
      let via = null
      let reason = `读取 ${type} 后没有使用`
      if (!writer) {
        state = 'missing'
        reason = `${reader.name} 读取 ${type}，但没有任何阶段写入`
      } else if (inline) {
        state = 'connected'
        reason = `读取 ${type} 后在同一表达式里交给下游`
      } else if (assign) {
        const variable = assign[1]
        const gate = new RegExp(`(!\\s*${variable}\\b|${variable}\\s*\\.\\s*(decision|status|approved)\\b)`).test(reader.body)
        const calls = callSites(reader.body).filter((c) => !NOT_CONSUMERS.has(c.fn) && c.fn !== variable)
        const hit = calls.find((c) => c.args.some((arg) => arg === variable || new RegExp(`(^|[^\\w$.])${variable}(?![\\w$])`).test(arg.replace(/'[^']*'|"[^"]*"|`[^`]*`/g, "''"))))
        const rewritten = new RegExp(`value\\s*:\\s*${variable}\\b`).test(reader.body)
        if (hit) { state = 'connected'; via = hit.fn; reason = `读取 ${type} 并传给 ${hit.fn}(…)` }
        else if (gate) { state = 'gated'; reason = `读取 ${type} 作为前置门禁` }
        else if (rewritten || reader.writes.includes(type)) { state = 'routed'; reason = `读取 ${type} 后重写该类型` }
        else if (reader.writes.length === 0) { state = 'consumer'; reason = `读取 ${type} 仅用于输出` }
        else if (new RegExp(`\\b${variable}\\b`).test(reader.body.split(assign[0]).slice(1).join(''))) { state = 'derived'; reason = `读取 ${type} 后用于派生输入` }
      } else if (reader.writes.includes(type)) {
        state = 'routed'
        reason = `读取 ${type} 后重写该类型`
      }
      wires.push({
        type,
        from: writer?.name ?? null,
        to: reader.name,
        line: reader.line,
        state,
        consumer: via,
        reason,
        fromModule: writer?.module ?? orchComp?.id ?? null,
        toModule: moduleOfSymbol(via) ?? reader.module ?? orchComp?.id ?? null,
        // Where to look when this wire is wrong: the read site, and the stage
        // that should have produced the artifact.
        at: reader.at ?? null,
        writeAt: writer?.at ?? null,
        advice: adviceFor(state, type, reader, writer, contracts),
      })
    }
  }

  const reported = new Set(wires.map((w) => w.type))
  for (const t of contracts.types) {
    if (writerOf.has(t.value)) continue
    // A reader already reported this type as missing; do not count it twice.
    if (reported.has(t.value)) continue
    const owner = contracts.owners[t.key]
    wires.push({
      type: t.value,
      from: null,
      to: null,
      line: 0,
      state: owner ? 'runtime-owned' : 'unproduced',
      consumer: null,
      reason: owner ? `由 ${owner} 在运行时写入` : `契约声明了 ${t.value}，但没有阶段写入`,
      advice: owner
        ? `确认 ${owner} 在运行时真的会写 ${t.value}；静态分析看不到这一步`
        : `要么补一个写入 ${t.value} 的阶段，要么把它从契约表里删掉（${contracts.file}）`,
    })
  }

}

/* ---------------------------------------------------------------- http */
// Server routes are collected from every file that looks like a server, not
// just the orchestrator: express/fastify/koa registration, hand-rolled
// pathname comparisons, and `segments[0] === 'x'` routers all count.
const SERVER_HINT = /(createServer|express\(|fastify\(|new Koa\(|\.listen\(|router\(|app\.(get|post|put|patch|delete)\()/
const normPath = (value) => {
  let out = String(value || '').trim()
  if (/^https?:\/\//.test(out)) {
    try { out = new URL(out).pathname } catch { /* keep as-is */ }
  }
  out = out.replace(/\$\{[^}]*\}/g, ':param').replace(/[?#].*$/, '').replace(/\{[^}]*\}/g, ':param')
  if (!out.startsWith('/')) out = `/${out}`
  return out.replace(/\/+$/, '') || '/'
}
const pathSegments = (p) => p.split('/').filter(Boolean)
const routeMatches = (route, call) => {
  if (route === call) return true
  if (route === '/') return true
  if (call.endsWith(route)) return true
  if (call.startsWith(`${route}/`)) return true
  const a = pathSegments(route)
  const b = pathSegments(call)
  if (a.length !== b.length) return false
  return a.every((seg, i) => seg.startsWith(':') || seg === b[i])
}

const serverRoutes = []
const webCalls = []
for (const comp of components) {
  for (const file of compFiles.get(comp.id)) {
    const rel = path.relative(repo, file)
    if (TEST_DIR_RE.test(rel)) continue
    // Third-party servers and clients are real code but not this project's wiring.
    if (/(^|\/)(vendor|node_modules|dist|build)\//.test(rel)) continue
    let source
    try { source = read(file) } catch { continue }
    if (SERVER_HINT.test(source)) {
      const pushRoute = (rawPath, method, prefix = false) => {
        const routePath = normPath(rawPath)
        if (routePath === '/') return
        const isAsset = /\.(?:js|mjs|cjs|css|map|png|jpe?g|gif|svg|ico|woff2?|ttf|html?)$/i.test(routePath)
        if (isAsset && !routePath.startsWith('/api')) return
        serverRoutes.push({ method, path: routePath, component: comp.id, file: rel, prefix })
      }
      for (const m of source.matchAll(/\b(?:app|router|server|route|api|fastify|koa|http)\s*\.\s*(get|post|put|patch|delete|all)\(\s*['"`](\/[^'"`]*)['"`]/g)) {
        pushRoute(m[2], m[1].toUpperCase())
      }
      for (const m of source.matchAll(/(?:pathname|segments\[0\]|url)\s*===\s*['"]([^'"]+)['"]/g)) {
        pushRoute(m[1], 'ANY')
      }
      for (const m of source.matchAll(/(?:pathname|url)\s*\.startsWith\(\s*['"]([^'"]+)['"]/g)) {
        pushRoute(m[1], 'ANY', true)
      }
      for (const m of source.matchAll(/endsWith\(\s*['"](\/[^'"]+)['"]\s*\)/g)) {
        pushRoute(m[1], 'ANY')
      }
    }
    for (const m of source.matchAll(/fetch\(\s*(['"`])(\/[^'"`$]*)\1/g)) {
      webCalls.push({ component: comp.id, method: 'GET', path: normPath(m[2]), file: rel })
    }
    for (const m of source.matchAll(/axios\.(get|post|put|patch|delete)\(\s*(['"`])(\/[^'"`$]*)\2/g)) {
      webCalls.push({ component: comp.id, method: m[1].toUpperCase(), path: normPath(m[3]), file: rel })
    }
    // fetch(`${base}/path`) helpers: remember the prefix, then read their call sites.
    const fnRe = /(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{/g
    for (const m of source.matchAll(fnRe)) {
      const open = m.index + m[0].length - 1
      const close = balanced(source, open)
      if (close === -1) continue
      const body = source.slice(open, close + 1)
      const prefix = /fetch\(\s*`([^`${]*)\$\{/.exec(body)?.[1]
      if (!prefix) continue
      const helper = m[1]
      for (const call of source.matchAll(new RegExp(`\\b${helper}\\(\\s*['"\`]([^'"\`]+)`, 'g'))) {
        webCalls.push({ component: comp.id, method: 'GET', path: normPath(`${prefix}${call[1]}`), file: rel, via: helper })
      }
    }
  }
}

const uniqueRoutes = []
const routeKey = new Set()
for (const route of serverRoutes) {
  const key = `${route.method} ${route.path}`
  if (routeKey.has(key)) continue
  routeKey.add(key)
  uniqueRoutes.push(route)
}
const uniqueCalls = []
const callKey = new Set()
for (const call of webCalls) {
  const key = `${call.component} ${call.path}`
  if (callKey.has(key)) continue
  callKey.add(key)
  uniqueCalls.push(call)
}

// Each call is attributed to the most specific route it fits, so a broad
// `/api/v1` prefix route cannot swallow calls that belong to `/api/v1/health`.
const callOwner = new Map()
for (const call of uniqueCalls) {
  let best = null
  for (const route of uniqueRoutes) {
    if (!routeMatches(route.path, call.path)) continue
    if (route.method !== 'ANY' && call.method !== 'ANY' && route.method !== call.method) continue
    const better = !best
      || (best.prefix && !route.prefix)
      || (best.prefix === route.prefix && route.path.length > best.path.length)
    if (better) best = route
  }
  if (best) callOwner.set(call, best)
}
const matchedCalls = new Set(callOwner.keys())
const prefixMatched = new Set()
for (const route of uniqueRoutes) {
  const callers = [...callOwner.entries()].filter(([, owner]) => owner === route).map(([call]) => call)
  if (route.prefix) {
    for (const call of callers) prefixMatched.add(call)
    continue
  }
  httpWire.push({
    route: route.path,
    label: route.method === 'ANY' ? route.path : `${route.method} ${route.path}`,
    method: route.method,
    state: callers.length ? 'called' : 'unused-by-ui',
    callers: [...new Set(callers.map((call) => call.component))],
    server: route.component,
    file: route.file,
    clientFiles: [...new Set(callers.map((call) => call.file))],
  })
}
for (const call of uniqueCalls) {
  if (matchedCalls.has(call) || prefixMatched.has(call)) continue
  httpWire.push({
    route: call.path,
    label: `${call.method} ${call.path}`,
    method: call.method,
    state: 'missing-endpoint',
    callers: [call.component],
    server: null,
    file: call.file,
    url: call.path,
  })
}

/* ------------------------------------------------------------ duplicates */
const duplicates = []
for (const comp of components) {
  const vendorFiles = vendorByComp.get(comp.id)
  if (vendorFiles.length < 10) continue
  const names = new Set(vendorFiles.map((f) => path.relative(comp.dir, f)))
  const twin = duplicates.find((d) => {
    if (d.count === 0) return false
    const shared = [...d.names].filter((n) => names.has(n)).length
    return shared / Math.max(d.names.size, names.size) > 0.9
  })
  if (twin) twin.matches.push(comp.id)
  else duplicates.push({ component: comp.id, names, count: names.size, matches: [] })
}

/* --------------------------------------------------------------- verdict */
const stats = {}
for (const w of wires) stats[w.state] = (stats[w.state] ?? 0) + 1
const okCount = (stats.connected ?? 0) + (stats.gated ?? 0) + (stats.routed ?? 0) + (stats.consumer ?? 0) + (stats.derived ?? 0)
const dead = wires.filter((w) => ['broken', 'missing', 'unproduced'].includes(w.state))

const compList = components.map((c) => ({
  id: c.id,
  name: c.name,
  kind: c.kind,
  files: compFiles.get(c.id).length,
  vendorFiles: vendorByComp.get(c.id).length,
  imports: [...edges.values()].filter((e) => e.from === c.id).map((e) => `${e.to}(${e.count})`),
  importedBy: [...edges.values()].filter((e) => e.to === c.id).map((e) => `${e.from}(${e.count})`),
}))


/* ------------------------------------------------------------- status */
// A per-component judgement and one headline state for the whole project.
const unusedFrom = new Set(declaredUnused.map((d) => d.from))
const componentStatus = compList.map((c) => {
  const isApp = c.kind === 'apps'
  const orphan = !isApp && c.importedBy.length === 0
  const unusedDep = unusedFrom.has(c.id)
  const state = orphan ? 'orphan' : unusedDep ? 'unused-dep' : 'ok'
  const note = orphan
    ? '没有任何组件 import 它：可能是独立工具，也可能是被拷贝进来的多余代码'
    : unusedDep
      ? 'package.json 声明了依赖，但源码里从未 import'
      : ''
  return { id: c.id, state, note }
})

const verdict = []
if (compList.length) {
  const apps = compList.filter((c) => c.kind === 'apps').length
  const mods = compList.filter((c) => c.kind === 'modules').length
  verdict.push(`组件：${compList.length} 个（${apps} app / ${mods} 阶段模块 / ${compList.length - apps - mods} 共享包）`)
  verdict.push(`工作区声明：${workspaceSource ?? '无（按 package.json 目录探测）'}`)
}
verdict.push(`import 接线：${edges.size} 条${declaredUnused.length ? `；${declaredUnused.length} 个声明依赖从未被 import` : ''}`)
if (wires.length) {
  verdict.push(`产物接线：${wires.length} 条，通 ${okCount} 条（直连 ${stats.connected ?? 0} / 门禁 ${stats.gated ?? 0} / 变更 ${stats.routed ?? 0} / 派生 ${stats.derived ?? 0} / 只读 ${stats.consumer ?? 0}），断 ${(stats.broken ?? 0) + (stats.missing ?? 0)} 条，无人生产 ${stats.unproduced ?? 0} 条${stats['runtime-owned'] ? `，运行时写入 ${stats['runtime-owned']} 条` : ''}`)
  if (dead.length) verdict.push(`要处理的断点：${dead.map((w) => `${w.type}${w.from ? `（${w.from}→${w.to}）` : ''}：${w.reason}`).join('；')}`)
}
if (httpWire.length) {
  const missing = httpWire.filter((h) => h.state === 'missing-endpoint')
  const unused = httpWire.filter((h) => h.state === 'unused-by-ui')
  verdict.push(`HTTP：服务端 ${uniqueRoutes.length} 个端点，UI 调用 ${uniqueCalls.length} 个${missing.length ? `，${missing.length} 个调用没有对应端点` : ''}${unused.length ? `，${unused.length} 个端点无 UI 调用（${unused.map((u) => u.label ?? u.route).join('、')}）` : ''}`)
}
const orphans = compList.filter((c) => c.kind !== 'apps' && c.importedBy.length === 0)
if (orphans.length) verdict.push(`孤立组件（没有任何组件 import）：${orphans.map((o) => o.id).join('、')}`)
for (const d of duplicates.filter((d) => d.matches.length)) verdict.push(`重复代码：${d.component} 与 ${d.matches.join('、')} 的 vendor 树一致率 >90%（${d.count} 个文件）`)


const okWires = wires.filter((w) => ['connected', 'gated', 'routed', 'derived', 'consumer'].includes(w.state))
const brokenWires = wires.filter((w) => ['broken', 'missing'].includes(w.state))
const unproducedWires = wires.filter((w) => w.state === 'unproduced')
const runtimeWires = wires.filter((w) => w.state === 'runtime-owned')
const orphanIds = componentStatus.filter((s) => s.state === 'orphan').map((s) => s.id)
const httpMissing = httpWire.filter((h) => h.state === 'missing-endpoint')
const httpUnused = httpWire.filter((h) => h.state === 'unused-by-ui')
const judgedWires = wires.length - runtimeWires.length

// An empty result is only honest if the repo really has no JS/TS. A Python or Go
// monorepo is "unsupported", not "the path is wrong".
const foreignSources = (() => {
  if (compList.length) return null
  const { counts } = walk(repo)
  const other = Object.entries(counts.other).sort((a, b) => b[1] - a[1])
  return counts.js === 0 && other.length ? other : null
})()
if (foreignSources) {
  verdict.push(`这个仓库没有 JS/TS 源码（发现 ${foreignSources.map(([language, count]) => `${language} ${count} 个文件`).join('、')}），本插件只解析 JS/TS`)
}
const project = {
  status: !compList.length
    ? foreignSources
      ? 'unsupported'
      : 'empty'
    : brokenWires.length || unproducedWires.length || httpMissing.length
      ? 'attention'
      : orphanIds.length || httpUnused.length
        ? 'review'
        : 'healthy',
  components: compList.length,
  wires: {
    total: wires.length,
    ok: okWires.length,
    broken: brokenWires.length,
    unproduced: unproducedWires.length,
    runtimeOwned: runtimeWires.length,
    health: judgedWires ? Math.round((okWires.length / judgedWires) * 100) : null,
  },
  orphans: orphanIds,
  languages: foreignSources,
  http: {
    endpoints: httpWire.length - httpMissing.length,
    calls: uniqueCalls.length,
    called: httpWire.length - httpMissing.length - httpUnused.length,
    unused: httpUnused.length,
    missing: httpMissing.length,
  },
}

const result = {
  repo,
  workspaceSource,
  generatedAt: new Date().toISOString(),
  components: compList,
  edges: [...edges.values()].map((e) => ({ from: e.from, to: e.to, count: e.count, files: e.files.size, symbols: [...e.symbols].slice(0, 10) })),
  wires,
  stats,
  dead,
  contracts,
  orchestrator: orchestratorFile ? path.relative(repo, orchestratorFile) : null,
  routes: uniqueRoutes.map((r) => r.path),
  httpWire,
  webCalls,
  declaredUnused,
  duplicates: duplicates.filter((d) => d.matches.length).map((d) => ({ component: d.component, matches: d.matches, files: d.count })),
  verdict,
  project,
  componentStatus,
}

  return result
}
