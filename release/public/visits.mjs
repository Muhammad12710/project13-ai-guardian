import { attribution, optedOut } from './attribution.mjs'
// Capture only the three approved tags, before any fragment routing. One event per document.
if (location.origin === 'https://swiftie-check.pages.dev' && !optedOut()) {
  const view = attribution(location)
  function count() {
    if (document.visibilityState !== 'visible') return
    document.removeEventListener('visibilitychange', count)
    if (!view || optedOut()) return
    fetch('/api/visits', {
      method: 'POST',
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      keepalive: true,
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'X-Swiftie': 'visit' },
      body: JSON.stringify(view),
    }).catch(() => {})
  }
  document.addEventListener('visibilitychange', count)
  count()
}
