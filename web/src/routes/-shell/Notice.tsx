import { Link } from '@tanstack/react-router'
import { useEffect } from 'react'
import { Avatar } from '~/components/Avatar'
import type { Notification } from '~/features/notifications/types'
import { useSession } from '~/features/session/useSession'

const LASTS = 5000
const BOX = 'drop panel flex max-w-88 items-center gap-3 bg-soft py-3 pr-5 pl-3 shadow-2xl hover:bg-line'

export function Notice({ notice, onDone }: { notice: Notification | null; onDone: () => void }) {
  const { t } = useSession()
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(onDone, LASTS)
    return () => clearTimeout(timer)
  }, [notice])
  const content = notice && (
    <>
      <Avatar person={notice.actor} className="size-10 text-base" />
      <span className="min-w-0 leading-snug">
        <b className="font-semibold">{notice.actor.name}</b> {t(`activity.${notice.kind}`)}
      </span>
    </>
  )
  return (
    <div role="status" className="fixed top-20 right-4 left-4 z-30 flex justify-end md:right-8 md:left-auto empty:hidden">
      {notice &&
        (notice.post_id ? (
          <Link key={notice.id} to="/p/$id" params={{ id: notice.post_id }} onClick={onDone} className={BOX}>
            {content}
          </Link>
        ) : (
          <Link key={notice.id} to="/@{$username}" params={{ username: notice.actor.username }} onClick={onDone} className={BOX}>
            {content}
          </Link>
        ))}
    </div>
  )
}
