import { useSuspenseInfiniteQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { weight } from '~/lib/format'
import { homeQuery } from '~/lib/queries'
import { useSession } from '~/lib/session'
import type { Media, Post, Workout, WorkoutSet } from '~/lib/types'
import { useOneByOne } from '~/lib/useOneByOne'
import { pick, volume } from '~/lib/weight'
import { Avatar } from './Avatar'
import { Dither } from './Dither'
import { More } from './More'
import { Byline, darkTone } from './Post'
import { Load, SetBars } from './Workout'

const NUMBER = 'figure block text-score'

function Slide({ children, className = '', morph }: { children: ReactNode; className?: string; morph?: string }) {
  return (
    <li
      data-morph={morph}
      className={`relative isolate flex h-[calc(100dvh-3.5rem)] snap-start snap-always flex-col overflow-hidden px-4 pt-20 pb-5 md:h-dvh md:px-8 md:pb-8 ${className}`}
    >
      {children}
    </li>
  )
}

function LiveSlide({ workout }: { workout: Workout }) {
  const { t, unit, locale } = useSession()
  const last = [...workout.sets].sort((a, b) => a.created_at.localeCompare(b.created_at)).at(-1)
  return (
    <Slide morph={`workout-${workout.id}`}>
      <Dither
        kind="vortex"
        seed={workout.id}
        level={(last?.weight_kg ?? 0) / 200}
        at={[0.76, 0.4]}
        clear="half top"
        moving
        nova={last?.is_pr}
        pulse={workout.sets.length}
        className="absolute inset-0 -z-10"
      />
      <h2 className="flex items-center gap-2.5 text-lg font-semibold">
        <i className="beat size-2.5 rounded-full bg-white" />
        {t('home.live')}
      </h2>
      <div className="grid flex-1 content-end gap-5 lg:grid-cols-2 lg:items-end lg:gap-8">
      <Link to="/w/$id" params={{ id: workout.id }} className="flex flex-col">
        <span className="flex items-center gap-3 font-semibold">
          <Avatar person={workout.user} className="size-12 text-lg" />
          {workout.user.name}
        </span>{' '}
        <span className={`${NUMBER} mt-4`}>
          {last ? <Load value={weight(pick(last, unit), unit, locale)} /> : (workout.title ?? t('workout.untitled'))}
        </span>
        {last && (
          <>
            {' '}
            <span className="mt-3 text-xl">
              × {last.reps}, {last.exercise.name}
            </span>
          </>
        )}
      </Link>
      <Bars workout={workout} />
      </div>
    </Slide>
  )
}

function size(length: number) {
  if (length <= 45) return 'text-[clamp(3.250rem,min(11vw,19dvh),13rem)] leading-[1.02] tracking-[-0.035em]'
  if (length <= 90) return 'text-[clamp(2.625rem,min(8vw,14.500dvh),9.500rem)] leading-[1.05] tracking-[-0.035em]'
  if (length <= 160) return 'text-[clamp(2.125rem,min(6vw,10.500dvh),7rem)] leading-[1.1] tracking-[-0.03em]'
  if (length <= 400) return 'text-[clamp(1.375rem,min(3.400vw,6dvh),3.750rem)] leading-[1.25] tracking-[-0.02em]'
  return 'text-[clamp(1.125rem,min(2.200vw,4dvh),2.250rem)] leading-[1.4] tracking-[-0.01em]'
}

function Bars({ workout }: { workout: Workout }) {
  const { unit } = useSession()
  const sets = [...workout.sets].sort((a, b) => a.created_at.localeCompare(b.created_at))
  const lead = workout.live
    ? sets.at(-1)
    : sets.reduce<WorkoutSet | undefined>((top, set) => (top && top.weight_kg >= set.weight_kg ? top : set), undefined)
  const same = sets.filter((set) => set.exercise.id === lead?.exercise.id).slice(-4)
  if (same.length === 0) return null
  return (
    <SetBars sets={same} top={Math.max(...same.map((set) => pick(set, unit)))} unit={unit} className="h-24 md:h-[min(38dvh,24rem)]" />
  )
}

function TextSlide({ post }: { post: Post }) {
  const body = post.body ?? ''
  return (
    <Slide morph={`post-${post.id}`} className={darkTone(post.id)}>
      <Link to="/p/$id" params={{ id: post.id }} className="flex min-h-0 flex-1 items-center py-6">
        <p
          className={`line-clamp-[12] pb-[0.1em] font-semibold text-pretty whitespace-pre-line [overflow-wrap:anywhere] ${size(body.length)} ${body.length > 160 ? 'max-w-[40em]' : ''}`}
        >
          {body.length <= 160
            ? body.split(/(\s+)/).map((word, index) =>
                word.trim() ? (
                  <span key={index} className="word" style={{ ['--i' as string]: index }}>
                    {word}
                  </span>
                ) : (
                  word
                ),
              )
            : body}
        </p>
      </Link>
      <Byline post={post} />
    </Slide>
  )
}

function Photos({ post, media }: { post: Post; media: Media[] }) {
  const { t } = useSession()
  return (
    <div data-morph={`post-${post.id}`} className="flex size-full snap-x snap-mandatory gap-2 overflow-x-auto rounded-card [scrollbar-width:none]">
      {media.map((item) => {
        const label = item.alt ?? t('post.media', { name: post.user.name })
        const shape = `h-full shrink-0 snap-start rounded-card object-cover ${media.length > 1 ? 'w-[92%]' : 'w-full'}`
        return item.kind === 'video' ? (
          <video
            key={item.id}
            src={item.url!}
            poster={item.thumbnail_url ?? undefined}
            controls
            playsInline
            preload="metadata"
            aria-label={label}
            className={`${shape} bg-black`}
          />
        ) : (
          <Link key={item.id} to="/p/$id" params={{ id: post.id }} className="contents">
            <img src={item.url!} alt={label} className={shape} />
          </Link>
        )
      })}
    </div>
  )
}

function Lift({ workout, className }: { workout: Workout; className: string }) {
  const { t, unit, locale } = useSession()
  const best = workout.sets.reduce<WorkoutSet | undefined>(
    (top, set) => (top && top.weight_kg >= set.weight_kg ? top : set),
    undefined,
  )
  return (
    <Link to="/w/$id" params={{ id: workout.id }} className="block">
      <span className="block text-xl font-medium">{best?.exercise.name ?? workout.title ?? t('workout.untitled')}</span>
      <span className={className}>
        <Load value={weight(best ? pick(best, unit) : volume(workout, unit), unit, locale)} />
      </span>
    </Link>
  )
}

function MediaSlide({ post, media }: { post: Post; media: Media[] }) {
  return (
    <Slide className="gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)] lg:grid-rows-[minmax(0,1fr)_auto] lg:gap-x-8">
      <div className="min-h-0 flex-1 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <Photos post={post} media={media} />
      </div>
      <div className="grid gap-6 lg:col-start-1 lg:row-start-1 lg:self-end">
        {post.workout && <Lift workout={post.workout} className="figure block text-6xl lg:text-7xl" />}
        {post.body && (
          <Link to="/p/$id" params={{ id: post.id }}>
            <p className="line-clamp-3 pb-[0.1em] prose text-xl/snug lg:line-clamp-6 lg:text-[clamp(1.750rem,3.300vw,4rem)]/[1.1] lg:font-semibold lg:tracking-[-0.03em]">
              {post.body}
            </p>
          </Link>
        )}
      </div>
      <Byline post={post} />
    </Slide>
  )
}

function WorkoutSlide({ post, workout }: { post: Post; workout: Workout }) {
  const heaviest = Math.max(0, ...workout.sets.map((set) => set.weight_kg))
  return (
    <Slide morph={`workout-${workout.id}`}>
      <Dither
        kind="vortex"
        seed={workout.id}
        level={heaviest / 200}
        moving
        nova={workout.sets.some((set) => set.is_pr && set.weight_kg === heaviest)}
        at={[0.76, 0.36]}
        clear="half top bottom"
        className="absolute inset-0 -z-10"
      />
      <div className="grid flex-1 content-end gap-5 pb-6 lg:grid-cols-2 lg:items-end lg:gap-8">
        <div className="grid gap-5">
        <Lift workout={workout} className={`${NUMBER} mt-3`} />
        {post.body && (
          <Link to="/p/$id" params={{ id: post.id }}>
            <p className="line-clamp-3 max-w-[26em] prose text-xl/snug md:text-3xl/snug">
              {post.body}
            </p>
          </Link>
        )}
        </div>
        <Bars workout={workout} />
      </div>
      <Byline post={post} />
    </Slide>
  )
}

function PostSlide({ post }: { post: Post }) {
  const media = post.media.filter((item) => item.url)
  if (media.length > 0) return <MediaSlide post={post} media={media} />
  if (post.workout) return <WorkoutSlide post={post} workout={post.workout} />
  return <TextSlide post={post} />
}

export function StageFeed() {
  const { t } = useSession()
  const home = useSuspenseInfiniteQuery(homeQuery(false))
  const { data } = home
  const { posts, live, suggested } = data
  const list = useOneByOne<HTMLUListElement>()
  const shown = Math.ceil(posts.length / 2)
  return (
    <>
      <h1 className="sr-only">{t('nav.start')}</h1>
      <ul ref={list} data-feed="stage" className="feed">
        {posts.length === 0 || suggested ? (
          <Slide className="justify-end gap-8">
            <p className="max-w-[16em] display text-section">
              {suggested && posts.length > 0 ? t('home.suggested') : t('home.empty')}
            </p>
            <Link to="/explore" className="btn btn-white min-h-13 self-start px-7 text-lg">
              {t('nav.explore')}
            </Link>
          </Slide>
        ) : null}
        {posts.flatMap((post, index) => {
          const training = index % 2 === 0 ? live[index / 2] : undefined
          return [
            training && <LiveSlide key={training.id} workout={training} />,
            <PostSlide key={post.id} post={post} />,
          ]
        })}
        {live.slice(shown).map((workout) => (
          <LiveSlide key={workout.id} workout={workout} />
        ))}
      </ul>
      <More query={home} />
    </>
  )
}
