import { setupPrivacy } from './attribution.mjs'
import { loadList, setupReport } from './domains.mjs'
import { labels, examples, assess } from './checks.mjs'
import { media, validate, scanMedia } from './media.mjs'
import { fanPage, activateFanPage } from './fan.mjs'
import { pages, guides } from './pages.mjs'
const $ = (s) => document.querySelector(s)
const icon = (name) => '<svg aria-hidden="true" class="i"><use href="icons.svg#' + name + '"/></svg>'
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
document.querySelectorAll('[data-icon]').forEach((el) => (el.outerHTML = icon(el.dataset.icon)))
const types = ['link', 'image', 'audio-lines', 'video', 'ticket', 'shopping-bag', 'file-text']
const names = ['link', 'image', 'audio', 'video', 'tickets', 'merch', 'message']
const form = $('form'),
  output = $('#output'),
  notice = $('#notice'),
  dialog = $('dialog')
let k = 0,
  file,
  task,
  lastReport = '',
  sample = false
let totals = Array.from({ length: labels.length }, () => [0, 0])
try {
  const old = JSON.parse(localStorage.getItem('swiftie:counts:v1'))
  if (
    Array.isArray(old) &&
    old.length === labels.length &&
    old.every(
      (v) => Array.isArray(v) && v.length === 2 && v.every((n) => Number.isSafeInteger(n) && n >= 0),
    )
  )
    totals = old
} catch {}
function record(level) {
  totals[k][0]++
  if (level !== 'neutral') totals[k][1]++
  try {
    localStorage.setItem('swiftie:counts:v1', JSON.stringify(totals))
  } catch {}
}
$('.modes').innerHTML = labels
  .map((_, index) => [0, 6, 4, 5, 1, 2, 3][index])
  .map(
    (i) =>
      '<button aria-pressed="false" data-k="' + i + '">' + icon(types[i]) + labels[i] + '</button>',
  )
  .join('')
