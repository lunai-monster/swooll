import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'

type Pages = { hasNextPage: boolean; isFetchingNextPage: boolean; fetchNextPage: () => unknown }

export function More({ query }: { query: Pages }) {
  const { t } = useTranslation()
  const box = useRef<HTMLDivElement>(null)
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query
  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage || !box.current) return
    const watch = new IntersectionObserver(([entry]) => entry?.isIntersecting && fetchNextPage(), {
      rootMargin: '0px 0px 1800px',
    })
    watch.observe(box.current)
    return () => watch.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])
  if (!hasNextPage) return null
  return (
    <div ref={box} className="flex justify-center py-6">
      <button type="button" aria-busy={isFetchingNextPage} disabled={isFetchingNextPage} onClick={() => fetchNextPage()} className="btn btn-soft">
        {t('feed.more')}
      </button>
    </div>
  )
}
