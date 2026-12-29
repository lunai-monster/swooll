import { useQuery, useSuspenseInfiniteQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { ago, weight } from '~/lib/format'
import { homeQuery, postQuery, profileQuery } from '~/lib/queries'
import { useSession } from '~/lib/session'
import type { Account, Media, Post, Workout, WorkoutSet } from '~/lib/types'
import { pick, volume } from '~/lib/weight'
import { Avatar } from './Avatar'
import { glow } from './Bento'
import { useDays } from './Calendar'
import { CommentForm, CommentList } from './Comments'
import { Composer } from './Composer'
import { Dither } from './Dither'
import { Icon } from './Icon'
import { More } from './More'
import { art, RespectButton } from './Post'
import { Load, PrBadge, SetBars } from './Workout'

function Week({ account }: { account: Account }) {
  const { t, unit, locale } = useSession()
  const { data } = useQuery(profileQuery(account.username))
  const days = useDays(data?.workouts ?? [], 7)
  if (!data || !days) return <div className="panel h-56 max-lg:hidden" />
  const total = days.reduce((sum, day) => sum + day.total, 0)
  const top = Math.max(1, ...days.map((day) => day.total))
  const letter = new Intl.DateTimeFormat(locale, { weekday: 'narrow' })
  const long = new Intl.DateTimeFormat(locale, { weekday: 'long' })
  return (
    <section className="panel p-5 max-lg:hidden">
      <h2 className="font-semibold">{t('calendar.week')}</h2>
      <p className="figure mt-3 text-5xl">
        <Load value={weight(Math.round(total), unit, locale)} />
      </p>
      <ol className="mt-5 grid grid-cols-7">
        {days.map((day) => {
          const label = `${long.format(day.date)}: ${day.count ? weight(Math.round(day.total), unit, locale) : t('calendar.rest')}`
          return (
            <li key={day.key} title={label} aria-label={label} className="grid justify-items-center gap-2">
              <span className="grid size-9 place-items-center">
                <i
                  className={`dot block size-full rounded-full ${day.count ? 'bg-glow' : 'bg-line'}`}
                  style={{ scale: day.count ? 0.4 + 0.6 * Math.sqrt(day.total / top) : 0.22 }}
                />
              </span>
              <span aria-hidden="true" className="text-xs text-mute uppercase">
                {letter.format(day.date)}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function Live({ live, account }: { live: Workout[]; account: Account }) {
  const { t, unit, locale } = useSession()
  return (
    <aside className="grid min-w-0 content-start gap-7 lg:sticky lg:top-24 lg:order-last lg:self-start">
      <Week account={account} />
      <div className="min-w-0">
      <h2 className="mb-3 flex items-center gap-2.5 font-semibold">
        {live.length > 0 && <i className="beat size-2.5 rounded-full bg-white" />}
        {t('home.live')}
      </h2>
      {live.length === 0 && <p className="text-mute">{t('home.nobody')}</p>}
      <ul className="-mx-4 flex gap-2.5 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:grid lg:px-0">
        {live.slice(0, 6).map((workout) => {
          const last = [...workout.sets].sort((a, b) => a.created_at.localeCompare(b.created_at)).at(-1)
          return (
            <li key={workout.id} className="shrink-0 max-lg:w-60">
              <Link
                to="/w/$id"
                params={{ id: workout.id }}
                className="relative isolate flex min-h-40 flex-col justify-between overflow-hidden panel p-4 hover:border-glow"
              >
                <Dither
                  kind="vortex"
                  seed={workout.id}
                  level={(last?.weight_kg ?? 0) / 200}
                  at={[0.84, 0.34]}
                  clear="half bottom"
                  moving
                  nova={last?.is_pr}
                  pulse={workout.sets.length}
                  name={`art-${workout.id}`}
                  className="absolute inset-0 -z-10"
                />
                <span className="flex items-center gap-2.5 font-semibold">
                  <Avatar person={workout.user} className="size-8 text-sm" />
                  <span className="truncate">{workout.user.name}</span>
                </span>{' '}
                <span>
                  <span className="figure block text-4xl">
                    {last ? <Load value={weight(pick(last, unit), unit, locale)} /> : (workout.title ?? t('workout.untitled'))}
                  </span>
                  {last && (
                    <>
                      {' '}
                      <span className="mt-1 block truncate text-sm">
                        × {last.reps}, {last.exercise.name}
                      </span>
                    </>
                  )}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      </div>
    </aside>
  )
}

function Photos({ post, media }: { post: Post; media: Media[] }) {
  const { t } = useSession()
  const many = media.length > 1
  return (
    <div style={art(post)} className={`grid gap-1 overflow-hidden rounded-card ${many ? 'grid-cols-2' : ''}`}>
      {media.map((item, index) => {
        const label = item.alt ?? t('post.media', { name: post.user.name })
        const natural = item.width && item.height ? item.width / item.height : 1
        const wide = many && media.length % 2 === 1 && index === 0
        const shape = {
          aspectRatio: wide ? 2 : many ? 1 : Math.min(1.9, Math.max(0.8, natural)),
        }
        const className = `w-full object-cover ${wide ? 'col-span-2' : ''}`
        return item.kind === 'video' ? (
          <video
            key={item.id}
            src={item.url!}
            poster={item.thumbnail_url ?? undefined}
            controls
            playsInline
            preload="metadata"
            aria-label={label}
            style={shape}
            className={`${className} bg-black`}
          />
        ) : (
          <Link key={item.id} to="/p/$id" params={{ id: post.id }} className={wide ? 'col-span-2' : ''}>
            <img src={item.url!} alt={label} loading="lazy" style={shape} className={className} />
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
    <Link
      to="/w/$id"
      params={{ id: workout.id }}
      className="panel relative isolate block overflow-hidden p-5 hover:border-glow md:p-6"
    >
      <Dither
        kind="vortex"
        seed={workout.id}
        level={(best?.weight_kg ?? 0) / 200}
        at={[0.76, 0.42]}
        clear="half low bottom"
        moving
        nova={best?.is_pr}
        name={`art-${workout.id}`}
        className="absolute inset-0 -z-10"
      />
      <span className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <span className="flex items-center gap-2.5 text-lg font-semibold">
          {best?.exercise.name ?? workout.title ?? t('workout.untitled')}
          {best?.is_pr && <PrBadge />}
        </span>
      </span>
      {best && (
        <>
          <span className="figure mt-4 mb-2 block text-7xl md:text-8xl">
            <Load value={weight(pick(best, unit), unit, locale)} />
          </span>
          <span className="mb-10 block text-sm text-mute">
            {t('workout.lifted')} {weight(volume(workout, unit), unit, locale)}
          </span>
          <SetBars sets={sets.slice(-4)} top={pick(best, unit)} unit={unit} className="h-28" />
        </>
      )}
    </Link>
  )
}

function Body({ text }: { text: string }) {
  const { t } = useSession()
  const [open, setOpen] = useState(false)
  const long = text.length > 420
  const size =
    text.length <= 90
      ? 'text-[1.375rem]/[1.35] md:text-[1.625rem]/[1.35]'
      : text.length <= 220
        ? 'text-xl/[1.45]'
        : 'text-[1.063rem]/[1.6]'
  return (
    <div>
      <p className={`prose whitespace-pre-line ${size} ${long && !open ? 'line-clamp-6' : ''}`}>
        {text}
      </p>
      {long && !open && (
        <button type="button" onClick={() => setOpen(true)} className="mt-1 min-h-11 font-semibold text-glow hover:underline">
          {t('post.expand')}
        </button>
      )}
    </div>
  )
}

function Thread({ id }: { id: string }) {
  const { data } = useQuery(postQuery(id))
  return (
    <div className="grid gap-6 pb-2">
      <CommentForm id={id} />
      {data && <CommentList comments={data.comments} />}
    </div>
  )
}

function Entry({ post }: { post: Post }) {
  const { t, locale } = useSession()
  const [open, setOpen] = useState(false)
  const media = post.media.filter((item) => item.url)
  return (
    <article onPointerMove={glow} className="panel lit reveal grid gap-4 p-4 md:p-6">
      <header className="flex items-center gap-3">
        <Avatar person={post.user} className="size-11 text-base" />
        <div className="min-w-0 leading-tight">
          <Link to="/@{$username}" params={{ username: post.user.username }} className="block truncate font-semibold hover:underline">
            {post.user.name}
          </Link>
          <span className="flex gap-1.5 text-sm text-mute">
            <span className="truncate">@{post.user.username}</span>
            <Link to="/p/$id" params={{ id: post.id }} className="shrink-0 hover:underline">
              <time dateTime={post.created_at} suppressHydrationWarning>
                {ago(post.created_at, locale)}
              </time>
            </Link>
          </span>
        </div>
      </header>
      {post.body && <Body text={post.body} />}
      {media.length > 0 && <Photos post={post} media={media} />}
      {post.workout && <Lifted workout={post.workout} />}
      <div className="-my-2 flex items-center gap-6">
        <RespectButton post={post} />
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className={`flex min-h-11 items-center gap-2 px-1 font-semibold hover:text-glow ${open ? 'text-glow' : ''}`}
        >
          <Icon name="comment" />
          <span className="sr-only">{t('post.comments')} </span>
          <span>{post.comments_count}</span>
        </button>
      </div>
      {open && <Thread id={post.id} />}
    </article>
  )
}

function Fresh({ posts }: { posts: Post[] }) {
  const { t } = useSession()
  const newest = posts[0]?.id
  const [seen, setSeen] = useState(newest)
  useEffect(() => {
    const check = () => {
      if (window.scrollY < 300) setSeen(newest)
    }
    check()
    window.addEventListener('scroll', check, { passive: true })
    return () => window.removeEventListener('scroll', check)
  }, [newest])
  const count = posts.findIndex((post) => post.id === seen)
  if (count <= 0) return null
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className="btn btn-main land fixed top-20 left-1/2 z-20 -translate-x-1/2"
    >
      <Icon name="up" className="size-5" />
      {t('feed.fresh', { count })}
    </button>
  )
}

export function ListFeed({ account }: { account: Account }) {
  const { t } = useSession()
  const home = useSuspenseInfiniteQuery(homeQuery(false))
  const { posts, live, suggested } = home.data
  return (
    <div className="list mx-auto grid w-full max-w-[68rem] grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-7 px-4 pt-22 pb-12 md:px-8 lg:grid-cols-[minmax(0,1fr)_19rem] lg:pt-24">
      <h1 className="sr-only">{t('nav.start')}</h1>
      <Fresh posts={posts} />
      <Live live={live} account={account} />
      <div className="grid min-w-0 content-start gap-4">
        <div className="panel flex gap-3 p-4 md:p-6">
          <Avatar person={account} className="size-11 text-base max-sm:hidden" />
          <div className="min-w-0 flex-1">
            <Composer compact />
          </div>
        </div>
        {(suggested || posts.length === 0) && (
          <div className="flex flex-wrap items-center justify-between panel gap-4 p-5 md:p-6">
            <p className="max-w-[34ch] text-xl/snug font-medium">{suggested && posts.length > 0 ? t('home.suggested') : t('home.empty')}</p>
            <Link to="/explore" className="btn btn-white">
              {t('nav.explore')}
            </Link>
          </div>
        )}
        {posts.map((post) => (
          <Entry key={post.id} post={post} />
        ))}
        <More query={home} />
      </div>
    </div>
  )
}
