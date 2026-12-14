-- Append-only observations; no stored daily counts, visitor cohorts or session summaries.
CREATE TABLE IF NOT EXISTS request_observations (
 id TEXT PRIMARY KEY, received INTEGER NOT NULL, country TEXT, ip TEXT
);
CREATE INDEX IF NOT EXISTS request_obs_received ON request_observations(received);
CREATE TABLE IF NOT EXISTS event_observations (
 id TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES request_observations(id),
 visitor TEXT NOT NULL, session TEXT NOT NULL, type TEXT NOT NULL,
 target TEXT NOT NULL, ts INTEGER NOT NULL, page TEXT NOT NULL, properties TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS event_obs_request ON event_observations(request_id);
CREATE INDEX IF NOT EXISTS event_obs_visitor ON event_observations(visitor);
CREATE INDEX IF NOT EXISTS event_obs_session ON event_observations(session,ts);
CREATE TABLE IF NOT EXISTS crawler_observations (
 id TEXT PRIMARY KEY, ts INTEGER NOT NULL, bot TEXT NOT NULL, path TEXT NOT NULL, source TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS crawler_obs_ts ON crawler_observations(ts);
CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL);
INSERT OR IGNORE INTO settings VALUES(1,'{"click":true,"section":true,"paper":true,"scroll":true,"mouse":false,"heartbeat":true}');
-- Virtual views are calculated at query time; no derived observations are written.
CREATE VIEW IF NOT EXISTS analytics_events AS
 SELECT e.id,e.visitor,e.session,e.type,e.target,e.ts,r.received,e.page,r.country,e.properties,r.ip,e.request_id
 FROM event_observations e JOIN request_observations r ON e.request_id=r.id;
CREATE VIEW IF NOT EXISTS analytics_first_seen AS
 SELECT visitor,MIN(received) first_seen FROM analytics_events GROUP BY visitor;
CREATE VIEW IF NOT EXISTS analytics_session_ips AS
 SELECT session,ip,MIN(received) first_seen,MAX(received) last_seen FROM analytics_events WHERE ip IS NOT NULL AND ip<>'' GROUP BY session,ip;
CREATE VIEW IF NOT EXISTS analytics_crawler_daily AS
 SELECT date(ts/1000,'unixepoch') day,bot,path,source,COUNT(*) requests FROM crawler_observations GROUP BY day,bot,path,source;
