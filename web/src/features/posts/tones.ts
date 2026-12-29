import { hash } from '~/lib/hash'

export const tone = (seed: string) => ['tone-volt', 'tone-ice', 'tone-glow'][hash(seed) % 3]!
export const darkTone = (seed: string) => (hash(seed) % 2 ? 'tone-volt' : 'tone-night')
