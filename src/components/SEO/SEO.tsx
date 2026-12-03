import Head from 'next/head'

interface Props {
	title?: string | null
	description?: string | null
	imageUrl?: string | null
	url?: string | null
	canonicalUrl?: string | null
	noindex?: boolean
}

export default function SEO({
	title,
	description,
	imageUrl,
	url,
	canonicalUrl,
	noindex = false,
}: Props) {
	const descriptionText = description
		?.replace(/<[^>]*>?/gm, ' ')
		.replace(/\s+/g, ' ')
		.trim() || ''
	const hasTextMeta = !!(title || descriptionText)

	if (!hasTextMeta && !imageUrl && !url && !canonicalUrl && !noindex) {
		return null
	}

	return (
		<Head>
			{title && (
				<>
					<title>{title}</title>
					<meta name="title" content={title} />
					<meta property="og:title" content={title} />
					<meta name="twitter:title" content={title} />
				</>
			)}
			{descriptionText && (
				<>
					<meta name="description" content={descriptionText} />
					<meta property="og:description" content={descriptionText} />
					<meta name="twitter:description" content={descriptionText} />
				</>
			)}
			{canonicalUrl && !noindex && <link rel="canonical" href={canonicalUrl} />}
			{noindex && <meta name="robots" content="noindex,follow" />}
			{hasTextMeta && <meta property="og:type" content="website" />}
			{(hasTextMeta || imageUrl) && (
				<meta name="twitter:card" content="summary_large_image" />
			)}
			{url && <meta property="og:url" content={url} />}
			{url && <meta name="twitter:url" content={url} />}
			{imageUrl && (
				<>
					<meta property="og:image" content={imageUrl} />
					<meta name="twitter:image" content={imageUrl} />
				</>
			)}
		</Head>
	)
}
