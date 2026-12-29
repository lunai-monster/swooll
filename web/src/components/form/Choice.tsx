import { useTranslation } from 'react-i18next'
import type { Visibility } from '~/lib/visibility'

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
  return (
    <div>
      <p className="mb-2 font-medium">{label}</p>
      <div role="group" aria-label={label} className="flex gap-1 rounded-lg bg-soft p-1 text-ink">
        {options.map(([key, name]) => (
          <button
            key={key}
            type="button"
            aria-pressed={value === key}
            onClick={() => onChange(key)}
            className="min-h-10 flex-1 truncate rounded-md px-2 font-semibold text-mute aria-pressed:bg-white aria-pressed:text-page"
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
  const options = (['public', 'followers', 'private'] as const).map((key) => [key, t(`privacy.${key}`)] as const)
  return <Choice label={t('create.who')} value={value} options={options} onChange={onChange} />
}
