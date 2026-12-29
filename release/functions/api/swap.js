import { decode, tradable } from '../../public/bracelets/design.mjs'
const response = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  })
const hash = async (value) =>
  Array.from(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))),
    (b) => b.toString(16).padStart(2, '0'),
  ).join('')
const week = 7 * 86400
// D1 executes each batch as one transaction. Reserve the other row before
// filling our own so two clients cannot receive the same pending offer.
export async function exchange(db, owner, action, offer, now, bucket) {
  const run = (sql, ...args) => db.prepare(sql).bind(...args)
  const marker = crypto.randomUUID()
  let ops = [
    run('DELETE FROM swap WHERE expires<=?', now),
    run('DELETE FROM throttle WHERE until_time<=?', now),
  ]
  if (action === 'cancel') ops.push(run('DELETE FROM swap WHERE owner=? AND received IS NULL', owner))
  if (action === 'claim') ops.push(run('DELETE FROM swap WHERE owner=? AND received IS NOT NULL', owner))
  if (action === 'join') {
    ops.push(
      run(
        'INSERT INTO throttle VALUES(?,?,1) ON CONFLICT(bucket) DO UPDATE SET n=n+1',
        bucket,
        now + 600,
      ),
      run(
        'INSERT OR IGNORE INTO swap(owner,offer,expires) SELECT ?,?,? WHERE (SELECT n FROM throttle WHERE bucket=?)<=12 AND (SELECT COUNT(*) FROM swap)<3000',
        owner,
        offer,
        now + week,
        bucket,
      ),
      run(
        `UPDATE swap SET received=(SELECT offer FROM swap WHERE owner=?),pairing=?,expires=?
    WHERE owner=(SELECT owner FROM swap WHERE received IS NULL AND owner<>? AND offer<>? ORDER BY random() LIMIT 1)
    AND EXISTS (SELECT 1 FROM swap WHERE owner=? AND received IS NULL AND offer=?)`,
        owner,
        marker,
        now + week,
        owner,
        offer,
        owner,
        offer,
      ),
      run(
        'UPDATE swap SET received=(SELECT offer FROM swap WHERE pairing=?),expires=? WHERE owner=? AND received IS NULL AND EXISTS(SELECT 1 FROM swap WHERE pairing=?)',
        marker,
        now + week,
        owner,
        marker,
      ),
      run('UPDATE swap SET pairing=NULL WHERE pairing=?', marker),
    )
  }
  ops.push(run('SELECT offer,received,expires FROM swap WHERE owner=?', owner))
  const result = await db.batch(ops)
  return result.at(-1).results[0] || null
}
export async function onRequest({ request, env }) {
  const url = new URL(request.url)
  if (
    request.method !== 'POST' ||
    request.headers.get('origin') !== url.origin ||
    request.headers.get('content-type') !== 'application/json' ||
    request.headers.get('X-Swiftie') !== 'swap' ||
    url.search
  )
    return response({ error: 'Invalid request' }, 403)
  const len = Number(request.headers.get('content-length'))
  if (!request.body || len > 640) return response({ error: 'Invalid length' }, 413)
  try {
    const reader = request.body.getReader()
    const bytes = new Uint8Array(640)
    let n = 0
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      if (n + value.length > 640) {
        await reader.cancel()
        return response({ error: 'Invalid length' }, 413)
      }
      bytes.set(value, n)
      n += value.length
    }
    let body
    try {
      body = JSON.parse(new TextDecoder().decode(bytes.subarray(0, n)))
    } catch {
      return response({ error: 'Invalid request' }, 400)
    }
    if (
      !body ||
      typeof body.key !== 'string' ||
      !/^[a-f0-9]{64}$/.test(body.key) ||
      !['join', 'check', 'cancel', 'claim'].includes(body.action)
    )
      return response({ error: 'Invalid request' }, 400)
    if (body.action === 'join' && !tradable(decode(body.offer)))
      return response({ error: 'Choose a swap phrase' }, 400)
    const now = Math.floor(Date.now() / 1000)
    const owner = await hash(body.key)
    const bucket = await hash(
      'swap:' + Math.floor(now / 600) + ':' + (request.headers.get('CF-Connecting-IP') || 'local'),
    )
    const row = await exchange(env.EXCHANGE, owner, body.action, body.offer, now, bucket)
    if (!row && body.action === 'join')
      return response({ error: 'Exchange busy. Please try again in 10 minutes.' }, 429)
    return response(
      row
        ? {
            state: row.received ? 'matched' : 'waiting',
            offer: row.offer,
            received: row.received,
            expires: row.expires,
          }
        : { state: 'empty' },
    )
  } catch {
    return response({ error: 'Exchange temporarily unavailable' }, 503)
  }
}
