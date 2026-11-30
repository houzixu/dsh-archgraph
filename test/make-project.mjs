/**
 * Build a throwaway "orbit" monorepo that contains every judgement the plugin
 * must make, on purpose:
 *
 *   connected      compose -> publish (artifact handed to a downstream call)
 *   missing        brief read by compose, no stage ever writes it
 *   broken         live written by publish, read by audit and then dropped
 *   unproduced     retro declared in the contract table, nobody writes it
 *   runtime-owned  approval declared with an owner, written at runtime
 *   endpoint       /health served and called
 *   unused-by-ui   /admin served, no caller
 *   missing-endpoint /api/v1/nope called by the web app, never served
 *
 * Nothing here is derived from Coslide; it is a self-contained acceptance
 * fixture so the plugin can be checked on a machine with no real repo at hand.
 */
import fs from 'node:fs'
import path from 'node:path'

const FILES = {
  'package.json': {
    name: 'orbit-demo',
    private: true,
    workspaces: ['apps/*', 'modules/*', 'packages/*'],
    scripts: { start: 'node apps/api/server.mjs' },
  },

  'packages/contracts/package.json': { name: '@orbit/contracts', version: '0.0.0' },
  'packages/contracts/index.mjs': `export const TYPE = Object.freeze({
  BRIEF: 'brief',
  DRAFT: 'draft',
  LIVE: 'live',
  RETRO: 'retro',
  APPROVAL: 'approval',
})

export const OWNER_OF_TYPE = Object.freeze({
  [TYPE.APPROVAL]: 'governance',
})
`,

  'modules/compose/package.json': { name: '@orbit/compose', version: '0.0.0' },
  'modules/compose/index.mjs': `export function composeDraft(brief) {
  return { ...brief, composed: true }
}
`,

  'modules/publish/package.json': { name: '@orbit/publish', version: '0.0.0' },
  'modules/publish/index.mjs': `export function publishDraft(draft) {
  return { ...draft, live: true }
}
`,

  'modules/audit/package.json': { name: '@orbit/audit', version: '0.0.0' },
  'modules/audit/index.mjs': `export function auditDraft(draft) {
  return { size: Object.keys(draft).length }
}
`,

  'apps/api/package.json': { name: '@orbit/api', version: '0.0.0', dependencies: { '@orbit/contracts': 'workspace:*' } },
  'apps/api/server.mjs': `import { composeDraft } from '../../modules/compose/index.mjs'
import { publishDraft } from '../../modules/publish/index.mjs'
import { auditDraft } from '../../modules/audit/index.mjs'
import { TYPE } from '../../packages/contracts/index.mjs'

const routes = new Map()

async function makeDraft(ctx) {
  const brief = await requireLatest(ctx, TYPE.BRIEF, 'M0')
  const draft = composeDraft(brief)
  await admit(ctx, { type: TYPE.DRAFT, payload: draft })
}

async function publish(ctx) {
  const draft = await requireLatest(ctx, TYPE.DRAFT, 'M1')
  const live = publishDraft(draft)
  await admit(ctx, { type: TYPE.LIVE, payload: live })
}

async function tidy(ctx) {
  const live = await requireLatest(ctx, TYPE.LIVE, 'M2')
  const stats = auditDraft({})
  await admit(ctx, { type: TYPE.DRAFT, payload: stats })
}

export function createServer() {
  const app = express()
  app.get('/health', (req, res) => res.json({ ok: true }))
  app.get('/reports', (req, res) => res.json([]))
  app.get('/admin', (req, res) => res.json({ admin: true }))
  app.use('/api/v1', router)
  return app.listen(0)
}
`,

  'apps/web/package.json': { name: '@orbit/web', version: '0.0.0' },
  'apps/web/index.html': '<!doctype html><script type="module" src="./app.js"></script>\n',
  'apps/web/app.js': `const health = await fetch('/health')
const reports = await fetch('/api/v1/reports')
const missing = await fetch('/api/v1/nope')
console.log(health.status, reports.status, missing.status)
`,
}

export function createProject(dir) {
  fs.rmSync(dir, { recursive: true, force: true })
  for (const [relative, content] of Object.entries(FILES)) {
    const file = path.join(dir, relative)
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, typeof content === 'string' ? content : `${JSON.stringify(content, null, 2)}\n`)
  }
  return dir
}
