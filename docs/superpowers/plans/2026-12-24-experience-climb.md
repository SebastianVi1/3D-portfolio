# Plan: the climb on the Experiencia island

Design: `docs/superpowers/specs/2026-12-24-experience-climb-design.md` (approved). Work on the branch `experience-climb`. One commit per task, in English, without Claude attribution. Every task ends with `bun run build` and `bun run lint` passing.

## Measured before planning

A search over the real model, with the balloon at both ends of its motion, found one direction where all seven flags and Cima are visible at 1440x810, 1280x650, 1920x1080, 844x390, 390x844 and 820x1180, with the sheet open:

- Azimuth -20 degrees (the same as Cima's current view), elevation 24 degrees.
- Landscape: target (7, 2.6, -2.4), distance 10, or 12 when the window is short.
- Portrait: target (7, 2, -2.4), distance 14. Island labels appear from 15, so stay below that.

Pole bases: summit (7.26, 3.59, -3.32), purple (7.30, 1.70, -2.55) and orange (8.44, 1.06, -3.73) stay. New places on the slope: (6.34, 1.32, -2.82), (6.69, 1.31, -2.31), (7.81, 1.12, -2.29), (8.27, 1.09, -2.73). The low front flag moves too, because the trees and the bubble cover it.

## State

- `climbed` in the store: number of Cima's lines whose flags are planted, from 0 to 3.
- `flagStory` in the store: index of the flag whose story is on screen, or null.
- `useClimb()` (no Three.js) derives `looking`: on Experiencia, 3D ready, motion allowed, dialog not done, and `climbed < told + 1`.
- `useDialog` hides the bubble while `looking`. "Escuchar otra vez" sets `climbed` to 0. A finished dialog counts as 3.

Sequence: `looking` turns on, `CameraRig` flies to the mountain (0.6 s), `Flags` drops the flags (0.8 s, or 1.8 s for five) and sets `climbed`, `looking` turns off, `CameraRig` flies back to Cima (0.6 s), and the bubble opens on arrival. A skip only sets `climbed`, so the bubble can never get stuck behind an animation. The first flight from another island keeps its usual 1.6 s and goes straight to the mountain.

## Tasks

1. **Content.** Add `EXPERIENCE_PATH` to `islands.ts`. Create `src/content/flags.ts` with seven entries (`line`, `story`), in the order of the design. Update `awards` in `experience.ts` with Innovatec and ICPC.
   Check: the page text on `/experiencia`.
2. **Cut the flags.** Create `src/three/flagPieces.ts`: detach six poles and cloths with `detachPiece`, group each at the base of its pole, clone one for Innovatec with its own colour through `createNightMaterial`, and move four to their new places. Return them from `createWorld`.
   Check: seven flags stand on the slope, day and night, with no hole in the mountain.
3. **Baked shadows.** Look at the island's texture first. Preferred: repaint the shadow areas once in a copy of the texture with the snow or rock beside them, and give each flag a soft shadow that grows as it lands (`createShadowMaterial`). If the copy costs too much memory, use small patches over the shadows.
   Check: close views of the six original places, without flags.
4. **State.** Add `climbed`, `flagStory` and their actions to the store, create `src/useClimb.ts`, and change `useDialog`.
   Check: with a temporary `climbed` of 3 the dialog works as today.
5. **Landing.** Create `src/three/Flags.tsx`: hidden flags, drop, small bounce, puff of snow, cloth settling. With reduced motion all stand from the start.
   Check: each line plants its own flags, and the map keeps them afterwards.
6. **Camera.** Add the mountain view to `CameraRig` for `looking` and for a finished Experiencia. During a look, `coveredArea` gets `hasDialog: false`. Taking over the camera ends the look.
   Check: screenshots at the six sizes above, sheet open and closed.
7. **Skipping.** Click, tap, Enter, Space and the right arrow end a look. Escape still opens the map. The page is not blocked for the menu or the sheet.
   Check: skip each of the three looks with each input, and press twice quickly without skipping a line.
8. **Stories.** Each planted flag gets an invisible click target (`raycastFirst`), a hint, a wave and Cima's `Remark` for 6 seconds. `CameraRig` places the bubble and Cima faces the visitor. Leaving the island clears the story.
   Check: all seven, on a phone too. The bubble must not cover the flag that was clicked.
9. **Finish.** Run the full list under "How to check it" in the design, on both backends. Update `CLAUDE.md`. Run a code review of the branch.

## Risks

- **Shadows (task 3)** are the least certain part, so they come early. If neither method looks right, show Sebastian both before going on.
- **The bubble over the flags (task 8):** in the final view Cima is small and low, so the bubble may cover the lower flags. If so, place it to Cima's left, like the cat's remark.
