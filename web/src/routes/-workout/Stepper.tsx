import { useState } from 'react'
import { useSession } from '~/features/session/useSession'
import { number } from '~/lib/format'

export function Stepper({ label, value, step, min, onChange }: { label: string; value: number; step: number; min: number; onChange: (value: number) => void }) {
  const { t, locale } = useSession()
  const [draft, setDraft] = useState<string | null>(null)
  const key = 'grid size-12 shrink-0 place-items-center rounded-lg bg-soft text-2xl hover:bg-line active:scale-95'
  return (
    <div>
      <p className="mb-1.5 text-sm text-mute">{label}</p>
      <div className="flex items-center gap-1">
        <button type="button" aria-label={t('log.less', { label })} className={key} onClick={() => onChange(Math.max(min, value - step))}>
          −
        </button>
        <input
          aria-label={label}
          inputMode="decimal"
          value={draft ?? number(value, locale).replace(/\s/g, '')}
          onFocus={(event) => {
            setDraft(String(value))
            event.target.select()
          }}
          onChange={(event) => {
            setDraft(event.target.value)
            const next = Number(event.target.value.replace(',', '.'))
            if (event.target.value && next >= min) onChange(next)
          }}
          onBlur={() => setDraft(null)}
          className="h-12 w-full min-w-0 rounded-lg bg-transparent text-center text-2xl font-semibold"
        />
        <button type="button" aria-label={t('log.more', { label })} className={key} onClick={() => onChange(value + step)}>
          +
        </button>
      </div>
    </div>
  )
}
