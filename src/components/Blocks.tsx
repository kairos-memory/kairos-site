import type { Block, TeamMember } from '../content/pages'
import { Markdown } from './Markdown'

/** An outlined envelope, for a team member's email link. */
const EMAIL_ICON = 'M4 6h16v12H4z M4 6l8 7 8-7'

/** Team member cards: a name and an email link. */
function Team({ members }: { members: TeamMember[] }) {
  return (
    <ul className="team">
      {members.map((member) => (
        <li key={member.email} className="team-card">
          <span className="team-name-text">{member.name ?? member.email}</span>
          <a
            className="team-link"
            href={`mailto:${member.email}`}
            title={member.email}
            aria-label={`Email ${member.name ?? member.email}`}
          >
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d={EMAIL_ICON} />
            </svg>
          </a>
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
