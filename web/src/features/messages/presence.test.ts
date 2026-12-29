import { expect, it } from 'vitest'
import { applyDiff, rosterOf } from './presence'

const entry = (...refs: string[]) => ({ metas: refs.map((phx_ref) => ({ phx_ref })) })

it('keeps someone online until the last tab closes', () => {
  let roster = rosterOf({ ana: entry('1') })
  roster = applyDiff(roster, { joins: { ana: entry('2'), bia: entry('3') }, leaves: {} })
  roster = applyDiff(roster, { joins: {}, leaves: { ana: entry('1') } })
  expect(Object.keys(roster)).toEqual(['ana', 'bia'])
  expect(Object.keys(applyDiff(roster, { joins: {}, leaves: { ana: entry('2') } }))).toEqual(['bia'])
})
