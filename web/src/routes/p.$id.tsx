import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { Avatar } from '~/components/Avatar'
import { PostCard } from '~/components/Post'
import { ago } from '~/lib/format'
import { translator } from '~/lib/locale'
import { postQuery } from '~/lib/queries'
import { seo } from '~/lib/seo'
import { useSession } from '~/lib/session'

export const Route = createFileRoute('/p/$id')({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(postQuery(params.id)),
  head: ({ loaderData, match: { context } }) => {
    if (!loaderData) return {}
    const { post } = loaderData
    const { t } = translator(context.session.locale)
    return seo(context.session, {
      title: t('post.title', { name: post.user.name }),
      description: post.body?.slice(0, 200) || t('meta.description'),
      path: `/p/${post.id}`,
      image: post.media[0]?.thumbnail_url,
      hidden: post.visibility !== 'public',
    })
  },
  component: PostPage,
})

function PostPage() {
  const { id } = Route.useParams()
  const { data } = useSuspenseQuery(postQuery(id))
  const { t, locale } = useSession()
  return (
    <div className="mx-auto grid w-full max-w-[34rem] items-start gap-x-10 md:pt-4 lg:max-w-[60rem] lg:grid-cols-[34rem_1fr]">
      <PostCard post={data.post} open />
      <section className="px-3 py-5 md:px-0">
        <h2 className="text-lg font-semibold tracking-tight">{t('post.comments')}</h2>
        {data.comments.length === 0 && <p className="mt-4 text-mute">{t('post.noComments')}</p>}
        <ul className="mt-4 grid gap-5">
          {data.comments.map((comment) => (
            <li key={comment.id} className="flex gap-3">
              <Avatar person={comment.user} className="size-9 text-sm" />
              <div className="min-w-0">
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <Link
                    to="/@{$username}"
                    params={{ username: comment.user.username }}
                    className="font-semibold hover:underline"
                  >
                    {comment.user.name}
                  </Link>
                  <time dateTime={comment.created_at} className="text-sm text-mute" suppressHydrationWarning>
                    {ago(comment.created_at, locale)}
                  </time>
                </p>
                <p className="mt-1 max-w-[60ch] whitespace-pre-line break-words">{comment.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
