/**
 * The graph view: the site explored as a graph, in the style of
 * the dashboard's graph explorer (Kairos dashboard/src/features/graphs).
 *
 * Three levels, each a focus node with its neighbours round it from one o'clock: the home page shows Kairos with the
 * top bar's entries (Case Study, Quick Start, Docs, Team); a page shows itself with its sections; a section shows
 * itself with its subsections as facts. Clicking a node glides it to the centre, then its neighbours fade in one after
 * another and each line draws out from the focus, as the explorer opens. Clicking a fact (or a section's own node, for
 * its opening text) docks an inspector on the right, with links to the previous and next parts at its foot.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'

import { BlockView } from '../components/Blocks'
import { navItems, type Block, type Page, type Section } from '../content/pages'
import './graph.css'

/** The dashboard's reveal timings (dashboard/src/features/graphs/reveal.ts), in ms. */
const REVEAL_STEP = 300
const REVEAL_FADE = 300
const LINE_AFTER = 150
const LINE_DRAW = 500
/** How long a clicked node takes to glide to the centre before its neighbours appear. */
const GLIDE = 600
/** The inspector docks this wide, capped at INSPECTOR_SHARE of the explorer (as in the dashboard). */
const INSPECTOR_WIDTH = 520
const INSPECTOR_SHARE = 0.45
/** Radii of the focus node and of a neighbour node, where their lines stop. */
const FOCUS_R = 58
const NODE_R = 47
/** The least line to leave visible between two nodes, and the scale nodes are drawn at when there is less. */
const MIN_LINE = 24
const ZOOMED_OUT = 0.7

/** One part of a section: its opening text, or the text under one of its ### headings. */
interface Part {
  title: string
  blocks: Block[]
  /** The text before the first subsection, opened from the section's own node. */
  lead?: boolean
}

/** A section's parts: its opening text, then its Markdown split at each ### heading (or its team's members). */
function partsOf(section: Section): Part[] {
  const parts: Part[] = []
  for (const block of section.blocks) {
    if (block.type === 'team') {
      // The whole team under the section's heading, then each member as a fact of their own.
      parts.push({ title: label(section), blocks: [block], lead: parts.length === 0 })
      for (const member of block.members)
        parts.push({ title: member.name ?? member.email, blocks: [{ type: 'team', members: [member] }] })
      continue
    }
    // The opening text goes under the section's own heading, as on the regular page.
    let title = label(section)
    let lead = parts.length === 0
    let lines: string[] = []
    const flush = () => {
      const source = lines.join('\n').trim()
      if (source) parts.push({ title, blocks: [{ type: 'markdown', source }], lead })
    }
    for (const line of block.source.split('\n')) {
      if (line.startsWith('### ')) {
        flush()
        title = line.slice(4).trim()
        lead = false
        lines = []
      } else lines.push(line)
    }
    flush()
  }
  return parts.length ? parts : [{ title: label(section), blocks: [], lead: true }]
}

const label = (s: Section) => (s.n ? `${s.n}. ${s.title}` : s.title)

interface Point {
  x: number
  y: number
}

/** Positions relative to the centre, round an ellipse clockwise from one o'clock. */
function ringLayout(count: number, rx: number, ry: number): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const a = -Math.PI / 3 + (i * 2 * Math.PI) / count
    return { x: Math.cos(a) * rx, y: Math.sin(a) * ry }
  })
}

const ms = (n: number) => `${Math.round(n)}ms`

/**
 * Where the last clicked node was, so the next focus glides in from there. Kept outside React because picking a page
 * mounts a new view.
 */
let pendingGlide: { key: string; from: Point } | null = null

/** The explorer's size, kept up to date as the window changes. */
function useSize() {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setSize({ width: el.clientWidth, height: el.clientHeight })
    // Measured now as well, since a page in a background tab may not report a resize until it is shown.
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return [ref, size] as const
}

/** A neighbour of the focus: a node (a page or section) or a fact (a subsection). */
interface Spoke {
  key: string
  title: string
  n?: string
  /** Drawn as one of the explorer's facts (a dot and a glowing name), not as a node. */
  fact?: boolean
  /** Its place, when not round the ring. */
  at?: Point
  /** Where a fact's name sits, when not on the side away from the focus. */
  side?: 'is-below'
  /** The node its line comes from, when not the focus. */
  from?: Point
}