function clearResult() {
  notice.textContent = ''
  output.hidden = true
  output.innerHTML = ''
  lastReport = ''
  if (task) {
    task.abort()
    task = null
  }
  if ($('#submit')) $('#submit').disabled = false
  if ($('#cancel')) $('#cancel').hidden = true
}
function render() {
  clearResult()
  sample = false
  file = null
  document
    .querySelectorAll('[data-k]')
    .forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.k) === k))
  let mediaType = media[k]
  const prompt =
    k === 6
      ? 'Direct message'
      : k === 4
        ? 'Ticket listing or seller message'
        : 'Merch listing or seller message'
  form.innerHTML =
    (k > 3
      ? '<label>' +
        prompt +
        '<textarea spellcheck="false" autocomplete="off" maxlength="4000" id="listing" rows="3" placeholder="Paste English text. Remove names, payment details and ticket codes."></textarea></label>'
      : '') +
    '<div class="row">' +
    (k === 6
      ? ''
      : mediaType
        ? '<input hidden type="file" id="file" accept="' +
          mediaType[0] +
          '"><button class="drop" type="button" id="drop">' +
          icon('cloud-upload') +
          '<span><b id="fileName">Choose or drop ' +
          (k === 2 ? 'an audio file' : k === 1 ? 'an image' : 'a video') +
          '</b><small>' +
          mediaType[1] +
          ' · Max ' +
          mediaType[2] +
          ' MB</small></span></button>'
        : '<div class="field">' +
          icon('link') +
          '<input type="text" id="url" inputmode="url" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" aria-label="Website address" maxlength="4096" placeholder="' +
          (k === 0 ? 'Paste a link here…' : 'Listing URL (optional)') +
          '"></div>') +
    '<button id="submit" class="primary">' +
    'Check ' +
    names[k] +
    '</button></div>' +
    (mediaType
      ? '<p class="hint">' +
        [
          '',
          'Use the original photo if possible. Cropping and resaving can change the result.',
          'Use 4.1–180 seconds of clear speech without music.',
          'Use a 0.5–600 second clip. 5–13 frames. Audio for supported clips of 4.1–60s up to 15 MB.',
        ][k] +
        ' First scan downloads about ' +
        (k === 1 ? '12' : k === 2 ? '13' : '112') +
        ' MB for local analysis.' +
        (k === 1 ? ' Embedded credentials may need another 9 MB.' : '') +
        '</p>'
      : '') +
    '<div class="meta"><span>' +
    icon('lock-keyhole') +
    'On-device checks</span>' +
    (mediaType
      ? '<button type="button" class="text" data-page="method">' +
        icon('circle-help') +
        'How it works</button>'
      : '<button class="text" id="example" type="button">Try an example</button>') +
    '</div><button type="button" id="cancel" class="text" hidden>Cancel scan</button>'
  if (mediaType) {
    const drop = $('#drop')
    const choose = (f) => {
      clearResult()
      file = null
      $('#fileName').textContent = 'Choose another file'
      try {
        validate(k, f)
        file = f
        $('#fileName').textContent = f.name
      } catch (e) {
        notice.textContent = e.message
      }
    }
    drop.onclick = () => $('#file').click()
    $('#file').onchange = (e) => choose(e.target.files[0])
    drop.ondragover = (e) => {
      e.preventDefault()
      drop.classList.add('drag')
    }
    drop.ondragleave = () => drop.classList.remove('drag')
    drop.ondrop = (e) => {
      e.preventDefault()
      drop.classList.remove('drag')
      choose(e.dataTransfer.files[0])
    }
  } else {
    $('#example').onclick = () => {
      if ($('#url')) $('#url').value = k === 0 ? examples[k] : ''
      if (k > 3) $('#listing').value = examples[k]
      sample = true
      form.requestSubmit()
    }
  }
  $('#cancel').onclick = clearResult
}
form.oninput = () => {
  sample = false
  clearResult()
}
form.onsubmit = async (e) => {
  e.preventDefault()
  clearResult()
  const run = new AbortController()
  task = run
  $('#submit').disabled = true
  $('#cancel').hidden = !media[k]
  try {
    const change = (msg) => {
      if (task === run) notice.textContent = msg
    }
    const address = $('#url')?.value || ''
    const listing = $('#listing')?.value || ''
    let reviewed
    if (!media[k] && !sample && (address.trim() || /https?:\/\//i.test(listing))) {
      change('Loading the community list…')
      reviewed = await loadList()
      if (task !== run) return
    }
    const result = media[k]
      ? await scanMedia(k, file, change, run.signal)
      : assess(k, address, listing, reviewed)
    if (task !== run) return
    if (!sample) record(result.level)
    showResult(result)
  } catch (e) {
    if (task === run) notice.textContent = e.message || 'Unable to scan. Please try again.'
  } finally {
    if (task === run) {
      task = null
      $('#submit').disabled = false
      $('#cancel').hidden = true
    }
  }
}
function showResult(r) {
  notice.textContent = ''
  let lines = [...r.signals, ...r.notes]
  const title = (sample ? 'Example · ' : '') + r.title
  lastReport = [
    'Swiftie Check',
    new Date().toISOString(),
    labels[k] + ' scan',
    title,
    r.summary,
    ...lines,
    r.action,
    r.limit,
  ].join('\n')
  output.innerHTML =
    '<div class="verdict ' +
    r.level +
    '">' +
    icon(r.level === 'neutral' ? 'info' : 'triangle-alert') +
    esc(title) +
    '</div><p>' +
    esc(r.summary) +
    '</p>' +
    (r.bars
      ? '<section class="meters"><h3>Signal strength <small>0 – 100</small></h3>' +
        r.bars
          .map(
            ([label, v]) =>
              '<div><span>' +
              esc(label) +
              '</span><b>' +
              (v * 100).toFixed(1) +
              '</b><meter aria-label="' +
              esc(label) +
              '" value="' +
              v +
              '" min="0" max="1"></meter></div>',
          )
          .join('') +
        '<a href="/radar/#benchmark">See detector test results ↗</a></section>'
      : '') +
    '<ul>' +
    (r.bars ? r.notes : lines).map((x) => '<li>' + esc(x) + '</li>').join('') +
    '</ul><h3>What to do next</h3><p>' +
    esc(r.action) +
    '</p><p class="fine">' +
    esc(r.limit) +
    '</p><div class="actions"><button class="outline" data-page="report">' +
    icon('flag') +
    'Report a scam</button><button class="outline" id="download">' +
    icon('download') +
    'Save result</button><button class="text bare" id="reset">' +
    icon('rotate-ccw') +
    'New scan</button></div>'
  output.hidden = false
  output.focus({ preventScroll: true })
  output.scrollIntoView({ block: 'nearest' })
  $('#reset').onclick = () => {
    render()
    ;($('#url') || $('#listing') || $('#drop')).focus()
  }
  $('#download').onclick = () => {
    const a = document.createElement('a')
    a.download = 'SwiftieCheck-' + names[k] + '.txt'
    a.href = URL.createObjectURL(new Blob([lastReport], { type: 'text/plain' }))
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 3000)
  }
}
const sketches = [
  '<g transform="rotate(-15 26 24)"><path d="M4 12L49 11L50 20C42 21 42 29 50 30L50 38L4 39L4 30C11 29 11 21 4 21Z"/><path d="M34 13v3m0 5v3m0 5v3m0 4v2M20 17L22 23L29 23L24 26L25 33L20 29L14 33L16 27L11 23L18 23Z"/></g>',
  '<path d="M4 24l1 6m5-13l1 17m5-25l2 30m4-23l1 15m5-6l1 6m4-19l2 29m4-19l2 12m4-17l1 14m5-9v6"/><path d="M37 5l1-3m4 8l6-5m-3 9l6-2"/>',
  '<g transform="rotate(9 26 23)"><path d="M9 15L42 13L47 42L7 43Z"/><path d="M17 20Q14 3 24 3Q33 1 34 19M15 21L19 20M32 19h4M26 34C9 27 23 20 26 27C30 19 43 26 26 34Z"/></g>',
]
$('.cards').innerHTML = guides
  .slice(0, 3)
  .map(
    ([title, desc], i) =>
      '<button class="card" data-page="guide' +
      i +
      '"><svg class="sketch" aria-hidden="true" viewBox="0 0 54 49">' +
      sketches[i] +
      '</svg><span><strong>' +
      title +
      '</strong><small>' +
      desc +
      '</small></span>' +
      icon('chevron-right') +
      '</button>',
  )
  .join('')
