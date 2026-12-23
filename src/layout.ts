interface Content {
  isHome: boolean
  /** The reading sheet is on screen. */
  sheetOpen: boolean
  /** The character still has something to say, so its bubble needs room above it. */
  hasDialog: boolean
}

/** Matches the `side` variant in index.css. */
export function isSideLayout(width: number, height: number) {
  return width >= 700 && width > height
}

/**
 * Space that the page content takes over the 3D view, in pixels.
 * Keep in step with the `side` variant in index.css and the sizes in Panel.tsx and Home.tsx.
 */
export function coveredArea(width: number, height: number, { isHome, sheetOpen, hasDialog }: Content) {
  if (isSideLayout(width, height)) {
    const talkTop = Math.min(250, height * 0.5)
    // Phones held sideways have no room for the home card and the bubble, so Home.tsx hides the card.
    if (isHome) return hasDialog ? { right: 0, top: talkTop, bottom: height <= 500 ? 0 : 130 } : { right: 0, top: 70, bottom: 130 }
    return {
      right: sheetOpen ? Math.min(500, width * 0.5) : 0,
      top: hasDialog ? talkTop : 0,
      bottom: 0,
    }
  }
  if (isHome) return hasDialog ? { right: 0, top: height * 0.43, bottom: 175 } : { right: 0, top: 96, bottom: 270 }
  if (hasDialog) return { right: 0, top: height * 0.43, bottom: height * (sheetOpen ? 0.36 : 0.2) }
  return { right: 0, top: 96, bottom: height * 0.56 }
}
