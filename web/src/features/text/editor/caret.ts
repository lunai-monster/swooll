export function caretPoint(mirror: HTMLElement, offset: number) {
  const walker = document.createTreeWalker(mirror, NodeFilter.SHOW_TEXT)
  let left = offset
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const size = node.textContent?.length ?? 0
    if (left <= size) {
      const range = document.createRange()
      range.setStart(node, left)
      const area = range.getBoundingClientRect()
      const box = mirror.getBoundingClientRect()
      return { x: area.left - box.left, y: area.bottom - box.top }
    }
    left -= size
  }
  return { x: 0, y: 0 }
}
