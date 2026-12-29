import { useRef } from 'react'
import { Icon } from '~/components/Icon'
import { FEWEST, MOST } from '~/features/floor/polls'
import { useSession } from '~/features/session/useSession'

type Props = { lines: string[]; onChange: (lines: string[]) => void; onCancel: () => void }

export function PollDraft({ lines, onChange, onCancel }: Props) {
  const { t } = useSession()
  const list = useRef<HTMLOListElement>(null)
  const shown = lines.length < MOST && lines.every((line) => line.trim()) ? [...lines, ''] : lines
  return (
    <section aria-label={t('floor.poll')} className="drop px-3 pt-1 pb-2">
      <header className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-glow">
          <Icon name="poll" className="size-4.5" />
          {t('floor.poll')}
        </h3>
        <button type="button" onClick={onCancel} aria-label={t('floor.unpoll')} className="press -mr-1.5 grid size-9 place-items-center rounded-lg text-mute hover:bg-line hover:text-ink">
          <Icon name="close" className="size-4" />
        </button>
      </header>
      <ol ref={list}>
        {shown.map((line, index) => (
          <li key={index} className="flex items-center gap-3 border-b border-line focus-within:border-glow">
            <span className="size-4 shrink-0 rounded-full border-2 border-mute" />
            <input
              value={line}
              maxLength={80}
              aria-label={t('floor.choice', { number: index + 1 })}
              placeholder={index < FEWEST ? t('floor.choice', { number: index + 1 }) : t('floor.another')}
              onChange={(event) => {
                const next = shown.map((other, at) => (at === index ? event.target.value : other))
                while (next.length > FEWEST && next.at(-1) === '') next.pop()
                onChange(next)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') onCancel()
                if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
                event.preventDefault()
                list.current?.querySelectorAll('input')[index + 1]?.focus()
              }}
              className="h-10 min-w-0 flex-1 bg-transparent outline-none placeholder:text-mute"
            />
          </li>
        ))}
      </ol>
    </section>
  )
}
