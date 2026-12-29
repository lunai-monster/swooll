import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { FormError } from '~/components/form/FormError'
import { INPUT } from '~/components/form/input'
import { useSession } from '~/features/session/useSession'
import { addSet, finishWorkout, type NewSet } from '~/features/workouts/functions'
import { exercisesQuery, workoutQuery } from '~/features/workouts/queries'
import type { Workout } from '~/features/workouts/types'
import { useAction } from '~/lib/useAction'
import { pick } from '~/lib/weight'
import { Stepper } from './Stepper'

export function Logger({ workout, rest }: { workout: Workout; rest: (seconds: number) => void }) {
  const { t, unit, locale } = useSession()
  const client = useQueryClient()
  const { data: exercises = [] } = useQuery(exercisesQuery)
  const last = [...workout.sets].sort((a, b) => a.created_at.localeCompare(b.created_at)).at(-1)
  const [exercise, setExercise] = useState(last?.exercise.id ?? '')
  const [load, setLoad] = useState(last ? pick(last, unit) : unit === 'kg' ? 20 : 45)
  const [reps, setReps] = useState(last?.reps ?? 8)
  const refresh = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: workoutQuery(workout.id).queryKey }),
      client.invalidateQueries({ queryKey: ['home'] }),
    ])
  const add = useAction((data: NewSet) => addSet({ data }), refresh)
  const finish = useAction(() => finishWorkout({ data: workout.id }), refresh)
  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        add.run({ id: workout.id, exercise, weight: load, unit, reps: Math.round(reps) })
      }}
    >
      <select
        aria-label={t('log.exercise')}
        required
        value={exercise}
        onChange={(event) => setExercise(event.target.value)}
        className={`${INPUT} h-12`}
      >
        <option value="" disabled>
          {t('log.exercise')}
        </option>
        {exercises.toSorted((a, b) => a.name.localeCompare(b.name, locale)).map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
      <div className="grid grid-cols-2 gap-3">
        <Stepper label={t('log.weight', { unit })} value={load} step={unit === 'kg' ? 2.5 : 5} min={0} onChange={setLoad} />
        <Stepper label={t('log.reps')} value={reps} step={1} min={1} onChange={setReps} />
      </div>
      <FormError error={add.error ?? finish.error} />
      <button type="submit" disabled={add.pending} className="btn btn-main min-h-13 text-lg">
        {t('log.add')}
      </button>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn btn-soft px-2" onClick={() => rest(90)}>
          {t('log.rest', { seconds: 90 })}
        </button>
        <button type="button" className="btn btn-soft px-2" disabled={finish.pending} onClick={() => finish.run()}>
          {t('log.finish')}
        </button>
      </div>
    </form>
  )
}
