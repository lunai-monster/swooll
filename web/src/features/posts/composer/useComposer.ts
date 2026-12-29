import { useQueryClient } from '@tanstack/react-query'
import { type KeyboardEvent, type SubmitEvent, useRef, useState } from 'react'
import { explainUpload, uploadAll } from '~/features/media/upload'
import { release, useAttachments } from '~/features/media/useAttachments'
import { announce, publishFrom } from '~/features/posts/birth/births'
import { addPost } from '~/features/posts/cache'
import { createPost } from '~/features/posts/posts.functions'
import type { Post } from '~/features/posts/types'
import { useSession } from '~/features/session/useSession'
import { useAction } from '~/lib/useAction'
import type { Visibility } from '~/lib/visibility'
import { useDraft } from './useDraft'

export function useComposer(onPublished?: (post: Post) => unknown) {
  const { t, account } = useSession()
  const client = useQueryClient()
  const { body, write: setBody, forget } = useDraft(account?.id)
  const { attachments, attach, detach, take, area } = useAttachments()
  const [visibility, setVisibility] = useState<Visibility>('public')
  const form = useRef<HTMLFormElement>(null)
  const [writing, setWriting] = useState(false)

  const publish = useAction(
    async () => {
      const media = await uploadAll(attachments.map(({ file }) => file))
      return media.ok ? createPost({ data: { body: body.trim(), visibility, media_ids: media.data } }) : media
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
      release(take())
    },
  )

  const ready = !publish.pending && (body.trim() !== '' || attachments.length > 0)
  const submit = () => {
    if (!ready) return
    publishFrom(onPublished ? null : (form.current?.closest('[data-piece]') ?? form.current))
    publish.run()
  }

  return {
    form: {
      ref: form,
      ...area,
      onFocus: () => setWriting(true),
      onSubmit: (event: SubmitEvent) => {
        event.preventDefault()
        submit()
      },
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) submit()
      },
    },
    open: writing || body !== '' || attachments.length > 0,
    body,
    setBody,
    attachments,
    attach,
    detach,
    visibility,
    setVisibility,
    pending: publish.pending,
    ready,
    error: explainUpload(publish.error, t('create.uploadFailed')),
  }
}
