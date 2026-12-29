import { createServerFn } from '@tanstack/react-start'
import { deleteCookie, getCookie, getRequestHeader, getRequestUrl, setCookie } from '@tanstack/react-start/server'
import { matchLocale, type Locale } from '~/lib/locale'
import type { Account, Comment, Legal, Post, Profile, Result, Workout, WorkoutSet } from '~/lib/types'
import { call, cookieOptions, LOCALE, SESSION } from './backend.server'

const text = (value: unknown) => {
  if (typeof value !== 'string' || value.length > 200) throw new Error('invalid input')
  return value
}
const segment = (value: unknown) => encodeURIComponent(text(value))

type Toggle = { id: string; active: boolean }
const toggle = (value: Toggle): Toggle => ({ id: segment(value.id), active: value.active === true })

export type Session = { account: Account | null; locale: Locale; origin: string }

export const getSession = createServerFn().handler(async (): Promise<Session> => {
  const me = getCookie(SESSION) ? await call<Account>('/me') : null
  const account = me?.ok ? me.data : null
  const locale = matchLocale(getCookie(LOCALE) ?? account?.locale ?? getRequestHeader('accept-language'))
  return { account, locale, origin: process.env.SITE_URL ?? getRequestUrl().origin }
})

export const getProfile = createServerFn()
  .validator(segment)
  .handler(async ({ data: username }) => {
    const profile = await call<Profile>(`/users/${username}`)
    if (!profile.ok) return profile
    const [posts, workouts, records] = await Promise.all([
      call<Post[]>(`/users/${username}/posts`),
      call<Workout[]>(`/users/${username}/workouts`),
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

export const getPost = createServerFn()
  .validator(segment)
  .handler(async ({ data: id }) => {
    const [post, comments] = await Promise.all([
      call<Post>(`/posts/${id}`),
      call<Comment[]>(`/posts/${id}/comments`),
    ])
    if (!post.ok) return post
    if (!comments.ok) return comments
    return { ok: true as const, data: { post: post.data, comments: comments.data } }
  })

export const getWorkout = createServerFn()
  .validator(segment)
  .handler(({ data: id }) => call<Workout>(`/workouts/${id}`))

export const getLegal = createServerFn().handler(() => call<Legal>('/legal'))

type Credentials = { token: string; user: Account }

async function open(path: string, body: unknown): Promise<Result<{ username: string }>> {
  const result = await call<Credentials>(path, { method: 'POST', body })
  if (!result.ok) return result
  setCookie(SESSION, result.data.token, cookieOptions)
  return { ok: true, data: { username: result.data.user.username } }
}

export const signIn = createServerFn({ method: 'POST' })
  .validator((data: { login: string; password: string }) => ({
    login: text(data.login),
    password: text(data.password),
  }))
  .handler(({ data }) => open('/auth/login', data))

export type SignUp = {
  name: string
  username: string
  email: string
  password: string
  birth_date: string
  accept_terms: boolean
}

export const signUp = createServerFn({ method: 'POST' })
  .validator((data: SignUp) => ({
    name: text(data.name),
    username: text(data.username),
    email: text(data.email),
    password: text(data.password),
    birth_date: text(data.birth_date),
    accept_terms: data.accept_terms === true,
  }))
  .handler(({ data }) => open('/auth/register', data))

export const signOut = createServerFn({ method: 'POST' }).handler(async () => {
  await call('/auth/session', { method: 'DELETE' })
  deleteCookie(SESSION, { path: '/' })
})

export const setLocale = createServerFn({ method: 'POST' })
  .validator((value: string) => matchLocale(value))
  .handler(async ({ data: locale }) => {
    setCookie(LOCALE, locale, cookieOptions)
    if (getCookie(SESSION)) await call('/me', { method: 'PATCH', body: { locale } })
  })

export const getHome = createServerFn()
  .validator((explore: boolean) => explore === true)
  .handler(async ({ data: explore }) => {
    const [posts, live] = await Promise.all([
      call<Post[]>(explore ? '/explore' : '/feed'),
      call<Workout[]>('/live'),
    ])
    if (!posts.ok) return posts
    if (!live.ok) return live
    return { ok: true as const, data: { posts: posts.data, live: live.data } }
  })

export const setFollow = createServerFn({ method: 'POST' })
  .validator(toggle)
  .handler(({ data }) => call<null>(`/users/${data.id}/follow`, { method: data.active ? 'PUT' : 'DELETE' }))

export const setRespect = createServerFn({ method: 'POST' })
  .validator(toggle)
  .handler(({ data }) =>
    call<{ respects_count: number; respected_by_me: boolean }>(`/posts/${data.id}/respect`, {
      method: data.active ? 'PUT' : 'DELETE',
    }),
  )

export const getSocketPass = createServerFn({ method: 'POST' }).handler(() =>
  call<{ token: string; expires_in: number }>('/auth/socket', { method: 'POST' }),
)
