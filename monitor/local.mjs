import { createServer } from 'node:http'
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { existsSync } from 'node:fs'
import { handle, file } from './engine.mjs'
const root = resolve(existsSync('public/index.html') ? 'public' : 'dist')
const port = Number(process.argv[process.argv.indexOf('--port') + 1]) || Number(process.env.PORT) || 8000
const bind = process.argv.includes('--host')
  ? process.argv[process.argv.indexOf('--host') + 1]
  : '127.0.0.1'
await mkdir('.monitor', { recursive: true })
const path = '.monitor/' + file
const bucket = {
  async get() {
    if (!existsSync(path)) return null
    const contents = await readFile(path, 'utf8')
    return { etag: String(JSON.parse(contents).checked), json: async () => JSON.parse(contents) }
  },
  async put(_, contents) {
    await writeFile(path + '.next', contents)
    await rename(path + '.next', path)
    return true
  },
}
const types = {
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.webm': 'video/webm',
  '.txt': 'text/plain',
}
let pending
async function api(req) {
  if (req.method !== 'POST' || req.headers.get('X-Project13') !== 'refresh') return handle(req, bucket)
  if (pending) return Response.json({ error: 'Update already running' }, { status: 409 })
  try {
    pending = handle(req, bucket)
    return await pending
  } finally {
    pending = null
  }
}
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    if (url.pathname.startsWith('/api/')) {
      const response = await api(new Request(url, { method: req.method, headers: req.headers }))
      res.writeHead(response.status, Object.fromEntries(response.headers))
      res.end(await response.text())
      return
    }
    const target = resolve(
      root,
      '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)),
    )
    if (!target.startsWith(root + sep)) throw Error()
    const body = await readFile(target)
    res.writeHead(200, { 'Content-Type': types[extname(target)] || 'application/octet-stream' })
    res.end(body)
  } catch {
    res.writeHead(404)
    res.end('Not found')
  }
}).listen(port, bind, () => console.log('Project 13 http://' + bind + ':' + port + '/'))
async function refresh() {
  const response = await api(
    new Request('http://localhost/api/monitor/refresh', {
      method: 'POST',
      headers: { 'X-Project13': 'refresh' },
    }),
  )
  const data = await response.json()
  console.log('Feed update', data.checked, data.items?.length)
}
refresh().catch(console.error)
setInterval(() => refresh().catch(console.error), 3600000).unref()
