# Radar operations

The public Radar has its own scheduled Worker and D1 tables, completely separate from the owner-only Project 13 Site. No private reader data, credentials or reports are imported. Cron runs every ten minutes. There is no incoming Worker URL. The public GET endpoint exposes source health, up to 16 weekly or monthly summaries and up to 60 moderator decisions from the last 90 days. There is no public write API.

Four Google News searches, four additional site-restricted searches for indexed coverage of YouTube, Reddit, Bluesky and X, Snopes, FactCheck.org and OpenPhish are the only inputs. Search index coverage and latency vary. The reader never follows story links, retrieves media, accesses social accounts or sends complaints. OpenPhish matches are defanged. Individual leads, including their publisher strings, stay in D1. Treat every title as untrusted text.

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
