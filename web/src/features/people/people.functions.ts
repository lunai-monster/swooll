import { createServerFn } from '@tanstack/react-start'
import type { Post } from '~/features/posts/types'
import type { Workout, WorkoutSet } from '~/features/workouts/types'
import { call } from '~/server/backend.server'
import { segment, toggle } from '~/server/input'
import type { Person, Profile } from './types'

export const getProfile = createServerFn()
  .validator(segment)
  .handler(async ({ data: username }) => {
    const [profile, posts, workouts, records] = await Promise.all([
      call<Profile>(`/users/${username}`),
      call<Post[]>(`/users/${username}/posts`),
      call<Workout[]>(`/users/${username}/workouts?limit=50`),
      call<WorkoutSet[]>(`/users/${username}/records`),
    ])
    if (!profile.ok) return profile
    if (!posts.ok) return posts
    if (!workouts.ok) return workouts
    if (!records.ok) return records
    return {
      ok: true as const,
      data: { profile: profile.data, posts: posts.data, workouts: workouts.data, records: records.data },
    }
  })

export const getPeople = createServerFn()
  .validator(segment)
  .handler(({ data: term }) => call<Person[]>(`/users?q=${term}`))

export const getBlocked = createServerFn().handler(() => call<Person[]>('/me/blocks'))

export const setBlock = createServerFn({ method: 'POST' })
  .validator(toggle)
  .handler(({ data }) => call<null>(`/users/${data.id}/block`, { method: data.active ? 'PUT' : 'DELETE' }))

export const setFollow = createServerFn({ method: 'POST' })
  .validator(toggle)
  .handler(({ data }) => call<null>(`/users/${data.id}/follow`, { method: data.active ? 'PUT' : 'DELETE' }))
