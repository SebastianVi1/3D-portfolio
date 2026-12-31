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
  /** Name of the empty in archipielago.glb that marks where the label goes. */
  anchor: string
  /** Name of the ring of foam around the island. It outlines the clickable area. */
  shore: string
  /** Camera position relative to the character. The home page shows the whole world instead. */
  view: [x: number, y: number, z: number]
  /** How far along x the camera looks away from the character, to keep in view something next to it. */
  aside?: number
  character: Character
}

export const HOME_PATH = '/'
export const ABOUT_PATH = '/sobre-mi'
export const EXPERIENCE_PATH = '/experiencia'
export const PROJECTS_PATH = '/proyectos'
export const CONTACT_PATH = '/contacto'

// The views are low and in front of the character, from a side where no palm or tree hides its walk.
export const islands: Island[] = [
  {
    path: HOME_PATH, label: 'Inicio', anchor: 'ancla_inicio', shore: 'espuma_4_faro',
    view: [-2.2, 2.5, 4.6],
    character: {
      model: 'farero', ground: 0.3,
      path: [[0.49, 1.19], [0.84, 1.35], [0.94, 1.68], [1, 1.85], [0.94, 2.03], [0.54, 2.39], [0.63, 2.01], [0.71, 1.56]],
    },
  },
  {
    path: ABOUT_PATH, label: 'Sobre mí', anchor: 'ancla_sobre_mi', shore: 'espuma_1_gato',
    view: [-1.75, 2.3, 4.8],
    // Towards Sansón, who is wide.
    aside: -0.6,
    character: {
      model: 'sebas', ground: 0.3,
      path: [[-6.36, -1.43], [-5.94, -1.51], [-5.95, -1.87], [-6.32, -1.88], [-6.67, -1.84], [-6.72, -1.51]],
    },
  },
  {
    path: '/habilidades', label: 'Habilidades', anchor: 'ancla_habilidades', shore: 'espuma_2_volcan',
    view: [0, 2.3, 5.1],
    character: {
      model: 'brasa', ground: 0.3,
      path: [[1.14, -3.79], [1.63, -4.18], [1.81, -4.48], [1.5, -4.58], [1.1, -4.26], [0.6, -3.97], [0.6, -3.48]],
    },
  },
  {
    path: EXPERIENCE_PATH, label: 'Experiencia', anchor: 'ancla_experiencia', shore: 'espuma_3_montana',
    view: [-1.66, 2.8, 4.56],
    character: {
      model: 'cima', ground: 0.12,
      path: [[6.2, -0.92], [6.8, -0.77], [6.85, -0.67], [6.2, -0.8], [5.7, -0.98], [5.4, -1.18], [5.5, -1.21]],
    },
  },
  {
    path: PROJECTS_PATH, label: 'Proyectos', anchor: 'ancla_proyectos', shore: 'espuma_6_construccion',
    view: [-3.3, 2.3, 3.9],
    character: {
      model: 'tuerca', ground: 0.3,
      path: [[6.77, 4.86], [7.14, 5.18], [7.63, 5.02], [7.71, 4.63], [7.34, 4.53], [6.93, 4.32], [6.56, 4.38]],
    },
  },
  {
    path: CONTACT_PATH, label: 'Contacto', anchor: 'ancla_contacto', shore: 'espuma_5_botella',
    view: [0, 2.3, 5.1],
    character: {
      model: 'pico', ground: 0.12,
      path: [[-6.53, 5.07], [-5.79, 5.1], [-5.05, 4.97], [-5.79, 5.15], [-6.53, 5.15], [-7.3, 5.38], [-7.26, 5.3]],
    },
  },
]
