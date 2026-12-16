/**
 * A figure for each `<visual: …>` line in the case study. The line's text (written while drafting) picks the scene
 * below by a phrase it contains; the figure's caption is the scene's own. A line no scene matches draws a plain graph
 * captioned with the line itself.
 */
import { useState, type ReactNode } from 'react'

import { BarsScene, ScatterScene } from './bench'

import {
  ArchScene,
  BloatScene,
  ChatScene,
  cluster,
  ConfigScene,
  EpisodeScene,
  ExtractScene,
  FactScene,
  FailureScene,
  GraphScene,
  MemoryFlowScene,
  TableScene,
  PipelineScene,
  PlayingContext,
  TeamScene,
  typedEnd,
  VectorScene,
  type GEdge,
  type GNode,
  type VPoint,
} from './scenes'

interface SceneEntry {
  /** A phrase from the visual's line in the Markdown. */
  match: string
  caption: string
  render: () => ReactNode
  /** Drawn complete and never animated. */
  still?: boolean
}

/** Other memories spread among Alice's three, clear of their labels and of the query's lines. */
const ALICE_FACTS: VPoint[] = [
  ...[
    { x: 250, y: 102 },
    { x: 140, y: 104 },
    { x: 455, y: 140 },
    { x: 215, y: 168 },
    { x: 430, y: 85 },
    { x: 290, y: 238 },
  ].map((p): VPoint => ({ ...p, tone: 'grey' })),
  { x: 330, y: 55, tone: 'blue', label: '“I work at Shopify”' },
  { x: 345, y: 185, tone: 'blue', label: '“I just got a new job at Acme”' },
  { x: 315, y: 120, tone: 'blue', label: '“I just got fired from Shopify”' },
]
const ALICE_QUERY = { x: 520, y: 228, label: '“Where does Alice work?”' }

const aliceShopify = (stamps: GEdge['stamps'] = []): { nodes: GNode[]; edges: GEdge[] } => ({
  nodes: [
    { id: 'alice', label: 'Alice', x: 150, y: 140, tone: 'blue' },
    { id: 'shopify', label: 'Shopify', x: 490, y: 140, tone: 'green' },
  ],
  edges: [{ from: 'alice', to: 'shopify', label: 'WORKS_AT', at: 0.6, stamps }],
})

