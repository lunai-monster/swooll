import { useEffect, useRef, useState } from 'react'
import { FormError } from '~/components/form/FormError'
import { editRemark } from '~/features/floor/floor.functions'
import type { Remark } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { Editor } from '~/features/text/editor/Editor'
import { useAction } from '~/lib/useAction'
import { focusText, LIMIT } from './Composer'

export function Rewrite({ remark, onSaved, onDone }: { remark: Remark; onSaved: (remark: Remark) => void; onDone: () => void }) {
  const { t } = useSession()
  const form = useRef<HTMLFormElement>(null)
  const [body, setBody] = useState(remark.body ?? '')
  const save = useAction(
    () => editRemark({ data: { id: remark.id, body: body.trim() } }),
    (saved) => {
      onSaved(saved)
      onDone()
    },
  )
  const ready = !save.pending && (body.trim() !== '' || remark.media.length > 0)
  const submit = () => {
    if (body.trim() === (remark.body ?? '')) onDone()
    else if (ready) save.run()
  }
  useEffect(() => focusText(form.current), [])
  return (
    <form
      ref={form}
      className="drop my-1 rounded-xl bg-soft px-4 py-1 outline-2 outline-glow"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
      onKeyDown={(event) => {
        if (event.defaultPrevented || event.nativeEvent.isComposing) return
        if (event.key === 'Escape') onDone()
        if (event.key !== 'Enter' || event.shiftKey) return
        event.preventDefault()
        submit()
      }}
    >
      <Editor
        label={t('floor.edit')}
        value={body}
        onChange={setBody}
        limit={LIMIT}
        open={false}
        above
        className="min-h-11 py-2.5"
        extra={save.error ? <FormError error={save.error} /> : null}
        footer={
          <div className="col-span-full flex gap-1">
            <button type="button" onClick={onDone} className="press min-h-9 rounded-lg px-3 text-sm font-semibold text-mute hover:text-ink">
              {t('post.cancel')}
            </button>
            <button type="submit" disabled={!ready} className="press min-h-9 rounded-lg bg-glow px-3 text-sm font-semibold text-page disabled:opacity-50">
              {t('post.save')}
            </button>
          </div>
        }
      />
    </form>
  )
}
