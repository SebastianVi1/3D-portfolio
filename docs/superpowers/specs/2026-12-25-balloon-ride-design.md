# A ride in the balloon

**Why:** the other surprises tell something or change the world. None changes where the visitor looks from. The ride rewards whoever explores, and shows the whole portfolio from the air.

**Not a goal:** new facts about Sebastian, a link to the ride in the page, or free flight.

## What happens

1. On the map, the pointer over the balloon shows "Subir al globo". A click lights the burner and the camera flies up to it.
2. A white cloud covers the screen for a moment. Behind it the balloon of the model is swapped for a basket around the camera.
3. The balloon rises between the islands and goes once around the archipelago, above the clouds, looking inwards. About a minute.
4. Dragging looks around. The lighthouse, the whale and the islands still take clicks, and an island ends the ride at its page.
5. "Bajar del globo", Escape or the end of the lap return to the map, and the balloon drifts home on its own.

The menu and the card are hidden and inert during the ride. With reduced motion there is no flight: six still views from the basket, one after another.

## Approaches

- **Swap the balloon for a basket made in code (chosen).** The basket of the model is 0.4 units wide, too small and coarse to stand in.
- Follow the balloon from outside. Simple, but it is not a ride.
- Let the visitor steer. More fun for a few, and easy to get lost or fly into a mountain.

## Plan

1. `store/scene.ts`: `balloon`, which goes `home`, `boarding`, `cloud`, `riding`.
2. `three/balloonRide.ts`: the path as a function of time, the basket and the flame. Measure that the path clears the world.
3. `three/Balloon.tsx`: the click, the camera, the drag and the way home. `createWorld.ts` lets it move the balloon.
4. `CameraRig.tsx`: hands over the camera, and flies back to the map afterwards.
5. `Home.tsx`, `App.tsx`: the button, Escape, the cloud, and hiding the card and the menu.
6. Check on WebGL and WebGPU, on a phone size, at night, with reduced motion, leaving midway, and by picking an island.
