import type { Block, TeamMember } from '../content/pages'
import { Markdown } from './Markdown'

/** Icons for a team member's contact links, drawn as simple outlines. */
const CONTACT_ICONS: { label: string; path: string }[] = [
  { label: 'Email', path: 'M4 6h16v12H4z M4 6l8 7 8-7' },
  { label: 'Website', path: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18' },
  { label: 'LinkedIn', path: 'M5 9v10 M5 5v.5 M10 19v-10 M10 13c0-3 6-4 6 0v6' },
]

/**
 * Team member cards: a photo, name, location and contact links.
 * The email link works; photo, location, website and LinkedIn are still to come, and so is a name not yet given.
 */
function Team({ members }: { members: TeamMember[] }) {
  return (
    <ul className="team">
      {members.map((member) => (
        <li key={member.email} className="team-card">
          <span className="team-photo" />
          {member.name ? (
            <span className="team-name-text">{member.name}</span>
          ) : (
            <span className="placeholder-line team-name" aria-label="Name to come" />
          )}
          <span className="placeholder-line team-place" />
          <span className="team-links">
            {CONTACT_ICONS.map((icon) => {
              const svg = (
                <svg viewBox="0 0 24 24" aria-hidden>
                  <path d={icon.path} />
                </svg>
              )
              return icon.label === 'Email' ? (
                <a
                  key={icon.label}
                  className="team-link is-live"
                  href={`mailto:${member.email}`}
                  title={member.email}
                  aria-label={`Email ${member.name ?? member.email}`}
                >
                  {svg}
                </a>
              ) : (
                <span key={icon.label} className="team-link" title={`${icon.label} to come`}>
                  {svg}
                </span>
              )
            })}
          </span>
        </li>
      ))}
    </ul>
  )
}

export function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'team':
      return <Team members={block.members} />
    case 'markdown':
      return <Markdown source={block.source} />
  }
}
