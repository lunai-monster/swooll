import { useId } from 'react'
import { Icon } from '~/components/Icon'
import { useSession } from '~/features/session/useSession'

export function WorkoutName({ error }: { error?: string }) {
  const { t } = useSession()
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="font-medium">
        {t('create.title')}
      </label>
      <div className="group relative mt-1">
        <input
          id={id}
          name="title"
          maxLength={80}
          required
          autoComplete="off"
          placeholder={t('create.titleExample')}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-note` : undefined}
          className="h-13 w-full bg-transparent pr-9 text-2xl font-semibold tracking-[-0.02em] text-white caret-white outline-none placeholder:font-medium placeholder:text-white/70 aria-invalid:shake"
        />
        <Icon name="pencil" className="pointer-events-none absolute top-1/2 right-0 size-5 -translate-y-1/2 transition-opacity group-focus-within:opacity-0" />
        <i aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-white/45" />
        <i
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[3px] origin-left scale-x-0 rounded-full bg-white transition-transform duration-480 ease-glide group-focus-within:scale-x-100"
        />
      </div>
      {error && (
        <p key={error} id={`${id}-note`} className="drop mt-2 text-sm font-medium first-letter:uppercase">
          {error}
        </p>
      )}
    </div>
  )
}
