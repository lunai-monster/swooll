export function Words({ text, className, by }: { text: string; className: string; by?: string }) {
  const size =
    text.length <= 18
      ? 'line-clamp-4 text-[max(1.050rem,16cqw)] leading-[1.02]'
      : text.length <= 45
      ? 'line-clamp-4 text-[max(1.050rem,14cqw)] leading-[1.06]'
      : text.length <= 100
        ? 'line-clamp-6 text-[max(1rem,10cqw)] leading-[1.1]'
        : 'line-clamp-7 text-[max(0.95rem,7.600cqw)] leading-[1.18]'
  return (
    <div className={`@container flex flex-col justify-between overflow-hidden rounded-card ${className}`}>
      <p className={`m-[7cqw] pb-[0.1em] font-semibold text-pretty whitespace-pre-line break-words tracking-[-0.03em] ${size}`}>{text.replace(/\n\s*\n/g, '\n')}</p>
      {by && <p className="mx-[7cqw] mb-[6cqw] truncate text-[max(0.8rem,4.500cqw)] font-medium">{by}</p>}
    </div>
  )
}
