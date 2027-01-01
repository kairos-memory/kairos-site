/**
 * The case study's written sections (src/content/case-study/*.md), in a small subset of Markdown so the team can edit
 * the text as plain files:
 *  - `### Heading` and `#### Heading`; a `###` heading's id is headingId(text), so #/<page>/<id> links to it;
 *  - paragraphs (lines joined until a blank line);
 *  - `- item` / `* item` and `1. item` lists, nested by indenting, with indented lines continuing an item;
 *  - fenced ``` blocks, shown as diagrams;
 *  - fences tagged ```lang, shown as code coloured for that language;
 *  - fences tagged ```lang tab=Label, grouped with the tab= fences right after them into one tabbed code frame, and
 *    a fence tagged ```lang title=Label, a code frame of its own under that label (components/CodeTabs.tsx);
 *  - a line `<visual: what goes here>`, drawn as the animated figure visuals/Visual.tsx picks for that description;
 *  - a line `<endpoint: METHOD /path — summary>`, drawn as an API route heading with a method badge; its id is
 *    endpointId(method, path), so #/<page>/<id> links to it;
 *  - `| a | b |` tables: a header row, a `|---|---|` row, then body rows (write `\|` for a literal bar);
 *  - `---` as a divider;
 *  - inline **bold**, *italic*, ~~struck~~, `code` and [links](href).
 * Anything else is shown as plain text.
 */
import type { ReactNode } from 'react'

import { Visual } from '../visuals/Visual'
import { CodeTabs, type CodeTab } from './CodeTabs'
import '../styles/reference.css'

/** `value` is an ordered item's own number, so a numbered list can carry on from an earlier one. */
type ListItem = { text: string[]; value?: number; children: ListNode | null }
type ListNode = { type: 'list'; ordered: boolean; items: ListItem[] }
type Node =
  | { type: 'heading'; level: 3 | 4; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'code'; text: string }
  | { type: 'tabs'; tabs: CodeTab[] }
  | { type: 'visual'; label: string }
  | { type: 'divider' }
  | { type: 'endpoint'; method: string; path: string; summary: string }
  | { type: 'table'; head: string[]; rows: string[][] }
  | ListNode

const LIST_ITEM = /^(\s*)([-*]|\d+\.)\s+(.*)$/
const VISUAL = /^<\s*visual\b:?\s*(.*?)\s*>$/i
const ENDPOINT = /^<\s*endpoint\b:?\s*([A-Z]+)\s+(\S+)\s*(?:—\s*(.*?))?\s*>$/
const TABLE_ROW = /^\|.*\|$/
/** A fence's opening line with a `tab=` or `title=` label: the language, the keyword and the label. */
const LABELLED_FENCE = /^```\s*(\S*)\s+(tab|title)=(.+)$/

/** The id of an endpoint heading: `POST /v1/graphs/{graph_id}` becomes `post-v1-graphs-graph-id`. */
export const endpointId = (method: string, path: string) =>
  `${method}-${path}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** The id of a `###` heading: `Search & Retrieval` becomes `search-retrieval`. */
export const headingId = (text: string) =>
  text
    .replace(/[`*~]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** Reads the fence whose opening line is lines[start]; returns its body and the index of the line after it. */
function readFence(lines: string[], start: number): [string, number] {
  const body: string[] = []
  let i = start + 1
  while (i < lines.length && !lines[i].trim().startsWith('```')) body.push(lines[i++])
  return [body.join('\n'), i + 1]
}

/** A table row's cells: split on bars that are not escaped as `\|`, without the outer bars. */
const cellsOf = (line: string) =>
  line
    .trim()
    .slice(1, -1)
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replace(/\\\|/g, '|'))

