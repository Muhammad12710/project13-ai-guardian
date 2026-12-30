# Community domain review

Fans can choose **Report a scam → Suggest a domain** or open `/#domains`. Paste an address, select the category and check the exact hostname shown in the preview. Remove personal information, including private subdomains. The checkbox and **Send for review** are required. A submission does not contact a platform, open the link or change anyone’s scan result.

## What becomes public

Only active, approved hostnames appear in `GET /api/domains`. The list starts empty. A scan with a URL downloads that same list without the URL, message or search terms. Link, DM, Tickets and Merch match locally. Use full HTTP(S) links in messages. Bare addresses can be checked in Link. Examples skip the live list.

An exact match raises a high-risk warning. It does not block browser navigation. Subdomains are independent. An unlisted address can still be dangerous. If the API fails, local checks continue with an explicit warning. The private dashboard cannot publish names to this list.

## Moderator workflow

Run these commands in `release/` with Node 24 and a Cloudflare account authorized to manage the EXCHANGE D1 database. There is no moderation password in the website or public approval endpoint.

```sh
npx wrangler@4 login
npm run review -- list
```

Treat entries as untrusted text. Never open a submitted site. Check independent evidence such as a published vendor advisory that names the same hostname. Reject unsupported claims, shared hosting domains and anything containing personal information. Duplicate suggestions do not count as evidence. A report category is a tip only.

Use the **id and exact host** returned by list. The following placeholder commands illustrate alternatives. A change must return the expected row. If it does not, list again before proceeding.

```sh
npm run review -- approve 42 shop.example
npm run review -- reject 42 shop.example
npm run review -- remove 42 shop.example
```

Approve and reject apply to pending entries only. Remove deletes a record immediately, including a mistaken approval. Recheck the public list and run another scan after correcting an entry. New scans request the list again. The app does not retain scan inputs for retrospective correction.

## Storage and rollout

Apply `domains.sql` to the existing public EXCHANGE binding before deploying the new [Pages release](../release/README.md#cloudflare-pages). It creates two dedicated tables and an index without modifying bracelet data. Never bind a public preview to production data.

- The only accepted submission fields are an ASCII hostname (international names use Punycode) and one of four category codes. No evidence attachments, free text or contact details are accepted.
- A hostname is unique across states. Entries expire after 14 days pending, 7 days rejected or 30 days approved. Expired entries disappear from results immediately. The next valid submission purges them from the active tables.
- D1 holds an hourly hash of the network address for rate limiting, up to five submissions per UTC hour. The service caps the queue and list at 3,000 rows combined. Cloudflare may separately retain request metadata and backups.
- Run `npm test` locally for in-memory SQLite moderation and scanner tests. Never test by submitting invented allegations to production.
