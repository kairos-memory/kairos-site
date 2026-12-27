import { useEffect, useRef, useState } from 'react'

import historyPoster from '../assets/demo/history.jpg'
import historyClip from '../assets/demo/history.mp4'
import recallPoster from '../assets/demo/recall.jpg'
import recallClip from '../assets/demo/recall.mp4'
import sharePoster from '../assets/demo/share.jpg'
import shareClip from '../assets/demo/share.mp4'

const features = [
  {
    title: 'Knowledge representation',
    description: 'Kairos connects information from separate conversations and documents in a knowledge graph. Nodes represent entities such as people, projects, and services. Edges represent facts about how those entities relate. Agents can query these connections across sources.',
    clip: shareClip,
    poster: sharePoster,
  },
  {
    title: 'Bi-temporal validity',
    description: 'Kairos tracks when a fact was true in the world (event time) and when it was recorded in the graph (system time). This distinction lets agents reconstruct both what was true on a given date and what Kairos knew at the time.',
    clip: historyClip,
    poster: historyPoster,
  },
  {
    title: 'Personal and shared knowledge',
    description: 'Kairos stores individual preferences and team decisions in separate graphs. In a single request, an agent can retrieve relevant facts from a user’s personal graph and any shared graphs the user has permission to read.',
    clip: recallClip,
    poster: recallPoster,
  },
]

function FeatureDemo({ title, clip, poster }: (typeof features)[number]) {
  const video = useRef<HTMLVideoElement>(null)
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const player = video.current
    if (!player || paused) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        void player.play().catch((error) => {
          if (error.name !== 'AbortError') setPaused(true)
        })
      } else {
        player.pause()
      }
    })
    observer.observe(player)
    return () => {
      observer.disconnect()
      player.pause()
    }
  }, [paused])

  return (
    <button
      type="button"
      className="feature-demo"
      aria-label={`${paused ? 'Play' : 'Pause'} animation: ${title}`}
      onClick={() => setPaused(!paused)}
    >
      <video ref={video} src={clip} poster={poster} width="1152" height="648" muted playsInline loop preload="none" />
    </button>
  )
}

export function HomeFeatures() {
  return (
    <section className="home-features" aria-label="Kairos in action">
      {features.map((feature) => (
        <article key={feature.title}>
          <div>
            <h2 className="section-title">{feature.title}</h2>
            <p>{feature.description}</p>
          </div>
          <FeatureDemo {...feature} />
        </article>
      ))}
    </section>
  )
}
