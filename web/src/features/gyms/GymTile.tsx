import { Link } from '@tanstack/react-router'
import { Dither } from '~/components/dither/Dither'
import { useSession } from '~/features/session/useSession'
import { placeOf, spotOf } from './gyms'
import type { Gym } from './types'

export function GymTile({ gym, wide = false, className = '' }: { gym: Gym; wide?: boolean; className?: string }) {
  const { t } = useSession()
  return (
    <Link
      to="/gyms/$id"
      params={{ id: gym.id }}
      data-morph={`gym-${gym.id}`}
      className={`relative isolate flex h-full min-h-64 flex-col justify-between overflow-hidden rounded-3xl bg-card p-5 md:p-6 ${className}`}
    >
      <Dither frame={wide ? 'lead' : 'gym'}
        kind="ripple"
        seed={gym.id}
        level={gym.active_count / 8}
        at={spotOf(gym.id)}
        clear="left"
        className="absolute inset-0 -z-10"
      />
      <span>
        <span className="quiet block text-3xl/tight title max-w-[16ch]">{gym.name}</span>
        <span className="quiet mt-1 block text-mute">{placeOf(gym)}</span>
      </span>
      {gym.active_count > 0 ? (
        <span>
          <span className="quiet figure block text-8xl">{gym.active_count}</span>
          <span className="quiet mt-1 block">{t('gyms.here', { count: gym.active_count })}</span>
        </span>
      ) : (
        <span className="quiet text-mute">{t('gyms.calm')}</span>
      )}
    </Link>
  )
}
