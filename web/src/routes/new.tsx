import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Dither } from '~/components/Dither'
import { Field, fieldError, FormError, INPUT, VisibilityChoice } from '~/components/Form'
import { Icon } from '~/components/Icon'
import { privateHead, requireAccount } from '~/lib/guard'
import { homeQuery } from '~/lib/queries'
import { useSession } from '~/lib/session'
import type { Visibility } from '~/lib/types'
import { ACCEPT, upload } from '~/lib/upload'
import { useAction } from '~/lib/useAction'
import { createPost, startWorkout } from '~/server/functions'

export const Route = createFileRoute('/new')({
  beforeLoad: requireAccount,
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(homeQuery(false)),
  head: privateHead('nav.new'),
  component: Create,
})

function Train() {
  const { t, account } = useSession()
  const client = useQueryClient()
  const navigate = useNavigate()
  const { data } = useSuspenseQuery(homeQuery(false))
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

type Pick = { file: File; url: string }

function Composer() {
  const { t } = useSession()
  const client = useQueryClient()
  const navigate = useNavigate()
  const [body, setBody] = useState('')
  const [files, setFiles] = useState<Pick[]>([])
  const [visibility, setVisibility] = useState<Visibility>('public')
  useEffect(() => () => files.forEach(({ url }) => URL.revokeObjectURL(url)), [])
  const publish = useAction(
    async () => {
      const media_ids: string[] = []
      for (const { file } of files) {
        const media = await upload(file)
        if (!media.ok) return media
        media_ids.push(media.data.id)
      }
      return createPost({ data: { body: body.trim(), visibility, media_ids } })
    },
    async (post) => {
      await client.invalidateQueries({ queryKey: ['home'] })
      await navigate({ to: '/p/$id', params: { id: post.id } })
    },
  )
  const error = publish.error?.code === 'upload_failed' ? { ...publish.error, message: t('create.uploadFailed') } : publish.error
  return (
    <section className="flex flex-col justify-end px-4 pt-14 pb-8 md:px-8 lg:pt-28">
      <form
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault()
          publish.run()
        }}
      >
        <h2 className="display text-[clamp(3rem,5vw,5rem)]">{t('create.post')}</h2>
        <textarea
          aria-label={t('create.body')}
          placeholder={t('create.body')}
          maxLength={2000}
          rows={6}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          className={`${INPUT} resize-y py-3.5 text-xl/snug`}
        />
        {files.length > 0 && (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {files.map(({ file, url }) => (
              <li key={url} className="relative">
                {file.type.startsWith('video/') ? (
                  <video src={url} muted className="aspect-square w-full rounded-lg object-cover" />
                ) : (
                  <img src={url} alt={file.name} className="aspect-square w-full rounded-lg object-cover" />
                )}
                <button
                  type="button"
                  aria-label={t('create.remove', { name: file.name })}
                  onClick={() => {
                    URL.revokeObjectURL(url)
                    setFiles((all) => all.filter((item) => item.url !== url))
                  }}
                  className="absolute top-1.5 right-1.5 grid size-9 place-items-center rounded-md bg-page/85 hover:bg-page"
                >
                  <Icon name="close" className="size-5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <label className="btn btn-soft justify-self-start has-focus-visible:outline-2 has-focus-visible:outline-glow">
          <Icon name="photo" />
          {t('create.media')}
          <input
            type="file"
            multiple
            accept={ACCEPT}
            className="sr-only"
            onChange={(event) => {
              const added = [...(event.target.files ?? [])].map((file) => ({ file, url: URL.createObjectURL(file) }))
              event.target.value = ''
              setFiles((all) => [...all, ...added].slice(0, 10))
            }}
          />
        </label>
        <VisibilityChoice value={visibility} onChange={setVisibility} />
        <FormError error={error} />
        <button
          type="submit"
          disabled={publish.pending || (!body.trim() && files.length === 0)}
          className="btn btn-main min-h-13 text-lg"
        >
          {publish.pending ? t('create.publishing') : t('create.publish')}
        </button>
      </form>
    </section>
  )
}

function Create() {
  const { t } = useSession()
  return (
    <div className="grid flex-1 lg:grid-cols-2">
      <h1 className="sr-only">{t('nav.new')}</h1>
      <Train />
      <Composer />
    </div>
  )
}
