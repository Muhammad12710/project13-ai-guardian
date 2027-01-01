import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { features, patchRect, wideRect, reducePatch } from '../dist/texture.mjs'
import { scoreRegions } from '../dist/trees.mjs'
import model from '../dist/texture-model.mjs'
import { imageResult } from '../dist/photo.mjs'

assert.equal(model.threshold, 0.9)
assert.deepEqual(patchRect(399, 501), { x: 96, y: 152, side: 192 })
assert.deepEqual(wideRect(399, 501), { x: 3, y: 54, side: 392 })
for (const n of [96, 128, 192, 200, 399, 1024, 4128]) {
  for (const fraction of [1, 2, 3]) {
    const { x, y, side } = patchRect(n, n + 20, fraction)
    assert(
      x >= 0 && y >= 0 && x + side <= n && y + side <= n + 20 && side <= 192 && !(x % 8) && !(y % 8),
    )
  }
}
const pixels = Uint8Array.from({ length: 224 * 224 * 4 }, (_, i) => (i * 13) % 253)
const f = features(reducePatch(pixels))
assert.equal(f.length, 276)
assert(f.every(Number.isFinite))
assert.throws(() => features(new Uint8Array(41)))
assert.throws(() => scoreRegions([f, f, f], model))
assert.throws(() => scoreRegions([], model))
const x = [...f, ...f]
assert(Math.abs(scoreRegions([x, x, x], model) - 0.8229858532026552) < 1e-10)
assert.equal(imageResult([0.9], []).level, 'warn')
assert.equal(imageResult([0.899], []).level, 'neutral')
assert.match(imageResult([0.3], []).title, /Inconclusive/)
assert.match(imageResult([0.2], []).title, /Weak/)
const crop = imageResult([0.1, 0.999], [])
assert.equal(crop.level, 'neutral')
assert.equal(crop.bars.length, 2)
assert.match(
  imageResult(
    [0.01],
    [],
    ['C2PA · Local integrity check passed · signer trust not checked · AI use declared'],
  ).title,
  /declared/,
)
const metrics = JSON.parse(readFileSync('dist/radar/metrics.json'))
for (const [id, result] of Object.entries(metrics)) {
  const [tn, fp, fn, tp] = result.texture.counts
  assert.equal(tn + fp + fn + tp, result.total)
  assert.equal(fn + tp, result.ai)
  assert(Math.abs(result.texture.fpr - fp / (tn + fp)) < 0.0001, id)
  assert(Math.abs(result.texture.recall - tp / (tp + fn)) < 0.0001, id)
  if (result.spectrum) {
    assert(result.texture.recall > result.spectrum.recall, id)
    assert(result.texture.fpr < result.spectrum.fpr, id)
  }
}
console.log('Photo regions, weights, thresholds, metadata and evaluation metrics passed.')
