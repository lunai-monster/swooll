import { queryOptions } from '@tanstack/react-query'
import { unwrap } from '~/lib/result'
import { notificationsKey, unreadKey } from './keys'
import { getNotifications } from './notifications.functions'

export const notificationsQuery = queryOptions({
  queryKey: notificationsKey,
  queryFn: async () => unwrap(await getNotifications()),
})

export const unreadQuery = queryOptions({
  queryKey: unreadKey,
  queryFn: () => 0,
  staleTime: Infinity,
  initialData: 0,
})
