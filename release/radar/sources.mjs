import { sources, parseFeed } from '../../monitor/engine.mjs'
const minute = 60_000
const social = ['youtube.com', 'reddit.com', 'bsky.app', 'x.com']
const indexed = social.map((host) => [
  host,
  'Indexed · ' + host,
  'https://news.google.com/rss/search?q=' +
    encodeURIComponent('site:' + host + ' "Taylor Swift" (scam OR deepfake OR fraud) when:30d') +
    '&hl=en-US&gl=US&ceid=US:en',
])
const news = sources
  .slice(0, 4)
  .map(([id, name, url]) => [id, name.replace('Google News', 'News'), url])
export const searches = [...news, ...indexed]
export const direct = [
  ...sources.slice(4),
  ['billboard', 'Billboard · Taylor Swift', 'https://www.billboard.com/t/taylor-swift/feed/'],
  ['variety', 'Variety · Taylor Swift', 'https://variety.com/t/taylor-swift/feed/'],
  ['rolling', 'Rolling Stone · Taylor Swift', 'https://www.rollingstone.com/t/taylor-swift/feed/'],
]
export const channels = [...searches, ...direct]
const alternatives = new Map(
  searches.map(([id, name, url]) => {
    const q = new URL(url).searchParams.get('q').replace(' when:30d', '')
    const lang = id === 'uk' ? 'en-GB' : 'en-US'
    return [
      id,
      [
        id,
        name,
        'https://www.bing.com/news/search?q=' +
          encodeURIComponent(q) +
          '&format=rss&setlang=' +
          lang +
          '&mkt=' +
          lang,
      ],
    ]
  }),
)
const approved = new Set([...channels, ...alternatives.values()].map((row) => row[2]))
export async function readFeed([, , url]) {
  if (!approved.has(url)) throw Error('Unexpected source')
  const res = await fetch(url, {
    redirect: 'manual',
    signal: AbortSignal.timeout(12000),
    headers: { accept: 'application/rss+xml, application/xml, text/plain, */*' },
  })
  if (!res.ok) {
    const error = Error('HTTP ' + res.status)
    const wait = res.headers.get('retry-after')
    if (wait) error.until = /^\d+$/.test(wait) ? Date.now() + Number(wait) * 1000 : Date.parse(wait)
    await res.body?.cancel()
    throw error
  }
  const reader = res.body.getReader(),
    decoder = new TextDecoder()
  let bytes = 0,
    xml = ''
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) return xml + decoder.decode()
      if ((bytes += value.length) > 1600000) throw Error('Large feed')
      xml += decoder.decode(value, { stream: true })
    }
  } finally {
    await reader.cancel()
  }
}
// Bing emits HTTP apiclick links. Never dereference or retain the redirect target.
// Keep the source label for matching across providers, and apply the same host check.
export function parseNews(src, body, now) {
  const [id, , url] = src
  const bing = alternatives.get(id)?.[2] === url
  if (id !== 'phish' && (!/<channel\b/i.test(body) || !/<\/channel>/i.test(body)))
    throw Error('Invalid RSS')
  if (bing) {
    body = body
      .replace(/<(\/?)News:Source\b/gi, '<$1source')
      .replace(
        /<link>http:\/\/www\.bing\.com\/news\/apiclick/gi,
        '<link>https://www.bing.com/news/apiclick',
      )
  }
  const result = parseFeed(src, body, now)
  if (bing)
    result.rows = result.rows.filter((row) => {
      const link = new URL(row.url)
      if (link.pathname !== '/news/apiclick.aspx') return false
      if (social.includes(id)) {
        try {
          const name = new URL(link.searchParams.get('url')).hostname.toLowerCase()
          if (name !== id && !name.endsWith('.' + id)) return false
        } catch {
          return false
        }
      }
      return true
    })
  if (id === 'fresh' || social.includes(id))
    result.rows = result.rows.filter((row) => now - row.published <= 30 * 86400000)
  return result
}
function pause(clock, e, now) {
  clock.failures = Math.min(6, (clock.failures || 0) + 1)
  const limited = /^HTTP (429|503)$/.test(e.message)
  const delay = Math.min(180, (limited ? 30 : 10) * 2 ** (clock.failures - 1))
  clock.until = Math.max(now + delay * minute, Number.isFinite(e.until) ? e.until : 0)
  clock.error = /^HTTP \d{3}$/.test(e.message) ? e.message : 'Invalid or unavailable RSS'
}
// Stagger search traffic. A limit applies to the provider, not just the query.
// Keep direct publisher reads independent of both search providers.
export async function readBatch(previous, read, now) {
  const clocks = structuredClone(previous.clocks || {})
  const payload = new Map(),
    marks = new Map()
  const old = new Map((previous.feeds || []).map((f) => [f.id, f]))
  const pending = searches
    .slice()
    .sort((a, b) => (old.get(a[0])?.attempt || 0) - (old.get(b[0])?.attempt || 0))
    .slice(0, 3)
  async function attempt(src, provider) {
    const [id] = src
    const key = provider || id
    const clock = (clocks[key] ??= {})
    if (clock.until > now) return false
    marks.set(id, { attempt: now, provider: provider || 'direct' })
    try {
      const body = await read(src)
      const parsed = parseNews(src, body, now)
      payload.set(id, parsed)
      clocks[key] = { failures: 0, until: 0 }
      return true
    } catch (e) {
      pause(clock, e, now)
      payload.set(id, Error(clock.error))
      return false
    }
  }
  async function runSearches() {
    for (const src of pending) {
      if (await attempt(src, 'google')) continue
      await attempt(alternatives.get(src[0]), 'bing')
    }
  }
  await Promise.all([runSearches(), ...direct.map((src) => attempt(src))])
  return {
    clocks,
    marks,
    read: ([id]) => {
      const result = payload.get(id)
      if (result instanceof Error) throw result
      return result ?? null
    },
  }
}
