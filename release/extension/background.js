const api = globalThis.browser || chrome
const origin = 'https://swiftie-check.pages.dev'
const state = api.storage.local
async function read(path) {
  const res = await fetch(origin + path, {
    credentials: 'omit',
    redirect: 'error',
    cache: 'no-store',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(12000),
  })
  if (!res.ok) throw Error('Cannot refresh')
  return res.json()
}
async function notify(id, message) {
  await api.notifications.create(id, {
    type: 'basic',
    title: 'Swiftie Check',
    message,
    iconUrl: api.runtime.getURL('icon.png'),
  })
}
async function refresh() {
  const { alerts, last } = await state.get(['alerts', 'last'])
  const list = read('/api/domains').then(({ domains }) => {
    if (
      !Array.isArray(domains) ||
      !domains.every((x) => typeof x === 'string' && /^[a-z0-9.-]{1,253}$/.test(x))
    )
      throw Error()
    return state.set({ domains, checked: Date.now() })
  })
  const news =
    alerts &&
    read('/api/radar').then(async (data) => {
      const latest = data.alerts[0]?.reviewed || 0
      if (latest > last && (await state.get('alerts')).alerts)
        await notify('radar', 'A new reviewed alert is available. Open Radar for details.')
      await state.set({ last: Math.max(last || 0, latest) })
    })
  await Promise.allSettled([list, news])
}
async function start() {
  await api.alarms.create('update', { periodInMinutes: 15 })
  await refresh()
}
api.runtime.onInstalled.addListener(start)
api.runtime.onStartup.addListener(start)
api.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'update') return refresh()
})
api.webNavigation.onCommitted.addListener(async ({ url, tabId, frameId }) => {
  if (frameId !== 0 || tabId < 0) return
  const { domains, checked } = await state.get(['domains', 'checked'])
  const u = new URL(url)
  const fresh = checked && Date.now() - checked < 3600000
  const hit = fresh && /^https?:$/.test(u.protocol) && domains?.includes(u.hostname.replace(/\.$/, ''))
  await api.action.setBadgeBackgroundColor({ tabId, color: '#b3291b' })
  await api.action.setBadgeText({ tabId, text: hit ? '!' : fresh ? '' : '?' })
  if (hit)
    await notify(
      'warning',
      'This hostname is on the reviewed warning list. Pause before sharing details or sending money.',
    )
})
