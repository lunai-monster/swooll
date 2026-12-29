import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { type ReactNode, useState } from 'react'
import { Avatar } from '~/components/Avatar'
import { INPUT } from '~/components/form/input'
import { Icon } from '~/components/Icon'
import { Typing } from '~/components/Typing'
import { addMessage } from '~/features/messages/cache'
import { sendMessage } from '~/features/messages/messages.functions'
import { others } from '~/features/messages/others'
import { threadQuery } from '~/features/messages/queries'
import { useSession } from '~/features/session/useSession'
import { RichLine } from '~/features/text/RichText'
import { ago } from '~/lib/format'
import { useFollow } from '~/lib/useFollow'
import { useOutbox } from '~/lib/useOutbox'
import { useChat } from './-messages/useChat'
import { useReading } from './-messages/useReading'

export const Route = createFileRoute('/_member/messages/$id')({
  loader: ({ context: { queryClient }, params }) => queryClient.query({ ...threadQuery(params.id), staleTime: 'static' }),
  component: Chat,
})

type BubbleProps = { mine: boolean; faded?: boolean; body: string; title?: string; children?: ReactNode }

function Bubble({ mine, faded, body, title, children }: BubbleProps) {
  return (
    <li className={`flex max-w-[80%] flex-col ${mine ? 'items-end self-end' : 'items-start'} first:mt-auto`}>
      <p
        title={title}
        className={`rounded-xl px-4 py-2.5 whitespace-pre-line transition-opacity [overflow-wrap:anywhere] ${mine ? 'bg-volt' : 'bg-soft'} ${faded ? 'opacity-60' : ''}`}
      >
        <RichLine text={body} />
      </p>
      {children}
    </li>
  )
}

function Chat() {
  const { id } = Route.useParams()
  return <Thread key={id} id={id} />
}

function Thread({ id }: { id: string }) {
  const { t, account, locale } = useSession()
  const client = useQueryClient()
  const { data } = useSuspenseQuery(threadQuery(id))
  const { conversation, messages } = data
  const [body, setBody] = useState('')
  const people = others(conversation, account?.id)
  const { typing, online, announce } = useChat(id, people)
  const outbox = useOutbox(
    (draft) => sendMessage({ data: { id, body: draft.body, client_id: draft.key } }),
    (message) => addMessage(client, message),
  )
  const drafts = outbox.drafts.filter(({ key }) => !messages.some((message) => message.client_id === key))
  const last = messages.at(-1)
  useReading(id, last?.id)
  const { list } = useFollow<HTMLOListElement>({
    first: messages[0]?.id,
    last: drafts.at(-1)?.key ?? last?.client_id ?? last?.id,
    mine: drafts.length > 0 || last?.user.id === account?.id,
  })
  const seen = messages.findLast(
    (message) => message.user.id === account?.id && people.some(({ last_read_message_id: read }) => read && read >= message.id),
  )?.id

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
            <span className="grid min-w-0 leading-tight">
              <span className="truncate">{person.name}</span>
              {online && <span className="text-sm font-medium text-glow">{t('live.online')}</span>}
            </span>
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
            <Bubble key={message.client_id ?? message.id} mine={mine} title={ago(message.created_at, locale)} body={message.body || t('chat.media')}>
              {message.id === seen && <span className="pt-1 text-xs text-mute">{t('chat.seen')}</span>}
            </Bubble>
          )
        })}
        {drafts.map((draft) => (
          <Bubble key={draft.key} mine faded body={draft.body}>
            {draft.error && (
              <button type="button" onClick={() => outbox.retry(draft)} className="min-h-9 text-sm font-semibold text-danger underline underline-offset-4">
                {draft.error.message || t('live.retry')}
              </button>
            )}
          </Bubble>
        ))}
      </ol>
      <Typing names={typing} className="px-4 md:px-8" />
      <form
        className="flex flex-wrap gap-2 border-t border-line px-4 py-3 md:px-8"
        onSubmit={(event) => {
          event.preventDefault()
          if (!body.trim()) return
          outbox.submit(body.trim())
          setBody('')
        }}
      >
        <input
          aria-label={t('chat.write')}
          placeholder={t('chat.write')}
          autoComplete="off"
          maxLength={4000}
          value={body}
          onChange={(event) => {
            setBody(event.target.value)
            if (event.target.value) announce()
          }}
          className={`${INPUT} h-12 min-w-0 flex-1`}
        />
        <button type="submit" disabled={!body.trim()} className="btn btn-main min-h-12">
          {t('post.send')}
        </button>
      </form>
    </section>
  )
}
