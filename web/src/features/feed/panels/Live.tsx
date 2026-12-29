import { Link } from '@tanstack/react-router'
import { Avatar } from '~/components/Avatar'
import { Dither } from '~/components/dither/Dither'
import { useSession } from '~/features/session/useSession'
import { Load } from '~/features/workouts/Load'
import type { Workout } from '~/features/workouts/types'
import { weight } from '~/lib/format'
import { pick } from '~/lib/weight'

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
