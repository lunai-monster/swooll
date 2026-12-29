import type { Circle } from './types'

export type Branch = { circle: Circle; depth: number }

const SHORTEST = 4

export const keyword = (title: string) =>
  title
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length >= SHORTEST)
    .reduce((longest, word) => (word.length > longest.length ? word : longest), '')

export function grow(circles: Circle[]): Branch[] {
  const known = new Set(circles.map(({ id }) => id))
  const under = new Map<string | null, Circle[]>()
  for (const circle of circles) {
    const parent = circle.parent_id && known.has(circle.parent_id) ? circle.parent_id : null
    under.set(parent, [...(under.get(parent) ?? []), circle])
  }
  const latest = (circle: Circle): string =>
    (under.get(circle.id) ?? []).map(latest).reduce((a, b) => (a > b ? a : b), circle.activity_id)
  const walk = (parent: string | null, depth: number): Branch[] =>
    (under.get(parent) ?? [])
      .map((circle) => ({ circle, at: latest(circle) }))
      .sort((a, b) => (a.at < b.at ? 1 : -1))
      .flatMap(({ circle }) => [{ circle, depth }, ...walk(circle.id, depth + 1)])
  return walk(null, 0)
}
