import { Link } from '@tanstack/react-router'
import { Avatar } from '~/components/Avatar'
import type { Soul } from '~/features/floor/crowd'
import { titleOf } from '~/features/floor/topics'
import type { Circle } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'

function Group({ title, souls, where }: { title: string; souls: Soul[]; where: (soul: Soul) => string | undefined }) {
  const { t } = useSession()
  if (souls.length === 0) return null
  return (
    <section>
      <h3 className="px-3 pt-4 pb-1 text-sm font-semibold text-mute">
        {title} · {souls.length}
      </h3>
      <ul>
        {souls.map((soul) => (
          <li key={soul.user.id}>
            <Link to="/@{$username}" params={{ username: soul.user.username }} className="press flex items-center gap-3 rounded-xl px-3 py-1.5 hover:bg-soft">
              <span className="relative">
                <Avatar person={soul.user} className="size-9 text-sm" />
                <i className={`absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-page bg-glow ${soul.training ? 'beat' : ''}`} />
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block truncate font-semibold">{soul.user.name}</span>
                <span className="block truncate text-sm text-mute">{soul.training ? t('floor.training') : where(soul)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function People({ souls, circles, chosen }: { souls: Soul[]; circles: Circle[]; chosen: string | null }) {
  const { t } = useSession()
  const here = souls.filter(({ circle_id }) => chosen !== null && circle_id === chosen)
  const placeOf = (id: string | null) => {
    const circle = circles.find((circle) => circle.id === id)
    return circle ? titleOf(t, circle) : t('floor.walking')
  }
  const around = souls.filter((soul) => !here.includes(soul))
  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <Group title={t('floor.here')} souls={here} where={({ user }) => `@${user.username}`} />
      <Group title={t('floor.around')} souls={around} where={({ circle_id }) => placeOf(circle_id)} />
    </div>
  )
}
