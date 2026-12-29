import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { Icon } from '~/components/Icon'
import { homesKey } from '~/features/feed/keys'
import { talkKey } from '~/features/floor/keys'
import { conversationsKey } from '~/features/messages/keys'
import { conversationsQuery } from '~/features/messages/queries'
import { notificationsKey } from '~/features/notifications/keys'
import { unreadQuery } from '~/features/notifications/queries'
import type { Notification } from '~/features/notifications/types'
import { announce } from '~/features/posts/birth/births'
import { addPost, type Edit, editPost, removePost } from '~/features/posts/cache'
import type { Post } from '~/features/posts/types'
import { useSession } from '~/features/session/useSession'
import { useChannel } from '~/lib/channel/useChannel'
import { useRefresh } from '~/lib/useRefresh'
import { Notice } from './Notice'
import { TOOL } from './styles'

export function Inbox() {
  const { t, account } = useSession()
  const client = useQueryClient()
  const refresh = useRefresh()
  const { data: unread } = useQuery(unreadQuery)
  const { data: conversations } = useQuery(conversationsQuery)
  const waiting = conversations?.some((conversation) => conversation.unread_count > 0)
  const count = (value: number) => client.setQueryData(unreadQuery.queryKey, value)
  const [notice, setNotice] = useState<Notification | null>(null)
  const joined = useRef(false)
  const homes = () => void refresh(homesKey)
  const talks = () => void refresh(conversationsKey)
  useChannel('me', {
    onJoin: ({ unread_notifications }: { unread_notifications: number }) => {
      count(unread_notifications)
      if (joined.current) void refresh(homesKey, conversationsKey, notificationsKey)
      joined.current = true
    },
    on: {
      'notification.created': ({ notification, unread_count }: { notification: Notification; unread_count: number }) => {
        count(unread_count)
        const talk = notification.circle_id && client.getQueryCache().find({ queryKey: talkKey(notification.circle_id) })
        if (!talk || !talk.isActive() || document.hidden) setNotice(notification)
        void refresh(notificationsKey)
      },
      'notifications.read': ({ unread_count }: { unread_count: number }) => count(unread_count),
      'message.deleted': talks,
      'conversation.created': talks,
      'conversation.updated': talks,
      'conversation.read': talks,
      'post.created': ({ post }: { post: Post }) => {
        announce(post.id, post.user.id === account?.id)
        addPost(client, post)
      },
      'post.updated': (edit: Edit) => editPost(client, edit),
      'post.deleted': ({ id }: { id: string }) => removePost(client, id),
      'workout.started': homes,
      'workout.finished': homes,
      'workout.deleted': homes,
      'workout.pr': homes,
      'relations.updated': homes,
    },
  })
  return (
    <>
      <Notice notice={notice} onDone={() => setNotice(null)} />
      <Link to="/floor" aria-label={t('nav.floor')} title={t('nav.floor')} className={`${TOOL} lg:hidden`}>
        <Icon name="circles" />
      </Link>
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
