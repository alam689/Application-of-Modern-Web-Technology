import { useCallback, useEffect, useState } from 'react'

const KEY = 'mwg:curriculum-progress'

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    return new Set(raw ? JSON.parse(raw) : [])
  } catch {
    return new Set()
  }
}

/** Chapter completion, persisted locally. Storage failures degrade to in-memory. */
export function useProgress() {
  const [read, setRead] = useState(load)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify([...read]))
    } catch {
      /* private mode or quota — progress simply does not survive reload */
    }
  }, [read])

  const toggle = useCallback((id) => {
    setRead((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const reset = useCallback(() => setRead(new Set()), [])

  return { read, toggle, reset }
}
