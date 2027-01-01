// Streaming length-prefixed raw training samples. No file metadata or labels.
import { features } from '../public/texture.mjs'
let buf = Buffer.alloc(0)
for await (const chunk of process.stdin) {
  buf = Buffer.concat([buf, chunk])
  while (buf.length >= 4 && buf.length >= buf.readUInt32LE(0) + 4) {
    const size = buf.readUInt32LE(0)
    const a = features(buf.subarray(4, 4 + size))
    if (!a.every(Number.isFinite)) throw Error('Non-finite feature')
    process.stdout.write(JSON.stringify(a) + '\n')
    buf = buf.subarray(4 + size)
  }
}
if (buf.length) throw Error('Truncated sample')
