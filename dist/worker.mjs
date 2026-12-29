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
self.onmessage = async ({ data: { type, samples } }) => {
  try {
    if (!model) await load(type)
    const shape = type === 'voice' ? [1, 64600] : [1, 3, 224, 224]
    const input = new ort.Tensor('float32', samples, shape)
    const result = await model.run({ [model.inputNames[0]]: input })
    const [artificial, real] = result.logits.data
    if (!Number.isFinite(artificial - real)) throw Error('Invalid output')
    postMessage({ score: 1 / (1 + Math.exp(real - artificial)) })
  } catch (e) {
    console.error('Model runtime error', e.message)
    postMessage({ failed: true })
  }
}
