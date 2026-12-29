let active: ViewTransition | null = null

export function yieldToClicks(transition: ViewTransition) {
  active = transition
  void transition.finished
    .catch(() => {})
    .then(() => {
      if (active === transition) active = null
    })
}

if (typeof document !== 'undefined') {
  document.addEventListener(
    'click',
    (event) => {
      const transition = active
      if (!transition || event.target !== document.documentElement) return
      const { clientX, clientY } = event
      transition.skipTransition()
      void transition.finished
        .catch(() => {})
        .then(() => {
          const target = document.elementFromPoint(clientX, clientY)
          target?.closest<HTMLElement>('a, button, input, textarea, select, [tabindex]')?.focus({ preventScroll: true })
          target?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, detail: 1, clientX, clientY, view: window }))
        })
    },
    { capture: true },
  )
}
