import { Link } from '@tanstack/react-router'
import type { Circle } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { plain } from '~/features/text/parse'
import { dayAndMonth } from '~/lib/format'

export function Intro({ circle, empty }: { circle: Circle; empty: boolean }) {
  const { t, locale } = useSession()
  const date = dayAndMonth(new Date(circle.created_at), locale)
  return (
    <div className="px-3 pt-8 pb-3">
      <h3 className={`display max-w-[18ch] [overflow-wrap:anywhere] ${empty ? 'text-4xl md:text-5xl' : 'text-3xl'}`}>{circle.title}</h3>
      <p className="mt-3 text-mute">
        {circle.user ? t('floor.opened', { name: circle.user.name, date }) : date}
        {empty && ` ${t('floor.first')}`}
      </p>
      {circle.origin && (
        <Link to="/floor" search={{ c: circle.origin.circle_id }} viewTransition={false} className="group/origin mt-5 block max-w-xl border-l-4 border-glow pl-4">
          <span className="line-clamp-3 [overflow-wrap:anywhere]">{plain(circle.origin.body ?? '') || t('chat.media')}</span>
          <span className="mt-1 block text-sm text-mute group-hover/origin:text-glow">{t('floor.born', { name: circle.origin.user.name })}</span>
        </Link>
      )}
    </div>
  )
}
