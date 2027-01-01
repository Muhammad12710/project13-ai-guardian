export async function onRequest({ request, env }) {
  const reply = (data, status = 200) =>
    Response.json(data, {
      status,
      headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
    })
  if (request.method !== 'GET') return reply({}, 405)
  try {
    const db = env.EXCHANGE
    const [state, history, decisions] = await db.batch([
      db.prepare(
        "SELECT stamp,json_extract(data,'$.feeds') feeds,json_extract(data,'$.lastSuccess') success FROM radar_state WHERE id=1",
      ),
      db.prepare('SELECT period,data FROM radar_reports ORDER BY stamp DESC LIMIT 16'),
      db
        .prepare(
          "SELECT verdict,summary,evidence,reviewed FROM radar_reviews WHERE verdict IN ('Verified','Misleading','Debunked') AND reviewed>? ORDER BY reviewed DESC LIMIT 60",
        )
        .bind(Date.now() - 90 * 86400000),
    ])
    const row = state.results[0]
    if (!row) return reply({ waiting: true }, 503)
    return reply({
      checked: row.stamp,
      lastSuccess: row.success,
      feeds: JSON.parse(row.feeds).map(
        ({ name, ok, lastSuccess, count, provider, attempt, retained }) => ({
          name,
          ok,
          lastSuccess,
          provider: ['bing', 'google', 'direct'].includes(provider)
            ? provider
            : name.startsWith('News') || name.startsWith('Indexed')
              ? 'google'
              : 'direct',
          attempt: attempt || lastSuccess || null,
          retained: !!retained,
          count,
        }),
      ),
      history: !row.success
        ? []
        : history.results.map((r) => ({ period: r.period, ...JSON.parse(r.data) })),
      alerts: decisions.results,
    })
  } catch {
    return reply({ waiting: true }, 503)
  }
}
