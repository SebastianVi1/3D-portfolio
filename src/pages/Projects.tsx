import { useEffect } from 'react'
import { Panel } from '../components/Panel'
import { ExternalLink, Tags } from '../components/ui'
import { construx, projectParts, projects, type Project } from '../content/projects'
import { useSceneStore } from '../store/scene'
import { useReducedMotion } from '../useReducedMotion'

/** `index` as in `projectParts`. */
const articleId = (index: number) => `proyecto-${index}`

function Construx() {
  const { image } = construx
  return (
    <article id={articleId(0)}>
      <img
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        className="h-auto w-full rounded-xl border-2 border-construx"
      />
      <h2 className="mt-4 text-2xl font-bold">{construx.name}</h2>
      <p className="mb-2 text-ink-soft">{construx.kind}</p>
      <p className="mb-3">{construx.description}</p>
      <Tags items={construx.tags} />
      <details className="mt-3">
        <summary className="cursor-pointer py-2 font-bold">Qué resuelve y cómo está construido</summary>
        <ul className="list-disc space-y-1 pl-5">
          {construx.problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2">
          {construx.parts.map(({ name, detail, href }) => (
            <div key={name}>
              <dt className="font-bold">{name}</dt>
              <dd>
                {detail} {href && <ExternalLink href={href} about={name}>Ver código</ExternalLink>}
              </dd>
            </div>
          ))}
        </dl>
      </details>
      <ExternalLink href={construx.href}>Visitar construxmx.com</ExternalLink>
    </article>
  )
}

function ProjectRow({ index }: { index: number }) {
  const { name, kind, description, tags, image, links }: Project = projects[index - 1]
  return (
    <article id={articleId(index)} className="grid grid-cols-[88px_minmax(0,1fr)] gap-4 border-t-2 border-sand pt-5">
      <img
        src={image.src}
        alt=""
        loading="lazy"
        className={`size-22 rounded-xl bg-sand ${image.fit === 'contain' ? 'object-contain p-3' : 'object-cover object-top'}`}
      />
      <div>
        <h3 className="text-xl font-bold">{name}</h3>
        <p className="mb-1 text-ink-soft">{kind}</p>
        <p className="mb-2">{description}</p>
        <Tags items={tags} />
        <p className="mt-1 flex flex-wrap gap-x-5">
          {links.map(({ label, href }) => (
            <ExternalLink key={href} href={href} about={name}>
              {label}
            </ExternalLink>
          ))}
        </p>
      </div>
    </article>
  )
}

function ProjectRows({ part }: { part: number }) {
  return projectParts[part].map((index) => <ProjectRow key={index} index={index} />)
}

export function Projects() {
  const picked = useSceneStore((state) => state.pickedProject)
  const reducedMotion = useReducedMotion()

  // A click on the big screen of the island brings its project to the top of the sheet.
  useEffect(() => {
    if (picked === null) return
    const article = document.getElementById(articleId(picked))
    const region = article?.closest('[role="region"]')
    if (!article || !region) return
    // Not `scrollIntoView`, which also moves the title of the sheet out of view.
    const top = region.scrollTop + article.getBoundingClientRect().top - region.getBoundingClientRect().top
    region.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' })
  }, [picked, reducedMotion])

  return (
    <Panel
      title="Proyectos"
      parts={[
        <Construx key="construx" />,
        <div key="primeros" className="space-y-7">
          <h2 className="sr-only">Otros proyectos</h2>
          <ProjectRows part={1} />
        </div>,
        <div key="resto" className="space-y-7">
          <ProjectRows part={2} />
        </div>,
      ]}
    />
  )
}
