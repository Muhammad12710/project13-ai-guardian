# Friendship bracelets

The studio lives at /bracelets/ on the public Swiftie Check site. The scanner and private monitor do not submit data to it.

## Making a gift

Choose one of twelve album palettes, edit up to 13 characters, select a charm, then pick a bead color. Tap a round bead to paint it. Minus and plus select beads without using the canvas. Press Undo to step back. To change every round bead, select a color and choose Fill all beads. Changing album resets colors. Two long album names use familiar abbreviations on the tiles.

Keep it saves to the current browser, with a limit of 150 unique designs. Save PNG renders a 1200 × 1200 picture on the device. Copy gift link puts the design in the fragment after #gift=. Opening a gift does not submit or auto-save it. The optional country is selected by the creator and is never inferred. Anyone who sees the link can read or change the design. Avoid personal information.

Complete The 13 test to unlock Guardian 13. The score does not affect eligibility. This collectible is a local souvenir. It is not proof of identity, rarity, exam performance or ownership.

## Anonymous exchange

Joining requires an explicit action. A copy goes into the pool. The exchange accepts preset phrases only, including the album labels. A personal inscription stays on the device. The UI shows the outgoing phrase before submission. There is no chat, image upload, account, address book or direct contact. A match requires a different design. An empty queue never returns a simulated partner.

The browser keeps a random secret for the pending swap locally. D1 stores a hash of the secret with the preset offer and optional claimed country. A single transaction pairs two offers and records each result independently. Matched results are removed on collection. Pending offers can be withdrawn. Unmatched offers expire after 7 days. Matches get another 7 days for pickup. The next API request removes expired rows. Cloudflare may separately retain service logs and database backups. A network-derived rate limit key lasts at most ten minutes in the active table. The application does not store raw IPs in its tables.

Open the studio on the same browser to check again. Clearing local storage removes the collection and the key needed to retrieve an outstanding trade. Gifts and photos are independent of this queue. Review the platform rules before sharing.

## Deploy

Requires Node 24, Wrangler 4, Pages and D1. Run from release. Bind EXCHANGE in wrangler.toml to the project-specific D1 database. Never reuse this database for a public preview or another application. Apply exchange.sql before the first deployment. All CREATE statements are idempotent.

```sh
npx wrangler@4 d1 execute EXCHANGE --remote --file=exchange.sql
npx wrangler@4 d1 execute EXCHANGE --remote --file=domains.sql
CF_PAGES_URL=https://swiftie-check.pages.dev npm test
npx wrangler@4 pages deploy dist --project-name swiftie-check --branch main
```

The Pages Function handles POST /api/swap. The separate [domain review](DOMAINS.md) function handles /api/domains. Apply domains.sql before releasing both functions. Using the dashboard ZIP uploader alone will omit the exchange backend. No credentials belong in the repository. The Pages and D1 limits apply separately. Keep the worker and database in the same Cloudflare account.
