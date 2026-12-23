import { create } from 'zustand'

type Backend = 'webgpu' | 'webgl'
type Status = 'loading' | 'ready' | 'failed'

interface SceneState {
  /** `failed` means this device cannot show the 3D world, so the site shows a picture instead. */
  status: Status
  /** Share of the model downloaded, from 0 to 1, or null while the size is unknown. */
  progress: number | null
  /** Graphics API in use, or null until the renderer has started. */
  backend: Backend | null
  /** Path of the island under the pointer. The active page lives in the URL, not here. */
  hoveredPath: string | null
  setStatus: (status: Status) => void
  setProgress: (progress: number | null) => void
  setBackend: (backend: Backend) => void
  setHoveredPath: (path: string | null) => void
}

export const useSceneStore = create<SceneState>()((set) => ({
  status: 'loading',
  progress: null,
  backend: null,
  hoveredPath: null,
  setStatus: (status) => set({ status }),
  setProgress: (progress) => set({ progress }),
  setBackend: (backend) => set({ backend }),
  setHoveredPath: (hoveredPath) => set({ hoveredPath }),
}))
