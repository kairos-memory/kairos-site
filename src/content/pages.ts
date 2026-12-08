/**
 * The site's pages and their sections, as data. Text is not written yet: `text` and `code` blocks
 * render as placeholder lines until they get a `body`.
 */
export type Block =
  | { type: 'text'; lines: number; body?: string }
  /** A code sample (commands, config, requests). */
  | { type: 'code'; lines: number; body?: string }
  | { type: 'figure'; label: string }
  | { type: 'slideshow'; label: string; slides: number }
  /** A grid of team member cards. */
  | { type: 'team'; members: number }

export interface Section {
  id: string
  title: string
  blocks: Block[]
}

export interface Page {
  /** The page's address: #/<id>. */
  id: string
  /** Its name in the top bar. */
  nav: string
  title: string
  sections: Section[]
}

export const caseStudy: Page = {
  id: 'case-study',
  nav: 'Case Study',
  /** Lowercase, like the logo's wordmark. */
  title: 'kairos',
  sections: [
    {
      id: 'introduction',
      title: 'Introduction',
      blocks: [
        { type: 'text', lines: 5 },
        { type: 'text', lines: 4 },
        { type: 'figure', label: 'Architecture overview' },
      ],
    },
    {
      id: 'background',
      title: 'Background',
      blocks: [
        { type: 'text', lines: 3 },
        { type: 'slideshow', label: 'What is AI memory?', slides: 5 },
      ],
    },
    {
      id: 'problem-domain',
      title: 'Problem Domain',
      blocks: [
        { type: 'text', lines: 3 },
        { type: 'slideshow', label: 'Challenges in AI memory', slides: 9 },
        { type: 'text', lines: 8 },
        { type: 'figure', label: 'Temporal knowledge graph' },
      ],
    },
    {
      id: 'solution-space',
      title: 'Solution Space',
      blocks: [
        { type: 'text', lines: 4 },
        { type: 'text', lines: 3 },
      ],
    },
    {
      id: 'architecture',
      title: 'Architecture',
      blocks: [
        { type: 'text', lines: 4 },
        { type: 'figure', label: 'Kairos architecture' },
        { type: 'figure', label: 'AWS deployment' },
      ],
    },
    {
      id: 'walkthrough',
      title: 'Walkthrough',
      blocks: [
        { type: 'text', lines: 3 },
        { type: 'slideshow', label: 'Ingestion and search', slides: 4 },
      ],
    },
    {
      id: 'benchmarking',
      title: 'Benchmarking',
      blocks: [
        { type: 'text', lines: 4 },
        { type: 'figure', label: 'Benchmark results' },
      ],
    },
    {
      id: 'design-decisions',
      title: 'Design Decisions & Tradeoffs',
      blocks: [
        { type: 'text', lines: 7 },
        { type: 'text', lines: 4 },
      ],
    },
    {
      id: 'future-work',
      title: 'Future Work',
      blocks: [{ type: 'text', lines: 4 }],
    },
  ],
}

export const quickStart: Page = {
  id: 'guides',
  nav: 'Quick Start',
  title: 'Quick Start Guide',
  sections: [
    {
      id: 'install',
      title: 'Install',
      blocks: [
        { type: 'text', lines: 3 },
        { type: 'code', lines: 3 },
      ],
    },
    {
      id: 'sdk-setup',
      title: 'SDK Setup',
      blocks: [
        { type: 'text', lines: 4 },
        { type: 'code', lines: 6 },
        { type: 'text', lines: 3 },
        { type: 'code', lines: 4 },
      ],
    },
    {
      id: 'mcp-setup',
      title: 'MCP Setup',
      blocks: [
        { type: 'text', lines: 4 },
        { type: 'code', lines: 8 },
        { type: 'text', lines: 3 },
      ],
    },
    {
      id: 'first-memory',
      title: 'Your First Memory',
      blocks: [
        { type: 'text', lines: 3 },
        { type: 'code', lines: 5 },
      ],
    },
  ],
}

export const api: Page = {
  id: 'api',
  nav: 'API',
  title: 'API',
  sections: [
    {
      id: 'authentication',
      title: 'Authentication',
      blocks: [
        { type: 'text', lines: 3 },
        { type: 'code', lines: 3 },
      ],
    },
    {
      id: 'graphs',
      title: 'Graphs',
      blocks: [
        { type: 'text', lines: 3 },
        { type: 'code', lines: 6 },
      ],
    },
    {
      id: 'memories',
      title: 'Memories',
      blocks: [
        { type: 'text', lines: 3 },
        { type: 'code', lines: 6 },
      ],
    },
    {
      id: 'search',
      title: 'Search',
      blocks: [
        { type: 'text', lines: 3 },
        { type: 'code', lines: 6 },
      ],
    },
    {
      id: 'errors',
      title: 'Errors',
      blocks: [
        { type: 'text', lines: 3 },
        { type: 'code', lines: 4 },
      ],
    },
  ],
}

export const team: Page = {
  id: 'team',
  nav: 'Team',
  title: 'Team',
  sections: [{ id: 'members', title: 'Members', blocks: [{ type: 'team', members: 4 }] }],
}

export const pages: Page[] = [caseStudy, quickStart, api, team]
