import background from './case-study/background.md?raw'
import benchmarking from './case-study/benchmarking.md?raw'
import designDecisions from './case-study/design-decisions.md?raw'
import designingMemory from './case-study/designing-a-memory-system.md?raw'
import existingSolutions from './case-study/existing-solutions.md?raw'
import futureWork from './case-study/future-work.md?raw'
import introducingKairos from './case-study/introducing-kairos.md?raw'
import introduction from './case-study/introduction.md?raw'
import references from './case-study/references.md?raw'
import walkthrough from './case-study/walkthrough.md?raw'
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
  /** One section at a time, each at its own address, with a breadcrumb and links to the previous and next. */
  paged?: boolean
  /** A line under the page's name in the header. */
  tagline?: string
  /** A short summary for this page's card on the home page. */
  summary?: string
  /** 'team': a short intro and member cards, without the sections menu. 'home': the landing page's overview. */
  layout?: 'sections' | 'team' | 'home'
  sections: Section[]
  /** Terms shown beside the text (components/Glossary.tsx). */
  glossary?: Definition[]
}

/** One term in a page's Definitions; `definition` uses the Markdown inline subset. */
export interface Definition {
  term: string
  definition: string
}

/** The terms the Quick Start, API, SDK and MCP pages use, as the Kairos code defines them. */
const DEFINITIONS: Definition[] = [
  {
    term: 'Memory',
    definition:
      'One piece of source content saved to a graph: text, JSON, or a conversation message. The API calls it an *episode*, so its routes end in `/episodes`.',
  },
  {
    term: 'Graph',
    definition:
      'A temporal knowledge graph that holds memories and the entities and facts extracted from them. Every memory and search names its graphs by ID.',
  },
  { term: 'User graph', definition: 'The graph for one end user of your application, keyed by your own `user_id`.' },
  { term: 'Shared graph', definition: 'A graph of knowledge many users read, such as a team’s decisions or a handbook.' },
  {
    term: 'Application',
    definition: 'What owns graphs and API keys. Operators create applications in the dashboard.',
  },
  {
    term: 'API key',
    definition:
      'A secret starting `kairos_`, sent as `Authorization: Bearer`. It reaches every graph its application owns over the API and SDK.',
  },
  {
    term: 'Admin token',
    definition:
      'An operator secret starting `kairos_admin_`, for the dashboard and the management routes. Not accepted on graph routes.',
  },
  {
    term: 'Fact',
    definition:
      'A relationship Kairos extracts, as a sentence. `valid_at` and `invalid_at` say when it was true in the world; `created_at` and `expired_at` say when Kairos recorded and retired it.',
  },
  { term: 'Entity', definition: 'A person, place, thing, or idea a fact connects, with a summary.' },
  {
    term: 'Idempotency-Key',
    definition:
      'A header you choose for a write. Sending the same key and body again within 24 hours returns the saved result instead of writing twice.',
  },
  {
    term: 'Ingestion config',
    definition:
      'A graph’s settings for extraction: its entity and edge types, which edges may join which entities, types to skip, and `instructions`. It applies to later memories only.',
  },
  {
    term: 'Entity type',
    definition: 'A kind of entity you define for a graph, such as `Person` or `City`, with a description and optional fields.',
  },
  {
    term: 'Edge type',
    definition:
      'A kind of fact you define for a graph, such as `WorksAt`, which `edge_type_map` allows between given entity types.',
  },
  {
    term: 'Auto-config',
    definition:
      'A model review of a graph’s recent memories that proposes types and `instructions`, tested against the current config before it is saved.',
  },
  {
    term: 'Context facts',
    definition:
      'Facts near each graph’s top result that `balanced` and `accurate` searches add after the ranked facts, with `context: true`.',
  },
  { term: 'Preset', definition: 'How hard search works: `fast`, `balanced` (the default), or `accurate`.' },
  { term: 'Scope', definition: 'What search returns: `facts` (the default), `entities`, and `episodes`.' },
  {
    term: 'Developer invite',
    definition:
      'A single-use link an operator sends from the dashboard. Claiming it creates the developer’s work graph and an API key for MCP.',
  },
  {
    term: 'Grant',
    definition:
      'A developer’s read or write access to a graph. Grants limit MCP only: over the API, a key reaches every graph its application owns.',
  },
]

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
  paged: true,
  tagline: 'Kairos is an open-source, self-hosted memory system built around bi-temporal knowledge graphs.',
  summary:
    'Why AI applications forget, how memory systems try to fix it, and how we built Kairos on a bi-temporal knowledge graph: its architecture, a walkthrough, benchmarks, the decisions behind it, and what comes next.',
  /** Lowercase, like the logo's wordmark. */
  title: 'kairos',
  sections: [
    { id: 'introduction', title: 'Introduction', blocks: md(introduction) },
    { id: 'background', title: 'Background: What is AI Memory?', blocks: md(background) },
    { id: 'designing-a-memory-system', title: 'Designing a Memory System', blocks: md(designingMemory) },
    { id: 'existing-solutions', title: 'Existing Solutions', blocks: md(existingSolutions) },
    { id: 'introducing-kairos', title: 'Introducing Kairos', blocks: md(introducingKairos) },
    { id: 'walkthrough', title: 'Walkthrough', blocks: md(walkthrough) },
    { id: 'benchmarking', title: 'Benchmarking', blocks: md(benchmarking) },
    { id: 'design-decisions', title: 'Challenges, Design Decisions & Tradeoffs', blocks: md(designDecisions) },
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
  summary:
    'Run Kairos on your own host with Docker Compose, sign in to the dashboard and invite developers, then connect an application through the Python SDK or an agent through the MCP server, and save your first memory.',
  title: 'Quick Start Guide',
  tagline: 'Install Kairos on your own host, connect an application or an agent, and save a first memory.',
  sections: [
    { id: 'self-host', title: 'Self-host', blocks: md(selfHost) },
    { id: 'api-key', title: 'Get an API Key', blocks: md(apiKey) },
    { id: 'sdk-setup', title: 'SDK Setup', blocks: md(sdkSetup) },
    { id: 'mcp-setup', title: 'MCP Setup', blocks: md(mcpSetup) },
    { id: 'first-memory', title: 'Your First Memory', blocks: md(firstMemory) },
  ],
  glossary: DEFINITIONS,
}

