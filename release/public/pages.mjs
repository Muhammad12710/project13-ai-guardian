import { labels } from './checks.mjs'
const external = (href, text) =>
  '<a href="' + href + '" target="_blank" rel="noopener noreferrer">' + text + '</a>'
export const guides = [
  [
    'Ticket scams',
    'Check resale offers before you pay.',
    [
      'Find the event through the venue or artist’s website. Check the date and whether transfers are allowed.',
      'Confirm tickets in your own ticketing account. Screenshots can be reused, and rotating barcodes such as SafeTix can change.',
      'Avoid pressure to pay off-platform or use gift cards. Read the buyer protection terms before committing.',
      'Keep barcodes, order numbers and wallet links out of public posts.',
    ],
  ],
  [
    'AI impersonation',
    'Spot fake voices and videos.',
    [
      'Look for the original announcement on the artist’s official channels. A familiar face or voice does not establish who posted it.',
      'Check for cuts around the offer, changes in room noise and words that do not match mouth movements. Compression can cause similar artifacts.',
      'If a clip asks for money or login details, verify it separately. Even genuine footage can be paired with a fraudulent caption or link.',
      'Avoid spreading harmful media. Report the post directly on its platform.',
    ],
  ],
  [
    'Fake merch',
    'Recognize copycat stores.',
    [
      'Start at ' +
        external('https://www.taylorswift.com/', 'the artist’s website') +
        ' or ' +
        external('https://store.taylorswift.com/', 'the US store') +
        '. Regional storefronts can have different addresses.',
      'Compare the domain, price and return policy. A padlock alone only indicates an encrypted connection.',
      'Be wary of free items that require payment details for shipping. Check for recurring fees and read independent reviews.',
    ],
  ],
  [
    'Giveaway scams',
    'Check the source of a prize.',
    [
      'Check whether you entered a contest and read its published rules. Check the organizer’s own site in a fresh browser tab.',
      'Do not send gift card numbers or account codes to collect a prize. Report unexpected messages in the app.',
    ],
  ],
  [
    'Suspicious links',
    'Understand where a link goes.',
    [
      'Read the domain before the first single slash after https://. In taylorswift.com.example the destination is under .example.',
      'Shorteners can hide destinations. Search for the event or store independently instead of following a link.',
      'Never paste sign-in links, ticket tokens or private reset links into a public post.',
    ],
  ],
  [
    'After a scam',
    'Protect accounts and save evidence.',
    [
      'If you paid, contact your bank or payment service immediately through a trusted number or app. Ask what options are available.',
      'If you shared your password, change it on the real service and anywhere it was reused. End unknown sessions and turn on multi-factor authentication.',
      'Save receipts and the message URL privately. Report the account on the platform. Be skeptical of paid recovery offers.',
    ],
  ],
]
export function pages(page, totals, icon) {
  const btn = (id, t, i) =>
    '<button type="button" class="choice" data-page="' +
    id +
    '">' +
    icon(i) +
    '<span>' +
    t +
    '</span>' +
    icon('chevron-right') +
    '</button>'
  const all = btn('guides', 'All safety guides', 'book-open')
  if (/^guide\d$/.test(page)) {
    const [title, desc, steps] = guides[Number(page.slice(-1))]
    return [
      title,
      '<p>' +
        desc +
        '</p><ol>' +
        steps.map((s) => '<li>' + s + '</li>').join('') +
        '</ol>' +
        btn('report', 'Report a scam', 'flag') +
        all,
    ]
  }
  if (page === 'guides')
    return [
      'Safety guides',
      guides
        .map(([title], i) =>
          btn(
            'guide' + i,
            title,
            ['ticket', 'audio-lines', 'shopping-bag', 'sparkles', 'link', 'shield-check'][i],
          ),
        )
        .join(''),
    ]
  if (page === 'domains')
    return [
      'Suggest a domain',
      `<p>Help other Swifties spot scams. We review suggestions before listing a domain. No complaint goes to an outside service.</p>
      <div class="suggest">
        <label>Website address<input id="candidate" type="text" inputmode="url" placeholder="Paste a link or domain" maxlength="4096" spellcheck="false" autocomplete="off"></label>
        <label>Why are you concerned?<select id="reason"><option value="tickets">Ticket fraud</option><option value="store">Fake store</option><option value="phishing">Phishing</option><option value="impersonation">Impersonation</option></select></label>
        <div class="proof">Domain for review<strong id="domainPreview">No domain selected</strong></div>
        <small>Only the domain above and your category will be sent. Skip private links and personal subdomains. Approved domains become public for 30 days.</small>
        <label class="agree"><input type="checkbox" id="consent" disabled> I want to share this domain for review.</label>
        <button id="sendDomain" type="button" class="primary" disabled>Send for review</button>
        <span role="status" id="domainStatus"></span>
      </div>` + btn('privacy', 'Privacy', 'lock-keyhole'),
    ]
  if (page === 'report')
    return [
      'Report a scam',
      `<p>If you paid or shared a password, secure your account and contact your payment provider first.</p>
 ` + btn('domains', 'Suggest a domain for review', 'link') + `<h3>1. Save the details privately</h3><p>Keep the post URL, seller handle, date, receipts and messages. Hide ticket barcodes, payment details and personal data in screenshots. Avoid downloading or resending abusive content.</p>
 <h3>2. Report it on the platform</h3><p>Use the post or profile menu and choose Report. Select scam, fraud or impersonation as appropriate. Contact the original ticket seller through its own help center for ticket issues.</p>
 <h3>3. Choose a reporting channel</h3><p>Use your country’s consumer protection or cybercrime service. For US fraud reports, visit ${external('https://reportfraud.ftc.gov/', 'ReportFraud.ftc.gov')}. For a suspected phishing page, use ${external('https://safebrowsing.google.com/safebrowsing/report_phish/', 'Google Safe Browsing')}.</p>
 <p class="fine">External sites have their own privacy policies. External reports are up to you. Domain suggestions are separate and optional.</p>` +
        btn('help', 'Make a recovery plan', 'shield-check'),
    ]
  if (page === 'stats') {
    const n = totals.reduce((s, [v]) => s + v, 0),
      hits = totals.reduce((s, [, v]) => s + v, 0)
    return [
      'Scan stats',
      `<p>On this browser only · ${n} completed · ${hits} with warnings</p><h3>Scans by type</h3>` +
        totals
          .map(
            ([count, flag], i) =>
              '<div class="statsrow"><span>' +
              labels[i] +
              '</span><div class="track"><div style="width:' +
              (100 * count) / Math.max(n, 1) +
              '%"></div></div><b>' +
              count +
              '</b><small>' +
              flag +
              ' flagged</small></div>',
          )
          .join('') +
        '<p class="fine">Warnings are review prompts, not confirmed fraud. Examples and failed scans are excluded. Only counts are kept. Restricted browser storage may reset them on reload.</p>' +
        (n
          ? '<div class="actions"><button class="outline" id="erase">' +
            icon('trash-2') +
            'Reset stats</button></div>'
          : ''),
    ]
  }
  if (page === 'privacy')
    return [
      'Privacy',
      `<p>The scanner processes your inputs in this browser. It never opens a submitted link or uploads a file for analysis.</p>
 <h3>What stays here</h3><p>The scanner saves only aggregate counts. Challenge answers and recovery choices reset when you close them. Files, URLs, messages, scores and filenames are excluded. You can reset counts in Scan stats. Saved text reports may include a domain and are yours to manage.</p>
 <h3>Community list</h3><p>For links, we download the same reviewed list for everyone. Matching happens here. Only Suggest a domain sends the displayed hostname and category after confirmation. Pending entries expire after 14 days, rejected entries after 7 and approved entries after 30. Expired records are purged on the next submission. A hashed network identifier limits submissions per hour. Hosting logs and backups may last longer.</p><h3>Friendship bracelets</h3><p>The collection, quiz reward and pending swap key are stored on this browser. Gift links include your design in the URL fragment. Anyone with a link can read the design. A random swap sends a preset design and optional self-selected country to Cloudflare for matching. The exchange keeps a request identifier and expiring designs. Short-lived network fingerprints limit spam. See the exchange for retention details.</p><h3>What travels over the network</h3><p>Your browser requests the site and model files from the host. Hosting and access services may handle request metadata such as IP addresses. Following an external resource opens another site. There are no third-party analytics in this app.</p>` +
        btn('stats', 'Scan stats', 'activity'),
    ]
  if (page === 'method')
    return [
      'How it works',
      `<h3>Links, DMs, tickets and merch</h3><p>We parse web addresses, compare a short list of domains and look for misleading names, embedded credentials, hidden destinations and suspicious English phrases about sales, private accounts, secrecy and fan access. We also compare exact hostnames against a moderator-reviewed list on your device. Unlisted sites may still be dangerous. We do not inspect live shops or validate barcodes.</p>
 <h3>Images and videos</h3><p>${external('https://huggingface.co/prithivMLmods/Deepfake-Detection-Exp-02-22-ONNX', 'Deepfake Detection Exp 02-22')} (ViT) checks the full image fitted to 224 × 224. YuNet can select the largest face for a second pass. An independent logistic classifier measures 63 frequency bands. The models are shown separately. Either can trigger a review. The ViT missed every generated image on our main whole-image benchmark at the current cutoff. A gap above 45 points triggers a disagreement label. EXIF and embedded C2PA integrity checks are separate. Signer trust and remote manifests are not checked. Video samples 5–13 frames with ViT and measures pixel changes. Audio is checked separately on supported short clips. There is no lip-sync test.</p>
 <h3>Audio</h3><p>${external('https://github.com/clovaai/aasist', 'AASIST')} checks up to seven 4.04-second speech segments at 16 kHz for spoofing patterns. It does not identify a person. Singing, noisy clips and newer synthesis techniques may produce misleading results.</p>
 <h3>Reading the score</h3><p>Scores run from 0 to 1 internally and are shown out of 100. Any sample at or above 0.80 prompts review. A maximum over 0.20 but below 0.80 is inconclusive. Other results can still be fake. These experimental cutoffs are not calibrated probabilities.</p><p>See the benchmark on Radar for an offline evaluation. Accuracy on fan submissions is unknown. Both false positives and missed fakes are possible. Verify with independent sources.</p>
 <h3>Local self-test</h3><p>Run all seven checks using sample offers, a test tone and color patterns. This checks execution only and downloads up to 115 MB.</p><button class="choice" id="diagnose">Run self-test</button><p id="diagnostic" class="fine" role="status" style="white-space:pre-line"></p><p class="fine">${external('licenses.txt', 'Model and software licenses')}</p>`,
    ]
  return [
    'About Swiftie Check',
    `<p>Swiftie Check is a free, independent safety toolkit for Swifties. Check a resale message, a suspicious store or a clip claiming to be from an artist before you act.</p><h3>Protect the artist. Protect the fans. Protect reality.</h3><p>Version 7.0 · Experimental media checks</p><p class="fine">This fan project is not affiliated with or endorsed by Taylor Swift, Taylor Nation or any ticket seller. It cannot certify authenticity.</p>` +
      btn('method', 'How it works', 'scan-line') +
      btn('privacy', 'Privacy', 'lock-keyhole') +
      all,
  ]
}
