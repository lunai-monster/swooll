import { useEffect, useRef, useState } from 'react'
import type { Post } from '~/features/posts/types'

const WIDE = ['(min-width: 1280px)', '(min-width: 1720px)']

function reach(post: Post) {
  const media = post.media.filter((item) => item.url)
  const words = Math.ceil((post.body?.length ?? 0) / 24) * 0.09
  if (media.length === 1) {
    const { width, height } = media[0]!
    return 0.45 + words + (width && height ? Math.min(1.25, height / width) : 1)
  }
  if (media.length > 1) return 0.45 + words + Math.ceil(media.length / 2) * 0.5
  return (post.workout ? 1.4 : 0.45) + words
}

export function useColumns(posts: Post[]) {
  const [count, setCount] = useState(2)
  const [settled, setSettled] = useState(false)
  const kept = useRef({ count: 0, places: new Map<string, number>() })
  useEffect(() => {
    const lists = WIDE.map((query) => matchMedia(query))
    const read = () => {
      setCount(1 + lists.filter((list) => list.matches).length)
      setSettled(true)
    }
    read()
    lists.forEach((list) => list.addEventListener('change', read))
    return () => lists.forEach((list) => list.removeEventListener('change', read))
  }, [])
  if (kept.current.count !== count) kept.current = { count, places: new Map() }
  const { places } = kept.current
  const sizes = Array.from({ length: count }, () => 0)
  for (const post of posts) {
    const place = places.get(post.id)
    if (place !== undefined) sizes[place]! += reach(post)
  }
  for (const post of posts) {
    if (places.has(post.id)) continue
    const place = sizes.indexOf(Math.min(...sizes))
    places.set(post.id, place)
    sizes[place]! += reach(post)
  }
  const columns = sizes.map((_, place) =>
    posts.flatMap((post, order) => (places.get(post.id) === place ? [{ post, order }] : [])),
  )
  return { columns, settled }
}
