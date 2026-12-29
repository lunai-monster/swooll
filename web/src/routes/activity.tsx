import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect } from 'react'
import { Avatar } from '~/components/Avatar'
import { notificationsKey } from '~/features/notifications/keys'
import { readNotifications } from '~/features/notifications/notifications.functions'
import { notificationsQuery, unreadQuery } from '~/features/notifications/queries'
import type { Notification } from '~/features/notifications/types'
import { privateHead, requireAccount } from '~/features/session/guards'
import { useSession } from '~/features/session/useSession'
import { ago } from '~/lib/format'
import { useRefresh } from '~/lib/useRefresh'

export const Route = createFileRoute('/activity')({
  beforeLoad: requireAccount,
  loader: ({ context: { queryClient } }) => queryClient.query({ ...notificationsQuery, staleTime: 'static' }),
  head: privateHead('nav.activity'),
  component: Activity,
})

const ROW = 'panel flex h-full items-center gap-4 p-5 hover:bg-soft'

function NotificationLink({ notification }: { notification: Notification }) {
  const { t, locale } = useSession()
  const content = (
    <>
      <Avatar person={notification.actor} className="size-14 text-xl" />
      <span className="min-w-0 flex-1 text-lg/snug md:text-xl/snug">
        <b className="font-semibold">{notification.actor.name}</b> {t(`activity.${notification.kind}`)}
        <time dateTime={notification.created_at} className="block text-sm text-mute" suppressHydrationWarning>
          {ago(notification.created_at, locale)}
        </time>
      </span>
      {!notification.read_at && <i className="size-3 shrink-0 rounded-full bg-glow" />}
    </>
  )
  return notification.post_id ? (
    <Link to="/p/$id" params={{ id: notification.post_id }} className={ROW}>
      {content}
    </Link>
  ) : (
    <Link to="/@{$username}" params={{ username: notification.actor.username }} className={ROW}>
      {content}
    </Link>
  )
}

function Activity() {
  const { t } = useSession()
  const client = useQueryClient()
  const refresh = useRefresh()
  const { data } = useSuspenseQuery(notificationsQuery)
  const newest = data[0]?.id
  useEffect(() => {
    if (!newest) return
    void readNotifications().then(() => client.setQueryData(unreadQuery.queryKey, 0))
    return () => void refresh(notificationsKey)
  }, [client, newest])
  return (
    <div className="px-4 pt-24 pb-12 md:px-8 ">
      <h1 className="display mb-6 text-headline">{t('nav.activity')}</h1>
      {data.length === 0 && <p className="max-w-[34ch] text-2xl/snug">{t('activity.empty')}</p>}
      <ul className="grid gap-3 lg:grid-cols-2 min-[1720px]:grid-cols-3">
        {data.map((item) => (
          <li key={item.id}>
            <NotificationLink notification={item} />
          </li>
        ))}
      </ul>
    </div>
  )
}
