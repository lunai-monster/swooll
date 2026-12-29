import { INPUT } from '~/components/form/input'

export function Search({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <input
      type="search"
      aria-label={label}
      placeholder={label}
      maxLength={60}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={`${INPUT} h-14 max-w-xl text-lg`}
    />
  )
}
