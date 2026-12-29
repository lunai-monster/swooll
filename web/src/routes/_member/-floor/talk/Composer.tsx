import { useEffect, useRef, useState } from 'react'
import { Icon } from '~/components/Icon'
import { choicesOf, FEWEST } from '~/features/floor/polls'
import type { Remark } from '~/features/floor/types'
import { Attachments } from '~/features/media/Attachments'
import { useAttachments } from '~/features/media/useAttachments'
import { useSession } from '~/features/session/useSession'
import { Editor } from '~/features/text/editor/Editor'
import { plain } from '~/features/text/parse'
import type { Workout } from '~/features/workouts/types'
import { Extras } from './Extras'
import { PollDraft } from './PollDraft'
import type { Goods } from './useTalk'
import { WorkoutPicker } from './WorkoutPicker'

export const LIMIT = 2000
const NEAR = 200
const TOOL = 'press grid size-10 shrink-0 place-items-center rounded-xl text-mute hover:bg-line hover:text-ink aria-pressed:bg-volt aria-pressed:text-white'
const drafts = new Map<string, string>()
export const keepDraft = (id: string, body: string) => void drafts.set(id, body)

export function focusText(scope: HTMLElement | null) {
  const text = scope?.querySelector<HTMLElement>('[role=textbox]')
  if (!text) return
  text.focus({ preventScroll: true })
  getSelection()?.selectAllChildren(text)
  getSelection()?.collapseToEnd()
}

type Props = {
  id: string
  title: string
  replying: Remark | null
  onReply: (remark: null) => void
  onSend: (body: string, goods: Goods) => void
  onThink: (size: number) => void
  onEditLast: () => void
}

export function Composer({ id, title, replying, onReply, onSend, onThink, onEditLast }: Props) {
  const { t } = useSession()
  const form = useRef<HTMLFormElement>(null)
  const [body, setBody] = useState(() => drafts.get(id) ?? '')
  const [styling, setStyling] = useState(false)
  const { attachments, attach, detach, take, area } = useAttachments()
  const [lines, setLines] = useState<string[] | null>(null)
  const [workout, setWorkout] = useState<Workout | null>(null)
  const [picking, setPicking] = useState(false)
  const choices = choicesOf(lines ?? [])
  const ready = lines ? body.trim() !== '' && choices.length >= FEWEST : body.trim() !== '' || attachments.length > 0 || workout !== null

  useEffect(() => {
    if (replying || matchMedia('(pointer: fine)').matches) focusText(form.current)
  }, [replying])

  const write = (text: string) => {
    setBody(text)
    drafts.set(id, text)
    onThink(text.length)
  }
  const submit = () => {
    if (!ready) return
    onSend(body.trim(), { files: take(), choices, workout })
    setLines(null)
    setWorkout(null)
    setPicking(false)
    write('')
    focusText(form.current)
  }

  return (
    <form
      ref={form}
      {...area}
      className="mx-3 mb-3 rounded-2xl bg-soft p-1.5 transition-colors focus-within:bg-line/60 data-dropping:outline-2 data-dropping:outline-dashed data-dropping:outline-glow md:mx-4 md:mb-4"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
      onKeyDown={(event) => {
        if (event.defaultPrevented || event.nativeEvent.isComposing) return
        if (!(event.target instanceof HTMLElement) || !event.target.isContentEditable) return
        if (event.key === 'Escape') onReply(null)
        if (event.key === 'ArrowUp' && body === '') {
          event.preventDefault()
          onEditLast()
        }
        if (event.key !== 'Enter' || event.shiftKey || matchMedia('(pointer: coarse)').matches) return
        event.preventDefault()
        submit()
      }}
    >
      {replying && (
        <div className="drop flex items-center gap-2 pb-1 pl-3 text-sm">
          <Icon name="reply" className="size-4 text-glow" />
          <p className="min-w-0 flex-1 truncate text-mute">
            <b className="font-semibold text-ink">{replying.user.name}</b> {plain(replying.body ?? '') || t('floor.attached')}
          </p>
          <button type="button" aria-label={t('floor.unreply')} onClick={() => onReply(null)} className="press grid size-9 place-items-center rounded-lg hover:bg-line">
            <Icon name="close" className="size-4" />
          </button>
        </div>
      )}
      <Attachments attachments={attachments} onRemove={detach} className="max-w-md p-1.5" />
      {lines && <PollDraft lines={lines} onChange={setLines} onCancel={() => setLines(null)} />}
      <WorkoutPicker
        chosen={workout}
        picking={picking}
        onPick={(picked) => {
          setWorkout(picked)
          setPicking(false)
          focusText(form.current)
        }}
        onCancel={() => {
          setWorkout(null)
          setPicking(false)
        }}
      />
      <div className="flex items-end gap-1">
        <Extras className={TOOL} onFiles={attach} onPoll={() => setLines(lines ?? ['', ''])} onWorkout={() => setPicking(true)} />
        <div className={`min-w-0 flex-1 ${styling ? 'pb-1' : ''}`}>
          <Editor label={lines ? t('floor.question') : t('floor.speakIn', { title })} value={body} onChange={write} limit={LIMIT} open={styling} above className="min-h-10 px-1.5 py-2 leading-normal" />
        </div>
        {body.length > LIMIT - NEAR && <span className="self-center text-sm text-mute tabular-nums">{LIMIT - body.length}</span>}
        <button type="button" aria-pressed={styling} aria-label={t('format.tools')} title={t('format.tools')} onPointerDown={(event) => event.preventDefault()} onClick={() => setStyling(!styling)} className={TOOL}>
          <Icon name="letters" />
        </button>
        <button
          type="submit"
          disabled={!ready}
          aria-label={t('post.send')}
          title={t('post.send')}
          onPointerDown={(event) => event.preventDefault()}
          className="press grid size-10 shrink-0 place-items-center rounded-xl bg-glow text-page disabled:bg-line disabled:text-mute"
        >
          <Icon name="up" className="size-5" />
        </button>
      </div>
    </form>
  )
}
