import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ago } from '~/lib/format'
import { useSession } from '~/lib/session'
import type { Media, Post } from '~/lib/types'
import { setRespect } from '~/server/functions'
import { Avatar } from './Avatar'
import { Dither } from './Dither'
import { Icon } from './Icon'
import { WorkoutTile } from './Workout'

function Gallery({ media, name }: { media: Media[]; name: string }) {
  const { t } = useSession()
  const ready = media.filter((item) => item.url)
  if (ready.length === 0) return null
  return (
    <div className={`grid gap-0.5 overflow-hidden ${ready.length > 1 ? 'grid-cols-2' : ''}`}>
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
      className={`flex min-h-11 items-center gap-2 pr-2 font-bold transition active:scale-95 ${active ? 'text-glow' : 'hover:text-mute'}`}
    >
      <span aria-hidden="true" className={`text-2xl transition ${active ? '' : 'grayscale'}`}>
        ✊
      </span>
      <span className="sr-only">{t('post.respect')} </span>
      <span>{count}</span>
    </button>
  )
}

const short = (post: Post) => !post.workout && !post.media.some((item) => item.url) && (post.body?.length ?? 0) <= 160

function Words({ post, className }: { post: Post; className: string }) {
  return (
    <div className={`@container relative isolate flex flex-col justify-end ${className}`}>
      <Dither seed={post.id} level={0.35} className="absolute inset-0 -z-10" />
      <p className="line-clamp-6 p-[6cqw] text-[max(0.8rem,7cqw)] leading-tight font-semibold tracking-tight break-words">{post.body}</p>
    </div>
  )
}

export function PostTile({ post }: { post: Post }) {
  const { t } = useSession()
  const cover = post.media.find((item) => item.url)
  if (!cover && post.workout) return <WorkoutTile workout={post.workout} />
  const label = cover?.alt ?? t('post.media', { name: post.user.name })
  const image = cover?.kind === 'image' ? cover.url : cover?.thumbnail_url
  return (
    <Link to="/p/$id" params={{ id: post.id }} className="block">
      {image ? (
        <img src={image} alt={label} className="aspect-square w-full object-cover" />
      ) : cover ? (
        <video src={cover.url!} preload="metadata" muted playsInline aria-label={label} className="aspect-square w-full bg-black object-cover" />
      ) : (
        <Words post={post} className="aspect-square" />
      )}
    </Link>
  )
}

export function PostCard({ post, open = false }: { post: Post; open?: boolean }) {
  const { t, locale } = useSession()
  const tile = short(post)
  return (
    <article className="border-b border-line pb-4">
      <header className="flex items-center gap-3 py-3 max-md:px-3">
        <Avatar person={post.user} className="size-9 text-sm" />
        <p className="flex min-w-0 items-baseline gap-1.5">
          <Link to="/@{$username}" params={{ username: post.user.username }} className="truncate font-bold hover:underline">
            {post.user.name}
          </Link>
          <span className="text-mute" aria-hidden="true">
            ·
          </span>
          <Link to="/p/$id" params={{ id: post.id }} className="shrink-0 text-sm text-mute hover:underline">
            <time dateTime={post.created_at} suppressHydrationWarning>
              {ago(post.created_at, locale)}
            </time>
          </Link>
        </p>
      </header>
      <div className="grid gap-0.5 overflow-hidden border-line md:rounded-md md:border">
        <Gallery media={post.media} name={post.user.name} />
        {post.workout && <WorkoutTile workout={post.workout} />}
        {tile && <Words post={post} className="aspect-[5/4]" />}
      </div>
      <footer className="flex items-center gap-3 pt-1.5 max-md:px-3">
        <RespectButton post={post} />
        {!open && (
          <Link to="/p/$id" params={{ id: post.id }} className="flex min-h-11 items-center gap-2 font-bold hover:text-mute">
            <Icon name="comment" />
            <span className="sr-only">{t('post.comments')} </span>
            <span>{post.comments_count}</span>
          </Link>
        )}
      </footer>
      {post.body && !tile && (
        <p className="max-w-[60ch] pt-1 leading-relaxed whitespace-pre-line break-words max-md:px-3">
          <b className="font-bold">{post.user.username}</b> {post.body}
        </p>
      )}
    </article>
  )
}
