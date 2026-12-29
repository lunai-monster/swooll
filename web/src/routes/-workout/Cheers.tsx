import { Link } from '@tanstack/react-router'
import { useSession } from '~/features/session/useSession'
import type { Cheer } from './useWorkoutChannel'

const EMOJIS = ['💪', '🔥', '👏', '🚀', '🐐']

export function CheerButtons({ connected, onCheer }: { connected: boolean; onCheer: (emoji: string) => void }) {
  const { account, t } = useSession()
  if (!account)
    return (
      <Link to="/login" className="btn btn-main w-full">
        {t('workout.cheerLogin')}
      </Link>
    )
  return (
    <div role="group" aria-label={t('workout.cheer')} className="grid grid-cols-5 gap-2">
      {EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          disabled={!connected}
          aria-label={t('workout.cheerWith', { emoji })}
          onClick={() => onCheer(emoji)}
          className="grid h-14 place-items-center rounded-lg bg-volt text-3xl transition hover:bg-glow active:scale-90 disabled:opacity-40"
        >
          {emoji}
        </button>
      ))}
    </div>
  )
}

export function FlyingCheers({ cheers }: { cheers: Cheer[] }) {
  return (
    <>
      {cheers.map((cheer) => (
        <span
          key={cheer.key}
          aria-hidden="true"
          className="cheer pointer-events-none absolute bottom-24 text-6xl"
          style={{ left: `${cheer.left}%`, ['--turn' as string]: `${cheer.turn}deg` }}
        >
          {cheer.emoji}
        </span>
      ))}
    </>
  )
}
