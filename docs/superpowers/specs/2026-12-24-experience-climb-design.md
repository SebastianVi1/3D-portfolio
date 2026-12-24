# The climb: flags on the Experiencia island

Status: approved by Sebastian on 2026-12-24, with ICPC and Innovatec added.

## Why

Experiencia is the only island where nothing happens beyond the character talking. The mountain should show Sebastian's path at a glance: Construx at the top, the degree on the way, and awards and courses on the slopes. Every visitor sees it, without having to find a click. Recruiters come first.

## Goals

- Each line of Cima plants its flags, in view of the camera, on desktop and on phones.
- Construx comes first.
- Afterwards the whole mountain is visible beside the text, and each flag tells a one-line story.

## Non-goals

- No avalanche, camp stories or climbing Cima.
- No change to Cima's three lines. The sheet only gains the two contests below.

## Anti-goals

- Making a recruiter wait. Every look can be skipped, and "Ver todo" still shows everything at once.
- A fact that can only be read by clicking a flag.
- An invented achievement.

## What the visitor sees

1. The mountain has no flags until Cima plants them. This includes the map, so the flags on the map are a sign that the visitor has been there.
2. On arrival, the camera flies to a view of the mountain. The summit flag lands with a puff of snow. The camera comes down to Cima and the bubble opens with line 1.
3. "Siguiente" sends the part to the sheet, as it does today. The bubble goes away, the camera looks up, the next flags land, and it returns to Cima for the next line.
4. "Terminar" moves the camera to the final view: the whole mountain and Cima, in the part of the screen that the sheet leaves free.
5. A flag under the pointer shows a hint. A click makes it wave, and Cima says its story in a short bubble that goes away after about 6 seconds. Another click replaces it.

| Line | Flag | Place |
|---|---|---|
| 1 | Construx, large and red | Summit |
| 2 | Degree, purple | Halfway, where it is now |
| 3 | Repentina 2025, Innovatec, ICPC and programming contests, networking certificate, Udemy courses | Lower slopes, one after another |

A look takes about 2 seconds, and about 3 for the five flags of line 3.

## Rules

- **Skipping:** a click, a tap, Enter, Space or the right arrow ends the look. Its flags are planted and the bubble opens. The camera cannot be dragged during a look. Escape still goes to the map.
- **"Ver todo":** plants every flag at once and goes to the final view.
- **Phones:** the story goes under Cima, over the edge of the sheet, because above Cima it would hide the flags.
- **Leaving halfway:** planted flags stay planted. On return, the current line does not repeat its look.
- **Returning after the end:** all flags are planted and the camera flies straight to the final view.
- **"Escuchar otra vez a Cima":** removes the flags and starts again.
- **Reload:** starts again, like every dialog.
- **Reduced motion:** all flags are planted from the start, with no looks, snow or waving. Clicking a flag still shows its story.
- **Without 3D:** nothing changes. The page shows the full text.
- The bubble must always open, even if a look is interrupted.
- Flags are for the pointer only, like the cat. The sheet has the same facts for keyboard and screen reader users.

## Stories

Drafted from the site and the CV only. Sebastian approved them and added ICPC and Innovatec. Each stays under 130 characters.

| Flag | Cima says |
|---|---|
| Construx | Construx ya está en acceso anticipado. Las cuadrillas hasta mandan fotos de avance por WhatsApp. |
| Degree | Empezó la carrera en 2022 y la termina en julio de 2027. ¡Ya casi llega a esa cumbre! |
| Repentina 2025 | En Repentina 2025 representó a su instituto con un sistema que detecta defectos en autopartes. |
| Innovatec | Al Innovatec llevó Calm Mind, su app de bienestar mental hecha con Flutter. |
| ICPC and contests | Participó en el ICPC y en otros concursos de programación competitiva, con Java y con Python. |
| Networking | Esta bandera es de redes: una certificación de 22 horas en el ITSSP. |
| Udemy | Python, Django y Docker. Tres cursos de Udemy, tres herramientas más en la mochila. |

The `awards` list in `src/content/experience.ts` changes too, so no fact depends on a click:

- New: "Innovatec: participé con Calm Mind, mi app de bienestar mental."
- "Concursos de programación competitiva en Java y Python." becomes "ICPC y otros concursos de programación competitiva, en Java y Python."

Hint on every flag: "¿Qué bandera es esta?"

## Constraints found in the project

- The six flags are part of the `isla_experiencia` mesh. Each is two loose pieces, a pole and a cloth, that `detachPiece` can cut out. World positions of the pole bases (x, y, z): summit (7.26, 3.59, -3.32), purple (7.30, 1.70, -2.55), right (8.44, 1.06, -3.73), front (7.37, 0.20, -1.67), left (6.26, 0.42, -4.37), back (8.06, 0.20, -5.13).
- The design needs seven flags and the model has six. The Innovatec flag is a copy of a small one, with a cloth colour of its own.
- The left and back flags are hidden by the mountain. Move them to the slope that faces the camera, clear of the trees.
- Lighting is baked, so the flags' shadows are painted on the mountain. No shadow may show without its flag, and a moved flag must not leave one behind.
- In the current desktop view the summit is about 290 px above the screen (1440 x 810). On a phone (390 x 844) the bubble covers the slopes. The look and the final view need camera positions of their own.
- The balloon and the crane are near the current view. No view may let them, or a tree, cover a flag. The balloon moves, so check it over time.
- `CameraRig` follows the URL and the dialog, and `coveredArea` in `layout.ts` centres the picture. The new views have to work with both.
- New materials go through `createNightMaterial` or `byNight`, so flags and snow darken at night.
- `useDialog` must not import Three.js.
- Cima walks a closed path. The return from a look follows Cima, as the flight does now.

## Approaches

- **A. The camera looks up (chosen by Sebastian).** Shows off the mountain and keeps Construx first. Costs a short wait per line and a new camera move.
- **B. Cima climbs and plants the flags.** The most charming, but needs a measured route up the slope, and a climb would put Construx last.
- **C. The flags land in the sand beside Cima.** The simplest, but no longer a climb, and close to the volcano's badges.

## Calls made while writing this

- The map shows the mountain bare until the visit.
- Leaving halfway does not repeat a look.
- One hint text for all flags, so the story is the surprise.

## Left to the builder

- Exact camera positions, timing curves, the look of the snow and of the waving cloth.
- How to remove the baked shadows.
- Where the state lives and how files are split, following `Cat.tsx`, `Badges.tsx` and `content/cat.ts`.

## How to check it

There is no test suite. Run `bun run build` and `bun run lint`, then check in a browser with WebGPU and with `?renderer=webgl`: desktop, a short window, a phone, reduced motion, night, skipping each look, dragging during a look, leaving halfway and "Escuchar otra vez". Update `CLAUDE.md` with the new behaviour.