function showPage(page) {
  let [title, html] = fanPage(page) || pages(page, totals, icon)
  $('#modalTitle').textContent = title
  $('#content').innerHTML = html
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  $('#close').focus({ preventScroll: true })
  if (page === 'privacy') setupPrivacy($('#visit-toggle'))
  if (page === 'domains') setupReport($('#content'))
  activateFanPage(page, $('#content'))
  if (page === 'stats' && $('#erase'))
    $('#erase').onclick = () => {
      $('#erase').textContent = 'Confirm reset'
      $('#erase').onclick = () => {
        totals = totals.map(() => [0, 0])
        try {
          localStorage.removeItem('swiftie:counts:v1')
        } catch {}
        showPage('stats')
      }
    }
}
$('#close').onclick = () => dialog.close()
dialog.onclick = (e) => {
  const r = dialog.getBoundingClientRect()
  if (
    e.target === dialog &&
    (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
  )
    dialog.close()
}
const menu = $('#menu')
function toggleNav(open) {
  $('#nav').classList.toggle('open', open)
  menu.setAttribute('aria-expanded', open)
}
menu.onclick = () => toggleNav(!$('#nav').classList.contains('open'))
document.addEventListener('click', (e) => {
  const btn = e.target.closest('a,button')
  if (btn !== menu) toggleNav(false)
  if (!btn) return
  if (btn.dataset.page) showPage(btn.dataset.page)
  if (btn.dataset.k != null && +btn.dataset.k !== k) {
    k = +btn.dataset.k
    render()
  }
  if (btn.matches('a[href="#scanner"]')) {
    e.preventDefault()
    if (location.hash !== '#scanner') location.hash = 'scanner'
    window.scrollTo(0, 0)
  }
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') toggleNav(false)
})
document.addEventListener('drop', (e) => e.preventDefault())
document.addEventListener('dragover', (e) => e.preventDefault())
function highlight() {
  let below = $('#guides').getBoundingClientRect().top < innerHeight * 0.55 && scrollY > 80
  document
    .querySelectorAll('nav a')
    .forEach((a, i) => a.classList.toggle('active', a.hash === (below ? '#guides' : '#scanner')))
}
window.addEventListener('scroll', highlight, { passive: true })
render()
highlight()
function openSharedPage() {
  if (['#quiz', '#help', '#report', '#domains', '#privacy'].includes(location.hash)) {
    const page = location.hash.slice(1)
    history.replaceState(null, '', location.pathname)
    showPage(page)
  }
}
window.addEventListener('hashchange', openSharedPage)
openSharedPage()
let diagnostic
dialog.addEventListener('close', () => {
  diagnostic?.abort()
  if (!dialog.open) $('#content').replaceChildren()
})
dialog.addEventListener('click', async (e) => {
  if (e.target.id !== 'diagnose') return
  const btn = e.target,
    log = $('#diagnostic')
  btn.disabled = true
  diagnostic = new AbortController()
  try {
    const { diagnose } = await import('./diagnostics.mjs')
    await diagnose((text) => {
      log.textContent = text
      log.scrollIntoView({ block: 'nearest' })
    }, diagnostic.signal)
  } catch (e) {
    log.textContent = e.message
  } finally {
    btn.disabled = false
  }
})
