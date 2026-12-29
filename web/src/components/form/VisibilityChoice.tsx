import { useEffect, useLayoutEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Icon } from '~/components/Icon'
import { VISIBILITIES, type Visibility } from '~/lib/visibility'
import { mountReach } from './reach'

export const LOOK = {
  public: { icon: 'globe', move: 'whirl', reach: 1.5 },
  followers: { icon: 'people', move: 'hop', reach: 0.24 },
  private: { icon: 'lock', move: 'latch', reach: 0 },
} as const

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export function VisibilityChoice({ value, onChange }: { value: string; onChange: (value: Visibility) => void }) {
  const { t } = useTranslation()
  const canvas = useRef<HTMLCanvasElement>(null)
  const core = useRef<HTMLElement>(null)
  const light = useRef<ReturnType<typeof mountReach>>(null)
  const moved = useRef(false)
  const picked = Math.max(0, VISIBILITIES.findIndex((key) => key === value))
  const current = VISIBILITIES[picked] ?? 'public'

  useBrowserLayoutEffect(() => {
    if (!canvas.current || !core.current) return
    const mounted = mountReach(canvas.current, core.current, VISIBILITIES.length)
    light.current = mounted
    return () => {
      mounted.destroy()
      light.current = null
      moved.current = false
    }
  }, [])
  useBrowserLayoutEffect(() => {
    light.current?.go(picked, LOOK[current].reach, moved.current)
    moved.current = true
  }, [picked, current])

  return (
    <div>
      <p className="mb-2 font-medium">{t('create.who')}</p>
      <div role="group" aria-label={t('create.who')} className="relative isolate overflow-hidden rounded-2xl bg-page text-ink">
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-22 w-full [image-rendering:pixelated]" />
        <i
          ref={core}
          aria-hidden="true"
          className="absolute top-5 -left-6 -z-10 size-12 rounded-full bg-white opacity-0 will-change-transform"
        />
        <div className="grid grid-cols-3">
          {VISIBILITIES.map((key) => {
            const on = key === current
            return (
              <button
                key={key}
                type="button"
                aria-pressed={on}
                onClick={() => !on && onChange(key)}
                className="group grid min-w-0 touch-manipulation justify-items-center text-mute transition-colors duration-300 hover:text-ink aria-pressed:text-white"
              >
                <span className="grid h-22 w-full place-items-center text-white transition-colors duration-200 group-aria-pressed:text-page">
                  <span className="transition-[scale] duration-520 ease-spring group-hover:scale-115 group-active:scale-85">
                    <Icon key={String(on)} name={LOOK[key].icon} className={`size-6 ${on ? LOOK[key].move : ''}`} />
                  </span>
                </span>
                <span className="max-w-full truncate px-1 pt-2.5 text-[0.938rem]/5 font-semibold">{t(`privacy.${key}`)}</span>
              </button>
            )
          })}
        </div>
        <div className="grid px-3 pt-0.5 pb-3 text-center text-sm text-mute" aria-live="polite">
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
