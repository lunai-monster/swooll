import type { Remark } from '~/features/floor/types'

const PAUSE = 5 * 60_000

export type Row = { remark: Remark; day: boolean; fresh: boolean; follows: boolean }

const dayOf = (iso: string) => new Date(iso).toDateString()

export function rowsOf(remarks: Remark[], since: string | null, me: string | undefined): Row[] {
  const start = since === null ? -1 : remarks.findIndex(({ id, user }) => id > since && user.id !== me)
  return remarks.map((remark, index) => {
    const before = remarks[index - 1]
    const day = !before || dayOf(before.created_at) !== dayOf(remark.created_at)
    const fresh = index === start
    const near = before?.user.id === remark.user.id && Date.parse(remark.created_at) - Date.parse(before.created_at) < PAUSE
    return { remark, day, fresh, follows: near && !day && !fresh && !remark.reply_to_id }
  })
}

const PICTURES = /^[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f\s]+$/u
export const isPicture = (body: string) => body.length <= 24 && PICTURES.test(body)

export const names = (body: string, username: string) => new RegExp(`(^|[^\\w@])@${username}(?!\\w)`, 'i').test(body)
