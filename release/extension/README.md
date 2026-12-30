# Swiftie Check browser alerts

These unsigned test builds are for desktop testing. They have no store listing or automatic updates. Inspect the source before installing. Build both archives with `npm ci && npm run build` in release.

- **Chrome 120+** — unzip [chrome.zip](https://swiftie-check.pages.dev/chrome.zip), open chrome://extensions, enable developer mode and choose Load unpacked on the extracted folder.
- **Firefox 140+** — unzip [firefox.zip](https://swiftie-check.pages.dev/firefox.zip), open about:debugging, choose This Firefox and Load Temporary Add-on, then select manifest.json. Temporary installation ends on restart.

Pin the extension. A red exclamation mark signals an exact hostname match on a new top-level navigation. A question mark means the local list is unavailable or older than an hour. Reload after updates. An empty badge makes no safety claim. The browser may suppress native notifications. The extension does not block navigation or inspect page content.

The webNavigation permission exposes navigation URLs to the extension. The background script compares hostnames locally and discards the addresses. It never sends URLs, browsing history, tabs or page contents. Storage holds the approved list, timestamps and the Radar preference. Alarms refresh the same public list every 15 minutes while the browser runs. Enabling Radar notifications adds a request for the public alerts feed. The only host permission is swiftie-check.pages.dev. The host receives ordinary network metadata. Remove the extension to clear its data.

The automated checks use mock browser APIs and reserved domain names. Never visit a reported domain to test alerts.
