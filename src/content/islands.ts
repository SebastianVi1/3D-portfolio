export interface Island {
  path: string
  label: string
  /** Name of the empty in archipielago.glb that marks the point to look at. */
  anchor: string
  /** Name of the island's ground mesh in archipielago.glb. */
  ground: string
  /** Camera position relative to the anchor. The home page shows the whole world instead. */
  view: [x: number, y: number, z: number]
}

const DEFAULT_VIEW: Island['view'] = [0, 4.4, 7.6]

export const HOME_PATH = '/'

// Custom views keep the antenna, the lighthouse and the crane of nearby islands out of the way.
export const islands: Island[] = [
  { path: HOME_PATH, label: 'Inicio', anchor: 'ancla_inicio', ground: 'isla_inicio', view: DEFAULT_VIEW },
  { path: '/sobre-mi', label: 'Sobre mí', anchor: 'ancla_sobre_mi', ground: 'isla_sobre_mi', view: [-1.6, 4.2, 5.4] },
  { path: '/habilidades', label: 'Habilidades', anchor: 'ancla_habilidades', ground: 'isla_habilidades', view: [1.9, 4.2, 5.6] },
  { path: '/experiencia', label: 'Experiencia', anchor: 'ancla_experiencia', ground: 'isla_experiencia', view: [-2, 5, 5.4] },
  { path: '/proyectos', label: 'Proyectos', anchor: 'ancla_proyectos', ground: 'isla_proyectos', view: DEFAULT_VIEW },
  { path: '/contacto', label: 'Contacto', anchor: 'ancla_contacto', ground: 'isla_contacto', view: DEFAULT_VIEW },
]
