import type { Reaction } from './types'

export const EMOJIS = ['💪', '🔥', '👏', '😂', '❤️', '🐐', '🙌', '💯', '🎉', '🤝', '👀', '🤔', '😮', '😢', '😅', '✅']

export function toggled(reactions: Reaction[], emoji: string, active: boolean): Reaction[] {
  const known = reactions.find((reaction) => reaction.emoji === emoji)
  if ((known?.mine ?? false) === active) return reactions
  if (!known) return [...reactions, { emoji, count: 1, mine: true }]
  const count = known.count + (active ? 1 : -1)
  return count > 0
    ? reactions.map((reaction) => (reaction === known ? { emoji, count, mine: active } : reaction))
    : reactions.filter((reaction) => reaction !== known)
}

export const counted = (reactions: Reaction[], counts: Omit<Reaction, 'mine'>[], own?: { emoji: string; active: boolean }): Reaction[] =>
  counts.map(({ emoji, count }) => ({
    emoji,
    count,
    mine: own?.emoji === emoji ? own.active : (reactions.find((reaction) => reaction.emoji === emoji)?.mine ?? false),
  }))
