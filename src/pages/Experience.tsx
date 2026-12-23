import { Panel } from '../components/Panel'
import { ExternalLink, Section } from '../components/ui'
import { awards, education, jobs } from '../content/experience'

export function Experience() {
  return (
    <Panel
      title="Experiencia"
      parts={[
        <div key="trabajo" className="space-y-7">
          {jobs.map((job) => (
            <Section key={job.place} title={job.title}>
              <p className="font-bold">
                <ExternalLink href={job.href}>{job.place}</ExternalLink>
              </p>
              <p className="text-ink-soft">{job.period}</p>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                {job.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </Section>
          ))}
        </div>,
        <Section key="educacion" title="Educación">
          <p className="font-bold">{education.title}</p>
          <p>{education.place}</p>
          <p className="text-ink-soft">{education.period}</p>
        </Section>,
        <Section key="premios" title="Premios y certificaciones">
          <ul className="list-disc space-y-2 pl-5">
            {awards.map((award) => (
              <li key={award}>{award}</li>
            ))}
          </ul>
        </Section>,
      ]}
    />
  )
}
