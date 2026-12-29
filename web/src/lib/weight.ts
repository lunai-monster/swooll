export type Unit = 'kg' | 'lb'

const RACKS: Record<Unit, { bar: number; plates: number[] }> = {
  kg: { bar: 20, plates: [25, 20, 15, 10, 5, 2.5, 1.25] },
  lb: { bar: 45, plates: [55, 45, 35, 25, 10, 5, 2.5] },
}

export const rack = (unit: Unit) => RACKS[unit]

export function platesPerSide(weight: number, unit: Unit): number[] {
  const { bar, plates } = RACKS[unit]
  let side = (weight - bar) / 2
  const loaded: number[] = []
  for (const plate of plates) {
    while (side + 0.01 >= plate) {
      loaded.push(plate)
      side -= plate
    }
  }
  return loaded
}

export function plateColor(plate: number, unit: Unit): string {
  const colors: Record<Unit, Record<number, string>> = {
    kg: { 25: 'var(--color-red)', 20: 'var(--color-blue)', 15: 'var(--color-yellow)', 10: 'var(--color-green)' },
    lb: { 55: 'var(--color-red)', 45: 'var(--color-blue)', 35: 'var(--color-yellow)', 25: 'var(--color-green)' },
  }
  return colors[unit][plate] ?? 'var(--color-steel)'
}

export const pick = (item: { weight_kg: number; weight_lb: number }, unit: Unit) =>
  unit === 'kg' ? item.weight_kg : item.weight_lb

export const volume = (item: { volume_kg: number; volume_lb: number }, unit: Unit) =>
  unit === 'kg' ? item.volume_kg : item.volume_lb
