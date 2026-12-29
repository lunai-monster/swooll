import { createFileRoute, Link } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { Dither } from '~/components/Dither'
import { Timeline } from '~/components/Home'
import { LiveBadge, Load, SetBars } from '~/components/Workout'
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
const REACH = { public: 0.85, followers: 0.3, private: 0 }

function LiveTag() {
  const { t, unit, locale } = useSession()
  const [flying, setFlying] = useState<{ id: number; emoji: string }[]>([])
  const next = useRef(0)
  const last = EXAMPLE.at(-1)!
  return (
    <section className="relative w-full max-w-88 rounded-card bg-page p-5">
      <header className="flex items-start justify-between gap-3">
        <h2 className="leading-tight font-semibold">
          {t('live.squat')}
          <span className="mt-1 block text-sm font-normal text-mute">{t('live.example')}</span>
        </h2>
        <LiveBadge />
      </header>
      <p className="led mt-6 text-8xl"><Load value={weight(pick(last, unit), unit, locale)} /></p>
      <div role="group" aria-label={t('workout.cheer')} className="mt-6 grid grid-cols-4 gap-2">
        {CHEERS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            aria-label={t('workout.cheerWith', { emoji })}
            onClick={() => {
              const id = next.current++
              setFlying((list) => [...list.slice(-11), { id, emoji }])
            }}
            className="grid h-13 place-items-center rounded-lg bg-volt text-2xl transition hover:bg-glow active:scale-90"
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
    <section className="relative isolate flex min-h-120 flex-col justify-between overflow-hidden rounded-card border border-line p-6 lg:col-span-5">
      <Dither kind="ripple" seed="privacy" level={REACH[level]} at={[0.5, 0.5]} clear="bottom top" moving className="absolute inset-0 -z-10" />
      <h2 className="display max-w-[10ch] text-5xl">{t('privacy.title')}</h2>
      <div>
        <p className="mb-4 min-h-12 max-w-[36ch] text-lg/snug" aria-live="polite">
          {t(`privacy.${level}Body`)}
        </p>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-soft p-1">
          {LEVELS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={level === value}
              onClick={() => setLevel(value)}
              className="min-h-11 truncate rounded-md px-1 font-semibold text-mute aria-pressed:bg-white aria-pressed:text-page"
            >
              {t(`privacy.${value}`)}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

const SAMPLES = [
  { kind: 'rays', text: 'tour.one' },
  { kind: 'ridge', text: 'tour.two' },
  { kind: 'ripple', text: 'tour.three' },
] as const
const FEATURES = ['records', 'plates', 'chat', 'photos'] as const

function Tour() {
  const { t, unit, locale } = useSession()
  const last = EXAMPLE.at(-1)!
  return (
    <section className="px-4 pt-16 pb-12 md:px-8 md:pt-28">
      <h2 className="mb-5 text-lg">{t('tour.samples')}</h2>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {SAMPLES.map(({ kind, text }) => (
          <li key={kind} className="@container relative isolate flex aspect-square flex-col justify-end overflow-hidden rounded-card">
            <Dither kind={kind} seed={text} level={0.5} clear="bottom" moving className="absolute inset-0 -z-10" />
            <p className="p-[6cqw] text-[8cqw] leading-[1.05] font-medium tracking-[-0.04em]">{t(text)}</p>
          </li>
        ))}
        <li className="@container relative isolate flex aspect-square flex-col justify-end overflow-hidden rounded-card">
          <Dither kind="vortex" seed="sample" level={0.6} clear="bottom" moving className="absolute inset-0 -z-10" />
          <p className="px-[6cqw] text-[6cqw] font-medium">{t('live.squat')}</p>
          <p className="led px-[6cqw] pb-[6cqw] text-[24cqw]">
            <Load value={weight(pick(last, unit), unit, locale)} />
          </p>
        </li>
      </ul>
      <h2 className="display mt-20 mb-10 max-w-[12ch] text-[clamp(3.200rem,8.500vw,8.500rem)] md:mt-32">{t('tour.title')}</h2>
      <dl className="divide-y divide-line border-y border-line">
        {FEATURES.map((key) => (
          <div key={key} className="grid items-baseline gap-x-10 gap-y-2 py-7 md:grid-cols-[3fr_2fr]">
            <dt className="text-3xl/tight font-medium tracking-[-0.04em] md:text-5xl">{t(`tour.${key}`)}</dt>
            <dd className="max-w-[44ch] text-lg/snug text-mute">{t(`tour.${key}Body`)}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Welcome() {
  const { t, unit } = useSession()
  return (
    <>
      <section className="relative isolate flex min-h-dvh flex-col justify-end gap-10 overflow-hidden px-4 pt-[42dvh] pb-8 md:px-8 md:pt-24">
        <Dither
          src="/photos/lifter.webp"
          focus="50% 0%"
          clear="left bottom top"
          className="absolute top-0 right-0 -z-10 h-[56dvh] w-full md:h-full md:w-[64%]"
        />
        <div className="grid items-end gap-x-6 gap-y-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div>
            <h1 className="display -ml-[0.05em] max-w-[8ch] text-[clamp(4rem,10vw,10.500rem)]">{t('hero.title')}</h1>
            <div className="mt-8 flex flex-col items-start gap-x-8 gap-y-5 lg:flex-row lg:items-center">
              <Link to="/signup" className="btn btn-white min-h-13 px-7 text-lg">
                {t('hero.join')}
              </Link>
              <p className="max-w-[34ch] text-lg/snug md:max-lg:max-w-[22ch]">{t('hero.body')}</p>
            </div>
          </div>
          <LiveTag />
        </div>
      </section>
      <div className="grid gap-3 px-4 pb-4 md:px-8 md:pb-8 lg:grid-cols-12">
        <section className="flex min-h-120 flex-col justify-between gap-10 rounded-card bg-ice p-6 text-page lg:col-span-7">
          <h2 className="display max-w-[11ch] text-5xl md:text-7xl">{t('live.title')}</h2>
          <SetBars sets={EXAMPLE} top={pick(EXAMPLE.at(-1)!, unit)} unit={unit} className="h-60" />
        </section>
        <Privacy />
        <section className="relative isolate grid min-h-110 overflow-hidden rounded-card bg-volt lg:col-span-12 lg:grid-cols-2">
          <div className="flex flex-col justify-between gap-8 p-6">
            <h2 className="display max-w-[11ch] text-5xl md:text-7xl">{t('gym.title')}</h2>
            <p className="max-w-[40ch] text-xl/snug">{t('gym.body')}</p>
          </div>
          <div className="relative min-h-80">
            <Dither src="/photos/curl.webp" focus="48% 25%" className="absolute inset-0" />
          </div>
        </section>
      </div>
      <Tour />
    </>
  )
}

function Home() {
  const { account } = useSession()
  return account ? <Timeline account={account} /> : <Welcome />
}
