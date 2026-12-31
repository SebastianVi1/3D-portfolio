# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Bun is the package manager and the runtime. Do not use `node`, `npm` or `npx`; use `bun` and `bunx`.

```sh
bun install
bun run dev          # Vite dev server
bun run build        # type check (tsc -b) and production build into dist/
bun run lint         # oxlint on src, scripts and vite.config.ts
bun run preview      # serve dist/
bun run personajes   # rebuild public/models/personajes from the Blender exports
```

There is no test suite. Check visual changes in a browser on both graphics backends: open the site normally for WebGPU, and with `?renderer=webgl` for the WebGL 2 fallback. In development the browser console says which backend is in use.

The build prints `IMPORT_IS_UNDEFINED WebGLRenderer` from React Three Fiber. It is expected and harmless. In development, drei's `Html` logs a "synchronously unmount" error and Fiber logs a `THREE.Clock` deprecation; both are known.

## Conventions

- Commit messages are in English. Do not add Claude attribution to commits or pull requests.
- Site copy is in Spanish and written for recruiters first. Code and comments are in English.
- `--color-construx` (orange) is only for the Construx project.

## Architecture

A single-page portfolio. A 3D world of six islands is the navigation, and each island is a route. The page text is normal HTML over the canvas, so the site stays usable without 3D.

**The URL is the only source of the active page.** `CameraRig` and `Character` read it with `useLocation`. The Zustand store (`src/store/scene.ts`) holds load status, download progress, the hovered island, the island the camera has reached, and how far each dialog has got.

**`src/content/islands.ts` ties everything together**: route path, menu label, camera view and character, plus names of objects inside `archipielago.glb` (`anchor`, `shore`). The route paths are repeated in `src/main.tsx` and must match. The other files in `src/content/` hold the page copy.

**Loading and failure**
- `src/downloadModel.ts` starts downloading the world from the first script, next to the lazily loaded 3D code. It is not a preload tag because Safari would download the file twice.
- `Background.tsx` shows the progress bar, then the canvas once `World` sets `ready` on its second frame. If the renderer, the model or the 3D code fails, the status becomes `failed` and a picture of the map replaces the canvas.
- Characters load after the world, each in its own `Suspense`. A failed character is skipped.

**Each island page is a dialog.** A page passes its sections as `parts` to `Panel`, and `src/content/dialogs.ts` has one spoken line per part, in the same order. The visitor moves on, the line flies to the side sheet (`sheetMotion.ts`) and the part appears there. `useDialog` derives the state for the page, the character and the camera. A finished dialog shows the full sheet until the site is reloaded. Without 3D, or on a page without a dialog, the sheet is complete at once. The home page has a dialog but no sheet: the lighthouse keeper's introduction ends by flying out to the map. "Ver el mapa" and Escape mark it as heard, and picking the Inicio island on the map plays it again.

**The bubble is HTML, but the scene moves it.** `CameraRig` projects the character's head and calls `placeBubble` in `src/bubblePosition.ts`. That module and `useDialog` must not import Three.js, because the page loads them before the 3D code.

**The home page opens with a scene in the sky.** `opening` in the store goes from `name` (clouds form the name and a plane breaks them, far above the islands) to `dive` (the camera flies down to the lighthouse keeper) to `done`. It starts as `done` on other routes and with reduced motion. The times are in `src/three/openingScript.ts`, `cloudName.ts` makes the letters from the site's font and places every ball as a function of time, and `CameraRig` moves the camera. The menu is hidden and `inert` during `name`, and the home card until the introduction ends.

**Layout and camera are coupled.** `src/layout.ts` tells `CameraRig` how much of the screen the sheet and the bubble take, so the island is centred in the free part. Keep it in step with the `side` and `short` variants in `src/index.css` and the panel sizes in `Panel.tsx` and `Home.tsx`.

**A click outside the current island goes back to the map.** `OpenSea.tsx` takes the clicks on the sea and the sky, and `IslandTarget` those on the water around its own island. `useLeaveIsland.ts` tests the click against the model, by the names of the objects that stand on land (`ON_LAND`), so a new object on an island needs its prefix there. Other islands and the things with a click of their own keep it.

