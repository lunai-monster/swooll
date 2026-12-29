import { createServerFn } from '@tanstack/react-start'
import { getCookie, getRequestHeader, getRequestUrl, setCookie } from '@tanstack/react-start/server'
import { type Locale, matchLocale } from '~/lib/locale'
import type { Result } from '~/lib/result'
import { call, closeSession, cookieOptions, FEED, FLOOR, LOCALE, openSession, readSession } from '~/server/backend.server'
import { text } from '~/server/input'
import type { Account, Legal } from './types'

export type FeedStyle = 'list' | 'line' | 'stage'
const feedStyle = (value: unknown): FeedStyle => (value === 'stage' || value === 'line' ? value : 'list')
export type FloorView = 'forum' | 'map'
const floorView = (value: unknown): FloorView => (value === 'map' ? value : 'forum')
export type Session = { account: Account | null; locale: Locale; origin: string; feed: FeedStyle; floor: FloorView }

export const getSession = createServerFn().handler(async (): Promise<Session> => {
  const me = readSession() ? await call<Account>('/me') : null
  const account = me?.ok ? me.data : null
  const locale = matchLocale(getCookie(LOCALE) ?? account?.locale ?? getRequestHeader('accept-language'))
  return {
    account,
    locale,
    origin: process.env.SITE_URL ?? getRequestUrl().origin,
    feed: feedStyle(getCookie(FEED)),
    floor: floorView(getCookie(FLOOR)),
  }
})

export const getLegal = createServerFn().handler(() => call<Legal>('/legal'))
type Credentials = { token: string; user: Account }

async function open(path: string, body: unknown): Promise<Result<{ username: string }>> {
  const result = await call<Credentials>(path, { method: 'POST', body })
  if (!result.ok) return result
  openSession(result.data.token)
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
  closeSession()
})

export const setLocale = createServerFn({ method: 'POST' })
  .validator((value: string) => matchLocale(value))
  .handler(async ({ data: locale }) => {
    setCookie(LOCALE, locale, cookieOptions)
    if (readSession()) await call('/me', { method: 'PATCH', body: { locale } })
  })

export const setFeed = createServerFn({ method: 'POST' })
  .validator(feedStyle)
  .handler(({ data }) => {
    setCookie(FEED, data, cookieOptions)
  })

export const setFloorView = createServerFn({ method: 'POST' })
  .validator(floorView)
  .handler(({ data }) => {
    setCookie(FLOOR, data, cookieOptions)
  })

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
