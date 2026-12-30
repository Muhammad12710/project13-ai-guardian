export const labels = ['Link', 'Image', 'Audio', 'Video', 'Tickets', 'Merch', 'DM']
export const examples = {
  6: 'Hi, this is Taylor from my private account. You won a meet and greet! Keep this between us and pay the release fee by gift card.',
  0: 'https://taylorswift-vip-giveaway.example/claim?redirect=https://prizes.example',
  4: 'Selling 2 front row tickets. Pay by gift card only in the next 10 minutes. I can only send screenshots, no transfer.',
  5: 'Official Taylor Swift store! 90% off today only. Free cardigan, just pay shipping.',
}
const known = [
  'taylorswift.com',
  'www.taylorswift.com',
  'store.taylorswift.com',
  'ticketmaster.com',
  'www.ticketmaster.com',
  'www.axs.com',
  'axs.com',
]
export function parseLink(value) {
  let s = value.trim()
  const err = new Error('Enter a complete website address, such as https://example.com.')
  if (!s || s.length > 4096 || /[\s\\\u0000-\u001f]/.test(s)) throw err
  if (!/^https?:\/\//i.test(s) && (/^[a-z][a-z0-9+.-]*:(?!\d+($|\/))/i.test(s) || s.includes('://')))
    throw err
  let u
  try {
    u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s)
  } catch {
    throw err
  }
  let host = u.hostname.replace(/\.$/, '')
  if (
    !host.startsWith('[') &&
    (!host.includes('.') ||
      host.split('.').some((a) => !/^([a-z0-9]|[a-z0-9][a-z0-9-]{0,61}[a-z0-9])$/.test(a)))
  )
    throw err
  return { u, host }
}
export function assess(kind, value = '', msg = '', reviewed) {
  const signals = [],
    notes = []
  let weight = 0
  function add(n, why) {
    signals.push(why)
    weight += n
  }
  msg = msg.normalize('NFKC').replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '').trim()
  if (kind === 6 && msg.length < 10) throw Error('Paste at least 10 characters of the message.')
  if (kind !== 0 && !value.trim() && msg.length < 10)
    throw Error('Paste a link or at least 10 characters from the offer.')
  let urls = [
    ...new Set(
      [
        value.trim(),
        ...Array.from(msg.matchAll(/https?:\/\/[^\s<>"']+/gi), (m) => m[0].replace(/[.,!;)\]]+$/, '')),
      ].filter(Boolean),
    ),
  ]
  if (urls.length > 5) throw Error('Check up to five addresses at a time.')
  for (const raw of urls) {
    const { u, host } = parseLink(raw)
    if (reviewed?.has(host)) add(3, 'Community alert · ' + host + ' is on the reviewed list. Avoid entering payment or login details.')
    const match = known.includes(host)
    const ref =
      host.endsWith('.taylorswift.com') ||
      host.endsWith('.ticketmaster.com') ||
      host.endsWith('.axs.com')
    notes.push(
      'Domain · ' + host + (match ? ' (matches a listed domain)' : ' (not on our short reference list)'),
    )
    if (u.protocol === 'http:') add(1, 'The address uses unencrypted HTTP.')
    if (u.username || u.password)
      add(3, 'An @ sign separates embedded credentials from the actual destination.')
    if (host.includes('xn--'))
      add(1, 'Internationalized domain. Check the spelling for lookalike characters.')
    if (/^\d+\.\d+\.\d+\.\d+$|^\[/.test(host))
      add(2, 'The link uses a numeric network address instead of a domain name.')
    if (/(^|\.)(bit\.ly|t\.co|tinyurl\.com|is\.gd|cutt\.ly|rb\.gy|shorturl\.at|ow\.ly)$/.test(host))
      add(1, 'A shortened link conceals its final destination.')
    const clean = host
      .replace(/0/g, 'o')
      .replace(/1/g, 'i')
      .replace(/5/g, 's')
      .replace(/[^a-z]/g, '')
    if (
      !match &&
      !ref &&
      /taylorswift|taylorswiftstore|taylornation|ticketmaster|tayiorswift/.test(clean)
    )
      add(
        2,
        'A brand name or lookalike appears outside its usual domain. Independent fan sites may also do this.',
      )
    if (
      !match &&
      /giveaway|claim[-_]?now|free[-_]?ticket|verify[-_]?account|vip[-_]?pass/i.test(host + u.pathname)
    )
      add(1, 'The address uses giveaway, VIP or account verification language.')
    if ([...u.searchParams.values()].some((v) => /^(https?:)?\/\//i.test(v)))
      add(1, 'The query contains another destination. It may redirect you elsewhere.')
    if (u.port) add(1, 'This address uses an uncommon web port.')
    if (
      kind === 5 &&
      host !== 'store.taylorswift.com' &&
      /official (?:taylor swift )?(?:store|merch)/i.test(msg)
    )
      add(1, 'The official-store claim needs independent confirmation.')
  }
  const rules = [
    [
      3,
      /gift ?cards?|steam code|itunes code|crypto(?:currency)?\b|bitcoin|usdt\b|wire transfer|friends (?:and|&) family/i,
      'The seller mentions payment methods that may offer little recourse.',
    ],
    [
      3,
      /send.{0,30}(?:login|code|otp|password)|one.time (?:code|password)|verification code|security code|sign in for me/i,
      'The message mentions sharing a login or verification code.',
    ],
    [
      1,
      /right now|hurry|asap|next \d+ min|today only|last chance|immediately|act fast/i,
      'Time pressure can discourage independent checks.',
    ],
    [
      2,
      /deposit first|advance payment|pay (?:me )?first|payment upfront|upfront fee|pay.{0,10}shipping|activation fee|release fee/i,
      'An advance payment or a fee is being requested.',
    ],
    [
      1,
      /no refunds?|no buyer protection|non.refundable|no paypal|no goods and services/i,
      'Read the refund and buyer protection conditions carefully.',
    ],
    [
      1,
      /whatsapp|telegram|off.platform|outside (?:the )?(?:app|platform)/i,
      'Moving a transaction away from the platform can remove safeguards.',
    ],
  ]
  if (kind === 6) {
    rules.push(
      [2, /private (?:fan |backup )?(?:account|page|profile)|(?:i(?:’|'| a)?m|this is|it.s) (?:the real )?(?:taylor(?: swift)?|taylor nation)\b|taylor.s (?:agent|manager|team)/i,
        'A private account or artist identity is being claimed. Anyone can reuse a profile photo.'],
      [1, /keep (?:it|this) (?:a secret|between us|private)|don.t tell|tell no one|do not (?:share this|tell anyone)/i,
        'Secrecy can isolate you from people who could check the offer.'],
      [2, /fan (?:id|card|membership)|meet (?:and|&) greet|backstage|you(?:.ve| have)? (?:won|been selected)|claim (?:your|a) prize|vip membership/i,
        'A prize, special access or fan credential needs independent confirmation.'],
      [3, /(?:send|share|forward|read|give).{0,40}(?:passcode|pin\b|\d[ -]?digit|qr code|barcode|passport|bank details)|verification fee|processing fee|pay to (?:chat|meet|claim)/i,
        'A request for a sensitive credential, personal document or access fee needs urgent review.'],
    )
    if (/(?:www\.|\b[\w-]+\.(?:com|net|org|shop|live|xyz|example)\b)/i.test(msg.replace(/https?:\/\/\S+/gi,'')))
      add(1, 'There may be an address without https:// in this message. Check it separately in Link.')
  }
  if (kind === 4)
    rules.push(
      [
        2,
        /screenshots?|screen record|pdf only|no transfer|can.?t transfer|cannot transfer/i,
        'A screenshot or PDF may not admit you. Check the event’s actual transfer rules.',
      ],
      [
        1,
        /meet (?:and|&) greet|backstage pass|vip access/i,
        'Verify premium access directly with the organizer.',
      ],
    )
  if (kind === 5)
    rules.push(
      [
        1,
        /(?:[7-9]\d|100)\s*%\s*(?:off|discount)|free (?:merch|cardigan|hoodie|vinyl)/i,
        'An extreme discount or free item can be a lure.',
      ],
      [1, /replica|dupe|unofficial/i, 'The listing may describe unofficial merchandise.'],
    )
  for (const [n, re, reason] of rules) if (re.test(msg)) add(n, reason)
  if (!urls.length && kind === 0) throw Error('Paste the link you want to check.')
  if (!urls.length) notes.push('No web address checked.')
  if (urls.length && reviewed === null) notes.push('Community list unavailable. Only local rules ran.')
  if (urls.length && reviewed instanceof Set && !signals.some(s => s.startsWith('Community alert')))
    notes.push(reviewed.size ? 'No exact community list match. This does not establish safety.' : 'The community list has no active entries yet.')
  const level = weight >= 3 ? 'risk' : weight ? 'warn' : 'neutral'
  const action =
    kind === 6 ? 'Stop the conversation. Check the announcement on the artist’s own site and report impersonation in the app. Never send a code or payment to prove you are a fan.' : kind === 4
      ? 'Confirm the event and transfer in the ticket provider’s own app before paying.'
      : kind === 5
        ? 'Compare the offer with the store linked from the artist’s website.'
        : 'Open the official site separately and look for the same announcement there.'
  return {
    level,
    title:
      level === 'risk' ? 'High-risk signs' : weight ? 'Worth a closer look' : 'No obvious warning signs',
    summary: weight
      ? 'Pause before opening the link, sending money or entering personal details.'
      : 'These checks cannot establish that an offer or destination is safe.',
    signals: [...new Set(signals)],
    notes,
    action,
    limit:
      'Checked on this device. No site was visited. We cannot verify the seller, inventory, page contents or redirects. Message checks look for English phrases, which can also occur in legitimate offers.',
  }
}
