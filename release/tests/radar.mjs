import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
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
    '<rss><item><title>Taylor Swift tickets fraud warning for fans ONLYPRIVATE</title><link>https://news.google.com/rss/articles/not-opened</link><source>' +
    id +
    '</source><pubDate>' +
    new Date(now).toUTCString() +
    '</pubDate></item></rss>'
  )
}
const result = await refresh(EXCHANGE, read, now)
assert.equal(result.feeds.length, 11)
assert.equal(result.feeds.filter((f) => f.ok).length, 10)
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
