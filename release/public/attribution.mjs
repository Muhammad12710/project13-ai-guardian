// Shared with Pages Functions. Arbitrary query strings must never reach D1.
const pages = { '/': 'scanner', '/radar/': 'radar', '/bracelets/': 'bracelets' }
export const sources = [
  'untagged',
  'threads',
  'instagram',
  'x',
  'facebook',
  'tiktok',
  'reddit',
  'youtube',
  'bluesky',
  'github',
  'discord',
  'telegram',
  'other',
  'owner',
]
export const campaigns = ['none', 'launch', 'bracelets', 'quiz', 'safety', 'demo', 'radar', 'other']
function tag(params, key, list) {
  const value = params.get(key)?.trim().toLowerCase()
  if (!value) return list[0]
  return list.includes(value) ? value : 'other'
}
export function attribution({ pathname, search }) {
  if (!Object.hasOwn(pages, pathname)) return null
  const params = new URLSearchParams(search)
  return {
    page: pages[pathname],
    source: tag(params, 'utm_source', sources),
    campaign: tag(params, 'utm_campaign', campaigns),
  }
}
export function allowed(data) {
  return (
    data !== null &&
    typeof data === 'object' &&
    Object.keys(data).length === 3 &&
    Object.values(pages).includes(data.page) &&
    sources.includes(data.source) &&
    campaigns.includes(data.campaign)
  )
}

const key = 'swiftie:skip-views'
function browserOptOut() {
  return (
    navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1'
  )
}
export function optedOut() {
  try {
    return browserOptOut() || localStorage.getItem(key) === '1'
  } catch {
    return true
  }
}
export function setupPrivacy(button) {
  function update() {
    button.textContent = browserOptOut()
      ? 'Disabled by your browser'
      : optedOut()
        ? 'Allow page counts'
        : 'Turn off page counts'
    button.disabled = browserOptOut()
  }
  update()
  button.onclick = () => {
    try {
      if (optedOut()) localStorage.removeItem(key)
      else localStorage.setItem(key, '1')
      if (!optedOut() || localStorage.getItem(key) === '1') return update()
    } catch {}
    button.textContent = 'Storage unavailable · counting off'
    button.disabled = true
  }
}
