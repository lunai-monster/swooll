import { VISIBILITIES, type Visibility } from '~/lib/visibility'

export const text = (value: unknown, limit = 200) => {
  if (typeof value !== 'string' || value.length > limit) throw new Error('invalid input')
  return value
}

export const visibility = (value: unknown): Visibility => VISIBILITIES.find((known) => known === value) ?? 'followers'

export const amount = (value: unknown) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error('invalid input')
  return value
}

export const segment = (value: unknown) => encodeURIComponent(text(value))
type Toggle = { id: string; active: boolean }
export const toggle = (value: Toggle): Toggle => ({ id: segment(value.id), active: value.active === true })
