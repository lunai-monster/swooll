import { queryOptions } from '@tanstack/react-query'
import { unwrap } from '~/lib/result'
import { getExercises, getWorkout } from './functions'

export const workoutQuery = (id: string) =>
  queryOptions({
    queryKey: ['workout', id],
    queryFn: async () => unwrap(await getWorkout({ data: id })),
    retry: false,
  })

export const exercisesQuery = queryOptions({
  queryKey: ['exercises'],
  queryFn: async () => unwrap(await getExercises()),
  staleTime: Infinity,
})
