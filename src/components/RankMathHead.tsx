import { NextSeo } from 'next-seo'
import Head from 'next/head'

export type RankMathSeo = {
	title?: string | null
	description?: string | null
	canonicalUrl?: string | null
	robots?: string | string[] | Record<string, string> | null
	jsonLd?: {
		raw?: string | null
	} | null
	openGraph?: {
		title?: string | null
		description?: string | null
		url?: string | null
		type?: string | null
		siteName?: string | null
		twitterMeta?: {
			card?: string | null
		} | null
	} | null
}

/**
 * Public frontend URL for canonical / og:url.
 * Always set NEXT_PUBLIC_URL in Vercel (e.g. https://samsverge.cc).
 * Changing domain = change that env var + redeploy — no code edit needed.
 */
function getFrontend(): string {
	return (process.env.NEXT_PUBLIC_URL || 'https://samsverge.cc').replace(/\/$/, '')
}

/** WordPress / CMS origin (e.g. https://bd.samsverge.cc). */
function getBackend(): string {
	return (process.env.NEXT_PUBLIC_WORDPRESS_URL || '').replace(/\/$/, '')
}

function frontendHostname(): string {
	try {
		return new URL(getFrontend()).hostname.replace(/^www\./, '')
	} catch {
		return 'site'
	}
}

/**
 * Force public URLs onto NEXT_PUBLIC_URL.
 * Rank Math / WP often still emit old domains (e.g. previous Site Address).
 * Only the site's known frontend/CMS hosts are normalized. External sources
 * and social profile URLs must remain external.
 */
function toFrontendUrl(url?: string | null): string | undefined {
	if (!url) return undefined
	const frontend = getFrontend()
	if (!frontend) return url
	// Keep media on backend CDN / uploads host
	if (url.includes('/wp-content/')) return url

	try {
		const base = new URL(frontend)
		const u = new URL(url, frontend)
		const backendHost = getBackend() ? new URL(getBackend()).hostname : ''
		const ownedHosts = new Set([
			base.hostname,
			'www.' + base.hostname,
			backendHost,
			'www.' + backendHost,
			'sammyguru.online',
			'www.sammyguru.online',
		])
		// Rewrite only this site's current/legacy frontend and CMS hosts.
		// Preserve genuine third-party URLs in citations and schema sameAs links.
		if (!ownedHosts.has(u.hostname.toLowerCase())) return url
		return base.origin + u.pathname + u.search + u.hash
	} catch {
		return url
	}
}

/**
 * og:site_name = public brand/host, never the WP backend hostname.
 */
function toFrontendSiteName(name?: string | null): string {
	const frontend = getFrontend()
	const backend = getBackend()
	const fallback = frontendHostname()

	if (!name || !String(name).trim()) {
		return fallback
	}

	let out = String(name).trim()

	if (backend) {
		out = out.split(backend).join(frontend || fallback)
		try {
			const bh = new URL(backend).hostname
			const fh = frontend ? new URL(frontend).hostname : fallback
			out = out.split(bh).join(fh)
		} catch {
			/* ignore */
		}
	}

	if (/^https?:\/\//i.test(out)) {
		try {
			return new URL(frontend || out).hostname.replace(/^www\./, '')
		} catch {
			return fallback
		}
	}

	if (/^sammyguru$/i.test(out) || /^sammyguru\.online$/i.test(out)) return 'SamsVerge'
	return out || 'SamsVerge'
}

function resolveImageUrl(imageUrl?: string | null): string {
	if (!imageUrl) return ''
	if (imageUrl.includes('/wp-content/') || imageUrl.startsWith('http')) {
		return imageUrl
	}
	const backend = getBackend()
	if (backend && imageUrl.startsWith('/')) {
		return backend + imageUrl
	}
	return imageUrl
}

function extractJsonLd(raw?: string | null): string | null {
	if (!raw) return null
	const trimmed = raw.trim()
	if (!trimmed) return null
	const match = trimmed.match(
		/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/i,
	)
	const jsonText = (match?.[1] || trimmed).trim()
	if (!jsonText.startsWith('{') && !jsonText.startsWith('[')) {
		return null
	}
	return jsonText
}

