export function Load({ value }: { value: string }) {
  const [, amount = value, unit = ''] = value.match(/^(.*\d)(\s\D+)$/) ?? []
  return (
    <>
      {amount}
      {unit && <span className="ml-[0.04em] text-[0.42em] font-medium tracking-[-0.01em] opacity-75">{unit}</span>}
    </>
  )
}
