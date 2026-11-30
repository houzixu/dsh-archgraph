/**
 * dsh-archgraph — host half.
 *
 * Reads a repository and derives its architecture (components + the wiring
 * between them) plus a judgement for each wire: connected / gated / derived /
 * broken / missing / unproduced. Nothing about any particular project is
 * hard-coded; the model comes from the code itself.
 *
 *   GET  /api/archgraph/state    current repo + recent repos
 *   GET  /api/archgraph/scan     derived architecture for a repo (?repo=&force=1)
 *   POST /api/archgraph/repo     switch the inspected repository
 *   GET  /api/archgraph/report   Markdown report for a repo (?repo=)
 *
 * The plugin is read-only: the only file it writes is the recent-repo record
 * under $DSH_HOME/archgraph/state.json.
 */

import fs from 'node:fs'
import fsp from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { scanRepo, reportMarkdown } from './scan.mjs'

export const name = 'archgraph'
export const inject = ['webServer']

const API = '/api/archgraph'
const SCAN_TTL_MS = 15000

const home = () => process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
const stateFile = () => path.join(home(), 'archgraph', 'state.json')

function writeJson(res, status, body) {
  if (res.headersSent) return
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  })
  res.end(JSON.stringify(body))
}

function fail(res, status, code, message) {
  writeJson(res, status, { ok: false, error: { code, message } })
}

function isLoopback(addr) {
  if (!addr) return true
  return addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1'
}

function hostnameOf(value) {
  const raw = String(value || '').trim().toLowerCase()
  return raw.startsWith('[') ? raw.slice(1, raw.indexOf(']')) : raw.replace(/:\d+$/, '')
}

function hostIsOwn(req) {
  const hostname = hostnameOf(req.headers.host)
  if (!hostname) return false
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') return true
  const local = String(req.socket?.localAddress || '').toLowerCase()
  return local !== '' && hostname === local
}

function admit(req, res) {
  if (!isLoopback(req.socket?.remoteAddress)) {
    fail(res, 403, 'forbidden', 'loopback clients only')
    return false
  }
  if (!hostIsOwn(req)) {
    fail(res, 403, 'forbidden', 'unexpected host')
    return false
  }
  const site = String(req.headers['sec-fetch-site'] || '')
  if (site === 'same-origin') return true
  const origin = req.headers.origin
  if (origin) {
    try {
      const originUrl = new URL(origin)
      if (originUrl.host === req.headers.host) return true
    } catch {
      /* fall through */
    }
  }
  if (/(?:^|;\s*)dsh-auth-/.test(String(req.headers.cookie || ''))) return true
  fail(res, 403, 'forbidden', 'same-origin request required')
  return false
}

