import { unzipSync, strFromU8 } from 'fflate'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
for (const target of ['chrome', 'firefox']) {
  const files = unzipSync(readFileSync('dist/' + target + '.zip'))
  const manifest = JSON.parse(strFromU8(files['manifest.json']))
  assert.equal(manifest.manifest_version, 3)
  assert.equal(manifest.background.service_worker || manifest.background.scripts[0], 'background.js')
  for (const f of ['popup.html', 'popup.js', 'icon.png']) assert(files[f].length > 0)
  const state = {},
    requests = [],
    notices = []
  let committed, tick, badge
  const mock = { addListener() {} }
  const api = {
    storage: { local: { get: async () => state, set: async (o) => Object.assign(state, o) } },
    runtime: { getURL: (k) => k, onInstalled: mock, onStartup: mock },
    alarms: { onAlarm: { addListener: (f) => (tick = f) } },
    webNavigation: { onCommitted: { addListener: (f) => (committed = f) } },
    action: { setBadgeText: (b) => (badge = b.text), setBadgeBackgroundColor() {} },
    notifications: { create: (id) => notices.push(id) },
  }
  const fetch = async (url) => {
    requests.push(url)
    return { ok: true, json: async () => ({ domains: ['sample.invalid'], alerts: [{ reviewed: 100 }] }) }
  }
  vm.runInNewContext(strFromU8(files['background.js']), {
    [target === 'chrome' ? 'chrome' : 'browser']: api,
    URL,
    fetch,
    AbortSignal,
  })
  const update = () => tick({ name: 'update' })
  const nav = (host) =>
    committed({ frameId: 0, tabId: 1, url: 'https://' + host + '/ignore?test=private' })
  await update()
  await nav('sample.invalid.example')
  assert.equal(badge, '')
  await nav('sample.invalid')
  assert.equal(badge, '!')
  state.checked -= 3600001
  await nav('sample.invalid')
  assert.equal(badge, '?')
  state.alerts = true
  state.last = 50
  await update()
  await update()
  assert.deepEqual(notices, ['warning', 'radar'])
  assert(
    requests.every((url) => /^https:\/\/swiftie-check\.pages\.dev\/api\/(domains|radar)$/.test(url)),
  )
  assert(!JSON.stringify(state).includes('private'))
}
console.log(
  'Both extension archives, local matching, notifications and stale lists passed with mocked browser APIs.',
)
