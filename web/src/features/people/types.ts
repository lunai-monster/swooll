export type Person = { id: string; username: string; name: string; avatar_url: string | null }

export type Profile = Person & {
  bio: string | null
  created_at: string
  followers_count: number
  following_count: number
  followed_by_me: boolean
  follows_me: boolean
}
