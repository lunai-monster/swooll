import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { CommentForm, CommentList } from '~/components/Comments'
import { PostCard } from '~/components/Post'
import { translator } from '~/lib/locale'
import { postQuery } from '~/lib/queries'
import { seo } from '~/lib/seo'
import { useSession } from '~/lib/session'
import { useChannel } from '~/lib/useChannel'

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
  const { t, account } = useSession()
  const client = useQueryClient()
  useChannel(account ? `post:${id}` : null, {
    onEvent: () => void client.invalidateQueries({ queryKey: ['post', id] }),
  })
  return (
    <div className="grid w-full items-start gap-x-12 gap-y-8 px-4 pt-24 pb-12 md:px-8 lg:grid-cols-[minmax(0,44rem)_minmax(0,1fr)]">
      <PostCard post={data.post} open />
      <section>
        <h2 className="display text-section">{t('post.comments')}</h2>
        <div className="mt-6 grid gap-8">
          <CommentForm id={id} />
          <CommentList comments={data.comments} />
        </div>
      </section>
    </div>
  )
}
