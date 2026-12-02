# Feed endpoint abuse protection

The JSON, Atom, and RSS feed routes are public read-only endpoints. The application changes in this branch reduce the cost of normal feed traffic, but an edge rate-limit is still recommended because a request rejected inside a Next.js API handler has already reached the deployment.

## Application safeguards

- Successful feed responses are shared-cacheable for one hour, with stale content available for up to 24 hours while the cache refreshes.
- Only `GET` and `HEAD` are accepted. `HEAD` returns without querying WordPress.
- Query-string variants are rejected because feed output does not depend on query parameters. This prevents cache-busting URLs from creating separate cache entries.
- Errors and rejected requests use `Cache-Control: no-store`.
- JSON and Atom item URLs are built from the configured site URL and WordPress post URI. The Atom summary is emitted as valid XML.

## Recommended Cloudflare edge rule

If the domain is proxied through Cloudflare (orange cloud), create a rate-limiting rule under **Security → WAF → Rate limiting rules**:

- **Expression:** URI path is one of:
  - `/api/feeds/feed.json`
  - `/api/feeds/feed.atom`
  - `/api/feeds/rss.xml`
  - and HTTP method is `GET` or `HEAD`
- **Counting characteristic:** source IP address
- **Threshold:** 10 requests in 10 seconds per IP
- **Action:** Block
- **Mitigation timeout:** 60 seconds

Apply this conservatively and monitor the rule's events. If legitimate feed aggregators are blocked, increase the threshold or add a narrowly scoped skip/allow rule for verified clients. Do not allowlist broad IP ranges without verifying ownership.

Cloudflare settings are account-level and cannot be deployed by this repository change. If the DNS record is not proxied through Cloudflare, configure the equivalent rate limit in the active edge provider instead. An in-memory application limiter is intentionally not used: Vercel serverless instances do not share reliable in-memory counters.

## Verify after deployment

1. Request each feed twice without query parameters. Check the response's `Cache-Control` and Vercel's `x-vercel-cache` header; a repeat request should become a cache hit when served through the CDN.
2. Request a feed with a query string such as `?random=123`; it should return HTTP 400 and `Cache-Control: no-store`.
3. Send `HEAD`; it should return HTTP 200 without triggering a WordPress GraphQL query.
4. Send `POST`; it should return HTTP 405 with `Allow: GET, HEAD`.
5. Check Vercel Function invocations and the edge provider's rate-limit events over the next 24 hours.
