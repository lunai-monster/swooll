import { createFileRoute, Link } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { Dither } from '~/components/Dither'
import { Bento } from '~/components/Bento'
import { LineFeed } from '~/components/LineFeed'
import { ListFeed } from '~/components/ListFeed'
import { StageFeed } from '~/components/StageFeed'
import { Story } from '~/components/Story'
import { Words } from '~/components/Post'
import { LiveBadge, Load } from '~/components/Workout'
import { weight } from '~/lib/format'
import { translator } from '~/lib/locale'
import { homeQuery } from '~/lib/queries'
import { seo } from '~/lib/seo'
import { useSession } from '~/lib/session'
import { pick } from '~/lib/weight'

export const Route = createFileRoute('/')({
  loader: async ({ context: { queryClient, session } }) => {
    if (!session.account) return
    await queryClient.ensureInfiniteQueryData(homeQuery(false))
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
    <section className="relative w-full max-w-88 panel p-5">
      <header className="flex items-start justify-between gap-3">
        <h2 className="leading-tight font-semibold">
          {t('live.squat')}
          <span className="mt-1 block text-sm font-normal text-mute">{t('live.example')}</span>
        </h2>
        <LiveBadge />
      </header>
      <p className="figure mt-6 text-8xl"><Load value={weight(pick(last, unit), unit, locale)} /></p>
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
    <section className="relative isolate flex min-h-120 flex-col justify-between overflow-hidden panel p-6 md:p-8 lg:col-span-5">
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
  { text: 'tour.one', color: 'tone-volt' },
  { text: 'tour.two', color: 'tone-ice' },
  { text: 'tour.three', color: 'tone-night' },
] as const

function Tour() {
  const { t, unit, locale } = useSession()
  const last = EXAMPLE.at(-1)!
  return (
    <section className="px-4 pt-16 pb-12 md:px-8 md:pt-28">
      <h2 className="mb-5 text-lg">{t('tour.samples')}</h2>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {SAMPLES.map(({ text, color }) => (
          <li key={text} className="reveal">
            <Words text={t(text)} className={`aspect-square ${color}`} />
          </li>
        ))}
        <li className="@container relative isolate flex aspect-square flex-col justify-end overflow-hidden rounded-card">
          <Dither kind="vortex" seed="sample" level={0.6} clear="bottom" moving className="absolute inset-0 -z-10" />
          <p className="px-[6cqw] text-[6cqw] font-medium">{t('live.squat')}</p>
          <p className="figure px-[6cqw] pb-[6cqw] text-[20cqw]">
            <Load value={weight(pick(last, unit), unit, locale)} />
          </p>
        </li>
      </ul>
      <h2 className="display mt-24 mb-10 max-w-[12ch] text-hero md:mt-36">{t('tour.title')}</h2>
      <Bento />
    </section>
  )
}

function Welcome() {
  const { t } = useSession()
  return (
    <>
      <section className="relative isolate flex min-h-dvh flex-col justify-end gap-10 overflow-hidden px-4 pt-[42dvh] pb-8 md:px-8 md:pt-24">
        <Dither kind="vortex" seed="hero" level={0.95} at={[0.66, 0.4]} clear="half bottom" moving className="absolute inset-0 -z-10" />
        <div className="grid items-end gap-x-6 gap-y-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div>
            <h1 className="display max-w-[8ch] text-hero">{t('hero.title')}</h1>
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
      <Story sets={EXAMPLE} />
      <div className="grid gap-3 px-4 pt-3 md:px-8 lg:grid-cols-12">
        <Privacy />
        <section className="panel relative isolate flex min-h-120 flex-col justify-between gap-8 overflow-hidden p-6 md:p-8 lg:col-span-7">
          <Dither kind="ridge" seed="gym" level={0.6} clear="top bottom" bright moving className="absolute inset-0 -z-10" />
          <h2 className="display max-w-[12ch] text-section">{t('gym.title')}</h2>
          <p className="max-w-[40ch] text-xl/snug">{t('gym.body')}</p>
        </section>
      </div>
      <Tour />
      <section className="relative isolate flex min-h-dvh flex-col items-start justify-end gap-8 overflow-hidden px-4 pt-[50dvh] pb-24 md:px-8 md:pb-12">
        <Dither
          src="/photos/lifter.webp"
          focus="50% 0%"
          clear="left bottom top"
          className="absolute top-0 right-0 -z-10 h-[60dvh] w-full md:h-full md:w-[68%]"
        />
        <h2 className="display max-w-[9ch] text-hero">{t('tour.end')}</h2>
        <Link to="/signup" className="btn btn-white min-h-13 px-7 text-lg">
          {t('hero.join')}
        </Link>
      </section>
    </>
  )
}

function Home() {
  const { account, feed } = useSession()
  if (!account) return <Welcome />
  if (feed === 'stage') return <StageFeed />
  return feed === 'line' ? <LineFeed account={account} /> : <ListFeed account={account} />
}
