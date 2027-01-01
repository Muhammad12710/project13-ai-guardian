import { health } from './health.mjs'
const $ = (id) => document.getElementById(id)
function add(root, tag, text, cls) {
  const el = document.createElement(tag)
  if (text != null) el.textContent = text
  if (cls) el.className = cls
  root.append(el)
  return el
}
const advice = {
  en: [
    'Check announcements through the artist or event organizer directly.',
    'Use the official ticket transfer. A screenshot may not get you in.',
    'Never send gift cards, login codes or a fee to claim a prize.',
  ],
  es: [
    'Confirma los anuncios con la artista o el organizador del evento.',
    'Usa la transferencia oficial de entradas. Una captura de pantalla puede no servir para entrar.',
    'Nunca envíes tarjetas regalo, códigos de acceso ni dinero para reclamar un premio.',
  ],
  pt: [
    'Confirme o anúncio diretamente com a artista ou a organização do evento.',
    'Use a transferência oficial de ingressos. Uma captura de tela pode não permitir a entrada.',
    'Nunca envie cartões-presente, códigos de acesso ou dinheiro para receber um prêmio.',
  ],
  fr: [
    'Vérifiez les annonces auprès de l’artiste ou de l’organisateur.',
    'Utilisez le transfert officiel des billets. Une capture d’écran peut être refusée.',
    'N’envoyez jamais de cartes-cadeaux, de codes de connexion ou d’argent pour obtenir un prix.',
  ],
  ru: [
    'Сверьте объявление с официальными каналами артистки или организатора.',
    'Используйте официальную передачу билета. По скриншоту могут не пустить.',
    'Не отправляйте подарочные карты, коды входа или деньги для получения приза.',
  ],
  ja: [
    '公式発表はアーティストや主催者のサイトで確認しましょう。',
    'チケットは公式の譲渡機能で受け取りましょう。スクリーンショットでは入場できない場合があります。',
    '賞品を受け取るためにギフトカードや認証コード、お金を送らないでください。',
  ],
}
$('lang').onchange = () => {
  const lang = $('lang').value
  $('advice').lang = lang
  $('advice').replaceChildren()
  advice[lang].forEach((t) => add($('advice'), 'li', t))
}
$('lang').onchange()
let data,
  last,
  notify = false
