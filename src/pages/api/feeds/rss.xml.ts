import type { NextApiRequest, NextApiResponse } from 'next'
import { gql } from '@apollo/client'
import { getApolloClient } from '@faustwp/core'

const FEED_QUERY = gql`
	query RssFeedPosts {
		generalSettings {
			title
			description
			language
		}
		posts(
			first: 50
			where: { status: PUBLISH, orderby: { field: DATE, order: DESC } }
		) {
			nodes {
				title
				uri
				excerpt
				dateGmt
				modifiedGmt
				author {
					node {
						name
					}
				}
				featuredImage {
					node {
						sourceUrl
					}
				}
			}
		}
	}
`

const FEED_CACHE_CONTROL =
	'public, s-maxage=3600, stale-while-revalidate=86400'

function escapeXml(str: string): string {
	return str
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;')
}

function stripHtml(html: string): string {
	return html.replace(/<[^>]*>/g, '').trim()
}

function toRfc822(dateGmt?: string | null): string {
	if (!dateGmt) return new Date().toUTCString()
	const iso = dateGmt.includes('T') ? dateGmt : dateGmt.replace(' ', 'T') + 'Z'
	const d = new Date(iso)
	return isNaN(d.getTime()) ? new Date().toUTCString() : d.toUTCString()
}

export default async function handler(
	req: NextApiRequest,
	res: NextApiResponse,
) {
	res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8')
	res.setHeader('Cache-Control', FEED_CACHE_CONTROL)
	res.setHeader('X-Content-Type-Options', 'nosniff')

	if (req.method === 'HEAD') {
		return res.status(200).end()
	}

	if (req.method !== 'GET') {
		res.setHeader('Allow', 'GET, HEAD')
		res.setHeader('Cache-Control', 'no-store')
		return res.status(405).send('Method not allowed')
	}

	if (Object.keys(req.query).length > 0) {
		res.setHeader('Cache-Control', 'no-store')
		return res.status(400).send('Query parameters are not supported')
	}

	try {
		const siteUrl = (
			process.env.NEXT_PUBLIC_URL || 'https://sammyguru.online'
		).replace(/\/$/, '')

		const client = getApolloClient()
		const { data } = await client.query({
			query: FEED_QUERY,
			fetchPolicy: 'no-cache',
		})

		const title = data?.generalSettings?.title || 'SammyGuru'
		const description =
			data?.generalSettings?.description || 'Latest posts from SammyGuru'
		const posts = data?.posts?.nodes || []

		const items = posts
			.map((post: {
				title?: string | null
				uri?: string | null
				excerpt?: string | null
				dateGmt?: string | null
				author?: { node?: { name?: string | null } | null } | null
				featuredImage?: { node?: { sourceUrl?: string | null } | null } | null
			}) => {
				const link = siteUrl + (post.uri || '')
				const desc = stripHtml(post.excerpt || '')
				const img = post.featuredImage?.node?.sourceUrl || ''

				let authorXml = ''
				if (post.author?.node?.name) {
					authorXml =
						'<author>' + escapeXml(post.author.node.name) + '</author>'
				}

				let enclosureXml = ''
				if (img) {
					enclosureXml =
						'<enclosure url="' + escapeXml(img) + '" type="image/jpeg" />'
				}

				return (
					'    <item>\n' +
					'      <title>' +
					escapeXml(post.title || '') +
					'</title>\n' +
					'      <link>' +
					escapeXml(link) +
					'</link>\n' +
					'      <guid isPermaLink="true">' +
					escapeXml(link) +
					'</guid>\n' +
					'      <pubDate>' +
					toRfc822(post.dateGmt) +
					'</pubDate>\n' +
					'      <description>' +
					escapeXml(desc) +
					'</description>\n' +
					(authorXml ? '      ' + authorXml + '\n' : '') +
					(enclosureXml ? '      ' + enclosureXml + '\n' : '') +
					'    </item>'
				)
			})
			.join('\n')

		const xml =
			'<?xml version="1.0" encoding="UTF-8"?>\n' +
			'<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n' +
			'  <channel>\n' +
			'    <title>' +
			escapeXml(title) +
			'</title>\n' +
			'    <link>' +
			escapeXml(siteUrl) +
			'</link>\n' +
			'    <description>' +
			escapeXml(description) +
			'</description>\n' +
			'    <language>en</language>\n' +
			'    <lastBuildDate>' +
			(posts[0] ? toRfc822(posts[0].modifiedGmt || posts[0].dateGmt) : new Date().toUTCString()) +
			'</lastBuildDate>\n' +
			'    <atom:link href="' +
			escapeXml(siteUrl + '/api/feeds/rss.xml') +
			'" rel="self" type="application/rss+xml" />\n' +
			items +
			'\n  </channel>\n' +
			'</rss>'

		return res.status(200).send(xml)
	} catch (e) {
		console.error('RSS feed error', e)
		res.setHeader('Cache-Control', 'no-store')
		return res.status(500).send('Failed to generate RSS feed')
	}
}
