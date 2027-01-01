import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { readBatch, readFeed, parseNews, searches } from '../radar/sources.mjs'
import { refresh } from '../radar/worker.mjs'
import { statement } from '../radar/review.mjs'
import { onRequest } from '../functions/api/radar.js'
import { rare, perfect } from '../public/bracelets/design.mjs'
import { spectral } from '../public/forensics.mjs'
const db = new DatabaseSync(':memory:')
db.exec(readFileSync('radar/schema.sql', 'utf8'))
const EXCHANGE = {
  prepare(sql) {
    const stmt = db.prepare(sql)
    let args = []
    return {
      first: () => stmt.get(...args),
      all: () => ({ results: stmt.all(...args) }),
      bind(...a) {
        args = a
        return this
      },
    }
  },
  batch: (ops) => ops.map((o) => o.all()),
}
const now = Date.now()
const api = (method = 'GET') =>
  onRequest({ request: new Request('https://example.org/api/radar', { method }), env: { EXCHANGE } })
assert.equal((await api()).status, 503)
assert.equal((await api('POST')).status, 405)
const read = async ([id]) => {
  if (id === 'phish') return 'https://swifties.example.invalid'
  if (id === 'snopes') throw Error('unavailable')
  return (
    '<rss><channel><item><title>Taylor Swift tickets fraud warning for fans ONLYPRIVATE</title><link>https://news.google.com/rss/articles/not-opened</link><source>' +
    id +
    '</source><pubDate>' +
    new Date(now - 1800000).toUTCString() +
    '</pubDate></item></channel></rss>'
  )
}
// Each sweep covers up to three of the eight searches. Independent feeds continue.
await refresh(EXCHANGE, read, now - 1200000)
await refresh(EXCHANGE, read, now - 600000)
const result = await refresh(EXCHANGE, read, now)
assert.equal(result.feeds.length, 14)
assert.equal(result.feeds.filter((f) => f.ok).length, 13)
assert.equal(result.items.find((r) => r.url).publishers, 8)
assert.equal(result.items.length, 9)
assert.equal(db.prepare(statement('list')).all().length, 9)
const resp = await (await api()).json()
assert.equal(resp.history.length, 2)
assert.equal(resp.history[0].clusters, 2)
assert.doesNotMatch(JSON.stringify(resp), /ONLYPRIVATE|example.invalid|not-opened/)
const id = result.items[0].id
const note = "This is a moderator's fictional test."
assert.throws(() => statement('Verified', id, note, 'https://www.snopes.com.example.org/claim'))
assert.throws(() => statement('Debunked', "x' OR '1'='1", note, 'https://www.snopes.com/claim'))
db.exec(statement('Debunked', id, note, 'https://www.snopes.com/claim'))
assert.equal((await (await api()).json()).alerts[0].summary, note)
assert.equal(db.prepare(statement('list')).all().length, 8)
db.exec(statement('retract', id))
assert.equal((await (await api()).json()).alerts.length, 0)
const failed = await refresh(
  EXCHANGE,
  async () => {
    throw Error()
  },
  now + 2000,
)
assert.equal(failed.items.length, 9)
assert.equal(failed.lastSuccess, now)
assert.deepEqual((await (await api()).json()).history, resp.history)
assert(rare(perfect))
assert(Number.isFinite(spectral(new Float32Array(224 * 224 * 3))))
console.log('Radar privacy, reports, grouping, review, expiry fallback and reward checks passed.')

const calls = []
let chosen
const outage = async (src) => {
  const url = new URL(src[2])
  calls.push(url.hostname)
  if (url.hostname === 'news.google.com') throw Error('HTTP 429')
  if (url.hostname !== 'www.bing.com') return read(src)
  chosen = src
  return (await read(src))
    .replace(
      'https://news.google.com/rss/articles/not-opened',
      'http://www.bing.com/news/apiclick.aspx?url=never-opened',
    )
    .replace(/source>/g, 'News:Source>')
}
const batch = await readBatch({}, outage, now)
assert.equal(calls.filter((h) => h === 'news.google.com').length, 1)
assert.equal(calls.filter((h) => h === 'www.bing.com').length, 3)
assert.equal(batch.read(searches[0]).rows.length, 1)
assert.equal(batch.read(searches[0]).rows[0].publisher, 'fresh')
assert(batch.clocks.google.until >= now + 1800000)
assert.throws(() => parseNews(chosen, '<html>invalid</html>', now))
assert.equal(parseNews(chosen, '<rss><channel></channel></rss>', now).count, 0)
calls.length = 0
await readBatch(batch, outage, now + 600000)
assert(!calls.includes('news.google.com'))
calls.length = 0
await readBatch(batch, outage, now + 1801000)
assert(calls.includes('news.google.com'))
await assert.rejects(() => readFeed(['x', 'bad', 'https://example.invalid/']), /Unexpected source/)
console.log('Search rotation, fallback, rate limit cooldown, recovery and input restrictions passed.')

import { health } from '../public/radar/health.mjs'
assert.equal(health(resp, now).feeds.filter((f) => f.current).length, 13)
assert.match(health(resp, now).summary, /Partial coverage/)
assert.match(health(resp, now + 60 * 60000).summary, /Updates delayed · 0 \/ 14/)
const failedOver = await refresh(EXCHANGE, outage, now + 24 * 3600000)
const live = await (await api()).json()
assert(live.feeds.some((f) => f.provider === 'bing' && f.ok && f.attempt === failedOver.checked))
assert.match(health(live, failedOver.checked).summary, /via Bing News/)
assert(!JSON.stringify(live).includes('never-opened'))
