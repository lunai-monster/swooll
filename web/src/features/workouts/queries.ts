import { queryOptions } from '@tanstack/react-query'
import { unwrap } from '~/lib/result'
import { getExercises, getWorkout } from './functions'
import { exercisesKey, workoutKey } from './keys'

export const workoutQuery = (id: string) =>
  queryOptions({
    queryKey: workoutKey(id),
    queryFn: async () => unwrap(await getWorkout({ data: id })),
    retry: false,
  })

export const exercisesQuery = queryOptions({
  queryKey: exercisesKey,
  queryFn: async () => unwrap(await getExercises()),
  staleTime: Infinity,
})
