/**
 * End-to-end check of the installed plugin against a generated project.
 *
 * It talks to the running host through the same HTTP API the panel uses, so a
 * pass means: the scanner, the route wiring, the verdicts and the Markdown
 * report all work on a repo this process just created.
 *
 *   node dsh-archgraph/test/e2e.mjs
 *
 * DSH_WEB_URL overrides the host (default http://127.0.0.1:64989). The project
 * is written under the system temp dir and removed afterwards.
 */
import os from 'node:os'
import path from 'node:path'
import fs from 'node:fs'
import { createProject } from './make-project.mjs'

const base = process.env.DSH_WEB_URL || 'http://127.0.0.1:64989'
const api = `${base}/api/archgraph`

let failures = 0
function check(label, actual, expected) {
  const ok = typeof expected === 'function' ? expected(actual) : JSON.stringify(actual) === JSON.stringify(expected)
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${label}${ok ? '' : ` — got ${JSON.stringify(actual)}${expected === undefined ? '' : `, want ${typeof expected === 'function' ? 'predicate' : JSON.stringify(expected)}`}`}`)
  if (!ok) failures += 1
}

async function get(url) {
  const response = await fetch(url, { headers: { origin: base } })
  if (!response.ok) throw new Error(`${url} → HTTP ${response.status}`)
  return response
}

const dir = createProject(path.join(os.tmpdir(), `archgraph-e2e-${process.pid}`))
const before = await (await fetch(`${api}/state`, { headers: { origin: base } })).json()
console.log(`project: ${dir}\nhost:    ${base}\n`)

try {
  const switched = await (await fetch(`${api}/repo`, {
    method: 'POST',
    headers: { origin: base, 'content-type': 'application/json' },
    body: JSON.stringify({ repo: dir }),
  })).json()
  check('POST /repo 接受生成的仓库', switched.ok, true)
  check('组件识别：6 个（2 app / 3 模块 / 1 共享包）', switched.components.length, 6)

  const scan = await (await get(`${api}/scan?repo=${encodeURIComponent(dir)}&force=1`)).json()
  const state = Object.fromEntries(scan.wires.map((wire) => [wire.type, wire.state]))
  check('契约表来自 packages/contracts', scan.contracts?.file, 'packages/contracts/index.mjs')

  check('已接：draft 交给下游', state.draft, 'connected')
  check('缺生产者：brief 无人写入', state.brief, 'missing')
  check('断路：live 读了没用', state.live, 'broken')
  check('未实现：retro 只有声明', state.retro, 'unproduced')
  check('运行时写入：approval', state.approval, 'runtime-owned')

  check('产物接线：5 条，通 1 条', [scan.project.wires.total, scan.project.wires.ok], [5, 1])
  check('整体判定：需要处理', scan.project.status, 'attention')

  const http = Object.fromEntries(scan.httpWire.map((wire) => [wire.route, wire.state]))
  check('端点已接：/health 有调用方', http['/health'], 'called')
  check('端点无调用方：/admin', http['/admin'], 'unused-by-ui')
  check('调用无端点：/api/v1/nope', http['/api/v1/nope'], 'missing-endpoint')
  check('HTTP 计数：3 端点 / 1 无调用方 / 1 无端点', scan.project.http, { endpoints: 3, calls: 3, called: 2, unused: 1, missing: 1 })

  const report = await (await get(`${api}/report?repo=${encodeURIComponent(dir)}`)).text()
  check('报告含结论段', report.includes('## 结论'), true)
  check('报告含项目状态段', report.includes('## 项目状态'), true)
  check('报告判定与扫描一致', report.includes('需要处理'), true)
  check('报告含每条接线', ['brief', 'draft', 'live', 'retro', 'approval'].every((type) => report.includes(type)), true)
  check('报告接线表带位置列', report.includes('apps/api/server.mjs:8'), true)

  const located = scan.wires.filter((wire) => wire.at && /^apps\/api\/server\.mjs:\d+$/.test(`${wire.at.file}:${wire.at.line}`))
  check('每条读过的接线都带位置', located.length, 3)
  check('写了才有的接线带写入位置', scan.wires.filter((wire) => wire.writeAt).length, 2)

  const advice = Object.fromEntries(scan.wires.map((wire) => [wire.type, wire.advice]))
  check('缺生产者给了下一步', /补一次写入/.test(advice.brief ?? ''), true)
  check('断路给了下一步', /传给下游/.test(advice.live ?? ''), true)
  check('未实现给了两条出路', /补一个写入|删掉/.test(advice.retro ?? ''), true)
  check('已接的接线不需要建议', advice.draft, null)
  check('报告含下一步列', report.includes('## 产物接线') && report.includes('补一次写入'), true)

  const remembered = await (await get(`${api}/state`)).json()
  check('最近扫描记住了这个仓库', remembered.recent.includes(dir), true)

  const cached = await (await get(`${api}/scan?repo=${encodeURIComponent(dir)}`)).json()
  check('二次扫描（缓存）结果一致', cached.wires.length, scan.wires.length)

  // Error paths: a wrong path must come back as a readable refusal, not a 500.
  const missingRepo = await fetch(`${api}/scan?repo=${encodeURIComponent('/nonexistent/archgraph-e2e')}`, { headers: { origin: base } })
  check('不存在的路径：400 repo-not-found', [missingRepo.status, (await missingRepo.json()).error?.code], [400, 'repo-not-found'])

  const asFile = path.join(dir, 'package.json')
  const fileRepo = await fetch(`${api}/scan?repo=${encodeURIComponent(asFile)}`, { headers: { origin: base } })
  check('文件当仓库：400 invalid-repo', [fileRepo.status, (await fileRepo.json()).error?.code], [400, 'invalid-repo'])

  const emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'archgraph-empty-'))
  try {
    const empty = await (await get(`${api}/scan?repo=${encodeURIComponent(emptyDir)}&force=1`)).json()
    check('空目录：0 组件，判定 empty', [empty.components.length, empty.project.status], [0, 'empty'])
    const emptyReport = await (await get(`${api}/report?repo=${encodeURIComponent(emptyDir)}`)).text()
    check('空目录也能出报告', emptyReport.includes('## 结论'), true)
  } finally {
    fs.rmSync(emptyDir, { recursive: true, force: true })
  }
  // A non-JS repo must say so, not pretend the path was wrong.
  const pyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'archgraph-py-'))
  try {
    fs.mkdirSync(path.join(pyDir, 'app'))
    fs.writeFileSync(path.join(pyDir, 'app', 'main.py'), 'print(1)\n')
    fs.writeFileSync(path.join(pyDir, 'run.go'), 'package main\n')
    const foreign = await (await get(`${api}/scan?repo=${encodeURIComponent(pyDir)}&force=1`)).json()
    check('非 JS 仓库：判定 unsupported', foreign.project.status, 'unsupported')
    check('非 JS 仓库：报告发现的源码', foreign.project.languages, [['Python', 1], ['Go', 1]])
    const foreignReport = await (await get(`${api}/report?repo=${encodeURIComponent(pyDir)}`)).text()
    check('非 JS 仓库：报告写清楚只解析 JS/TS', foreignReport.includes('只解析 JS/TS'), true)
  } finally {
    fs.rmSync(pyDir, { recursive: true, force: true })
  }
} finally {
  // Tear the project down first, then point the panel back where it was: the write
  // that follows is also what prunes the temp path out of the recent list.
  fs.rmSync(dir, { recursive: true, force: true })
  if (before?.activeRepo) {
    await fetch(`${api}/repo`, {
      method: 'POST',
      headers: { origin: base, 'content-type': 'application/json' },
      body: JSON.stringify({ repo: before.activeRepo }),
    }).catch(() => {})
  }

  const after = await (await fetch(`${api}/state`, { headers: { origin: base } })).json()
  check('自检结束后不留下已删除的临时仓库', after.recent.includes(dir), false)
  // The panel hides dead paths on read; the file must not keep them either, or a
  // long run of scans quietly evicts real repositories from the 12 slots.
  const diskState = JSON.parse(
    fs.readFileSync(path.join(process.env.DSH_HOME || path.join(os.homedir(), '.dsh'), 'archgraph', 'state.json'), 'utf8'),
  )
  check('状态文件里不保留已删除的仓库', diskState.recent.includes(dir), false)
  check(
    '状态文件的最近列表都还存在',
    diskState.recent.filter((item) => {
      try {
        return !fs.statSync(item).isDirectory()
      } catch {
        return true
      }
    }),
    [],
  )
}

console.log(failures ? `\n${failures} 项未通过` : '\n全部通过')
process.exit(failures ? 1 : 0)
