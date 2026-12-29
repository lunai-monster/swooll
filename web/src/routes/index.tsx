import { createFileRoute, Link } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { Dither } from '~/components/Dither'
import { Timeline } from '~/components/Home'
import { LiveBadge, SetRow } from '~/components/Workout'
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

function ExamplePost() {
  const { t, unit, locale } = useSession()
  const [flying, setFlying] = useState<{ id: number; emoji: string }[]>([])
  const next = useRef(0)
  const last = EXAMPLE.at(-1)!
  return (
    <section className="card relative w-full overflow-hidden">
      <header className="flex items-center justify-between gap-3 p-3.5">
        <h2 className="font-bold">
          {t('live.squat')}
          <span className="block text-sm font-medium text-mute">{t('live.example')}</span>
        </h2>
        <LiveBadge />
      </header>
      <div className="relative isolate aspect-square">
        <Dither src="/photos/lifter.webp" focus="40% 0%" className="absolute inset-0 -z-10" />
        <p className="display absolute bottom-0 left-0 bg-card pt-3 pr-5 pl-3.5 text-6xl whitespace-nowrap">
          {weight(pick(last, unit), unit, locale)}
          <span className="ml-3 text-2xl">× {last.reps}</span>
        </p>
      </div>
      <div role="group" aria-label={t('workout.cheer')} className="grid grid-cols-4 gap-2 p-3.5">
        {CHEERS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            aria-label={t('workout.cheerWith', { emoji })}
            onClick={() => {
              const id = next.current++
              setFlying((list) => [...list.slice(-11), { id, emoji }])
            }}
            className="grid h-12 place-items-center rounded-lg bg-soft text-2xl transition hover:bg-line active:scale-90"
          >
            {emoji}
          </button>
        ))}
      </div>
      {flying.map(({ id, emoji }) => (
        <span
          key={id}
          aria-hidden="true"
          className="cheer pointer-events-none absolute bottom-20 text-5xl"
          style={{ left: `${10 + ((id * 23) % 75)}%`, ['--turn' as string]: `${((id * 17) % 40) - 20}deg` }}
        >
          {emoji}
        </span>
      ))}
    </section>
  )
}

function Privacy() {
  const { t } = useSession()
  const [level, setLevel] = useState<(typeof LEVELS)[number]>('followers')
  return (
    <section className="card flex flex-col p-5">
      <h2 className="text-xl font-bold tracking-tight">{t('privacy.title')}</h2>
      <p className="mt-2 mb-6 min-h-12 text-mute" aria-live="polite">
        {t(`privacy.${level}Body`)}
      </p>
      <div className="mt-auto grid grid-cols-3 gap-1 rounded-lg bg-soft p-1">
        {LEVELS.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={level === value}
            onClick={() => setLevel(value)}
            className="min-h-11 truncate rounded-md px-1 text-sm font-bold text-mute aria-pressed:bg-glow aria-pressed:text-page"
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
    <div className="mx-auto w-full max-w-[72rem] px-4 pb-8 md:px-8">
      <div className="grid items-center gap-10 py-8 lg:min-h-[min(52rem,100dvh)] lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-14">
        <div>
          <h1 className="display max-w-[9ch] text-[clamp(3.400rem,7.500vw,6.500rem)]">{t('hero.title')}</h1>
          <p className="mt-6 max-w-[34ch] text-xl/snug text-mute">{t('hero.body')}</p>
          <p className="mt-8 flex flex-wrap gap-3">
            <Link to="/signup" className="btn btn-main min-h-12 px-6">
              {t('hero.join')}
            </Link>
            <Link to="/login" className="btn btn-soft min-h-12 px-6">
              {t('nav.login')}
            </Link>
          </p>
        </div>
        <ExamplePost />
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        <section className="card p-5">
          <h2 className="mb-3 text-xl font-bold tracking-tight">{t('live.title')}</h2>
          <ol>
            {EXAMPLE.map((set, index) => (
              <SetRow key={set.id} set={set} order={index + 1} top={pick(EXAMPLE.at(-1)!, unit)} unit={unit} />
            ))}
          </ol>
        </section>
        <Privacy />
        <section className="card grid grid-cols-[1fr_42%] overflow-hidden">
          <div className="p-5">
            <h2 className="text-xl font-bold tracking-tight">{t('gym.title')}</h2>
            <p className="mt-2 text-mute">{t('gym.body')}</p>
          </div>
          <div className="relative min-h-56">
            <Dither src="/photos/curl.webp" focus="48% 30%" className="absolute inset-0" />
          </div>
        </section>
      </div>
    </div>
  )
}

function Home() {
  const { account } = useSession()
  return account ? <Timeline account={account} /> : <Welcome />
}
