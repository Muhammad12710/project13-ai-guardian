import * as ort from './engine/ort.wasm.min.mjs'
ort.env.wasm.numThreads = 1
ort.env.wasm.wasmPaths = new URL('./engine/', import.meta.url).href
ort.env.logLevel = 'error'
let model
async function load(type) {
  const voice = type === 'voice'
  const names = voice ? ['voice'] : Array.from({ length: 6 }, (_, i) => 'vision0' + i)
  const bytes = new Uint8Array(voice ? 1471440 : 88663348)
  let offset = 0
  for (const key of names) {
    const r = await fetch('./engine/' + key + '.bin')
    if (!r.ok) throw Error('Model download failed')
    const data = new Uint8Array(await r.arrayBuffer())
    bytes.set(data, offset)
    offset += data.length
    postMessage({ progress: Math.round((offset / bytes.length) * 100) })
  }
  if (offset !== bytes.length) throw Error('Incomplete download')
  model = await ort.InferenceSession.create(bytes, { executionProviders: ['wasm'] })
}
async function face(samples) {
  const session = await ort.InferenceSession.create('./yunet.bin', { executionProviders: ['wasm'] })
  try {
    const result = await session.run({ input: new ort.Tensor('float32', samples, [1, 3, 640, 640]) })
    let best = null
    for (const stride of [8, 16, 32]) {
      const cls = result['cls_' + stride].data,
        obj = result['obj_' + stride].data,
        b = result['bbox_' + stride].data,
        n = 640 / stride
      for (let i = 0; i < cls.length; i++) {
        const score = Math.sqrt(Math.max(0, cls[i] * obj[i]))
        if (score < 0.85 || !Number.isFinite(score)) continue
        const w = Math.exp(b[4 * i + 2]) * stride,
          h = Math.exp(b[4 * i + 3]) * stride
        if (!best || w * h > best.w * best.h)
          best = {
            x: ((i % n) + b[4 * i]) * stride,
            y: (Math.floor(i / n) + b[4 * i + 1]) * stride,
            w,
            h,
          }
      }
    }
    return best
  } finally {
    await session.release()
  }
}
self.onmessage = async ({ data: { type, samples } }) => {
  try {
    if (type === 'face') {
      postMessage({ score: await face(samples) })
      return
    }
    if (!model) await load(type)
    const shape = type === 'voice' ? [1, 64600] : [1, 3, 224, 224]
    const input = new ort.Tensor('float32', samples, shape)
    const result = await model.run({ [model.inputNames[0]]: input })
    const [artificial, real] = result.logits.data
    if (!Number.isFinite(artificial - real)) throw Error('Invalid output')
    postMessage({ score: 1 / (1 + Math.exp(real - artificial)) })
  } catch (e) {
    postMessage({ failed: true })
  }
}
