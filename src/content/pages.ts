import type { PeekSpot } from '../duck/peekSpots'

/**
 * The site's pages and their sections, as data. Text is not written yet: `text` and `code` blocks
 * render as placeholder lines until they get a `body`.
 */
export type Block =
  | { type: 'text'; lines: number; body?: string }
  /** A code sample (commands, config, requests). */
  | { type: 'code'; lines: number; body?: string }
  /** A bulleted list. */
  | { type: 'list'; items: number }
  /** A diagram or image; the caption is a placeholder until it has a label. */
  | { type: 'figure'; label?: string }
  | { type: 'slideshow'; label: string; slides: number }
  /** A row of team member cards. */
  | { type: 'team'; members: number }

export interface Section {
  id: string
  title: string
  /** Pins where this title's duck hides (duck/peekSpots.ts); otherwise the page picks a spot. */
  duck?: PeekSpot
  blocks: Block[]
}

export interface Page {
  /** The page's address: #/<id>. */
  id: string
  /** Its name in the top bar. */
  nav: string
  title: string
  /** The header's button label; it links to the first section. */
  cta?: string
  /** A short summary for this page's card on the home page. */
  summary?: string
  /** 'team': a short intro and member cards, without the sections menu. 'home': the landing page's overview. */
  layout?: 'sections' | 'team' | 'home'
  sections: Section[]
}

/** How many people are on the team (the Team page and the case study's closing section). */
export const TEAM_SIZE = 4

/*
 * Layout rhythm follows the Beekeeper case study (beekeeper-cli.github.io/case-study.html): a figure,
 * slideshow, code sample or list after every one to three paragraphs.
 */
const t = (lines = 4): Block => ({ type: 'text', lines })
const fig = (label?: string): Block => ({ type: 'figure', label })

export const caseStudy: Page = {
  id: 'case-study',
  nav: 'Case Study',
  cta: 'Read the case study',
  summary:
    'AI applications forget what they learned once a conversation ends. Kairos is our answer: a self-hosted service that turns conversations and documents into a temporal knowledge graph, built on Graphiti and Neo4j, with PostgreSQL for identity and configuration. The case study covers the problem, the options we weighed, the architecture, benchmarks, and the tradeoffs we made along the way.',
  /** Lowercase, like the logo's wordmark. */
  title: 'kairos',
  sections: [
    {
      id: 'introduction',
      title: 'Introduction',
      blocks: [t(5), t(), t(), fig('Architecture overview')],
    },
    {
      id: 'background',
      title: 'Background',
      blocks: [t(3), { type: 'slideshow', label: 'What is AI memory?', slides: 5 }, t(), t(3), fig()],
    },
    {
      id: 'problem-domain',
      title: 'Problem Domain',
      blocks: [
        t(3),
        { type: 'slideshow', label: 'Challenges in AI memory', slides: 9 },
        t(),
        fig('Temporal knowledge graph'),
        t(),
        t(3),
        t(),
        fig(),
      ],
    },
    {
      id: 'solution-space',
      title: 'Solution Space',
      blocks: [t(), t(3), fig(), t(), t(3), fig(), t()],
    },
    {
      id: 'architecture',
      title: 'Architecture',
      blocks: [
        t(),
        fig('Kairos architecture'),
        t(),
        t(3),
        t(),
        fig(),
        t(3),
        { type: 'code', lines: 6 },
        t(),
        fig('AWS deployment'),
        t(),
      ],
    },
    {
      id: 'walkthrough',
      title: 'Walkthrough',
      blocks: [
        t(3),
        { type: 'slideshow', label: 'Ingestion and search', slides: 4 },
        t(),
        fig(),
        t(3),
        fig(),
        t(),
        { type: 'code', lines: 5 },
      ],
    },
    {
      id: 'benchmarking',
      title: 'Benchmarking',
      blocks: [t(3), t(), fig(), t(3), t(), fig('Benchmark results'), t(), { type: 'list', items: 4 }],
    },
    {
      id: 'design-decisions',
      title: 'Design Decisions & Tradeoffs',
      blocks: [
        t(3),
        t(),
        fig(),
        t(),
        t(3),
        fig(),
        t(),
        t(3),
        { type: 'code', lines: 6 },
        t(),
        t(),
        { type: 'list', items: 3 },
        t(3),
        fig(),
      ],
    },
    {
      id: 'future-work',
      title: 'Future Work',
      // Behind the 'e' of "Future", peeking out to its right.
      duck: { rightOf: 'Future' },
      blocks: [t(3), t(3), t(3)],
    },
    {
      id: 'references',
      title: 'References',
      blocks: [{ type: 'list', items: 8 }],
    },
    {
      id: 'our-team',
      title: 'Our Team',
      blocks: [{ type: 'team', members: TEAM_SIZE }],
    },
  ],
}

export const quickStart: Page = {
  id: 'guides',
  nav: 'Quick Start',
  cta: 'Start installing',
  summary: 'Install Kairos, connect the Python SDK or the MCP server, and save your first memory.',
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
  cta: 'See the endpoints',
  summary: 'The HTTP API for graphs, memories and search, with authentication and errors.',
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
  title: 'Our Team',
  summary: 'The people who built Kairos.',
  layout: 'team',
  sections: [{ id: 'members', title: 'Members', blocks: [t(3), { type: 'team', members: TEAM_SIZE }] }],
}

/** The pages in the top bar, in order. */
export const pages: Page[] = [caseStudy, quickStart, api, team]

/** The landing page (#/): what Kairos is, and a card for each page above. Not in the top bar; the logo links here. */
export const home: Page = {
  id: 'home',
  nav: 'Home',
  title: 'kairos',
  layout: 'home',
  sections: [],
}

/** What Kairos is, for the home page's header. */
export const TAGLINE = {
  lead: 'Self-hosted memory infrastructure for AI applications.',
  body: 'Turn conversations and documents into a temporal knowledge graph, retrieve relevant context, and track how facts change over time.',
}
