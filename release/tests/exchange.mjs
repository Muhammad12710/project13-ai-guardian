import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { exchange, onRequest } from '../functions/api/swap.js'
import { make, encode } from '../public/bracelets/design.mjs'
const db = new DatabaseSync(':memory:')
db.exec(readFileSync('exchange.sql', 'utf8'))
const d1 = {
  prepare(sql) {
    return {
      bind(...args) {
        return () => ({ results: db.prepare(sql).all(...args) })
      },
    }
  },
  batch(ops) {
    db.exec('BEGIN')
    try {
      return ops.map((o) => o())
    } finally {
      db.exec('COMMIT')
    }
  },
}
const go = (who, act, code, now = 0) => exchange(d1, who, act, code, now, 'ip')
const a = encode(make(6)),
  b = encode(make(2))
assert.equal((await go('a', 'join', a)).received, null)
assert.equal((await go('a', 'join', b)).offer, a)
assert.equal((await go('b', 'join', b)).received, a)
assert.equal((await go('a', 'cancel')).received, b)
assert.equal(await go('b', 'claim'), null)
assert.equal((await go('a', 'check')).received, b)
assert.equal(await go('a', 'claim'), null)
assert.equal((await go('c', 'join', b)).received, null)
assert.equal((await go('d', 'join', b)).received, null)
assert.equal(await go('d', 'cancel'), null)
assert.equal(await go('c', 'check', null, 700000), null)
const call = async (offer, origin = 'https://test.example') => {
  const body = JSON.stringify({ action: 'join', key: 'b'.repeat(64), offer })
  return onRequest({
    env: { EXCHANGE: d1 },
    request: new Request('https://test.example/api/swap', {
      method: 'POST',
      body,
      headers: {
        origin,
        'Content-Type': 'application/json',
        'X-Swiftie': 'swap',
        'Content-Length': String(body.length),
      },
    }),
  })
}
assert.equal((await call(a, 'https://other.example')).status, 403)
assert.equal((await call(encode(make(3, 'MY INFO')))).status, 400)
assert.equal((await call(a)).status, 200)
console.log('Exchange transactions and restrictions passed.')
