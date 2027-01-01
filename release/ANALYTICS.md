# Campaign traffic

The counter measures page loads on the production scanner, Radar and bracelet studio. A visitor can load multiple pages or refresh a page. A bot can also send events. These numbers measure views, with no way to identify a unique visitor, follow them between pages or attribute a scan to them.

## Read the private reports

Sign in to [Cloudflare](https://dash.cloudflare.com/) and open D1, then **swiftie-check-exchange**. In Studio, open the views **campaign_summary** and **daily_traffic**. The SQL console also accepts these queries.

```sql
SELECT * FROM campaign_summary;
SELECT * FROM daily_traffic LIMIT 14;
```

For an offline dashboard with a 30-day chart and a campaign link builder, run `npm run stats` in the release directory. It uses your Wrangler login and the D1 binding in wrangler.toml. Open the printed link to .reports/traffic.html. Rerun the command to refresh the snapshot. The file stays outside the Pages build and is ignored by Git. Keep this local snapshot private and remove it when no longer needed. There is no public read route for analytics. The summary shows today and the most recent 7 and 30 calendar days including today, in UTC. The traffic view breaks down up to 90 days by page. Days without a recorded load have no row.

To check a campaign by day and landing page, use this query in D1.

```sql
SELECT day, page, source, SUM(views) AS views
FROM page_views
WHERE campaign='launch' AND source!='owner'
GROUP BY day, page, source
ORDER BY day DESC, views DESC;
```

## Tag a promotion

Use the same campaign across channels and a distinct source for each channel. Put both tags before a fragment such as #quiz. The recorder reads the tags only on the landing page.

| Post | URL |
| --- | --- |
| Threads launch | https://swiftie-check.pages.dev/?utm_source=threads&utm_campaign=launch |
| Instagram launch | https://swiftie-check.pages.dev/?utm_source=instagram&utm_campaign=launch |
| X launch | https://swiftie-check.pages.dev/?utm_source=x&utm_campaign=launch |
| Reddit safety report | https://swiftie-check.pages.dev/radar/?utm_source=reddit&utm_campaign=safety |
| TikTok bracelet demo | https://swiftie-check.pages.dev/bracelets/?utm_source=tiktok&utm_campaign=bracelets |
| Discord challenge | https://swiftie-check.pages.dev/?utm_source=discord&utm_campaign=quiz#quiz |

Accepted source tags are threads, instagram, x, facebook, tiktok, reddit, youtube, bluesky, github, discord and telegram. Campaigns are launch, bracelets, quiz, safety, demo and radar. Unknown tags become other, and missing tags become untagged or none. Use the reserved source owner for testing. These counts are excluded from both reports.

## Data handling and deployment

The browser sends a same-origin request only after the document becomes visible. It omits cookies and referrer and skips counting when Global Privacy Control, Do Not Track or the site’s [privacy switch](https://swiftie-check.pages.dev/#privacy) is active. A blocked script or disabled storage may reduce counts. Fragment changes do not add a view. The counter never reads form fields, media, scan results or gift fragments.

A write increments one row per UTC day, page, source and campaign. The analytics table has no names, IP addresses, cookies, request logs, referrers or visitor IDs. Cloudflare still processes normal hosting requests, including URLs, and may retain logs and backups. Keep personal information out of promotion links. The Radar Worker deletes buckets older than the last 90 UTC days independently of feed updates. The counter uses a fixed set of tags and checks the origin and request format. It cannot prevent deliberate inflation of page loads.

For a fresh deployment, apply analytics.sql to the EXCHANGE database before deploying the Worker and Pages Functions. If the hostname changes, update both visits.mjs and functions/api/visits.js. Preview deployments do not collect traffic.
