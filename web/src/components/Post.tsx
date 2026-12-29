import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { ago } from '~/lib/format'
import { useSession } from '~/lib/session'
import type { Media, Post } from '~/lib/types'
import { useAction } from '~/lib/useAction'
import { deletePost, setRespect } from '~/server/functions'
import { Avatar } from './Avatar'
import { Dither } from './Dither'
import { Icon } from './Icon'
import { WorkoutTile } from './Workout'

const art = (post: Post) => ({ viewTransitionName: `post-${post.id}` })

function Gallery({ media, name, open }: { media: Media[]; name: string; open: boolean }) {
  const { t } = useSession()
  const ready = media.filter((item) => item.url)
  if (ready.length === 0) return null
  return (
    <div className={`grid gap-0.5 overflow-hidden ${ready.length > 1 ? 'grid-cols-2' : ''}`}>
      {ready.map((item) => {
        const label = item.alt ?? t('post.media', { name })
        const shape = ready.length > 1 || !open ? 'aspect-square' : 'max-h-[80dvh]'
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
      className={`flex min-h-11 items-center gap-2 pr-2 font-semibold transition active:scale-95 ${active ? 'text-glow' : 'hover:text-glow'}`}
    >
      <span aria-hidden="true" className={`text-2xl transition ${active ? '' : 'grayscale'}`}>
        ✊
      </span>
      <span className="sr-only">{t('post.respect')} </span>
      <span>{count}</span>
    </button>
  )
}

function DeleteButton({ post }: { post: Post }) {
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

const short = (post: Post) => !post.workout && !post.media.some((item) => item.url) && (post.body?.length ?? 0) <= 160

function Words({ post, className }: { post: Post; className: string }) {
  return (
    <div style={art(post)} className={`@container relative isolate flex flex-col justify-end overflow-hidden rounded-card ${className}`}>
      <Dither seed={post.id} level={0.45} clear="bottom" className="absolute inset-0 -z-10" />
      <p className="line-clamp-6 p-[6cqw] text-[max(0.85rem,8.500cqw)] leading-[1.02] font-medium tracking-[-0.045em] break-words">
        {post.body}
      </p>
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
        <Words post={post} className="aspect-square" />
      )}
    </Link>
  )
}

export function PostCard({ post, open = false }: { post: Post; open?: boolean }) {
  const { t, locale, account } = useSession()
  const tile = short(post)
  return (
    <article className="flex flex-col gap-3">
      <div className="grid gap-1 overflow-hidden rounded-card">
        {post.media.some((item) => item.url) && (
          <div style={art(post)}>
            <Gallery media={post.media} name={post.user.name} open={open} />
          </div>
        )}
        {post.workout && <WorkoutTile workout={post.workout} />}
        {tile && <Words post={post} className="aspect-square" />}
      </div>
      <header className="flex items-center gap-3">
        <Avatar person={post.user} className="size-10 text-base" />
        <div className="min-w-0 flex-1 leading-tight">
          <Link to="/@{$username}" params={{ username: post.user.username }} className="block truncate font-semibold hover:underline">
            {post.user.name}
          </Link>
          <Link to="/p/$id" params={{ id: post.id }} className="text-sm text-mute hover:underline">
            <time dateTime={post.created_at} suppressHydrationWarning>
              {ago(post.created_at, locale)}
            </time>
          </Link>
        </div>
        <RespectButton post={post} />
        {!open && (
          <Link to="/p/$id" params={{ id: post.id }} className="flex min-h-11 items-center gap-1.5 font-semibold hover:text-glow">
            <Icon name="comment" />
            <span className="sr-only">{t('post.comments')} </span>
            <span>{post.comments_count}</span>
          </Link>
        )}
      </header>
      {post.body && !tile && (
        <p className={`max-w-[60ch] leading-relaxed whitespace-pre-line break-words ${open ? 'text-lg' : 'line-clamp-4'}`}>{post.body}</p>
      )}
      {open && account?.id === post.user.id && <DeleteButton post={post} />}
    </article>
  )
}
