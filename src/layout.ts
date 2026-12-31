interface Content {
  isHome: boolean
  /** The reading sheet is on screen. */
  sheetOpen: boolean
  /** The character still has something to say, so its bubble needs room above it. */
  hasDialog: boolean
  /** Sansón shows a dream or is awake, so the island of Sobre mí moves down to make room above the dog. */
  sansonActive?: boolean
  /** The bubble goes next to the character, or under it on phones, instead of above. */
  beside?: boolean
}

/** Matches the `side` variant in index.css. */
export function isSideLayout(width: number, height: number) {
  return width >= 700 && width > height
}

/**
 * Space that the page content takes over the 3D view, in pixels.
 * Keep in step with the `side` variant in index.css and the sizes in Panel.tsx and Home.tsx.
 */
export function coveredArea(width: number, height: number, { isHome, sheetOpen, hasDialog, sansonActive, beside }: Content) {
  if (isSideLayout(width, height)) {
    const talkTop = Math.min(250, height * 0.5)
    // The home card comes after the dialog.
    if (isHome && !hasDialog) return { right: 0, top: 70, bottom: 130 }
    return {
      right: sheetOpen ? Math.min(500, width * 0.5) : 0,
      top: beside ? 60 : hasDialog ? talkTop : sansonActive ? height * 0.36 : 0,
      bottom: 0,
    }
  }
  if (hasDialog && beside) return { right: 0, top: 96, bottom: height * (sheetOpen ? 0.36 : 0.2) + 200 }
  if (hasDialog) return { right: 0, top: height * 0.43, bottom: height * (sheetOpen ? 0.36 : 0.2) }
  return { right: 0, top: sansonActive ? 96 + height * 0.14 : 96, bottom: isHome ? 270 : height * 0.56 }
}

/** Width of the letter on the screen. */
export const letterWidth = (screenWidth: number) => Math.min(600, screenWidth - 20)

/**
 * Where the letter from the bottle passes from the 3D world to the page: in the middle of the free part of the screen.
 * `x` and `y` are its distance from the middle of the whole screen, and `scale` is relative to `letterWidth`.
 */
export function letterEntrance(width: number, height: number, content: Omit<Content, 'isHome'>) {
  const { right, top, bottom } = coveredArea(width, height, { isHome: false, ...content })
  return {
    x: -right / 2,
    y: (top - bottom) / 2,
    scale: Math.min(1, (width - right - 40) / letterWidth(width)),
  }
}
