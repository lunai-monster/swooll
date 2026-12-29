import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect } from 'react'
import { Avatar } from '~/components/Avatar'
import { readNotifications } from '~/features/notifications/functions'
import { notificationsQuery, unreadQuery } from '~/features/notifications/queries'
import { privateHead, requireAccount } from '~/features/session/guards'
import { useSession } from '~/features/session/useSession'
import { ago } from '~/lib/format'

export const Route = createFileRoute('/activity')({
  beforeLoad: requireAccount,
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(notificationsQuery),
  head: privateHead('nav.activity'),
  component: Activity,
})

function Activity() {
  const { t, locale } = useSession()
  const client = useQueryClient()
  const { data } = useSuspenseQuery(notificationsQuery)
  const newest = data[0]?.id
  useEffect(() => {
    if (!newest) return
    void readNotifications().then(() => client.setQueryData(unreadQuery.queryKey, 0))
    return () => void client.invalidateQueries({ queryKey: notificationsQuery.queryKey })
  }, [client, newest])
  return (
    <div className="px-4 pt-24 pb-12 md:px-8 ">
      <h1 className="display mb-6 text-headline">{t('nav.activity')}</h1>
      {data.length === 0 && <p className="max-w-[34ch] text-2xl/snug">{t('activity.empty')}</p>}
      <ul className="grid gap-3 lg:grid-cols-2 min-[1720px]:grid-cols-3">
        {data.map((item) => {
          const row = 'panel flex h-full items-center gap-4 p-5 hover:bg-soft'
          const content = (
            <>
              <Avatar person={item.actor} className="size-14 text-xl" />
              <span className="min-w-0 flex-1 text-lg/snug md:text-xl/snug">
                <b className="font-semibold">{item.actor.name}</b> {t(`activity.${item.kind}`)}
                <time dateTime={item.created_at} className="block text-sm text-mute" suppressHydrationWarning>
                  {ago(item.created_at, locale)}
                </time>
              </span>
              {!item.read_at && <i className="size-3 shrink-0 rounded-full bg-glow" />}
            </>
          )
          return (
            <li key={item.id}>
              {item.post_id ? (
                <Link to="/p/$id" params={{ id: item.post_id }} className={row}>
                  {content}
                </Link>
              ) : (
                <Link to="/@{$username}" params={{ username: item.actor.username }} className={row}>
                  {content}
                </Link>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
