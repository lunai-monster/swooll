import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Icon } from '~/components/Icon'
import { homesKey } from '~/features/feed/keys'
import { conversationsKey } from '~/features/messages/keys'
import { conversationsQuery } from '~/features/messages/queries'
import { notificationsKey } from '~/features/notifications/keys'
import { unreadQuery } from '~/features/notifications/queries'
import { useSession } from '~/features/session/useSession'
import { useChannel } from '~/lib/channel/useChannel'
import { useRefresh } from '~/lib/useRefresh'
import { TOOL } from './styles'

export function Inbox() {
  const { t } = useSession()
  const client = useQueryClient()
  const refresh = useRefresh()
  const { data: unread } = useQuery(unreadQuery)
  const { data: conversations } = useQuery(conversationsQuery)
  const waiting = conversations?.some((conversation) => conversation.unread_count > 0)
  const count = (value: number) => client.setQueryData(unreadQuery.queryKey, value)
  useChannel('me', {
    onJoin: (reply) => count(reply.unread_notifications),
    onEvent: (event, payload) => {
      if (event.startsWith('notification')) count(payload.unread_count)
      if (event === 'notification.created') void refresh(notificationsKey)
      if (event.startsWith('message') || event.startsWith('conversation'))
        void refresh(conversationsKey)
      if (event.startsWith('post') || event.startsWith('workout') || event.startsWith('relations'))
        void refresh(homesKey)
    },
  })
  return (
    <>
      <Link to="/messages" aria-label={t('nav.messages')} title={t('nav.messages')} className={TOOL}>
        <Icon name="comment" />
        {waiting && <i className="pop absolute top-1.5 right-1.5 size-3 rounded-full border-2 border-page bg-glow" />}
      </Link>
      <Link to="/activity" aria-label={t('nav.activity')} title={t('nav.activity')} className={TOOL}>
        <Icon key={`bell-${unread}`} name="bell" className={unread > 0 ? 'chime size-6' : undefined} />
        {unread > 0 && (
          <b key={unread} className="pop absolute top-0.5 right-0 min-w-5 rounded-md bg-white px-1 text-center text-xs/5 font-semibold text-page">
            {Math.min(unread, 99)}
          </b>
        )}
      </Link>
    </>
  )
}