export const SCENES: SceneEntry[] = [
  {
    match: 'the 3 people',
    caption: 'Mark, Ivy and Alex each work with their own agent, and the project’s knowledge is split between them.',
    render: () => <TeamScene />,
  },
  {
    match: 'common payment methods',
    caption: 'The application passes Mark’s question to the LLM and returns its answer.',
    render: () => (
      <ChatScene
        still
        lines={[
          { who: 'Mark', side: 'user', text: 'What are some common payment methods for an e-commerce application?', at: 0 },
          { who: 'LLM', side: 'ai', text: 'Common options include credit cards, digital wallets and bank transfers.', at: 1.1 },
        ]}
      />
    ),
  },
  {
    match: 'Mark, Claude and Opus',
    caption: 'An agentic application: the end user, the application, and the LLM it sends each request to.',
    render: () => <PipelineScene names={['Mark', 'Claude', 'Opus 5.5']} rows={[{}]} />,
  },
  {
    match: 'three requests with nothing carried',
    caption: 'Every request reaches the LLM on its own: nothing from the last one carries over.',
    render: () => (
      <PipelineScene
        names={['end user', 'chatbot app', 'LLM']}
        rows={[{ tag: 'request 1' }, { tag: 'request 2' }, { tag: 'request 3' }]}
      />
    ),
  },
  {
    match: 'context growing with each request',
    caption: 'The application sends the conversation so far in the context window, so it grows with every request.',
    render: () => (
      <PipelineScene
        names={['end user', 'chatbot app', 'LLM']}
        rows={[
          { tag: 'request 1', context: 'context = [ ]' },
          { tag: 'request 2', context: 'context = [messages…]' },
          { tag: 'request 3', context: 'context = [more messages…]' },
        ]}
      />
    ),
  },
  {
    match: 'repeated over 2',
    caption: 'Each request starts from nothing: the LLM keeps no memory between turns.',
    render: () => (
      <ChatScene
        still
        lines={[
          { who: 'Mark', side: 'user', text: 'Our application only accepts credit cards.', at: 0 },
          { who: 'LLM', side: 'ai', text: 'OK.', at: 0.8 },
          { divider: 'new request · no history', at: 1.5 },
          { who: 'Mark', side: 'user', text: 'What payment methods do we support?', at: 2 },
          { who: 'LLM', side: 'ai', text: 'I don’t know.', at: 2.8 },
        ]}
      />
    ),
  },
  {
    match: 'only accepts credit cards’ and',
    caption: 'Mark tells the LLM a fact about the project.',
    render: () => (
      <ChatScene
        still
        lines={[
          { who: 'Mark', side: 'user', text: 'Our application only accepts credit cards.', at: 0 },
          { who: 'LLM', side: 'ai', text: 'OK.', at: 0.9 },
        ]}
      />
    ),
  },
  {
    match: 'what payment methods do we support',
    caption: 'In the next request, the fact is gone.',
    render: () => (
      <ChatScene
        still
        lines={[
          { who: 'Mark', side: 'user', text: 'What payment methods do we support?', at: 0 },
          { who: 'LLM', side: 'ai', text: 'I don’t know.', at: 0.9 },
        ]}
      />
    ),
  },
  {
    match: 'history appended',
    caption: 'With the history sent along with each request, the LLM can answer.',
    render: () => (
      <ChatScene
        still
        lines={[
          { who: 'Mark · history', side: 'user', text: 'Our application only accepts credit cards.', at: 0, ghost: true },
          { who: 'LLM · history', side: 'ai', text: 'OK.', at: 0.4, ghost: true },
          { who: 'Mark', side: 'user', text: 'What payment methods do we support?', at: 1 },
          { who: 'LLM', side: 'ai', text: 'Your application only accepts credit cards.', at: 1.8 },
        ]}
      />
    ),
  },
  {
    match: 'full-context memory saving everything',
    caption: 'Full-context memory: everything from one session is saved, and all of it comes back in the next.',
    render: () => (
      <MemoryFlowScene extract="everything" retrieve="everything" before="session 1 context" after="entire history of the universe" />
    ),
  },
  {
    match: 'vector-based memory retrieving similar chunks',
    caption: 'Vector-based memory: everything is saved, but only the chunks similar to the query come back.',
    render: () => (
      <MemoryFlowScene
        extract="everything"
        retrieve="only chunks similar to the query"
        before="session 1 context"
        after="similar chunks only"
      />
    ),
  },
  {
    match: 'Alice’s first episode stored as a fact',
    caption: 'Each fact is stored with the date it became true.',
    render: () => (
      <FactScene
        episode={{ title: 'Episode 1 · September 14, 2024', text: 'Alice: “I work at Shopify”' }}
        fact={{ text: 'Alice: I work at Shopify', validAt: 'Sep 14, 2024' }}
      />
    ),
  },
  {
    match: 'Alice’s second episode invalidating',
    caption: 'A new fact pulls out similar facts, and any it contradicts are marked invalid from the new fact’s date.',
    render: () => (
      <FactScene
        episode={{ title: 'Episode 2 · May 13, 2025', text: 'Alice: “I just got fired from Shopify”' }}
        fact={{ text: 'Alice: I just got fired from Shopify', validAt: 'May 13, 2025' }}
        similar={{ text: 'Alice: I work at Shopify', validAt: 'Sep 14, 2024', invalidAt: 'May 13, 2025' }}
      />
    ),
  },
  {
    match: 'entire history of the universe',
    caption: 'Sending everything costs more tokens, lowers answer quality and loses what sits in the middle.',
    render: () => <BloatScene />,
  },
  {
    match: 'comparison table',
    caption: 'Existing memory systems compared with Kairos.',
    still: true,
    render: () => (
      <TableScene
        columns={['Zep', 'Mem0', 'Graphiti', 'Cognee', 'Kairos']}
        ours="Kairos"
        rows={[
          { label: 'Open source', cells: ['no', 'yes', 'yes', 'yes', 'yes'] },
          { label: 'Self-hostable', cells: ['Enterprise only', 'yes', 'yes', 'yes', 'yes'] },
          { label: 'Temporal knowledge graph', cells: ['yes', 'no', 'yes', 'Timestamps only', 'yes'] },
          { label: 'Complete memory service', cells: ['yes', 'yes', 'no', 'yes', 'yes'] },
          { label: 'Cost', cells: ['$$', '$', '$', '$', '$'] },
        ]}
      />
    ),
  },
  {
    match: 'the original episode',
    caption: 'An episode: the source text, exactly as it arrived.',
    still: true,
    render: () => (
      <EpisodeScene
        source="meeting notes"
        parts={['During checkout, check the inventory first before accepting an order.']}
      />
    ),
  },
  {
    match: 'the entities checkout',
    caption: 'Extraction finds the entities in the episode.',
    render: () => (
      <ExtractScene
        source="meeting notes"
        parts={[
          'During ',
          { mark: 'checkout', tone: 'blue' },
          ', check the ',
          { mark: 'inventory', tone: 'green' },
          ' first before accepting an ',
          { mark: 'order', tone: 'pink' },
          '.',
        ]}
      />
    ),
  },
  {
    match: 'the facts “checkout',
    caption: 'Facts connect the entities: each is an edge with a name.',
    still: true,
    render: () => (
      <GraphScene
        nodes={[
          { id: 'checkout', label: 'checkout', x: 150, y: 140, tone: 'blue' },
          { id: 'inventory', label: 'inventory', x: 470, y: 60, tone: 'green' },
          { id: 'order', label: 'order', x: 470, y: 220, tone: 'pink' },
        ]}
        edges={[
          { from: 'checkout', to: 'inventory', label: 'REVIEWS', bend: -20 },
          { from: 'checkout', to: 'order', label: 'ACCEPTS', bend: 20 },
        ]}
      />
    ),
  },
  {
    match: 'prefer to code',
    caption: 'A developer’s preference, said in passing, becomes an episode.',
    still: true,
    render: () => (
      <ChatScene
        lines={[{ who: 'Ivy', side: 'user', text: 'I prefer small, focused pull requests with tests alongside.', at: 0 }]}
        chip={{ text: 'saved to Kairos as an episode', at: 1 }}
      />
    ),
  },
  {
    match: 'specific tech stack',
    caption: 'A team decision, recorded once and available to every agent.',
    still: true,
    render: () => (
      <ChatScene
        lines={[{ who: 'Alex', side: 'user', text: 'We decided on Python, FastAPI and Neo4j for the backend.', at: 0 }]}
        chip={{ text: 'saved to the team’s shared graph', at: 1 }}
      />
    ),
  },
  {
    match: 'Kairos architecture',
    caption: 'Kairos ingests episodes from where the team works and gives each agent the context it needs.',
    render: () => <ArchScene />,
  },
  {
    match: 'custom entity',
    caption: 'An ingestion config tells extraction what matters in this graph.',
    still: true,
    render: () => (
      <ConfigScene
        rows={[
          { key: 'entity type', value: 'Component: a part of the team’s own software' },
          { key: 'edge type', value: 'DEPENDS_ON: one component calls another' },
          { key: 'relationship', value: 'Component → DEPENDS_ON → Component' },
          { key: 'instructions', value: 'Names such as “the MCP server” mean the team’s own components.' },
        ]}
      />
    ),
  },
  {
    match: 'two nodes connected',
    caption: 'Two entities and the fact between them.',
    still: true,
    render: () => <GraphScene {...aliceShopify()} />,
  },
  {
    match: 'one timestamp added',
    caption: 'A temporal knowledge graph adds a time to the fact.',
    still: true,
    render: () => <GraphScene {...aliceShopify([{ text: 'valid_at: Sept 14, 2024', at: 1.2, tone: 'blue' }])} />,
  },
  {
    match: 'both real-world',
    caption: 'A bi-temporal graph records when the fact was true in the world and when the system learned it.',
    still: true,
    render: () => (
      <GraphScene
        {...aliceShopify([
          { text: 'valid_at: Sept 14, 2024 · in the world', at: 1.2, tone: 'blue' },
          { text: 'created_at: Sept 14, 2024 · in Kairos', at: 1.7, tone: 'purple' },
        ])}
      />
    ),
  },
  {
    match: 'growing with each episode',
    caption: 'Each episode adds to the graph; a contradicting fact closes the old one instead of deleting it.',
    render: () => {
      // Each episode is typed, then the fact it adds draws (0.6s, label 0.35s in); the next episode follows.
      const episodes = [
        'Episode 1 · “I work at Shopify!”',
        'Episode 2 · Bob: “she’s leaking company secrets to Zep”',
        'Episode 3 · “I just got fired”',
      ]
      const starts: number[] = []
      const facts: number[] = []
      episodes.forEach((text, k) => {
        starts.push(k === 0 ? 0 : facts[k - 1] + 1)
        facts.push(typedEnd(text, starts[k]) + 0.15)
      })
      const closed = facts[2] + 0.7
      return (
        <GraphScene
          steps={episodes.map((text, k) => ({ text, at: starts[k] }))}
          stillNodes
          nodes={[
            { id: 'alice', label: 'Alice', x: 140, y: 190, tone: 'blue' },
            { id: 'shopify', label: 'Shopify', x: 520, y: 90, tone: 'green' },
            { id: 'zep', label: 'Zep', x: 520, y: 250, tone: 'purple' },
          ]}
          edges={[
            {
              from: 'alice',
              to: 'shopify',
              label: 'WORKS_AT',
              bend: -90,
              at: facts[0],
              invalidAt: closed,
              stamps: [{ text: 'invalid_at: May 13, 2025', at: closed + 0.4, tone: 'pink' }],
            },
            { from: 'alice', to: 'zep', label: 'LEAKING_SECRETS_TO', bend: 10, at: facts[1] },
            { from: 'alice', to: 'shopify', label: 'FIRED_FROM', bend: 40, at: facts[2] },
          ]}
        />
      )
    },
  },
  {
    match: 'how vector databases',
    caption: 'Similar meanings sit close together; the query is embedded and its nearest neighbours are retrieved.',
    render: () => (
      <VectorScene
        points={[...cluster(140, 110, 9, 'blue'), ...cluster(300, 190, 9, 'pink'), ...cluster(320, 80, 9, 'green')]}
        query={{ x: 150, y: 205, label: '“payment methods?”' }}
        hits={[6, 3, 8]}
        answer={{ text: 'top 3 similar chunks', tone: 'blue' }}
      />
    ),
  },
  {
    match: 'two main failure modes',
    caption: 'Vector search alone cannot tell which fact is current, or follow one fact to a related one.',
    render: () => <FailureScene />,
  },
  {
    match: 'temporal metadata answers',
    caption: 'Temporal metadata on each chunk says which memory is still valid.',
    render: () => (
      <VectorScene
        points={[
          ...ALICE_FACTS.slice(0, 6),
          { ...ALICE_FACTS[6], sub: 'valid Sept 14, 2024 → May 13, 2025', subTone: 'pink' },
          { ...ALICE_FACTS[7], sub: 'valid since Dec 4, 2026', subTone: 'green' },
          { ...ALICE_FACTS[8], sub: 'valid since May 13, 2025', subTone: 'blue' },
        ]}
        query={ALICE_QUERY}
        hits={[6, 7, 8]}
        labelSide="left"
        rankOnDot
        answer={{ text: '✓ Alice works at Acme', tone: 'green' }}
      />
    ),
  },
  {
    match: 'search latency',
    still: true,
    caption:
      'Search latency, p95 (lower is better). Kairos before used OpenAI embeddings; it now runs a local embedding model. Kairos measured on LoCoMo conv-26; Zep and Mem0 are their published numbers.',
    render: () => (
      <BarsScene
        max={1440}
        format={(v) => `${v.toLocaleString('en-US')} ms`}
        rows={[
          { label: 'Kairos', value: 92, ours: true },
          { label: 'Zep Smart Context', value: 155 },
          { label: 'Kairos (before)', value: 656, dim: true },
          { label: 'Mem0 vector', value: 1440 },
        ]}
      />
    ),
  },
  {
    match: 'ingestion cost',
    still: true,
    caption:
      'Chat ingestion cost per 1,000 sessions (lower is better). Kairos is 51.8% cheaper than Graphiti out of the box. LoCoMo chat sessions, with cache writes billed at the real 1.25× rate. Mem0 is its published number.',
    render: () => (
      <BarsScene
        max={5.5}
        format={(v) => `$${v.toFixed(2)}`}
        rows={[
          { label: 'Kairos', value: 2.65, ours: true },
          { label: 'Mem0', value: 3.55 },
          { label: 'Graphiti out of the box (uncached)', value: 5.5 },
        ]}
      />
    ),
  },
  {
    match: 'LoCoMo accuracy against context',
    still: true,
    caption: 'LoCoMo accuracy vs. context window size. Full context: 26,031 tokens, 72.9%.',
    render: () => (
      <ScatterScene
        label="LoCoMo accuracy vs. context window size"
        points={[
          { label: 'Kairos', x: 2185, y: 90.8, ours: true },
          { label: 'Zep (2026)', x: 5760, y: 94.7, side: 'left' },
          { label: 'Zep / Graphiti facts', x: 1600, y: 75.1, tokens: '~1.6k tok' },
          { label: 'Mem0 graph', x: 3600, y: 68.4, tokens: '~3.6k tok' },
          { label: 'Mem0 vector', x: 1800, y: 66.9, tokens: '~1.8k tok' },
        ]}
      />
    ),
  },
  {
    match: 'LongMemEval-S accuracy against context',
    still: true,
    caption: 'LongMemEval-S accuracy vs. context window size. Full context: ~115,000 tokens, 60.2%.',
    render: () => (
      <ScatterScene
        label="LongMemEval-S accuracy vs. context window size"
        points={[
          { label: 'Kairos', x: 2614, y: 90.0, ours: true },
          { label: 'Zep (2026)', x: 4408, y: 90.2 },
          { label: 'Supermemory, Claude Sonnet 5.5', x: 5012, y: 94.0, side: 'left' },
          { label: 'Zep (2025 paper)', x: 2000, y: 71.2, tokens: '~1.6–2.5k tok' },
        ]}
      />
    ),
  },
]

