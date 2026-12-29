import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { ago } from '~/lib/format'
import { useSession } from '~/lib/session'
import type { Post } from '~/lib/types'
import { useAction } from '~/lib/useAction'
import { deletePost, setRespect } from '~/server/functions'
import { Avatar } from './Avatar'
import { hash } from './Dither'
import { Fist, Icon } from './Icon'
import { WorkoutTile } from './Workout'

export const art = (post: Post) => ({ viewTransitionName: `post-${post.id}` })

export const ACTION = 'flex h-11 items-center gap-2 rounded-xl px-3.5 font-semibold tabular-nums transition active:scale-95'

const SPARKS = Array.from({ length: 16 }, (_, index) => {
  const angle = (index / 16) * Math.PI * 2
  const reach = 26 + (index % 4) * 9
  return [Math.round(Math.cos(angle) * reach), Math.round(Math.sin(angle) * reach)] as const
})

export function RespectButton({ post }: { post: Post }) {
  const { account, t } = useSession()
  const client = useQueryClient()
  const navigate = useNavigate()
  const [burst, setBurst] = useState(0)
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
      onClick={() => {
        if (!account) return navigate({ to: '/login' })
        if (!post.respected_by_me) setBurst((count) => count + 1)
        respect.mutate(!post.respected_by_me)
      }}
      className={`relative ${ACTION} ${active ? 'bg-page text-glow' : 'bg-current/10 hover:bg-current/20'}`}
    >
      <Fist filled={active} />
      {burst > 0 &&
        SPARKS.map(([dx, dy], index) => (
          <i
            key={`${burst}-${index}`}
            className={`spark absolute top-1/2 left-6 size-1.5 ${index % 3 ? 'bg-glow' : 'bg-white'}`}
            style={{ ['--dx' as string]: `${dx}px`, ['--dy' as string]: `${dy}px` }}
          />
        ))}
      <span className="sr-only">{t('post.respect')} </span>
      <span>{count}</span>
    </button>
  )
}

export function DeleteButton({ post }: { post: Post }) {
  const { t, account } = useSession()
  const client = useQueryClient()
  const navigate = useNavigate()
  const [sure, setSure] = useState(false)
  const remove = useAction(
    () => deletePost({ data: post.id }),
    async () => {
      await navigate({ to: '/@{$username}', params: { username: account!.username } })
      await Promise.all([
        client.invalidateQueries({ queryKey: ['home'] }),
        client.invalidateQueries({ queryKey: ['profile'] }),
      ])
    },
  )
  return (
    <button
      type="button"
      disabled={remove.pending}
      onClick={() => (sure ? remove.run() : setSure(true))}
      onBlur={() => setSure(false)}
      className={`btn self-start ${sure ? 'bg-danger text-page' : 'btn-soft'}`}
    >
      {sure ? t('post.deleteSure') : t('post.delete')}
    </button>
  )
}

export const tone = (seed: string) => ['tone-volt', 'tone-ice', 'tone-glow'][hash(seed) % 3]!
export const darkTone = (seed: string) => (hash(seed) % 2 ? 'tone-volt' : 'tone-night')

export function Words({ text, className, by }: { text: string; className: string; by?: string }) {
  const size =
    text.length <= 18
      ? 'text-[max(1.050rem,16cqw)] leading-[1.02]'
      : text.length <= 45
      ? 'text-[max(1.050rem,14cqw)] leading-[1.06]'
      : text.length <= 100
        ? 'text-[max(1rem,10cqw)] leading-[1.1]'
        : 'text-[max(0.95rem,7.600cqw)] leading-[1.18]'
  return (
    <div className={`@container flex flex-col justify-between overflow-hidden rounded-card ${className}`}>
      <p className={`line-clamp-7 m-[7cqw] pb-[0.1em] font-semibold text-pretty break-words tracking-[-0.03em] ${size}`}>{text}</p>
      {by && <p className="mx-[7cqw] mb-[6cqw] truncate text-[max(0.8rem,4.500cqw)] font-medium">{by}</p>}
    </div>
  )
}

function PostWords({ post }: { post: Post }) {
  return (
    <div style={art(post)}>
      <Words text={post.body ?? ''} by={post.user.name} className={`aspect-square ${tone(post.id)}`} />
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
        <img style={art(post)} src={image} alt={label} className="aspect-square w-full rounded-card object-cover" />
      ) : cover ? (
        <video src={cover.url!} preload="metadata" muted playsInline aria-label={label} className="aspect-square w-full rounded-card bg-black object-cover" />
      ) : (
        <PostWords post={post} />
      )}
    </Link>
  )
}

export function Byline({ post, open = false }: { post: Post; open?: boolean }) {
  const { t, locale } = useSession()
  return (
    <header className="flex items-center gap-2">
      <Avatar person={post.user} className="size-10 text-base ring-1 ring-white/35" />
      <div className="ml-1 min-w-0 flex-1 leading-tight">
        <Link to="/@{$username}" params={{ username: post.user.username }} className="block truncate font-semibold hover:underline">
          {post.user.name}
        </Link>
        <Link to="/p/$id" params={{ id: post.id }} className="text-sm opacity-75 hover:underline">
          <time dateTime={post.created_at} suppressHydrationWarning>
            {ago(post.created_at, locale)}
          </time>
        </Link>
      </div>
      <RespectButton post={post} />
      {!open && (
        <Link to="/p/$id" params={{ id: post.id }} className={`${ACTION} bg-current/10 hover:bg-current/20`}>
          <Icon name="comment" />
          <span className="sr-only">{t('post.comments')} </span>
          <span>{post.comments_count}</span>
        </Link>
      )}
    </header>
  )
}
