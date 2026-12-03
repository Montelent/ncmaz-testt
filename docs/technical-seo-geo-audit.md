# SamsVerge Technical SEO & GEO Audit

Audit date: 2026-12-03
Repository: https://github.com/Montelent/ncmaz-testt
Public frontend: https://samsverge.cc
WordPress backend: https://bd.samsverge.cc

## Scope

Reviewed the frontend repository's Next.js/Faust SEO components, Rank Math GraphQL integration, canonical URL generation, robots rules, XML sitemap handlers, legacy search route, 404 handling, and llms.txt generation. Also inspected the connected WordPress Rank Math configuration, site health, sitemap status, AI visibility, redirects, and Link Genius audit.

## Changes in this pull request

- Add canonical URL output to the shared SEO component and standard Next.js page layouts.
- Apply noindex,follow to search results, filtered query-string views, private application pages, and author archives (matching the current Rank Math author-archive policy).
- Add a noindex directive to the custom 404 page.
- Supply canonical fallbacks for WordPress posts and pages when Rank Math has no canonical value.
- Ensure the GraphQL page query selects the URI needed for canonical generation.
- Preserve real third-party URLs in JSON-LD rather than rewriting every non-frontend hostname to SamsVerge.
- Reject malformed JSON-LD instead of emitting unvalidated raw text; serialize JSON safely for an inline script.
- Normalize sitemap URLs to the frontend's trailing-slash convention.
- Avoid fetching every post/page simply to build the sitemap index.
- Return a retryable 503 instead of caching an empty category/news sitemap after a WordPress GraphQL failure.
- Guard sitemap pagination against a missing/repeated cursor.
- Replace client-only legacy search navigation with a permanent server redirect.
- Use a semantic H1 for normal WordPress pages and a machine-readable datetime.
- Align the repository's site identity defaults with the SamsVerge brand.
- Make the public URL fallback consistent for feed links.
- Improve the frontend llms.txt endpoint's cache, method and upstream-error handling.

## Connected WordPress audit findings

Rank Math's site-wide audit returned 44/100 (grade: bad): 4 tests OK, 3 failed, 1 warning. Its remote API checks were unavailable during this audit.

- One published post had no focus keyword.
- Thirteen published posts had focus keywords absent from their titles.
- Rank Math's sitemap module is disabled. This repository has a separate frontend sitemap implementation; do not enable the backend sitemap module without first confirming that backend sitemap URLs must be public.
- Automatic plugin updates are reported disabled by Rank Math, although Hostinger Site Health says managed automatic updates are active. Treat Hostinger as the source of truth for the actual update policy.
- WordPress Site Health: 26 good, 3 recommended, 0 critical. Recommendations include 3 inactive plugins, public WPGraphQL schema introspection, and no configured query-depth limit.
- WordPress reports HTTPS, page cache, supported PHP and WordPress versions, and no search-engine visibility block.
- Rank Math AI Visibility has no tracked brands configured, so there is no measured AI visibility score yet.

## Link audit interpretation

Rank Math Link Genius reported 597 checked URLs: 253 2xx, 227 redirects, 99 4xx, 1 5xx, 13 timeouts, 4 blocked and 53 unchecked.

The 4xx bucket is not equivalent to 99 confirmed dead links: a number of Samsung support pages returned 403 to the checker. A separate filtered 404 query returned 15 link records. Several TheElec/Newspim links and Google support links warrant manual verification. One 502 and the timeouts should be rechecked before editing.

Important measurement caveat: the CMS origin is bd.samsverge.cc while editorial URLs are on samsverge.cc. Rank Math's post-link tool classified several samsverge.cc URLs as external when inspecting a backend post. Therefore its internal-link totals (50 internal, 600 external; 183 posts with no internal links) are not reliable for the headless frontend until the CMS-aware internal-host classification is verified. Do not bulk-add links based on those totals alone.

## Security note

The Rank Math settings snapshot included a Google service-account credential. It is intentionally excluded from this report and all commits. Rotate that credential in Google Cloud and store the replacement in a secure secret store; do not paste it into source code or chat.

## Validation still required

The GitHub branch has not yet been built or deployed. The pull request's Vercel check must pass before merge. After deployment, verify:

1. Homepage, article and page HTML each emit one canonical URL on samsverge.cc.
2. Search, filtered, private and 404 pages emit noindex,follow.
3. /robots.txt references the public sitemap index and /llms.txt.
4. /llms.txt returns 200 text/markdown and links only to samsverge.cc URLs.
5. /sitemap.xml and child sitemaps return valid XML with canonical trailing-slash URLs.
6. Each sitemap URL returns 200 and is not redirected or noindexed.
7. JSON-LD validates and contains the correct public organization identity.
8. Vercel HTML response headers and Search Console URL Inspection confirm the deployed canonical/indexing behavior.

## Work that needs external evidence or separate approval

- Verify/fix the individual 404 and redirect links after confirming replacements.
- Review Search Console indexing, sitemap processing, Core Web Vitals, mobile usability, manual actions and query performance.
- Configure an AI Visibility monitoring brand and choose the AI platform(s) and language to track.
- Decide whether to restrict public WPGraphQL introspection and set a query-depth limit after checking Faust frontend queries and any external integrations.
- Rotate the exposed Google service-account key.
