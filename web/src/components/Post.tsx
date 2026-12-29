import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ago } from '~/lib/format'
import { useSession } from '~/lib/session'
import type { Media, Post } from '~/lib/types'
import { setRespect } from '~/server/functions'
import { Avatar } from './Avatar'
import { WorkoutCard } from './Workout'

function Gallery({ media, name }: { media: Media[]; name: string }) {
  const { t } = useSession()
  const ready = media.filter((item) => item.url)
  if (ready.length === 0) return null
  return (
    <div className={`grid gap-1 overflow-hidden rounded-xl ${ready.length > 1 ? 'grid-cols-2' : ''}`}>
      {ready.map((item) => {
        const label = item.alt ?? t('post.media', { name })
        const shape = ready.length > 1 ? 'aspect-square' : 'max-h-[42rem]'
        return item.kind === 'video' ? (
          <video
            key={item.id}
            src={item.url!}
            poster={item.thumbnail_url ?? undefined}
            controls
            playsInline
            preload="metadata"
            aria-label={label}
            className={`${shape} w-full bg-black object-contain`}
          />
        ) : (
          <img
            key={item.id}
            src={item.url!}
            alt={label}
            width={item.width ?? undefined}
            height={item.height ?? undefined}
            className={`${shape} h-auto w-full object-cover`}
          />
        )
      })}
    </div>
  )
}

function RespectButton({ post }: { post: Post }) {
  const { account, t } = useSession()
  const client = useQueryClient()
  const navigate = useNavigate()
  const respect = useMutation({
    mutationFn: async (active: boolean) => {
      const result = await setRespect({ data: { id: post.id, active } })
      if (!result.ok) throw new Error(result.error.code)
      return result.data
    },
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ['post', post.id] }),
        client.invalidateQueries({ queryKey: ['profile'] }),
        client.invalidateQueries({ queryKey: ['home'] }),
      ]),
  })
  const active = respect.isPending ? respect.variables : post.respected_by_me
  const count = post.respects_count + (Number(active) - Number(post.respected_by_me))
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={respect.isPending}
      onClick={() => (account ? respect.mutate(!post.respected_by_me) : navigate({ to: '/login' }))}
      className={`btn min-h-11 px-4 ${active ? 'bg-mint' : 'btn-soft'}`}
    >
      <span aria-hidden="true">✊</span>
      {t('post.respect')}
      <span>{count}</span>
    </button>
  )
}

export function PostCard({ post, open = false }: { post: Post; open?: boolean }) {
  const { t, locale } = useSession()
  return (
    <article className="card grid gap-4 p-5 sm:p-6">
      <header className="flex items-center gap-3">
        <Avatar person={post.user} />
        <div>
          <Link to="/@{$username}" params={{ username: post.user.username }} className="block font-medium hover:underline">
            {post.user.name}
          </Link>
          <Link to="/p/$id" params={{ id: post.id }} className="text-sm text-mute hover:underline">
            <time dateTime={post.created_at} suppressHydrationWarning>
              {ago(post.created_at, locale)}
            </time>
          </Link>
        </div>
      </header>
      {post.body && (
        <p className={`max-w-[60ch] whitespace-pre-line break-words ${open ? 'text-xl/relaxed' : 'text-lg/relaxed'}`}>{post.body}</p>
      )}
      <Gallery media={post.media} name={post.user.name} />
      {post.workout && <WorkoutCard workout={post.workout} inside />}
      <footer className="flex items-center gap-3">
        <RespectButton post={post} />
        {!open && (
          <Link to="/p/$id" params={{ id: post.id }} className="btn min-h-11 px-4 text-mute hover:text-ink">
            {t('post.comments')} <span>{post.comments_count}</span>
          </Link>
        )}
      </footer>
    </article>
  )
}
