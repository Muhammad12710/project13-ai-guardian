-- Anonymous daily page loads only. No request-level records or visitor keys.
CREATE TABLE IF NOT EXISTS page_views (
  day TEXT NOT NULL,
  page TEXT NOT NULL,
  source TEXT NOT NULL,
  campaign TEXT NOT NULL,
  views INTEGER NOT NULL DEFAULT 1 CHECK(views > 0),
  PRIMARY KEY(day,page,source,campaign)
) WITHOUT ROWID;
CREATE VIEW IF NOT EXISTS campaign_summary AS
  SELECT source, campaign,
         SUM(CASE WHEN day=date('now') THEN views ELSE 0 END) AS today,
         SUM(CASE WHEN day>=date('now','-6 day') THEN views ELSE 0 END) AS last_7_days,
         SUM(views) AS last_30_days
  FROM page_views WHERE day>=date('now','-29 day') AND source!='owner'
  GROUP BY source,campaign ORDER BY last_7_days DESC,last_30_days DESC;
CREATE VIEW IF NOT EXISTS daily_traffic AS
  SELECT day,SUM(views) AS total,
         SUM(CASE WHEN page='scanner' THEN views ELSE 0 END) AS scanner,
         SUM(CASE WHEN page='radar' THEN views ELSE 0 END) AS radar,
         SUM(CASE WHEN page='bracelets' THEN views ELSE 0 END) AS bracelets
  FROM page_views WHERE day>=date('now','-89 day') AND source!='owner'
  GROUP BY day ORDER BY day DESC;
