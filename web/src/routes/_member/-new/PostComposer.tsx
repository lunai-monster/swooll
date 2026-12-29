import { useNavigate } from '@tanstack/react-router'
import { FormError } from '~/components/form/FormError'
import { VisibilityMenu } from '~/components/form/VisibilityMenu'
import { Attachments } from '~/features/posts/composer/Attachments'
import { MediaPicker } from '~/features/posts/composer/MediaPicker'
import { useComposer } from '~/features/posts/composer/useComposer'
import { useSession } from '~/features/session/useSession'
import { Editor } from '~/features/text/editor/Editor'
import { scaled } from '~/features/text/scale'

export function PostComposer() {
  const { t } = useSession()
  const navigate = useNavigate()
  const composer = useComposer((post) => navigate({ to: '/p/$id', params: { id: post.id } }))
  return (
    <form
      className="@container flex min-w-0 flex-col gap-4 rounded-3xl bg-card p-5 data-dropping:outline-2 data-dropping:outline-offset-4 data-dropping:outline-dashed data-dropping:outline-glow md:p-7"
      {...composer.form}
    >
      <h2 className="display text-3xl">{t('create.post')}</h2>
      <Editor
        label={t('create.body')}
        value={composer.body}
        onChange={composer.setBody}
        limit={2000}
        open
        className={`min-h-44 w-full py-2 has-[.heavy]:font-normal md:min-h-[25rem] ${scaled(composer.body, 'caption')}`}
      />
      <Attachments attachments={composer.attachments} onRemove={composer.detach} />
      <FormError error={composer.error} />
      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-5">
        <MediaPicker onPick={composer.attach} labelClassName="@max-md:sr-only" />
        <VisibilityMenu value={composer.visibility} onChange={composer.setVisibility} className="@max-md:flex-1" />
        {composer.body.length > 1800 && <p className="text-sm text-mute tabular-nums">{composer.body.length} / 2000</p>}
        <button type="submit" aria-busy={composer.pending} disabled={!composer.ready} className="btn btn-main ml-auto px-6 @max-md:w-full">
          {composer.pending ? t('create.publishing') : t('create.publish')}
        </button>
      </div>
    </form>
  )
}
