import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Icon } from '~/components/Icon'
import { VISIBILITIES, type Visibility } from '~/lib/visibility'

const LOOK = {
  public: { icon: 'globe', move: 'whirl' },
  followers: { icon: 'people', move: 'hop' },
  private: { icon: 'lock', move: 'latch' },
} as const

export function VisibilityChoice({ value, onChange }: { value: string; onChange: (value: Visibility) => void }) {
  const { t } = useTranslation()
  const [moves, setMoves] = useState(0)
  const picked = VISIBILITIES.findIndex((key) => key === value)
  return (
    <div>
      <p className="mb-2 font-medium">{t('create.who')}</p>
      <div role="group" aria-label={t('create.who')} className="rounded-2xl bg-page/55 p-1 text-ink ring-1 ring-line ring-inset">
        <div className="relative isolate grid grid-cols-3">
          <i
            aria-hidden="true"
            className={`absolute inset-y-0 left-0 -z-10 w-1/3 transition-[translate,opacity] duration-480 ease-snap ${picked < 0 ? 'opacity-0' : ''}`}
            style={{ translate: `${Math.max(0, picked) * 100}%` }}
          >
            <b key={moves} className={`block size-full rounded-xl bg-volt ${moves > 0 ? 'gel' : ''}`} />
          </i>
          {VISIBILITIES.map((key) => {
            const { icon, move } = LOOK[key]
            const on = key === value
            return (
              <button
                key={key}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  if (on) return
                  setMoves((count) => count + 1)
                  onChange(key)
                }}
                className="group grid min-w-0 touch-manipulation justify-items-center gap-1 rounded-xl px-1 pt-3 pb-2.5 text-sm font-semibold text-mute transition-colors duration-300 hover:text-ink aria-pressed:text-white"
              >
                <span className="transition-[scale,translate] duration-520 ease-spring group-hover:-translate-y-0.5 group-active:scale-85 group-aria-pressed:scale-110">
                  <Icon name={icon} className={`size-5.5 ${on && moves > 0 ? move : ''}`} />
                </span>
                <span className="max-w-full truncate">{t(`privacy.${key}`)}</span>
              </button>
            )
          })}
        </div>
        <div className="grid overflow-hidden px-2 pt-2 pb-1.5 text-center text-sm text-mute" aria-live="polite">
          {VISIBILITIES.map((key, index) => (
            <span
              key={key}
              aria-hidden={index !== picked}
              className={`col-start-1 row-start-1 truncate transition-[opacity,translate] ease-glide ${index === picked ? 'delay-100 duration-320' : 'duration-110'}`}
              style={index === picked ? undefined : { opacity: 0, translate: `${Math.sign(index - picked) * 1.5}rem` }}
            >
              {t(`audience.${key}`)}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
