import { expect, it } from 'vitest'
import { groupByExercise, heaviestSet, inOrder, latestSet } from './sets'
import type { WorkoutSet } from './types'

const set = (id: string, weight_kg: number, minute: number, exercise = 'squat') =>
  ({ id, weight_kg, created_at: `2026-12-29T10:0${minute}:00Z`, exercise: { id: exercise } }) as WorkoutSet
const sets = [set('b', 100, 2), set('a', 60, 1), set('d', 40, 4, 'press'), set('c', 100, 3)]
const ids = (list: WorkoutSet[]) => list.map(({ id }) => id)

it('orders sets without touching the original list', () => {
  expect(ids(inOrder(sets))).toEqual(['a', 'b', 'c', 'd'])
  expect(ids(sets)).toEqual(['b', 'a', 'd', 'c'])
})

it('finds the latest set and the first of the heaviest', () => {
  expect(latestSet(sets)?.id).toBe('d')
  expect(heaviestSet(sets)?.id).toBe('b')
  expect(latestSet([])).toBeUndefined()
  expect(heaviestSet([])).toBeUndefined()
})

it('groups sets by exercise in order of appearance', () => {
  expect(groupByExercise(sets).map(ids)).toEqual([['b', 'a', 'c'], ['d']])
})
