import { notFound } from '@tanstack/react-router'

export type ApiError = {
  code: string
  message: string
  fields?: Record<string, { code: string; message: string }[]>
}

export type Result<T> = { ok: true; data: T; next?: string | null } | { ok: false; error: ApiError }

const OFFLINE: ApiError = { code: 'unreachable', message: '' }

export const failureOf = (mutation: { isError: boolean; data?: Result<unknown> }): ApiError | null =>
  mutation.isError ? OFFLINE : mutation.data?.ok === false ? mutation.data.error : null

export function unwrap<T>(result: Result<T>): T {
  if (result.ok) return result.data
  if (result.error.code === 'not_found') throw notFound()
  throw new Error(result.error.code)
}
