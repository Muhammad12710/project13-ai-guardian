import {
  make,
  clean,
  encode,
  decode,
  colors,
  charms,
  eras,
  words,
  countries,
  rare,
  special,
  keep,
  collection,
  storeKey,
} from './design.mjs'
import { paint, layout } from './paint.mjs'
const $ = (id) => document.getElementById(id)
const countryNames =
  typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : { of: (code) => code }
const countryOf = (d) => (d.c ? countryNames.of(d.c) : '')
const ctx = $('ring').getContext('2d')
const previous = []
let design = make(6, 'SWIFTIE'),
  selected = -1,
  color = 1,
  kind = 'Made'
const msg = (str) => ($('note').textContent = str)
const opt = (id, name, value) => $(id).add(new Option(name, value))
eras.forEach(([name], i) => opt('era', name, i))
countries
  .map((c) => [countryNames.of(c), c])
  .sort((a, b) => a[0].localeCompare(b[0], 'en'))
  .forEach(([name, c]) => opt('country', name, c))
charms.forEach((ch, i) => {
  opt('charm', ch + '  ' + ['Heart', 'Star', 'Spark', 'Moon'][i], i)
  const b = document.createElement('button')
  b.textContent = ch
  b.title = 'Add ' + ch
  b.onclick = () => {
    const field = $('phrase')
    if (field.value.length >= 13 && field.selectionStart === field.selectionEnd)
      return msg('Remove a letter first. The limit is 13.')
    field.setRangeText(ch, field.selectionStart, field.selectionEnd, 'end')
    field.dispatchEvent(new Event('input'))
    field.focus()
  }
  $('symbols').append(b)
})
words.forEach((w) => opt('safe', w, w))
function paintColor(i, id) {
  const chars = [...design.p]
  chars[i] = id.toString(20)
  update({ ...design, p: chars.join('') })
}
colors.forEach(([name, value], i) => {
  const b = document.createElement('button')
  b.title = name
  b.setAttribute('aria-label', name)
  b.style.setProperty('--color', value)
  b.onclick = () => {
    color = i
    if (selected < 0) redraw()
    else paintColor(selected, color)
  }
  $('swatches').append(b)
})
function round() {
  return layout(design).filter((b) => !b.letter || b.letter === ' ')
}
function redraw() {
  paint(ctx, design, { selected })
  $('ring').setAttribute(
    'aria-label',
    eras[design.e][0] +
      ' bracelet reading ' +
      design.t +
      ', ' +
      ['heart', 'star', 'spark', 'moon'][design.s] +
      ' charm',
  )
  $('stamp').textContent = rare(design) ? design.t : eras[design.e][0]
  $('counter').textContent = $('phrase').value.length + ' / 13'
  $('undo').disabled = !previous.length
  $('beadNo').textContent = selected === -1 ? 'Pick a bead' : 'Bead ' + (selected + 1)
  $('paintLabel').textContent = 'Bead color · ' + colors[color][0]
  Array.from($('swatches').children).forEach((b, i) =>
    b.setAttribute('aria-pressed', String(i === color)),
  )
  $('save').textContent = collection().some((x) => encode(x.d) === encode(design)) ? 'Saved' : 'Keep it'

  if (!pending) tradePreview()
}
function update(next, source = 'Made', remember = true, typing = false) {
  if (remember && encode(design) !== encode(next)) {
    previous.push({ d: design, kind })
    if (previous.length > 60) previous.shift()
  }
  if (!pending && (next.t !== design.t || !remember))
    $('safe').value = words.includes(next.t) ? next.t : 'SWIFTIE'
  kind = source
  design = next
  $('era').value = design.e
  $('charm').value = design.s
  $('country').value = design.c
  if (!typing) $('phrase').value = design.t
  if (!round().some((x) => x.i === selected)) selected = -1
  $('incoming').hidden = kind !== 'Gift'
  $('incoming').textContent =
    'A bracelet for you' +
    (design.c ? ' from ' + countryOf(design) : '') +
    '. Keep it or remix your own.'
  $('manual').hidden = true
  msg('')
  redraw()
}
$('era').onchange = () => {
  const e = Number($('era').value)
  update(make(e, design.t === eras[design.e][1] ? eras[e][1] : design.t, design.s, design.c))
}
$('phrase').oninput = () => {
  const el = $('phrase'),
    raw = el.value
  const value = clean(raw)
  if (value !== raw) el.value = value
  selected = -1
  update({ ...design, t: value.trim() || '♥' }, 'Made', true, true)
  if (raw.toUpperCase() !== value) msg('Use letters A–Z, digits or the four symbols.')
}
$('phrase').onblur = () => {
  $('phrase').value = design.t
  redraw()
}
$('charm').onchange = () => update({ ...design, s: Number($('charm').value) })
$('country').onchange = () => update({ ...design, c: $('country').value })
$('album').onclick = () => update({ ...design, t: eras[design.e][1] })
$('undo').onclick = () => {
  const last = previous.pop()
  if (last) update(last.d, last.kind, false)
}
$('shuffle').onclick = () => {
  const choices = eras[design.e][2]
  update({
    ...design,
    p: Array.from(design.p, () => choices[Math.floor(Math.random() * choices.length)].toString(20)).join(
      '',
    ),
  })
}
$('fill').onclick = () => update({ ...design, p: color.toString(20).repeat(design.p.length) })
$('ring').onclick = (e) => {
  const r = e.currentTarget.getBoundingClientRect(),
    x = (1200 * (e.clientX - r.left)) / r.width,
    y = (1200 * (e.clientY - r.top)) / r.height
  const near = layout(design)
    .map((b) => ({ ...b, distance: Math.hypot(b.x - x, b.y - y) }))
    .sort((a, b) => a.distance - b.distance)[0]
  if (near.distance > 58) return
  if (near.letter && near.letter !== ' ') {
    $('phrase').focus()
    $('phrase').setSelectionRange(near.i, near.i + 1)
    return
  }
  selected = near.i
  paintColor(selected, color)
  selected = -1
  redraw()
}
function step(dir) {
  const pool = round(),
    i = pool.findIndex((x) => x.i === selected)
  selected = pool[i < 0 ? (dir === 1 ? 0 : pool.length - 1) : (i + dir + pool.length) % pool.length].i
  color = parseInt(design.p[selected], 20)
  redraw()
}
$('prev').onclick = () => step(-1)
$('next').onclick = () => step(1)
$('save').onclick = () => {
  try {
    if (rare(design) && !collection().some((x) => x.kind === 'Reward' && encode(x.d) === encode(design)))
      return msg('Earn this design in The 13 test.')
    const added = keep(design, kind)
    shelf()
    redraw()
    msg(added ? 'Saved to your collection on this browser.' : 'Already in your collection.')
  } catch (e) {
    msg(e.message.includes('full') ? e.message : 'Storage unavailable. Save a PNG or copy a gift link.')
  }
}
$('png').onclick = () => {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1200
  paint(canvas.getContext('2d'), design, { card: true })
  canvas.toBlob((blob) => {
    if (!blob) return msg('Could not export a picture. Try another browser.')
    const a = document.createElement('a')
    a.download = 'Swiftie-Check-Bracelet.png'
    a.href = URL.createObjectURL(blob)
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 15000)
    msg('PNG prepared. Check your downloads.')
  }, 'image/png')
}
$('send').onclick = async () => {
  const url = location.origin + '/bracelets/#gift=' + encode(design)
  try {
    await navigator.clipboard.writeText(url)
    msg('Link copied. Anyone with it can see this design.')
  } catch {
    $('manual').hidden = false
    $('manual').value = url
    $('manual').select()
    msg('Copy the link below. It contains your design.')
  }
}
const shelfObserver =
  typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(
        (entries) => {
          for (const row of entries)
            if (row.isIntersecting) {
              shelfObserver.unobserve(row.target)
              paint(row.target.getContext('2d'), decode(row.target.dataset.code), { scale: 0.3 })
            }
        },
        { rootMargin: '250px' },
      )
    : null
