import { Link } from 'react-router'
import { primaryButton, secondaryButton } from '../components/ui'
import { cvs, profile } from '../content/profile'
import { usePageTitle } from '../usePageTitle'

export function Home() {
  usePageTitle(`${profile.name} | ${profile.role}`)

  return (
    <main
      id="contenido"
      className="absolute inset-x-3 bottom-3 z-20 rounded-3xl bg-paper p-5 shadow-[0_5px_0_var(--color-ink)] side:inset-x-0 side:bottom-5 side:mx-auto side:flex side:w-fit side:max-w-[min(1120px,calc(100%-40px))] side:items-center side:gap-8 side:px-7 side:py-4"
    >
      <div className="side:shrink-0">
        <h1 className="text-3xl font-extrabold">{profile.name}</h1>
        <p className="font-display text-lg leading-tight font-semibold text-sea">{profile.role}</p>
      </div>
      <p className="mt-2 text-[15px] leading-snug side:mt-0 side:max-lg:hidden">{profile.summary}</p>
      <div className="mt-4 flex flex-wrap gap-3 side:mt-0 side:shrink-0 side:flex-nowrap">
        <Link to="/proyectos" className={primaryButton}>
          Ver proyectos
        </Link>
        <a href={cvs[0].href} target="_blank" rel="noopener" className={secondaryButton}>
          Abrir CV
        </a>
      </div>
    </main>
  )
}
