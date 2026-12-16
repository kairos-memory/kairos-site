import { useEffect, useLayoutEffect, useState } from 'react'

/** 'graph' is the dark theme with the pages' sections explored as a graph. */
export type Theme = 'dark' | 'light' | 'graph'

const STORAGE_KEY = 'kairos-site:theme'

/** The mode the switch moves to next: light, then dark, then graph, then back to light. */
export const NEXT_THEME: Record<Theme, Theme> = { light: 'dark', dark: 'graph', graph: 'light' }

const stored = (): Theme => {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value === 'dark' || value === 'graph' ? value : 'light'
  } catch {
    return 'light'
  }
}

/**
 * Light, dark or graph mode. Light by default; the reader's choice is remembered in localStorage. The colours are set
 * on <html data-theme> (graph mode uses the dark colours) and the view on <html data-view>, before paint; site.css
 * restyles the page from them.
 */
export function useThemeToggle(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(stored)
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme === 'light' ? 'light' : 'dark'
    document.documentElement.dataset.view = theme === 'graph' ? 'graph' : 'page'
  }, [theme])
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      // Storage unavailable (private mode): the switch still works for this visit.
    }
  }, [theme])
  return [theme, () => setTheme((t) => NEXT_THEME[t])]
}
