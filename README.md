# APIForge
Portfolio API request testing and endpoint monitoring workspace.

## Run locally
Requires Node.js 22.13+.
```bash
npm ci
npm run dev
```
Open the address printed by the development server. No external API credentials are necessary.
```bash
node --experimental-strip-types test-forge.ts
npx tsc --noEmit
npm run build
```

## Architecture
React + TypeScript client (app/page.tsx) -> browser Fetch API (lib/forge.ts) -> target HTTPS endpoint.
The same-origin sandbox API (app/api/demo/route.ts, lib/demo.ts) runs as a genuine HTTP route on a Cloudflare Worker via Vinext. External requests go directly to the target browser-to-server (CORS required). No arbitrary server-side forwarding proxy is exposed. This avoids an open SSRF proxy.
Browser localStorage stores capped, sanitized request history, request templates, and endpoint check data. Request payloads, header values, tokens and responses are not persisted. Saved requests retain only name, method, and query-stripped URL. Do not use secrets in names or URL paths. Exports include local workspace data.
The sandbox POST/PUT/PATCH/DELETE returns JSON echo responses and statuses but intentionally does not persist users or mutate actual records.

## Demo
1. Choose List users, then Send. Inspect actual status, timing, bytes and exposed headers.
2. Choose Create user; optionally edit JSON in Body; Send returns 201.
3. Choose Test failure; Send returns HTTP 503.
4. Save a request and inspect history. Refresh to verify persistence.
5. Endpoint monitors -> Add monitor -> Check now. Start auto-check samples every 30 seconds while the browser tab is visible. Stop cancels future sampling. Monitoring observes 2xx success, average latency, last 50 checks per endpoint; this is not guaranteed background uptime.
6. Export workspace as JSON.

## Security and limitations
- HTTPS public DNS hostnames for external calls; reject IP literals, local hostnames, URL credentials, redirects; browser enforces network protections and CORS. Browser validation is not a substitute for server-side network policy.
- Credentials omitted, bearer token held in memory, no unrestricted proxy. Only test endpoints you own or have permission to use.
- 15-second request timeout, 10-second monitor timeout, 256 KiB request/response client limit, 64 KiB sandbox body limit.
- Response payloads rendered as text (never HTML). Timing measures request plus reading the response body from the browser, not only server processing.
- No accounts, central database, background jobs, or arbitrary server proxy.

## Verified
Automated tests: URL validation, query escaping, URL redaction, statistics, all seven sandbox HTTP methods, invalid JSON, 503 status, response parser, byte cap.
Browser QA: GET 200 and JSON, POST 201 and echoed body, 503 response, saved collection, persisted history on refresh, monitor check 200 and measured latency.