function shelf() {
  const items = collection(),
    places = new Set(items.map((x) => x.d.c).filter(Boolean))
  $('total').textContent = items.length
  $('places').textContent =
    items.length + ' saved · ' + places.size + (places.size === 1 ? ' country' : ' countries')
  shelfObserver?.disconnect()
  $('shelf').replaceChildren()
  $('unlock').textContent = items.some((x) => x.kind === 'Reward' && encode(x.d) === encode(design))
    ? 'Unlocked by completing The 13 test.'
    : 'Complete all 13 scenarios to unlock the gold and midnight edition.'
  for (const item of items) {
    const article = document.createElement('article')
    article.innerHTML =
      '<canvas width="360" height="360"></canvas><b></b><small></small><button class="text">Open</button><button class="text">Remove</button>'
    const [open, remove] = article.querySelectorAll('button')
    article.querySelector('b').textContent = item.d.t
    article.querySelector('small').textContent = [item.kind, countryOf(item.d)]
      .filter(Boolean)
      .join(' · ')
    const tile = article.querySelector('canvas')
    if (shelfObserver) {
      tile.dataset.code = encode(item.d)
      shelfObserver.observe(tile)
    } else paint(tile.getContext('2d'), item.d, { scale: 0.3 })
    open.onclick = () => {
      selected = -1
      update(item.d, item.kind)
      window.scrollTo(0, 0)
    }
    remove.onclick = () => {
      if (remove.textContent === 'Remove') {
        remove.textContent = 'Confirm removal'
        return
      }
      try {
        localStorage.setItem(
          storeKey,
          JSON.stringify(collection().filter((x) => encode(x.d) !== encode(item.d))),
        )
        shelf()
        redraw()
      } catch {
        $('storage').textContent = 'Could not update the collection. Check your browser settings.'
      }
    }
    $('shelf').append(article)
  }
}
let pending = false,
  busy = false
