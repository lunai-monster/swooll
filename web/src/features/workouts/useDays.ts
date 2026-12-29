import { useEffect, useState } from 'react'
import { useSession } from '~/features/session/useSession'
import { lastDays } from './days'
import type { Workout } from './types'

export function useDays(workouts: Workout[], length: number) {
  const { unit } = useSession()
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => setNow(new Date()), [])
  return now && lastDays(workouts, length, unit, now)
}
