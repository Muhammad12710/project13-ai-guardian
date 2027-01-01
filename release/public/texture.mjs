// Measure native-resolution pixels, independent of EXIF, file format, and aspect ratio.
// Both the browser and training pipeline use this module without resizing the patch.
export function patchRect(width, height, fraction = 2) {
  const side = Math.min(192, Math.floor(Math.min(width, height) / 8) * 8)
  if (side < 48) throw Error('Patch too small')
  return {
    x: Math.floor(((width - side) * fraction) / 32) * 8,
    y: Math.floor(((height - side) * fraction) / 32) * 8,
    side,
  }
}
export function getPatch(bitmap, fraction = 2) {
  const { x, y, side } = patchRect(bitmap.width, bitmap.height, fraction)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = side
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, side, side)
  ctx.drawImage(bitmap, x, y, side, side, 0, 0, side, side)
  return ctx.getImageData(0, 0, side, side).data
}
function ratio(x, y) {
  return x / (y + 1e-8)
}
const basis = Array.from(
  { length: 64 },
  (_, p) => Math.cos((Math.PI * (p >> 3) * ((p % 8) + 0.5)) / 8) * (p >> 3 ? 0.5 : Math.sqrt(1 / 8)),
)
function bands(a, w, out) {
  const tmp = new Float64Array(64),
    amp = new Float64Array(64),
    tile = new Float64Array(64),
    normalized = new Float64Array(64)
  for (let y = 0; y < w; y += 8)
    for (let x = 0; x < w; x += 8) {
      for (let i = 0; i < 64; i++) {
        let s = 0
        for (let j = 0; j < 8; j++) s += basis[(i & 56) + j] * a[(y + j) * w + x + (i % 8)]
        tmp[i] = s
      }
      let energy = 0
      for (let i = 1; i < 64; i++) {
        let s = 0
        for (let j = 0; j < 8; j++) s += basis[(i % 8) * 8 + j] * tmp[(i & 56) + j]
        tile[i] = Math.abs(s)
        amp[i] += tile[i]
        energy += tile[i]
      }
      for (let i = 1; i < 64; i++) normalized[i] += tile[i] / (energy + 1)
    }
  // Pool bands at adjacent frequencies and across orientations.
  const pools = new Float64Array(15),
    fractions = new Float64Array(15)
  for (let i = 1; i < 64; i++) {
    const k = (i >> 3) + (i % 8)
    pools[k] += amp[i]
    fractions[k] += normalized[i]
  }
  for (let k = 1; k < 15; k++)
    out.push(
      pools[k] / (w * w),
      fractions[k] / (w * w),
      ratio(pools[k], pools[k - 1] + (pools[k + 1] || 0)),
    )
}
function residuals(p, w, out) {
  const n = w * w
  const stats = new Float64Array(10),
    block = new Float64Array(8)
  const hp = new Float64Array(n)
  for (let y = 1; y < w - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x,
        a = p[i],
        dx = a - p[i - 1],
        dy = a - p[i - w],
        h = dx + a - p[i + 1],
        v = dy + a - p[i + w]
      const z = h + v,
        mag = Math.abs(z),
        grad = Math.abs(dx) + Math.abs(dy)
      hp[i] = z
      stats[0] += grad
      stats[1] += mag
      stats[2] += z * z
      stats[3] += Math.abs(h) + Math.abs(v)
      stats[4] += Math.abs(dx - p[i - w] + p[i - w - 1])
      stats[5] += +(mag < 0.5)
      stats[6] += +(grad < 0.5)
      stats[7] += Math.min(mag, 4)
      stats[8] += Math.min(grad, 4)
      stats[9] += Math.abs(h - v)
      block[x % 8] += Math.abs(dx)
      block[y % 8] += Math.abs(dy)
    }
  for (const v of stats) out.push(v / n)
  out.push(
    ratio(stats[1], stats[0]),
    ratio(stats[1] ** 2, n * stats[2]),
    ratio(stats[3], stats[0]),
    ratio(stats[4], stats[1]),
    ratio(stats[7], stats[8]),
    ratio(stats[9], stats[3]),
  )
  out.push(
    ratio(block[0], stats[0]),
    ratio(block[0] + block[2] + block[4] + block[6], stats[0]),
    ratio(Math.max(...block) - Math.min(...block), stats[0]),
  )
  for (const d of [1, 2, 3, 4, 7, 8, 16]) {
    let c = 0,
      f = 0,
      m = 0
    for (let y = d + 1; y < w - 1; y++)
      for (let x = d + 1; x < w - 1; x++) {
        const i = y * w + x,
          z = hp[i]
        c += z * (hp[i - d] + hp[i - w * d])
        f += z * hp[i - d - w * d]
        m += Math.abs(p[i] - p[i - d]) + Math.abs(p[i] - p[i - w * d])
      }
    out.push(ratio(c, 2 * stats[2]), ratio(f, stats[2]), ratio(m, stats[0]))
  }
  return stats
}
export function features(rgba) {
  const n = rgba.length / 4,
    w = Math.sqrt(n)
  if (!Number.isInteger(w) || w % 8 || w < 48 || w > 192) throw Error('Invalid pixel patch')
  const gray = new Float64Array(n),
    chroma = new Float64Array(n),
    opponent = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    const r = rgba[4 * i],
      g = rgba[4 * i + 1],
      b = rgba[4 * i + 2]
    gray[i] = (r + 2 * g + b) / 4
    chroma[i] = (r + b) / 2 - g
    opponent[i] = r - b
  }
  const out = []
  const lum = residuals(gray, w, out),
    c1 = residuals(chroma, w, out),
    c2 = residuals(opponent, w, out)
  for (let i = 0; i < lum.length; i++)
    out.push(ratio(c1[i], lum[i]), ratio(c2[i], lum[i]), ratio(c1[i], c2[i]))
  bands(gray, w, out)
  bands(chroma, w, out)
  bands(opponent, w, out)
  return out
}

