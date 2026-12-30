import { keep, special, perfect, make } from './bracelets/design.mjs'
import { paint } from './bracelets/paint.mjs'
// Fictional situations. Each row contains the preferred action, alternative and explanation.
export const scenarios = [
  [
    'A reseller sends a screen recording of two tickets. What would you check next?',
    'The transfer policy in the ticket app',
    'The clock in the recording',
    'A recording can be reused. Check the event rules independently and use a protected resale channel.',
  ],
  [
    'A private account says Taylor chose you for a video call. They ask for a fan card fee.',
    'Stop and report the DM',
    'Ask for a voice note first',
    'A familiar voice can be copied. It cannot establish who controls an account.',
  ],
  [
    'A cardigan is 85% off at store.taylorswift.com.sale.example. Which part gives away the destination?',
    'sale.example at the end',
    'store.taylorswift.com at the start',
    'The familiar words are part of a subdomain. Start from the artist’s own website instead.',
  ],
  [
    'A giveaway needs the six digits your phone just received.',
    'Keep the code private',
    'Send it before it expires',
    'A code might authorize access to your account. A giveaway organizer does not need your sign-in code.',
  ],
  [
    'A clip of Taylor promoting a giveaway looks genuine. The scanner finds no obvious signs.',
    'Check the offer on an official channel',
    'Use the link in the caption',
    'Real footage can have a fake caption. A model can also miss an edit.',
  ],
  [
    'A friend asks you to post your new ticket in the group chat.',
    'Share a text celebration without ticket details',
    'Crop only your name from the screenshot',
    'Barcodes, order IDs and wallet links can expose ticket details even without your name.',
  ],
  [
    'Someone asks you to pay as a friend to save on fees.',
    'Read the buyer protection terms first',
    'Agree if they have a long post history',
    'An established account can be compromised. Check whether resale tickets are covered by the payment service.',
  ],
  [
    'A merch shop has a padlock next to its address. What does that tell you?',
    'The connection is encrypted',
    'The shop has artist approval',
    'An encrypted connection does not verify a store’s identity or its merchandise.',
  ],
  [
    'A seller sends a shortened link to a seating chart.',
    'Find the venue’s chart independently',
    'Open the link in a private tab',
    'Private browsing does not verify a hidden destination.',
  ],
  [
    'A payment is already on its way to a suspected scammer. Who should you contact first?',
    'The payment provider through its app',
    'A recovery account that replied to your post',
    'Act quickly and ask about reversal options. Recovery offers can be another scam.',
  ],
  [
    'A QR sticker on a poster promises last-minute VIP upgrades.',
    'Look up the event on the venue website',
    'Trust the sticker because it is near the venue',
    'Stickers can be replaced. Verify the offer through a channel you find yourself.',
  ],
  [
    'An urgent email says your ticket account is locked. How should you sign in?',
    'Open your usual ticket app directly',
    'Use the reset button in the email',
    'Going directly to the provider avoids a lookalike login page.',
  ],
  [
    'You spot a suspicious clip. How can you warn friends without helping it spread?',
    'Describe the warning signs without reposting it',
    'Repost the full clip and tag the seller',
    'Use the platform’s reporting tools. Avoid amplifying harmful media or accusing an unverified account.',
  ],
]
export const actions = [
  [
    'I sent money or card details',
    'Contact your bank or payment service now through its official app or the number on your card. Ask about stopping or reversing the payment and securing the card. For gift cards, contact the issuer and keep the receipt.',
  ],
  [
    'I shared a password or code',
    'Go directly to the service. Change the password and any reused copies, end unfamiliar sessions, check recovery details and enable two-factor authentication. If locked out, use the official recovery flow.',
  ],
  [
    'I shared a ticket or barcode',
    'Contact the original ticket provider in its app. Ask about securing the ticket and reviewing transfers. Remove public copies.',
  ],
  [
    'I opened a suspicious link',
    'Close the page. Do not approve prompts or run downloads. If you installed something, update your security software and run a scan. Use a trusted device to secure affected accounts.',
  ],
  [
    'I received a suspicious DM',
    'Stop replying. Keep the date and account handle privately. Report the message in the app, then block the sender. Avoid forwarding abusive content.',
  ],
]
export function plan(indices) {
  return actions.filter((_, i) => indices.includes(i)).map((row) => row[1])
}
const shareBox =
  '<button class="outline" id="copyText">Copy for sharing</button><p id="copied" class="fine" role="status"></p>'
