import { queryOptions } from '@tanstack/react-query'
import { notFound } from '@tanstack/react-router'
import { getHome, getLegal, getPost, getProfile, getSession, getWorkout } from '~/server/functions'
import type { Result } from './types'

function unwrap<T>(result: Result<T>): T {
  if (result.ok) return result.data
  if (result.error.code === 'not_found') throw notFound()
  throw new Error(result.error.code)
}

export const sessionQuery = queryOptions({
  queryKey: ['session'],
  queryFn: () => getSession(),
  staleTime: Infinity,
})

export const homeQuery = (explore: boolean) =>
  queryOptions({
    queryKey: ['home', explore],
    queryFn: async () => unwrap(await getHome({ data: explore })),
    refetchInterval: 15_000,
  })

export const profileQuery = (username: string) =>
  queryOptions({
    queryKey: ['profile', username],
    queryFn: async () => unwrap(await getProfile({ data: username })),
    retry: false,
  })

export const postQuery = (id: string) =>
  queryOptions({
    queryKey: ['post', id],
    queryFn: async () => unwrap(await getPost({ data: id })),
    retry: false,
  })

export const workoutQuery = (id: string) =>
  queryOptions({
    queryKey: ['workout', id],
    queryFn: async () => unwrap(await getWorkout({ data: id })),
    retry: false,
  })

export const legalQuery = queryOptions({
  queryKey: ['legal'],
  queryFn: async () => unwrap(await getLegal()),
  staleTime: Infinity,
})
