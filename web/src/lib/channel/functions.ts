import { createServerFn } from '@tanstack/react-start'
import { call } from '~/server/backend.server'

export const getSocketPass = createServerFn({ method: 'POST' }).handler(() =>
  call<{ token: string; expires_in: number }>('/auth/socket', { method: 'POST' }),
)
