import { describe, expect, it } from 'vitest'

import { endpointId, parseMarkdown } from '../src/components/Markdown'
import { pages as sitePages } from '../src/content/pages'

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

describe('Markdown code tabs', () => {
  const fence = (info: string, body: string) => ['```' + info, body, '```'].join('\n')

  it('groups tab= fences that follow each other, across blank lines', () => {
    const source = [fence('bash tab=cURL', 'curl x'), '', fence('python tab=Python', 'client.x()')].join('\n')
    expect(parseMarkdown(source)).toEqual([
      {
        type: 'tabs',
        tabs: [
          { label: 'cURL', lang: 'bash', text: 'curl x' },
          { label: 'Python', lang: 'python', text: 'client.x()' },
        ],
      },
    ])
  })

  it('keeps a title= fence on its own, after a tab group', () => {
    const source = [fence('bash tab=cURL', 'curl x'), fence('json title=Response · 200 OK', '{}')].join('\n')
    expect(parseMarkdown(source).map((n) => (n.type === 'tabs' ? n.tabs.map((t) => t.label) : n.type))).toEqual([
      ['cURL'],
      ['Response · 200 OK'],
    ])
  })

  it('leaves a plain fence as a code block', () => {
    expect(parseMarkdown(fence('', 'a -> b'))).toEqual([{ type: 'code', text: 'a -> b' }])
  })
})

describe('endpoint ids', () => {
  it('joins the method and path', () => {
    expect(endpointId('POST', '/v1/graphs/{graph_id}/episodes')).toBe('post-v1-graphs-graph-id-episodes')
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

describe('site links', () => {
  // Every #/<page>/<target> link must reach a section of that page or an endpoint heading on it.
  const targets = new Map(
    sitePages.map((page) => {
      const ids = new Set(page.sections.map((s) => s.id))
      for (const section of page.sections)
        for (const block of section.blocks)
          if (block.type === 'markdown')
            for (const node of parseMarkdown(block.source))
              if (node.type === 'endpoint') ids.add(endpointId(node.method, node.path))
      return [page.id, ids]
    }),
  )

  it.each(Object.entries(pages))('%s links only to places that exist', (_, text) => {
    for (const [, pageId, target] of text.matchAll(/\]\(#\/([\w-]+)(?:\/([\w-]+))?\)/g)) {
      expect(targets.has(pageId), pageId).toBe(true)
      if (target) expect(targets.get(pageId)!.has(target), `${pageId}/${target}`).toBe(true)
    }
  })
})
