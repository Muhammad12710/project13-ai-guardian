import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { onRequest } from '../functions/api/visits.js'
import { attribution } from '../public/attribution.mjs'
import { pruneViews } from '../radar/worker.mjs'
const origin = 'https://swiftie-check.pages.dev'
const db = new DatabaseSync(':memory:')
const schema = readFileSync('analytics.sql', 'utf8')
db.exec(schema)
db.exec(schema)
const env = {
  EXCHANGE: {
    prepare(sql) {
      return {
        bind(...args) {
          return {
            run() {
              return db.prepare(sql).run(...args)
            },
          }
        },
        run() {
          return db.prepare(sql).run()
        },
      }
    },
  },
}
const view = attribution(
  new URL(origin + '/radar/?utm_source=Threads&utm_campaign=launch&private=token#private'),
)
assert.deepEqual(view, { page: 'radar', source: 'threads', campaign: 'launch' })
assert.equal(attribution(new URL(origin + '/__proto__')), null)
assert.deepEqual(
  attribution(new URL(origin + '/bracelets/?utm_source=name@example.com&utm_campaign=freeform#gift')),
  { page: 'bracelets', source: 'other', campaign: 'other' },
)
assert.deepEqual(attribution(new URL(origin + '/#help')), {
  page: 'scanner',
  source: 'untagged',
  campaign: 'none',
})
function send(data, headers = {}, method = 'POST') {
  const body = data && JSON.stringify(data)
  return onRequest({
    request: new Request(origin + '/api/visits', {
      method,
      body,
      headers: {
        'Content-Type': 'application/json',
        'X-Swiftie': 'visit',
        'Content-Length': String(body?.length || 0),
        Origin: origin,
        ...headers,
      },
    }),
    env,
  })
}
assert.equal((await send(undefined, {}, 'GET')).status, 405)
assert.equal((await send(view, { Origin: 'https://other.example' })).status, 403)
assert.equal((await send(view, { 'X-Swiftie': 'missing' })).status, 403)
assert.equal((await send(view, { 'Content-Length': '9999' })).status, 413)
assert.equal((await send(view, { 'Content-Type': 'text/plain' })).status, 415)
for (const invalid of [
  { ...view, extra: 'private' },
  { ...view, source: 'name@example.com' },
  { ...view, page: '__proto__' },
  { ...view, campaign: ['launch'] },
]) {
  assert.equal((await send(invalid)).status, 400)
}
for (const optout of [{ 'Sec-GPC': '1' }, { DNT: '1' }])
  assert.equal((await send(view, optout)).status, 204)
const all = () => db.prepare('SELECT * FROM page_views').all()
assert.deepEqual(all(), [])
assert.equal((await send(view)).status, 204)
assert.equal((await send(view)).status, 204)
assert.equal(all()[0].views, 2)
assert.equal(all().length, 1)
await send({ ...view, source: 'owner' })
assert.equal(db.prepare('SELECT total FROM daily_traffic').get().total, 2)
assert.equal(db.prepare('SELECT last_7_days n FROM campaign_summary').get().n, 2)
db.exec("INSERT INTO page_views VALUES(date('now','-90 day'),'scanner','instagram','demo',1)")
await pruneViews(env.EXCHANGE)
assert.equal(all().length, 2)
console.log('Attribution, privacy controls, write-only counts, aggregation and retention passed.')

import { renderReport } from '../traffic/report.mjs'
import { existsSync } from 'node:fs'
const html = renderReport(
  db.prepare('SELECT * FROM campaign_summary').all(),
  db.prepare('SELECT * FROM daily_traffic').all(),
  Date.now(),
)
assert.match(html, /threads<\/td><td>launch/)
assert.equal(html.match(/<li /g).length, 30)
assert.doesNotMatch(html, /\{\{/)
assert(!existsSync('dist/.reports') && !existsSync('dist/traffic'))
assert.throws(() => renderReport([{ source: '<script>' }], [], Date.now()))