// A second field of view: preserve the centre and average exact pixel areas.
// Integer weights give the same result as the offline evaluation.
export function wideRect(width, height) {
  const side = Math.min(1024, Math.floor(Math.min(width, height) / 8) * 8)
  return { x: Math.floor((width - side) / 2), y: Math.floor((height - side) / 2), side }
}
export function getWide(bitmap) {
  const { x, y, side } = wideRect(bitmap.width, bitmap.height)
  const cvs = document.createElement('canvas')
  cvs.width = cvs.height = side
  const ctx = cvs.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, side, side)
  ctx.drawImage(bitmap, x, y, side, side, 0, 0, side, side)
  return reducePatch(ctx.getImageData(0, 0, side, side).data)
}
export function reducePatch(p) {
  const w = Math.sqrt(p.length / 4),
    s = 192
  if (w <= s) return p
  const out = new Uint8Array(s * s * 4)
  for (let y = 0; y < s; y++)
    for (let x = 0; x < s; x++) {
      let r = 0,
        g = 0,
        b = 0
      const top = y * w,
        left = x * w
      for (let j = Math.floor(top / s); j * s < top + w; j++) {
        const h = Math.min(top + w, (j + 1) * s) - Math.max(top, j * s)
        for (let i = Math.floor(left / s); i * s < left + w; i++) {
          const weight = h * (Math.min(left + w, (i + 1) * s) - Math.max(left, i * s)),
            k = (j * w + i) * 4
          r += weight * p[k]
          g += weight * p[k + 1]
          b += weight * p[k + 2]
        }
      }
      const idx = (y * s + x) * 4
      out[idx] = Math.round(r / (w * w))
      out[idx + 1] = Math.round(g / (w * w))
      out[idx + 2] = Math.round(b / (w * w))
      out[idx + 3] = 255
    }
  return out
}
