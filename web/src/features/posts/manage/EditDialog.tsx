import { useQueryClient } from '@tanstack/react-query'
import { type SubmitEvent, useEffect, useRef, useState } from 'react'
import { FormError } from '~/components/form/FormError'
import { INPUT } from '~/components/form/input'
import { Icon } from '~/components/Icon'
import { editPost } from '~/features/posts/cache'
import { updatePost } from '~/features/posts/posts.functions'
import type { Post } from '~/features/posts/types'
import { useSession } from '~/features/session/useSession'
import { Editor } from '~/features/text/editor/Editor'
import { useAction } from '~/lib/useAction'

export function EditDialog({ post, onClose }: { post: Post; onClose: () => void }) {
  const { t } = useSession()
  const client = useQueryClient()
  const dialog = useRef<HTMLDialogElement>(null)
  const [original] = useState(post.body ?? '')
  const [body, setBody] = useState(original)
  const [leaving, setLeaving] = useState(false)
  const changed = body.trim() !== original.trim()
  const close = () => dialog.current?.close()
  const save = useAction(
    () => updatePost({ data: { id: post.id, body: body.trim() } }),
    (saved) => {
      editPost(client, saved)
      close()
    },
  )
  const ready = changed && !save.pending && (body.trim() !== '' || post.media.length > 0 || post.workout !== null)

  useEffect(() => {
    dialog.current?.showModal()
    const text = dialog.current?.querySelector('[role=textbox]')
    const selection = getSelection()
    if (!text || !selection) return
    selection.selectAllChildren(text)
    selection.collapseToEnd()
  }, [])

  const leave = () => (changed ? setLeaving(true) : close())
  const submit = () => ready && save.run()

  return (
    <dialog
      ref={dialog}
      aria-label={t('post.editTitle')}
      onCancel={(event) => {
        event.preventDefault()
        leave()
      }}
      onClose={() => setTimeout(onClose, 280)}
      onPointerDown={(event) => event.target === dialog.current && leave()}
      className="sheet m-auto w-[min(42rem,calc(100vw-1.5rem))] overflow-visible rounded-3xl bg-transparent text-ink"
    >
      <form
        className="grid grid-cols-[minmax(0,1fr)] gap-4 rounded-3xl border border-line bg-card p-5 shadow-2xl md:p-7"
        onSubmit={(event: SubmitEvent) => {
          event.preventDefault()
          submit()
        }}
        onKeyDown={(event) => event.key === 'Enter' && (event.ctrlKey || event.metaKey) && submit()}
      >
        <header className="flex items-center justify-between">
          <h2 className="title text-2xl">{t('post.editTitle')}</h2>
          <button type="button" aria-label={t('post.cancel')} onClick={leave} className="press -mr-2 grid size-11 place-items-center rounded-lg hover:bg-line">
            <Icon name="close" />
          </button>
        </header>
        <Editor
          label={t('post.edit')}
          value={body}
          onChange={(value) => {
            setBody(value)
            setLeaving(false)
          }}
          limit={2000}
          open
          className={`${INPUT} min-h-40 py-3.5 text-xl/snug`}
        />
        <FormError error={save.error} />
        {leaving ? (
          <div key="leaving" role="alert" className="glide-in flex flex-wrap items-center justify-end gap-2">
            <p className="mr-auto font-medium">{t('post.unsaved')}</p>
            <button type="button" onClick={close} className="btn bg-danger text-page hover:bg-danger/85">
              {t('post.discard')}
            </button>
            <button type="button" autoFocus onClick={() => setLeaving(false)} className="btn btn-soft">
              {t('post.keep')}
            </button>
          </div>
        ) : (
          <div key="saving" className="flex items-center justify-end gap-2">
            {body.length > 1800 && <p className="mr-auto text-sm text-mute tabular-nums">{body.length} / 2000</p>}
            <button type="button" onClick={leave} className="btn btn-soft">
              {t('post.cancel')}
            </button>
            <button type="submit" aria-busy={save.pending} disabled={!ready} className="btn btn-main min-w-28">
              {t('post.save')}
            </button>
          </div>
        )}
      </form>
    </dialog>
  )
}
