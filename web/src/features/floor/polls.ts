import type { Poll } from './types'

export const FEWEST = 2
export const MOST = 6

export const choicesOf = (lines: string[]) => [...new Set(lines.map((line) => line.trim()).filter(Boolean))]

export const voted = (poll: Poll, choice: number | null): Poll => ({
  ...poll,
  mine: choice,
  counts: poll.counts.map((count, index) => count - Number(index === poll.mine) + Number(index === choice)),
})

export const sharesOf = ({ counts }: Poll) => {
  const total = counts.reduce((sum, count) => sum + count, 0)
  return { total, shares: counts.map((count) => (total === 0 ? 0 : count / total)) }
}
