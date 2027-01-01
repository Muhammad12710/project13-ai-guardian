// An authenticated, offline snapshot. Nothing in this directory belongs in the Pages build.
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { sources, campaigns } from '../public/attribution.mjs'

export function renderReport(rows, daily, now) {
  const number = (n) => {
    if (!Number.isSafeInteger(n) || n < 0) throw Error('Invalid count')
    return n.toLocaleString('en-US')
  }
  const day = (i) => new Date(now - 86400000 * i).toISOString().slice(0, 10)
  const lastMonth = Array.from({ length: 30 }, (_, i) => {
    const date = day(29 - i)
    return { date, count: daily.find((row) => row.day === date)?.total ?? 0 }
  })
  const max = Math.max(1, ...lastMonth.map((r) => r.count))
  const sum = (n) => number(lastMonth.slice(-n).reduce((s, r) => s + r.count, 0))
  const chart = lastMonth
    .map(({ date, count }) => {
      const label = date + ' · ' + number(count) + ' views'
      return `<li title="${label}" aria-label="${label}"><span style="height:${(count / max) * 100}%"></span></li>`
    })
    .join('')
  const table = rows
    .map((r) => {
      if (!sources.includes(r.source) || r.source === 'owner' || !campaigns.includes(r.campaign))
        throw Error('Invalid tag')
      return `<tr><td>${r.source}</td><td>${r.campaign}</td><td>${number(r.today)}</td><td>${number(r.last_7_days)}</td><td>${number(r.last_30_days)}</td></tr>`
    })
    .join('')
  const pages = ['scanner', 'radar', 'bracelets']
    .map((page) => {
      const total = daily.filter((r) => r.day >= day(29)).reduce((sum, r) => sum + r[page], 0)
      return `<div>${page}<b>${number(total)}</b></div>`
    })
    .join('')
  const options = (list) => list.map((x) => `<option>${x}</option>`).join('')
  const values = {
    today: sum(1),
    week: sum(7),
    month: sum(30),
    date: day(0),
    start: day(29),
    chart,
    table: table || '<tr><td colspan="5">No page loads recorded in the last 30 days.</td></tr>',
    pages,
    sources: options(sources.filter((x) => !['other', 'untagged', 'owner'].includes(x))),
    campaigns: options(campaigns.filter((x) => !['other', 'none'].includes(x))),
  }
  return readFileSync(new URL('template.html', import.meta.url), 'utf8').replace(
    /\{\{(\w+)\}\}/g,
    (_, k) => values[k],
  )
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const sql =
    "SELECT * FROM campaign_summary; SELECT * FROM daily_traffic LIMIT 30; SELECT date('now') AS day"
  const cmd = ['d1', 'execute', 'EXCHANGE', '--remote', '--command', sql, '--json']
  const npm = process.env.npm_execpath
  const [app, ...args] = process.env.WRANGLER_BIN
    ? [process.execPath, process.env.WRANGLER_BIN, ...cmd]
    : npm
      ? [process.execPath, npm, 'exec', '--yes', '--', 'wrangler@4', ...cmd]
      : ['npx', '--yes', 'wrangler@4', ...cmd]
  const res = spawnSync(app, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
    maxBuffer: 4000000,
  })
  if (res.status !== 0)
    throw Error('Could not read D1. Check your Cloudflare login and database binding.')
  const sets = JSON.parse(res.stdout)
  if (sets.length !== 3 || sets.some((s) => !s.success)) throw Error('Report query failed.')
  const [rows, daily, clock] = sets.map((r) => r.results)
  const html = renderReport(rows, daily, Date.parse(clock[0].day))
  console.table(rows)
  console.table(daily.slice(0, 14))
  mkdirSync('.reports', { recursive: true, mode: 0o700 })
  const file = resolve('.reports/traffic.html')
  writeFileSync(file, html, { mode: 0o600 })
  console.log('Private traffic report · ' + pathToFileURL(file).href)
}