/** A line that starts a block of its own, so it ends a paragraph. */
const startsBlock = (trimmed: string) =>
  /^(#{3,4}\s|```|---$|>\s)/.test(trimmed) || VISUAL.test(trimmed) || ENDPOINT.test(trimmed) || TABLE_ROW.test(trimmed)

const indentOf = (line: string) => line.length - line.trimStart().length

/** Reads a list starting at `start`; returns it and the index of the first line after it. */
function parseList(lines: string[], start: number): [ListNode, number] {
  const first = LIST_ITEM.exec(lines[start])!
  const indent = first[1].length
  const list: ListNode = { type: 'list', ordered: /\d/.test(first[2]), items: [] }
  let i = start
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) {
      // A blank line ends the list unless the next line carries on inside it.
      const next = lines[i + 1]
      if (next !== undefined && next.trim() && indentOf(next) > indent) {
        i++
        continue
      }
      if (next !== undefined && LIST_ITEM.test(next) && indentOf(next) === indent) {
        i++
        continue
      }
      break
    }
    const match = LIST_ITEM.exec(line)
    const lineIndent = indentOf(line)
    if (match && lineIndent === indent) {
      list.items.push({ text: [match[3]], value: list.ordered ? parseInt(match[2], 10) : undefined, children: null })
      i++
    } else if (match && lineIndent > indent && list.items.length) {
      const [child, end] = parseList(lines, i)
      list.items[list.items.length - 1].children = child
      i = end
    } else if (lineIndent > indent && list.items.length) {
      // An indented line continues the current item.
      list.items[list.items.length - 1].text.push(line.trim())
      i++
    } else {
      break
    }
  }
  return [list, i]
}

