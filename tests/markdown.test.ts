import { describe, expect, it } from 'vitest'

import { highlight, toLines } from '../src/components/highlight'
import { endpointId, headingId, parseMarkdown } from '../src/components/Markdown'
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

  it('gives a fence with only a language a code frame with no title', () => {
    expect(parseMarkdown(fence('python', 'x = 1'))).toEqual([{ type: 'tabs', tabs: [{ label: '', lang: 'python', text: 'x = 1' }] }])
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
  // Every #/<page>/<target> link must reach a section of that page, or, on a page that shows all its sections at once,
  // an endpoint or ### heading on it. Every id on a page must be unique, or a link could land on the wrong one.
  const idsOf = (page: (typeof sitePages)[number]) => {
    const ids = page.sections.map((s) => s.id)
    if (!page.paged)
      for (const section of page.sections)
        for (const block of section.blocks)
          if (block.type === 'markdown')
            for (const node of parseMarkdown(block.source)) {
              if (node.type === 'endpoint') ids.push(endpointId(node.method, node.path))
              if (node.type === 'heading' && node.level === 3) ids.push(headingId(node.text))
            }
    return ids
  }
  const targets = new Map(sitePages.map((page) => [page.id, new Set(idsOf(page))]))

  it.each(sitePages.map((page) => [page.id, idsOf(page)] as const))('%s has no repeated ids', (_, ids) => {
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
  })

  it.each(Object.entries(pages))('%s links only to places that exist', (_, text) => {
    for (const [, pageId, target] of text.matchAll(/\]\(#\/([\w-]+)(?:\/([\w-]+))?\)/g)) {
      expect(targets.has(pageId), pageId).toBe(true)
      if (target) expect(targets.get(pageId)!.has(target), `${pageId}/${target}`).toBe(true)
    }
  })
})

describe('highlight', () => {
  const kinds = (code: string, lang: string) =>
    highlight(code, lang)
      .filter((t) => t.kind !== 'plain')
      .map((t) => [t.kind, t.text])

  it('colours JSON keys apart from string values', () => {
    expect(kinds('{"name": "Alice", "n": 1, "ok": null}', 'json')).toEqual([
      ['key', '"name"'],
      ['string', '"Alice"'],
      ['key', '"n"'],
      ['number', '1'],
      ['key', '"ok"'],
      ['keyword', 'null'],
    ])
  })

  it('colours Python keywords, calls, classes and strings', () => {
    expect(kinds('class City(BaseEntity):\n    x = await f("a")  # note', 'python')).toEqual([
      ['keyword', 'class'],
      ['type', 'City'],
      ['type', 'BaseEntity'],
      ['variable', 'x'],
      ['control', 'await'],
      ['function', 'f'],
      ['string', '"a"'],
      ['comment', '# note'],
    ])
  })

  it('colours the bash command and variables inside double quotes, not continuation lines', () => {
    expect(kinds('curl http://x \\\n  -H "Bearer $KEY"', 'bash')).toEqual([
      ['function', 'curl'],
      ['string', '"Bearer '],
      ['variable', '$KEY'],
      ['string', '"'],
    ])
  })

  it('colours JavaScript keys, keywords, calls and template strings', () => {
    expect(kinds('const r = await post(`/v1/${id}`, { type: "text" }); // note', 'javascript')).toEqual([
      ['keyword', 'const'],
      ['variable', 'r'],
      ['control', 'await'],
      ['function', 'post'],
      ['string', '`/v1/${id}`'],
      ['key', 'type'],
      ['string', '"text"'],
      ['comment', '// note'],
    ])
  })

  it('leaves other languages plain, and splits tokens into lines', () => {
    expect(highlight('a\nb', 'text')).toEqual([{ kind: 'plain', text: 'a\nb' }])
    expect(toLines(highlight('"""a\nb"""', 'python'))).toEqual([
      [{ kind: 'string', text: '"""a' }],
      [{ kind: 'string', text: 'b"""' }],
    ])
  })
})
