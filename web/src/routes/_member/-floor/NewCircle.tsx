import { useQueryClient } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { FormError } from '~/components/form/FormError'
import { Icon } from '~/components/Icon'
import { addCircle } from '~/features/floor/cache'
import { openCircle } from '~/features/floor/floor.functions'
import type { Circle, Remark } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { plain } from '~/features/text/parse'
import { useAction } from '~/lib/useAction'

const SHORTEST = 3

export function NewCircle({ origin, onBack, onDone }: { origin: Remark | null; onBack: () => void; onDone: (circle: Circle) => void }) {
  const { t } = useSession()
  const client = useQueryClient()
  const id = useId()
  const [title, setTitle] = useState('')
  const open = useAction(
    () => openCircle({ data: { title: title.trim(), ...(origin && { origin_id: origin.id }) } }),
    (circle) => {
      addCircle(client, circle)
      onDone(circle)
    },
  )
  const ready = title.trim().length >= SHORTEST && !open.pending
  return (
    <form
      className="glide-in flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 md:p-5"
      onSubmit={(event) => {
        event.preventDefault()
        if (ready) open.run()
      }}
    >
      <button type="button" onClick={onBack} aria-label={t('post.back')} className="press -ml-2 grid size-11 place-items-center rounded-xl hover:bg-soft">
        <Icon name="back" />
      </button>
      <h2 className="display text-3xl">{origin ? t('floor.branchTitle') : t('floor.newTitle')}</h2>
      {origin && (
        <blockquote className="border-l-4 border-glow pl-4">
          <p className="line-clamp-4 [overflow-wrap:anywhere]">{plain(origin.body)}</p>
          <footer className="mt-1 text-sm text-mute">{origin.user.name}</footer>
        </blockquote>
      )}
      <div>
        <label htmlFor={id} className="text-pretty text-mute">
          {t('floor.newBody')}
        </label>
        <textarea
          id={id}
          rows={2}
          autoFocus
          maxLength={80}
          value={title}
          placeholder={t('floor.example')}
          onChange={(event) => setTitle(event.target.value.replaceAll('\n', ' '))}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return
            event.preventDefault()
            if (ready) open.run()
          }}
          className="mt-3 w-full resize-none border-b-2 border-line bg-transparent pb-2 text-2xl/tight font-semibold tracking-[-0.02em] outline-none placeholder:text-mute/60 focus:border-glow"
        />
      </div>
      <FormError error={open.error} />
      <button type="submit" disabled={!ready} aria-busy={open.pending} className="btn btn-main mt-auto min-h-12 text-lg">
        {t('floor.open')}
      </button>
    </form>
  )
}
