import { createServerFn } from '@tanstack/react-start'
import { call } from '~/server/backend.server'
import { segment, text } from '~/server/input'
import type { Conversation, Message } from './types'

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
  .validator((data: { id: string; body: string; client_id: string }) => ({
    id: segment(data.id),
    body: text(data.body, 4000),
    client_id: text(data.client_id),
  }))
  .handler(({ data: { id, ...body } }) => call<Message>(`/conversations/${id}/messages`, { method: 'POST', body }))

export const readThread = createServerFn({ method: 'POST' })
  .validator((data: { id: string; message: string }) => ({ id: segment(data.id), message: text(data.message) }))
  .handler(({ data }) =>
    call<null>(`/conversations/${data.id}/read`, { method: 'PUT', body: { message_id: data.message } }),
  )
