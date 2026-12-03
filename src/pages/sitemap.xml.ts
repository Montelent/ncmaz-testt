import type { GetServerSideProps } from 'next'
import { SITE_URL, renderSitemapIndex, sendXml } from '@/utils/sitemap'

// Sitemap index: one entry per named child sitemap.
export default function SitemapIndex() {}

export const getServerSideProps: GetServerSideProps = async (ctx) => {
	// The index is static apart from child sitemap URLs. Avoid querying every
	// WordPress post and page merely to calculate optional lastmod values.
	const xml = renderSitemapIndex([
		{ loc: `${SITE_URL}/sitemap-posts.xml` },
		{ loc: `${SITE_URL}/sitemap-pages.xml` },
		{ loc: `${SITE_URL}/sitemap-categories.xml` },
		{ loc: `${SITE_URL}/sitemap-news.xml` },
	])

	return sendXml(ctx, xml)
}
