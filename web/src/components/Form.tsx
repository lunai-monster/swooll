import type { InputHTMLAttributes, ReactNode } from 'react'
import { useId, useState } from 'react'
import { useSession } from '~/lib/session'
import type { ApiError } from '~/lib/types'
import { PlateFace } from './PlateFace'

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }

export function Field({ label, hint, error, type, ...input }: FieldProps) {
  const id = useId()
  const { t } = useSession()
  const [shown, setShown] = useState(false)
  const note = error ?? hint
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <span className="relative">
        <input
          {...input}
          id={id}
          type={type === 'password' && shown ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? `${id}-note` : undefined}
          className="h-13 w-full rounded-md border border-edge bg-floor px-4 text-lg transition-colors hover:border-steel aria-invalid:border-glow"
        />
        {type === 'password' && (
          <button
            type="button"
            onClick={() => setShown(!shown)}
            className="absolute inset-y-0 right-0 px-4 text-sm font-semibold text-mute hover:text-chalk"
          >
            {shown ? t('auth.hide') : t('auth.show')}
          </button>
        )}
      </span>
      {note && (
        <p id={`${id}-note`} className={`text-sm first-letter:uppercase ${error ? 'text-glow' : 'text-mute'}`}>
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
    <p role="alert" className="rounded-md bg-red/20 px-4 py-3">
      {error.message || t('error.offline')}
    </p>
  )
}

export const fieldError = (error: ApiError | null | undefined, field: string) => error?.fields?.[field]?.[0]?.message

export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="knurl relative flex-1 overflow-clip">
      <PlateFace className="pointer-events-none absolute top-1/2 left-[60%] w-[45rem] max-w-none -translate-y-1/2 max-lg:hidden" />
      <section className="wrap relative py-10 lg:py-16">
        <div className="max-w-md">
          <h1 className="display mb-8 text-5xl sm:text-6xl">{title}</h1>
          {children}
        </div>
      </section>
    </div>
  )
}
