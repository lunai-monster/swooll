import { useQueryClient } from '@tanstack/react-query'
import { type FeedStyle, setFeed } from '~/server/functions'
import { sessionQuery } from './queries'

export function useFeedStyle() {
  const client = useQueryClient()
  return (feed: FeedStyle) => {
    client.setQueryData(sessionQuery.queryKey, (session) => session && { ...session, feed })
    window.scrollTo(0, 0)
    void setFeed({ data: feed })
  }
}
