import { Panel } from '../components/Panel'
import { ExternalLink, Section } from '../components/ui'
import { cvs, profile } from '../content/profile'

export function About() {
  return (
    <Panel
      title="Sobre mí"
      parts={[
        <div key="intro" className="space-y-3">
          <p className="font-display text-xl leading-snug font-semibold text-sea">
            Soy Sebastian, desarrollador de software full-stack.
          </p>
          {profile.about.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>,
        <Section key="idiomas" title="Idiomas">
          <dl className="space-y-1">
            {profile.languages.map(({ name, level }) => (
              <div key={name} className="flex gap-2">
                <dt className="font-bold">{name}:</dt>
                <dd>{level}</dd>
              </div>
            ))}
          </dl>
        </Section>,
        <Section key="currículum" title="Currículum">
          <p>Una página en PDF con mis proyectos, habilidades y formación.</p>
          <p className="mt-1 flex flex-wrap gap-x-6">
            {cvs.map(({ label, href }) => (
              <ExternalLink key={href} href={href}>
                {label}
              </ExternalLink>
            ))}
          </p>
        </Section>,
      ]}
    />
  )
}
