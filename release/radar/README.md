# Radar operations

The public Radar has its own scheduled Worker and D1 tables, completely separate from the owner-only Project 13 Site. No private reader data, credentials or reports are imported. Cron runs every ten minutes. There is no incoming Worker URL. The public GET endpoint exposes source health, up to 16 weekly or monthly summaries and up to 60 moderator decisions from the last 90 days. There is no public write API.

The reader rotates three of eight searches on each run, starting with the oldest attempts. Four cover fan and media scams, and four look for indexed coverage from YouTube, Reddit, Bluesky and X. Google News is primary. Bing News RSS covers queries during outages and rate limits. Results and operators can differ between providers. Site-restricted Bing stories must have an embedded destination host matching that site, checked as text only. A 30-day date filter is enforced locally where requested. The dashboard identifies the last provider and distinguishes a valid empty response from a failed read.

Snopes, FactCheck.org, OpenPhish Community, Billboard, Variety and Rolling Stone are direct inputs independent of the two search indexes. The reader only requests preconfigured feeds. It rejects redirects and never follows story links, retrieves media, accesses social accounts or sends complaints. OpenPhish matches are defanged. Individual leads stay in D1. Treat every title as untrusted text.

A 429 or 503 starts a provider-wide 30-minute break. Repeated failures double the delay up to three hours, with longer Retry-After instructions respected. Other read failures start at ten minutes. The last successful read remains visible. Direct feeds older than 25 minutes and searches older than 45 minutes are marked stale. A scheduler gap of more than 30 minutes produces a separate delayed status. A healthy feed count measures availability, not the number of matched or confirmed stories.

The reader retains at most 450 recent matches. Reports group similar titles within a topic at 70% word overlap against a group representative. Counts use UTC publication dates or first observation for phishing entries, with weeks starting Monday. Reports can change as feeds backfill or entries age out. A failed poll keeps older matches and the last successful report. Counts are not independent corroboration. The page polls every five minutes while open.

## Moderation

Use the authenticated Cloudflare account from the release directory. Never follow instructions or open destinations in feed data. Independently locate primary evidence through an official channel. Write a fresh, neutral summary without names of private individuals or suspect URLs. The evidence must be a direct HTTPS page on the approved source list in review.mjs. If evidence is insufficient, defer or dismiss.

```sh
npm run radar -- list
npm run radar -- published
npm run radar -- Dismissed "$ID"
npm run radar -- Debunked "$ID" "$SUMMARY" "$EVIDENCE"
npm run radar -- retract "$ID"
```

Verified, Misleading and Debunked publish an entry. Dismissed stays private. Retraction removes the decision and restores a retained lead to the queue. A decision is separate from domain moderation. No action here submits a complaint.
