export type Media = {
  id: string
  kind: 'image' | 'video'
  status: string
  alt: string | null
  width: number | null
  height: number | null
  url: string | null
  thumbnail_url: string | null
}

export type Upload = { media: Media; upload: { method: string; url: string; headers: Record<string, string> } }
