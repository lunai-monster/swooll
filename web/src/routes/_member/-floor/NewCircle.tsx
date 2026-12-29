import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useDeferredValue, useId, useRef, useState } from 'react'
import { FormError } from '~/components/form/FormError'
import { Icon } from '~/components/Icon'
import { addCircle } from '~/features/floor/cache'
import { openCircle } from '~/features/floor/floor.functions'
import { circlesQuery } from '~/features/floor/queries'
import { ICONS, TOPICS, type Topic } from '~/features/floor/topics'
import { keyword } from '~/features/floor/tree'
import type { Circle, Remark } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { Editor } from '~/features/text/editor/Editor'
import { plain } from '~/features/text/parse'
import { useAction } from '~/lib/useAction'
import { focusText, keepDraft, LIMIT } from './talk/Composer'

const SHORTEST = 3

type Props = { origin: Remark | null; topic: Topic; roomy: boolean; onBack: () => void; onDone: (circle: Circle) => void }

export function NewCircle({ origin, topic, roomy, onBack, onDone }: Props) {
  const { t } = useSession()
  const client = useQueryClient()
  const id = useId()
  const form = useRef<HTMLFormElement>(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [chosen, setChosen] = useState(topic)
  const open = useAction(
    () => openCircle({ data: { title: title.trim(), topic: chosen, body: body.trim(), ...(origin && { origin_id: origin.id }) } }),
    ({ circle, unsaid }) => {
      if (unsaid) keepDraft(circle.id, body)
      addCircle(client, circle)
      onDone(circle)
    },
  )
  const word = useDeferredValue(keyword(title))
  const { data: alike = [] } = useQuery({ ...circlesQuery(word), enabled: word !== '' })
  const ready = title.trim().length >= SHORTEST && !open.pending
  const submit = () => ready && open.run()
  return (
    <form
      ref={form}
      className={`glide-in flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain p-4 ${roomy ? 'md:p-7' : 'md:px-2 md:pt-0'}`}
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
      onKeyDown={(event) => {
        if (event.defaultPrevented) return
        if (event.key === 'Escape') onBack()
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) submit()
      }}
    >
      <header className="flex items-center gap-2">
        <button type="button" onClick={onBack} aria-label={t('post.back')} className="press -ml-2 grid size-11 shrink-0 place-items-center rounded-xl hover:bg-soft">
          <Icon name="back" />
        </button>
        <h2 className="display text-2xl">{origin ? t('floor.branchTitle') : t(roomy ? 'floor.discuss' : 'floor.open')}</h2>
      </header>
      {origin && (
        <blockquote className="border-l-4 border-glow pl-4">
          <p className="line-clamp-4 [overflow-wrap:anywhere]">{plain(origin.body ?? '') || t('floor.attached')}</p>
          <footer className="mt-1 text-sm text-mute">{origin.user.name}</footer>
        </blockquote>
      )}
      <div>
        <label htmlFor={id} className="text-sm font-semibold text-mute">
          {t('floor.newTitle')}
        </label>
        <textarea
          id={id}
          rows={roomy ? 1 : 2}
          autoFocus
          maxLength={80}
          value={title}
          placeholder={t('floor.example')}
          onChange={(event) => setTitle(event.target.value.replaceAll('\n', ' '))}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.ctrlKey || event.metaKey) return
            event.preventDefault()
            focusText(form.current)
          }}
          className={`mt-1 field-sizing-content w-full resize-none bg-transparent font-semibold tracking-[-0.025em] outline-none placeholder:text-mute/60 ${roomy ? 'text-3xl/tight md:text-4xl/tight' : 'text-2xl/tight'}`}
        />
      </div>
      {word !== '' && alike.length > 0 && (
        <section className="drop">
          <h3 className="text-sm font-semibold text-mute">{t('floor.alike')}</h3>
          <ul className="-mx-3 mt-1">
            {alike.slice(0, 3).map((circle) => (
              <li key={circle.id}>
                <button type="button" onClick={() => onDone(circle)} className="press flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-soft">
                  <Icon name={ICONS[circle.topic]} className="size-5 text-glow" />
                  <span className="min-w-0 flex-1 truncate font-medium">{circle.title}</span>
                  <span className="shrink-0 text-sm text-mute">{t('floor.remarks', { count: circle.remarks_count })}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-mute">{t('floor.pickTopic')}</legend>
        <div className="flex flex-wrap gap-1.5">
          {TOPICS.map((name) => (
            <label
              key={name}
              className="press flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-soft px-3 text-sm font-semibold text-ink/85 hover:bg-line has-checked:bg-volt has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-glow"
            >
              <input type="radio" name="topic" value={name} checked={chosen === name} onChange={() => setChosen(name)} className="sr-only" />
              <Icon name={ICONS[name]} className="size-4.5" />
              {t(`floor.topic.${name}`)}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="rounded-2xl bg-soft px-4 py-2 transition-colors focus-within:bg-line/60">
        <Editor label={t('floor.opening')} value={body} onChange={setBody} limit={LIMIT} open={false} className={`py-2 leading-relaxed ${roomy ? 'min-h-36' : 'min-h-24'}`} />
      </div>
      <FormError error={open.error} />
      <button type="submit" disabled={!ready} aria-busy={open.pending} className={`btn btn-main min-h-12 shrink-0 ${roomy ? 'self-end px-7 max-md:w-full' : 'mt-auto text-lg'}`}>
        {t(roomy ? 'floor.publish' : 'floor.open')}
      </button>
    </form>
  )
}
