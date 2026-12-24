import { Letter } from '../components/Letter'
import { Panel } from '../components/Panel'
import { ExternalLink, primaryButton, Section } from '../components/ui'
import { contacts, cvs } from '../content/profile'

export function Contact() {
  return (
    <>
      <Panel
        title="Contacto"
        parts={[
          <div key="intro">
            <p className="mb-4">¿Buscas un desarrollador full-stack o tienes un proyecto en mente? Escríbeme.</p>
            <a href={contacts.email.href} className={primaryButton}>
              Enviar un correo
            </a>
            <p className="mt-2 text-ink-soft select-all">{contacts.email.value}</p>
          </div>,
          <Section key="también estoy en" title="También estoy en">
            <dl className="space-y-1">
              {contacts.others.map(({ label, value, href }) => (
                <div key={label} className="flex flex-wrap items-baseline gap-x-3">
                  <dt className="w-24 font-bold">{label}</dt>
                  <dd>
                    <ExternalLink href={href}>{value}</ExternalLink>
                  </dd>
                </div>
              ))}
            </dl>
          </Section>,
          <Section key="currículum" title="Currículum">
            <p className="flex flex-wrap gap-x-6">
              {cvs.map(({ label, href }) => (
                <ExternalLink key={href} href={href}>
                  {label}
                </ExternalLink>
              ))}
            </p>
          </Section>,
        ]}
      />
      <Letter />
    </>
  )
}
