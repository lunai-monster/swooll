import { useEffect, useRef, useState } from 'react'
import { homesKey } from '~/features/feed/keys'
import { explainUpload, upload } from '~/features/media/upload'
import { createPost } from '~/features/posts/posts.functions'
import type { Post } from '~/features/posts/types'
import { useSession } from '~/features/session/useSession'
import { useAction } from '~/lib/useAction'
import { useRefresh } from '~/lib/useRefresh'
import type { Visibility } from '~/lib/visibility'

const LIMIT = 10

export type Attachment = { file: File; url: string }

const release = (attachments: Attachment[]) => attachments.forEach(({ url }) => URL.revokeObjectURL(url))

export function useComposer(onPublished?: (post: Post) => unknown) {
  const { t } = useSession()
  const refresh = useRefresh()
  const [body, setBody] = useState('')
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [visibility, setVisibility] = useState<Visibility>('public')
  const current = useRef(attachments)
  useEffect(() => {
    current.current = attachments
  }, [attachments])
  useEffect(() => () => release(current.current), [])

  const publish = useAction(
    async () => {
      const uploads = await Promise.all(attachments.map(({ file }) => upload(file)))
      const media_ids: string[] = []
      for (const media of uploads) {
        if (!media.ok) return media
        media_ids.push(media.data.id)
      }
      return createPost({ data: { body: body.trim(), visibility, media_ids } })
    },
    async (post) => {
      await refresh(homesKey)
      if (onPublished) return onPublished(post)
      release(attachments)
      setBody('')
      setAttachments([])
    },
  )

  return {
    body,
    setBody,
    attachments,
    attach: (files: File[]) => {
      const added = files.slice(0, LIMIT - attachments.length).map((file) => ({ file, url: URL.createObjectURL(file) }))
      setAttachments((all) => [...all, ...added])
    },
    detach: (attachment: Attachment) => {
      release([attachment])
      setAttachments((all) => all.filter(({ url }) => url !== attachment.url))
    },
    visibility,
    setVisibility,
    publish: () => publish.run(),
    pending: publish.pending,
    ready: !publish.pending && (body.trim() !== '' || attachments.length > 0),
    error: explainUpload(publish.error, t('create.uploadFailed')),
  }
}
