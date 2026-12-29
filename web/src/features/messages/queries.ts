import { queryOptions } from '@tanstack/react-query'
import { unwrap } from '~/lib/result'
import { conversationsKey, threadKey } from './keys'
import { getConversations, getThread } from './messages.functions'

export const conversationsQuery = queryOptions({
  queryKey: conversationsKey,
  queryFn: async () => unwrap(await getConversations()),
})

export const threadQuery = (id: string) =>
  queryOptions({
    queryKey: threadKey(id),
    queryFn: async () => unwrap(await getThread({ data: id })),
    retry: false,
  })
