import { useQueryClient, useSuspenseInfiniteQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { Composer } from '~/components/Composer'
import { Dither } from '~/components/Dither'
import { Field, fieldError, FormError, VisibilityChoice } from '~/components/Form'
import { privateHead, requireAccount } from '~/lib/guard'
import { homeQuery } from '~/lib/queries'
import { useSession } from '~/lib/session'
import type { Visibility } from '~/lib/types'
import { useAction } from '~/lib/useAction'
import { startWorkout } from '~/server/functions'

export const Route = createFileRoute('/new')({
  beforeLoad: requireAccount,
  loader: ({ context: { queryClient } }) => queryClient.ensureInfiniteQueryData(homeQuery(false)),
  head: privateHead('nav.new'),
  component: Create,
})

function Train() {
  const { t, account } = useSession()
  const client = useQueryClient()
  const navigate = useNavigate()
  const { data } = useSuspenseInfiniteQuery(homeQuery(false))
  const running = data.live.find((workout) => workout.user.id === account?.id)
  const [visibility, setVisibility] = useState<Visibility>('followers')
  const start = useAction(
    (title: string) => startWorkout({ data: { title, visibility } }),
    async (workout) => {
      await client.invalidateQueries({ queryKey: ['home'] })
      await navigate({ to: '/w/$id', params: { id: workout.id } })
    },
  )
  return (
    <section className="relative isolate flex flex-col justify-end gap-7 overflow-hidden px-4 pt-72 pb-8 md:px-8 lg:min-h-dvh">
      <Dither kind="rays" seed="train" level={0.7} at={[0.7, 0.34]} bright moving clear="bottom top" className="absolute inset-0 -z-10" />
      <div>
        <h2 className="display text-[clamp(3.500rem,7.500vw,8rem)]">{t('create.train')}</h2>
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
          <button type="submit" disabled={start.pending} className="btn btn-white min-h-13 text-lg">
            {t('create.start')}
          </button>
        </form>
      )}
    </section>
  )
}

function Create() {
  const { t } = useSession()
  return (
    <div className="grid flex-1 lg:grid-cols-2">
      <h1 className="sr-only">{t('nav.new')}</h1>
      <Train />
      <section className="flex flex-col justify-end gap-5 px-4 pt-14 pb-8 md:px-8 lg:pt-28">
        <h2 className="display text-[clamp(3rem,5vw,5rem)]">{t('create.post')}</h2>
        <Composer />
      </section>
    </div>
  )
}
