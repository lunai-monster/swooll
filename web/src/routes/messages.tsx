import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, Outlet, useParams } from '@tanstack/react-router'
import { Avatar } from '~/components/Avatar'
import { others } from '~/features/messages/others'
import { conversationsQuery } from '~/features/messages/queries'
import { privateHead, requireAccount } from '~/features/session/guards'
import { useSession } from '~/features/session/useSession'
import { ago } from '~/lib/format'

export const Route = createFileRoute('/messages')({
  beforeLoad: requireAccount,
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(conversationsQuery),
  head: privateHead('nav.messages'),
  component: Messages,
})

function Messages() {
  const { t, account, locale } = useSession()
  const { data: conversations } = useSuspenseQuery(conversationsQuery)
  const open = useParams({ strict: false }).id !== undefined
  return (
    <div className="grid flex-1 pt-18 md:h-dvh md:grid-cols-[22rem_minmax(0,1fr)]">
      <section className={`flex min-h-0 flex-col overflow-y-auto border-line px-4 md:border-r md:px-8 ${open ? 'max-md:hidden' : ''}`}>
        <h1 className="display py-6 text-4xl">{t('nav.messages')}</h1>
        {conversations.length === 0 && <p className="text-lg text-mute">{t('chat.empty')}</p>}
        <ul className="-mx-3 grid gap-1 pb-6">
          {conversations.map((conversation) => {
            const people = others(conversation, account?.id)
            const last = conversation.last_message
            return (
              <li key={conversation.id}>
                <Link
                  to="/messages/$id"
                  params={{ id: conversation.id }}
                  className="flex items-center gap-3 rounded-lg p-3 hover:bg-card aria-[current=page]:bg-volt"
                >
                  {people[0] && <Avatar person={people[0]} className="size-12 text-lg ring-1 ring-white/30" />}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="truncate font-semibold">
                        {conversation.title ?? people.map(({ name }) => name).join(', ')}
                      </span>
                      {last && (
                        <time dateTime={last.created_at} className="shrink-0 text-xs opacity-80" suppressHydrationWarning>
                          {ago(last.created_at, locale)}
                        </time>
                      )}
                    </span>
                    <span className="flex items-center justify-between gap-3">
                      <span className="truncate text-sm opacity-80">{last && (last.body || t('chat.media'))}</span>
                      {conversation.unread_count > 0 && (
                        <b className="rounded-md bg-glow px-1.5 text-sm font-semibold text-page">{conversation.unread_count}</b>
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </section>
      <Outlet />
    </div>
  )
}