/** The home page's own text, opened from the Kairos node at the centre as a section's is from its node. */
const HOME_TEXT: Section = {
  id: 'home',
  title: 'Kairos',
  blocks: [
    {
      type: 'markdown',
      source: 'Kairos is an open-source, self-hosted memory system built around bi-temporal knowledge graphs.',
    },
  ],
}

export function GraphView({ page, focusId }: { page: Page; /** The section at the centre, if any. */ focusId?: string }) {
  const [ref, { width, height }] = useSize()
  const root = page.layout === 'home'
  const focusIndex = root ? -1 : page.sections.findIndex((s) => s.id === focusId)
  const focus = focusIndex >= 0 ? page.sections[focusIndex] : undefined
  // The section whose text the inspector shows: the focused one, or on the home page the home page's own.
  const textSection = root ? HOME_TEXT : focus
  const textId = textSection?.id
  const parts = useMemo(() => (textSection ? partsOf(textSection) : []), [textSection])
  const facts = parts.flatMap((p, index) => (p.lead ? [] : [{ part: p, index }]))
  const leadIndex = parts.findIndex((p) => p.lead)
  // The open part, and the section it belongs to, so it stays shut when another section is focused.
  const [open, setOpen] = useState<{ section: string; index: number } | null>(null)
  // A section with text of its own opens it at once, so the reader need not guess which nodes hold text.
  const openIndex =
    open && open.section === textId
      ? open.index
      : textSection && leadIndex >= 0 && open?.section !== `shut:${textId}`
        ? leadIndex
        : -1
  const docked = openIndex >= 0
  const panel = Math.min(INSPECTOR_WIDTH, width * INSPECTOR_SHARE)
  // On narrow screens the inspector covers the graph instead of sharing the width.
  const sideBySide = width > 760
  const cx = (width - (docked && sideBySide ? panel : 0)) / 2
  // On narrow screens the identity card sits above the graph, so the graph centres in the space below it.
  const inset = sideBySide ? 0 : 96
  const cy = (height + inset) / 2
  const half = (height - inset) / 2
  const nodeR = sideBySide ? NODE_R : 34
  const go = (hash: string) => {
    window.location.hash = hash
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(textId ? { section: `shut:${textId}`, index: -1 } : null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [textId])

  /** Moves the inspector to a part, crossing into the previous or next section past either end. */
  const step = (index: number) => {
    if (!focus) return
    if (index >= 0 && index < parts.length) return setOpen({ section: focus.id, index })
    const next = page.sections[focusIndex + (index < 0 ? -1 : 1)]
    if (!next) return
    pendingGlide = null
    setOpen({ section: next.id, index: index < 0 ? partsOf(next).length - 1 : 0 })
    go(`#/${page.id}/${next.id}`)
  }

  // This level's focus and neighbours, and where each neighbour leads.
  let centre: Spoke
  let spokes: Spoke[]
  let onPick: (i: number, at: Point) => void
  let identity: { kind: string; title: string; back?: [string, () => void]; hint?: string }
  const openPart = focus && docked && !parts[openIndex].lead ? parts[openIndex] : undefined
  // Back from a subsection to its section, gliding the section in from the left; its opening text opens with it.
  const toSection = (from?: Point) => {
    if (!focus) return
    if (from) pendingGlide = { key: `section:${focus.id}`, from }
    setOpen(leadIndex >= 0 ? { section: focus.id, index: leadIndex } : { section: `shut:${focus.id}`, index: -1 })
  }
  const toFact = (index: number, from: Point) => {
    if (!focus) return
    pendingGlide = { key: `fact:${focus.id}:${index}`, from }
    setOpen({ section: focus.id, index })
  }
  // The facts' ring: wide enough for their names beside the panel.
  const factR = Math.max(110, Math.min(cx - 245, half - 70))
  // Every level but the home page has a node back up a level, as big as the others, in the far top-right corner.
  const backAt = { x: cx - nodeR - 16, y: -half + nodeR + 16 }
  const backTo = (title: string, hash: string, key: string): Spoke & { go: () => void } => ({
    key: 'back',
    title,
    at: backAt,
    go: () => {
      pendingGlide = { key, from: backAt }
      go(hash)
    },
  })
  const home = backTo('Kairos', '#/', 'root')
  if (root) {
    centre = { key: 'root', title: 'Kairos' }
    spokes = navItems.map((item) => ({ key: item.id, title: item.label }))
    onPick = (i, at) => {
      const target = navItems[i].pages[0]
      pendingGlide = { key: `page:${target.id}`, from: at }
      go(`#/${target.id}`)
    }
    identity = { kind: 'Explore', title: 'Kairos', hint: 'Pick a page to see its sections, or Kairos to read about it.' }
  } else if (!focus) {
    centre = { key: `page:${page.id}`, title: page.nav }
    spokes = page.sections.map((s) => ({ key: s.id, title: s.title, n: s.n }))
    // The team page has one section, its members: it sits below the focus with each member fanned out beneath it.
    const team = page.layout === 'team' ? page.sections[0] : undefined
    const memberParts = team ? partsOf(team).flatMap((p, index) => (p.lead ? [] : [{ part: p, index }])) : []
    if (team) {
      const at = { x: 0, y: Math.min(150, half * 0.4) }
      const r = Math.max(110, Math.min(150, half - at.y - nodeR - 12))
      spokes = [
        { key: team.id, title: team.title, at },
        ...memberParts.map(({ part }, i) => {
          const a = Math.PI * (0.88 - (0.76 * i) / Math.max(1, memberParts.length - 1))
          return { key: part.title, title: part.title, from: at, at: { x: at.x + Math.cos(a) * r, y: at.y + Math.sin(a) * r } }
        }),
      ]
    }
    spokes.push(home)
    onPick = (i, at) => {
      if (spokes[i].key === 'back') return home.go()
      if (team && i > 0) {
        const { index } = memberParts[i - 1]
        pendingGlide = { key: `fact:${team.id}:${index}`, from: at }
        setOpen({ section: team.id, index })
        return go(`#/${page.id}/${team.id}`)
      }
      const target = page.sections[i]
      pendingGlide = { key: `section:${target.id}`, from: at }
      go(`#/${page.id}/${target.id}`)
    }
    identity = { kind: 'Sections', title: page.nav, back: ['← All pages', () => go('#/')] }
  } else if (openPart) {
    // A subsection at the centre: its section on the left, the subsection before it below that, and what comes next
    // (the next subsection, or the next section) on the right.
    const prev = parts[openIndex - 1] && !parts[openIndex - 1].lead ? openIndex - 1 : -1
    const nextIndex = openIndex + 1 < parts.length ? openIndex + 1 : -1
    const nextSection = nextIndex < 0 ? page.sections[focusIndex + 1] : undefined
    const r = Math.max(150, Math.min(cx - 130, half - 60, 260))
    centre = { key: `fact:${focus.id}:${openIndex}`, title: openPart.title }
    const parent: Spoke = { key: 'parent', title: focus.title, n: focus.n, at: { x: -r, y: prev >= 0 ? -r * 0.45 : 0 } }
    const before: Spoke[] =
      prev >= 0 ? [{ key: 'prev', title: parts[prev].title, fact: true, at: { x: -r * 0.8, y: r * 0.55 } }] : []
    const after: Spoke[] =
      nextIndex >= 0
        ? [{ key: 'next', title: parts[nextIndex].title, fact: true, at: { x: r, y: 0 }, side: 'is-below' }]
        : nextSection
          ? [{ key: 'next', title: nextSection.title, n: nextSection.n, at: { x: r, y: 0 } }]
          : []
    spokes = [parent, ...before, ...after]
    onPick = (i, at) => {
      const key = spokes[i].key
      if (key === 'parent') return toSection(at)
      if (key === 'prev') return toFact(prev, at)
      if (nextIndex >= 0) return toFact(nextIndex, at)
      if (!nextSection) return
      pendingGlide = { key: `section:${nextSection.id}`, from: at }
      setOpen({ section: nextSection.id, index: 0 })
      go(`#/${page.id}/${nextSection.id}`)
    }
    identity = { kind: label(focus), title: openPart.title, back: [`← ${focus.title}`, () => toSection()] }
  } else {
    centre = { key: `section:${focus.id}`, title: focus.title, n: focus.n }
    const up = backTo(page.nav, `#/${page.id}`, `page:${page.id}`)
    spokes = [...facts.map(({ part }): Spoke => ({ key: part.title, title: part.title, fact: true })), up]
    onPick = (i, at) => (spokes[i].key === 'back' ? up.go() : toFact(facts[i].index, at))
    identity = { kind: page.nav, title: label(focus), back: [`← ${page.nav}`, () => go(`#/${page.id}`)] }
  }
  const ringFacts = !!focus && !openPart

  return (
    <div ref={ref} className={docked ? 'graph-explorer inspector-docked' : 'graph-explorer'}>
      <div className="graph-identity">
        <p className="graph-kind">{identity.kind}</p>
        <h2>{identity.title}</h2>
        {identity.back ? (
          <button type="button" className="graph-back" onClick={identity.back[1]}>
            {identity.back[0]}
          </button>
        ) : (
          <p className="graph-hint">{identity.hint}</p>
        )}
      </div>

      {width > 0 && (
        <div className="graph-scene" style={{ transform: `translate(${cx}px, ${cy}px)` }}>
          <Hub
            key={centre.key}
            centre={centre}
            spokes={spokes}
            nodeR={nodeR}
            rx={ringFacts ? factR : Math.max(120, Math.min(cx - 110, 150 + 28 * spokes.length))}
            ry={ringFacts ? factR * 0.82 : Math.max(130, Math.min(half - nodeR - 20, 130 + 20 * spokes.length))}
            centreSelected={docked}
            onPick={onPick}
            onCentre={
              textSection && !openPart && leadIndex >= 0
                ? () => setOpen({ section: textSection.id, index: leadIndex })
                : undefined
            }
          />
        </div>
      )}

      {textSection && docked && (
        <Inspector
          section={textSection}
          parts={parts}
          index={openIndex}
          previous={openIndex === 0 ? page.sections[focusIndex - 1] : undefined}
          next={openIndex === parts.length - 1 ? page.sections[focusIndex + 1] : undefined}
          onGo={step}
          onClose={() => setOpen({ section: `shut:${textSection.id}`, index: -1 })}
        />
      )}
    </div>
  )
}

/**
 * A focus with its neighbours round it. The focus glides in from where it was clicked; then the neighbours fade in one
 * after another, and each line draws out from the focus once its neighbour is shown.
 */
function Hub({
  centre,
  spokes,
  nodeR,
  rx,
  ry,
  centreSelected,
  onPick,
  onCentre,
}: {
  centre: Spoke
  spokes: Spoke[]
  /** A neighbour node's radius, where its line stops. */
  nodeR: number
  rx: number
  ry: number
  /** The centre is the open part: gold, as a selected fact. */
  centreSelected: boolean
  onPick: (i: number, at: Point) => void
  onCentre?: () => void
}) {
  const [from] = useState(() => (pendingGlide?.key === centre.key ? pendingGlide.from : null))
  const [arrived, setArrived] = useState(!from)
  useEffect(() => {
    if (pendingGlide?.key === centre.key) pendingGlide = null
  }, [centre.key])
  useLayoutEffect(() => {
    if (arrived) return
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setArrived(true)))
    return () => cancelAnimationFrame(frame)
  }, [arrived])
  const start = from ? GLIDE : 0
  const ring = ringLayout(spokes.filter((s) => !s.at).length, rx, ry)
  let onRing = 0
  const ends = spokes.map((s) => s.at ?? ring[onRing++])
  // Zoomed out: when any two nodes would touch or leave too little line between them, every node is drawn 30% smaller.
  const circles = [{ x: 0, y: 0, r: FOCUS_R }, ...ends.flatMap((p, i) => (spokes[i].fact ? [] : [{ ...p, r: nodeR }]))]
  const crowded = circles.some((a, i) =>
    circles.slice(i + 1).some((b) => Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r + MIN_LINE),
  )
  const zoom = crowded ? ZOOMED_OUT : 1
  const at = arrived || !from ? { x: 0, y: 0 } : from
  const CentreTag = onCentre ? 'button' : 'div'
  return (
    <>
      <svg className="graph-lines" aria-hidden="true">
        {ends.map((end, i) => {
          // From the focus, or from the node it hangs off, to the neighbour's edge.
          const origin = spokes[i].from ?? { x: 0, y: 0 }
          const startR = (spokes[i].from ? nodeR : FOCUS_R) * zoom
          const length = Math.hypot(end.x - origin.x, end.y - origin.y)
          const ux = (end.x - origin.x) / length
          const uy = (end.y - origin.y) / length
          const stop = spokes[i].fact ? 0 : nodeR * zoom
          const delay = start + (i + 1) * REVEAL_STEP + REVEAL_FADE + LINE_AFTER
          return (
            <line
              key={i}
              className="graph-wire is-fact reveal-draw"
              x1={origin.x + ux * startR}
              y1={origin.y + uy * startR}
              x2={end.x - ux * stop}
              y2={end.y - uy * stop}
              pathLength={1}
              style={{ animationDelay: ms(delay), animationDuration: ms(LINE_DRAW) }}
            />
          )
        })}
      </svg>
      {spokes.map((spoke, i) => {
        const end = ends[i]
        const delay = { animationDelay: ms(start + (i + 1) * REVEAL_STEP) }
        if (!spoke.fact)
          return (
            <button
              key={spoke.key}
              type="button"
              className="graph-node reveal"
              style={{ transform: `translate(${end.x}px, ${end.y}px) translate(-50%, -50%) scale(${zoom})`, ...delay }}
              onClick={() => onPick(i, end)}
              title={spoke.n ? `${spoke.n}. ${spoke.title}` : spoke.title}
            >
              {spoke.n && <span className="graph-node-n">{spoke.n}</span>}
              <span className="graph-node-label">{spoke.title}</span>
            </button>
          )
        // The fact's name sits beyond its end of the line, on the side away from the focus.
        const side = spoke.side ?? (end.x > 40 ? 'is-right' : end.x < -40 ? 'is-left' : end.y < 0 ? 'is-above' : 'is-below')
        return (
          <button
            key={spoke.key}
            type="button"
            className={`graph-fact ${side} reveal`}
            style={{ '--x': `${end.x}px`, '--y': `${end.y}px`, ...delay } as CSSProperties}
            onClick={() => onPick(i, end)}
          >
            <span className="graph-fact-dot" aria-hidden="true" />
            <span className="graph-fact-label">{spoke.title}</span>
          </button>
        )
      })}
      <CentreTag
        {...(onCentre ? { type: 'button' as const, onClick: onCentre, title: 'Open its text' } : {})}
        className={`graph-node is-focus${onCentre ? ' is-openable' : ''}${centreSelected ? ' is-selected' : ''}`}
        style={{ transform: `translate(${at.x}px, ${at.y}px) translate(-50%, -50%) scale(${zoom})` }}
      >
        {centre.n && <span className="graph-node-n">{centre.n}</span>}
        <span className="graph-node-label">{centre.title}</span>
      </CentreTag>
    </>
  )
}

