import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { weight } from '~/lib/format'
import { gymsQuery, profileQuery } from '~/lib/queries'
import { useSession } from '~/lib/session'
import type { Account, Post, Workout } from '~/lib/types'
import { pick } from '~/lib/weight'
import { Avatar } from './Avatar'
import { useDays } from './Calendar'
import { Composer } from './Composer'
import { Dither } from './Dither'
import { Icon } from './Icon'
import { Load } from './Workout'

export function Week({ account }: { account: Account }) {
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

export function Live({ live, tall = false }: { live: Workout[]; tall?: boolean }) {
  const { t, unit, locale } = useSession()
  return (
    <section className={`min-w-0 ${tall ? 'lg:flex lg:flex-1 lg:flex-col' : ''}`}>
      <h2 className="mb-3 flex items-center gap-2.5 font-semibold">
        {live.length > 0 && <i className="beat size-2.5 rounded-full bg-white" />}
        {t('home.live')}
      </h2>
      {live.length === 0 && <p className="text-mute">{t('home.nobody')}</p>}
      <ul className={`-mx-4 flex gap-2.5 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:grid lg:px-0 ${tall ? 'lg:flex-1 lg:auto-rows-fr lg:gap-6' : ''}`}>
        {live.slice(0, tall ? 2 : 6).map((workout) => {
          const last = [...workout.sets].sort((a, b) => a.created_at.localeCompare(b.created_at)).at(-1)
          return (
            <li key={workout.id} className="min-w-0 shrink-0 max-lg:w-60">
              <Link
                to="/w/$id"
                params={{ id: workout.id }}
                data-morph={`workout-${workout.id}`}
                className={`relative isolate flex flex-col justify-between overflow-hidden panel ${tall ? 'min-h-40 p-4 lg:h-full lg:min-h-64 lg:p-6' : 'min-h-40 p-4'}`}
              >
                <Dither
                  kind="vortex"
                  seed={workout.id}
                  level={(last?.weight_kg ?? 0) / 200}
                  at={[0.84, 0.34]}
                  clear={tall ? 'half low bottom' : 'half bottom'}
                  moving
                  nova={last?.is_pr}
                  pulse={workout.sets.length}
                  className="absolute inset-0 -z-10"
                />
                <span className="flex items-center gap-2.5 font-semibold">
                  <Avatar person={workout.user} className="size-8 text-sm" />
                  <span className="truncate">{workout.user.name}</span>
                </span>{' '}
                <span>
                  <span className={`figure block text-4xl ${tall ? 'lg:text-6xl' : ''}`}>
                    {last ? <Load value={weight(pick(last, unit), unit, locale)} /> : (workout.title ?? t('workout.untitled'))}
                  </span>
                  {last && (
                    <>
                      {' '}
                      <span className={`mt-1 block truncate text-sm ${tall ? 'lg:mt-2 lg:text-base' : ''}`}>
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
    </section>
  )
}

export function Gyms() {
  const { t } = useSession()
  const { data } = useQuery(gymsQuery(''))
  const busy = [...(data ?? [])].sort((a, b) => b.active_count - a.active_count).slice(0, 4)
  if (busy.length === 0) return null
  return (
    <section className="max-lg:hidden">
      <h2 className="mb-3 font-semibold">{t('gyms.now')}</h2>
      <ul className="grid gap-2">
        {busy.map((gym) => (
          <li key={gym.id}>
            <Link to="/gyms/$id" params={{ id: gym.id }} className="flex items-center gap-4 rounded-2xl bg-card px-4 py-3 hover:bg-soft">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{gym.name}</span>
                <span className="block truncate text-sm text-mute">{gym.city}</span>
              </span>
              <span className="figure text-3xl" aria-hidden="true">
                {gym.active_count}
              </span>
              <span className="sr-only">
                {gym.active_count} {t('gyms.here', { count: gym.active_count })}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function Fresh({ posts }: { posts: Post[] }) {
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

export function Opening({ account, suggested, empty, narrow = false }: { account: Account; suggested: boolean; empty: boolean; narrow?: boolean }) {
  const { t } = useSession()
  return (
    <>
      <div data-piece className={`panel flex gap-3 p-4 ${narrow ? 'md:p-8' : 'md:px-6'}`}>
        <Avatar person={account} className="size-11 text-base max-sm:hidden" />
        <div className="min-w-0 flex-1">
          <Composer compact narrow={narrow} />
        </div>
      </div>
      {(suggested || empty) && (
        <div data-piece className="panel flex flex-wrap items-center justify-between gap-4 p-5 md:p-6">
          <p className="max-w-[34ch] text-xl/snug font-medium">{empty ? t('home.empty') : t('home.suggested')}</p>
          <Link to="/explore" className="btn btn-white">
            {t('nav.explore')}
          </Link>
        </div>
      )}
    </>
  )
}
