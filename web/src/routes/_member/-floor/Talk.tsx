import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { INPUT } from '~/components/form/input'
import { Icon } from '~/components/Icon'
import { Typing } from '~/components/Typing'
import { addOlder, addRemark, dropCircle, dropRemark } from '~/features/floor/cache'
import type { Soul } from '~/features/floor/crowd'
import { closeCircle, getOlder, speak } from '~/features/floor/floor.functions'
import { talkKey } from '~/features/floor/keys'
import { talkQuery } from '~/features/floor/queries'
import type { Remark } from '~/features/floor/types'
import { useSession } from '~/features/session/useSession'
import { plain } from '~/features/text/parse'
import { useChannel } from '~/lib/channel/useChannel'
import { useAction } from '~/lib/useAction'
import { useFollow } from '~/lib/useFollow'
import { useOutbox } from '~/lib/useOutbox'
import { useRefresh } from '~/lib/useRefresh'
import { Reasons } from './Reasons'
import { Words } from './Words'

type Props = {
  id: string
  souls: Soul[]
  thoughts: Record<string, number>
  onThink: (size: number) => void
  onBack: () => void
  onBranch: (remark: Remark) => void
}

export function Talk({ id, souls, thoughts, onThink, onBack, onBranch }: Props) {
  const { t, account } = useSession()
  const client = useQueryClient()
  const refresh = useRefresh()
  const { data, isError } = useQuery(talkQuery(id))
  const [body, setBody] = useState('')
  const [asking, setAsking] = useState(false)
  useChannel(`circle:${id}`, {
    onJoin: () => void refresh(talkKey(id)),
    on: {
      'remark.created': ({ remark }: { remark: Remark }) => addRemark(client, remark),
      'remark.deleted': (gone: { id: string }) => dropRemark(client, id, gone.id),
      'access.revoked': onBack,
    },
  })
  const outbox = useOutbox(
    (draft) => speak({ data: { id, body: draft.body, client_id: draft.key } }),
    (remark) => addRemark(client, remark),
  )
  const older = useAction(
    (cursor: string) => getOlder({ data: { id, cursor } }),
    ({ remarks, next }) => addOlder(client, id, remarks, next),
  )
  const close = useAction(
    () => closeCircle({ data: id }),
    () => {
      dropCircle(client, id)
      onBack()
    },
  )
  const remarks = data?.remarks ?? []
  const drafts = outbox.drafts.filter(({ key }) => !remarks.some(({ client_id }) => client_id === key))
  const last = remarks.at(-1)
  const list = useFollow(drafts.at(-1)?.key ?? last?.client_id ?? last?.id, drafts.length > 0 || last?.user.id === account?.id)
  const present = souls.filter(({ circle_id }) => circle_id === id)
  const typing = present.filter(({ user }) => user.id !== account?.id && thoughts[user.id]).map(({ user }) => user.name)
  const circle = data?.circle
  const mine = circle?.user?.id === account?.id
  const closable = mine && remarks.every(({ user }) => user.id === account?.id)

  const send = () => {
    if (!body.trim()) return
    outbox.submit(body.trim())
    setBody('')
    onThink(0)
  }

  return (
    <div className="glide-in flex min-h-0 flex-1 flex-col">
      <header className="flex items-start gap-1 p-2 pr-3 md:p-3">
        <button type="button" onClick={onBack} aria-label={t('floor.leave')} title={t('floor.leave')} className="press grid size-11 shrink-0 place-items-center rounded-xl hover:bg-soft">
          <Icon name="back" />
        </button>
        <div className="min-w-0 flex-1 py-1.5">
          <h2 className="line-clamp-2 text-lg/snug font-semibold tracking-[-0.015em] [overflow-wrap:anywhere]">{circle?.title}</h2>
          <p className="text-sm text-mute">{t('floor.people', { count: present.length })}</p>
        </div>
        {circle && !mine && circle.user && (
          <button type="button" aria-expanded={asking} onClick={() => setAsking(!asking)} aria-label={t('floor.reportCircle')} title={t('floor.reportCircle')} className="press grid size-11 shrink-0 place-items-center rounded-xl text-mute hover:bg-soft hover:text-ink">
            <Icon name="flag" className="size-5" />
          </button>
        )}
        {closable && (
          <button type="button" disabled={close.pending} onClick={() => close.run()} aria-label={t('floor.close')} title={t('floor.close')} className="press grid size-11 shrink-0 place-items-center rounded-xl text-mute hover:bg-danger/12 hover:text-danger">
            <Icon name="trash" className="size-5" />
          </button>
        )}
      </header>
      {asking && <Reasons target={{ kind: 'circle', id }} onDone={() => setAsking(false)} />}
      <ol ref={list} aria-live="polite" className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-2 pb-2 md:px-3">
        {circle?.origin && (
          <li className="mx-2 mb-3 border-l-4 border-glow pl-3 text-sm">
            <p className="line-clamp-3 [overflow-wrap:anywhere]">{plain(circle.origin.body)}</p>
            <p className="mt-0.5 text-mute">{t('floor.born', { name: circle.origin.user.name })}</p>
          </li>
        )}
        {data?.older && (
          <li className="self-center">
            <button type="button" disabled={older.pending} onClick={() => data.older && older.run(data.older)} className="min-h-11 px-4 text-sm font-semibold text-glow hover:underline">
              {t('floor.older')}
            </button>
          </li>
        )}
        {isError && <li className="m-auto max-w-[24ch] text-center text-mute">{t('floor.gone')}</li>}
        {data && remarks.length + drafts.length === 0 && <li className="display m-auto max-w-[12ch] text-center text-2xl">{t('floor.first')}</li>}
        {remarks.map((remark, index) => (
          <Words key={remark.client_id ?? remark.id} remark={remark} follows={remarks[index - 1]?.user.id === remark.user.id} onBranch={() => onBranch(remark)} />
        ))}
        {drafts.map((draft) => (
          <li key={draft.key} className="py-0.5 pr-2 pl-14">
            <p className="whitespace-pre-line opacity-60 [overflow-wrap:anywhere]">{plain(draft.body)}</p>
            {draft.error && (
              <button type="button" onClick={() => outbox.retry(draft)} className="min-h-9 text-sm font-semibold text-danger underline underline-offset-4">
                {draft.error.message || t('live.retry')}
              </button>
            )}
          </li>
        ))}
      </ol>
      <Typing names={typing} className="px-5" />
      <form
        className="flex gap-2 p-3 pt-1 md:p-4 md:pt-1"
        onSubmit={(event) => {
          event.preventDefault()
          send()
        }}
      >
        <input
          aria-label={t('floor.speak')}
          placeholder={t('floor.speak')}
          autoComplete="off"
          maxLength={1000}
          value={body}
          onChange={(event) => {
            setBody(event.target.value)
            onThink(event.target.value.length)
          }}
          className={`${INPUT} h-12 min-w-0 flex-1`}
        />
        <button type="submit" disabled={!body.trim() || !data} aria-label={t('post.send')} title={t('post.send')} className="btn btn-main size-12 shrink-0 p-0">
          <Icon name="up" />
        </button>
      </form>
    </div>
  )
}
