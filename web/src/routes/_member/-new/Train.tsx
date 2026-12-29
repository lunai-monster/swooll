import { useSuspenseInfiniteQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Dither } from '~/components/dither/Dither'
import { VisibilityChoice } from '~/components/form/VisibilityChoice'
import { Field } from '~/components/form/Field'
import { fieldError, FormError } from '~/components/form/FormError'
import { homesKey } from '~/features/feed/keys'
import { homeQuery } from '~/features/feed/queries'
import { useSession } from '~/features/session/useSession'
import { startWorkout } from '~/features/workouts/workouts.functions'
import { useAction } from '~/lib/useAction'
import { useRefresh } from '~/lib/useRefresh'
import type { Visibility } from '~/lib/visibility'

export function Train() {
  const { t, account } = useSession()
  const refresh = useRefresh()
  const navigate = useNavigate()
  const { data } = useSuspenseInfiniteQuery(homeQuery(false))
  const running = data.live.find((workout) => workout.user.id === account?.id)
  const [visibility, setVisibility] = useState<Visibility>('followers')
  const start = useAction(
    (title: string) => startWorkout({ data: { title, visibility } }),
    async (workout) => {
      await refresh(homesKey)
      await navigate({ to: '/w/$id', params: { id: workout.id } })
    },
  )
  return (
    <section className="relative isolate flex flex-col justify-end gap-7 overflow-hidden px-4 pt-72 pb-8 md:px-8 lg:min-h-dvh">
      <Dither frame="half" kind="rays" seed="train" level={0.7} at={[0.7, 0.34]} bright moving clear="bottom top" className="absolute inset-0 -z-10" />
      <div>
        <h2 className="display text-hero">{t('create.train')}</h2>
        <p className="mt-4 max-w-[38ch] text-lg/snug">
          {running ? t('create.running', { title: running.title ?? t('workout.untitled') }) : t('create.trainBody')}
        </p>
      </div>
      {running ? (
        <Link to="/w/$id" params={{ id: running.id }} className="btn btn-white min-h-13 self-start px-7 text-lg">
          {t('create.continue')}
        </Link>
      ) : (
        <form
          className="grid max-w-lg gap-5 rounded-card bg-page p-5"
          onSubmit={(event) => {
            event.preventDefault()
            start.run(String(new FormData(event.currentTarget).get('title')))
          }}
        >
          <Field name="title" label={t('create.title')} maxLength={80} required error={fieldError(start.error, 'title')} />
          <VisibilityChoice value={visibility} onChange={setVisibility} />
          <FormError error={start.error} />
          <button type="submit" aria-busy={start.pending} disabled={start.pending} className="btn btn-white min-h-13 text-lg">
            {t('create.start')}
          </button>
        </form>
      )}
    </section>
  )
}
