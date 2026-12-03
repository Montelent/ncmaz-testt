import type { GetStaticPaths, GetStaticPropsContext } from 'next'

export default function LegacySearchRedirect() {
	return null
}

export const getStaticPaths: GetStaticPaths = () => ({
	paths: [],
	fallback: 'blocking',
})

export function getStaticProps(ctx: GetStaticPropsContext) {
	const raw = ctx.params?.search
	const term = Array.isArray(raw) ? raw.join('/') : raw || ''
	const destination = term
		? `/search/posts/${encodeURIComponent(term)}/`
		: '/search/posts/'

	return {
		redirect: {
			destination,
			permanent: true,
		},
	}
}
