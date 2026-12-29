import type { Person } from '~/features/people/types'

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
