import { queryOptions } from '@tanstack/react-query'
import { unwrap } from '~/lib/result'
import { getConversations, getThread } from './functions'

export const conversationsQuery = queryOptions({
  queryKey: ['conversations'],
  queryFn: async () => unwrap(await getConversations()),
})

export const threadQuery = (id: string) =>
  queryOptions({
    queryKey: ['thread', id],
    queryFn: async () => unwrap(await getThread({ data: id })),
    retry: false,
  })
