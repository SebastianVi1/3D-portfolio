import { dialogs } from './content/dialogs'
import { useSceneStore } from './store/scene'

/** How far the character of a page has got with its dialog. */
export function useDialog(path: string) {
  const dialog = dialogs[path]
  const total = dialog?.lines.length ?? 0
  // Without the 3D world there is nobody to talk, so the page shows everything.
  const told = useSceneStore((state) => (state.status === 'failed' ? total : Math.min(state.told[path] ?? 0, total)))
  const arrived = useSceneStore((state) => state.status === 'ready' && state.arrivedPath === path)
  const done = told === total
  return {
    dialog,
    /** Number of parts already in the sheet. */
    told,
    total,
    done,
    /** True while the bubble is on screen. */
    talking: arrived && !done,
    sheetOpen: done || told > 0,
  }
}
