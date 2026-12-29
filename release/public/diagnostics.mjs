import { scanMedia } from './media.mjs'
import { assess, examples, labels } from './checks.mjs'
async function fixture(k) {
  if (k === 2) {
    const length = 80000,
      buf = new ArrayBuffer(44 + 2 * length),
      d = new DataView(buf)
    const str = (p, s) => [...s].forEach((v, i) => d.setUint8(p + i, v.charCodeAt(0)))
    str(0, 'RIFF')
    d.setUint32(4, buf.byteLength - 8, true)
    str(8, 'WAVEfmt ')
    ;[16, 1, 1, 16000, 32000, 2, 16].forEach((v, i) =>
      d[[0, 3, 4].includes(i) ? 'setUint32' : 'setUint16']([16, 20, 22, 24, 28, 32, 34][i], v, true),
    )
    str(36, 'data')
    d.setUint32(40, 2 * length, true)
    for (let i = 0; i < length; i++) d.setInt16(44 + i * 2, Math.round(10000 * Math.sin(i * 0.1)), true)
    return new File([buf], 'test.wav', { type: 'audio/wav' })
  }
  const src = k === 1 ? 'test.png' : 'test.webm'
  const response = await fetch('./engine/' + src)
  if (!response.ok) throw Error('Missing fixture')
  return new File([await response.blob()], src, { type: k === 1 ? 'image/png' : 'video/webm' })
}
export async function diagnose(change, signal) {
  const statuses = []
  for (const k of [0, 4, 5, 6, 2, 1, 3]) {
    signal.throwIfAborted()
    const show = (t) => change([...statuses, labels[k] + ' · ' + t].join('\n'))
    show('Starting…')
    try {
      if (k in examples) {
        if (assess(k, k === 0 ? examples[k] : '', k ? examples[k] : '').level !== 'risk')
          throw Error('Expected an alert.')
      } else {
        const r = await scanMedia(k, await fixture(k), show, signal)
        if (r.notes.length !== (k === 3 ? 5 : 1) || r.notes.some((s) => s.includes('NaN')))
          throw Error('Invalid response.')
      }
      statuses.push(labels[k] + ' · Passed')
    } catch (e) {
      statuses.push(labels[k] + ' · ' + e.message)
    }
  }
  change(statuses.join('\n'))
}
