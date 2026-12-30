import spectrum from './weights.mjs'
const basis = Array.from({ length: 8 }, (_, i) =>
  Array.from(
    { length: 8 },
    (_, x) => Math.cos((Math.PI * i * (x + 0.5)) / 8) * (i ? 0.5 : Math.sqrt(1 / 8)),
  ),
)
// Average absolute orthonormal DCT coefficients across non-overlapping 8x8 tiles.
export function spectral(rgb) {
  const band = new Float64Array(64),
    tmp = new Float64Array(64),
    tile = new Float64Array(64)
  const size = 224 * 224
  for (let y = 0; y < 224; y += 8)
    for (let x = 0; x < 224; x += 8) {
      for (let r = 0; r < 8; r++)
        for (let c = 0; c < 8; c++) {
          const i = (y + r) * 224 + x + c
          tile[r * 8 + c] =
            127.5 * (1 + 0.299 * rgb[i] + 0.587 * rgb[i + size] + 0.114 * rgb[i + 2 * size])
        }
      for (let i = 0; i < 64; i++) {
        let s = 0
        for (let j = 0; j < 8; j++) s += basis[i >> 3][j] * tile[j * 8 + (i % 8)]
        tmp[i] = s
      }
      for (let i = 0; i < 64; i++) {
        let s = 0
        for (let j = 0; j < 8; j++) s += basis[i % 8][j] * tmp[(i & 56) + j]
        band[i] += Math.abs(s)
      }
    }
  const z = spectrum.weight.reduce((v, w, i) => v + w * Math.log1p(band[i + 1] / 784), spectrum.bias)
  return 1 / (1 + Math.exp(-z))
}
export async function metadata(file) {
  let info = 'Camera and editor tags not found',
    proof = 'No embedded marker found'
  try {
    const x = await (
      await import('./exif.mjs')
    ).parse(file, { pick: ['Make', 'Model', 'Software', 'DateTimeOriginal'] })
    const keys = ['Make', 'Model', 'Software', 'DateTimeOriginal'].filter((k) => x?.[k])
    if (keys.length) info = 'Tags present · ' + keys.join(', ') + '. Tags can be changed.'
  } catch {
    info = 'Could not read tags'
  }
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (new TextDecoder('latin1').decode(bytes).toLowerCase().includes('c2pa')) {
    try {
      proof = await (await import('./credentials.mjs')).credential(file)
    } catch {
      proof = 'Marker present · could not verify locally'
    }
  }
  return ['EXIF · ' + info, 'C2PA · ' + proof]
}
export function faceInput(src) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 640
  const ctx = canvas.getContext('2d'),
    scale = 640 / Math.max(src.width, src.height)
  ctx.drawImage(src, 0, 0, scale * src.width, scale * src.height)
  const rgba = ctx.getImageData(0, 0, 640, 640).data,
    n = 640 * 640,
    input = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) input[i + n * k] = rgba[4 * i + 2 - k]
  return input
}
export function faceCrop(src, box) {
  const { width: w, height: h } = src
  const scale = Math.max(w, h) / 640
  const side = Math.min(w, h, Math.round(Math.max(box.w, box.h) * 1.38 * scale))
  if (side < 96 || box.x * scale >= w || box.y * scale >= h || side * side > 0.96 * w * h) return null
  return createImageBitmap(
    src,
    Math.max(0, Math.min(w - side, Math.round(box.x * scale - side / 2))),
    Math.max(0, Math.min(h - side, Math.round(box.y * scale - side / 2))),
    side,
    side,
  )
}
export function delta(a, b) {
  let change = 0
  for (let i = 0; i < a.length; i += 7) change += Math.abs(a[i] - b[i])
  return (100 * change) / (2 * Math.ceil(a.length / 7))
}
