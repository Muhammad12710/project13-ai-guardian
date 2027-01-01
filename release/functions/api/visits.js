import { allowed } from '../../public/attribution.mjs'
const origin = 'https://swiftie-check.pages.dev'
const reply = (status) =>
  new Response(null, { status, headers: { 'Cache-Control': 'no-store', Allow: 'POST' } })
export async function onRequest({ request, env }) {
  const { headers } = request
  if (request.method !== 'POST') return reply(405)
  if (
    new URL(request.url).origin !== origin ||
    headers.get('Origin') !== origin ||
    headers.get('X-Swiftie') !== 'visit'
  )
    return reply(403)
  if (headers.get('Sec-GPC') === '1' || headers.get('DNT') === '1') return reply(204)
  if (!/^application\/json(?:;|$)/i.test(headers.get('Content-Type') || '')) return reply(415)
  const length = Number(headers.get('Content-Length'))
  if (!Number.isInteger(length) || length < 1 || length > 128) return reply(413)
  let data
  try {
    data = await request.json()
    if (!allowed(data)) return reply(400)
  } catch {
    return reply(400)
  }
  try {
    await env.EXCHANGE.prepare(
      "INSERT INTO page_views(day,page,source,campaign) VALUES(date('now'),?,?,?) ON CONFLICT(day,page,source,campaign) DO UPDATE SET views=views+1",
    )
      .bind(data.page, data.source, data.campaign)
      .run()
    return reply(204)
  } catch {
    return reply(503)
  }
}
