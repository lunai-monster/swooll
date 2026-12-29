import { createServerFn } from '@tanstack/react-start'
import { deleteCookie, getCookie, getRequestHeader, getRequestUrl, setCookie } from '@tanstack/react-start/server'
import { matchLocale, type Locale } from '~/lib/locale'
import type {
  Account,
  Checkin,
  Comment,
  Conversation,
  Exercise,
  Gym,
  Legal,
  Media,
  Message,
  Notification,
  Person,
  Post,
  Profile,
  Result,
  Upload,
  Visibility,
  Workout,
  WorkoutSet,
} from '~/lib/types'
import { call, cookieOptions, FEED, LOCALE, SESSION } from './backend.server'

const text = (value: unknown, limit = 200) => {
  if (typeof value !== 'string' || value.length > limit) throw new Error('invalid input')
  return value
}
const visibility = (value: unknown): Visibility => (value === 'public' || value === 'private' ? value : 'followers')
const amount = (value: unknown) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error('invalid input')
  return value
}
const segment = (value: unknown) => encodeURIComponent(text(value))

type Toggle = { id: string; active: boolean }
const toggle = (value: Toggle): Toggle => ({ id: segment(value.id), active: value.active === true })

export type FeedStyle = 'list' | 'line' | 'stage'
const feedStyle = (value: unknown): FeedStyle => (value === 'stage' || value === 'line' ? value : 'list')

export type Session = { account: Account | null; locale: Locale; origin: string; feed: FeedStyle }

export const getSession = createServerFn().handler(async (): Promise<Session> => {
  const me = getCookie(SESSION) ? await call<Account>('/me') : null
  const account = me?.ok ? me.data : null
  const locale = matchLocale(getCookie(LOCALE) ?? account?.locale ?? getRequestHeader('accept-language'))
  return { account, locale, origin: process.env.SITE_URL ?? getRequestUrl().origin, feed: feedStyle(getCookie(FEED)) }
})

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

export const setFeed = createServerFn({ method: 'POST' })
  .validator(feedStyle)
  .handler(({ data }) => {
    setCookie(FEED, data, cookieOptions)
  })

export type HomeCursor = { after: string; suggested: boolean } | null

