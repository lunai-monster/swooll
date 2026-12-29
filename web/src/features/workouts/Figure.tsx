import { Load } from './Load'

export function Figure({ value, label }: { value: string; label: string }) {
  return (
    <span className="flex flex-col gap-0.5">
      <span className="figure text-3xl" suppressHydrationWarning>
        <Load value={value} />
      </span>{' '}
      <span className="text-sm opacity-80">{label}</span>
    </span>
  )
}
