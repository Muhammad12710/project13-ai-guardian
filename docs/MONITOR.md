# Threat dashboard

[Project overview](../README.md) · [Manual checks](METHODS.md) · [Privacy](PRIVACY.md)

## Run it

Use Node.js 20 or newer and run `npm start` at the repository root. Open [Threat dashboard](http://127.0.0.1:8000/#monitor). The local Node process performs an initial check and repeats every hour while it runs. Closing the tab does not stop it. Stopping the process or suspending the computer pauses local collection. The hosted private edition uses an independently scheduled cloud refresh.

The local server listens on loopback by default. Keep it there. It has no user authentication. The hosted edition relies on a private site access boundary. Do not expose the write endpoint anonymously. This is a private, non-commercial feed reader. Check source usage and redistribution terms before sharing, particularly Google News RSS and OpenPhish. No live digest is included in this repository.

## Reading the dashboard

- **Feeds reached** shows each feed's last result. Expand it to check the number read, matches, failures and last successful update. Four Google News searches count as four feeds from one provider.
- **Headlines** counts distinct publisher and headline combinations in the chosen period. Different publications can cover the same event. A headline about a law, an old case or a correction may match.
- **Domain matches** counts unique masked hosts from relevant OpenPhish listings. No URL is visited. Zero means the sampled feed produced no matching records in the selected window. It cannot establish that no phishing exists.
- **To review** counts entries without a local review mark. A review mark changes the queue on this browser only. It makes no assertion about authenticity.
- **Activity** groups the selected period into equal time buckets. Article dates come from publication metadata. A domain uses its first observation. The period controls the summary and the list. Search, topic and review filters narrow the list and export.
- **Refresh feeds** requests a new server check with a two-minute cooldown. An open dashboard reads the stored digest each minute. Neither operation grants access to additional sources.

Open a row for its matching reason and first and last observations. Follow **Read coverage** only when you trust the publisher. Select **Mark reviewed** to set it aside or **Return to queue** to undo. **Save filtered list** downloads JSON containing the visible selection across every page, including its local review state.

## Collection pipeline

The [engine](../monitor/engine.mjs) fetches a fixed set of feeds. Google News searches cover recent mentions, US and UK scam coverage and deepfake reporting. Snopes and FactCheck.org supply their latest headlines. OpenPhish Community provides a limited list of previously reported phishing URLs. The source refresh cadence is independent of the reader's schedule.

RSS checks use the title, source, publication date and report link. The parser accepts HTTPS report links only on the configured feed host. It requires an artist or fandom reference and checks the headline against topic and scam terms. It excludes several common false positives and sensitive headline patterns. Filters can still miss reports or include unrelated material.

OpenPhish checks compare normalized hostnames and paths against a few artist and fandom terms. Paths, query strings and usable links to flagged hosts are discarded. The engine never crawls those destinations. A match indicates text overlap, not evidence that a domain specifically targeted this fandom.

The digest retains up to 450 rows, with a 366-day publication limit for articles and a 30-day last-seen limit for hosts. Entries from a failed feed remain available within these limits. Older records can leave the digest as new ones arrive. The local file is `.monitor/monitor-v2.json`. It is excluded from Git.

## API and checks

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/monitor` | Return the saved digest without polling sources |
| POST | `/api/monitor/refresh` | Refresh fixed feeds with header `X-Project13: refresh` and an empty body |

The header prevents accidental form submission. It is not a login mechanism. No endpoint accepts a source URL, a personal submission or a file.

Run `npm test` to check the manual rules, model hashes and monitor behavior with synthetic fixtures. Monitor tests cover duplicate items, source origin restrictions, sensitive URL removal, failed feeds, persisted reads and refresh throttling.

## Limits

The monitor does not inspect the contents of articles, scan videos in the background, follow social accounts or send automated reports. Its English keyword rules miss many languages and aliases. The separate browser scanner can analyze a recording or portrait that you are entitled to process. Always verify independently before acting.
