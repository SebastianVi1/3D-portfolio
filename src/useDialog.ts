import { dialogs } from './content/dialogs'
import { EXPERIENCE_PATH } from './content/islands'
import { useSceneStore } from './store/scene'
import { useReducedMotion } from './useReducedMotion'

/** How far the character of a page has got with its dialog. */
export function useDialog(path: string) {
  const dialog = dialogs[path]
  const total = dialog?.lines.length ?? 0
  // Without the 3D world there is nobody to talk, so the page shows everything.
  const told = useSceneStore((state) => (state.status === 'failed' ? total : Math.min(state.told[path] ?? 0, total)))
  const arrived = useSceneStore((state) => state.status === 'ready' && state.arrivedPath === path)
  const done = told === total
  const climbed = useSceneStore((state) => state.climbed)
  const reducedMotion = useReducedMotion()
  const looking = path === EXPERIENCE_PATH && !done && climbed <= told && !reducedMotion
  return {
    dialog,
    /** Number of parts already in the sheet. */
    told,
    total,
    done,
    /** True while the bubble is on screen. */
    talking: arrived && !done && !looking,
    /** Before each line of Cima the camera looks up at the mountain, where its flags land. */
    looking,
    sheetOpen: done || told > 0,
  }
}
