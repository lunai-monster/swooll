import { hash } from '~/lib/hash'

export const tone = (seed: string) => ['tone-volt', 'tone-ice', 'tone-glow'][hash(seed) % 3]!
