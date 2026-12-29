import { Link } from '@tanstack/react-router'
import { Dither } from '~/components/dither/Dither'
import { useSession } from '~/features/session/useSession'
import type { Gym } from './types'

export function GymTile({ gym, className = '' }: { gym: Gym; className?: string }) {
  const { t } = useSession()
  return (
    <Link
      to="/gyms/$id"
      params={{ id: gym.id }}
      data-morph={`gym-${gym.id}`}
      className={`relative isolate flex h-full min-h-64 flex-col justify-between overflow-hidden rounded-3xl bg-card p-5 md:p-6 ${className}`}
    >
      <Dither
        kind="ripple"
        seed={gym.id}
        level={gym.active_count / 8}
        at={[0.78, 0.62]}
        clear="left"
        moving={gym.active_count > 0}
        className="absolute inset-0 -z-10"
      />
      <span>
        <span className="block max-w-[16ch] text-3xl/tight title">{gym.name}</span>
        <span className="mt-1 block">{[gym.city, gym.region].filter(Boolean).join(', ')}</span>
      </span>
      <span>
        <span className="figure block text-8xl">{gym.active_count}</span>
        <span className="mt-1 block">{t('gyms.here', { count: gym.active_count })}</span>
      </span>
    </Link>
  )
}
