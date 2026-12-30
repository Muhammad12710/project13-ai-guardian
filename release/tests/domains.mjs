import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { onRequest } from '../functions/api/domains.js'
import { statement } from '../review.mjs'
import { assess } from '../public/checks.mjs'
import { extractHost, validHost } from '../public/domains.mjs'
const db = new DatabaseSync(':memory:')
const schema = readFileSync('domains.sql', 'utf8')
db.exec(schema)
db.exec(schema)
const env = {
  EXCHANGE: {
    prepare(sql) {
      return {
        bind(...args) {
          return {
            all() {
              const results = db.prepare(sql).all(...args)
              return { results, meta: db.prepare('SELECT changes() AS changes').get() }
            },
          }
        },
      }
    },
    batch(ops) {
      db.exec('BEGIN')
      try {
        const result = ops.map((x) => x.all())
        db.exec('COMMIT')
        return result
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
    },
  },
}
const origin = 'https://scanner.example'
function api(data, source = origin) {
  const body = JSON.stringify(data)
  return onRequest({
    env,
    request: new Request(
      origin + '/api/domains',
      body
        ? {
            method: 'POST',
            body,
            headers: {
              origin: source,
              'Content-Type': 'application/json',
              'X-Swiftie': 'domain',
              'Content-Length': String(body.length),
              'CF-Connecting-IP': '192.0.2.13',
            },
          }
        : {},
    ),
  })
}
const list = async () => (await (await api()).json()).domains
const host = 'demo-sales.org',
  report = { host, category: 'tickets' }
assert.equal(extractHost('https://DEMO-sales.org.:443/p?token=yes#frag'), host)
assert.equal(extractHost('bücher.de'), 'xn--bcher-kva.de')
for (const h of [
  'localhost',
  '127.0.0.1',
  'example.com',
  'x.taylorswift.com',
  'x.org?token',
  'a.b..com',
  'a.b.com/',
  'a@b.com',
  'x.com:88',
  'x.example',
  'x.com\n',
  null,
])
  assert.equal(validHost(h), false)
assert.equal((await api(report, 'https://other.example')).status, 403)
assert.equal((await api({ ...report, state: 'approved' })).status, 400)
assert.equal((await api({ ...report, category: 'constructor' })).status, 400)
assert.equal((await api(report)).status, 202)
assert.equal((await api(report)).status, 202)
assert.deepEqual(await list(), [])
const rows = () => db.prepare(statement('list')).all()
assert.equal(rows().length, 1)
const id = String(rows()[0].id)
assert.throws(() => statement('approve', '1 OR 1', host))
db.exec(statement('approve', id, 'different.org'))
assert.deepEqual(await list(), [])
db.exec(statement('approve', id, host))
assert.deepEqual(await list(), [host])
const reviewed = new Set(await list())
for (const k of [0, 4, 5, 6])
  assert.equal(assess(k, '', 'Check https://' + host + '/offer', reviewed).level, 'risk')
assert.equal(assess(0, 'sub.' + host, '', reviewed).level, 'neutral')
assert.ok(assess(0, host, '', null).notes.some((n) => n.includes('unavailable')))
db.exec(statement('remove', id, host))
assert.deepEqual(await list(), [])
await api(report)
db.exec(statement('reject', String(rows()[0].id), host))
await api(report)
assert.equal(rows()[0].state, 'rejected')
db.exec('UPDATE domain_reports SET expires=0')
await api(report)
db.exec(statement('approve', String(rows()[0].id), host))
db.exec('UPDATE domain_reports SET expires=0')
assert.deepEqual(await list(), [])
assert.equal((await api(report)).status, 429)
assert.equal(rows().length, 0)
console.log('Domain privacy, moderation, expiry, scanner and quota checks passed.')
