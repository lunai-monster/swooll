export type Edit = { value: string; start: number; end: number }

export function toggleMark({ value, start, end }: Edit, marker: string): Edit {
  const size = marker.length
  const chosen = value.slice(start, end)
  const lead = chosen.length - chosen.trimStart().length
  const from = start + lead
  const to = Math.max(from, end - (chosen.length - chosen.trimEnd().length))
  const single = marker === '*' && (value[from - 2] === '*' || value[to + 1] === '*')
  if (!single && value.slice(from - size, from) === marker && value.slice(to, to + size) === marker)
    return { value: value.slice(0, from - size) + value.slice(from, to) + value.slice(to + size), start: from - size, end: to - size }
  return { value: value.slice(0, from) + marker + value.slice(from, to) + marker + value.slice(to), start: from + size, end: to + size }
}

export function togglePrefix({ value, start, end }: Edit, prefix: string): Edit {
  const from = value.lastIndexOf('\n', start - 1) + 1
  const stop = value.indexOf('\n', end)
  const to = stop < 0 ? value.length : stop
  const lines = value.slice(from, to).split('\n')
  const on = lines.every((line) => line.startsWith(prefix))
  const next = lines.map((line) => (on ? line.slice(prefix.length) : prefix + line.replace(/^(#|>|-|•|\d{1,2}[.)])\s+/, ''))).join('\n')
  const caret = from + next.length
  return { value: value.slice(0, from) + next + value.slice(to), start: lines.length > 1 ? from : caret, end: caret }
}

export function continueList({ value, start, end }: Edit): Edit | null {
  if (start !== end) return null
  const from = value.lastIndexOf('\n', start - 1) + 1
  const [marker, bullet, digits, close] = value.slice(from, start).match(/^(?:([-•])|(\d{1,2})([.)]))\s+/) ?? []
  if (!marker) return null
  if (from + marker.length === start) return { value: value.slice(0, from) + value.slice(start), start: from, end: from }
  const next = `\n${bullet ?? `${Number(digits) + 1}${close}`} `
  return { value: value.slice(0, start) + next + value.slice(start), start: start + next.length, end: start + next.length }
}

export function insertLift({ value, start, end }: Edit, unit: string): Edit {
  const before = value.slice(0, start)
  const gap = !before || /\s$/.test(before) ? '' : ' '
  const load = unit === 'lb' ? '225' : '100'
  const from = start + gap.length
  return { value: `${before}${gap}${load}${unit} x 5${value.slice(end)}`, start: from, end: from + load.length }
}

export const mentionAt = (value: string, caret: number) => {
  const found = value.slice(0, caret).match(/(?:^|[\s(*=])@([a-z0-9_]{1,30})$/i)
  return found ? { term: found[1]!.toLowerCase(), from: caret - found[1]!.length } : null
}

export function apply(box: HTMLTextAreaElement, { value, start, end }: Edit) {
  const old = box.value
  let head = 0
  while (head < old.length && head < value.length && old[head] === value[head]) head++
  let tail = 0
  while (tail < old.length - head && tail < value.length - head && old[old.length - 1 - tail] === value[value.length - 1 - tail]) tail++
  const text = value.slice(head, value.length - tail)
  box.focus()
  if (text || old.length - tail > head) {
    box.setSelectionRange(head, old.length - tail)
    if (!(text ? document.execCommand('insertText', false, text) : document.execCommand('delete'))) {
      box.setRangeText(text)
      box.dispatchEvent(new Event('input', { bubbles: true }))
    }
  }
  box.setSelectionRange(start, end)
}
