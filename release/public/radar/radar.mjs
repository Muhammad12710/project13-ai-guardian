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
  $('info').textContent = notify ? 'Keep this tab open for notifications.' : 'Tab notifications are off.'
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
  $('save').disabled = false
  $('save').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ notice: $('coverage').textContent, ...row }, null, 2)], {
        type: 'application/json',
      }),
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
    const ok = data.feeds.filter((f) => f.ok).length
    $('health').textContent =
      (Date.now() - data.checked > 1800000 ? 'Stale · ' : '') +
      ok +
      ' / ' +
      data.feeds.length +
      ' feeds reached · Last attempt ' +
      date(data.checked) +
      (ok === 0 && data.lastSuccess ? ' · Last successful read ' + date(data.lastSuccess) : '')
    $('feeds').replaceChildren()
    for (const f of data.feeds) {
      const el = add($('feeds'), 'div', null, 'line')
      add(el, 'b', f.name)
      add(
        el,
        'span',
        f.ok
          ? f.count + ' read'
          : 'Unavailable · ' + (f.lastSuccess ? date(f.lastSuccess) : 'No successful check'),
      )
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
          ' labeled real. Alert cutoff 80 / 100.',
      )
      const table = add(add(result, 'div', null, 'scroll'), 'table')
      const head = add(add(table, 'thead'), 'tr')
      for (const t of ['Method', 'Accuracy', 'Precision', 'Recall', 'F1', 'False alarms', 'ROC AUC'])
        add(head, 'th', t)
      const body = add(table, 'tbody')
      for (const [key, label] of [
        ['vision', 'ViT'],
        ['blend', 'Average (retired)'],
        ['spectrum', 'Frequency'],
      ]) {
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
      const [tn, fp, fn, tp] = r.spectrum.counts
      add(
        result,
        'p',
        'At this cutoff the frequency model flagged ' +
          tp +
          ' generated images, missed ' +
          fn +
          ' and flagged ' +
          fp +
          ' real images. Below 80 counts as no alert. The scanner now reports the two models separately. The test excludes face crops, disagreement labels and metadata.',
      )
      add(
        result,
        'p',
        'Offline ONNX test on ' +
          (select.value === 'external'
            ? 'tellif’s semantically similar evaluation set'
            : 'a held-out shard of theminji’s AI vs Real 20k') +
          '. Results may differ on fan photos, new generators and in-browser resizing.',
      )
    }
    select.onchange()
  } catch {
    box.textContent = 'Benchmark unavailable.'
  }
}
benchmark()
