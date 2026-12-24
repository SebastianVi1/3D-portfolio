import { create } from 'zustand'
import { HOME_PATH } from '../content/islands'

/**
 * The opening scene of the home page. `name`: clouds form the name, over an empty sky, and a plane breaks them.
 * `dive`: the camera goes down to the lighthouse keeper.
 */
type Opening = 'name' | 'dive' | 'done'
/** `opening`: the bottle opens in the 3D world. `open`: the page shows the letter. */
type Letter = 'closed' | 'opening' | 'open'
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
  night: false,
  toggleNight: () => set(({ night }) => ({ night: !night })),
  setStatus: (status) => set(status === 'failed' ? { status, opening: 'done' } : { status }),
  setOpening: (opening) => set({ opening }),
  setProgress: (progress) => set({ progress }),
  setHoveredPath: (hoveredPath) => set({ hoveredPath }),
  setArrivedPath: (arrivedPath) => set({ arrivedPath }),
  setTold: (path, parts) => set(({ told }) => ({ told: { ...told, [path]: parts } })),
}))
