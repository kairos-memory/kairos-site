import { useEffect, useState } from 'react'

const STORAGE_KEY = 'kairos-site:roaming-duck'

/** Whether the roaming duck is on. Off by default; the reader's choice is remembered in localStorage. */
export function useDuckToggle(): [boolean, () => void] {
  const [on, setOn] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'on'
    } catch {
      return false
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off')
    } catch {
      // Storage unavailable (private mode): the toggle still works for this visit.
    }
  }, [on])
  return [on, () => setOn((v) => !v)]
}
