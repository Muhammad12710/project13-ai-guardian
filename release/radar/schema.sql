CREATE TABLE IF NOT EXISTS radar_state (id INTEGER PRIMARY KEY CHECK(id=1), stamp INTEGER NOT NULL, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS radar_reviews (id TEXT PRIMARY KEY, verdict TEXT NOT NULL CHECK(verdict IN ('Verified','Misleading','Debunked','Dismissed')), summary TEXT NOT NULL, evidence TEXT NOT NULL, reviewed INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS radar_reports (period TEXT PRIMARY KEY, stamp INTEGER NOT NULL, data TEXT NOT NULL);
