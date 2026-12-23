/**
 * Space that the page content takes over the 3D view, in pixels.
 * Keep in step with the `side` variant and the panel sizes in index.css.
 */
export function coveredArea(width: number, height: number, isHome: boolean) {
  const side = width >= 700 && width > height
  if (side && isHome) return { right: 0, top: 70, bottom: 130 }
  if (side) return { right: Math.min(500, width * 0.5), top: 0, bottom: 0 }
  return { right: 0, top: 96, bottom: isHome ? 270 : height * 0.56 }
}
