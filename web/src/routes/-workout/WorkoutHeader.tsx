import { Link } from '@tanstack/react-router'
import { Avatar } from '~/components/Avatar'
import { useSession } from '~/features/session/useSession'
import { LiveBadge } from '~/features/workouts/Badges'
import type { Workout } from '~/features/workouts/types'

export function WorkoutHeader({ workout, viewers }: { workout: Workout; viewers: number }) {
  const { t } = useSession()
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <Avatar person={workout.user} className="size-12 text-lg" />
        <div>
          <Link to="/@{$username}" params={{ username: workout.user.username }} className="font-semibold hover:underline">
            {workout.user.name}
          </Link>
          <h1 className="break-words">{workout.title ?? t('workout.untitled')}</h1>
        </div>
      </div>
      {workout.live && (
        <div className="flex items-center gap-2">
          <LiveBadge />
          {viewers > 0 && (
            <span className="rounded-md bg-page px-2.5 py-1 text-sm font-semibold">
              {t('workout.watching', { count: viewers })}
            </span>
          )}
        </div>
      )}
    </header>
  )
}
