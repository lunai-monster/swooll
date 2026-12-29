import { useState } from 'react'

export function Ticker({ value }: { value: number }) {
  const [shown, setShown] = useState({ value, turn: '' })
  if (shown.value !== value) setShown({ value, turn: value > shown.value ? 'tick-up' : 'tick-down' })
  return (
    <span key={value} className={shown.turn}>
      {value}
    </span>
  )
}
