import { Link } from '@tanstack/react-router'
import { Avatar } from '~/components/Avatar'
import { Dither } from '~/components/dither/Dither'
import { useSession } from '~/features/session/useSession'
import { Load } from '~/features/workouts/Load'
import { latestSet } from '~/features/workouts/sets'
import type { Workout } from '~/features/workouts/types'
import { weight } from '~/lib/format'
import { pick } from '~/lib/weight'

const VARIANTS = {
  strip: {
    limit: 6,
    clear: 'half bottom',
    section: '',
    list: '',
    card: '',
    load: '',
    detail: '',
  },
  tower: {
    limit: 2,
    clear: 'half low bottom',
    section: 'lg:flex lg:flex-1 lg:flex-col',
    list: 'lg:flex-1 lg:auto-rows-fr lg:gap-6',
    card: 'lg:h-full lg:min-h-64 lg:p-6',
    load: 'lg:text-6xl',
    detail: 'lg:mt-2 lg:text-base',
  },
}

export function Live({ live, variant }: { live: Workout[]; variant: keyof typeof VARIANTS }) {
  const style = VARIANTS[variant]
  const { t, unit, locale } = useSession()
  return (
    <section className={`min-w-0 ${style.section}`}>
      <h2 className="mb-3 flex items-center gap-2.5 font-semibold">
        {live.length > 0 && <i className="beat size-2.5 rounded-full bg-white" />}
        {t('home.live')}
      </h2>
      {live.length === 0 && <p className="text-mute">{t('home.nobody')}</p>}
      <ul className={`-mx-4 flex gap-2.5 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:grid lg:px-0 ${style.list}`}>
        {live.slice(0, style.limit).map((workout) => {
          const last = latestSet(workout.sets)
          return (
            <li key={workout.id} className="min-w-0 shrink-0 max-lg:w-60">
              <Link
                to="/w/$id"
                params={{ id: workout.id }}
                data-morph={`workout-${workout.id}`}
                className={`relative isolate flex flex-col justify-between overflow-hidden panel min-h-40 p-4 ${style.card}`}
              >
                <Dither frame={variant}
                  kind="vortex"
                  seed={workout.id}
                  level={(last?.weight_kg ?? 0) / 200}
                  at={[0.84, 0.34]}
                  clear={style.clear}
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
                  <span className={`figure block text-4xl ${style.load}`}>
                    {last ? <Load value={weight(pick(last, unit), unit, locale)} /> : (workout.title ?? t('workout.untitled'))}
                  </span>
                  {last && (
                    <>
                      {' '}
                      <span className={`mt-1 block truncate text-sm ${style.detail}`}>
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
