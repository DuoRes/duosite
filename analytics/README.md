# Duosite Analytics v2
Public website stays on GitHub Pages. Cloudflare Workers and D1 store opt-in event data. No DNS changes.

## Deployment
1. Keep the Cloudflare account on the free plan. Create D1 named duosite-analytics, and initialize workers.dev.
2. Set repository secrets CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. Token needs Workers Scripts Edit, D1 Edit and any account/subdomain read permission needed by Wrangler.
3. Run the Deploy analytics workflow from main. It finds D1 by name, creates it if absent, applies the schema, and deploys both workers. If discovery fails, set repository variable D1_DATABASE_ID. 
4. Set ADMIN_PASSWORD in duosite-analytics Worker Settings > Variables and Secrets (secret type). Generate a unique random password of at least 24 characters. The dashboard rejects every request until this is set. Log in as admin with that password. Use HTTPS only; do not share credentials in GitHub or chat. Cloudflare Access with individual accounts is a future enhancement.
5. Set repository variable NEXT_PUBLIC_ANALYTICS_URL to the deployed collector origin, e.g. https://duosite-collector.YOUR-SUBDOMAIN.workers.dev (no /collect). The GitHub Pages workflow uses this variable at build time. If absent, analytics stays disabled. Re-run Pages deploy after setting it.
6. Test consent, paper and CV clicks, engagement, refusal/withdrawal, API access and CSV export. Only enable after reviewing privacy notice and retention with the owner.

## Limitations
This is an MVP: no session replay, no complete crawler logs, no cross-device identification, no full heatmap or quota monitoring. Basic authentication uses a shared password; configure stronger identity controls before wider access. The public collector validates schema and Origin but Origin alone is not authentication; production should add abuse protection and a write budget. Browser ad blockers and page closure cause data loss. Retention cleanup is limited to 2,000 old rows per hourly invocation. D1 export via Wrangler can be used for full backups; UI exports filtered pages. 
