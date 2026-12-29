# Swiftie Check

Independent, English-language fan safety tools. No account, user uploads or hosted scan history. This public beta is separate from the Project 13 private monitoring service. There is no public feed or write endpoint.

- **Link, DM, Tickets and Merch** explain warning signs in web addresses and English messages. The DM check covers claims of private access, requests for secrecy, prizes and credentials. It cannot authenticate the sender.
- **Image, Audio and Video** run experimental ONNX models in the browser. Allow up to 102 MB for the first model downloads. Use How it works for sample sizes, thresholds, limitations, licenses and a seven-mode self-test. A low score cannot establish authenticity.
- **The 13 test** uses fictional scenarios, shuffled choices and a shareable score. Open /#quiz directly.
- **Get help** builds a private checklist from five possible situations. Open /#help to try it. Report a scam opens guidance only. No reports are filed by the app.
- The app stores only aggregate scan counters in local storage. Use Scan stats to clear them. Hosting services process normal asset requests. Saved reports and recovery plans stay on the device unless the user shares them.

## Build and verification

With Node 24, run `npm test` here to build the static output and check rules, model file integrity, challenge structure and recovery plans. No package installation is needed. Run `npm run build` to regenerate dist. This directory alone is the publishable artifact. Serve it over HTTPS with JavaScript MIME types for .mjs and application/wasm for .wasm. Do not publish the parent directory or any private monitoring data.

The hosted checkout includes all client assets. In the companion GitHub repository, the build reuses the existing model files, fonts and media runtime from the parent dist folder. The build copies a fixed allowlist only.

For human testing, try the DM example, review a ticket listing, complete the challenge and select two recovery steps. Run the browser self-test on a suitable connection. Synthetic fixtures test execution, not real-world accuracy.

Recovery reference: [FTC consumer advice](https://consumer.ftc.gov/articles/what-do-if-you-were-scammed).

Unaffiliated with Taylor Swift, Taylor Nation, ticket providers and reporting agencies.

## Cloudflare Pages

Use the private GitHub repository with branch main, framework preset None, repository root left blank, build command `npm --prefix release test`, output directory `release/dist`, and Node 24. No API keys or private feed data are required. Only the compiled subdirectory is public. The similarly named root dist directory belongs to the private reader and should never be used as the Pages output.

For manual Direct Upload, run the same command locally and upload the contents of release/dist as one zip, with index.html at its root. Choose Git integration at creation time if automated builds are wanted. After deployment, open /#quiz and /#help, then run the browser self-test from How it works.
