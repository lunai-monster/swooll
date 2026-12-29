import { expect, it } from 'vitest'

const files = import.meta.glob<string>('./**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true })
const LAYERS = ['routes', 'features', 'components', 'lib']

const layer = (path: string) => LAYERS.indexOf(path.split('/')[0]!)

it('only imports from the same layer or below', () => {
  const broken = Object.entries(files).flatMap(([path, code]) => {
    const own = layer(path.slice(2))
    if (own < 0) return []
    return [...code.matchAll(/from '~\/([^']+)'/g)]
      .map(([, target]) => target!)
      .filter((target) => layer(target) >= 0 && layer(target) < own)
      .map((target) => `${path} -> ${target}`)
  })
  expect(broken).toEqual([])
})
