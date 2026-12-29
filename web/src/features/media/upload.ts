import type { ApiError, Result } from '~/lib/result'
import { completeUpload, createUpload, getMedia } from './media.functions'
import type { Media } from './types'

export const ACCEPT = 'image/jpeg,image/png,image/webp,video/mp4,video/quicktime'
const FAILED = 'upload_failed'
const failed: Result<Media> = { ok: false, error: { code: FAILED, message: '' } }

export const explainUpload = (error: ApiError | null, message: string) => (error?.code === FAILED ? { ...error, message } : error)

export async function uploadAll(files: File[]): Promise<Result<string[]>> {
  const uploads = await Promise.all(files.map(upload))
  const ids: string[] = []
  for (const media of uploads) {
    if (!media.ok) return media
    ids.push(media.data.id)
  }
  return { ok: true, data: ids }
}

export async function upload(file: File): Promise<Result<Media>> {
  const slot = await createUpload({ data: { content_type: file.type, byte_size: file.size } })
  if (!slot.ok) return slot
  const { media, upload } = slot.data
  const sent = await fetch(upload.url, { method: upload.method, headers: upload.headers, body: file })
  if (!sent.ok) return failed
  const queued = await completeUpload({ data: media.id })
  if (!queued.ok) return queued
  for (let attempt = 0; attempt < 240; attempt++) {
    const current = await getMedia({ data: media.id })
    if (!current.ok || current.data.status === 'ready') return current
    if (current.data.status === 'failed') return failed
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
  return failed
}
