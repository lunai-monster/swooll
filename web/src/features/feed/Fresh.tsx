import { useEffect, useState } from 'react'
import { Icon } from '~/components/Icon'
import type { Post } from '~/features/posts/types'
import { useSession } from '~/features/session/useSession'

export function Fresh({ posts }: { posts: Post[] }) {
  const { t } = useSession()
  const newest = posts[0]?.id
  const [seen, setSeen] = useState(newest)
  useEffect(() => {
    const check = () => {
      if (window.scrollY < 300) setSeen(newest)
    }
    check()
    window.addEventListener('scroll', check, { passive: true })
    return () => window.removeEventListener('scroll', check)
  }, [newest])
  const count = posts.findIndex((post) => post.id === seen)
  if (count <= 0) return null
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className="btn btn-main land fixed top-20 left-1/2 z-20 -translate-x-1/2"
    >
      <Icon name="up" className="size-5" />
      {t('feed.fresh', { count })}
    </button>
  )
}
