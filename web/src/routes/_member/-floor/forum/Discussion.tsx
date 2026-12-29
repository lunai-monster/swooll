import { useQueryClient } from '@tanstack/react-query'
import { Avatar } from '~/components/Avatar'
import { Icon } from '~/components/Icon'
import type { Soul } from '~/features/floor/crowd'
import { talkQuery } from '~/features/floor/queries'
import { type Circle, isUnread, spokenAt } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { plain } from '~/features/text/parse'
import { ago } from '~/lib/format'
import type { Echo } from '../useFloor'

const FACES = 3
const NOBODY = { name: '·', username: '', avatar_url: null }

type Props = { circle: Circle; here: boolean; people: Soul[]; echo: Echo | undefined; onEnter: () => void }

export function Discussion({ circle, here, people, echo, onEnter }: Props) {
  const { t, locale } = useSession()
  const client = useQueryClient()
  const unread = !here && isUnread(circle)
  const last = circle.last_remark
  return (
    <li>
      <button
        type="button"
        aria-current={here || undefined}
        onClick={onEnter}
        onPointerEnter={() => void client.query({ ...talkQuery(circle.id), staleTime: 'static' }).catch(() => {})}
        className="press group grid w-full grid-cols-[2.250rem_minmax(0,1fr)] gap-x-3 rounded-xl px-3 py-2.5 text-left hover:bg-soft aria-[current]:bg-soft"
      >
        <Avatar person={circle.user ?? NOBODY} className="mt-0.5 size-9 text-sm" />
        <span className="min-w-0">
          <span className="flex items-start gap-2">
            {circle.pinned && <Icon name="pin" className="mt-0.5 size-4.5 text-glow" />}
            <span className={`min-w-0 flex-1 leading-snug text-pretty [overflow-wrap:anywhere] ${unread || here ? 'font-semibold' : 'font-medium text-ink/90'}`}>{circle.title}</span>
            {unread && (
              <i className="pop mt-1.5 size-2.5 shrink-0 rounded-full bg-glow">
                <span className="sr-only">{t('floor.unread')}</span>
              </i>
            )}
          </span>
          {last && (
            <span key={echo?.remark_id} className={`mt-0.5 block truncate text-sm ${echo ? 'drop text-glow' : 'text-mute'}`}>
              {last.user.name.split(' ')[0]}: {plain(last.body ?? '').replaceAll('\n', ' ') || t('floor.attached')}
            </span>
          )}
          <span className="mt-1 flex min-h-6 items-center justify-between gap-2 text-sm text-mute">
            <span>
              {t('floor.remarks', { count: circle.remarks_count })} · {ago(spokenAt(circle), locale)}
            </span>
            {people.length > 0 && (
              <span role="img" aria-label={t('floor.people', { count: people.length })} className="flex -space-x-1">
                {people.slice(0, FACES).map(({ user }) => (
                  <Avatar key={user.id} person={user} className="pop size-6 text-[0.688rem] outline-2 outline-page" />
                ))}
              </span>
            )}
          </span>
        </span>
      </button>
    </li>
  )
}
