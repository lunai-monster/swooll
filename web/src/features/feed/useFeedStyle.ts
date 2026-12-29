import { useQueryClient } from '@tanstack/react-query'
import { type FeedStyle, setFeed } from '~/features/session/functions'
import { sessionQuery } from '~/features/session/queries'
import { warp } from './warp'

export function useFeedStyle() {
  const client = useQueryClient()
  return (feed: FeedStyle) => {
    void setFeed({ data: feed })
    void warp(feed, () => {
      client.setQueryData(sessionQuery.queryKey, (session) => session && { ...session, feed })
      window.scrollTo(0, 0)
    })
  }
}
