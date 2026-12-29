import { useSession } from '~/features/session/useSession'
import { PrBadge } from '~/features/workouts/Badges'
import { Load } from '~/features/workouts/Load'
import { Loadout } from '~/features/workouts/Loadout'
import type { WorkoutSet } from '~/features/workouts/types'
import { weight } from '~/lib/format'
import { pick } from '~/lib/weight'

type Props = { shown: WorkoutSet | undefined; live: boolean; className: string }

export function CurrentSet({ shown, live, className }: Props) {
  const { t, unit, locale } = useSession()
  return (
    <section aria-live="polite" className={className}>
      {shown ? (
        <>
          <p className="flex flex-wrap items-center gap-3 text-xl">
            <span>
              {live ? t('workout.now') : t('workout.top')}: <b className="font-semibold">{shown.exercise.name}</b>
            </span>
            {shown.is_pr && <PrBadge />}
          </p>
          <p key={shown.id} className="figure land mt-2 text-score">
            <Load value={weight(pick(shown, unit), unit, locale)} />
            <span className="mt-[0.5em] block text-[0.32em]">× {shown.reps}</span>
          </p>
          <div className="mt-4 text-lg">
            <Loadout total={pick(shown, unit)} unit={unit} />
          </div>
        </>
      ) : (
        <p className="display max-w-[14ch] text-headline">
          {live ? t('workout.waiting') : t('workout.empty')}
        </p>
      )}
    </section>
  )
}
