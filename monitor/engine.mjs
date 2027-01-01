// Only fetch configured public feeds. Never resolve or visit a submitted or listed URL.
const google = 'https://news.google.com/rss/search?q='
export const sources = [
  [
    'fresh',
    'Google News · 30 days',
    google +
      '%28%22Taylor%20Swift%22%20OR%20Swifties%29%20%28scam%20OR%20fake%20OR%20deepfake%20OR%20phishing%29%20when%3A30d&hl=en-US&gl=US&ceid=US:en',
  ],
  [
    'press',
    'Google News · US',
    google +
      '%22Taylor%20Swift%22%20%28scam%20OR%20deepfake%20OR%20phishing%20OR%20fraud%20OR%20impersonation%29&hl=en-US&gl=US&ceid=US:en',
  ],
  ['uk', 'Google News · UK', google + 'Taylor%20Swift%20scam&hl=en-GB&gl=GB&ceid=GB:en'],
  ['media', 'Google News · AI', google + '%22Taylor%20Swift%22%20deepfake&hl=en-US&gl=US&ceid=US:en'],
  ['snopes', 'Snopes', 'https://www.snopes.com/feed/'],
  ['facts', 'FactCheck.org', 'https://www.factcheck.org/feed/'],
  [
    'phish',
    'OpenPhish Community',
    'https://raw.githubusercontent.com/openphish/public_feed/refs/heads/main/feed.txt',
  ],
]
const day = 86400000
const terms = [
  ['Tickets', /\btickets?\b|\bresale\b/i],
  ['Merch', /\bmerch(?:andise)?|vinyl|LPs|autographs?\b|cardigan|fake store|online shop/i],
  [
    'Synthetic media',
    /deep[\s-]?fakes?|ai[- ]generated|voice clon|synthetic (?:audio|video)|ai (?:scam|fake|ads?)|digitally altered/i,
  ],
  ['Impersonation', /impersonat|posing as|pretend(?:s|ed|ing)? to be|fake (?:account|profile)|catfish/i],
  ['Giveaways', /giveaway|prize|sweepstake|le creuset/i],
  ['Phishing', /phish|fake (?:web)?site/i],
]
const subject = /\btaylor[\s-]*swift\b|\bswifties?\b|\btaylor nation\b/i
const related =
  /\bfans?\b|swifties|social media|concert|impersonat(?:ing|ed|es?) (?:taylor|swift)|fake taylor swift|romance scam/i
const scam =
  /\bscam|fraud|swindl|hoax|counterfeit|defraud|fake|duped|misleading|misinformation|bogus|falsely|rip.off|stolen|con artist/i
const clean = (s) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt|nbsp);/gi, (_, k) => {
      const n = k[1] === 'x' ? parseInt(k.slice(2), 16) : Number(k.slice(1))
      return k[0] === '#'
        ? n > 0 && n < 0x110000
          ? String.fromCodePoint(n)
          : ' '
        : { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' }[k] || ' '
    })
    .replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
