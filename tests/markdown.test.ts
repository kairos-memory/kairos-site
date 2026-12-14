import { describe, expect, it } from 'vitest'

import { parseMarkdown } from '../src/components/Markdown'

describe('Markdown endpoint lines', () => {
  it('reads the method, path and summary', () => {
    expect(parseMarkdown('<endpoint: POST /v1/graphs/{graph_id}/episodes — Save a memory>')).toEqual([
      { type: 'endpoint', method: 'POST', path: '/v1/graphs/{graph_id}/episodes', summary: 'Save a memory' },
    ])
  })

  it('allows a missing summary', () => {
    expect(parseMarkdown('<endpoint: GET /health>')).toEqual([{ type: 'endpoint', method: 'GET', path: '/health', summary: '' }])
  })

  it('ends the paragraph before it', () => {
    expect(parseMarkdown('Some text\n<endpoint: GET /v1/graphs — List>').map((n) => n.type)).toEqual(['paragraph', 'endpoint'])
  })
})

describe('Markdown tables', () => {
  const source = ['Intro', '| Field | Notes |', '|---|---|', '| `a` | one \\| two |', '| `b` | three |', '', 'After'].join('\n')

  it('reads the header and body rows, skipping the rule row', () => {
    const table = parseMarkdown(source)[1]
    expect(table).toEqual({
      type: 'table',
      head: ['Field', 'Notes'],
      rows: [
        ['`a`', 'one | two'],
        ['`b`', 'three'],
      ],
    })
  })

  it('ends the paragraph before it and resumes after it', () => {
    expect(parseMarkdown(source).map((n) => n.type)).toEqual(['paragraph', 'table', 'paragraph'])
  })
})

const pages = import.meta.glob<string>(
  ['../src/content/guides/*.md', '../src/content/api/*.md', '../src/content/sdk/*.md', '../src/content/mcp/*.md'],
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
)

describe('Quick Start, API, SDK and MCP pages', () => {
  it.each(Object.entries(pages))('%s has rectangular tables', (_, text) => {
    for (const node of parseMarkdown(text)) {
      if (node.type !== 'table') continue
      for (const row of node.rows) expect(row).toHaveLength(node.head.length)
    }
  })
})
