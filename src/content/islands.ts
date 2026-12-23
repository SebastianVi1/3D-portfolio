interface Character {
  /** A file in public/models/personajes. */
  model: string
  /** Height of the ground along the path. */
  ground: number
  /** The closed walk, as x and z. It has to stay clear of trees, houses and rocks. */
  path: [x: number, z: number][]
}

export interface Island {
  path: string
  label: string
  /** Name of the empty in archipielago.glb that marks the point to look at. */
  anchor: string
  /** Name of the ring of foam around the island. It outlines the clickable area. */
  shore: string
  /** Camera position relative to the anchor. The home page shows the whole world instead. */
  view: [x: number, y: number, z: number]
  character: Character
}

const DEFAULT_VIEW: Island['view'] = [0, 4.4, 7.6]

export const HOME_PATH = '/'

// Custom views keep the antenna, the lighthouse and the crane of nearby islands out of the way.
export const islands: Island[] = [
  {
    path: HOME_PATH, label: 'Inicio', anchor: 'ancla_inicio', shore: 'espuma_4_faro',
    view: DEFAULT_VIEW,
    character: {
      model: 'farero', ground: 0.3,
      path: [[0.49, 1.19], [0.84, 1.35], [0.94, 1.68], [1.35, 1.8], [0.94, 2.03], [0.54, 2.39], [0.63, 2.01], [0.71, 1.56]],
    },
  },
  {
    path: '/sobre-mi', label: 'Sobre mí', anchor: 'ancla_sobre_mi', shore: 'espuma_1_gato',
    view: [-1.6, 4.2, 5.4],
    character: {
      model: 'sebas', ground: 0.3,
      path: [[-6.36, -1.43], [-5.94, -1.51], [-5.95, -1.87], [-6.32, -1.88], [-6.67, -1.84], [-6.72, -1.51]],
    },
  },
  {
    path: '/habilidades', label: 'Habilidades', anchor: 'ancla_habilidades', shore: 'espuma_2_volcan',
    view: [1.9, 4.2, 5.6],
    character: {
      model: 'brasa', ground: 0.3,
      path: [[1.14, -3.79], [1.63, -4.18], [1.81, -4.48], [1.5, -4.58], [1.1, -4.26], [0.6, -3.97], [0.6, -3.48]],
    },
  },
  {
    path: '/experiencia', label: 'Experiencia', anchor: 'ancla_experiencia', shore: 'espuma_3_montana',
    view: [-2.3, 5.4, 6.6],
    character: {
      model: 'cima', ground: 0.12,
      path: [[6.22, -0.89], [6.95, -0.71], [7.71, -0.51], [6.95, -0.61], [6.18, -0.82], [5.44, -1.15], [5.09, -1.71], [5.06, -2.53], [5.17, -3.18], [5.12, -2.53], [5.15, -1.75], [5.52, -1.2]],
    },
  },
  {
    path: '/proyectos', label: 'Proyectos', anchor: 'ancla_proyectos', shore: 'espuma_6_construccion',
    view: DEFAULT_VIEW,
    character: {
      model: 'tuerca', ground: 0.3,
      path: [[6.77, 4.86], [7.14, 5.18], [7.63, 5.02], [7.71, 4.63], [7.34, 4.53], [6.93, 4.32], [6.56, 4.38]],
    },
  },
  {
    path: '/contacto', label: 'Contacto', anchor: 'ancla_contacto', shore: 'espuma_5_botella',
    view: DEFAULT_VIEW,
    character: {
      model: 'pico', ground: 0.12,
      path: [[-6.53, 5.07], [-5.79, 5.1], [-5.05, 4.97], [-5.79, 5.15], [-6.53, 5.15], [-7.3, 5.38], [-7.26, 5.3]],
    },
  },
]
