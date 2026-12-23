import { Panel } from '../components/Panel'
import { Section, Tags } from '../components/ui'
import { skillGroups } from '../content/skills'

export function Skills() {
  return (
    <Panel
      title="Habilidades"
      parts={skillGroups.map(({ title, skills }) => (
        <Section key={title} title={title}>
          <Tags items={skills} />
        </Section>
      ))}
    />
  )
}
