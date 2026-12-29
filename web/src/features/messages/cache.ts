import type { QueryClient } from '@tanstack/react-query'
import { threadKey } from './keys'
import type { Conversation, Message } from './types'

type Thread = { conversation: Conversation; messages: Message[] }

const change = (client: QueryClient, id: string, apply: (thread: Thread) => Thread) =>
  client.setQueryData<Thread>(threadKey(id), (thread) => thread && apply(thread))

export const addMessage = (client: QueryClient, message: Message) =>
  change(client, message.conversation_id, (thread) =>
    thread.messages.some(({ id }) => id === message.id)
      ? thread
      : { ...thread, messages: [...thread.messages, message].sort((a, b) => (a.id < b.id ? -1 : 1)) },
  )

export const removeMessage = (client: QueryClient, conversation: string, id: string) =>
  change(client, conversation, (thread) => ({ ...thread, messages: thread.messages.filter((message) => message.id !== id) }))

export const markSeen = (client: QueryClient, conversation: string, userId: string, messageId: string) =>
  change(client, conversation, (thread) => ({
    ...thread,
    conversation: {
      ...thread.conversation,
      participants: thread.conversation.participants.map((person) =>
        person.id === userId ? { ...person, last_read_message_id: messageId } : person,
      ),
    },
  }))