**The camera flies to the character, not to the island.** `Character` writes its position to `src/three/spots.ts` and `CameraRig` follows it during the flight. Each `view` in `islands.ts` was chosen so that no palm, tree or nearby island hides the character anywhere on its walk. If you change a `view` or a `path`, check several points of the walk. `aside` in an island moves the view sideways, so Sansón fits next to Sebas.

**The lighthouse switches between day and night.** Only a click on the tower does it, so the page has no button for it. `night` in the store is the switch, and it starts as day on every load. `Lighthouse.tsx` eases the `night` uniform of `src/three/night.ts`, which every world material reads. Only the 3D world changes, not the page. A new unlit material has to go through `createNightMaterial` or `byNight`, or it stays bright at night. The windows, lava, fires and screens that shine are listed in `night.ts` by position and texture colour, so check them if an island changes in Blender.

On an island page the beam stays on that island, and it turns freely on Inicio.

**The bottle on Contacto is an easter egg.** Only a click on it opens the letter, so the page has no other link to it. `letter` in the store goes `closed`, `opening` (`Bottle.tsx` pops the cork and flies the letter to the camera), `open` (`Letter.tsx` unrolls it in a dialog). `letterEntrance` in `layout.ts` is where one hands over to the other. The text is in `src/content/letter.ts`. The cork and the paper are cut out of `isla_contacto` by position in `createWorld.ts`, so check those boxes if the island changes.

**The whale in the sea jumps with a click.** The model only has its tail (`cola_ballena`); `whale.ts` builds the body, bends it (`curveAt`) and places everything as a function of time, and `WhaleJump.tsx` plays it. The path was measured to stay clear of the islands and the paper plane, so check it if they move. The foot and shadow of the tail are painted in the sea texture, and `water.ts` covers them by position (`TAIL`) while the tail is away.

**The balloon takes the visitor for a ride.** Only a click on it, on the map, starts it. `balloon` in the store goes `home`, `boarding` (the camera flies to it), `cloud` (a white cloud in `Home.tsx` hides the change), `riding` (`Balloon.tsx` moves the camera, and a basket made in `balloonRide.ts` replaces the balloon of the model). Meanwhile `CameraRig` lets go of the camera and the menu and the card are hidden. The path was measured to clear the islands and the clouds, so check `rideAt` if something tall changes.

**Sansón, the dog on Sobre mí, dreams.** He is Sebastian's golden retriever, asleep on the island. Once Sebas has finished his dialog, each click on the dog shows a dream and the last one wakes him up. The lines are in `src/content/sanson.ts`, in the order of the things in `createDreams` (`src/three/dreams.ts`), so change both together, and the "Fuera del código" text in `profile.ts` too. `sansonStep` and `sansonActive` in the store hold the state, `Sanson.tsx` animates the dog, and `Remark` in `Bubble.tsx` shows the line over Sebas. `archipielago.glb` still has a giant cat (`gato_dormido`) in that place, and `createWorld.ts` swaps it for `sanson.glb`. The cat's shadow is still painted on the island, so `withoutCatShadow` in `sansonPieces.ts` paints grass over it.

**The flags on Experiencia land with each line of Cima.** `useDialog` calls it `looking`: the bubble waits, `CameraRig` shows the whole mountain (`mountainView`), `Flags.tsx` drops the flags of that line and then sets `climbed` in the store, which brings the camera back. A click or a key only sets `climbed`, in `Panel.tsx`, so the bubble never depends on an animation. A finished dialog keeps the mountain view, and a click on a flag shows its story from `src/content/flags.ts`, which has the same order as `PLACES` in `flagPieces.ts`. The mountain has no flags until then, also on the map. The flags are cut out of `isla_experiencia` by position, and the painted shadows of two of them are taken off the path there too, so check `flagPieces.ts` if the island changes. `mountainView` was measured so that nothing hides a flag on any screen. On phones the story goes under Cima, over the sheet.

