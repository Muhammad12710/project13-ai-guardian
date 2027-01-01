# Swiftie Check · 7.1

[Open Swiftie Check](https://swiftie-check.pages.dev/) · [Fan Radar](https://swiftie-check.pages.dev/radar/) · [Make a bracelet](https://swiftie-check.pages.dev/bracelets/) · [Try The 13 test](https://swiftie-check.pages.dev/#quiz) · [Recovery plan](https://swiftie-check.pages.dev/#help) · [Launch kit](docs/LAUNCH.md)

Swiftie Check is an independent fan project. The scanner checks messages, links, ticket offers, merch, images, speech and video on your device. The [public Radar](release/radar/README.md) tracks indexed coverage, publishes moderator-reviewed alerts and offers weekly and monthly reports. The separate owner dashboard stays private.

### How reliable are the image checks?

A new on-device texture check looks at three image regions and a wider view. On 1,000 original files it flagged 327 of 500 generated pictures and 5 of 500 real pictures. The previous frequency model flagged 186 and 31 respectively. On a separate collection it caught 57 of 123 generated pictures and incorrectly flagged 8 of 122 real pictures. A low score cannot establish authenticity. [Read the evaluation](release/bench/README.md) or [compare compression and resizing](https://swiftie-check.pages.dev/radar/#benchmark).

Radar checks six direct feeds and rotates eight public news searches. If Google News is rate-limited it can use Bing News. Each feed shows its last successful read. [Private campaign reports](release/ANALYTICS.md) show where tagged visits landed without collecting scans.

[Optional browser alerts](release/extension/README.md) compare exact hostnames locally. The English site also offers a short payment safety guide in six languages. A perfect score on The 13 test unlocks the Fearless 13 bracelet alongside Guardian 13.

## Watch the 30-second demo

[Play or download the MP4](https://github.com/Muhammad12710/project13-ai-guardian/raw/refs/heads/main/docs/media/swiftie-check.mp4) · [Video file](docs/media/swiftie-check.mp4)

This earlier walkthrough shows the previous score layout. A fictional giveaway asks for a gift card. Listen to a generic synthetic voice (Flite, SLT), see the browser’s actual AASIST result, then try a ticket check, a domain suggestion and a friendship bracelet. The demo uses no recording or imitation of Taylor Swift. The displayed score of 1.000 is a rounded model output for one sample. It cannot identify a speaker or prove fraud.

## Inside Swiftie Check

### Threat dashboard · Private edition

The owner can filter reports and review matches. This screenshot uses fictional entries and sample counts. No private feed data is shown.

![Private dashboard with activity chart and fictional reports](docs/media/dashboard.webp)

### Ticket check · Public scanner

The example combines gift cards, time pressure and a screenshot in place of a transfer.

![Ticket scan explaining three high-risk signs](docs/media/tickets.webp)

### Bracelet studio · Public scanner

![Lover palette with a heart charm, editable letter beads and gift controls](docs/media/bracelets.webp)

## Community domain list

Choose **Report a scam → Suggest a domain** to preview exactly what you will share. Only a hostname and category are sent after confirmation. The owner reviews each suggestion. Approved entries trigger exact-host warnings in Link, DM, Tickets and Merch for 30 days. Ordinary checks download the same list for every user and match on the device. [Review, removal and setup](docs/DOMAINS.md).

## Friendship bracelets

The [bracelet studio](docs/BRACELETS.md) adds 36 editable beads, twelve album palettes, twenty colors, four charms, country labels, image export, gift links and a local collection. Completing The 13 test unlocks Guardian 13. Random exchanges require the Cloudflare Pages Function and D1 binding described in the setup guide. Visit [the studio](https://swiftie-check.pages.dev/bracelets/) to make a gift or check a pending exchange.

The [public release](release/README.md) has seven browser checks, including direct messages, plus a 13-question challenge and a personalized recovery checklist. It has no access to the private monitor. Run `cd release && npm ci && npm test` to build and test it. Only release/dist and the swap, domain, Radar and visit-count functions belong on public hosting. The private edition below runs separately with its own six-mode scanner and feed reader.

## Project 13 · Private edition 2.0

**Fan safety, in your hands.** A free browser tool for Swifties who want a second look at a ticket offer, a merch store or a video that sounds too good to be true.

[Threat dashboard](docs/MONITOR.md) · [How the scanner works](docs/METHODS.md) · [Run and test](docs/DEVELOPMENT.md) · [Privacy and reporting](docs/PRIVACY.md)

<p align="center"><img src="dist/crowd.webp" width="520" alt="Two hands wearing friendship bracelets form a heart above a concert crowd"></p>

## Threat dashboard

The private monitor keeps a reading list of public reporting about ticket fraud, merch scams, phishing and AI impersonation. It checks four Google News searches, Snopes, FactCheck.org and the OpenPhish Community feed. A server process refreshes the digest independently of the browser. Open **Threat dashboard** to see which feeds responded, filter the review queue, inspect the reason behind a match and export a filtered JSON list.

**A headline is a lead, not a confirmed incident.** The monitor checks headlines and listed domain strings. It never visits a flagged domain, downloads social media clips, identifies individuals or files complaints. The six on-device checks remain separate. See [what runs and what gets stored](docs/MONITOR.md).

## Why Project 13 exists

Imagine a seller offers two front-row tickets. You have ten minutes to pay, they want gift cards, and all they can send is a screenshot. Which part should make you pause?

Project 13 highlights each warning sign and explains what to verify before you act. You can inspect the offer without visiting the seller's website or sending a private conversation to a scanning service. If a giveaway uses a convincing voice or video, you can also check the media for signs of manipulation.

**The scanner cannot certify a ticket, identify a speaker or guarantee that a purchase is safe.** Check the original source independently, especially when money or account access is involved.

## Try a sample

1. [Start the app locally](#quick-start) and select **Tickets**.
2. Choose **Try an example**. The built-in listing mentions gift cards, a short deadline and screenshots.
3. Open the result. **High-risk signs** explains all three concerns. Look for a transfer inside the ticket provider's own app before paying.
4. Use **Save result** for a local text report or **Report a scam** for reporting instructions. Reports are never filed automatically.

Examples and self-tests stay out of your statistics. You can explore every mode without giving the app any personal data.

## Six ways to check

| Mode | What to provide | What you learn |
| --- | --- | --- |
| Link | A web address | Which hostname the address points to, plus warning signs such as confusing brand names or embedded destinations |
| Tickets | An English listing, seller message or URL | Whether the offer mentions pressure, screenshots, transfer restrictions or risky payment terms |
| Merch | An English offer or store URL | Whether the listing combines giveaway language, large discounts, shipping fees or questionable store claims |
| Image | A clear portrait | A model score for visual patterns associated with synthetic imagery |
| Audio | Clean spoken audio | Anti-spoofing scores for up to three short samples |
| Video | A video clip | Scores and timestamps for five still frames. The soundtrack and lip movements are outside this check |

Use **Safety guides** for practical advice on resale, impersonation, fake stores, giveaways, suspicious links and recovery after a scam.

## Quick start

From the repository root, use Node.js 20 or newer.

```sh
npm start
```

Open [the dashboard](http://127.0.0.1:8000/#monitor) or [the scanner](http://127.0.0.1:8000/). Keep the Node process running for hourly collection, even if you close the browser. Press Ctrl+C to stop. The local digest is stored in the ignored `.monitor/` directory.

No package installation or API keys are required. The dashboard needs a network connection for feed updates. The manual checks use bundled models, fonts and scripts. A static file server can serve the manual scanner only.

## How results work

**Links and offers** use inspectable rules. The app parses the address without following it. It scores specific warning signs and explains why each rule fired. The rules do not check live site reputation, the seller's identity or inventory.

**Media** uses two pretrained models running in a Web Worker through ONNX Runtime Web. The image classifier also evaluates individual video frames. AASIST checks spoken audio. The strongest sampled signal determines the result. A model score of 0.90 does **not** mean there is a 90% chance of fraud.

**Experimental release 2.0.** The included tests check execution, rule behavior and model integrity. Accuracy on real fan submissions has not been measured. Authentic media can trigger a warning, and edited media can pass undetected. See [sampling, thresholds and limitations](docs/METHODS.md).

## What stays private

The scanner processes submitted links, text and files in your browser. It keeps two counters per mode on that browser. **Scan stats** lets you reset them. A downloaded report can include domain names and media timestamps. Review it before sharing.

The first media check loads about 13 MB for speech or 100 MB for images and video, including the runtime. The host can see ordinary requests for site assets. [Read the data flow and reporting notes](docs/PRIVACY.md).

## For developers

Run `npm test` with Node.js 20+ to check the rules, file validation and model checksums. To exercise all six paths in a browser, open **How it works → Run self-test**.

| File | Responsibility |
| --- | --- |
| [index.html](dist/index.html) and [style.css](dist/style.css) | Layout, navigation and responsive design |
| [app.mjs](dist/app.mjs) | Forms, cancellation, scan counts and text exports |
| [checks.mjs](dist/checks.mjs) | URL parsing and weighted offer rules |
| [media.mjs](dist/media.mjs) | File validation, decoding, sampling and result labels |
| [worker.mjs](dist/worker.mjs) | Local model loading and inference |
| [pages.mjs](dist/pages.mjs) | Guides, reporting instructions and privacy information |
| [diagnostics.mjs](dist/diagnostics.mjs) and [tests](tests/) | Browser smoke tests and Node.js checks |

See [development and deployment](docs/DEVELOPMENT.md) for troubleshooting and a release checklist.

## Credits and scope

Project 13 is an independent fan project by [Muhammad12710](https://github.com/Muhammad12710). It has no affiliation with Taylor Swift, Taylor Nation or a ticketing company.

The app uses [Deepfake Detection Exp 02-22](https://huggingface.co/prithivMLmods/Deepfake-Detection-Exp-02-22-ONNX), [NAVER AASIST](https://github.com/clovaai/aasist) and [ONNX Runtime](https://github.com/microsoft/onnxruntime). See the [third-party licensing notices](dist/licenses.txt) for the bundled software, fonts and models.