const swapKey = 'swiftie:pending:1'
function swapDesign() {
  return { ...design, t: $('safe').value }
}
function tradePreview() {
  const d = swapDesign()
  $('previewText').textContent =
    'You’ll send “' +
    d.t +
    '” · ' +
    eras[d.e][0] +
    (d.c ? ' · ' + countryOf(d) : '') +
    '. Your own lettering stays here.'
}
$('safe').onchange = tradePreview
function waiting(on) {
  pending = on
  $('withdraw').hidden = !on
  $('safe').disabled = on
  $('trade').textContent = on ? 'Check for a match' : 'Join random swap'
  if (!on) tradePreview()
}
async function swap(action) {
  if (busy) return
  busy = true
  const status = (t) => ($('state').textContent = t)
  $('trade').disabled = $('withdraw').disabled = true
  status('Checking the exchange…')
  try {
    let record = JSON.parse(localStorage.getItem(swapKey) || 'null')
    if (!record && action === 'join') {
      const key = Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
        n.toString(16).padStart(2, '0'),
      ).join('')
      record = { key, offer: encode(swapDesign()) }
      localStorage.setItem(swapKey, JSON.stringify(record))
    }
    if (!record) {
      waiting(false)
      status('No active swap on this device.')
      return
    }
    waiting(true)
    const post = async (action) => {
      const response = await fetch('/api/swap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Swiftie': 'swap' },
        body: JSON.stringify({ ...record, action }),
        credentials: 'omit',
        signal: AbortSignal.timeout(16000),
      })
      if (!response.ok) throw Error(response.status === 429 ? 'busy' : 'offline')
      return response.json()
    }
    const clear = () => {
      if (JSON.parse(localStorage.getItem(swapKey) || 'null')?.key === record.key)
        localStorage.removeItem(swapKey)
      waiting(false)
    }
    const r = await post(action)
    if (r.state === 'empty') {
      clear()
      status(
        action === 'cancel'
          ? 'Swap withdrawn.'
          : 'No open swap. Your previous request expired or was already collected.',
      )
    } else if (r.state === 'waiting') {
      const offered = decode(r.offer)
      $('previewText').textContent =
        'Waiting to trade “' +
        offered.t +
        '” · ' +
        eras[offered.e][0] +
        (offered.c ? ' · ' + countryOf(offered) : '')
      status('No match yet. Check here by ' + new Date(r.expires * 1000).toLocaleString('en') + '.')
    } else if (r.state === 'matched') {
      const gift = decode(r.received)
      if (!gift || !words.includes(gift.t)) throw Error('invalid')
      const added = keep(gift, 'Swap')
      shelf()
      redraw()
      await post('claim')
      clear()
      status(
        'Matched! “' +
          gift.t +
          '”' +
          (gift.c ? ' from ' + countryOf(gift) : '') +
          (added ? ' is now in your collection.' : ' was already in your collection.'),
      )
    } else throw Error('offline')
  } catch (e) {
    if (e.message === 'busy') {
      localStorage.removeItem(swapKey)
      waiting(false)
      status('Exchange busy. Try again in 10 minutes.')
    } else if (e.message.includes('full')) status(e.message)
    else if (e.name === 'SecurityError' || e.name === 'QuotaExceededError')
      status('Please enable browser storage to trade.')
    else status('Could not confirm the swap. Retry here with a connection.')
  } finally {
    busy = false
    $('trade').disabled = $('withdraw').disabled = false
  }
}
$('trade').onclick = () => swap(pending ? 'check' : 'join')
$('withdraw').onclick = () => swap('cancel')
function loadGift() {
  if (!location.hash.startsWith('#gift=')) return
  const gift = decode(location.hash.slice(6))
  if (gift) update(gift, 'Gift')
  else msg('This gift link is incomplete. Ask your friend for a new link.')
}
paint($('prize').getContext('2d'), special, { scale: 0.25 })
update(design)
shelf()
loadGift()
addEventListener('hashchange', loadGift)
addEventListener('storage', () => {
  shelf()
  redraw()
})
try {
  if (localStorage.getItem(swapKey)) swap('check')
} catch {
  $('storage').textContent = 'Storage unavailable. Save a picture or copy a link instead.'
}