export function parseMarkdown(source: string): Node[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const nodes: Node[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()
    if (!trimmed) {
      i++
    } else if (/^>\s/.test(trimmed)) {
      const text: string[] = []
      while (i < lines.length && /^>\s/.test(lines[i].trim())) {
        text.push(lines[i++].trim().slice(1).trimStart())
      }
      nodes.push({ type: 'quote', text: text.join(' ') })
    } else if (LABELLED_FENCE.test(trimmed)) {
      const tabs: CodeTab[] = []
      let keyword = ''
      // A title= fence stands alone; tab= fences gather the tab= fences that follow, across blank lines.
      do {
        const [, lang, kind, label] = LABELLED_FENCE.exec(lines[i].trim())!
        const [text, end] = readFence(lines, i)
        tabs.push({ label: label.trim(), lang, text })
        keyword = kind
        i = end
        let next = i
        while (next < lines.length && !lines[next].trim()) next++
        const match = keyword === 'tab' && next < lines.length ? LABELLED_FENCE.exec(lines[next].trim()) : null
        if (!match || match[2] !== 'tab') break
        i = next
      } while (i < lines.length)
      nodes.push({ type: 'tabs', tabs })
    } else if (trimmed.startsWith('```')) {
      const [text, end] = readFence(lines, i)
      const lang = trimmed.slice(3).trim()
      i = end
      nodes.push(lang ? { type: 'tabs', tabs: [{ label: '', lang, text }] } : { type: 'code', text })
    } else if (/^#{3,4}\s/.test(trimmed)) {
      const level = trimmed.startsWith('####') ? 4 : 3
      nodes.push({ type: 'heading', level, text: trimmed.replace(/^#+\s*/, '') })
      i++
    } else if (trimmed === '---') {
      nodes.push({ type: 'divider' })
      i++
    } else if (VISUAL.test(trimmed)) {
      nodes.push({ type: 'visual', label: VISUAL.exec(trimmed)![1] })
      i++
    } else if (ENDPOINT.test(trimmed)) {
      const [, method, path, summary = ''] = ENDPOINT.exec(trimmed)!
      nodes.push({ type: 'endpoint', method, path, summary })
      i++
    } else if (TABLE_ROW.test(trimmed)) {
      const rows: string[][] = []
      while (i < lines.length && TABLE_ROW.test(lines[i].trim())) rows.push(cellsOf(lines[i++]))
      // The second row is the `|---|` line under the header.
      const [head, , ...body] = rows
      nodes.push({ type: 'table', head, rows: body })
    } else if (LIST_ITEM.test(line)) {
      const [list, end] = parseList(lines, i)
      nodes.push(list)
      i = end
    } else {
      const text: string[] = []
      while (i < lines.length && lines[i].trim() && !LIST_ITEM.test(lines[i]) && !startsBlock(lines[i].trim())) {
        text.push(lines[i++].trim())
      }
      nodes.push({ type: 'paragraph', text: text.join(' ') })
    }
  }
  return nodes
}

const INLINE = /(\*\*[^*]+\*\*|~~[^~]+~~|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|\*[^*\s][^*]*\*)/g

/** Bold, italic, struck-through, code and link spans within a line of text. */
export function Inline({ text }: { text: string }) {
  const parts = text.split(INLINE)
  return (
    <>
      {parts.map((part, i) => {
        if (i % 2 === 0) return part
        if (part.startsWith('**'))
          return (
            <strong key={i}>
              <Inline text={part.slice(2, -2)} />
            </strong>
          )
        if (part.startsWith('~~'))
          return (
            <s key={i}>
              <Inline text={part.slice(2, -2)} />
            </s>
          )
        if (part.startsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>
        if (part.startsWith('[')) {
          const [, label, href] = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part)!
          const external = /^https?:/.test(href)
          // A link to the address already shown fires no hashchange, so scroll to its target here.
          const scrollIfCurrent = () => {
            if (window.location.hash !== href) return
            const target = href.split('/').pop()
            if (target) document.getElementById(target)?.scrollIntoView()
          }
          return (
            <a
              key={i}
              href={href}
              {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
              {...(href.startsWith('#/') ? { onClick: scrollIfCurrent } : {})}
            >
              <Inline text={label} />
            </a>
          )
        }
        return (
          <em key={i}>
            <Inline text={part.slice(1, -1)} />
          </em>
        )
      })}
    </>
  )
}

function List({ list }: { list: ListNode }) {
  const items = list.items.map((item, i) => (
    <li key={i} value={item.value}>
      {item.text.map((t, j) => (
        <span key={j} className="md-item-line">
          <Inline text={t} />
        </span>
      ))}
      {item.children && <List list={item.children} />}
    </li>
  ))
  return list.ordered ? <ol className="bullets">{items}</ol> : <ul className="bullets">{items}</ul>
}

function render(node: Node, key: number): ReactNode {
  switch (node.type) {
    case 'heading':
      return node.level === 3 ? (
        <h3 key={key} className="md-h3" id={headingId(node.text)}>
          <Inline text={node.text} />
        </h3>
      ) : (
        <h4 key={key} className="md-h4">
          <Inline text={node.text} />
        </h4>
      )
    case 'quote':
      return (
        <blockquote key={key} className="md-quote">
          <Inline text={node.text} />
        </blockquote>
      )
    case 'paragraph':
      return (
        <p key={key} className="prose">
          <Inline text={node.text} />
        </p>
      )
    case 'code':
      return (
        <pre key={key} className="code md-diagram">
          <code>{node.text}</code>
        </pre>
      )
    case 'tabs':
      return <CodeTabs key={key} tabs={node.tabs} />
    case 'visual':
      return <Visual key={key} label={node.label} />
    case 'divider':
      return <hr key={key} className="md-divider" />
    case 'endpoint':
      return (
        <p key={key} className="endpoint" id={endpointId(node.method, node.path)}>
          <span className={`endpoint-method is-${node.method.toLowerCase()}`}>{node.method}</span>
          <code className="endpoint-path">{node.path}</code>
          {node.summary && <span className="endpoint-summary">{node.summary}</span>}
        </p>
      )
    case 'table':
      return (
        // Scrolls sideways on narrow screens instead of squashing its columns.
        <div key={key} className="md-table-wrap" tabIndex={0} role="region" aria-label="Table">
          <table className="md-table">
            <thead>
              <tr>
                {node.head.map((cell, j) => (
                  <th key={j}>
                    <Inline text={cell} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {node.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, j) => (
                    <td key={j}>
                      <Inline text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case 'list':
      return <List key={key} list={node} />
  }
}

export function Markdown({ source }: { source: string }) {
  return <div className="md">{parseMarkdown(source).map(render)}</div>
}
