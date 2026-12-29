import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState } from 'react'
import { addOlder, addRemark, dropCircle, dropRemark, editRemarkIn, readCircle, setPoll, setReactions } from '~/features/floor/cache'
import { castVote, closeCircle, deleteRemark, getOlder, getUntil, reactTo, seeCircle, speak } from '~/features/floor/floor.functions'
import { talkKey } from '~/features/floor/keys'
import { talkQuery } from '~/features/floor/queries'
import { counted, toggled } from '~/features/floor/reactions'
import { voted } from '~/features/floor/polls'
import type { Poll, Reaction, Remark } from '~/features/floor/types'
import { explainUpload, uploadAll } from '~/features/media/upload'
import { type Attachment, release } from '~/features/media/useAttachments'
import { useSession } from '~/features/session/useSession'
import type { Workout } from '~/features/workouts/types'
import { useChannel } from '~/lib/channel/useChannel'
import { useAction } from '~/lib/useAction'
import { useOutbox } from '~/lib/useOutbox'
import { useRefresh } from '~/lib/useRefresh'
import { find } from './Quote'

export type Goods = { files: Attachment[]; choices: string[]; workout: Workout | null }
export type Extra = Goods & { reply: Remark | null }
type Voted = { id: string; counts: number[] }
type Reacted = { id: string; user_id: string; emoji: string; active: boolean; counts: Omit<Reaction, 'mine'>[] }
type Edited = { id: string; body: string; edited_at: string }

export function useTalk(id: string, onBack: () => void, onBranch: (remark: Remark) => void) {
  const { t, account } = useSession()
  const client = useQueryClient()
  const refresh = useRefresh()
  const { data, isError } = useQuery(talkQuery(id))
  const [since, setSince] = useState<string | null>()
  const [replying, setReplying] = useState<Remark | null>(null)
  const [stray, setStray] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const me = account?.id
  if (data && since === undefined) setSince(data.circle.last_read_id)

  useChannel(`circle:${id}`, {
    onJoin: () => void refresh(talkKey(id)),
    on: {
      'remark.created': ({ remark }: { remark: Remark }) => addRemark(client, remark),
      'remark.edited': ({ id: edited, body, edited_at }: Edited) => editRemarkIn(client, id, edited, { body, edited_at }),
      'remark.reacted': ({ id: reacted, user_id, emoji, active, counts }: Reacted) =>
        setReactions(client, id, reacted, (all) => counted(all, counts, user_id === me ? { emoji, active } : undefined)),
      'remark.voted': ({ id: poll, counts }: Voted) => setPoll(client, id, poll, (known) => ({ ...known, counts })),
      'remark.deleted': (gone: { id: string }) => dropRemark(client, id, gone.id),
      'access.revoked': onBack,
    },
  })

  const outbox = useOutbox<Remark, Extra>(
    async ({ key, body, extra }) => {
      const media = await uploadAll(extra?.files.map(({ file }) => file) ?? [])
      if (!media.ok) return { ok: false, error: explainUpload(media.error, t('create.uploadFailed')) ?? media.error }
      const result = await speak({ data: { id, body, client_id: key, media_ids: media.data, choices: extra?.choices ?? [], workout_id: extra?.workout?.id, reply_to_id: extra?.reply?.id } })
      if (result.ok) release(extra?.files ?? [])
      return result
    },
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

  const last = data?.remarks.at(-1)?.id
  const loaded = data !== undefined
  useEffect(() => {
    if (!loaded) return
    const read = () => {
      if (document.hidden) return
      document.removeEventListener('visibilitychange', read)
      void seeCircle({ data: { id, remark_id: last } })
        .then((result) => result.ok && readCircle(client, result.data))
        .catch(() => {})
    }
    document.addEventListener('visibilitychange', read)
    read()
    return () => document.removeEventListener('visibilitychange', read)
  }, [client, id, last, loaded])

  const branch = useRef(onBranch)
  useEffect(() => {
    branch.current = onBranch
  })
  const deeds = useMemo(() => {
    const undo = () => void refresh(talkKey(id))
    return {
      reply: setReplying,
      edit: setEditing,
      branch: (remark: Remark) => branch.current(remark),
      saved: ({ id: saved, body, edited_at }: Remark) => editRemarkIn(client, id, saved, { body, edited_at }),
      react: (remark: Remark, emoji: string) => {
        const active = !remark.reactions.some((reaction) => reaction.emoji === emoji && reaction.mine)
        setReactions(client, id, remark.id, (all) => toggled(all, emoji, active))
        reactTo({ data: { id: remark.id, emoji, active } })
          .then((result) => (result.ok ? setReactions(client, id, remark.id, () => result.data.reactions) : undo()))
          .catch(undo)
      },
      vote: (remark: Remark, poll: Poll, choice: number | null) => {
        setPoll(client, id, remark.id, () => voted(poll, choice))
        castVote({ data: { id: remark.id, choice } })
          .then((result) => (result.ok ? setPoll(client, id, remark.id, () => result.data.poll) : undo()))
          .catch(undo)
      },
      goTo: async (target: string) => {
        const talk = client.getQueryData(talkQuery(id).queryKey)
        if (!talk) return
        const first = talk.remarks[0]?.id
        if (talk.older && first && target < first) {
          const result = await getUntil({ data: { id, cursor: talk.older, target } }).catch(() => null)
          if (result?.ok) addOlder(client, id, result.data.remarks, result.data.next)
        }
        requestAnimationFrame(() => requestAnimationFrame(() => setStray(!find(target))))
      },
      erase: (remark: Remark) => {
        dropRemark(client, id, remark.id)
        deleteRemark({ data: remark.id })
          .then((result) => result.ok || undo())
          .catch(undo)
      },
    }
  }, [client, id, refresh])

  const remarks = data?.remarks ?? []
  return {
    circle: data?.circle,
    remarks,
    older: data?.older ?? null,
    loadOlder: () => data?.older && !older.pending && older.run(data.older),
    drafts: outbox.drafts.filter(({ key }) => !remarks.some(({ client_id }) => client_id === key)),
    retry: outbox.retry,
    say: (body: string, goods: Goods) => {
      outbox.submit(body, '', { reply: replying, ...goods })
      setReplying(null)
      setSince(null)
    },
    since: since ?? null,
    stray,
    forgive: () => setStray(false),
    lost: isError,
    loaded,
    close,
    replying,
    setReplying,
    editing,
    setEditing,
    deeds,
  }
}

export type Deeds = ReturnType<typeof useTalk>['deeds']
