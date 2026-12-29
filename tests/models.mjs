import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const vision = Array.from({length: 6}, (_, i) => 'vision0' + i + '.bin')
const models = [
  [vision, '5a28be5f56b576f524a8ae3a67e4909b237bdb82b60a71a03d30279e9d283888'],
  [['voice.bin'], '4b7e5d866fe38d9fe7c4be22d459807e0fb654c5f3d5d37cf9eab1d4b6ef36d6'],
]
for (const [files, expected] of models) {
  const digest = createHash('sha256')
  for (const name of files) {
    const url = new URL('../dist/engine/' + name, import.meta.url)
    digest.update(await readFile(url))
  }
  assert.equal(digest.digest('hex'), expected, 'Unexpected contents in ' + files.join(', '))
}
console.log('The bundled vision and audio weights match the tested versions.')
