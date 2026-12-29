const view = document.querySelector('#monitor')
const $ = (selector) => view.querySelector(selector)
const icon = (name) => '<svg class="i" aria-hidden="true"><use href="icons.svg#' + name + '"/></svg>'
const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const date = (t, long = false) =>
  t
    ? new Date(t).toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        ...(long ? { hour: '2-digit', minute: '2-digit' } : {}),
      })
    : 'Never'
const day = 86400000
let reviewing = new Set(),
  snapshot,
  busy = false,
  limit = 8,
  timer,
  filtered = []
try {
  reviewing = new Set(JSON.parse(localStorage.getItem('p13:review') || '[]'))
} catch {}
view.innerHTML = `
<section class="watch-title"><div><h1>Threat <em>dashboard.</em></h1>
<p>News and phishing reports related to Taylor Swift and her fans.</p></div>
<button type="button" id="refresh" class="outline">${icon('rotate-ccw')} Refresh feeds</button></section>
<p role="status" id="feed-status"></p>
<details class="sources"><summary id="source-line">Reading sources…</summary><div id="source-rows"></div></details>
<div id="feed-body" hidden>
<section class="watch-top"><div class="metric"><span>Headlines</span><strong id="articles"></strong><small>Unique reports</small></div>
<div class="metric"><span>Domain matches</span><strong id="domains"></strong><small>OpenPhish listings</small></div>
<div class="metric"><span>To review</span><strong id="queue"></strong><small>On this device</small></div>
<div class="plot"><div><strong>Activity</strong><select aria-label="Date range" id="days"><option value="1">24 hours</option><option value="7">7 days</option><option value="30">30 days</option><option value="90">90 days</option><option value="366" selected>Past year</option></select></div><div id="bars"></div><div class="ends"><span></span><span>Today</span></div></div></section>
<div id="watch-note">Counts reflect reports, not verified incidents. Articles use publication dates. Domains use first detection dates.</div>
<div class="feed-title"><h2>Review feed</h2><button id="export" class="text">${icon('download')} Save filtered list</button></div>
<div class="filters"><div class="field">${icon('search')}<input type="search" id="query" aria-label="Search reports" placeholder="Search headlines and sources"></div>
<select id="topic" aria-label="Filter by topic"><option value="">All topics</option>${['Tickets', 'Synthetic media', 'Phishing', 'Merch', 'Impersonation', 'Giveaways', 'Other scams'].map((c) => '<option>' + c + '</option>').join('')}</select>
<select id="review" aria-label="Review status"><option value="">All statuses</option><option value="todo">To review</option><option value="done">Reviewed</option></select></div>
<div class="feed-caption"><span id="count"></span><span>Newest first</span></div>
<div id="results"></div><button class="outline" id="more">Show more</button></div>
<p class="endnote">This private reader checks public headlines and a phishing feed. It does not scan the media behind articles or submit complaints. Use the <a href="#scanner">scanner</a> to inspect a file you have permission to check. Review choices stay on this device.</p>`
const time = (item) => item.published ?? item.firstSeen
function render() {
  if (!snapshot?.checked) return
  const { feeds, items, checked } = snapshot
  const ok = feeds.filter((f) => f.ok).length
  const stale = Date.now() - checked > 2 * 3600000
  $('#source-line').innerHTML =
    '<span>' +
    ok +
    ' / ' +
    feeds.length +
    ' feeds reached</span><span>' +
    (stale ? 'Out of date · ' : '') +
    'Last attempt ' +
    date(checked, true) +
    '</span>'
  $('.sources').classList.toggle('unavailable', stale || ok < feeds.length)
  $('#source-rows').innerHTML =
    feeds
      .map(
        (f) =>
          '<div><b>' +
          esc(f.name) +
          '</b><span>' +
          (f.ok
            ? f.count + ' read · ' + f.matches + ' matched · ' + date(f.lastSuccess, true)
            : esc(f.error) + ' · Last success ' + date(f.lastSuccess, true)) +
          '</span></div>',
      )
      .join('') +
    '<p>News searches run in the background. Manual refreshes on the hosted site reuse the last news results. Matches can overlap across feeds. On failure, prior results remain available. Up to 450 items are retained. A refresh within two minutes reuses the latest check.</p>'
  $('#feed-body').hidden = false
  const now = Date.now(),
    span = Number($('#days').value) * day,
    since = now - span
  const rows = items.filter((i) => time(i) >= since)
  $('#articles').textContent = rows.filter((i) => i.url).length
  $('#domains').textContent = rows.filter((i) => !i.url).length
  $('#queue').textContent = rows.filter((i) => !reviewing.has(i.key)).length
  const n = span === 7 * day ? 7 : span === day ? 24 : span === 366 * day ? 26 : 30
  const counts = Array(n).fill(0)
  for (const r of rows) counts[Math.min(n - 1, Math.floor(((time(r) - since) / span) * n))]++
  const max = Math.max(...counts, 1)
  $('#bars').innerHTML = counts
    .map(
      (v, i) =>
        '<span title="' +
        date(since + (i * span) / n, span <= day) +
        ' – ' +
        date(since + ((i + 1) * span) / n, span <= day) +
        ' · ' +
        v +
        ' reports" style="height:' +
        Math.max(3, (v / max) * 100) +
        '%;background:' +
        (v ? 'var(--red)' : 'var(--line)') +
        '"></span>',
    )
    .join('')
  $('.ends span').textContent = date(since)
  const q = $('#query').value.trim().toLowerCase(),
    cat = $('#topic').value,
    review = $('#review').value
  filtered = rows.filter(
    (i) =>
      (!cat || i.category === cat) &&
      (!review || reviewing.has(i.key) === (review === 'done')) &&
      [i.title, i.publisher].join(' ').toLowerCase().includes(q),
  )
  $('#count').textContent =
    filtered.length + ' matching ' + (filtered.length === 1 ? 'entry' : 'entries')
  $('#export').disabled = !filtered.length
  $('#results').innerHTML =
    filtered
      .slice(0, limit)
      .map((r, i) => {
        const done = reviewing.has(r.key)
        return `<details class="entry"><summary><span class="topic">${esc(r.category)}</span><span class="headline-text">${esc(r.title)}<small>${esc(r.publisher)} · ${date(time(r))}</small></span><span class="review-state ${done ? 'done' : ''}">${done ? 'Reviewed' : 'To review'}</span>${icon('chevron-down')}</summary>
 <div class="evidence"><strong>Why it matched</strong><p>${esc(r.reason)}</p><p>First seen ${date(r.firstSeen, true)} · Last seen ${date(r.lastSeen, true)}</p><div class="actions">
 ${r.url && r.url.startsWith('https://') ? '<a target="_blank" rel="noopener noreferrer" href="' + esc(r.url) + '">Read coverage</a>' : '<span>Domain link withheld for safety</span>'}
 <button class="outline" data-row="${i}">${done ? 'Return to queue' : 'Mark reviewed'}</button></div></div></details>`
      })
      .join('') ||
    '<div class="empty">No matching reports in this view. Try a wider date range or clear the filters.<br><button id="resetFilters" class="text">Reset filters</button></div>'
  $('#more').hidden = filtered.length <= limit
}
async function load(refresh = false, quiet = false) {
  if (busy) return
  busy = true
  $('#refresh').disabled = true
  const status = $('#feed-status')
  if (!quiet) status.textContent = refresh ? 'Checking public feeds…' : 'Loading report history…'
  try {
    const response = await fetch('/api/monitor' + (refresh ? '/refresh' : '?at=' + Date.now()), {
      cache: 'no-store',
      method: refresh ? 'POST' : 'GET',
      headers: refresh ? { 'X-Project13': 'refresh' } : {},
      signal: AbortSignal.timeout(45000),
    })
    if (!response.ok) throw Error()
    const data = await response.json()
    if (!data.checked) {
      status.textContent = 'No check has run yet. Select Refresh feeds to begin.'
      $('#source-line').textContent = 'No source history'
      return
    }
    status.textContent = !data.feeds.some((f) => f.ok)
      ? 'All feeds failed. Previous records are retained.'
      : refresh
        ? data.cached
          ? 'Checked recently. Showing the latest saved results.'
          : data.added + ' entries added.'
        : ''
    if (snapshot?.checked !== data.checked || !quiet) {
      snapshot = data
      render()
    }
  } catch {
    status.textContent =
      'Cannot reach the monitor. Check the connection and retry. Local testing requires the Node server.'
    if (!snapshot) $('#source-line').textContent = 'Source status unavailable'
  } finally {
    busy = false
    $('#refresh').disabled = false
  }
}
$('#refresh').onclick = () => load(true)
for (const s of ['#days', '#topic', '#review', '#query'])
  $(s).oninput = () => {
    limit = 8
    render()
  }