/**
 * A figure whose scene builds itself once: the first hover, focus or tap plays it, and later ones do nothing. Until
 * then the scene is drawn complete. Without a caption it is just the scene.
 */
export function VisualFigure({ caption, still, children }: { caption?: string; still?: boolean; children: ReactNode }) {
  const [played, setPlayed] = useState(false)
  const play = () => setPlayed(!still)
  return (
    <figure className={played ? 'figure viz is-playing' : 'figure viz'} tabIndex={0} onPointerEnter={play} onFocus={play}>
      <div className="viz-stage">
        <PlayingContext.Provider value={played}>{children}</PlayingContext.Provider>
      </div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  )
}

/** The figure for one `<visual: …>` line. */
export function Visual({ label }: { label: string }) {
  const scene = SCENES.find((s) => label.includes(s.match))
  return (
    <VisualFigure caption={scene ? scene.caption : label} still={scene?.still}>
      {scene ? (
        scene.render()
      ) : (
        <GraphScene
          nodes={[
            { id: 'a', label: 'entity', x: 180, y: 140, tone: 'blue' },
            { id: 'b', label: 'entity', x: 460, y: 140, tone: 'green' },
          ]}
          edges={[{ from: 'a', to: 'b', label: 'FACT' }]}
        />
      )}
    </VisualFigure>
  )
}
