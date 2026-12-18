import background from './case-study/background.md?raw'
import benchmarking from './case-study/benchmarking.md?raw'
import designDecisions from './case-study/design-decisions.md?raw'
import designingMemory from './case-study/designing-a-memory-system.md?raw'
import existingSolutions from './case-study/existing-solutions.md?raw'
import futureWork from './case-study/future-work.md?raw'
import introducingKairos from './case-study/introducing-kairos.md?raw'
import introduction from './case-study/introduction.md?raw'
import references from './case-study/references.md?raw'
import firstMemory from './guides/first-memory.md?raw'
import apiKey from './guides/api-key.md?raw'
import mcpSetup from './guides/mcp-setup.md?raw'
import sdkSetup from './guides/sdk-setup.md?raw'
import selfHost from './guides/self-host.md?raw'
import apiAuth from './api/authentication.md?raw'
import apiErrors from './api/errors.md?raw'
import apiGraphs from './api/graphs.md?raw'
import apiIngestionConfig from './api/ingestion-config.md?raw'
import apiEpisodes from './api/episodes.md?raw'
import apiManagement from './api/management.md?raw'
import apiOverview from './api/overview.md?raw'
import apiSearch from './api/search.md?raw'
import apiUsers from './api/users.md?raw'
import sdkClient from './sdk/client.md?raw'
import sdkErrors from './sdk/errors.md?raw'
import sdkIngestionConfig from './sdk/ingestion-config.md?raw'
import mcpAccess from './mcp/access.md?raw'
import mcpConnect from './mcp/connect.md?raw'
import mcpGraphSetup from './mcp/graph-setup.md?raw'
import mcpTools from './mcp/tools.md?raw'
import walkthroughAccess from './walkthrough/access.md?raw'
import walkthroughIngestion from './walkthrough/ingestion.md?raw'
import walkthroughRetrieval from './walkthrough/retrieval.md?raw'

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
  /** Shown as the card's title; the email stands in until it is known. */
  name?: string
  email: string
}

export interface Section {
  id: string
  /** The chapter number, for the case study's numbered chapters. */
  n?: string
  title: string
  blocks: Block[]
}

export interface Page {
  /** The page's address: #/<id>. */
  id: string
  /** Its name in the top bar. */
  nav: string
  title: string
  /** One section at a time, each at its own address, with a breadcrumb and links to the previous and next. */
  paged?: boolean
  /** A short summary for this page's card on the home page. */
  summary?: string
  /** 'team': a short intro and member cards, without the sections menu. 'home': the landing page's overview. */
  layout?: 'sections' | 'team' | 'home'
  sections: Section[]
}

/** The team (the Team page and the case study's closing section). */
export const TEAM: TeamMember[] = [
  { name: 'Christine Lin', email: 'lin.christine19@gmail.com' },
  { name: 'Zach Rodland', email: 'zachary.rodland@gmail.com' },
  { name: 'Hugo Ma', email: 'huwgoma@gmail.com' },
  { name: 'Dan Luna', email: 'cefdluna@gmail.com' },
]

const md = (source: string): Block[] => [{ type: 'markdown', source }]

