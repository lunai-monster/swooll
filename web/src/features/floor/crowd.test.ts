import { expect, it } from 'vitest'
import { applyCrowd, crowdOf, seat, type Soul, soulsOf } from './crowd'

const user = (id: string) => ({ id, username: id, name: id, avatar_url: null })
const meta = (id: string, phx_ref: string, circle_id: string | null = null) => ({ phx_ref, user: user(id), circle_id, x: 0, y: 0, training: false })

it('moves a person when presence replaces the old place', () => {
  const crowd = crowdOf({ ana: { metas: [meta('ana', '1')] } })
  const next = applyCrowd(crowd, { joins: { ana: { metas: [meta('ana', '2', 'c')] } }, leaves: { ana: { metas: [meta('ana', '1')] } } })
  expect(soulsOf(next)).toMatchObject([{ circle_id: 'c' }])
})

it('keeps a person while another tab is open', () => {
  const crowd = crowdOf({ ana: { metas: [meta('ana', '1'), meta('ana', '2')] } })
  const one = applyCrowd(crowd, { joins: {}, leaves: { ana: { metas: [meta('ana', '2')] } } })
  expect(soulsOf(one)).toHaveLength(1)
  expect(soulsOf(applyCrowd(one, { joins: {}, leaves: { ana: { metas: [meta('ana', '1')] } } }))).toEqual([])
})

it('gives each seat its own place and counts who is standing', () => {
  const souls: Soul[] = Array.from({ length: 15 }, (_, index) => meta(`p${index}`, `${index}`, 'c'))
  const { seated, crowded } = seat(souls)
  expect(new Set(seated.map(({ left, top }) => `${left.toFixed()} ${top.toFixed()}`)).size).toBe(12)
  expect(crowded).toEqual({ c: 3 })
})
