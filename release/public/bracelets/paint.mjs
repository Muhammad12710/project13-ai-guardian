import { count, colors, charms, rare } from './design.mjs'
const tau = Math.PI * 2
const circle = (g, x, y, r, fill) => {
  g.beginPath()
  g.arc(x, y, r, 0, tau)
  g.fillStyle = fill
  g.fill()
}
function mix(hex, amount) {
  const channel = (i) =>
    Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - Math.abs(amount)) + 255 * Math.max(amount, 0))
  return 'rgb(' + [1, 3, 5].map(channel).join(',') + ')'
}
function gradient(grad, stops) {
  stops.forEach(([x, c]) => grad.addColorStop(x, c))
  return grad
}
function metal(g, r, gold) {
  const shade = gold
    ? ['#805020', '#ffde86', '#fffde0', '#c08737', '#74431c', '#ffeb9a', '#a36426']
    : ['#6a6570', '#dae0e8', '#fff', '#a6a6af', '#545362', '#f6f9ff', '#797986']
  return gradient(
    g.createLinearGradient(-r, -r, r, r),
    shade.map((c, i) => [i / (shade.length - 1), c]),
  )
}
function shade(g, blur, offset, alpha) {
  g.shadowColor = 'rgba(56,27,21,' + alpha + ')'
  g.shadowOffsetY = offset
  g.shadowOffsetX = offset * 0.5
  g.shadowBlur = blur
}
function gem(g, id, i) {
  const base = colors[id][1],
    r = 36 + Math.sin(i * 9) * 1.35
  g.save()
  shade(g, 11, 12, 0.27)
  circle(g, 0, 0, r, mix(base, -0.31))
  g.restore()
  g.save()
  shade(g, 4, 3, 0.26)
  circle(g, 0, 0, r, mix(base, -0.18))
  g.restore()
  const light = gradient(g.createRadialGradient(-12, -16, 1, -7, -8, r * 1.3), [
    [0, mix(base, 0.67)],
    [0.24, mix(base, 0.35)],
    [0.55, base],
    [0.84, mix(base, -0.28)],
    [0.98, mix(base, 0.06)],
    [1, mix(base, -0.18)],
  ])
  circle(g, 0, 0, r, id === 5 || id === 15 ? metal(g, r, id === 5) : light)
  if (i % 4 === 2 && ![5, 15].includes(id)) {
    for (let j = 0; j < 12; j++) {
      const a = (tau * j) / 12 + i,
        b = a + tau / 12
      g.beginPath()
      g.moveTo(Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56)
      g.lineTo(Math.cos(b) * r, Math.sin(b) * r)
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r)
      g.fillStyle = j % 3 === 0 ? '#33132428' : '#fff4'
      g.fill()
    }
  }
  g.save()
  g.rotate(-0.65)
  g.beginPath()
  g.ellipse(1, -23, 13, 5, 0, 0, tau)
  g.fillStyle = '#ffffffa8'
  g.fill()
  circle(g, -15, -19, 3, '#fffd')
  g.beginPath()
  g.arc(0, 0, r - 5, 0.46, 1.96)
  g.lineWidth = 3
  g.strokeStyle = '#fff5'
  g.stroke()
  g.restore()
}
function glyph(g, ch, r, color) {
  g.save()
  g.scale(r, r)
  g.beginPath()
  if (ch === '♥') {
    g.moveTo(0, 0.88)
    g.bezierCurveTo(-0.12, 0.69, -1, 0.25, -1, -0.32)
    g.bezierCurveTo(-1, -0.96, -0.26, -1, 0, -0.51)
    g.bezierCurveTo(0.26, -1, 1, -0.96, 1, -0.32)
    g.bezierCurveTo(1, 0.25, 0.12, 0.69, 0, 0.88)
  } else if (ch === '☾') {
    g.arc(0, 0, 1, 0.55, 4.71)
    g.bezierCurveTo(-0.65, -0.11, 0.2, 0.88, 0.86, 0.53)
  } else {
    const n = ch === '★' ? 10 : 8
    for (let j = 0; j < n; j++) {
      const a = (j * tau) / n - Math.PI / 2,
        k = j % 2 ? (n === 10 ? 0.48 : 0.3) : 1
      g.lineTo(Math.cos(a) * k, Math.sin(a) * k)
    }
  }
  g.fillStyle = color
  g.fill(ch === '☾' ? 'evenodd' : 'nonzero')
  g.restore()
}
function letter(g, ch, a, i) {
  g.save()
  g.rotate(-a + 0.023 * Math.sin(7 * i))
  g.beginPath()
  g.roundRect(-36, -37, 72, 77, 17)
  g.fillStyle = '#c1ac99'
  g.save()
  shade(g, 10, 9, 0.38)
  g.fill()
  g.restore()
  g.beginPath()
  g.roundRect(-36, -38, 72, 73, 16)
  g.fillStyle = gradient(g.createLinearGradient(-28, -28, 27, 35), [
    [0, '#fff'],
    [0.5, '#fffdf7'],
    [0.92, '#f4e9d8'],
    [1, '#d5c9b8'],
  ])
  g.fill()
  g.strokeStyle = '#fff9'
  g.lineWidth = 2
  g.stroke()
  if (charms.includes(ch)) glyph(g, ch, 23, '#b53740')
  else {
    g.font = 'bold 49px Arial, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = '#272327'
    g.fillText(ch, 0, 2, 57)
  }
  g.restore()
}
export function layout(d) {
  const text = Array.from(d.t)
  return Array.from({ length: count }, (_, i) => {
    const a = (tau * (i - (text.length - 1) / 2)) / count,
      radius = 413 + 2 * Math.sin(4 * i)
    return { i, a, x: 600 + Math.sin(a) * radius, y: 565 + Math.cos(a) * radius, letter: text[i] }
  })
}
export function paint(g, d, { selected = -1, card = false, scale = 1 } = {}) {
  g.save()
  g.clearRect(0, 0, g.canvas.width, g.canvas.height)
  g.scale(scale, scale)
  if (card) {
    g.fillStyle = gradient(g.createLinearGradient(0, 0, 1200, 1200), [
      [0, '#fffcf6'],
      [1, mix(colors[parseInt(d.p[22], 20)][1], 0.82)],
    ])
    g.fillRect(0, 0, 1200, 1200)
    g.textAlign = 'center'
    g.fillStyle = '#332828'
    g.font = 'italic 44px Georgia,serif'
    g.fillText('Swiftie Check', 600, 82)
    g.font = 'bold 23px Arial,sans-serif'
    g.fillText('swiftie-check.pages.dev' + (d.c ? '   /   ' + d.c : ''), 600, 1180)
  }
  const rows = layout(d)
  g.beginPath()
  g.arc(600, 565, 411, 0, tau)
  g.lineWidth = 6
  g.strokeStyle = '#b09c71'
  g.stroke()
  // Small fluted spacers sit between the beads, underneath the larger letter tiles.
  for (const { a } of rows) {
    g.save()
    g.translate(600, 565)
    g.rotate(-a - Math.PI / count)
    g.translate(0, 411)
    g.fillStyle = metal(g, 16, true)
    g.beginPath()
    g.roundRect(-6, -23, 12, 46, 6)
    g.fill()
    g.restore()
  }
  for (const { x, y, i, a, letter: ch } of rows) {
    g.save()
    g.translate(x, y)
    if (ch && ch !== ' ') letter(g, ch, a, i)
    else gem(g, parseInt(d.p[i], 20), i)
    if (i === selected) {
      g.beginPath()
      g.arc(0, 0, 47, 0, tau)
      g.lineWidth = 4
      g.strokeStyle = '#342c27'
      g.stroke()
    }
    g.restore()
  }
  g.save()
  g.translate(600, 565)
  if (card) {
    g.fillStyle = '#332828'
    g.font = 'italic 81px Georgia,serif'
    g.fillText(rare(d) ? (d.t==='FEARLESS 13'?'Fearless':'Guardian') : 'For you', 0, 18)
    g.fillStyle = '#ac4132'
    g.font = 'bold 22px Arial,sans-serif'
    g.fillText('✦   13   ✦', 0, 76)
  }
  if (rare(d)) {
    for (let i = 0; i < 13; i++) {
      g.save()
      g.rotate((i * tau) / 13)
      g.translate(0, -211)
      glyph(g, '✦', 12, '#bc8530')
      g.restore()
    }
  }
  g.restore()
  g.save()
  g.translate(600, 1016)
  g.rotate(-0.11)
  g.lineWidth = 8
  g.strokeStyle = metal(g, 26, true)
  g.beginPath()
  g.ellipse(0, 18, 15, 27, 0, 0, tau)
  g.stroke()
  g.translate(0, 76)
  g.save()
  shade(g, 9, 7, 0.28)
  circle(g, 0, 0, 47, metal(g, 47, true))
  g.restore()
  circle(g, 0, 0, 39, '#986327')
  circle(g, 0, 0, 36, rare(d) ? '#132648' : '#fff6df')
  glyph(g, charms[d.s], 26, rare(d) ? '#ffd679' : '#b1332a')
  g.restore()
  g.restore()
}
