import { createServerFn } from '@tanstack/react-start'
import type { Visibility } from '~/lib/visibility'
import { call } from '~/server/backend.server'
import { amount, segment, text, visibility } from '~/server/input'
import type { Exercise, Workout, WorkoutSet } from './types'

export const getWorkout = createServerFn()
  .validator(segment)
  .handler(({ data: id }) => call<Workout>(`/workouts/${id}`))

export const getExercises = createServerFn().handler(() => call<Exercise[]>('/exercises'))

export const startWorkout = createServerFn({ method: 'POST' })
  .validator((data: { title: string; visibility: Visibility }) => ({
    title: text(data.title),
    visibility: visibility(data.visibility),
  }))
  .handler(({ data }) => call<Workout>('/workouts', { method: 'POST', body: data }))

export const finishWorkout = createServerFn({ method: 'POST' })
  .validator(segment)
  .handler(({ data: id }) => call<Workout>(`/workouts/${id}/finish`, { method: 'POST' }))

export type NewSet = { id: string; exercise: string; weight: number; unit: 'kg' | 'lb'; reps: number }

export const addSet = createServerFn({ method: 'POST' })
  .validator((data: NewSet) => ({
    id: segment(data.id),
    set: {
      exercise_id: text(data.exercise),
      reps: amount(data.reps),
      [data.unit === 'lb' ? 'weight_lb' : 'weight_kg']: amount(data.weight),
    },
  }))
  .handler(({ data }) => call<WorkoutSet>(`/workouts/${data.id}/sets`, { method: 'POST', body: data.set }))
