import assert from 'node:assert/strict'
import {
  encode,
  decode,
  make,
  valid,
  rare,
  special,
  eras,
  words,
  tradable,
  clean,
  collection,
  keep,
} from '../public/bracelets/design.mjs'
import { layout } from '../public/bracelets/paint.mjs'
for (const [e] of eras.entries()) {
  for (const text of [...words, 'A♥★✦☾', '1234567890123']) {
    const d = make(e, text, e % 4, 'CA')
    assert.deepEqual(decode(encode(d)), d)
    assert.equal(layout(d).length, 36)
    assert.equal(tradable(d), words.includes(text))
  }
}
assert.equal(clean('HeLLo!@%2<>'), 'HELLO2')
for (const bad of [
  { t: '<script>' },
  { p: 'a'.repeat(35) },
  { s: 99 },
  { e: -1 },
  { v: 2 },
  { c: 'xx' },
  { url: 'https://example.com' },
  { t: 'A'.repeat(14) },
])
  assert(!valid({ ...special, ...bad }))
for (const bad of ['%', encode(special) + '!', encode(special) + '.', '💬', null, '1.0.0.FR.f.%2F'])
  assert.equal(decode(bad), null)
assert(rare(special))
assert(!tradable(special))
let stored
globalThis.localStorage = { getItem: () => stored, setItem: (_, value) => (stored = value) }
assert(keep(special, 'Reward'))
assert(!keep(special, 'Made'))
assert(keep(make(2, 'LOVE', 0, 'CA'), 'Gift'))
assert.equal(collection().length, 2)
stored = 'bad json'
assert.deepEqual(collection(), [])
console.log('Bracelet design, gift encoding, collection and reward passed.')
