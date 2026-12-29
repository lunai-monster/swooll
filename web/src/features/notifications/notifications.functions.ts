import { createServerFn } from '@tanstack/react-start'
import { call } from '~/server/backend.server'
import type { Notification } from './types'

export const getNotifications = createServerFn().handler(() => call<Notification[]>('/notifications'))

export const readNotifications = createServerFn({ method: 'POST' }).handler(() =>
  call<null>('/notifications/read', { method: 'POST' }),
)
