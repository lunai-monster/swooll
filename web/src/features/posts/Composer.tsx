import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { VisibilityChoice } from '~/components/form/Choice'
import { FormError } from '~/components/form/FormError'
import { INPUT } from '~/components/form/input'
import { Icon } from '~/components/Icon'
import { ACCEPT, upload } from '~/features/media/upload'
import { useSession } from '~/features/session/useSession'
import { useAction } from '~/lib/useAction'
import type { Visibility } from '~/lib/visibility'
import { createPost } from './functions'

type Pick = { file: File; url: string }

export function Composer({ compact = false, narrow = false }: { compact?: boolean; narrow?: boolean }) {
  const { t } = useSession()
  const row = compact && !narrow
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
      if (!compact) return navigate({ to: '/p/$id', params: { id: post.id } })
      setBody('')
      setFiles([])
    },
  )
  const error = publish.error?.code === 'upload_failed' ? { ...publish.error, message: t('create.uploadFailed') } : publish.error
  const picker = (
    <label className="btn btn-soft shrink-0 max-sm:px-3.5 justify-self-start has-focus-visible:outline-2 has-focus-visible:outline-glow">
      <Icon name="photo" />
      <span className={compact ? 'max-sm:sr-only' : ''}>{t('create.media')}</span>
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
  )
  const submit = (
    <button
      type="submit"
      disabled={publish.pending || (!body.trim() && files.length === 0)}
      className={`btn btn-main ${compact ? 'ml-auto max-sm:px-3.5' : 'min-h-13 text-lg'}`}
    >
      {publish.pending ? t('create.publishing') : t('create.publish')}
    </button>
  )
  return (
    <form
      className={`grid grid-cols-[minmax(0,1fr)] ${compact ? 'gap-3' : 'gap-5'} ${row ? 'xl:grid-cols-[minmax(0,1fr)_auto]' : ''}`}
      onSubmit={(event) => {
        event.preventDefault()
        publish.run()
      }}
    >
      <textarea
        aria-label={t('create.body')}
        placeholder={t('create.body')}
        maxLength={2000}
        rows={compact ? 1 : 6}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        className={
          compact
            ? 'field-sizing-content max-h-72 w-full resize-none bg-transparent py-2 text-xl/normal prose outline-none placeholder:text-mute'
            : `${INPUT} resize-y py-3.5 text-xl/snug`
        }
      />
      {files.length > 0 && (
        <ul className={`grid grid-cols-3 gap-2 sm:grid-cols-4 ${row ? 'xl:col-span-2 xl:grid-cols-8' : ''}`}>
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
      {!compact && picker}
      {!compact && <VisibilityChoice value={visibility} onChange={setVisibility} />}
      <div className={`empty:hidden ${row ? 'xl:col-span-2' : ''}`}>
        <FormError error={error} />
      </div>
      {compact ? (
        <div className={`flex items-center gap-2 ${row ? 'xl:col-start-2 xl:row-start-1' : ''}`}>
          {picker}
          <select
            aria-label={t('create.who')}
            value={visibility}
            onChange={(event) => setVisibility(event.target.value as Visibility)}
            className="h-11 min-w-0 rounded-lg max-sm:flex-1 bg-soft px-3 font-semibold"
          >
            {(['public', 'followers', 'private'] as const).map((key) => (
              <option key={key} value={key}>
                {t(`privacy.${key}`)}
              </option>
            ))}
          </select>
          {submit}
        </div>
      ) : (
        submit
      )}
    </form>
  )
}
