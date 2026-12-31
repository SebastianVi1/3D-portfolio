import { create } from 'zustand'
import { EXPERIENCE_PATH, HOME_PATH } from '../content/islands'
import { sansonLines } from '../content/sanson'

/**
 * The opening scene of the home page. `name`: clouds form the name, over an empty sky, and a plane breaks them.
 * `dive`: the camera goes down to the lighthouse keeper.
 */
type Opening = 'name' | 'dive' | 'done'
/** `opening`: the bottle opens in the 3D world. `open`: the page shows the letter. */
type Letter = 'closed' | 'opening' | 'open'
/** `boarding`: the camera flies to the balloon. `cloud`: a cloud hides the change to the basket. `riding`: in the air. */
type Balloon = 'home' | 'boarding' | 'cloud' | 'riding'
type Status = 'loading' | 'ready' | 'failed'

// It only plays when the site opens on the home page, and never for visitors who prefer less motion.
const playsOpening =
  window.location.pathname === HOME_PATH && !window.matchMedia('(prefers-reduced-motion: reduce)').matches

interface SceneState {
  opening: Opening
  /** `failed` means this device cannot show the 3D world, so the site shows a picture instead. */
  status: Status
  /** Share of the model downloaded, from 0 to 1, or null while the size is unknown. */
  progress: number | null
  /** Path of the island under the pointer. The active page lives in the URL, not here. */
  hoveredPath: string | null
  /** Path of the island the camera has reached, or null during a flight. */
  arrivedPath: string | null
  /** Number of parts each character has told, by path. It lasts until the site is reloaded. */
  told: Record<string, number>
  /** The lighthouse is on. It lasts until the site is reloaded, because the opening scene needs a clear sky. */
  night: boolean
  toggleNight: () => void
  /** The letter in the bottle of the contact island. */
  letter: Letter
  setLetter: (letter: Letter) => void
  /** Clicks on Sansón in this round, from 0. Each one shows a line of content/sanson.ts, and the last wakes the dog up. */
  sansonStep: number
  /** The dream of the last click is on screen, or Sansón is awake. */
  sansonActive: boolean
  pokeSanson: () => void
  /** Ends the dream, or puts Sansón back to sleep. */
  calmSanson: () => void
  resetSanson: () => void
  /** Number of lines of Cima whose flags are planted on the mountain of Experiencia. */
  climbed: number
  setClimbed: (lines: number) => void
  /** Index in content/flags.ts of the flag whose story Cima is telling. */
  flagStory: number | null
  setFlagStory: (flag: number | null) => void
  /** The project that the visitor picked with a click on the screen of Proyectos, as in `projectParts`. */
  pickedProject: number | null
  pickProject: (project: number | null) => void
  /** The ride in the balloon, which only starts on the map. */
  balloon: Balloon
  setBalloon: (balloon: Balloon) => void
  setStatus: (status: Status) => void
  setOpening: (opening: Opening) => void
  setProgress: (progress: number | null) => void
  setHoveredPath: (path: string | null) => void
  setArrivedPath: (path: string | null) => void
  setTold: (path: string, parts: number) => void
}

export const useSceneStore = create<SceneState>()((set) => ({
  status: 'loading',
  opening: playsOpening ? 'name' : 'done',
  progress: null,
  hoveredPath: null,
  arrivedPath: null,
  told: {},
  letter: 'closed',
  setLetter: (letter) => set({ letter }),
  sansonStep: 0,
  sansonActive: false,
  pokeSanson: () =>
    set(({ sansonStep, sansonActive }) => {
      const awake = sansonStep === sansonLines.length
      return awake && sansonActive ? {} : { sansonStep: awake ? 1 : sansonStep + 1, sansonActive: true }
    }),
  calmSanson: () => set({ sansonActive: false }),
  resetSanson: () => set({ sansonStep: 0, sansonActive: false }),
  climbed: 0,
  setClimbed: (climbed) => set({ climbed }),
  flagStory: null,
  pickedProject: null,
  pickProject: (pickedProject) => set({ pickedProject }),
  setFlagStory: (flagStory) => set({ flagStory }),
  balloon: 'home',
  setBalloon: (balloon) => set({ balloon }),
  night: false,
  toggleNight: () => set(({ night }) => ({ night: !night })),
  setStatus: (status) => set(status === 'failed' ? { status, opening: 'done', balloon: 'home' } : { status }),
  setOpening: (opening) => set({ opening }),
  setProgress: (progress) => set({ progress }),
  setHoveredPath: (hoveredPath) => set({ hoveredPath }),
  setArrivedPath: (arrivedPath) => set({ arrivedPath }),
  setTold: (path, parts) => 
    set(({ told, climbed }) => ({
      told: { ...told, [path]: parts },
      // Cima starts again, and so does the climb.
      climbed: path === EXPERIENCE_PATH && parts === 0 ? 0 : climbed,
    })),
}))
