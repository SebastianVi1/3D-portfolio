import { Remark } from '../components/Bubble'
import { Panel } from '../components/Panel'
import { ExternalLink, Section } from '../components/ui'
import { dialogs } from '../content/dialogs'
import { ABOUT_PATH } from '../content/islands'
import { cvs, profile } from '../content/profile'
import { sansonLines } from '../content/sanson'
import { useSceneStore } from '../store/scene'

export function About() {
  return (
    <>
      <SansonRemark />
      <Panel
        title="Sobre mí"
        parts={[
          <div key="intro" className="space-y-7">
            <div className="space-y-3">
              <p className="font-display text-xl leading-snug font-semibold text-sea">
                Soy Sebastian, desarrollador de software full-stack.
              </p>
              {profile.about.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            {/* Not a part of its own, because each part needs a line of the dialog. */}
            <Section title="Fuera del código">
              <p>{profile.hobbies}</p>
            </Section>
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
    </>
  )
}

/** Sebas explains each dream of Sansón. */
function SansonRemark() {
  const clicks = useSceneStore((state) => state.sansonStep)
  const active = useSceneStore((state) => state.sansonActive)
  return active && <Remark speaker={dialogs[ABOUT_PATH]!.speaker} line={sansonLines[clicks - 1]} />
}
