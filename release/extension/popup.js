const api = globalThis.browser || chrome
async function openPopup() {
  const [tab] = await api.tabs.query({ active: true, currentWindow: true })
  const badge = await api.action.getBadgeText({ tabId: tab.id })
  const { checked, alerts, domains } = await api.storage.local.get(['checked', 'alerts', 'domains'])
  document.querySelector('#result').textContent =
    !checked || Date.now() - checked >= 3600000
      ? 'List unavailable or outdated.'
      : badge === '!'
        ? 'Warning. This hostname matched the reviewed list.'
        : 'No active warning. Reload to recheck. This does not guarantee safety.'
  document.querySelector('#stamp').textContent = checked
    ? domains.length + ' entries · updated ' + new Date(checked).toLocaleString()
    : 'Waiting for the first update.'
  const opt = document.querySelector('#opt')
  opt.checked = !!alerts
  opt.onchange = () => api.storage.local.set({ alerts: opt.checked, last: Date.now() })
}
openPopup()