function readBody(req, limit = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > limit) {
        reject(Object.assign(new Error('body too large'), { code: 'body-too-large' }))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function urlOf(req) {
  try {
    return new URL(req.url || '/', 'http://127.0.0.1')
  } catch {
    return new URL('http://127.0.0.1/')
  }
}

async function readState() {
  try {
    const raw = await fsp.readFile(stateFile(), 'utf8')
    const parsed = JSON.parse(raw)
    return {
      activeRepo: typeof parsed.activeRepo === 'string' ? parsed.activeRepo : '',
      recent: Array.isArray(parsed.recent) ? parsed.recent.filter((item) => typeof item === 'string').slice(0, 12) : [],
    }
  } catch {
    return { activeRepo: '', recent: [] }
  }
}

// Recent repositories are a convenience, not a log: a path that no longer exists
// (temp dirs from tests, cleaned checkouts) would otherwise occupy one of the 12
// slots forever and push real repositories out of the list.
function aliveDirs(list) {
  const out = []
  for (const item of Array.isArray(list) ? list : []) {
    if (typeof item !== 'string' || !item || out.includes(item)) continue
    try {
      if (fs.statSync(item).isDirectory()) out.push(item)
    } catch {
      /* dropped */
    }
  }
  return out
}

let writeChain = Promise.resolve()
function saveState(state) {
  const write = async () => {
    const file = stateFile()
    await fsp.mkdir(path.dirname(file), { recursive: true })
    const tmp = `${file}.${process.pid}.tmp`
    const payload = { activeRepo: state.activeRepo, recent: aliveDirs(state.recent).slice(0, 12) }
    await fsp.writeFile(tmp, JSON.stringify(payload, null, 2))
    await fsp.rename(tmp, file)
  }
  writeChain = writeChain.then(write, write)
  return writeChain
}

function normalizeRepo(value) {
  const raw = String(value || '').trim()
  if (!raw) return ''
  const resolved = path.resolve(raw.replace(/^~(?=$|\/)/, os.homedir()))
  return resolved
}

function validateRepo(dir) {
  if (!dir) throw Object.assign(new Error('repository path is required'), { code: 'invalid-repo' })
  let stat
  try {
    stat = fs.statSync(dir)
  } catch {
    throw Object.assign(new Error(`not found: ${dir}`), { code: 'repo-not-found' })
  }
  if (!stat.isDirectory()) throw Object.assign(new Error(`not a directory: ${dir}`), { code: 'invalid-repo' })
  return dir
}

export function apply(ctx, rawConfig) {
  if (ctx.__archgraphMounted) return
  ctx.__archgraphMounted = true
  const config = rawConfig && typeof rawConfig === 'object' ? rawConfig : {}
  const defaultRepo = normalizeRepo(config.repoPath)
  const cache = new Map()

  const scanFor = async (requested) => {
    const repo = validateRepo(requested)
    const hit = cache.get(repo)
    if (hit && Date.now() - hit.at < SCAN_TTL_MS) return hit.data
    const startedAt = Date.now()
    const data = scanRepo(repo)
    data.scanDurationMs = Date.now() - startedAt
    data.ok = true
    cache.set(repo, { at: Date.now(), data })
    while (cache.size > 4) cache.delete(cache.keys().next().value)
    return data
  }

  const resolveRepo = async (requested) => {
    const state = await readState()
    const repo = normalizeRepo(requested) || state.activeRepo || defaultRepo
    if (!repo) throw Object.assign(new Error('no repository selected'), { code: 'no-repo' })
    return repo
  }

  ctx.effect(() => {
    const disposers = [
      ctx.webServer.register({
        kind: 'exact',
        path: `${API}/state`,
        handler: async (req, res) => {
          if (req.method !== 'GET') return fail(res, 405, 'method-not-allowed', 'GET only')
          if (!admit(req, res)) return
          try {
            const state = await readState()
            // A repo that was moved or deleted (temp dirs, cleaned checkouts) must not
            // become the panel's opening view: it would greet the user with an error.
            const alive = state.activeRepo && (() => {
              try { return fs.statSync(state.activeRepo).isDirectory() } catch { return false }
            })()
            writeJson(res, 200, {
              ok: true,
              activeRepo: alive ? state.activeRepo : defaultRepo,
              recent: state.recent.filter((item) => {
                try { return fs.statSync(item).isDirectory() } catch { return false }
              }),
            })
          } catch (error) {
            fail(res, 500, error?.code || 'state-failed', error?.message || String(error))
          }
        },
      }),
      ctx.webServer.register({
        kind: 'exact',
        path: `${API}/scan`,
        handler: async (req, res) => {
          if (req.method !== 'GET') return fail(res, 405, 'method-not-allowed', 'GET only')
          if (!admit(req, res)) return
          try {
            const url = urlOf(req)
            const repo = await resolveRepo(url.searchParams.get('repo') || '')
            if (url.searchParams.get('force') === '1') cache.delete(repo)
            const data = await scanFor(repo)
            writeJson(res, 200, data)
          } catch (error) {
            fail(res, error?.code === 'repo-not-found' || error?.code === 'invalid-repo' ? 400 : error?.code === 'no-repo' ? 409 : 500, error?.code || 'scan-failed', error?.message || String(error))
          }
        },
      }),
      ctx.webServer.register({
        kind: 'exact',
        path: `${API}/report`,
        handler: async (req, res) => {
          if (req.method !== 'GET') return fail(res, 405, 'method-not-allowed', 'GET only')
          if (!admit(req, res)) return
          try {
            const url = urlOf(req)
            const repo = await resolveRepo(url.searchParams.get('repo') || '')
            const data = await scanFor(repo)
            const body = reportMarkdown(data)
            if (res.headersSent) return
            res.writeHead(200, {
              'content-type': 'text/markdown; charset=utf-8',
              'content-disposition': `attachment; filename="archgraph-${path.basename(repo)}.md"`,
              'cache-control': 'no-store',
            })
            res.end(body)
          } catch (error) {
            fail(res, error?.code === 'repo-not-found' || error?.code === 'invalid-repo' ? 400 : error?.code === 'no-repo' ? 409 : 500, error?.code || 'report-failed', error?.message || String(error))
          }
        },
      }),
      ctx.webServer.register({
        kind: 'exact',
        path: `${API}/repo`,
        handler: async (req, res) => {
          if (req.method !== 'POST') return fail(res, 405, 'method-not-allowed', 'POST only')
          if (!admit(req, res)) return
          if (!String(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) {
            return fail(res, 415, 'json-required', 'content-type: application/json required')
          }
          try {
            const body = JSON.parse(await readBody(req))
            const repo = validateRepo(normalizeRepo(body?.repo))
            const state = await readState()
            const next = { activeRepo: repo, recent: [...new Set([repo, ...state.recent])].slice(0, 12) }
            await saveState(next)
            cache.delete(repo)
            writeJson(res, 200, { ok: true, ...(await scanFor(repo)) })
          } catch (error) {
            fail(res, error?.code === 'body-too-large' ? 413 : 400, error?.code || 'repo-failed', error?.message || String(error))
          }
        },
      }),
    ]
    return () => disposers.forEach((dispose) => dispose())
  }, 'archgraph: routes')

  ctx.effect(() => () => {
    cache.clear()
    ctx.__archgraphMounted = false
  }, 'archgraph: cleanup')
}