/** The open part, docked on the right: its text, then the previous and next parts as the pages' pager shows them. */
function Inspector({
  section,
  parts,
  index,
  previous,
  next,
  onGo,
  onClose,
}: {
  section: Section
  parts: Part[]
  index: number
  /** The previous section, when this is the section's first part. */
  previous?: Section
  /** The next section, when this is the section's last part. */
  next?: Section
  onGo: (index: number) => void
  onClose: () => void
}) {
  const part = parts[index]
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => {
    body.current?.scrollTo({ top: 0 })
  }, [section, index])
  const before = index > 0 ? parts[index - 1].title : previous && label(previous)
  const after = index < parts.length - 1 ? parts[index + 1].title : next && label(next)
  return (
    <aside className="graph-inspector" aria-label={part.title}>
      <div className="graph-inspector-head">
        <span>{label(section)}</span>
        <button type="button" className="graph-close" aria-label="Close" onClick={onClose}>
          ×
        </button>
      </div>
      <div className="graph-inspector-body" ref={body}>
        <h3 className="graph-inspector-title">{part.title}</h3>
        {part.blocks.map((b, j) => (
          <BlockView key={j} block={b} />
        ))}
        <nav className="pager" aria-label="Parts">
          {before ? (
            <a
              className="pager-link is-previous"
              href="#"
              onClick={(e) => {
                e.preventDefault()
                onGo(index - 1)
              }}
            >
              <span className="pager-label">← Previous</span>
              <span className="pager-title">{before}</span>
            </a>
          ) : (
            <span />
          )}
          {after && (
            <a
              className="pager-link is-next"
              href="#"
              onClick={(e) => {
                e.preventDefault()
                onGo(index + 1)
              }}
            >
              <span className="pager-label">Next →</span>
              <span className="pager-title">{after}</span>
            </a>
          )}
        </nav>
      </div>
    </aside>
  )
}
