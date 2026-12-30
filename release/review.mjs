// The moderator uses their Cloudflare account. No public moderation endpoint.
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
export function statement(action, id, host) {
  if (action === 'list')
    return "SELECT id,host,category,state,datetime(created,'unixepoch') AS submitted,datetime(expires,'unixepoch') AS expires_utc FROM domain_reports WHERE expires>unixepoch() ORDER BY created"
  if (!/^[1-9]\d{0,14}$/.test(id) || !host || !/^[a-z0-9.-]+$/.test(host))
    throw Error('Provide both the numeric id and the exact hostname from list.')
  const where = `id=${id} AND host='${host}' AND expires>unixepoch()`
  if (action === 'approve')
    return `UPDATE domain_reports SET state='approved',expires=unixepoch()+2592000 WHERE ${where} AND state='pending' RETURNING id,host,state`
  if (action === 'reject')
    return `UPDATE domain_reports SET state='rejected',expires=unixepoch()+604800 WHERE ${where} AND state='pending' RETURNING id,host,state`
  if (action === 'remove') return `DELETE FROM domain_reports WHERE ${where} RETURNING id,host`
  throw Error('Choose list, approve, reject or remove.')
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const sql = statement(...process.argv.slice(2))
  const args = ['wrangler@4', 'd1', 'execute', 'EXCHANGE', '--remote', '--command', sql]
  // npm supplies the JS entry point on Windows, where .cmd needs a shell.
  const npm = process.env.npm_execpath
  const result = spawnSync(
    npm ? process.execPath : 'npx',
    npm ? [npm, 'exec', '--', ...args] : args,
    { stdio: 'inherit' },
  )
  if (result.error) throw result.error
  process.exitCode = result.status ?? 1
}