**The big screen on Proyectos shows the pictures of `projects.ts`.** `projectScreen.ts` builds it on the base of the robot of the model, whose body `createWorld.ts` removes, and draws each picture with its name on a canvas. `BigScreen.tsx` changes them: with each line of Tuerca it shows the projects of that part (`projectParts`, which also splits the page), and afterwards all of them. A click goes on to the next one, and `Projects.tsx` scrolls the sheet to it (`pickedProject` in the store). The page has its own view (`screenView` in `CameraRig`), and Tuerca's bubble goes beside the screen, or under Tuerca on phones (`beside` in `layout.ts`). The screen folds into its base on Experiencia, because it would hide the mountain. `src/assets/mapa.webp` and `public/social.jpg` are captures of the home page, so take them again if the islands change.

## 3D constraints

- `vite.config.ts` aliases `three` to `three/webgpu`, and the renderer is always `WebGPURenderer`. Import drei by deep path (`@react-three/drei/web/Html`), because its main index breaks with the alias.
- GLSL `ShaderMaterial` does not work. Write shaders in TSL, as in `water.ts` and `Sky.tsx`.
- React stays on 19.3.x, because React Three Fiber 9 requires a version below 19.4.
- The world's lighting is baked and its materials are unlit. Only the glass bottle and the characters react to light, through the environment map in `RoomLight.tsx`.
- `createWorld.ts` animates objects by the prefix of their Blender name (`velero`, `nube`, `gaviota`...). Renaming them in Blender stops the motion without an error.
- Gulls fly in circles set by object name in `gulls.ts`. A new `gaviota*` object needs an entry there, or the world fails to load.
- Every animation needs a still version for `useReducedMotion`.
- Clicks and hover use one invisible cylinder per island (`IslandTarget.tsx`), sized from its foam ring. The `isla_*` meshes have stray vertices, so do not measure those.

## Characters

- The originals are in `src/assets/personajes-3d/`, which is not in git. The site only reads the compressed copies in `public/models/personajes/`, so run `bun run personajes` after changing one.
- `scripts/personajes.ts` also separates the legs from the body, because the models only have the clips `Idle` and `Saludo`. `Character.tsx` animates the walk in code and finds the parts by the end of their names (`pierna_izq`, `pierna_der`, `saludo`).
- With each line of Brasa the volcano throws out the badges of that group in `skills.ts` (`Badges.tsx`, drawn by `burntBadge.ts`). `src/content/skillBadges.ts` has the logo, the colour and the landing spot of each. Brasa's lines name the badges they throw, so change both together. The spots stay clear of Brasa's walk and of the palms, so check them if either changes.
- Each `path` in `islands.ts` is a closed walk measured to stay clear of trees, houses and rocks. Check it again if the island changes.

## Assets and hosting

- `public/models/avioneta.glb` is modelled by `scripts/avioneta.py` (Blender) and compressed by `scripts/avioneta.ts`.
- `public/models/sanson.glb` is modelled by `scripts/sanson.py` and compressed by `scripts/sanson.ts`. The script opens `archipielago_pulido.blend` (not in git) for the lights and the shadows of the island, and bakes them into the vertex colours, so the model has no texture. The moving parts are found by name in `sansonPieces.ts`. The poses he wakes into are in both the script and `Sanson.tsx`, so change them together. `--preview` renders him asleep and awake.
- Blender files, `web/` (the original WebGL viewer that parts of `src/three` were ported from) and the reference render stay out of git. `public/models/archipielago.glb` is a copy of `web/archipielago.glb`.
- The site is on Vercel, which publishes every push to `main` and makes a preview of each pull request. `vercel.json` sends every unknown path to `index.html`, for the router in the browser. `wrangler.jsonc` does the same for Cloudflare Workers, which is not in use.
- `VITE_SITE_URL` in `.env` (committed, not a secret) is the public address. Link previews need it, so change it if the site gets its own domain.
