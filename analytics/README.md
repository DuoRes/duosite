# Duosite Analytics v2
Public website stays on GitHub Pages. Cloudflare Workers and D1 store opt-in event data. No DNS changes.

## Deployment
1. Keep the Cloudflare account on the free plan. Create D1 named duosite-analytics, and initialize workers.dev.
2. Set repository secrets CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. Token needs Workers Scripts Edit, D1 Edit and any account/subdomain read permission needed by Wrangler.
3. Run the Deploy analytics workflow from main. It finds D1 by name, creates it if absent, applies the schema, and deploys both workers. If discovery fails, set repository variable D1_DATABASE_ID. 
4. Set ADMIN_PASSWORD in duosite-analytics Worker Settings > Variables and Secrets (secret type). Generate a unique random password of at least 24 characters. The dashboard rejects every request until this is set. Log in as admin with that password. Use HTTPS only; do not share credentials in GitHub or chat. Cloudflare Access with individual accounts is a future enhancement.
5. Set repository secret NEXT_PUBLIC_ANALYTICS_URL to the deployed collector origin, e.g. https://duosite-collector.YOUR-SUBDOMAIN.workers.dev (no /collect). The GitHub Pages workflow uses this secret at build time. NEXT_PUBLIC_ values are embedded in browser JavaScript and are not confidential; never put a credential in this URL. If absent on main, the Pages workflow attempts to discover the production collector URL using the existing Cloudflare secrets; if discovery fails, the site builds with analytics disabled. Re-run Pages deploy after changing the URL.
6. Test consent, paper and CV clicks, engagement, refusal/withdrawal, API access and CSV export. Only enable after reviewing privacy notice and retention with the owner.

## Limitations
This is an MVP: no session replay, no complete crawler logs, no cross-device identification, no full heatmap or quota monitoring. Basic authentication uses a shared password; configure stronger identity controls before wider access. The public collector validates schema and Origin but Origin alone is not authentication; production should add abuse protection and a write budget. Browser ad blockers and page closure cause data loss. D1 export via Wrangler can be used for full backups; UI exports filtered pages. 

## IP and crawler coverage
Raw public IPv4/IPv6 is captured only from consenting browser requests via CF-Connecting-IP (or CF-Connecting-IPv6), once per incoming request. No scheduled expiry; review retention and handle deletion requests according to applicable requirements. No IP-based identity inference. New visitor means first observed consenting browser ID, not a person. All dates use UTC. Main-site crawler request counts are unavailable with direct GitHub Pages hosting; do not treat missing logs as zero. The dashboard can import daily crawler counts from an independently obtained verified HTTP log or Cloudflare AI Crawl Control export, as individual request observations documented in Help. No domain/DNS proxy changes are made.

Sessions use sessionStorage and expire after 30 minutes without input. Referrer hostname takes priority over an allowlisted utm_source fallback. Paper reports distinguish unavailable links from zero clicks. Existing consent does not authorize the changed retention policy; v3 opt-in is required. No popup is shown; users can opt in or withdraw at /privacy/.

Raw-only schema: request_observations holds per-HTTP-batch metadata; event_observations holds each individual sampled event; crawler_observations holds each imported HTTP request. Virtual views compute all reports on demand. Old schemas, if previously deployed, are left untouched and are not silently migrated; v3 reports cover v3 raw observations. No timed deletion job is deployed. Monitor D1 free capacity and periodically review retention, export or remove records as appropriate.

Production deployment only: the preview workflow has been removed. Previously created preview resources are not used by production. The dashboard remains inaccessible until ADMIN_PASSWORD is configured; the collector and website do not depend on that password.
