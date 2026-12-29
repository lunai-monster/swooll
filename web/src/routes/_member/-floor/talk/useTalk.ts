import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState } from 'react'
import { addOlder, addRemark, dropCircle, dropRemark, editRemarkIn, readCircle, setReactions } from '~/features/floor/cache'
import { closeCircle, deleteRemark, getOlder, reactTo, seeCircle, speak } from '~/features/floor/floor.functions'
import { talkKey } from '~/features/floor/keys'
import { talkQuery } from '~/features/floor/queries'
import { counted, toggled } from '~/features/floor/reactions'
import type { Reaction, Remark } from '~/features/floor/types'
import { explainUpload, uploadAll } from '~/features/media/upload'
import { type Attachment, release } from '~/features/media/useAttachments'
import { useSession } from '~/features/session/useSession'
import { useChannel } from '~/lib/channel/useChannel'
import { useAction } from '~/lib/useAction'
import { useOutbox } from '~/lib/useOutbox'
import { useRefresh } from '~/lib/useRefresh'

export type Extra = { reply: Remark | null; files: Attachment[] }
type Reacted = { id: string; user_id: string; emoji: string; active: boolean; counts: Omit<Reaction, 'mine'>[] }
type Edited = { id: string; body: string; edited_at: string }

export function useTalk(id: string, onBack: () => void, onBranch: (remark: Remark) => void) {
  const { t, account } = useSession()
  const client = useQueryClient()
  const refresh = useRefresh()
  const { data, isError } = useQuery(talkQuery(id))
  const [since, setSince] = useState<string | null>()
  const [replying, setReplying] = useState<Remark | null>(null)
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
      'remark.deleted': (gone: { id: string }) => dropRemark(client, id, gone.id),
      'access.revoked': onBack,
    },
  })

  const outbox = useOutbox<Remark, Extra>(
    async ({ key, body, extra }) => {
      const media = await uploadAll(extra?.files.map(({ file }) => file) ?? [])
      if (!media.ok) return { ok: false, error: explainUpload(media.error, t('create.uploadFailed')) ?? media.error }
      const result = await speak({ data: { id, body, client_id: key, media_ids: media.data, reply_to_id: extra?.reply?.id } })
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
    say: (body: string, files: Attachment[]) => {
      outbox.submit(body, '', { reply: replying, files })
      setReplying(null)
      setSince(null)
    },
    since: since ?? null,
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
