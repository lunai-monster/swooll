import type { InputHTMLAttributes, ReactNode } from 'react'
import { useId, useState } from 'react'
import { useSession } from '~/lib/session'
import type { ApiError } from '~/lib/types'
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
    <section className="grid flex-1 lg:grid-cols-2">
      <div className="relative max-lg:hidden">
        <Dither src="/photos/lifter.webp" focus="35% 0%" className="absolute inset-0" />
      </div>
      <div className="mx-auto w-full max-w-md self-center px-4 py-8 md:py-12">
        <h1 className="display mb-7 text-4xl">{title}</h1>
        {children}
      </div>
    </section>
  )
}