const tag = (block, k) =>
  clean(block.match(new RegExp('<' + k + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + k + '>', 'i'))?.[1] || '')
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
export function parseFeed(source, body, now) {
  const [id, name, feed] = source,
    rows = []
  if (id === 'phish') {
    const urls = body.split(/\r?\n/).filter((v) => /^https?:\/\//i.test(v))
    if (!urls.length) throw Error('Unexpected feed format')
    for (const entry of urls) {
      try {
        const u = new URL(entry),
          host = u.hostname
        if (!/taylorswift|taylornation|swifties/.test(norm(host + u.pathname))) continue
        const masked = host.replaceAll('.', '[.]').slice(0, 150)
        rows.push({
          key: 'domain:' + host,
          title: masked,
          publisher: name,
          url: null,
          category: 'Phishing',
          published: null,
          reason:
            'The hostname or path in the OpenPhish feed contains a fan-related term. The hostname is defanged. No connection was made to it.',
        })
      } catch {}
    }
    return { count: urls.length, rows }
  }
  if (!/<rss\b/i.test(body) || !/<\/rss>/i.test(body)) throw Error('Unexpected feed format')
  const items = body.match(/<item(?:\s[^>]*)?>[\s\S]*?<\/item>/gi) || []
  for (const item of items.slice(0, 200)) {
    try {
      const publisher = (tag(item, 'source') || name).slice(0, 85)
      let title = tag(item, 'title')
      if (title.endsWith(' - ' + publisher)) title = title.slice(0, -publisher.length - 3)
      if (
        !subject.test(title) ||
        /porn|sexually explicit|nude[s ]|child abuse|NSFW|leaked (photos|images|videos)|expert fake|rape\b/i.test(
          title,
        )
      )
        continue
      const found = terms.filter(([, re]) => re.test(title)).map(([category]) => category)
      if (!found.length && !related.test(title)) continue
      if (
        /impersonation of (?:her|his|a |the )|outstream|wedding (?:invite|guest)|impersonator performs/i.test(
          title,
        )
      )
        continue
      if (
        found.includes('Impersonation') &&
        !/scam|fraud|fake|account|impersonating|posing|money|catfish/i.test(title)
      )
        continue
      if (!scam.test(title) && !found.some((x) => !['Tickets', 'Merch'].includes(x))) continue
      const published = Date.parse(tag(item, 'pubDate'))
      if (!Number.isFinite(published) || published > now || now - published > 366 * day) continue
      const link = new URL(tag(item, 'link')),
        base = new URL(feed)
      if (
        link.protocol !== 'https:' ||
        link.host !== base.host ||
        link.username ||
        link.password ||
        link.href.length > 2400
      )
        continue
      if (base.host === 'news.google.com' && !link.pathname.startsWith('/rss/articles/')) continue
      const category = found[0] || 'Other scams'
      rows.push({
        key: 'article:' + norm(title).slice(0, 160) + ':' + norm(publisher),
        title: title.slice(0, 215),
        publisher,
        url: link.href,
        category,
        published,
        reason:
          'The headline mentions Taylor Swift or her fans and ' +
          (found.length
            ? 'matches ' + found.join(' and ').toLowerCase() + ' keywords.'
            : 'uses fraud or misinformation language.') +
          ' This can include reporting on older cases, legislation or corrections.',
      })
    } catch {}
  }
  return { count: items.length, rows }
}
export async function collect(previous = {}, read = readFeed, now = Date.now(), list = sources, parse = parseFeed) {
  const results = await Promise.all(
    list.map(async (src) => {
      const [id, name] = src
      try {
        const xml = await read(src)
        if (xml === null) {
          const saved = previous.feeds?.find((x) => x.id === id)
          return {
            ...(saved || {
              id,
              name,
              count: 0,
              matches: 0,
              ok: false,
              lastSuccess: null,
              error: 'Waiting for background check',
            }),
            rows: [],
            retained: true,
          }
        }
        const { count, rows } = parse(src, xml, now)
        return { id, name, count, rows, ok: true, lastSuccess: now }
      } catch (e) {
        const old = previous.feeds?.find((x) => x.id === id)
        return {
          id,
          name,
          rows: [],
          count: 0,
          ok: false,
          lastSuccess: old?.lastSuccess || null,
          error: /^HTTP \d{3}$/.test(e.message) ? e.message : 'Unavailable or invalid feed',
        }
      }
    }),
  )
  const map = new Map(
    (previous.items || [])
      .filter((x) => now - (x.published ?? x.lastSeen) < (x.url ? 366 : 30) * day)
      .map((x) => [x.key, x]),
  )
  let added = 0
  for (const feed of results) {
    for (const row of feed.rows) {
      const old = map.get(row.key)
      if (!old) added++
      map.set(row.key, {
        ...row,
        firstSeen: old?.firstSeen || now,
        lastSeen: now,
        feeds: [...new Set([...(old?.feeds || []), feed.id])],
      })
    }
  }
  const items = [...map.values()]
    .sort((a, b) => (b.published ?? b.firstSeen) - (a.published ?? a.firstSeen))
    .slice(0, 450)
  return {
    checked: now,
    lastSuccess: results.some((r) => r.ok && !r.retained) ? now : previous.lastSuccess || null,
    feeds: results.map(({ rows, ...meta }) => ({
      ...meta,
      matches: meta.retained ? meta.matches : rows.length,
    })),
    added,
    items,
  }
}
export async function readFeed([, , url]) {
  const res = await fetch(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(13000),
    headers: { accept: 'application/rss+xml, application/xml, text/plain, */*' },
  })
  if (!res.ok) throw Error('HTTP ' + res.status)
  const buf = await res.text()
  if (buf.length > 1600000) throw Error('Large feed')
  return buf
}
export const file = 'monitor-v2.json'
export async function handle(request, bucket, read = readFeed, scheduled = false) {
  const { pathname } = new URL(request.url)
  const send = (x, status = 200) =>
    Response.json(x, {
      status,
      headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
    })
  const updating = pathname === '/api/monitor/refresh'
  if (!updating && pathname !== '/api/monitor') return send({ error: 'Unknown endpoint' }, 404)
  if (request.method !== (updating ? 'POST' : 'GET')) return send({ error: 'Invalid method' }, 405)
  if (updating && request.headers.get('X-Project13') !== 'refresh')
    return send({ error: 'Missing refresh header' }, 403)
  const saved = await bucket.get(file)
  const data = saved
    ? await saved.json()
    : { items: [], feeds: [], checked: null, lastSuccess: null, added: 0 }
  if (!updating) return send(data)
  if (!scheduled && data.checked && Date.now() - data.checked < 120000)
    return send({ ...data, cached: true })
  const next = await collect(data, read)
  const write = await bucket.put(file, JSON.stringify(next), {
    onlyIf: saved ? { etagMatches: saved.etag } : { etagDoesNotMatch: '*' },
    httpMetadata: { contentType: 'application/json' },
  })
  if (!write) return send({ error: 'Another update just completed. Reload the feed.' }, 409)
  return send(next)
}
