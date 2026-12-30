# Swiftie Check

Independent, English-language fan safety tools. No sign-up or hosted scan history. [Friendship bracelets](../docs/BRACELETS.md) use a separate opt-in exchange. This public beta is separate from the Project 13 private monitoring service. The exchange cannot access the private feed.

- **Link, DM, Tickets and Merch** explain warning signs in web addresses and English messages. The DM check covers claims of private access, requests for secrecy, prizes and credentials. It cannot authenticate the sender.
- **Image, Audio and Video** run experimental ONNX models in the browser. Allow up to 102 MB for the first model downloads. Use How it works for sample sizes, thresholds, limitations, licenses and a seven-mode self-test. A low score cannot establish authenticity.
- **The 13 test** uses fictional scenarios, shuffled choices and a shareable score. Open /#quiz directly.
- **Get help** builds a private checklist from five possible situations. Open /#help to try it. Report a scam offers guidance and an optional [domain suggestion](../docs/DOMAINS.md). External complaints are never filed by the app.
- The scanner stores aggregate counters. The studio stores a local collection, reward and pending swap information. Use Scan stats to clear them. Hosting services process normal asset requests. Saved reports and recovery plans stay on the device unless the user shares them.

## Build and verification

With Node 24, run `npm test` here to build the static output and check rules, model file integrity, challenge structure and recovery plans. No package installation is needed. Run `npm run build` to regenerate dist. Publish static files from dist and the Pages Functions from functions/api. Serve it over HTTPS with JavaScript MIME types for .mjs and application/wasm for .wasm. Do not publish the parent directory or any private monitoring data.

The hosted checkout includes all client assets. In the companion GitHub repository, the build reuses the existing model files, fonts and media runtime from the parent dist folder. The build copies a fixed allowlist only.

For human testing, try the DM example, review a ticket listing, complete the challenge and select two recovery steps. Run the browser self-test on a suitable connection. Synthetic fixtures test execution, not real-world accuracy.

Recovery reference: [FTC consumer advice](https://consumer.ftc.gov/articles/what-do-if-you-were-scammed).

Unaffiliated with Taylor Swift, Taylor Nation, ticket providers and reporting agencies.

## Cloudflare Pages

The [public site](https://swiftie-check.pages.dev/) is hosted on Cloudflare Pages as a Direct Upload project named `swiftie-check`. Production uses `main`. The public site runs independently of the private monitoring service. Changes on GitHub do not trigger automatic publication.

Use Node 24. First follow the [D1 setup](../docs/BRACELETS.md). Run these commands from release. Authenticate to the Cloudflare account containing this project. Never commit credentials.

```sh
CF_PAGES_URL=https://swiftie-check.pages.dev npm test
npx wrangler@4 d1 execute EXCHANGE --remote --file=domains.sql
npx wrangler@4 pages deploy dist --project-name swiftie-check --branch main
```

In Windows PowerShell, use `$env:CF_PAGES_URL = 'https://swiftie-check.pages.dev'` and then `npm test` for the first line. Only upload the generated release/dist subdirectory, including _headers. The top-level dist directory belongs to the private reader.

After deployment, open [The 13 test](https://swiftie-check.pages.dev/#quiz) and [Get help](https://swiftie-check.pages.dev/#help), then run the browser self-test from How it works. Confirm the model downloads and verify that /api/domains returns a JSON object with a domains array and that a missing path returns a 404.
