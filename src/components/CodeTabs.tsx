/**
 * A code frame with line numbers, the language's name and a copy button, holding one or more tabs (cURL, Python, ...).
 * Choosing a tab remembers its label in localStorage, so every frame on the site that has a tab of that label switches
 * with it.
 */
import { useEffect, useId, useMemo, useState, useSyncExternalStore } from 'react'

import { highlight, toLines } from './highlight'

/** `label` is empty for a frame with no title of its own. */
export type CodeTab = { label: string; lang: string; text: string }

/** How each language is named in the corner of its frame; any other goes by its tag. */
const LANGUAGE_NAMES: Record<string, string> = {
  bash: 'Shell',
  python: 'Python',
  javascript: 'JavaScript',
  json: 'JSON',
  text: 'Text',
}

const STORAGE_KEY = 'kairos-code-tab'
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

function readPreferred(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function writePreferred(label: string) {
  try {
    localStorage.setItem(STORAGE_KEY, label)
  } catch {
    // Storage can be off (private mode); the choice then lasts only for this frame.
  }
  listeners.forEach((listener) => listener())
}

export function CodeTabs({ tabs }: { tabs: CodeTab[] }) {
  const id = useId()
  const preferred = useSyncExternalStore(subscribe, readPreferred, () => null)
  const [chosen, setChosen] = useState(0)
  const [copied, setCopied] = useState(false)
  const preferredIndex = tabs.findIndex((tab) => tab.label === preferred)
  const index = preferredIndex >= 0 ? preferredIndex : Math.min(chosen, tabs.length - 1)
  const tab = tabs[index]
  const language = LANGUAGE_NAMES[tab.lang] ?? tab.lang
  const lines = useMemo(() => toLines(highlight(tab.text, tab.lang)), [tab])

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(timer)
  }, [copied])

  const choose = (i: number) => {
    setChosen(i)
    if (tabs.length > 1) writePreferred(tabs[i].label)
  }

  const copy = () =>
    navigator.clipboard?.writeText(tab.text).then(
      () => setCopied(true),
      () => {},
    )

  return (
    <div className="code-tabs">
      <div className="code-tabs-bar">
        {tabs.length > 1 ? (
          <div role="tablist" className="code-tabs-list">
            {tabs.map((t, i) => (
              <button
                key={t.label}
                type="button"
                role="tab"
                id={`${id}-tab-${i}`}
                aria-selected={i === index}
                aria-controls={`${id}-panel`}
                className="code-tab"
                onClick={() => choose(i)}
              >
                {t.label}
              </button>
            ))}
          </div>
        ) : (
          <span className="code-tabs-title">{tab.label === language ? '' : tab.label}</span>
        )}
        <span className="code-lang">{language}</span>
        <button type="button" className="code-copy" onClick={copy} aria-label={`Copy ${tab.label || language} code`}>
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre
        id={`${id}-panel`}
        className="code-tabs-panel"
        {...(tabs.length > 1 ? { role: 'tabpanel', 'aria-labelledby': `${id}-tab-${index}` } : {})}
        tabIndex={0}
      >
        <code className={tab.lang ? `language-${tab.lang}` : undefined}>
          {lines.map((line, i) => (
            <span key={i} className="code-line">
              {line.map((token, j) =>
                token.kind === 'plain' ? (
                  token.text
                ) : (
                  <span key={j} className={`tok-${token.kind}`}>
                    {token.text}
                  </span>
                ),
              )}
              {'\n'}
            </span>
          ))}
        </code>
      </pre>
    </div>
  )
}
