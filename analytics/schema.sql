CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, visitor TEXT NOT NULL, session TEXT NOT NULL, type TEXT NOT NULL, target TEXT NOT NULL, ts INTEGER NOT NULL, received INTEGER NOT NULL, page TEXT NOT NULL, country TEXT, properties TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS events_received ON events(received);
CREATE INDEX IF NOT EXISTS events_session ON events(session,ts);
CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL);
INSERT OR IGNORE INTO settings VALUES(1,'{"click":true,"section":true,"paper":true,"scroll":true,"mouse":false,"heartbeat":true}');

-- IP addresses are kept separately from event rows to allow short retention.
CREATE TABLE IF NOT EXISTS session_ips (session TEXT NOT NULL, ip TEXT NOT NULL, first_seen INTEGER NOT NULL, last_seen INTEGER NOT NULL, PRIMARY KEY(session,ip));
CREATE INDEX IF NOT EXISTS session_ips_last ON session_ips(last_seen);
CREATE TABLE IF NOT EXISTS visitor_first_seen (visitor TEXT PRIMARY KEY, first_seen INTEGER NOT NULL);
INSERT OR IGNORE INTO visitor_first_seen SELECT visitor,MIN(received) FROM events GROUP BY visitor;
CREATE TABLE IF NOT EXISTS crawler_daily (day TEXT NOT NULL, bot TEXT NOT NULL, path TEXT NOT NULL, requests INTEGER NOT NULL CHECK(requests>=0), source TEXT NOT NULL, PRIMARY KEY(day,bot,path,source));
CREATE INDEX IF NOT EXISTS events_visitor ON events(visitor);
