import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { Avatar } from '~/components/Avatar'
import { FormError, INPUT } from '~/components/Form'
import { PostCard } from '~/components/Post'
import { ago } from '~/lib/format'
import { translator } from '~/lib/locale'
import { postQuery } from '~/lib/queries'
import { seo } from '~/lib/seo'
import { useSession } from '~/lib/session'
import { useAction } from '~/lib/useAction'
import { useChannel } from '~/lib/useChannel'
import { addComment } from '~/server/functions'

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

function CommentForm({ id }: { id: string }) {
  const { t, account } = useSession()
  const client = useQueryClient()
  const [body, setBody] = useState('')
  const comment = useAction(
    (text: string) => addComment({ data: { id, body: text } }),
    async () => {
      setBody('')
      await Promise.all([
        client.invalidateQueries({ queryKey: ['post', id] }),
        client.invalidateQueries({ queryKey: ['home'] }),
      ])
    },
  )
  if (!account)
    return (
      <Link to="/login" className="btn btn-soft mt-6">
        {t('post.loginComment')}
      </Link>
    )
  return (
    <form
      className="mt-6 flex flex-wrap gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (body.trim()) comment.run(body.trim())
      }}
    >
      <input
        aria-label={t('post.commentLabel')}
        placeholder={t('post.commentLabel')}
        autoComplete="off"
        maxLength={1000}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        className={`${INPUT} h-12 min-w-0 flex-1`}
      />
      <button type="submit" disabled={comment.pending || !body.trim()} className="btn btn-main min-h-12">
        {t('post.send')}
      </button>
      <FormError error={comment.error} />
    </form>
  )
}

function PostPage() {
  const { id } = Route.useParams()
  const { data } = useSuspenseQuery(postQuery(id))
  const { t, locale, account } = useSession()
  const client = useQueryClient()
  useChannel(account ? `post:${id}` : null, {
    onEvent: () => void client.invalidateQueries({ queryKey: ['post', id] }),
  })
  return (
    <div className="grid w-full items-start gap-x-12 gap-y-8 px-4 pt-24 pb-12 md:px-8 lg:grid-cols-[minmax(0,44rem)_minmax(0,1fr)]">
      <PostCard post={data.post} open />
      <section>
        <h2 className="display text-5xl">{t('post.comments')}</h2>
        <CommentForm id={id} />
        {data.comments.length === 0 && <p className="mt-4 text-mute">{t('post.noComments')}</p>}
        <ul className="mt-8 grid gap-6">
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
