import { FormError } from '~/components/form/FormError'
import { Select } from '~/components/form/Select'
import { Attachments } from '~/features/posts/composer/Attachments'
import { MediaPicker } from '~/features/posts/composer/MediaPicker'
import { useComposer } from '~/features/posts/composer/useComposer'
import { useSession } from '~/features/session/useSession'
import { Editor } from '~/features/text/editor/Editor'
import { VISIBILITIES } from '~/lib/visibility'

export function QuickComposer() {
  const { t } = useSession()
  const composer = useComposer()
  return (
    <form
      className="rounded-lg data-dropping:outline-2 data-dropping:outline-offset-8 data-dropping:outline-dashed data-dropping:outline-glow"
      {...composer.form}
    >
      <Editor
        label={t('create.body')}
        value={composer.body}
        onChange={composer.setBody}
        rows={1}
        limit={2000}
        open={composer.open}
        className="w-full py-2 text-xl/normal prose"
        extra={
          composer.attachments.length > 0 || composer.error ? (
            <div className="grid gap-3">
              <Attachments attachments={composer.attachments} onRemove={composer.detach} className="xl:grid-cols-8" />
              <FormError error={composer.error} />
            </div>
          ) : null
        }
        footer={
          <div className={`ml-auto flex items-center gap-2 ${composer.open ? 'max-sm:w-full' : ''}`}>
            {composer.body.length > 1800 && <p className="text-sm text-mute tabular-nums">{composer.body.length} / 2000</p>}
            <MediaPicker onPick={composer.attach} labelClassName={composer.open ? 'max-sm:sr-only' : 'sr-only'} />
            {composer.open && (
              <>
                <Select
                  label={t('create.who')}
                  value={composer.visibility}
                  options={VISIBILITIES.map((key) => [key, t(`privacy.${key}`)] as const)}
                  onChange={composer.setVisibility}
                  className="h-11 min-w-0 rounded-lg max-sm:flex-1 bg-soft px-3 font-semibold hover:bg-line"
                />
                <button type="submit" aria-busy={composer.pending} disabled={!composer.ready} className="btn btn-main max-sm:px-3.5">
                  {composer.pending ? t('create.publishing') : t('create.publish')}
                </button>
              </>
            )}
          </div>
        }
      />
    </form>
  )
}
