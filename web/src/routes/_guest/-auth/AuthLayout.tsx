import type { ReactNode } from 'react'
import { Dither } from '~/components/dither/Dither'

export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="relative isolate flex flex-1 justify-end">
      <Dither still="auth" src="/photos/lifter.webp" focus="30% 0%" clear="right top" className="absolute inset-y-0 left-0 -z-10 w-3/5 max-lg:hidden" />
      <div className="mx-auto w-full max-w-md px-4 pt-24 pb-10 lg:mx-0 lg:mr-[8vw] lg:self-center">
        <h1 className="display mb-8 text-section">{title}</h1>
        {children}
      </div>
    </section>
  )
}
