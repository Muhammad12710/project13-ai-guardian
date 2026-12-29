import assert from 'node:assert/strict'
import { assess, parseLink, examples } from '../dist/checks.mjs'
import { validate } from '../dist/media.mjs'
for (const s of [
  '',
  'not a url',
  'http://',
  'javascript:alert(0)',
  'file:///etc',
  'data:text/html,x',
  'ftp://example.com',
  '//',
  'http://localhost',
  'a..b',
  'https://u\\bad.com',
])
  assert.throws(() => parseLink(s), s)
for (const s of ['https://taylorswift.com', 'example.com', 'https://store.taylorswift.com/path?q=x'])
  assert.equal(assess(0, s).level, 'neutral')
for (const s of [
  'https://taylorswift.com.attacker.example',
  'http://bit.ly/demo',
  'http://127.0.0.1',
  'http://tayl0rswift.example',
  'https://example.org/?url=https://example.com',
  'https://例子.测试',
])
  assert.notEqual(assess(0, s).level, 'neutral', s)
assert.equal(assess(0, 'https://store.taylorswift.com@evil.example').level, 'risk')
for (let k of [0, 4, 5])
  assert.equal(assess(k, k ? '' : examples[k], k ? examples[k] : '').level, 'risk')
assert.equal(assess(4, '', 'I have an extra ticket for the show.').level, 'neutral')
assert.throws(() => assess(4, '', ''))
assert.throws(() => validate(1, { size: 400, type: 'image/svg+xml' }))
assert.throws(() => validate(2, { size: 0, type: 'audio/wav' }))
assert.throws(() => validate(3, { size: 90 * 1024 ** 2, type: 'video/mp4' }))
console.log('Rule and file validation tests passed.')
