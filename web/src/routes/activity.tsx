import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect } from 'react'
import { Avatar } from '~/components/Avatar'
import { ago } from '~/lib/format'
import { privateHead, requireAccount } from '~/lib/guard'
import { notificationsQuery, unreadQuery } from '~/lib/queries'
import { useSession } from '~/lib/session'
import { readNotifications } from '~/server/functions'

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
    <div className="px-4 pt-24 pb-12 md:px-8 md:pt-28">
      <h1 className="display mb-8 text-[clamp(3.500rem,11vw,10rem)]">{t('nav.activity')}</h1>
      {data.length === 0 && <p className="max-w-[34ch] text-2xl/snug">{t('activity.empty')}</p>}
      <ul className="divide-y divide-line">
        {data.map((item) => {
          const row = 'flex items-center gap-4 py-4 hover:text-glow'
          const content = (
            <>
              <Avatar person={item.actor} className="size-14 text-xl" />
              <span className="min-w-0 flex-1 text-lg/snug md:text-2xl/snug">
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