function robotsToString(
	robots?: string | string[] | Record<string, string> | null,
): string {
	if (!robots) return ''
	if (Array.isArray(robots)) {
		return robots.map(String).join(',').toLowerCase()
	}
	if (typeof robots === 'object') {
		return Object.values(robots)
			.map(String)
			.filter(Boolean)
			.join(',')
			.toLowerCase()
	}
	return String(robots).toLowerCase()
}

function isPlaceholder(value: unknown): boolean {
	if (typeof value !== 'string') return false
	return (
		value === 'FEATURED_IMAGE_URL' ||
		value === 'FEATURE_IMAGE_URL' ||
		value.includes('FEATURED_IMAGE_URL') ||
		value.includes('FEATURE_IMAGE_URL')
	)
}

function fixImageValue(value: unknown, realImage: string): unknown {
	if (!realImage) {
		if (isPlaceholder(value)) return undefined
		if (Array.isArray(value)) {
			return value
				.map((v) => fixImageValue(v, realImage))
				.filter((v) => v !== undefined)
		}
		if (value && typeof value === 'object') {
			const obj = { ...(value as Record<string, unknown>) }
			if (isPlaceholder(obj.url)) return undefined
			return obj
		}
		return value
	}
	if (isPlaceholder(value)) return realImage
	if (typeof value === 'string') return value
	if (Array.isArray(value)) {
		const mapped = value
			.map((v) => fixImageValue(v, realImage))
			.filter((v) => v !== undefined && v !== '')
		return mapped.length ? mapped : [realImage]
	}
	if (value && typeof value === 'object') {
		const obj = { ...(value as Record<string, unknown>) }
		if (isPlaceholder(obj.url) || !obj.url) {
			obj.url = realImage
		}
		return obj
	}
	return value
}

function walkAndFix(node: unknown, realImage: string): unknown {
	if (Array.isArray(node)) {
		return node.map((n) => walkAndFix(n, realImage))
	}
	if (!node || typeof node !== 'object') {
		return node
	}
	const obj = { ...(node as Record<string, unknown>) }
	if ('image' in obj) {
		obj.image = fixImageValue(obj.image, realImage)
		if (
			obj.image === undefined ||
			(Array.isArray(obj.image) && obj.image.length === 0)
		) {
			if (realImage) obj.image = [realImage]
			else delete obj.image
		}
	}
	if (typeof obj.url === 'string' && !obj.url.includes('/wp-content/')) {
		if (isPlaceholder(obj.url)) {
			if (realImage) obj.url = realImage
		} else {
			const rewritten = toFrontendUrl(obj.url)
			if (rewritten) obj.url = rewritten
		}
	}
	if (
		typeof obj['@id'] === 'string' &&
		!String(obj['@id']).includes('/wp-content/')
	) {
		const rewritten = toFrontendUrl(String(obj['@id']))
		if (rewritten) obj['@id'] = rewritten
	}
	const schemaTypes = Array.isArray(obj['@type']) ? obj['@type'] : [obj['@type']]
	if (
		typeof obj.name === 'string' &&
		schemaTypes.some((type) => ['Organization', 'NewsMediaOrganization', 'WebSite'].includes(String(type)))
	) {
		obj.name = toFrontendSiteName(obj.name)
	}
	for (const key of Object.keys(obj)) {
		if (key === 'image') continue
		const val = obj[key]
		if (val && typeof val === 'object') {
			obj[key] = walkAndFix(val, realImage)
		}
	}
	return obj
}