export const caseStudy: Page = {
  id: 'case-study',
  nav: 'Case Study',
  paged: true,
  summary:
    'Why AI applications forget, how memory systems try to fix it, and how we built Kairos on a bi-temporal knowledge graph: its architecture, benchmarks, the decisions behind it, and what comes next.',
  /** Lowercase, like the logo's wordmark. */
  title: 'kairos',
  sections: [
    { id: 'introduction', title: 'Introduction', blocks: md(introduction) },
    { id: 'background', n: '1', title: 'Background: What is AI Memory?', blocks: md(background) },
    { id: 'designing-a-memory-system', n: '2', title: 'Designing a Memory System', blocks: md(designingMemory) },
    { id: 'existing-solutions', n: '3', title: 'Existing Solutions', blocks: md(existingSolutions) },
    { id: 'introducing-kairos', n: '4', title: 'Introducing Kairos', blocks: md(introducingKairos) },
    { id: 'benchmarking', n: '5', title: 'Benchmarking', blocks: md(benchmarking) },
    { id: 'design-decisions', n: '6', title: 'Engineering Challenges and Design Decisions', blocks: md(designDecisions) },
    { id: 'future-work', n: '7', title: 'Future Work', blocks: md(futureWork) },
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
  summary:
    'Run Kairos on your own host with Docker Compose, sign in to the dashboard and invite developers, then connect an application through the Python SDK or an agent through the MCP server, and save your first memory.',
  title: 'Quick Start Guide',
  sections: [
    { id: 'self-host', title: 'Self-host', blocks: md(selfHost) },
    { id: 'api-key', title: 'Get an API Key', blocks: md(apiKey) },
    { id: 'sdk-setup', title: 'SDK Setup', blocks: md(sdkSetup) },
    { id: 'mcp-setup', title: 'MCP Setup', blocks: md(mcpSetup) },
    { id: 'first-memory', title: 'Your First Memory', blocks: md(firstMemory) },
  ],
}

export const walkthrough: Page = {
  id: 'walkthrough',
  nav: 'Walkthrough',
  summary:
    'One team from a fresh Kairos deployment to an agent that remembers: setting up access, saving a memory, and searching it from code and from an MCP client.',
  title: 'Walkthrough',
  sections: [
    { id: 'access', n: '1', title: 'Set Up Access', blocks: md(walkthroughAccess) },
    { id: 'ingestion', n: '2', title: 'Inspect Ingestion', blocks: md(walkthroughIngestion) },
    { id: 'retrieval', n: '3', title: 'Search and Inspect Retrieval', blocks: md(walkthroughRetrieval) },
  ],
}

export const api: Page = {
  id: 'api',
  nav: 'API',
  summary:
    'The HTTP API behind the SDK and the MCP server, route by route with cURL and Python examples: users, graphs, ingestion configs, episodes, search, management, and error codes.',
  title: 'API',
  sections: [
    { id: 'overview', title: 'Overview', blocks: md(apiOverview) },
    { id: 'authentication', title: 'Authentication', blocks: md(apiAuth) },
    { id: 'users', title: 'Users', blocks: md(apiUsers) },
    { id: 'graphs', title: 'Graphs', blocks: md(apiGraphs) },
    { id: 'ingestion-config', title: 'Ingestion Config', blocks: md(apiIngestionConfig) },
    { id: 'episodes', title: 'Episodes', blocks: md(apiEpisodes) },
    { id: 'search', title: 'Search', blocks: md(apiSearch) },
    { id: 'management', title: 'Management', blocks: md(apiManagement) },
    { id: 'errors', title: 'Errors', blocks: md(apiErrors) },
  ],
}

export const sdk: Page = {
  id: 'sdk',
  nav: 'SDK',
  summary:
    'The async Python client for the Kairos API: client options, every method, ingestion configs written as Python classes, and the errors it raises.',
  title: 'SDK',
  sections: [
    { id: 'client', title: 'Client', blocks: md(sdkClient) },
    { id: 'ingestion-config', title: 'Ingestion Config', blocks: md(sdkIngestionConfig) },
    { id: 'errors', title: 'Errors', blocks: md(sdkErrors) },
  ],
}

export const mcp: Page = {
  id: 'mcp',
  nav: 'MCP',
  summary:
    'The MCP server that gives coding agents shared memory: connecting a client, server settings, the three tools and what they return, grants, and setting up graphs and projects.',
  title: 'MCP',
  sections: [
    { id: 'connect', title: 'Connect', blocks: md(mcpConnect) },
    { id: 'tools', title: 'Tools', blocks: md(mcpTools) },
    { id: 'access', title: 'Access and Grants', blocks: md(mcpAccess) },
    { id: 'graph-setup', title: 'Graph Setup', blocks: md(mcpGraphSetup) },
  ],
}

export const team: Page = {
  id: 'team',
  nav: 'Team',
  title: 'Our Team',
  summary: 'The team of four who designed and built Kairos, and how to reach each of us.',
  layout: 'team',
  sections: [{ id: 'members', title: 'Members', blocks: [{ type: 'team', members: TEAM }] }],
}

/** Every page with its own address. */
export const pages: Page[] = [caseStudy, quickStart, walkthrough, api, sdk, mcp, team]

/** The walkthrough, then the API, SDK and MCP pages, grouped under Docs in the top bar. */
export const docsPages: Page[] = [walkthrough, api, sdk, mcp]

/** One entry in the top bar: a page, or a group of pages that opens on its first. */
export interface NavItem {
  id: string
  label: string
  /** A short summary for this entry's card on the home page. */
  summary: string
  pages: Page[]
}

/** The top bar, in order. */
export const navItems: NavItem[] = [
  { id: caseStudy.id, label: caseStudy.nav, summary: caseStudy.summary!, pages: [caseStudy] },
  { id: quickStart.id, label: quickStart.nav, summary: quickStart.summary!, pages: [quickStart] },
  {
    id: 'docs',
    label: 'Docs',
    summary:
      'A walkthrough from a fresh deployment to an agent that remembers, then the reference for building on Kairos: the HTTP API route by route, the async Python SDK, and the MCP server that gives coding agents shared memory.',
    pages: docsPages,
  },
  { id: team.id, label: team.nav, summary: team.summary!, pages: [team] },
]

/** The landing page (#/): what Kairos is, and a card for each page above. Not in the top bar; the logo links here. */
export const home: Page = {
  id: 'home',
  nav: 'Home',
  title: 'kairos',
  layout: 'home',
  sections: [],
}
