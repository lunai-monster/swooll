import { useTranslation } from 'react-i18next'
import { VISIBILITIES, type Visibility } from '~/lib/visibility'

export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: readonly (readonly [T, string])[]
  onChange: (value: T) => void
}) {
  const picked = options.findIndex(([key]) => key === value)
  return (
    <div>
      <p className="mb-2 font-medium">{label}</p>
      <div role="group" aria-label={label} className="relative isolate flex gap-1 rounded-lg bg-soft p-1 text-ink">
        {picked >= 0 && (
          <i
            aria-hidden="true"
            className="absolute inset-y-1 left-1 -z-10 rounded-md bg-white transition-[translate] duration-450 ease-snap"
            style={{
              width: `calc((100% - 0.25rem) / ${options.length} - 0.25rem)`,
              translate: `calc(${picked} * (100% + 0.25rem))`,
            }}
          />
        )}
        {options.map(([key, name]) => (
          <button
            key={key}
            type="button"
            aria-pressed={value === key}
            onClick={() => onChange(key)}
            className="press min-h-10 flex-1 truncate rounded-md px-2 font-semibold text-mute hover:text-ink aria-pressed:text-page"
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  )
}

export function VisibilityChoice({ value, onChange }: { value: Visibility; onChange: (value: Visibility) => void }) {
  const { t } = useTranslation()
  const options = VISIBILITIES.map((key) => [key, t(`privacy.${key}`)] as const)
  return <Choice label={t('create.who')} value={value} options={options} onChange={onChange} />
}
