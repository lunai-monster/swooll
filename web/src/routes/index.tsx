import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Barbell } from '~/components/Barbell'
import { LiveBadge, LoadedBar, SetRow } from '~/components/Workout'
import { number, weight } from '~/lib/format'
import { translator } from '~/lib/locale'
import { seo } from '~/lib/seo'
import { useSession } from '~/lib/session'
import { pick, plateColor, rack, type Unit } from '~/lib/weight'

export const Route = createFileRoute('/')({
  head: ({ match }) => {
    const { session } = match.context
    const { t } = translator(session.locale)
    return seo(session, { title: t('meta.title'), description: t('meta.description'), path: '/' })
  },
  component: Home,
})

const LIMIT = 7
const START: Record<Unit, number[]> = { kg: [25, 20, 10], lb: [45, 35, 10] }

function LoadableBar() {
  const { t, locale, unit: preferred } = useSession()
  const [unit, setUnit] = useState<Unit>(preferred)
  const [plates, setPlates] = useState(START[preferred])
  const { bar, plates: available } = rack(unit)
  const total = bar + 2 * plates.reduce((sum, plate) => sum + plate, 0)
  const full = plates.length >= LIMIT

  const change = (value: Unit) => {
    setUnit(value)
    setPlates(START[value])
  }

  return (
    <div>
      <Barbell size="hero" plates={plates} unit={unit} label={weight(total, unit, locale)}>
        <output className="display tabular px-[0.12em] text-[clamp(3.75rem,13.5vw,11.5rem)] leading-none whitespace-nowrap">
          {number(total, locale)}
          <span className="ml-[0.15em] text-[0.32em] text-mute">{unit}</span>
        </output>
      </Barbell>
      <div className="wrap mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-4">
        <fieldset className="flex flex-wrap items-center justify-center gap-2.5">
          <legend className="sr-only">{t('hero.load')}</legend>
          {available
            .filter((plate) => plate >= 2.5)
            .map((plate) => (
              <button
                key={plate}
                type="button"
                disabled={full}
                title={full ? t('hero.full') : undefined}
                aria-label={t('hero.add', { plate: number(plate, locale), unit })}
                onClick={() => setPlates([...plates, plate].sort((a, b) => b - a))}
                className="display tabular grid size-12 place-items-center rounded-full border-[5px] bg-floor leading-none transition-transform hover:-translate-y-1 disabled:opacity-40 disabled:hover:translate-y-0"
                style={{ borderColor: plateColor(plate, unit) }}
              >
                {number(plate, locale)}
              </button>
            ))}
        </fieldset>
        <div className="flex items-center gap-2">
          <button type="button" className="btn btn-line min-h-11 px-4" disabled={!plates.length} onClick={() => setPlates([])}>
            {t('hero.clear')}
          </button>
          {(['kg', 'lb'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={unit === value}
              onClick={() => change(value)}
              className="btn min-h-11 px-3 text-mute aria-pressed:bg-rack aria-pressed:text-chalk"
            >
              {value}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

const EXAMPLE = [
  { id: '1', weight_kg: 60, weight_lb: 135, reps: 10, rpe: null, is_pr: false },
  { id: '2', weight_kg: 90, weight_lb: 200, reps: 8, rpe: null, is_pr: false },
  { id: '3', weight_kg: 120, weight_lb: 265, reps: 5, rpe: null, is_pr: false },
  { id: '4', weight_kg: 140, weight_lb: 310, reps: 3, rpe: null, is_pr: true },
]

function LiveExample() {
  const { t, unit, locale } = useSession()
  const [shown, setShown] = useState(EXAMPLE.length)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(() => setShown((count) => (count % EXAMPLE.length) + 1), 2600)
    return () => clearInterval(timer)
  }, [])
  const sets = EXAMPLE.slice(0, shown)
  const current = pick(sets.at(-1)!, unit)
  return (
    <figure className="rounded-xl bg-floor p-6 sm:p-9">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-mute">{t('live.example')}</p>
          <p className="mt-1 text-2xl font-bold">{t('live.exampleTitle')}</p>
        </div>
        <LiveBadge />
      </div>
      <p className="display tabular mt-6 text-center text-7xl sm:text-8xl">{weight(current, unit, locale)}</p>
      <div className="mt-2">
        <LoadedBar total={current} unit={unit} />
      </div>
      <p className="mt-8 font-bold">{t('live.squat')}</p>
      <ol className="min-h-54 divide-y divide-edge">
        {sets.map((set, index) => (
          <SetRow key={set.id} set={set} order={index + 1} top={pick(EXAMPLE.at(-1)!, unit)} unit={unit} />
        ))}
      </ol>
    </figure>
  )
}

function Home() {
  const { account, t } = useSession()
  const action = account ? (
    <Link to="/@{$username}" params={{ username: account.username }} className="btn btn-main">
      {t('nav.profile')}
    </Link>
  ) : (
    <Link to="/signup" className="btn btn-main">
      {t('hero.join')}
    </Link>
  )
  return (
    <>
      <section className="knurl overflow-clip pt-6 pb-14 sm:pt-6 lg:pb-16">
        <div className="wrap grid items-end gap-6 pb-8 lg:grid-cols-[1fr_20rem] lg:gap-10">
          <h1 className="display max-w-[14ch] text-[clamp(3.25rem,8.2vw,7.25rem)] leading-[1.16]">{t('hero.title')}</h1>
          <div className="grid justify-items-start gap-6 lg:pb-5">
            <p className="max-w-[42ch] text-lg text-mute">{t('hero.body')}</p>
            {action}
          </div>
        </div>
        <LoadableBar />
      </section>

      <section className="wrap grid items-center gap-10 py-16 lg:grid-cols-[5fr_6fr] lg:gap-20 lg:py-20">
        <div>
          <h2 className="display text-5xl sm:text-7xl">{t('live.title')}</h2>
          <p className="mt-6 max-w-[48ch] text-lg text-mute">{t('live.body')}</p>
        </div>
        <LiveExample />
      </section>

      <section className="wrap grid gap-5 pb-20 lg:grid-cols-[7fr_5fr] lg:pb-28">
        <div className="rounded-xl bg-floor p-6 sm:p-10">
          <h2 className="display text-4xl sm:text-6xl">{t('privacy.title')}</h2>
          <dl className="mt-6 divide-y divide-edge">
            {(['public', 'followers', 'private'] as const).map((level, index) => (
              <div key={level} className="grid gap-x-4 gap-y-1 py-5 sm:grid-cols-[10rem_1fr] sm:items-center">
                <dt className="flex items-center gap-3 text-xl font-bold">
                  <span aria-hidden="true" className="flex h-8 w-6 items-center gap-[3px]">
                    {['var(--color-red)', 'var(--color-yellow)', 'var(--color-steel)'].slice(index).map((color, plate) => (
                      <i
                        key={color}
                        className="w-1.5 rounded-[2px]"
                        style={{ height: `${2 - (index + plate) * 0.5}rem`, background: color }}
                      />
                    ))}
                  </span>
                  {t(`privacy.${level}`)}
                </dt>
                <dd className="text-mute">{t(`privacy.${level}Body`)}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex flex-col justify-between gap-12 rounded-xl bg-yellow p-6 text-ink sm:p-10">
          <h2 className="display text-4xl sm:text-6xl">{t('gym.title')}</h2>
          <p className="max-w-[42ch] text-lg font-medium">{t('gym.body')}</p>
        </div>
      </section>

      {!account && (
        <section className="bg-red text-white">
          <div className="wrap flex flex-wrap items-end justify-between gap-8 py-14 lg:py-20">
            <h2 className="display max-w-[16ch] text-5xl sm:text-7xl">{t('close.title')}</h2>
            <Link to="/signup" className="btn bg-ink hover:bg-floor">
              {t('hero.join')}
            </Link>
          </div>
        </section>
      )}
    </>
  )
}
