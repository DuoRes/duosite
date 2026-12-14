CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, visitor TEXT NOT NULL, session TEXT NOT NULL, type TEXT NOT NULL, target TEXT NOT NULL, ts INTEGER NOT NULL, received INTEGER NOT NULL, page TEXT NOT NULL, country TEXT, properties TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS events_received ON events(received);
CREATE INDEX IF NOT EXISTS events_session ON events(session,ts);
CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL);
INSERT OR IGNORE INTO settings VALUES(1,'{"click":true,"section":true,"paper":true,"scroll":true,"mouse":false,"heartbeat":true}');
