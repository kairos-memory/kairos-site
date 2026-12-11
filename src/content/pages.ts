import background from './case-study/background.md?raw'
import benchmarking from './case-study/benchmarking.md?raw'
import coreProblems from './case-study/core-problems.md?raw'
import designDecisions from './case-study/design-decisions.md?raw'
import designingMemory from './case-study/designing-a-memory-system.md?raw'
import existingSolutions from './case-study/existing-solutions.md?raw'
import futureWork from './case-study/future-work.md?raw'
import introducingKairos from './case-study/introducing-kairos.md?raw'
import introduction from './case-study/introduction.md?raw'
import temporalGraphs from './case-study/temporal-knowledge-graphs.md?raw'
import references from './case-study/references.md?raw'
import walkthrough from './case-study/walkthrough.md?raw'
import firstMemory from './guides/first-memory.md?raw'
import install from './guides/install.md?raw'
import mcpSetup from './guides/mcp-setup.md?raw'
import sdkSetup from './guides/sdk-setup.md?raw'
import apiAuth from './api/authentication.md?raw'
import apiEpisodes from './api/episodes.md?raw'
import apiErrors from './api/errors.md?raw'
import apiGraphs from './api/graphs.md?raw'
import apiSearch from './api/search.md?raw'

/**
 * The site's pages and their sections, as data. Written sections are Markdown files in content/case-study/,
 * content/guides/ and content/api/ (`markdown` blocks, rendered by components/Markdown.tsx).
 */
export type Block =
  /** A row of team member cards. */
  | { type: 'team'; members: TeamMember[] }
  /** Written text in the Markdown subset described in components/Markdown.tsx. */
  | { type: 'markdown'; source: string }

export interface TeamMember {
  /** Shown as a placeholder line until known. */
  name?: string
  email: string
}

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
  /** The header's button label; it links to the first section. */
  cta?: string
  /** A line under the page's name in the header. */
  tagline?: string
  /** A short summary for this page's card on the home page. */
  summary?: string
  /** 'team': a short intro and member cards, without the sections menu. 'home': the landing page's overview. */
  layout?: 'sections' | 'team' | 'home'
  sections: Section[]
}

/** The team (the Team page and the case study's closing section). */
export const TEAM: TeamMember[] = [
  { name: 'Christine Lin', email: 'lin.christine19@gmail.com' },
  { email: 'zachary.rodland@gmail.com' },
  { email: 'huwgoma@gmail.com' },
  { email: 'cefdluna@gmail.com' },
]

const md = (source: string): Block[] => [{ type: 'markdown', source }]

export const caseStudy: Page = {
  id: 'case-study',
  nav: 'Case Study',
  cta: 'Read the case study',
  tagline: 'Kairos is an open-source, self-hosted memory system built around bi-temporal knowledge graphs.',
  summary:
    'Why AI applications forget, how memory systems try to fix it, and how we built Kairos on a bi-temporal knowledge graph: its architecture, a walkthrough, benchmarks, and the design decisions behind it.',
  /** Lowercase, like the logo's wordmark. */
  title: 'kairos',
  sections: [
    { id: 'introduction', title: 'Introduction', blocks: md(introduction) },
    { id: 'background', title: 'Background: What is AI Memory?', blocks: md(background) },
    { id: 'designing-a-memory-system', title: 'Designing a Memory System', blocks: md(designingMemory) },
    { id: 'core-problems', title: 'Core Problems in AI Memory', blocks: md(coreProblems) },
    { id: 'temporal-knowledge-graphs', title: 'Temporal Knowledge Graphs', blocks: md(temporalGraphs) },
    { id: 'existing-solutions', title: 'Existing Solutions', blocks: md(existingSolutions) },
    { id: 'introducing-kairos', title: 'Introducing Kairos', blocks: md(introducingKairos) },
    { id: 'walkthrough', title: 'Walkthrough', blocks: md(walkthrough) },
    { id: 'benchmarking', title: 'Benchmarking', blocks: md(benchmarking) },
    { id: 'design-decisions', title: 'Design Decisions & Tradeoffs', blocks: md(designDecisions) },
    { id: 'future-work', title: 'Future Work', blocks: md(futureWork) },
    { id: 'references', title: 'References', blocks: md(references) },
    {
      id: 'our-team',
      title: 'Our Team',
      blocks: [{ type: 'team', members: TEAM }],
    },
  ],
}

export const quickStart: Page = {
  id: 'guides',
  nav: 'Quick Start',
  cta: 'Start installing',
  summary:
    'Run Kairos on your own host with Docker Compose, sign in to the dashboard and invite developers, then connect an application through the Python SDK or an agent through the MCP server, and save your first memory.',
  title: 'Quick Start Guide',
  tagline: 'Install Kairos on your own host, connect an application or an agent, and save a first memory.',
  sections: [
    { id: 'install', title: 'Install', blocks: md(install) },
    { id: 'sdk-setup', title: 'SDK Setup', blocks: md(sdkSetup) },
    { id: 'mcp-setup', title: 'MCP Setup', blocks: md(mcpSetup) },
    { id: 'first-memory', title: 'Your First Memory', blocks: md(firstMemory) },
  ],
}

export const api: Page = {
  id: 'api',
  nav: 'API',
  cta: 'See the endpoints',
  summary:
    'The HTTP API behind the SDK and the MCP server: API keys and admin tokens, user and shared graphs, ingestion configs, episodes with retry and delete, search presets, context blocks and error codes.',
  title: 'API',
  tagline: 'An HTTP API for graphs, episodes and search. The Python SDK and the MCP server are built on it.',
  sections: [
    { id: 'authentication', title: 'Authentication', blocks: md(apiAuth) },
    { id: 'graphs', title: 'Graphs', blocks: md(apiGraphs) },
    { id: 'episodes', title: 'Episodes', blocks: md(apiEpisodes) },
    { id: 'search', title: 'Search', blocks: md(apiSearch) },
    { id: 'errors', title: 'Errors', blocks: md(apiErrors) },
  ],
}

export const team: Page = {
  id: 'team',
  nav: 'Team',
  title: 'Our Team',
  summary: 'The team of four who designed and built Kairos, and how to reach each of us.',
  layout: 'team',
  tagline: 'We are the team of four who designed and built Kairos.',
  sections: [{ id: 'members', title: 'Members', blocks: [{ type: 'team', members: TEAM }] }],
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
