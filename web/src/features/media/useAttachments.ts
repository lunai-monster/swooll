import { type ClipboardEvent, type DragEvent, useEffect, useRef, useState } from 'react'
import { ACCEPT } from './upload'

const LIMIT = 10

export type Attachment = { file: File; url: string }

export const release = (attachments: Attachment[]) => attachments.forEach(({ url }) => URL.revokeObjectURL(url))

export function useAttachments() {
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [dropping, setDropping] = useState(false)
  const current = useRef(attachments)
  useEffect(() => {
    current.current = attachments
  }, [attachments])
  useEffect(() => () => release(current.current), [])

  const attach = (files: File[]) => {
    const added = files
      .filter((file) => ACCEPT.split(',').includes(file.type))
      .slice(0, LIMIT - attachments.length)
      .map((file) => ({ file, url: URL.createObjectURL(file) }))
    setAttachments((all) => [...all, ...added])
  }

  return {
    attachments,
    attach,
    detach: (attachment: Attachment) => {
      release([attachment])
      setAttachments((all) => all.filter(({ url }) => url !== attachment.url))
    },
    take: () => {
      current.current = []
      setAttachments([])
      return attachments
    },
    area: {
      'data-dropping': dropping || undefined,
      onPaste: (event: ClipboardEvent) => {
        const files = [...event.clipboardData.files]
        if (files.length === 0) return
        event.preventDefault()
        attach(files)
      },
      onDragOver: (event: DragEvent) => {
        if (!event.dataTransfer.types.includes('Files')) return
        event.preventDefault()
        setDropping(true)
      },
      onDragLeave: () => setDropping(false),
      onDrop: (event: DragEvent) => {
        if (event.dataTransfer.files.length === 0) return
        event.preventDefault()
        setDropping(false)
        attach([...event.dataTransfer.files])
      },
    },
  }
}
