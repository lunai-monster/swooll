import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { Avatar } from '~/components/Avatar'
import { FormError } from '~/components/form/FormError'
import { INPUT } from '~/components/form/input'
import { Icon } from '~/components/Icon'
import { conversationsKey, threadKey } from '~/features/messages/keys'
import { readThread, sendMessage } from '~/features/messages/messages.functions'
import { others } from '~/features/messages/others'
import { threadQuery } from '~/features/messages/queries'
import { useSession } from '~/features/session/useSession'
import { useChannel } from '~/lib/channel/useChannel'
import { ago } from '~/lib/format'
import { useAction } from '~/lib/useAction'
import { useRefresh } from '~/lib/useRefresh'

export const Route = createFileRoute('/_member/messages/$id')({
  loader: ({ context: { queryClient }, params }) => queryClient.query({ ...threadQuery(params.id), staleTime: 'static' }),
  component: Thread,
})

function Thread() {
  const { id } = Route.useParams()
  const { t, account, locale } = useSession()
  const client = useQueryClient()
  const refresh = useRefresh()
  const { data } = useSuspenseQuery(threadQuery(id))
  const { conversation, messages } = data
  const [body, setBody] = useState('')
  const list = useRef<HTMLOListElement>(null)
  const people = others(conversation, account?.id)
  const last = messages.at(-1)?.id
  const reload = () =>
    refresh(threadKey(id), conversationsKey)
  useChannel(`chat:${id}`, {
    onJoin: reload,
    onEvent: (event) => {
      if (event === 'message.created' || event === 'message.deleted') void reload()
    },
  })
  const send = useAction(
    (text: string) => sendMessage({ data: { id, body: text } }),
    async () => {
      setBody('')
      await reload()
    },
  )
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight })
    if (!last) return
    void readThread({ data: { id, message: last } }).then(() =>
      refresh(conversationsKey),
    )
  }, [client, id, last])

  return (
    <section className="flex min-h-0 flex-col max-md:h-[calc(100dvh-8rem)]">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3 md:px-8">
        <Link to="/messages" aria-label={t('chat.back')} className="grid size-11 place-items-center rounded-lg hover:bg-soft md:hidden">
          <Icon name="back" />
        </Link>
        {people.map((person) => (
          <Link
            key={person.id}
            to="/@{$username}"
            params={{ username: person.username }}
            className="flex min-w-0 items-center gap-3 font-semibold hover:text-glow"
          >
            <Avatar person={person} />
            <span className="truncate">{person.name}</span>
          </Link>
        ))}
      </header>
      <ol ref={list} aria-live="polite" className="flex flex-1 flex-col gap-1.5 overflow-y-auto px-4 py-6 md:px-8">
        {messages.length === 0 && people[0] && (
          <li className="display my-auto max-w-[14ch] text-section">{t('chat.first', { name: people[0].name })}</li>
        )}
        {messages.map((message) => {
          const mine = message.user.id === account?.id
          return (
            <li key={message.id} className={`flex max-w-[80%] flex-col ${mine ? 'items-end self-end' : 'items-start'} first:mt-auto`}>
              <p
                title={ago(message.created_at, locale)}
                className={`rounded-xl px-4 py-2.5 whitespace-pre-line break-words [overflow-wrap:anywhere] ${mine ? 'bg-volt' : 'bg-soft'}`}
              >
                {message.body || t('chat.media')}
              </p>
            </li>
          )
        })}
      </ol>
      <form
        className="flex flex-wrap gap-2 border-t border-line px-4 py-3 md:px-8"
        onSubmit={(event) => {
          event.preventDefault()
          if (body.trim()) send.run(body.trim())
        }}
      >
        <input
          aria-label={t('chat.write')}
          placeholder={t('chat.write')}
          autoComplete="off"
          maxLength={4000}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          className={`${INPUT} h-12 min-w-0 flex-1`}
        />
        <button type="submit" aria-busy={send.pending} disabled={send.pending || !body.trim()} className="btn btn-main min-h-12">
          {t('post.send')}
        </button>
        <FormError error={send.error} />
      </form>
    </section>
  )
}
