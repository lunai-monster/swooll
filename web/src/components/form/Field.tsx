import { type InputHTMLAttributes, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }

export function Field({ label, hint, error, type, ...input }: FieldProps) {
  const id = useId()
  const { t } = useTranslation()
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
          className="h-13 w-full rounded-lg border border-line bg-soft px-4 text-base transition-colors hover:border-mute aria-invalid:shake aria-invalid:border-danger"
        />
        {type === 'password' && (
          <button
            type="button"
            onClick={() => setShown(!shown)}
            className="press absolute inset-y-0 right-0 px-4 text-sm font-medium text-mute hover:text-ink"
          >
            {shown ? t('auth.hide') : t('auth.show')}
          </button>
        )}
      </span>
      {note && (
        <p key={error} id={`${id}-note`} className={`drop text-sm first-letter:uppercase ${error ? 'text-danger' : 'text-mute'}`}>
          {note}
        </p>
      )}
    </div>
  )
}