function sanitizeJsonLd(
	jsonText: string,
	imageUrl?: string | null,
): string | null {
	const frontend = getFrontend()
	const backend = getBackend()
	const realImage = resolveImageUrl(imageUrl || null)
	let out = jsonText
	if (frontend && backend) {
		const uploadToken = '___UPLOAD_URL___'
		const uploads: string[] = []
		out = out.replace(
			new RegExp(
				backend.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') +
					'/wp-content/[^"\\\\s]*',
				'g',
			),
			(match) => {
				uploads.push(match)
				return uploadToken + (uploads.length - 1) + '___'
			},
		)
		out = out.split(backend).join(frontend)
		uploads.forEach((url, i) => {
			out = out.split(uploadToken + i + '___').join(url)
		})
	}
	if (realImage) {
		out = out.split('FEATURED_IMAGE_URL').join(realImage)
		out = out.split('FEATURE_IMAGE_URL').join(realImage)
		out = out.split('%FEATURED_IMAGE_URL%').join(realImage)
	}
	try {
		const data = walkAndFix(JSON.parse(out), realImage)
		const finalText = JSON.stringify(data)
		if (!finalText || finalText === 'null' || finalText === '{}') {
			return null
		}
		if (
			finalText.includes('FEATURED_IMAGE_URL') ||
			finalText.includes('FEATURE_IMAGE_URL')
		) {
			if (!realImage) return null
			return finalText
				.split('FEATURED_IMAGE_URL')
				.join(realImage)
				.split('FEATURE_IMAGE_URL')
				.join(realImage)
		}
		return finalText.replace(/</g, '\\u003c')
	} catch {
		const trimmed = out.trim()
		if (
			!trimmed ||
			trimmed.includes('FEATURED_IMAGE_URL') ||
			trimmed.includes('FEATURE_IMAGE_URL')
		) {
			return null
		}
		return null
	}
}

export default function RankMathHead({
	seo,
	imageUrl,
	canonicalUrl,
}: {
	seo?: RankMathSeo | null
	imageUrl?: string | null
	canonicalUrl?: string | null
}) {
	if (!seo) return null
	const robotsStr = robotsToString(seo.robots)
	const noindex = robotsStr.includes('noindex')
	const nofollow = robotsStr.includes('nofollow')
	const description =
		seo.description?.replace(/<[^>]*>?/gm, '').trim() || undefined
	const canonical = toFrontendUrl(seo.canonicalUrl || canonicalUrl)
	const ogUrl = toFrontendUrl(seo.openGraph?.url) || canonical
	const ogImage = resolveImageUrl(imageUrl || null)
	const siteName = toFrontendSiteName(seo.openGraph?.siteName) || 'SamsVerge'
	const ogType =
		seo.openGraph?.type?.toLowerCase() === 'article' ? 'article' : 'website'
	const twitterCard = (seo.openGraph?.twitterMeta?.card || '').toUpperCase()
	const extracted = extractJsonLd(seo.jsonLd?.raw || null)
	const jsonLdFinal = extracted
		? sanitizeJsonLd(extracted, imageUrl || null)
		: null
	const robotsContent = [
		noindex ? 'noindex' : 'index',
		nofollow ? 'nofollow' : 'follow',
	].join(',')
	return (
		<>
			<Head>
				<meta name="robots" content={robotsContent} />
				{noindex ? (
					<meta name="googlebot" content={robotsContent} />
				) : null}
			</Head>
			<NextSeo
				title={seo.title || undefined}
				description={description}
				canonical={noindex ? undefined : canonical}
				noindex={noindex}
				nofollow={nofollow}
				openGraph={{
					title: seo.openGraph?.title || seo.title || undefined,
					description:
						seo.openGraph?.description?.replace(/<[^>]*>?/gm, '').trim() ||
						description,
					url: ogUrl,
					type: ogType,
					siteName,
					images: ogImage ? [{ url: ogImage }] : undefined,
				}}
				twitter={{
					cardType:
						twitterCard === 'SUMMARY_LARGE_IMAGE'
							? 'summaryLargeImage'
							: 'summary',
				}}
			/>
			{!noindex && jsonLdFinal && jsonLdFinal.trim().length > 2 ? (
				<script
					type="application/ld+json"
					dangerouslySetInnerHTML={{ __html: jsonLdFinal }}
				/>
			) : null}
		</>
	)
}
