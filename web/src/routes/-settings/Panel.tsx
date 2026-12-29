import type { ReactNode } from 'react'

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid content-start gap-5 panel p-5 md:p-6">
      <h2 className="text-2xl title">{title}</h2>
      {children}
    </section>
  )
}
