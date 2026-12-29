import assert from 'node:assert/strict'
import { sources, collect, handle, parseFeed } from '../monitor/engine.mjs'
const now = Date.now()
const feed = (
  title = 'Taylor Swift ticket scam',
  url = 'https://news.google.com/rss/articles/example',
) =>
  '<rss><channel><item><title>' +
  title +
  '</title><link>' +
  url +
  '</link><source>Example</source><pubDate>' +
  new Date(now - 3000).toUTCString() +
  '</pubDate></item></channel></rss>'
const read = async ([id]) =>
  id === 'phish' ? 'https://test.example/taylorswift/tickets?secret=never-store' : ' ' + feed()
const first = await collect({}, read, now)
assert.equal(first.items.length, 2)
assert.equal(first.items[1].feeds.length, 4)
assert.equal(first.items[0].url, null)
assert.equal(first.items[0].title, 'test[.]example')
assert(!JSON.stringify(first).includes('never-store'))
const second = await collect(first, read, now + 60000)
assert.equal(second.added, 0)
assert.equal(second.items[0].firstSeen, now)
const offline = await collect(
  second,
  async () => {
    throw Error('test outage')
  },
  now + 120000,
)
assert.equal(offline.lastSuccess, now + 60000)
assert.equal(offline.items.length, 2)
assert(offline.feeds.every((f) => !f.ok))
for (const item of [
  feed("Taylor Swift's impersonation of her friend"),
  feed('Taylor Swift concert tickets'),
  feed('Ticket fraud'),
  feed('Taylor Swift ticket scam', 'https://untrusted.example/'),
  feed('Taylor Swift ticket scam', 'javascript:alert(1)'),
])
  assert.equal(parseFeed(sources[0], item, now).rows.length, 0)
let data = null
const bucket = {
  get: async () => data && { json: async () => data },
  put: async (_, next) => (data = JSON.parse(next)),
}
const post = new Request('https://example.com/api/monitor/refresh', {
  method: 'POST',
  headers: { 'X-Project13': 'refresh' },
})
assert.equal((await handle(new Request(post.url), bucket, read)).status, 405)
assert.equal((await handle(new Request(post.url, { method: 'POST' }), bucket, read)).status, 403)
await handle(post, bucket, read)
assert.equal((await (await handle(post, bucket, read)).json()).cached, true)
assert.deepEqual(
  await (await handle(new Request('https://example.com/api/monitor'), bucket)).json(),
  data,
)
console.log(
  'Passed: filtering, source restrictions, deduplication, domain masking, outages, persistence and cooldown.',
)
const partial = await collect(first, async (src) => src[0] === 'phish' ? read(src) : null, now + 3600000)
assert.equal(partial.feeds[0].lastSuccess, now)
assert.equal(partial.feeds[0].matches, first.feeds[0].matches)
assert.equal(partial.items.find(i => i.url).lastSeen, now)
assert.equal(partial.items.find(i => !i.url).lastSeen, now + 3600000)
