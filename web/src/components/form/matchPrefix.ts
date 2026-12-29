const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function matchPrefix(names: string[], typed: string, from: number) {
  const text = plain(typed)
  const repeated = text.length > 0 && [...text].every((letter) => letter === text[0])
  const wanted = repeated ? text[0]! : text
  const start = repeated ? from + 1 : Math.max(0, from)
  for (let step = 0; step < names.length; step++) {
    const index = (start + step) % names.length
    if (plain(names[index]!).startsWith(wanted)) return index
  }
  return -1
}
