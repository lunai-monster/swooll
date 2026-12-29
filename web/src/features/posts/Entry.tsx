import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { Avatar } from '~/components/Avatar'
import { Dither } from '~/components/dither/Dither'
import { Icon } from '~/components/Icon'
import type { Media } from '~/features/media/types'
import { useSession } from '~/features/session/useSession'
import { PrBadge } from '~/features/workouts/Badges'
import { Load } from '~/features/workouts/Load'
import { SetBars } from '~/features/workouts/SetBars'
import type { Workout, WorkoutSet } from '~/features/workouts/types'
import { ago, weight } from '~/lib/format'
import { pick, volume } from '~/lib/weight'
import { ACTION } from './action'
import { CommentForm, CommentList } from './Comments'
import { DeleteButton } from './DeleteButton'
import { postQuery } from './queries'
import { RespectButton } from './RespectButton'
import { tone } from './tones'
import type { Post } from './types'

function Photos({ post, media, open, tall }: { post: Post; media: Media[]; open: boolean; tall: boolean }) {
  const { t } = useSession()
  const many = media.length > 1
  return (
    <div className={`grid gap-0.5 ${many ? 'grid-cols-2' : ''}`}>
      {media.map((item, index) => {
        const label = item.alt ?? t('post.media', { name: post.user.name })
        const natural = item.width && item.height ? item.width / item.height : 1
        const wide = many && media.length % 2 === 1 && index === 0
        const shape = { aspectRatio: wide ? 2 : many ? 1 : tall ? 0.8 : Math.min(1.9, Math.max(0.8, natural)) }
        const span = `${wide ? 'col-span-2' : ''} ${tall ? 'max-h-[70dvh]' : ''}`
        if (item.kind === 'video')
          return (
            <video
              key={item.id}
              src={item.url!}
              poster={item.thumbnail_url ?? undefined}
              controls
              playsInline
              preload="metadata"
              aria-label={label}
              style={shape}
              className={`w-full bg-black object-cover ${span}`}
            />
          )
        const image = <img src={item.url!} alt={label} loading="lazy" style={shape} className={`w-full object-cover ${span}`} />
        return open ? (
          <div key={item.id} className={span}>
            {image}
          </div>
        ) : (
          <Link key={item.id} to="/p/$id" params={{ id: post.id }} className={span}>
            {image}
          </Link>
        )
      })}
    </div>
  )
}

function Lifted({ workout }: { workout: Workout }) {
  const { t, unit, locale } = useSession()
  const best = workout.sets.reduce<WorkoutSet | undefined>(
    (top, set) => (top && top.weight_kg >= set.weight_kg ? top : set),
    undefined,
  )
  const sets = workout.sets
    .filter((set) => set.exercise.id === best?.exercise.id)
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
  return (
    <Link to="/w/$id" params={{ id: workout.id }} data-morph={`workout-${workout.id}`} className="block bg-page">
      <span className="relative isolate flex h-88 flex-col justify-end overflow-hidden px-5 pb-6 @xl:h-104 md:px-7">
        <Dither
          kind="vortex"
          seed={workout.id}
          level={0.3 + (best?.weight_kg ?? 0) / 260}
          at={[0.66, 0.4]}
          clear="bottom"
          moving
          nova={best?.is_pr}
          className="absolute inset-0 -z-10"
        />
        <span className="flex items-center gap-3 text-lg font-semibold">
          {best?.exercise.name ?? workout.title ?? t('workout.untitled')}
          {best?.is_pr && <PrBadge />}
        </span>
        <span className="flex flex-wrap items-end justify-between gap-x-6">
          <span className="figure mt-1 text-8xl @xl:text-9xl">
            <Load value={weight(best ? pick(best, unit) : volume(workout, unit), unit, locale)} />
          </span>
          <span className="pb-2 text-mute max-md:hidden">
            {t('workout.lifted')} {weight(volume(workout, unit), unit, locale)}
          </span>
        </span>
      </span>
      {best && <SetBars flush sets={sets.slice(-4)} top={pick(best, unit)} unit={unit} className="h-32 @xl:h-40" />}
    </Link>
  )
}

