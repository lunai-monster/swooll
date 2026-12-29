export type Person = { id: string; username: string; name: string; avatar_url: string | null }

export type Account = Person & {
  email: string
  email_confirmed: boolean
  bio: string | null
  locale: string | null
  unit_system: 'metric' | 'imperial'
  terms_accepted: boolean
}

export type Profile = Person & {
  bio: string | null
  created_at: string
  followers_count: number
  following_count: number
  followed_by_me: boolean
  follows_me: boolean
}

export type Exercise = { id: string; slug: string; muscle_group: string; equipment: string; name: string }

export type WorkoutSet = {
  id: string
  workout_id: string
  weight_kg: number
  weight_lb: number
  reps: number
  rpe: number | null
  is_pr: boolean
  created_at: string
  exercise: Exercise
}

export type Workout = {
  id: string
  title: string | null
  visibility: string
  started_at: string
  finished_at: string | null
  live: boolean
  user: Person
  sets: WorkoutSet[]
  sets_count: number
  volume_kg: number
  volume_lb: number
}

export type Media = {
  id: string
  kind: 'image' | 'video'
  status: string
  alt: string | null
  width: number | null
  height: number | null
  url: string | null
  thumbnail_url: string | null
}

export type Post = {
  id: string
  body: string | null
  visibility: string
  respects_count: number
  comments_count: number
  respected_by_me: boolean
  created_at: string
  user: Person
  workout: Workout | null
  media: Media[]
}

export type Comment = { id: string; post_id: string; body: string; created_at: string; user: Person }

export type Legal = { min_age: number; terms_url: string | null; privacy_url: string | null }

export type ApiError = {
  code: string
  message: string
  fields?: Record<string, { code: string; message: string }[]>
}

export type Result<T> = { ok: true; data: T; next?: string | null } | { ok: false; error: ApiError }

export type Gym = { id: string; name: string; city: string; region: string | null; country: string; active_count: number }

export type Checkin = { id: string; created_at: string; expires_at: string; user: Person }

export type Message = { id: string; conversation_id: string; body: string | null; created_at: string; user: Person; media: Media[] }

export type Conversation = {
  id: string
  kind: string
  title: string | null
  unread_count: number
  participants: Person[]
  last_message: Message | null
}

export type Notification = {
  id: string
  kind: 'follow' | 'respect' | 'comment'
  post_id: string | null
  read_at: string | null
  created_at: string
  actor: Person
}

export type Upload = { media: Media; upload: { method: string; url: string; headers: Record<string, string> } }

export type Visibility = 'public' | 'followers' | 'private'
