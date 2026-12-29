import type { InputHTMLAttributes, ReactNode } from 'react'
import { useId, useState } from 'react'
import { useSession } from '~/lib/session'
import type { ApiError, Visibility } from '~/lib/types'
import { Dither } from './Dither'

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }

export function Field({ label, hint, error, type, ...input }: FieldProps) {
  const id = useId()
  const { t } = useSession()
  const [shown, setShown] = useState(false)
  const note = error ?? hint
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <span className="relative">
        <input
          {...input}
          id={id}
          type={type === 'password' && shown ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? `${id}-note` : undefined}
          className="h-13 w-full rounded-lg border border-line bg-soft px-4 text-base transition-colors hover:border-mute aria-invalid:border-danger"
        />
        {type === 'password' && (
          <button
            type="button"
            onClick={() => setShown(!shown)}
            className="absolute inset-y-0 right-0 px-4 text-sm font-medium text-mute hover:text-ink"
          >
            {shown ? t('auth.hide') : t('auth.show')}
          </button>
        )}
      </span>
      {note && (
        <p id={`${id}-note`} className={`text-sm first-letter:uppercase ${error ? 'text-danger' : 'text-mute'}`}>
          {note}
        </p>
      )}
    </div>
  )
}

export function FormError({ error }: { error: ApiError | null | undefined }) {
  const { t } = useSession()
  if (!error || error.fields) return null
  return (
    <p role="alert" className="rounded-lg bg-danger/10 px-4.5 py-3">
      {error.message || t('error.offline')}
    </p>
  )
}

export const fieldError = (error: ApiError | null | undefined, field: string) => error?.fields?.[field]?.[0]?.message

export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="relative isolate flex flex-1 justify-end">
      <Dither src="/photos/lifter.webp" focus="30% 0%" clear="right top" className="absolute inset-y-0 left-0 -z-10 w-3/5 max-lg:hidden" />
      <div className="mx-auto w-full max-w-md px-4 pt-24 pb-10 lg:mx-0 lg:mr-[8vw] lg:self-center">
        <h1 className="display mb-8 text-5xl sm:text-6xl">{title}</h1>
        {children}
      </div>
    </section>
  )
}

export const INPUT =
  'w-full rounded-lg border border-line bg-soft px-4 text-base transition-colors placeholder:text-mute hover:border-mute'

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
  const { t } = useSession()
  const options = (['public', 'followers', 'private'] as const).map((key) => [key, t(`privacy.${key}`)] as const)
  return <Choice label={t('create.who')} value={value} options={options} onChange={onChange} />
}
