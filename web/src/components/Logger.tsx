import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { number } from '~/lib/format'
import { exercisesQuery, workoutQuery } from '~/lib/queries'
import { useSession } from '~/lib/session'
import type { Workout } from '~/lib/types'
import { useAction } from '~/lib/useAction'
import { pick } from '~/lib/weight'
import { addSet, finishWorkout, type NewSet } from '~/server/functions'
import { FormError, INPUT } from './Form'

function Stepper({ label, value, step, min, onChange }: { label: string; value: number; step: number; min: number; onChange: (value: number) => void }) {
  const { t, locale } = useSession()
  const [draft, setDraft] = useState<string | null>(null)
  const key = 'grid size-12 shrink-0 place-items-center rounded-lg bg-soft text-2xl hover:bg-line active:scale-95'
  return (
    <div>
      <p className="mb-1.5 text-sm text-mute">{label}</p>
      <div className="flex items-center gap-1">
        <button type="button" aria-label={t('log.less', { label })} className={key} onClick={() => onChange(Math.max(min, value - step))}>
          −
        </button>
        <input
          aria-label={label}
          inputMode="decimal"
          value={draft ?? number(value, locale).replace(/\s/g, '')}
          onFocus={(event) => {
            setDraft(String(value))
            event.target.select()
          }}
          onChange={(event) => {
            setDraft(event.target.value)
            const next = Number(event.target.value.replace(',', '.'))
            if (event.target.value && next >= min) onChange(next)
          }}
          onBlur={() => setDraft(null)}
          className="h-12 w-full min-w-0 rounded-lg bg-transparent text-center text-2xl font-semibold"
        />
        <button type="button" aria-label={t('log.more', { label })} className={key} onClick={() => onChange(value + step)}>
          +
        </button>
      </div>
    </div>
  )
}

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
