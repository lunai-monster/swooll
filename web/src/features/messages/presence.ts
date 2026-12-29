type Metas = { metas: { phx_ref: string }[] }
export type PresenceState = Record<string, Metas>
export type PresenceDiff = { joins: PresenceState; leaves: PresenceState }
export type Roster = Record<string, string[]>

const refs = ({ metas }: Metas) => metas.map(({ phx_ref }) => phx_ref)

export const rosterOf = (state: PresenceState): Roster =>
  Object.fromEntries(Object.entries(state).map(([id, entry]) => [id, refs(entry)]))

export function applyDiff(roster: Roster, diff: PresenceDiff): Roster {
  const next = { ...roster }
  for (const [id, entry] of Object.entries(diff.joins)) next[id] = [...new Set([...(next[id] ?? []), ...refs(entry)])]
  for (const [id, entry] of Object.entries(diff.leaves)) {
    const gone = refs(entry)
    const left = (next[id] ?? []).filter((ref) => !gone.includes(ref))
    if (left.length > 0) next[id] = left
    else delete next[id]
  }
  return next
}
