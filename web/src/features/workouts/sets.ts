import type { WorkoutSet } from './types'

export const inOrder = (sets: WorkoutSet[]) => sets.toSorted((a, b) => a.created_at.localeCompare(b.created_at))

export function latestSet(sets: WorkoutSet[]): WorkoutSet | undefined {
  let latest = sets[0]
  for (const set of sets) if (latest && set.created_at.localeCompare(latest.created_at) >= 0) latest = set
  return latest
}

export function heaviestSet(sets: WorkoutSet[]): WorkoutSet | undefined {
  let heaviest = sets[0]
  for (const set of sets) if (heaviest && set.weight_kg > heaviest.weight_kg) heaviest = set
  return heaviest
}

export const ofExercise = (sets: WorkoutSet[], reference: WorkoutSet | undefined) =>
  sets.filter((set) => set.exercise.id === reference?.exercise.id)

export function groupByExercise(sets: WorkoutSet[]): WorkoutSet[][] {
  const groups = new Map<string, WorkoutSet[]>()
  for (const set of sets) {
    const group = groups.get(set.exercise.id)
    if (group) group.push(set)
    else groups.set(set.exercise.id, [set])
  }
  return [...groups.values()]
}
