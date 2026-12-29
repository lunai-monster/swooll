import { infiniteQueryOptions, keepPreviousData, queryOptions } from '@tanstack/react-query'
import { notFound } from '@tanstack/react-router'
import {
  getConversations,
  getExercises,
  getGym,
  getGyms,
  getHome,
  getLegal,
  getNotifications,
  getPeople,
  getPost,
  getProfile,
  getSession,
  getThread,
  getWorkout,
  type HomeCursor,
} from '~/server/functions'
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
  infiniteQueryOptions({
    queryKey: ['home', explore],
    queryFn: async ({ pageParam }) => unwrap(await getHome({ data: { explore, cursor: pageParam } })),
    initialPageParam: null as HomeCursor,
    getNextPageParam: (page) => page.cursor,
    refetchInterval: 60_000,
    select: ({ pages }) => ({
      posts: [...new Map(pages.flatMap((page) => page.posts).map((post) => [post.id, post])).values()],
      live: pages[0]?.live ?? [],
      suggested: pages[0]?.suggested ?? false,
    }),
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

export const exercisesQuery = queryOptions({
  queryKey: ['exercises'],
  queryFn: async () => unwrap(await getExercises()),
  staleTime: Infinity,
})

export const peopleQuery = (term: string) =>
  queryOptions({
    queryKey: ['people', term],
    queryFn: async () => unwrap(await getPeople({ data: term })),
    enabled: term.length > 0,
    placeholderData: keepPreviousData,
  })

export const gymsQuery = (term: string) =>
  queryOptions({
    queryKey: ['gyms', term],
    queryFn: async () => unwrap(await getGyms({ data: term })),
    placeholderData: keepPreviousData,
  })

export const gymQuery = (id: string) =>
  queryOptions({
    queryKey: ['gym', id],
    queryFn: async () => unwrap(await getGym({ data: id })),
    retry: false,
  })

export const conversationsQuery = queryOptions({
  queryKey: ['conversations'],
  queryFn: async () => unwrap(await getConversations()),
})

export const threadQuery = (id: string) =>
  queryOptions({
    queryKey: ['thread', id],
    queryFn: async () => unwrap(await getThread({ data: id })),
    retry: false,
  })

export const notificationsQuery = queryOptions({
  queryKey: ['notifications'],
  queryFn: async () => unwrap(await getNotifications()),
})

export const unreadQuery = queryOptions({
  queryKey: ['unread'],
  queryFn: () => 0,
  staleTime: Infinity,
  initialData: 0,
})
