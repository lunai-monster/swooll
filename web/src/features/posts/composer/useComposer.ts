import { useQueryClient } from '@tanstack/react-query'
import {
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
  type SubmitEvent,
  useEffect,
  useRef,
  useState,
} from 'react'
import { ACCEPT, explainUpload, upload } from '~/features/media/upload'
import { announce, publishFrom } from '~/features/posts/birth/births'
import { addPost } from '~/features/posts/cache'
import { createPost } from '~/features/posts/posts.functions'
import type { Post } from '~/features/posts/types'
import { useSession } from '~/features/session/useSession'
import { useAction } from '~/lib/useAction'
import type { Visibility } from '~/lib/visibility'
import { useDraft } from './useDraft'

const LIMIT = 10

export type Attachment = { file: File; url: string }

const release = (attachments: Attachment[]) => attachments.forEach(({ url }) => URL.revokeObjectURL(url))

export function useComposer(onPublished?: (post: Post) => unknown) {
  const { t, account } = useSession()
  const client = useQueryClient()
  const { body, write: setBody, forget } = useDraft(account?.id)
  const [dropping, setDropping] = useState(false)
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [visibility, setVisibility] = useState<Visibility>('public')
  const current = useRef(attachments)
  const form = useRef<HTMLFormElement>(null)
  const [writing, setWriting] = useState(false)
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
      announce(post.id, true)
      publishFrom(null)
      if (onPublished && form.current) Object.assign(form.current.dataset, { hero: '', morph: `post-${post.id}` })
      addPost(client, post)
      if (onPublished) {
        forget()
        return onPublished(post)
      }
      setBody('')
      release(attachments)
      setAttachments([])
    },
  )

  const ready = !publish.pending && (body.trim() !== '' || attachments.length > 0)
  const attach = (files: File[]) => {
    const added = files
      .filter((file) => ACCEPT.split(',').includes(file.type))
      .slice(0, LIMIT - attachments.length)
      .map((file) => ({ file, url: URL.createObjectURL(file) }))
    setAttachments((all) => [...all, ...added])
  }
  const submit = () => {
    if (!ready) return
    publishFrom(onPublished ? null : (form.current?.closest('[data-piece]') ?? form.current))
    publish.run()
  }

  return {
    form: {
      ref: form,
      'data-dropping': dropping || undefined,
      onFocus: () => setWriting(true),
      onSubmit: (event: SubmitEvent) => {
        event.preventDefault()
        submit()
      },
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) submit()
      },
      onPaste: (event: ClipboardEvent) => {
        const files = [...event.clipboardData.files]
        if (files.length === 0) return
        event.preventDefault()
        attach(files)
      },
      onDragOver: (event: DragEvent) => {
        if (!event.dataTransfer.types.includes('Files')) return
        event.preventDefault()
        setDropping(true)
      },
      onDragLeave: () => setDropping(false),
      onDrop: (event: DragEvent) => {
        if (event.dataTransfer.files.length === 0) return
        event.preventDefault()
        setDropping(false)
        attach([...event.dataTransfer.files])
      },
    },
    open: writing || body !== '' || attachments.length > 0,
    body,
    setBody,
    attachments,
    attach,
    detach: (attachment: Attachment) => {
      release([attachment])
      setAttachments((all) => all.filter(({ url }) => url !== attachment.url))
    },
    visibility,
    setVisibility,
    pending: publish.pending,
    ready,
    error: explainUpload(publish.error, t('create.uploadFailed')),
  }
}
