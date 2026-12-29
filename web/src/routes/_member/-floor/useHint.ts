import { useEffect, useState } from 'react'

const KEY = 'swooll.floor.known'

export function useHint() {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    try {
      setShown(localStorage.getItem(KEY) === null)
    } catch {
      setShown(false)
    }
  }, [])
  const learn = () => {
    setShown(false)
    try {
      localStorage.setItem(KEY, '1')
    } catch {
      return
    }
  }
  return { shown, learn }
}
