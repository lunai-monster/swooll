import { queryOptions } from '@tanstack/react-query'
import { unwrap } from '~/lib/result'
import { getNotifications } from './functions'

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
