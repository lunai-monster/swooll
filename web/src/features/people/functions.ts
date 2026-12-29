import { createServerFn } from '@tanstack/react-start'
import type { Post } from '~/features/posts/types'
import type { Workout, WorkoutSet } from '~/features/workouts/types'
import { call } from '~/server/backend.server'
import { segment, toggle } from '~/server/input'
import type { Person, Profile } from './types'

export const getProfile = createServerFn()
  .validator(segment)
  .handler(async ({ data: username }) => {
    const profile = await call<Profile>(`/users/${username}`)
    if (!profile.ok) return profile
    const [posts, workouts, records] = await Promise.all([
      call<Post[]>(`/users/${username}/posts`),
      call<Workout[]>(`/users/${username}/workouts?limit=50`),
      call<WorkoutSet[]>(`/users/${username}/records`),
    ])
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

export const setFollow = createServerFn({ method: 'POST' })
  .validator(toggle)
  .handler(({ data }) => call<null>(`/users/${data.id}/follow`, { method: data.active ? 'PUT' : 'DELETE' }))
