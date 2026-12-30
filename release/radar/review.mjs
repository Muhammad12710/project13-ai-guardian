// Local moderator tool. No inbound HTTP endpoint.
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
const sql = (s) => "'" + s.replaceAll("'", "''") + "'"
export function statement(action, id, summary = '', evidence = '') {
  if (action === 'list')
    return `SELECT value->>'id' AS id,value->>'category' AS category,value->>'title' AS untrusted_title,value->>'publisher' AS publisher,value->>'publishers' AS publisher_count,value->>'related' AS related FROM radar_state,json_each(data,'$.items') AS entries WHERE NOT EXISTS(SELECT 1 FROM radar_reviews AS r WHERE r.id=entries.value->>'id') LIMIT 75`
  if (action === 'published')
    return "SELECT * FROM radar_reviews WHERE verdict!='Dismissed' ORDER BY reviewed DESC"
  if (!/^[0-9a-f]{24}$/.test(id)) throw Error('Supply a listed id')
  if (action === 'retract') return 'DELETE FROM radar_reviews WHERE id=' + sql(id) + ' RETURNING id'
  if (!['Verified', 'Misleading', 'Debunked', 'Dismissed'].includes(action))
    throw Error('Invalid decision')
  if (action === 'Dismissed') summary = evidence = ''
  else {
    if (!/^[^\p{Cc}\p{Cf}<>]{20,350}$/u.test(summary) || /https?:|www\./i.test(summary))
      throw Error('Write a short original summary without links')
    const link = new URL(evidence)
    if (
      link.protocol !== 'https:' ||
      link.username ||
      link.password ||
      link.port ||
      ![
        'taylorswift.com',
        'www.taylorswift.com',
        'snopes.com',
        'www.snopes.com',
        'factcheck.org',
        'www.factcheck.org',
        'consumer.ftc.gov',
        'www.ticketmaster.com',
        'help.ticketmaster.com',
      ].includes(link.hostname) ||
      link.pathname === '/' ||
      link.search ||
      link.hash ||
      link.href.length > 500
    )
      throw Error('Use a direct link to an approved evidence source')
    evidence = link.href
  }
  return `INSERT OR REPLACE INTO radar_reviews SELECT ${sql(id)},${sql(action)},${sql(summary)},${sql(evidence)},unixepoch()*1000 FROM radar_state,json_each(data,'$.items') WHERE value->>'id'=${sql(id)} LIMIT 1 RETURNING id,verdict`
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = [
    'wrangler@4',
    'd1',
    'execute',
    'EXCHANGE',
    '--remote',
    '--command',
    statement(...process.argv.slice(2)),
  ]
  const npm = process.env.npm_execpath
  const result = spawnSync(npm ? process.execPath : 'npx', npm ? [npm, 'exec', '--', ...args] : args, {
    stdio: 'inherit',
  })
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
}
