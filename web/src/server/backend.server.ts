import { deleteCookie, getCookie, getRequestHeader, setCookie } from '@tanstack/react-start/server'
import type { Result } from '~/lib/result'

const SECURE = process.env.NODE_ENV === 'production'
const SESSION = SECURE ? '__Host-swooll_session' : 'swooll_session'
export const LOCALE = 'swooll_locale'
export const FEED = 'swooll_feed'
export const FLOOR = 'swooll_floor'

export const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: SECURE,
  path: '/',
  maxAge: 60 * 60 * 24 * 60,
} as const

export const readSession = () => getCookie(SESSION)
export const openSession = (token: string) => setCookie(SESSION, token, cookieOptions)
export const closeSession = () => deleteCookie(SESSION, cookieOptions)

type Options = { method?: string; body?: unknown }

function send(path: string, { method = 'GET', body }: Options, token?: string) {
  const headers = new Headers({ 'x-forwarded-proto': 'https' })
  const locale = getCookie(LOCALE) ?? getRequestHeader('accept-language')
  const client = getRequestHeader('x-forwarded-for')
  if (locale) headers.set('accept-language', locale)
  if (client) headers.set('x-forwarded-for', client)
  if (token) headers.set('authorization', `Bearer ${token}`)
  if (body !== undefined) headers.set('content-type', 'application/json')
  const base = process.env.API_URL ?? 'http://localhost:4000'
  return fetch(`${base}/api/v1${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  })
}

export async function call<T>(path: string, options: Options = {}): Promise<Result<T>> {
  try {
    const token = readSession()
    let response = await send(path, options, token)
    if (response.status === 401 && token) {
      closeSession()
      if (!options.method) response = await send(path, options)
    }
    const text = await response.text()
    const payload = text ? JSON.parse(text) : { data: null }
    if (response.ok) return { ok: true, data: payload.data as T, next: payload.meta?.next_cursor ?? null }
    return { ok: false, error: payload.error }
  } catch (cause) {
    console.error('backend request failed', path, cause)
    return { ok: false, error: { code: 'unreachable', message: '' } }
  }
}
