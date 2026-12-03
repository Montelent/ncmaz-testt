type EntryHeaderProps = {
	title: string
	date?: Date | string
	author?: string
}

export default function EntryHeader({ title, date, author }: EntryHeaderProps) {
	const parsedDate = date ? new Date(date) : null
	const validDate =
		parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : null

	return (
		<div className="mb-10 text-center">
			{title && <h1 className="text-3xl xl:text-4xl">{title}</h1>}
			{validDate && author && (
				<div className="mt-5 text-sm">
					By {author} on{' '}
					<time dateTime={validDate.toISOString()}>
						{validDate.toDateString()}
					</time>
				</div>
			)}
		</div>
	)
}
