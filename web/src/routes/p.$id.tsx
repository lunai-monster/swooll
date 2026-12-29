import { useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { profileQuery } from '~/features/people/queries'
import { blend } from '~/features/posts/blend'
import { Comments } from '~/features/posts/Comments'
import { postKey } from '~/features/posts/keys'
import { PostTile } from '~/features/posts/PostTile'
import { postQuery } from '~/features/posts/queries'
import { usePostChannel } from '~/features/posts/usePostChannel'
import { useSession } from '~/features/session/useSession'
import { plain } from '~/features/text/parse'
import { WorkoutTile } from '~/features/workouts/WorkoutTile'
import { translator } from '~/lib/locale'
import { seo } from '~/lib/seo'
import { PostEntry } from './-post/PostEntry'

export const Route = createFileRoute('/p/$id')({
  loader: ({ context, params }) => context.queryClient.query({ ...postQuery(params.id), staleTime: 'static' }),
  head: ({ loaderData, match: { context } }) => {
    if (!loaderData) return {}
    const { post } = loaderData
    const { t } = translator(context.session.locale)
    return seo(context.session, {
      title: t('post.title', { name: post.user.name }),
      description: plain(post.body ?? '').slice(0, 200) || t('meta.description'),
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
  const router = useRouter()
  const mine = data.post.user.id === account?.id
  const talk = usePostChannel(id, true, () => {
    if (mine) return
    client.removeQueries({ queryKey: postKey(id) })
    void router.invalidate()
  })
  const { data: author } = useQuery(profileQuery(data.post.user.username))
  const more = author
    ? blend(
        author.posts.filter((post) => post.id !== id),
        author.workouts.filter((workout) => workout.id !== data.post.workout?.id),
      ).slice(0, 6)
    : []
  return (
    <div className="grid w-full items-start gap-4 px-4 pt-22 pb-12 md:px-8 lg:grid-cols-[minmax(0,42rem)_minmax(0,1fr)]">
      <PostEntry post={data.post} />
      <div className="grid gap-8">
        <section className="panel grid gap-6 p-5 md:p-7">
          <h2 className="title text-3xl">{t('post.comments')}</h2>
          <Comments post={data.post} comments={data.comments} talk={talk} />
        </section>
        {more.length > 0 && (
          <section>
            <h2 className="title mb-4 text-3xl">{t('post.more', { name: data.post.user.name })}</h2>
            <ul className="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-3">
              {more.map((tile) =>
                'post' in tile ? (
                  <li key={tile.post.id}>
                    <PostTile post={tile.post} />
                  </li>
                ) : (
                  <li key={tile.workout.id}>
                    <WorkoutTile workout={tile.workout} />
                  </li>
                ),
              )}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}
