import { useQueryClient } from '@tanstack/react-query'
import { type SubmitEvent, useEffect, useRef, useState } from 'react'
import { FormError } from '~/components/form/FormError'
import { editPost } from '~/features/posts/cache'
import { updatePost } from '~/features/posts/posts.functions'
import type { Post } from '~/features/posts/types'
import { useSession } from '~/features/session/useSession'
import { Editor } from '~/features/text/editor/Editor'
import { useAction } from '~/lib/useAction'
import { keepEdit, readEdit } from './useEditing'

type Props = { post: Post; look: (text: string) => string; onDone: () => void }

const QUIET = 'btn bg-current/12 px-4 hover:bg-current/20'
const STRONG = 'btn bg-(--fore) px-5 text-(--back) hover:opacity-90'

export function InlineEditor({ post, look, onDone }: Props) {
  const { t } = useSession()
  const client = useQueryClient()
  const form = useRef<HTMLFormElement>(null)
  const [original] = useState(post.body ?? '')
  const [body, setBody] = useState(() => readEdit(post.id) ?? original)
  const [leaving, setLeaving] = useState(false)
  const changed = body.trim() !== original.trim()
  const save = useAction(
    () => updatePost({ data: { id: post.id, body: body.trim() } }),
    (saved) => {
      editPost(client, saved)
      onDone()
    },
  )
  const ready = changed && !save.pending && (body.trim() !== '' || post.media.length > 0 || post.workout !== null)

  const focus = () => {
    const text = form.current?.querySelector<HTMLElement>('[role=textbox]')
    const selection = getSelection()
    if (!text || !selection) return
    text.focus({ preventScroll: true })
    selection.selectAllChildren(text)
    selection.collapseToEnd()
  }
  useEffect(() => {
    focus()
    form.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [])

  const leave = () => (changed ? setLeaving(true) : onDone())
  const submit = () => ready && save.run()

  return (
    <form
      ref={form}
      aria-label={t('post.editTitle')}
      className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-3"
      onSubmit={(event: SubmitEvent) => {
        event.preventDefault()
        submit()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) submit()
        if (event.key === 'Escape' && !event.defaultPrevented) leave()
      }}
    >
      <Editor
        label={t('post.edit')}
        value={body}
        onChange={(value) => {
          setBody(value)
          keepEdit(post.id, value)
          setLeaving(false)
        }}
        limit={2000}
        open
        tinted
        className={`has-[.heavy]:font-normal ${look(body)}`}
        extra={save.error ? <FormError error={save.error} /> : null}
        footer={
          leaving ? (
            <div key="leaving" role="alert" className="glide-in ml-auto flex flex-wrap items-center justify-end gap-2">
              <p className="w-full text-right font-medium">{t('post.unsaved')}</p>
              <button type="button" onClick={onDone} className={QUIET}>
                {t('post.discard')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLeaving(false)
                  focus()
                }}
                className={STRONG}
              >
                {t('post.keep')}
              </button>
            </div>
          ) : (
            <div key="saving" className="ml-auto flex items-center gap-2">
              {body.length > 1800 && <p className="text-sm tabular-nums opacity-70">{body.length} / 2000</p>}
              <button type="button" onClick={leave} className={QUIET}>
                {t('post.cancel')}
              </button>
              <button type="submit" aria-busy={save.pending} disabled={!ready} className={STRONG}>
                {t('post.save')}
              </button>
            </div>
          )
        }
      />
    </form>
  )
}