$('#more').onclick = () => {
  limit += 8
  render()
}
$('#results').onclick = (e) => {
  if (e.target.id === 'resetFilters') {
    for (const s of ['#topic', '#review', '#query']) $(s).value = ''
    $('#days').value = '366'
    limit = 8
    render()
    return
  }
  const b = e.target.closest('button[data-row]')
  if (!b) return
  const key = filtered[Number(b.dataset.row)].key
  if (reviewing.has(key)) reviewing.delete(key)
  else reviewing.add(key)
  try {
    localStorage.setItem('p13:review', JSON.stringify([...reviewing].slice(-900)))
  } catch {
    $('#feed-status').textContent = 'Review choices will last only for this session.'
  }
  render()
}
$('#export').onclick = () => {
  const a = document.createElement('a')
  a.download = 'project13-review.json'
  a.href = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify(
          {
            checked: new Date(snapshot.checked).toISOString(),
            notice: 'Unverified feed matches only',
            items: filtered.map((r) => ({ ...r, reviewed: reviewing.has(r.key) })),
          },
          null,
          2,
        ),
      ],
      { type: 'application/json' },
    ),
  )
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
function route() {
  const active = location.hash === '#monitor'
  view.hidden = !active
  document.querySelector('#scanner').hidden = active
  document
    .querySelectorAll('nav a')
    .forEach((a) => a.classList.toggle('active', a.hash === (location.hash || '#scanner')))
  clearInterval(timer)
  if (active) {
    window.scrollTo(0, 0)
    load()
    timer = setInterval(() => {
      if (!document.hidden) load(false, true)
    }, 60000)
  } else if (location.hash === '#guides') document.querySelector('#guides').scrollIntoView()
  else window.scrollTo(0, 0)
}
window.addEventListener('hashchange', route)
route()