export const getHome = createServerFn()
  .validator((data: { explore: boolean; cursor: HomeCursor }) => ({
    explore: data.explore === true,
    after: data.cursor ? segment(data.cursor.after) : null,
    suggested: data.cursor?.suggested === true,
  }))
  .handler(async ({ data: { explore, after, suggested } }) => {
    const page = (path: string) => call<Post[]>(after ? `${path}?cursor=${after}` : path)
    const [own, live] = await Promise.all([
      page(explore || suggested ? '/explore' : '/feed'),
      after ? { ok: true as const, data: [] } : call<Workout[]>('/live'),
    ])
    if (!own.ok) return own
    if (!live.ok) return live
    const lonely = suggested || (!explore && !after && own.data.length === 0)
    const posts = lonely && !suggested ? await page('/explore') : own
    if (!posts.ok) return posts
    const cursor: HomeCursor = posts.next ? { after: posts.next, suggested: lonely } : null
    return { ok: true as const, data: { posts: posts.data, live: live.data, suggested: lonely, cursor } }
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

export type NewPost = { body: string; visibility: Visibility; media_ids: string[]; workout_id?: string }

export const createPost = createServerFn({ method: 'POST' })
  .validator((data: NewPost) => ({
    body: text(data.body, 2000),
    visibility: visibility(data.visibility),
    media_ids: data.media_ids.slice(0, 10).map((id) => text(id)),
    ...(data.workout_id && { workout_id: text(data.workout_id) }),
  }))
  .handler(({ data }) => call<Post>('/posts', { method: 'POST', body: data }))

export const deletePost = createServerFn({ method: 'POST' })
  .validator(segment)
  .handler(({ data: id }) => call<null>(`/posts/${id}`, { method: 'DELETE' }))

export const addComment = createServerFn({ method: 'POST' })
  .validator((data: { id: string; body: string }) => ({ id: segment(data.id), body: text(data.body, 1000) }))
  .handler(({ data }) => call<Comment>(`/posts/${data.id}/comments`, { method: 'POST', body: { body: data.body } }))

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

export const getPeople = createServerFn()
  .validator(segment)
  .handler(({ data: term }) => call<Person[]>(`/users?q=${term}`))

export const getGyms = createServerFn()
  .validator(segment)
  .handler(({ data: term }) => call<Gym[]>(`/gyms?limit=50&q=${term}`))

export const getGym = createServerFn()
  .validator(segment)
  .handler(async ({ data: id }) => {
    const [gym, checkins] = await Promise.all([call<Gym>(`/gyms/${id}`), call<Checkin[]>(`/gyms/${id}/checkins`)])
    if (!gym.ok) return gym
    if (!checkins.ok) return checkins
    return { ok: true as const, data: { gym: gym.data, checkins: checkins.data } }
  })

export const setCheckin = createServerFn({ method: 'POST' })
  .validator(toggle)
  .handler(({ data }) =>
    data.active
      ? call<Checkin | null>(`/gyms/${data.id}/checkins`, { method: 'POST', body: {} })
      : call<Checkin | null>('/me/checkin', { method: 'DELETE' }),
  )

export const getConversations = createServerFn().handler(() => call<Conversation[]>('/conversations'))

export const getThread = createServerFn()
  .validator(segment)
  .handler(async ({ data: id }) => {
    const [conversation, messages] = await Promise.all([
      call<Conversation>(`/conversations/${id}`),
      call<Message[]>(`/conversations/${id}/messages?limit=50`),
    ])
    if (!conversation.ok) return conversation
    if (!messages.ok) return messages
    return { ok: true as const, data: { conversation: conversation.data, messages: messages.data.reverse() } }
  })

export const openConversation = createServerFn({ method: 'POST' })
  .validator((username: string) => text(username))
  .handler(({ data }) => call<Conversation>('/conversations', { method: 'POST', body: { usernames: [data] } }))

export const sendMessage = createServerFn({ method: 'POST' })
  .validator((data: { id: string; body: string }) => ({ id: segment(data.id), body: text(data.body, 4000) }))
  .handler(({ data }) => call<Message>(`/conversations/${data.id}/messages`, { method: 'POST', body: { body: data.body } }))

export const readThread = createServerFn({ method: 'POST' })
  .validator((data: { id: string; message: string }) => ({ id: segment(data.id), message: text(data.message) }))
  .handler(({ data }) =>
    call<null>(`/conversations/${data.id}/read`, { method: 'PUT', body: { message_id: data.message } }),
  )

export const getNotifications = createServerFn().handler(() => call<Notification[]>('/notifications'))

export const readNotifications = createServerFn({ method: 'POST' }).handler(() =>
  call<null>('/notifications/read', { method: 'POST' }),
)

export type ProfileChanges = { name?: string; bio?: string; unit_system?: Account['unit_system']; avatar_media_id?: string }

export const updateMe = createServerFn({ method: 'POST' })
  .validator((data: ProfileChanges) => ({
    ...(data.name !== undefined && { name: text(data.name) }),
    ...(data.bio !== undefined && { bio: text(data.bio, 300) }),
    ...(data.unit_system && { unit_system: text(data.unit_system) }),
    ...(data.avatar_media_id && { avatar_media_id: text(data.avatar_media_id) }),
  }))
  .handler(({ data }) => call<Account>('/me', { method: 'PATCH', body: data }))

export const requestCode = createServerFn({ method: 'POST' }).handler(() =>
  call<null>('/me/email/code', { method: 'POST' }),
)

export const confirmEmail = createServerFn({ method: 'POST' })
  .validator((code: string) => text(code))
  .handler(({ data: code }) => call<Account>('/me/email/confirmation', { method: 'PUT', body: { code } }))

export const createUpload = createServerFn({ method: 'POST' })
  .validator((data: { content_type: string; byte_size: number }) => ({
    content_type: text(data.content_type),
    byte_size: amount(data.byte_size),
  }))
  .handler(({ data }) => call<Upload>('/media', { method: 'POST', body: data }))

export const completeUpload = createServerFn({ method: 'POST' })
  .validator(segment)
  .handler(({ data: id }) => call<Media>(`/media/${id}/complete`, { method: 'POST' }))

export const getMedia = createServerFn()
  .validator(segment)
  .handler(({ data: id }) => call<Media>(`/media/${id}`))
