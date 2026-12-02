import type { NextApiRequest, NextApiResponse } from 'next'
import { gql } from '@apollo/client'
import { getApolloClient } from '@faustwp/core'

const FEED_QUERY = gql`
	query AtomFeedPosts {
		generalSettings {
			title
			description
		}
		posts(first: 50, where: { status: PUBLISH, orderby: { field: DATE, order: DESC } }) {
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

function toIso(dateGmt?: string | null): string {
	if (!dateGmt) return new Date().toISOString()
	const iso = dateGmt.includes('T') ? dateGmt : dateGmt.replace(' ', 'T') + 'Z'
	const d = new Date(iso)
	return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString()
}

export default async function handler(
	req: NextApiRequest,
	res: NextApiResponse,
) {
	res.setHeader('Content-Type', 'application/atom+xml; charset=utf-8')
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
		const siteUrl = (process.env.NEXT_PUBLIC_URL || 'https://sammyguru.online').replace(
			/\/$/,
			'',
		)
		const client = getApolloClient()
		const { data } = await client.query({
			query: FEED_QUERY,
			fetchPolicy: 'no-cache',
		})

		const title = data?.generalSettings?.title || 'SammyGuru'
		const description =
			data?.generalSettings?.description || 'Latest posts from SammyGuru'
		const posts = data?.posts?.nodes || []

		const entries = posts
			.map((post: any) => {
				const link = `${siteUrl}${post.uri || ''}`
				const desc = stripHtml(post.excerpt || '')
				return `
  <entry>
    <title>${escapeXml(post.title || '')}</title>
    <link href="${escapeXml(link)}" />
    <id>${escapeXml(link)}</id>
    <updated>${toIso(post.modifiedGmt || post.dateGmt)}</updated>
    <published>${toIso(post.dateGmt)}</published>
    <summary>${escapeXml(desc)}</summary>
    ${
			post.author?.node?.name
				? `<author><name>${escapeXml(post.author.node.name)}</name></author>`
				: ''
		}
  </entry>`
			})
			.join('')

		const xml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${escapeXml(title)}</title>
  <link href="${escapeXml(siteUrl)}" />
  <link href="${escapeXml(siteUrl)}/api/feeds/feed.atom" rel="self" />
  <updated>${posts[0] ? toIso(posts[0].modifiedGmt || posts[0].dateGmt) : new Date().toISOString()}</updated>
  <id>${escapeXml(siteUrl)}/</id>
  <subtitle>${escapeXml(description)}</subtitle>
  ${entries}
</feed>`

		return res.status(200).send(xml)
	} catch (e) {
		console.error('Atom feed error', e)
		res.setHeader('Cache-Control', 'no-store')
		return res.status(500).send('Failed to generate Atom feed')
	}
}
