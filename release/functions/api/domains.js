import { validHost, reasons } from '../../public/domains.mjs'
const reply = (status, body = {}) =>
  Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  })
const day = 86400
export async function onRequest({ request: r, env }) {
  const url = new URL(r.url)
  if (url.search || !['GET', 'POST'].includes(r.method)) return reply(400)
  const db = env.EXCHANGE
  if (!db) return reply(503)
  const now = Math.floor(Date.now() / 1000)
  try {
    if (r.method === 'GET') {
      const { results } = await db
        .prepare("SELECT host FROM domain_reports WHERE state='approved' AND expires>? ORDER BY host")
        .bind(now)
        .all()
      return reply(200, { domains: results.map((row) => row.host).filter(validHost) })
    }
    if (
      r.headers.get('origin') !== url.origin ||
      r.headers.get('X-Swiftie') !== 'domain' ||
      r.headers.get('content-type') !== 'application/json'
    )
      return reply(403)
    const length = Number(r.headers.get('content-length'))
    if (!length || length > 400 || !r.body) return reply(413)
    let data
    try {
      data = await r.json()
    } catch {
      return reply(400)
    }
    if (
      !data ||
      Object.keys(data).length !== 2 ||
      !validHost(data.host) ||
      typeof data.category !== 'string' ||
      !Object.hasOwn(reasons, data.category)
    )
      return reply(400)
    const ip = r.headers.get('CF-Connecting-IP')
    if (!ip) return reply(503)
    const hour = Math.floor(now / 3600)
    const bytes = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode('domain:' + hour + ':' + ip),
    )
    const bucket = Array.from(new Uint8Array(bytes), (x) => x.toString(16).padStart(2, '0')).join('')
    const q = (sql, ...params) => db.prepare(sql).bind(...params)
    // Batch serializes quota checks and inserts. Duplicates never affect moderation.
    const result = await db.batch([
      q('DELETE FROM domain_limits WHERE period < ?', hour),
      q('DELETE FROM domain_reports WHERE expires<=?', now),
      q(
        'INSERT INTO domain_limits(bucket,period,n) VALUES(?,?,1) ON CONFLICT(bucket) DO UPDATE SET n=n+1',
        bucket,
        hour,
      ),
      q(
        `INSERT OR IGNORE INTO domain_reports(host,category,created,expires)
        SELECT ?,?,?,? WHERE (SELECT n FROM domain_limits WHERE bucket=?)<=5
        AND (SELECT count(*) FROM domain_reports)<3000`,
        data.host,
        data.category,
        now,
        now + 14 * day,
        bucket,
      ),
      q(
        'SELECT n,(SELECT count(*) FROM domain_reports) AS size FROM domain_limits WHERE bucket=?',
        bucket,
      ),
    ])
    const { n, size } = result.at(-1).results[0]
    if (n > 5) return reply(429)
    if (size >= 3000 && !result[3].meta.changes) return reply(503)
    return reply(202, { accepted: true })
  } catch {
    return reply(503)
  }
}
