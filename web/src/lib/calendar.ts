import type { Unit } from './weight'
import { volume } from './weight'

type Trained = { started_at: string; volume_kg: number; volume_lb: number }
export type Day = { key: string; date: Date; total: number; count: number }

const key = (date: Date) => `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`

export function lastDays(workouts: Trained[], length: number, unit: Unit, now = new Date()): Day[] {
  const totals = new Map<string, { total: number; count: number }>()
  for (const workout of workouts) {
    const day = key(new Date(workout.started_at))
    const seen = totals.get(day) ?? { total: 0, count: 0 }
    totals.set(day, { total: seen.total + volume(workout, unit), count: seen.count + 1 })
  }
  return Array.from({ length }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (length - 1 - index))
    return { key: key(date), date, ...(totals.get(key(date)) ?? { total: 0, count: 0 }) }
  })
}