export const api: Page = {
  id: 'api',
  nav: 'API',
  summary:
    'The HTTP API behind the SDK and the MCP server, route by route with cURL and Python examples: users, graphs, ingestion configs, episodes, search, management, and error codes.',
  title: 'API',
  tagline: 'An HTTP API for graphs, memories and search. The Python SDK and the MCP server are built on it.',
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
  glossary: DEFINITIONS,
}

export const sdk: Page = {
  id: 'sdk',
  nav: 'SDK',
  summary:
    'The async Python client for the Kairos API: client options, every method, ingestion configs written as Python classes, and the errors it raises.',
  title: 'SDK',
  tagline: 'An async Python client for the Kairos API, with ingestion configs written as Python classes.',
  sections: [
    { id: 'client', title: 'Client', blocks: md(sdkClient) },
    { id: 'ingestion-config', title: 'Ingestion Config', blocks: md(sdkIngestionConfig) },
    { id: 'errors', title: 'Errors', blocks: md(sdkErrors) },
  ],
  glossary: DEFINITIONS,
}

export const mcp: Page = {
  id: 'mcp',
  nav: 'MCP',
  summary:
    'The MCP server that gives coding agents shared memory: connecting a client, server settings, the three tools and what they return, grants, and setting up graphs and projects.',
  title: 'MCP',
  tagline: 'Shared memory for AI agents: three tools over Streamable HTTP, limited by each developer’s grants.',
  sections: [
    { id: 'connect', title: 'Connect', blocks: md(mcpConnect) },
    { id: 'tools', title: 'Tools', blocks: md(mcpTools) },
    { id: 'access', title: 'Access and Grants', blocks: md(mcpAccess) },
    { id: 'graph-setup', title: 'Graph Setup', blocks: md(mcpGraphSetup) },
  ],
  glossary: DEFINITIONS,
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
export const pages: Page[] = [caseStudy, quickStart, api, sdk, mcp, team]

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