export function fanPage(page) {
  if (page === 'quiz') return ['The 13 test', '<div id="game" aria-live="polite"></div>']
  if (page === 'share')
    return ['Share Swiftie Check', '<p id="shareText"></p><div class="actions">' + shareBox + '</div>']
  if (page === 'help')
    return [
      'Your recovery plan',
      '<p>Select everything that happened. No names, codes or payment details needed.</p><div class="options">' +
        actions
          .map(([title], i) => '<label><input type="checkbox" value="' + i + '">' + title + '</label>')
          .join('') +
        '</div><div id="steps" aria-live="polite"></div><p class="fine">See the <a href="https://consumer.ftc.gov/articles/what-do-if-you-were-scammed" target="_blank" rel="noopener noreferrer">FTC recovery guide</a> for US resources. Elsewhere, use your local fraud reporting service.</p><button class="choice" data-page="report">Reporting options</button>',
    ]
}
function share(root, score) {
  const quiz = score !== undefined
  const text =
    (quiz
      ? 'I scored ' + score + '/13 on The 13 test. Can you spot the scam? '
      : 'A free, independent safety check for Swifties. Check a DM, ticket offer or clip on your device. ') +
    location.origin +
    (quiz ? '/#quiz' : '/')
  root.querySelector('#shareText').textContent = text
  root.querySelector('#copyText').onclick = async () => {
    const status = root.querySelector('#copied')
    try {
      await navigator.clipboard.writeText(text)
      status.textContent = 'Copied.'
    } catch {
      status.textContent = 'Select the text above to copy it manually.'
    }
  }
}
export function activateFanPage(page, root) {
  if (page === 'share') share(root)
  if (page === 'help') {
    const panel = root.querySelector('#steps')
    root.querySelector('.options').onchange = () => {
      const steps = plan([...root.querySelectorAll(':checked')].map((el) => Number(el.value)))
      panel.innerHTML = steps.length
        ? '<h3>What to do now</h3><ol>' +
          steps.map((t) => '<li>' + t + '</li>').join('') +
          '</ol><button id="savePlan" class="outline">Save plan</button>'
        : ''
      if (steps.length)
        panel.querySelector('button').onclick = () => {
          const a = document.createElement('a')
          a.download = 'SwiftieCheck-plan.txt'
          a.href = URL.createObjectURL(
            new Blob(['Swiftie Check\n\n' + steps.join('\n\n')], { type: 'text/plain' }),
          )
          a.click()
          setTimeout(() => URL.revokeObjectURL(a.href), 3000)
        }
    }
  }
  if (page !== 'quiz') return
  const game = root.querySelector('#game')
  let score = 0,
    i = 0
  function draw() {
    root.closest('dialog').scrollTop = 0
    if (i === scenarios.length) {
      game.innerHTML =
        '<h3>Score · ' +
        score +
        '/13</h3><p id="shareText"></p><div class="actions">' +
        shareBox +
        '<button class="text" data-page="quiz">Play again</button></div>'
      const prize = document.createElement('div')
      prize.className = 'prize'
      prize.innerHTML =
        '<canvas width="300" height="300"></canvas><div><strong>Guardian 13 unlocked</strong><p></p><a href="/bracelets/#collection">Open my collection</a></div>'
      const flawless = score === 13
      const reward = flawless ? perfect : special
      if (flawless) prize.querySelector('strong').textContent = 'Perfect score · Fearless 13 unlocked'
      paint(prize.querySelector('canvas').getContext('2d'), reward, { scale: 0.25 })
      try {
        keep(special, 'Reward')
        if (flawless) keep(perfect, 'Reward')
        prize.querySelector('p').textContent = flawless
          ? 'Both Guardian 13 and Fearless 13 are in your collection.'
          : 'The midnight and gold bracelet is in your collection.'
      } catch {
        prize.querySelector('p').textContent = 'No storage available. Save your reward as an image.'
        const image = prize.querySelector('canvas')
        image.width = image.height = 1200
        paint(image.getContext('2d'), reward, { card: true })
        const link = prize.querySelector('a')
        link.download = flawless ? 'Fearless-13.png' : 'Guardian-13.png'
        link.href = image.toDataURL()
        link.textContent = 'Download reward'
      }
      game.prepend(prize)
      share(game, score)
      game.querySelector('button').focus({ preventScroll: true })
      return
    }
    const [prompt, right, wrong, why] = scenarios[i]
    const answers = Math.random() < 0.5 ? [right, wrong] : [wrong, right]
    game.innerHTML =
      '<p class="fine">Scenario ' +
      (i + 1) +
      ' of 13 · ' +
      score +
      ' correct</p><progress value="' +
      i +
      '" max="13" aria-label="Completed"></progress><h3 tabindex="-1">' +
      prompt +
      '</h3>' +
      answers.map((a) => '<button class="choice">' + a + '</button>').join('') +
      '<div id="explain"></div>'
    if (i) game.querySelector('h3').focus({ preventScroll: true })
    const buttons = game.querySelectorAll('button')
    buttons.forEach(
      (b, index) =>
        (b.onclick = () => {
          const win = answers[index] === right
          score += Number(win)
          for (const btn of buttons) btn.disabled = true
          buttons[answers.indexOf(right)].classList.add('correct')
          const explain = game.querySelector('#explain')
          explain.innerHTML =
            '<p><strong>' +
            (win ? 'Good call. ' : 'Take another look. ') +
            '</strong>' +
            why +
            '</p><button class="outline">' +
            (++i === scenarios.length ? 'See my score' : 'Next scenario') +
            '</button>'
          const next = explain.querySelector('button')
          next.onclick = draw
          next.focus()
        }),
    )
  }
  draw()
}

if (typeof document !== 'undefined') {
  const mini = document.getElementById('mini')
  if (mini) paint(mini.getContext('2d'), make(6, 'SWIFTIE'), { scale: 0.3 })
}
