import { createFileRoute, Link } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { Timeline } from '~/components/Home'
import { Dots, LiveBadge } from '~/components/Workout'
import { weight } from '~/lib/format'
import { translator } from '~/lib/locale'
import { homeQuery, profileQuery } from '~/lib/queries'
import { seo } from '~/lib/seo'
import { useSession } from '~/lib/session'
import { pick } from '~/lib/weight'

export const Route = createFileRoute('/')({
  loader: async ({ context: { queryClient, session } }) => {
    if (!session.account) return
    await Promise.all([
      queryClient.ensureQueryData(homeQuery(false)),
      queryClient.ensureQueryData(profileQuery(session.account.username)),
    ])
  },
  head: ({ match }) => {
    const { session } = match.context
    const { t } = translator(session.locale)
    return seo(session, { title: t('meta.title'), description: t('meta.description'), path: '/' })
  },
  component: Home,
})

const EXAMPLE = [
  { id: '1', weight_kg: 60, weight_lb: 135, reps: 10, rpe: null, is_pr: false },
  { id: '2', weight_kg: 90, weight_lb: 200, reps: 8, rpe: null, is_pr: false },
  { id: '3', weight_kg: 120, weight_lb: 265, reps: 5, rpe: null, is_pr: false },
  { id: '4', weight_kg: 140, weight_lb: 310, reps: 3, rpe: null, is_pr: true },
]
const CHEERS = ['💪', '🔥', '👏', '🚀']
const LEVELS = ['public', 'followers', 'private'] as const

function LivePanel() {
  const { t, unit, locale } = useSession()
  const [flying, setFlying] = useState<{ id: number; emoji: string }[]>([])
  const next = useRef(0)
  const last = EXAMPLE.at(-1)!
  return (
    <section className="glass relative w-full p-5 sm:p-6">
      <header className="flex items-start justify-between gap-3">
        <h2 className="text-lg/snug font-semibold">
          {t('live.squat')}
          <span className="block text-base font-medium text-white/80">{t('live.example')}</span>
        </h2>
        <LiveBadge />
      </header>
      <p className="display mt-9 text-7xl font-light whitespace-nowrap">
        {weight(pick(last, unit), unit, locale)}
        <span className="ml-3 text-2xl">× {last.reps}</span>
      </p>
      <p className="mt-8 mb-3 font-semibold">{t('workout.cheer')}</p>
      <div className="grid grid-cols-4 gap-2">
        {CHEERS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            aria-label={t('workout.cheerWith', { emoji })}
            onClick={() => {
              const id = next.current++
              setFlying((list) => [...list.slice(-11), { id, emoji }])
            }}
            className="grid h-13 place-items-center rounded-xl bg-white/15 text-2xl transition hover:bg-white/30 active:scale-90"
          >
            {emoji}
          </button>
        ))}
      </div>
      {flying.map(({ id, emoji }) => (
        <span
          key={id}
          aria-hidden="true"
          className="cheer pointer-events-none absolute bottom-20 text-4xl"
          style={{ left: `${10 + ((id * 23) % 75)}%`, ['--turn' as string]: `${((id * 17) % 40) - 20}deg` }}
        >
          {emoji}
        </span>
      ))}
    </section>
  )
}

function PrivacyCard() {
  const { t } = useSession()
  const [level, setLevel] = useState<(typeof LEVELS)[number]>('followers')
  return (
    <section className="card flex flex-col p-5 sm:p-6">
      <h2 className="text-xl font-semibold tracking-tight">{t('privacy.title')}</h2>
      <p className="mt-1 mb-6 min-h-12 text-mute" aria-live="polite">
        {t(`privacy.${level}Body`)}
      </p>
      <div className="mt-auto grid grid-cols-3 gap-1 rounded-xl bg-soft p-1">
        {LEVELS.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={level === value}
            onClick={() => setLevel(value)}
            className="min-h-11 truncate rounded-lg px-1 text-sm font-semibold text-mute aria-pressed:bg-deep aria-pressed:text-white"
          >
            {t(`privacy.${value}`)}
          </button>
        ))}
      </div>
    </section>
  )
}

function Welcome() {
  const { t, unit } = useSession()
  return (
    <div className="flex flex-1 flex-col justify-between gap-10">
      <div className="grid items-center gap-10 pt-6 text-white lg:grid-cols-[minmax(0,1fr)_22rem] lg:pt-10">
        <div className="px-1">
          <h1 className="display max-w-[9ch] text-[clamp(3.6rem,8.4vw,7.5rem)]">{t('hero.title')}</h1>
          <p className="mt-5 max-w-[34ch] text-xl/snug">{t('hero.body')}</p>
          <Link to="/signup" className="btn btn-white mt-7 min-h-12 px-6">
            {t('hero.join')}
          </Link>
        </div>
        <LivePanel />
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        <section className="card p-5 sm:p-6">
          <h2 className="mb-5 text-xl font-semibold tracking-tight">{t('live.title')}</h2>
          <Dots sets={EXAMPLE} unit={unit} className="h-24" />
        </section>
        <PrivacyCard />
        <section className="card grid grid-cols-[1fr_38%] overflow-hidden">
          <div className="p-5 sm:p-6">
            <h2 className="text-xl font-semibold tracking-tight">{t('gym.title')}</h2>
            <p className="mt-2 text-mute">{t('gym.body')}</p>
          </div>
          <img
            src="/photos/dumbbells.webp"
            alt={t('hero.photoLive')}
            width={1000}
            height={913}
            className="h-full min-h-48 w-full object-cover object-[48%_30%]"
          />
        </section>
      </div>
    </div>
  )
}

function Home() {
  const { account } = useSession()
  return account ? <Timeline account={account} /> : <Welcome />
}
