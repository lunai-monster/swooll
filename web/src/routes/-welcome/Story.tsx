import { useEffect, useRef, useState } from 'react'
import { Dither } from '~/components/dither/Dither'
import { useSession } from '~/features/session/useSession'
import { PrBadge } from '~/features/workouts/Badges'
import { Loadout } from '~/features/workouts/Loadout'
import { type Row, SetBars } from '~/features/workouts/SetBars'
import { number } from '~/lib/format'
import { pick } from '~/lib/weight'
import { useCount } from './useCount'

export function Story({ sets }: { sets: Row[] }) {
  const { t, unit, locale } = useSession()
  const box = useRef<HTMLElement>(null)
  const [step, setStep] = useState(0)
  const set = sets[step]!
  const load = pick(set, unit)
  const shown = useCount(load)

  useEffect(() => {
    const read = () => {
      const area = box.current?.getBoundingClientRect()
      if (!area) return
      const part = -area.top / (area.height - innerHeight)
      setStep(Math.max(0, Math.min(sets.length - 1, Math.floor(part * sets.length))))
    }
    read()
    window.addEventListener('scroll', read, { passive: true })
    return () => window.removeEventListener('scroll', read)
  }, [sets.length])

  return (
    <section ref={box} className="relative h-[420dvh]">
      <div className="sticky top-0 isolate flex h-dvh flex-col justify-between overflow-hidden px-4 pt-24 pb-20 md:px-8 md:pb-10">
        <Dither frame="screen"
          kind="vortex"
          seed="story"
          level={0.08 + ((step + 1) / sets.length) * 0.92}
          at={[0.7, 0.42]}
          clear="half low top bottom"
          moving
          pulse={step}
          nova={set.is_pr}
          className="absolute inset-0 -z-10"
        />
        <h2 className="display max-w-[11ch] text-hero">{t('live.title')}</h2>
        <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1fr)_30rem]">
          <div>
            <p className="flex min-h-7 items-center gap-3 text-xl font-medium">
              {t('live.squat')}
              {set.is_pr && <PrBadge />}
            </p>
            <p className="figure mt-2 text-score">
              {number(Math.round(shown), locale)}
              <span className="ml-[0.04em] text-[0.42em] font-medium opacity-75"> {unit}</span>
            </p>
            <div className="mt-3 text-lg text-mute">
              <Loadout total={load} unit={unit} />
            </div>
          </div>
          <SetBars sets={sets.slice(0, step + 1)} top={pick(sets.at(-1)!, unit)} unit={unit} className="h-28 md:h-44" />
        </div>
      </div>
    </section>
  )
}
