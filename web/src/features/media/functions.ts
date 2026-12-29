import { createServerFn } from '@tanstack/react-start'
import { call } from '~/server/backend.server'
import { amount, segment, text } from '~/server/input'
import type { Media, Upload } from './types'

export const createUpload = createServerFn({ method: 'POST' })
  .validator((data: { content_type: string; byte_size: number }) => ({
    content_type: text(data.content_type),
    byte_size: amount(data.byte_size),
  }))
  .handler(({ data }) => call<Upload>('/media', { method: 'POST', body: data }))

export const completeUpload = createServerFn({ method: 'POST' })
  .validator(segment)
  .handler(({ data: id }) => call<Media>(`/media/${id}/complete`, { method: 'POST' }))

export const getMedia = createServerFn()
  .validator(segment)
  .handler(({ data: id }) => call<Media>(`/media/${id}`))
