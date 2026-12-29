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
import { art, Byline, tone } from './Post'
import { Load } from './Workout'

const NUMBER = 'led block text-[clamp(5rem,min(17vw,30dvh),16rem)]'

function Slide({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <li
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
    <Slide>
      <Dither
        kind="vortex"
        seed={workout.id}
        level={(last?.weight_kg ?? 0) / 200}
        at={[0.76, 0.4]}
        clear="half top"
        moving
        name={`art-${workout.id}`}
        className="absolute inset-0 -z-10"
      />
      <h2 className="flex items-center gap-2.5 text-lg font-semibold">
        <i className="beat size-2.5 rounded-full bg-white" />
        {t('home.live')}
      </h2>
      <Link to="/w/$id" params={{ id: workout.id }} className="flex flex-1 flex-col justify-end">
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
    </Slide>
  )
}

function size(length: number) {
  if (length <= 70) return 'text-[clamp(3.2rem,min(8.500vw,15dvh),9rem)] leading-[0.94] tracking-[-0.055em]'
  if (length <= 160) return 'text-[clamp(2.4rem,min(6vw,11dvh),6.500rem)] leading-[0.98] tracking-[-0.05em]'
  if (length <= 400) return 'text-[clamp(1.500rem,min(3.200vw,5.500dvh),3.200rem)] leading-[1.12] tracking-[-0.035em]'
  return 'text-[clamp(1.200rem,min(2.200vw,3.600dvh),2.100rem)] leading-[1.25] tracking-[-0.02em]'
}

function TextSlide({ post }: { post: Post }) {
  const body = post.body ?? ''
  return (
    <Slide className={tone(post.id)}>
      <Link to="/p/$id" params={{ id: post.id }} className="flex min-h-0 flex-1 items-center py-6">
        <p
          className={`line-clamp-[12] max-w-[22em] pb-[0.15em] font-medium text-pretty whitespace-pre-line break-words ${size(body.length)} ${body.length <= 160 ? 'lg:max-w-[14em]' : ''}`}
        >
          {body}
        </p>
      </Link>
      <Byline post={post} />
    </Slide>
  )
}

function Photos({ post, media }: { post: Post; media: Media[] }) {
  const { t } = useSession()
  return (
    <div style={art(post)} className="flex size-full snap-x snap-mandatory gap-2 overflow-x-auto rounded-card [scrollbar-width:none]">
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
    <Slide className="gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_min(56vw,calc(100dvh-7rem))] lg:grid-rows-[minmax(0,1fr)_auto] lg:gap-x-12">
      <div className="min-h-0 flex-1 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <Photos post={post} media={media} />
      </div>
      <div className="grid gap-6 lg:col-start-1 lg:row-start-1 lg:self-center">
        {post.workout && <Lift workout={post.workout} className="led block text-6xl lg:text-8xl" />}
        {post.body && (
          <Link to="/p/$id" params={{ id: post.id }}>
            <p className="line-clamp-3 pb-[0.15em] text-2xl/tight font-medium tracking-[-0.04em] text-pretty break-words lg:line-clamp-6 lg:text-[clamp(2.500rem,4.200vw,4.500rem)] lg:leading-[1]">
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
    <Slide>
      <Dither
        kind="vortex"
        seed={workout.id}
        level={heaviest / 200}
        at={[0.76, 0.36]}
        clear="half top bottom"
        name={`art-${workout.id}`}
        className="absolute inset-0 -z-10"
      />
      <div className="flex flex-1 flex-col justify-end gap-5 pb-8">
        <Lift workout={workout} className={`${NUMBER} mt-3`} />
        {post.body && (
          <Link to="/p/$id" params={{ id: post.id }}>
            <p className="line-clamp-3 max-w-[26em] text-2xl/tight font-medium tracking-[-0.035em] text-pretty break-words md:text-4xl/tight">
              {post.body}
            </p>
          </Link>
        )}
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
      <ul ref={list} className="feed">
        {posts.length === 0 || suggested ? (
          <Slide className="justify-end gap-8">
            <p className="max-w-[16em] text-[clamp(2.200rem,min(5vw,9dvh),5rem)] leading-none font-medium tracking-[-0.05em] text-pretty">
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
