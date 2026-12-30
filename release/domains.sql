CREATE TABLE IF NOT EXISTS domain_reports (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 host TEXT NOT NULL UNIQUE,
 category TEXT NOT NULL CHECK(category IN ('tickets','store','phishing','impersonation')),
 state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','approved','rejected')),
 created INTEGER NOT NULL,
 expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS domain_expiry ON domain_reports(expires);
CREATE TABLE IF NOT EXISTS domain_limits (
 bucket TEXT PRIMARY KEY,
 period INTEGER NOT NULL,
 n INTEGER NOT NULL
);
