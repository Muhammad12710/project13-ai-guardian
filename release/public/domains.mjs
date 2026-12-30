export const reasons = {
  tickets: 'Ticket fraud',
  store: 'Fake store',
  phishing: 'Phishing',
  impersonation: 'Impersonation',
}
export function validHost(host) {
  return (
    typeof host === 'string' &&
    host.length <= 253 &&
    /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/.test(host) &&
    !/\.(?:example|invalid|localhost|test|local|internal|onion)$/.test(host) &&
    !/(^|\.)(?:example\.(?:com|org|net)|taylorswift\.com|ticketmaster\.com|axs\.com|swiftie-check\.pages\.dev)$/.test(
      host,
    )
  )
}
export function extractHost(raw) {
  const input = raw.trim()
  if (!input || /[\s\\@]/.test(input)) return ''
  try {
    const url = new URL(/^https?:\/\//i.test(input) ? input : 'https://' + input)
    const host = url.hostname.replace(/\.$/, '')
    return validHost(host) ? host : ''
  } catch {
    return ''
  }
}
export const endpoint = '/api/domains'
export async function loadList() {
  try {
    const res = await fetch(endpoint, {
      signal: AbortSignal.timeout(9500),
      redirect: 'error',
      credentials: 'omit',
      cache: 'no-store',
    })
    if (!res.ok) return null
    const { domains } = await res.json()
    if (!Array.isArray(domains) || !domains.every((h) => validHost(h))) return null
    return new Set(domains)
  } catch {
    return null
  }
}
export function setupReport(root) {
  const field = root.querySelector('#candidate'),
    preview = root.querySelector('#domainPreview')
  const send = root.querySelector('#sendDomain'),
    status = root.querySelector('#domainStatus')
  const reason = root.querySelector('#reason'),
    consent = root.querySelector('#consent')
  function reset() {
    const host = extractHost(field.value)
    preview.textContent =
      host || (field.value ? 'Enter a public domain without credentials.' : 'No domain selected')
    consent.checked = false
    consent.disabled = !host
    send.disabled = true
    status.textContent = ''
  }
  field.oninput = reason.onchange = reset
  consent.onchange = () => (send.disabled = !consent.checked)
  send.onclick = async () => {
    const host = extractHost(field.value)
    if (!consent.checked || !host || host !== preview.textContent || send.disabled) return
    const category = reason.value
    for (const e of [field, reason, send, consent]) e.disabled = true
    status.textContent = 'Submitting…'
    try {
      const r = await fetch(endpoint, {
        method: 'POST',
        redirect: 'error',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json', 'X-Swiftie': 'domain' },
        body: JSON.stringify({ host, category }),
        signal: AbortSignal.timeout(10000),
      })
      if (r.status === 429) {
        status.textContent = 'Too many submissions. Please wait an hour.'
        return
      }
      if (r.status !== 202 || !(await r.json()).accepted) throw Error()
      field.value = ''
      reset()
      status.textContent = 'Received for review. Only approved domains appear on the list.'
    } catch {
      status.textContent = 'Submission not confirmed. Try again later.'
    } finally {
      field.disabled = reason.disabled = false
      consent.checked = false
      consent.disabled = !field.value
    }
  }
}