$('notify').onclick = async () => {
  if (!('Notification' in window)) {
    $('info').textContent = 'This browser does not support tab notifications.'
    return
  }
  notify = !notify && (await Notification.requestPermission()) === 'granted'
  $('notify').textContent = notify ? 'Stop notifications' : 'Notify on this tab'
  $('info').textContent = notify
    ? 'Keep this tab open for notifications.'
    : 'Tab notifications are off.'
}
function report() {
  const row = data.history.find((x) => x.period === $('period').value)
  if (!row) return
  $('counts').replaceChildren()
  $('topics').replaceChildren()
  for (const [v, t] of [
    [row.total, 'Matching reports'],
    [row.clusters, 'Story groups'],
    [Object.keys(row.counts).length, 'Topics'],
  ]) {
    const tile = add($('counts'), 'div')
    add(tile, 'strong', v)
    add(tile, 'span', t)
  }
  for (const [cat, count] of Object.entries(row.counts).sort((a, b) => b[1] - a[1])) {
    const item = add($('topics'), 'div')
    add(item, 'b', cat)
    add(item, 'span').style.width = (count / row.total) * 100 + '%'
    add(item, 'b', count)
  }
  if (!row.total)
    $('topics').textContent =
      'No matches in these feeds for this period. Scams can still go unreported.'
  $('save').disabled = false
  $('save').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            {
              notice: $('coverage').textContent,
              latestCheck: data.checked,
              latestSources: data.feeds,
              ...row,
            },
            null,
            2,
          ),
        ],
        {
          type: 'application/json',
        },
      ),
    )
    a.download = 'Swiftie-Check-' + row.period + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }
}
$('period').onchange = report
const date = (t) => new Date(t).toLocaleString()
async function load() {
  if ($('reload').disabled) return
  $('reload').disabled = true
  try {
    const res = await fetch('/api/radar', { cache: 'no-store', signal: AbortSignal.timeout(15000) })
    if (!res.ok) throw Error()
    data = await res.json()
    const current = health(data)
    $('health').textContent = current.summary + ' · Last run ' + date(data.checked)
    $('health').classList.toggle('warning', current.warning)
    $('feeds').replaceChildren()
    for (const f of current.feeds) {
      const el = add($('feeds'), 'div', null, 'line')
      add(el, 'b', f.name)
      const info = add(el, 'div')
      add(info, 'span', f.source + ' · ' + f.status, f.current ? '' : 'warning')
      add(info, 'small', f.lastSuccess ? 'Last read ' + date(f.lastSuccess) : 'No successful read yet')
    }
    const selection = $('period').value
    $('period').replaceChildren()
    for (const r of data.history) {
      const option = add(
        $('period'),
        'option',
        (r.period.startsWith('week') ? 'Week of ' : 'Month of ') + r.period.slice(-10),
      )
      option.value = r.period
    }
    $('period').disabled = !data.history.length
    if (data.history.some((r) => r.period === selection)) $('period').value = selection
    if (data.history.length) report()
    else {
      $('counts').replaceChildren()
      $('topics').textContent = 'Waiting for a successful source check.'
      $('save').disabled = true
    }
    $('decisions').replaceChildren()
    if (!data.alerts.length)
      add(
        $('decisions'),
        'p',
        'No published alerts in the past 90 days. Unreviewed reports stay private.',
        'empty',
      )
    for (const row of data.alerts) {
      const item = add($('decisions'), 'article')
      add(item, 'strong', row.verdict + ' · ' + date(row.reviewed))
      add(item, 'p', row.summary)
      const url = new URL(row.evidence)
      if (url.protocol === 'https:') {
        const a = add(item, 'a', 'Source · ' + url.hostname, 'red')
        a.href = url.href
        a.rel = 'noreferrer'
      }
    }
    const newest = data.alerts[0]?.reviewed || 0
    if (notify && last !== undefined && newest > last)
      try {
        new Notification('New Swiftie Check alert', { body: data.alerts[0].summary })
      } catch {}
    last = newest
  } catch {
    $('health').classList.add('warning')
    $('health').textContent =
      'Radar unavailable. ' + (data ? 'Showing the last loaded report.' : 'No live data to show.')
  } finally {
    $('reload').disabled = false
  }
}
$('reload').onclick = load
load()
setInterval(load, 300000)
async function benchmark() {
  const box = $('bench')
  try {
    const res = await fetch('./metrics.json')
    const data = await res.json()
    box.replaceChildren()
    const select = add(box, 'select')
    select.setAttribute('aria-label', 'Evaluation set')
    for (const [id, title] of Object.entries({
      base: 'Original files',
      jpeg: 'JPEG · quality 65',
      small: 'Half resolution',
      external: 'Separate dataset',
      confirm: 'Additional 400 files',
      8256: 'Square JPEG · 256 px',
      8512: 'Square JPEG · 512 px',
      81024: 'Square JPEG · 1,024 px',
      t256: 'Separate set · 256 px JPEG',
      t512: 'Separate set · 512 px JPEG',
      t1024: 'Separate set · 1,024 px JPEG',
    }))
      add(select, 'option', title).value = id
    const result = add(box, 'div')
    select.onchange = () => {
      const r = data[select.value]
      result.replaceChildren()
      add(
        result,
        'p',
        r.total +
          ' images · ' +
          r.ai +
          ' labeled AI · ' +
          (r.total - r.ai) +
          ' labeled real. The live photo check alerts at 90 / 100.' +
          (r.spectrum ? ' Earlier models used 80 / 100.' : ''),
      )
      const table = add(add(result, 'div', null, 'scroll'), 'table')
      const head = add(add(table, 'thead'), 'tr')
      for (const t of ['Method', 'Accuracy', 'Precision', 'Recall', 'F1', 'False alarms', 'ROC AUC'])
        add(head, 'th', t)
      const body = add(table, 'tbody')
      for (const [key, label] of [
        ['vision', 'ViT'],
        ['blend', 'Average (retired)'],
        ['spectrum', 'Frequency (retired)'],
        ['texture', 'Texture · live'],
      ]) {
        if (!r[key]) continue
        const tr = add(body, 'tr')
        add(tr, 'td', label)
        for (const k of ['accuracy', 'precision', 'recall', 'f1', 'fpr', 'roc_auc'])
          add(
            tr,
            'td',
            k === 'precision' && r[key].counts[1] + r[key].counts[3] === 0
              ? '—'
              : k === 'roc_auc'
                ? r[key][k].toFixed(3)
                : (r[key][k] * 100).toFixed(1) + '%',
          )
      }
      const [tn, fp, fn, tp] = r.texture.counts
      add(
        result,
        'p',
        'The current texture model flagged ' +
          tp +
          ' generated images, missed ' +
          fn +
          ' and flagged ' +
          fp +
          ' real images. This test excludes face crops and metadata.',
      )
      add(
        result,
        'p',
        'Offline comparison on ' +
          (select.value === 'external' || select.value.startsWith('t')
            ? 'tellif’s semantically similar evaluation set'
            : 'a held-out shard of theminji’s AI vs Real 20k') +
          (/^[8t]\d/.test(select.value)
            ? ' after a square crop, resizing and JPEG compression at quality 85'
            : '') +
          '. Results may differ on fan photos, new generators and in-browser resizing.',
      )
      if (select.value === 'base')
        add(
          result,
          'p',
          'In Chromium the same files gave the current model identical counts. The previous frequency model caught 136 generated files and flagged 24 real photos with browser resizing.',
        )
    }
    select.onchange()
  } catch {
    box.textContent = 'Benchmark unavailable.'
  }
}
benchmark()
