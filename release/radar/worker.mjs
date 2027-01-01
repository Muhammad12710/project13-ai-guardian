import { collect } from '../../monitor/engine.mjs'
import { channels, readFeed, readBatch } from './sources.mjs'
const day = 86400000
const words = (t) =>
  new Set(
    t
      .toLowerCase()
      .match(/[a-z0-9]+/g)
      ?.filter(
        (x) =>
          x.length > 3 &&
          !['taylor', 'swift', 'with', 'from', 'that', 'this', 'fans', 'about', 'swifties'].includes(x),
      ) || [],
  )
export function cluster(rows) {
  const groups = []
  for (const r of rows) {
    const tokens = words(r.title)
    let group =
      r.url &&
      tokens.size >= 3 &&
      groups.find(
        (g) =>
          g.url &&
          g.category === r.category &&
          g.tokens.size >= 3 &&
          [...tokens].filter((w) => g.tokens.has(w)).length / Math.max(tokens.size, g.tokens.size) >=
            0.7,
      )
    if (!group) {
      group = { tokens, category: r.category, url: !!r.url, rows: [] }
      groups.push(group)
    }
    group.rows.push(r)
  }
  for (const g of groups) {
    const publishers = new Set(g.rows.map((r) => r.publisher.toLowerCase())).size
    for (const r of g.rows) {
      r.related = g.rows.length - 1
      r.publishers = publishers
    }
  }
  return groups.length
}
export function summary(items, start, end) {
  const rows = items.filter(
    (r) => (r.published ?? r.firstSeen) >= start && (r.published ?? r.firstSeen) < end,
  )
  const counts = {}
  for (const item of rows) counts[item.category] = (counts[item.category] || 0) + 1
  return { start, end, counts, total: rows.length, clusters: cluster(structuredClone(rows)) }
}
export async function refresh(db, read = readFeed, now = Date.now()) {
  const old = await db.prepare('SELECT data FROM radar_state WHERE id=1').first()
  const previous = old ? JSON.parse(old.data) : {}
  const batch = await readBatch(previous, read, now)
  const digest = await collect(previous, batch.read, now, channels, (_src, parsed) => parsed)
  digest.clocks = batch.clocks
  for (const f of digest.feeds) {
    const mark = batch.marks.get(f.id)
    if (mark) Object.assign(f, mark)
    f.name = channels.find(([id]) => id === f.id)[1]
  }
  // Strip bidi/control characters before these inputs reach a moderator's terminal.
  for (const r of digest.items) {
    r.url = !!r.url
    r.id =
      r.id ||
      Array.from(
        new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(r.key))).slice(
          0,
          12,
        ),
        (x) => x.toString(16).padStart(2, '0'),
      ).join('')
    r.title = r.title.replace(/[\p{Cc}\p{Cf}]/gu, '')
    r.publisher = r.publisher.replace(/[\p{Cc}\p{Cf}]/gu, '')
  }
  cluster(digest.items)
  const ops = [
    db
      .prepare(
        'INSERT INTO radar_state VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET stamp=excluded.stamp,data=excluded.data WHERE excluded.stamp>stamp',
      )
      .bind(now, JSON.stringify(digest)),
  ]
  const date = new Date(now),
    m = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1),
    w = Math.floor(now / day) * day - ((date.getUTCDay() + 6) % 7) * day
  if (digest.feeds.some((f) => f.ok && !f.retained))
    for (const [key, start] of [
      ['week', w],
      ['month', m],
    ]) {
      const stats = summary(digest.items, start, now + 1)
      ops.push(
        db
          .prepare(
            'INSERT INTO radar_reports VALUES(?,?,?) ON CONFLICT(period) DO UPDATE SET stamp=excluded.stamp,data=excluded.data WHERE excluded.stamp>stamp',
          )
          .bind(key + '-' + new Date(start).toISOString().slice(0, 10), now, JSON.stringify(stats)),
      )
    }
  await db.batch(ops)
  return digest
}
// Keep analytics maintenance independent of feed processing and its transaction.
export function pruneViews(db) {
  return db.prepare("DELETE FROM page_views WHERE day < date('now','-89 day')").run()
}
export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(pruneViews(env.EXCHANGE))
    await refresh(env.EXCHANGE)
  },
}
