import type { Remark } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { EmojiPicker } from './EmojiPicker'
import type { Deeds } from './useTalk'

const CHIP = 'press flex h-8 items-center gap-1.5 rounded-full px-2.5 text-sm font-semibold tabular-nums'

export function Reactions({ remark, react }: { remark: Remark; react: Deeds['react'] }) {
  const { t } = useSession()
  if (remark.reactions.length === 0) return null
  return (
    <div className="flex flex-wrap items-center gap-1 pt-1.5 pb-1">
      {remark.reactions.map(({ emoji, count, mine }) => (
        <button
          key={emoji}
          type="button"
          aria-pressed={mine}
          aria-label={t('floor.reacted', { emoji, count })}
          onClick={() => react(remark, emoji)}
          className={`pop ${CHIP} ${mine ? 'bg-volt text-white' : 'bg-line/70 hover:bg-line'}`}
        >
          <span className="text-base">{emoji}</span>
          <span key={count} className="tick-up">
            {count}
          </span>
        </button>
      ))}
      <EmojiPicker small onPick={(emoji) => react(remark, emoji)} className={`${CHIP} text-mute hover:bg-line hover:text-ink`} />
    </div>
  )
}
