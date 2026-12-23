import type { ReactNode } from 'react'

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-xl font-bold">{title}</h2>
      {children}
    </section>
  )
}

export function Tags({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <li key={item} className="rounded-md bg-sand px-2 py-0.5 text-sm font-semibold">
          {item}
        </li>
      ))}
    </ul>
  )
}

/** Link to another site, opened in a new tab. */
export function ExternalLink({ href, children, about }: { href: string; children: ReactNode; about?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener" className="inline-block py-1 font-bold text-sea underline underline-offset-4">
      {children}
      <span className="sr-only">{about ? ` de ${about}` : ''} (se abre en otra pestaña)</span>
    </a>
  )
}

export const primaryButton =
  'inline-flex min-h-11 items-center rounded-xl bg-ink px-5 font-display text-lg font-bold text-paper hover:bg-sea'
export const secondaryButton =
  'inline-flex min-h-11 items-center rounded-xl border-2 border-ink px-5 font-display text-lg font-bold hover:bg-sand'
