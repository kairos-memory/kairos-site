/**
 * A figure for each `<visual: …>` line in the case study. The line's text (written while drafting) picks the scene
 * below by a phrase it contains; the figure's caption is the scene's own. A line no scene matches draws a plain graph
 * captioned with the line itself.
 */
import { useState, type ReactNode } from 'react'

import demoIntro from '../assets/demo/demo-intro.mp4'
import demoIntroPoster from '../assets/demo/demo-intro.jpg'
import { BarsScene, ScatterScene } from './bench'
import { DemoClip } from './DemoClip'

import {
  AgentRequestScene,
  ArchScene,
  ChatScene,
  ConfigScene,
  EpisodeScene,
  FactScene,
  FailureScene,
  GraphAnswersScene,
  GraphScene,
  MemoryFlowScene,
  TableScene,
  PlayingContext,
  StackScene,
  TeamScene,
  type GEdge,
  type GNode,
} from './scenes'

interface SceneEntry {
  /** A phrase from the visual's line in the Markdown. */
  match: string
  caption: string
  render: () => ReactNode
  /** Drawn complete and never animated. */
  still?: boolean
}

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
    caption: 'Mark, Ivy, and Alex share meeting notes, Linear issues, and GitHub pull requests, but each agent has its own private chat history.',
    render: () => <TeamScene />,
  },
  {
    match: 'common payment methods',
    caption: 'Mark asks Claude a question. The app sends it to the LLM, then displays the model’s response to Mark.',
    render: () => <AgentRequestScene />,
  },
  {
    match: 'repeated over 2',
    caption: 'The LLM doesn’t retain Mark’s first message. On the second request, it sees only his question.',
    render: () => (
      <ChatScene
        lines={[
          { who: 'Mark · Request 1', side: 'user', text: 'Our application only accepts credit cards.', at: 0 },
          { who: 'LLM', side: 'ai', text: 'Got it. Credit cards only.', at: 0.6 },
          { divider: 'No chat history sent', at: 1.3 },
          { who: 'Mark · Request 2', side: 'user', text: 'What payment methods do we support?', at: 2 },
          { who: 'LLM', side: 'ai', text: 'I don’t know. Which methods have you enabled?', at: 2.6 },
        ]}
      />
    ),
  },
  {
    match: 'history appended',
    caption: 'Claude sends the earlier exchange with Mark’s new question. The LLM can answer because the credit card requirement is in its context window.',
    render: () => <AgentRequestScene withHistory />,
  },
  {
    match: 'full-context memory saving everything',
    caption: 'Full-context memory: everything from one session is saved, and all of it comes back in the next.',
    still: true,
    render: () => (
      <MemoryFlowScene extract="everything" retrieve="everything" before="session 1 context" after="entire history of the universe" />
    ),
  },
  {
    match: 'vector-based memory retrieving similar chunks',
    caption: 'Vector-based memory: everything is saved, but only the chunks similar to the query come back.',
    still: true,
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
    match: 'comparison table',
    caption: 'Ways to give an application memory, compared with Kairos.',
    still: true,
    render: () => (
      <TableScene
        columns={['DIY', 'Open-source library', 'Managed service', 'Kairos']}
        ours="Kairos"
        rows={[
          { label: 'Data stays on your infrastructure', cells: ['yes', 'yes', 'Usually not', 'yes'] },
          { label: 'Vendor lock-in', cells: ['None', 'Low', 'High', 'Low'] },
          { label: 'You control the cost', cells: ['yes', 'yes', 'no', 'yes'] },
          { label: 'Work to build it', cells: ['High', 'Medium', 'Low', 'Low'] },
          { label: 'You run the servers', cells: ['yes', 'yes', 'no', 'yes'] },
          { label: 'Temporal reasoning out of the box', cells: ['no', 'Depends', 'Depends', 'yes'] },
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
    match: 'screen recording',
    caption: 'Three AI coding agents share memory through Kairos.',
    still: true,
    render: () => (
      <DemoClip
        src={demoIntro}
        poster={demoIntroPoster}
        label="Three developers, three coding agents, one shared Kairos graph. Mark tells Claude Code the team chose Stripe for checkout; Ivy tells Codex she prefers small PRs with tests; Alex tells Gemini CLI the team switched from Stripe to Adyen. The graph keeps the old Stripe connection as no longer current, replaced on Nov 19. Later Ivy asks Codex whether checkout still uses Stripe and how to split her PR; it searches the shared graph and her own and answers that Adyen replaced Stripe on Nov 19, and to split the work into small PRs with tests."
      />
    ),
  },
  {
    match: 'application architecture',
    caption: 'Kairos’s components on one Docker Compose host; the legend says what each is for.',
    still: true,
    render: () => <StackScene />,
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
    match: 'two main failure modes',
    caption: 'Vector search alone cannot tell which fact is current, or follow one fact to a related one.',
    render: () => <FailureScene />,
  },
  {
    match: 'two earlier examples',
    caption:
      'When Ivy retires, the system compares the new fact with the facts on Ivy’s node and invalidates the one it contradicts. To find where Ivy’s manager lives, it follows the edges from Ivy to Bob to Vancouver.',
    render: () => <GraphAnswersScene />,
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
  const [replayRun, setReplayRun] = useState(0)
  const play = () => setPlayed(!still)
  return (
    <figure className={played ? 'figure viz is-playing' : 'figure viz'} tabIndex={0} onPointerEnter={play} onFocus={play}>
      {!still && (
        <div className="viz-controls">
          <button
            className="viz-replay"
            type="button"
            aria-label="Replay animation"
            title="Replay animation"
            onClick={() => {
              setPlayed(true)
              setReplayRun((run) => run + 1)
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 5.5a1 1 0 0 0-1.5.87v11.26a1 1 0 0 0 1.5.87l9.75-5.63a1 1 0 0 0 0-1.74L8 5.5Z" />
            </svg>
          </button>
        </div>
      )}
      <div className="viz-stage" key={replayRun}>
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
