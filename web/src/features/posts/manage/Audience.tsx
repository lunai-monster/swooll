import { useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { FormError } from '~/components/form/FormError'
import { VisibilityChoice } from '~/components/form/VisibilityChoice'
import { editPost } from '~/features/posts/cache'
import { updatePost } from '~/features/posts/posts.functions'
import type { Post } from '~/features/posts/types'
import { useAction } from '~/lib/useAction'
import type { Visibility } from '~/lib/visibility'

export function Audience({ post }: { post: Post }) {
  const client = useQueryClient()
  const [shown, setShown] = useState(post.visibility)
  const [known, setKnown] = useState(post.visibility)
  const wanted = useRef<Visibility | null>(null)
  const busy = useRef(false)
  const change = useAction(async (visibility: Visibility) => {
    let asked = visibility
    let result = await updatePost({ data: { id: post.id, visibility: asked } }).catch(() => null)
    while (result?.ok && wanted.current && wanted.current !== asked) {
      asked = wanted.current
      result = await updatePost({ data: { id: post.id, visibility: asked } }).catch(() => null)
    }
    wanted.current = null
    busy.current = false
    if (result?.ok) editPost(client, result.data)
    else setShown(known)
    return result ?? { ok: false as const, error: { code: 'unreachable', message: '' } }
  })
  if (!change.pending && known !== post.visibility) {
    setKnown(post.visibility)
    setShown(post.visibility)
  }
  return (
    <div className="p-1.5 pb-2">
      <VisibilityChoice
        value={shown}
        onChange={(visibility) => {
          setShown(visibility)
          wanted.current = visibility
          if (busy.current) return
          busy.current = true
          change.run(visibility)
        }}
      />
      <div className="mt-2 empty:hidden">
        <FormError error={change.error} />
      </div>
    </div>
  )
}