function Body({ text, open, alone }: { text: string; open: boolean; alone: boolean }) {
  const { t } = useSession()
  const [whole, setWhole] = useState(open)
  const long = text.length > 420
  const size = !alone
    ? text.length <= 160
      ? 'text-xl/snug font-medium tracking-[-0.015em] md:text-2xl/snug'
      : 'text-[1.063rem]/[1.6]'
    : text.length <= 90
      ? 'text-[2.250rem]/[1.08] font-semibold tracking-[-0.035em] @xl:text-[3.250rem]/[1.05]'
      : text.length <= 220
        ? 'text-[1.625rem]/[1.2] font-semibold tracking-[-0.025em] @xl:text-[2.125rem]/[1.18]'
        : 'text-lg/[1.6]'
  return (
    <div>
      <p className={`text-pretty whitespace-pre-line [overflow-wrap:anywhere] ${size} ${long && !whole ? 'line-clamp-6' : ''}`}>
        {text}
      </p>
      {long && !whole && (
        <button type="button" onClick={() => setWhole(true)} className="mt-1 min-h-11 font-semibold underline underline-offset-4">
          {t('post.expand')}
        </button>
      )}
    </div>
  )
}

function Thread({ id }: { id: string }) {
  const { data } = useQuery(postQuery(id))
  return (
    <div className="grid gap-6 bg-soft p-5 text-ink md:p-7">
      <CommentForm id={id} />
      {data && <CommentList comments={data.comments} />}
    </div>
  )
}

export function Entry({ post, open = false, tall = false }: { post: Post; open?: boolean; tall?: boolean }) {
  const { t, locale, account } = useSession()
  const [talking, setTalking] = useState(false)
  const media = post.media.filter((item) => item.url)
  const body = post.body ?? ''
  const alone = media.length === 0 && !post.workout
  const color = alone && body.length <= 220 ? tone(post.id) : 'tone-night'
  return (
    <article data-morph={`post-${post.id}`} data-hero={open || undefined} className={`@container overflow-hidden rounded-3xl ${color}`}>
      <header className={`flex items-center px-5 py-4 ${tall ? 'gap-4 md:p-8' : 'gap-3 md:px-7 md:py-5'}`}>
        <Avatar person={post.user} className={tall ? 'size-11 text-base md:size-14 md:text-xl' : 'size-11 text-base'} />
        <div className="min-w-0 flex-1 leading-tight">
          <Link to="/@{$username}" params={{ username: post.user.username }} className="block truncate font-semibold hover:underline">
            {post.user.name}
          </Link>
          <span className="block truncate text-sm opacity-70">@{post.user.username}</span>
        </div>
        <Link to="/p/$id" params={{ id: post.id }} className="shrink-0 text-sm opacity-70 hover:underline">
          <time dateTime={post.created_at} suppressHydrationWarning>
            {ago(post.created_at, locale)}
          </time>
        </Link>
      </header>
      {media.length > 0 && <Photos post={post} media={media} open={open} tall={tall} />}
      {post.workout && <Lifted workout={post.workout} />}
      <div className={`grid gap-5 px-5 pb-5 ${tall ? 'md:gap-8 md:px-8 md:pb-8' : 'md:px-7 md:pb-6'} ${alone ? `pt-3 ${tall ? 'md:gap-14 md:pt-6' : 'md:gap-8 md:pt-5'}` : `pt-5 ${tall ? 'md:pt-8' : ''}`}`}>
        {body && <Body text={body} open={open} alone={alone} />}
        <div className="flex items-center gap-2">
          <RespectButton post={post} />
          {!open && (
            <button
              type="button"
              aria-expanded={talking}
              onClick={() => setTalking(!talking)}
              className={`${ACTION} bg-current/10 hover:bg-current/20`}
            >
              <Icon name="comment" />
              <span className="sr-only">{t('post.comments')} </span>
              <span>{post.comments_count}</span>
            </button>
          )}
          {open && account?.id === post.user.id && (
            <div className="ml-auto">
              <DeleteButton post={post} />
            </div>
          )}
        </div>
      </div>
      {talking && <Thread id={post.id} />}
    </article>
  )
}
