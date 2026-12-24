import calmMind from '../assets/projects/calm-mind.webp'
import construxImage from '../assets/projects/construx.webp'
import creditDaniela from '../assets/projects/creditdaniela.webp'
import fnotch from '../assets/projects/fnotch.svg'
import jcmf from '../assets/projects/jcmf.webp'
import magnetPlay from '../assets/projects/magnetplay.webp'
import stillframe from '../assets/projects/stillframe.webp'

interface ProjectLink {
  label: string
  href: string
}

export interface Project {
  name: string
  kind: string
  description: string
  tags: string[]
  image: { src: string; fit: 'cover' | 'contain' }
  links: ProjectLink[]
}

export const construx = {
  name: 'Construx',
  kind: 'SaaS para construcción',
  description:
    'Software de administración de obras para constructoras y contratistas. Organiza las obras por fases, asigna tareas y equipos, guarda planos, sigue el cronograma de Gantt y controla presupuestos y gastos.',
  tags: ['Spring Boot', 'PostgreSQL', 'React', 'Astro', 'iOS', 'Docker'],
  image: {
    src: construxImage,
    alt: 'Página principal de Construx, con un panel de ejemplo de obras y su avance',
    width: 1000,
    height: 604,
  },
  href: 'https://construxmx.com',
  problems: [
    'La información de las obras está dispersa en archivos y chats.',
    'Las tareas pendientes y sus responsables no están claros.',
    'Los costos se registran por separado del trabajo.',
  ],
  parts: [
    { name: 'API y base de datos', detail: 'Spring Boot y PostgreSQL. Código privado.' },
    { name: 'Dashboard web', detail: 'React, TypeScript y Vite.', href: 'https://github.com/SebastianVi1/construx-dashboard' },
    { name: 'Landing', detail: 'Astro, Tailwind y GSAP.', href: 'https://github.com/SebastianVi1/construx-landing-page' },
    { name: 'App iOS', detail: 'Aplicación para dispositivos iOS.', href: 'https://github.com/SebastianVi1/construx-ios' },
  ],
}

export const projects: Project[] = [
  {
    name: 'creditdaniela.com',
    kind: 'Sitio de cliente',
    description: 'Sitio bilingüe para DR Financial USA, una empresa de reparación de crédito en Estados Unidos.',
    tags: ['Astro', 'TypeScript', 'Tailwind', 'GSAP'],
    image: { src: creditDaniela, fit: 'cover' },
    links: [{ label: 'Visitar sitio', href: 'https://creditdaniela.com' }],
  },
  {
    name: 'MagnetPlay',
    kind: 'Plataforma de streaming',
    description:
      'Plataforma personal para explorar y reproducir películas, con reproductor P2P en WebTorrent y autenticación JWT.',
    tags: ['React', 'TypeScript', 'Spring Boot', 'PostgreSQL'],
    image: { src: magnetPlay, fit: 'cover' },
    links: [{ label: 'Ver código', href: 'https://github.com/SebastianVi1/magnetPlay-deployment' }],
  },
  {
    name: 'Calm Mind',
    kind: 'App móvil',
    description:
      'App de bienestar mental con registro de estado de ánimo, meditación guiada, audios relajantes y chat asistido por IA.',
    tags: ['Flutter', 'Dart', 'Firestore'],
    image: { src: calmMind, fit: 'cover' },
    links: [{ label: 'Ver código', href: 'https://github.com/SebastianVi1/calm_mind' }],
  },
  {
    name: 'JCMF Constructora',
    kind: 'Sitio de ejemplo',
    description: 'Sitio de muestra para una constructora, con una escena 3D de un edificio.',
    tags: ['Astro', 'React', 'TypeScript'],
    image: { src: jcmf, fit: 'cover' },
    links: [
      { label: 'Visitar sitio', href: 'https://jcmf-web-page-gx1u.vercel.app' },
      { label: 'Ver código', href: 'https://github.com/SebastianVi1/jcmf-web-page' },
    ],
  },
  {
    name: 'FNotch',
    kind: 'Código abierto para macOS',
    description: 'App gratuita: acercas el puntero al notch y se despliega un pequeño panel; lo alejas y desaparece.',
    tags: ['Swift', 'macOS'],
    image: { src: fnotch, fit: 'contain' },
    links: [{ label: 'Ver código', href: 'https://github.com/SebastianVi1/FNotch' }],
  },
  {
    name: 'Stillframe',
    kind: 'Código abierto para Windows',
    description: 'Widget para Windows 11 que muestra una carpeta de fotos como presentación, detrás de las ventanas.',
    tags: ['C#', '.NET'],
    image: { src: stillframe, fit: 'cover' },
    links: [{ label: 'Ver código', href: 'https://github.com/SebastianVi1/stillframe' }],
  },
]

/**
 * The projects of each part of the page, which are also the ones that Tuerca names in each line of dialogs.ts.
 * 0 is Construx, and the others follow in the order of `projects`.
 */
export const projectParts = [[0], [1, 2, 3], [4, 5, 6]]
