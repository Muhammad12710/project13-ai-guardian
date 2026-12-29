CREATE TABLE IF NOT EXISTS swap (
  owner TEXT PRIMARY KEY,
  offer TEXT NOT NULL,
  received TEXT,
  pairing TEXT UNIQUE,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS swap_expires ON swap(expires);
CREATE INDEX IF NOT EXISTS swap_waiting ON swap(received) WHERE received IS NULL;
CREATE TABLE IF NOT EXISTS throttle (bucket TEXT PRIMARY KEY, until_time INTEGER NOT NULL, n INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS throttle_expiry ON throttle(until_time);
