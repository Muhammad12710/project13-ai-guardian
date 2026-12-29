# Project 13 · AI Guardian

**Fan safety, in your hands.** A free browser tool for Swifties who want a second look at a ticket offer, a merch store or a video that sounds too good to be true.

[How the scanner works](docs/METHODS.md) · [Run and test](docs/DEVELOPMENT.md) · [Privacy and reporting](docs/PRIVACY.md)

<p align="center"><img src="dist/crowd.webp" width="520" alt="Two hands wearing friendship bracelets form a heart above a concert crowd"></p>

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

From the repository root, run this command with Python 3 installed.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

On Windows, use `py -3` in place of `python` if needed. On macOS or Linux, use `python3` if that is your Python 3 command. Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/) in a modern browser. Stop the server with Ctrl+C.

The repository includes the model weights, fonts and runtime. There is no build step, API key or package installation. Opening the HTML directly from disk may prevent the browser from loading modules and workers.

## How results work

**Links and offers** use inspectable rules. The app parses the address without following it. It scores specific warning signs and explains why each rule fired. The rules do not check live site reputation, the seller's identity or inventory.

**Media** uses two pretrained models running in a Web Worker through ONNX Runtime Web. The image classifier also evaluates individual video frames. AASIST checks spoken audio. The strongest sampled signal determines the result. A model score of 0.90 does **not** mean there is a 90% chance of fraud.

**Experimental release 1.1.** The included tests check execution, rule behavior and model integrity. Accuracy on real fan submissions has not been measured. Authentic media can trigger a warning, and edited media can pass undetected. See [sampling, thresholds and limitations](docs/METHODS.md).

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
