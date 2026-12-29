import { useState } from 'react'
import { Dither } from '~/components/dither/Dither'
import { useSession } from '~/features/session/useSession'
import { VISIBILITIES, type Visibility } from '~/lib/visibility'

const REACH = { public: 0.85, followers: 0.3, private: 0 }

export function Privacy() {
  const { t } = useSession()
  const [level, setLevel] = useState<Visibility>('followers')
  return (
    <section className="relative isolate flex min-h-120 flex-col justify-between overflow-hidden panel p-6 md:p-8 lg:col-span-5">
      <Dither frame="panel" kind="ripple" seed="privacy" level={REACH[level]} at={[0.5, 0.5]} clear="bottom top" moving className="absolute inset-0 -z-10" />
      <h2 className="display max-w-[10ch] text-5xl">{t('privacy.title')}</h2>
      <div>
        <p className="mb-4 min-h-12 max-w-[36ch] text-lg/snug" aria-live="polite">
          {t(`privacy.${level}Body`)}
        </p>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-soft p-1">
          {VISIBILITIES.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={level === value}
              onClick={() => setLevel(value)}
              className="min-h-11 truncate rounded-md px-1 font-semibold text-mute aria-pressed:bg-white aria-pressed:text-page"
            >
              {t(`privacy.${value}`)}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
