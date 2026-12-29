import { useSuspenseInfiniteQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Dither } from '~/components/dither/Dither'
import { Field } from '~/components/form/Field'
import { fieldError, FormError } from '~/components/form/FormError'
import { VisibilityChoice } from '~/components/form/VisibilityChoice'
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
    <section className="flex flex-col overflow-hidden rounded-3xl bg-volt text-white">
      <div className={`relative isolate min-h-36 lg:min-h-44 ${running ? 'flex-1' : ''}`}>
        <Dither frame="panel" kind="rays" seed="train" level={0.7} at={[0.62, 0.42]} bright moving clear="bottom" className="absolute inset-0 -z-10" />
      </div>
      <div className={`flex flex-col gap-5 p-5 pt-4 md:p-6 md:pt-4 ${running ? '' : 'flex-1'}`}>
        <div>
          <h2 className="display text-4xl">{t('create.train')}</h2>
          <p className="mt-2.5 text-base/snug text-pretty">
            {running ? t('create.running', { title: running.title ?? t('workout.untitled') }) : t('create.trainBody')}
          </p>
        </div>
        {running ? (
          <Link to="/w/$id" params={{ id: running.id }} className="btn btn-white mt-auto min-h-13 text-lg">
            {t('create.continue')}
          </Link>
        ) : (
          <form
            className="flex flex-1 flex-col gap-5"
            onSubmit={(event) => {
              event.preventDefault()
              start.run(String(new FormData(event.currentTarget).get('title')))
            }}
          >
            <Field name="title" label={t('create.title')} maxLength={80} required error={fieldError(start.error, 'title')} />
            <VisibilityChoice value={visibility} onChange={setVisibility} />
            <FormError error={start.error} />
            <button type="submit" aria-busy={start.pending} disabled={start.pending} className="btn btn-white mt-auto min-h-13 text-lg">
              {t('create.start')}
            </button>
          </form>
        )}
      </div>
    </section>
  )
}
