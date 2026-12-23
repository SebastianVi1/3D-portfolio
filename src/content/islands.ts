export interface Island {
  path: string
  label: string
  /** Name of the empty in archipielago.glb that marks the point to look at. */
  anchor: string
  /** Name of the ring of foam around the island. It outlines the clickable area. */
  shore: string
  /** Camera position relative to the anchor. The home page shows the whole world instead. */
  view: [x: number, y: number, z: number]
  /** Who lives here: a file in public/models/personajes and a free, flat spot to stand on. */
  character: { model: string; position: [x: number, y: number, z: number] }
}

const DEFAULT_VIEW: Island['view'] = [0, 4.4, 7.6]

export const HOME_PATH = '/'

// Custom views keep the antenna, the lighthouse and the crane of nearby islands out of the way.
export const islands: Island[] = [
  {
    path: HOME_PATH, label: 'Inicio', anchor: 'ancla_inicio', shore: 'espuma_4_faro',
    view: DEFAULT_VIEW,
    character: { model: 'farero', position: [0.75, 0.3, 1.95] },
  },
  {
    path: '/sobre-mi', label: 'Sobre mí', anchor: 'ancla_sobre_mi', shore: 'espuma_1_gato',
    view: [-1.6, 4.2, 5.4],
    character: { model: 'sebas', position: [-6.5, 0.3, -1.6] },
  },
  {
    path: '/habilidades', label: 'Habilidades', anchor: 'ancla_habilidades', shore: 'espuma_2_volcan',
    view: [1.9, 4.2, 5.6],
    character: { model: 'brasa', position: [1.05, 0.3, -3.7] },
  },
  {
    path: '/experiencia', label: 'Experiencia', anchor: 'ancla_experiencia', shore: 'espuma_3_montana',
    view: [-2.3, 5.4, 6.6],
    character: { model: 'cima', position: [6.05, 0.12, -0.95] },
  },
  {
    path: '/proyectos', label: 'Proyectos', anchor: 'ancla_proyectos', shore: 'espuma_6_construccion',
    view: DEFAULT_VIEW,
    character: { model: 'tuerca', position: [6.8, 0.3, 4.7] },
  },
  {
    path: '/contacto', label: 'Contacto', anchor: 'ancla_contacto', shore: 'espuma_5_botella',
    view: DEFAULT_VIEW,
    character: { model: 'pico', position: [-6, 0.3, 4.6] },
  },
]
