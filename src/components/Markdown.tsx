/**
 * The case study's written sections (src/content/case-study/*.md), in a small subset of Markdown so the team can edit
 * the text as plain files:
 *  - `### Heading` and `#### Heading`;
 *  - paragraphs (lines joined until a blank line);
 *  - `- item` / `* item` and `1. item` lists, nested by indenting, with indented lines continuing an item;
 *  - fenced ``` blocks, shown as diagrams in a code frame;
 *  - a line `<visual: what goes here>`, drawn as the animated figure visuals/Visual.tsx picks for that description;
 *  - `---` as a divider;
 *  - inline **bold**, *italic*, ~~struck~~, `code` and [links](href).
 * Anything else is shown as plain text.
 */
import type { ReactNode } from 'react'

import { Visual } from '../visuals/Visual'

/** `value` is an ordered item's own number, so a numbered list can carry on from an earlier one. */
type ListItem = { text: string[]; value?: number; children: ListNode | null }
type ListNode = { type: 'list'; ordered: boolean; items: ListItem[] }
type Node =
  | { type: 'heading'; level: 3 | 4; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'code'; text: string }
  | { type: 'visual'; label: string }
  | { type: 'divider' }
  | ListNode

const LIST_ITEM = /^(\s*)([-*]|\d+\.)\s+(.*)$/
const VISUAL = /^<\s*visual\b:?\s*(.*?)\s*>$/i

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
    } else if (trimmed.startsWith('```')) {
      const body: string[] = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith('```')) body.push(lines[i++])
      i++
      nodes.push({ type: 'code', text: body.join('\n') })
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
    } else if (LIST_ITEM.test(line)) {
      const [list, end] = parseList(lines, i)
      nodes.push(list)
      i = end
    } else {
      const text: string[] = []
      while (
        i < lines.length &&
        lines[i].trim() &&
        !LIST_ITEM.test(lines[i]) &&
        !/^(#{3,4}\s|```|---$)/.test(lines[i].trim()) &&
        !VISUAL.test(lines[i].trim())
      ) {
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
          return (
            <a key={i} href={href} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>
              {label}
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
        <h3 key={key} className="md-h3">
          <Inline text={node.text} />
        </h3>
      ) : (
        <h4 key={key} className="md-h4">
          <Inline text={node.text} />
        </h4>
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
    case 'visual':
      return (
        <Visual key={key} label={node.label} />
      )
    case 'divider':
      return <hr key={key} className="md-divider" />
    case 'list':
      return <List key={key} list={node} />
  }
}

export function Markdown({ source }: { source: string }) {
  return <div className="md">{parseMarkdown(source).map(render)}</div>
}
