# Marshlight

The marsh has come back for Carei. You pole a boat through the flooded streets, relight the lamps, and keep the fog off until dawn.

It is a 3D browser game on the real street map of the centre of Carei, Romania, built with three.js and TypeScript.

## Run it

```
npm install
npm run dev
```

Open the address it prints, in Chrome or Edge. `npm run build` makes a static copy in `dist`.

## Play

- **Space** pushes the pole. Push again when the ring turns amber to go faster. **W** poles for you.
- **A** and **D** steer. Drag the mouse to look around.
- **E** lights a lamp. Lamps stay lit only while a chain of lit streets reaches the water tower.
- **Shift** raises the lantern. Hold it near the fog to drive it off.
- **C** covers the lantern, so ghost boats lose you. Their light turns red when they have seen you. If one catches you it steals oil.
- **Q** snuffs a lamp, which baits the fog. **B** rings the bells of a lit church.
- **H** help, **Tab** map, **P** pause, **M** sound, **G** settings and live rule tuning (loud frights and crows can be turned off there), **F** frame rate.

Link the synagogue, the twin churches and the cathedral, then keep the tower lit until sunrise.

## How it is put together

| Path | What it does |
|---|---|
| `tools/bake.mjs` | Turns the OpenStreetMap extract into canals, lamps, buildings and landmarks (`npm run bake`) |
| `src/sim.ts` | The rules. No rendering, so bots can play it in Node (`npm run bots`) |
| `src/gfx/` | Materials, landmarks, town, plants, boat and the render pipeline |
| `src/omens.ts` | Decides when something frightens you: figures, crows, the thing in the water. Never touches the rules. Ghost boats do, so they live in `src/sim.ts` |
| `src/audio.ts`, `src/wet.ts` | All sound and music, generated at run time. `wet.ts` builds water from single bubbles |
| `src/bank.ts`, `src/bank.worker.ts` | Makes the sound clips on a second thread while the title shows |
| `src/hud.ts` | Interface and map |
| `tools/trees.mjs`, `tools/leaves.mjs` | Grow the trees and pack the leaf sheet into `public/tree/` |
| `tools/statues.mjs`, `tools/boatman.mjs`, `tools/watcher.mjs` | Sculpt Saint Florian, the Soldier, the boatman and the figures into `public/sculpt/` |
| `tools/shot.mjs`, `tools/live.mjs`, `tools/lab.mjs` | Stills, live runs and scripted checks in headless Chrome |

## Credits

Map data © OpenStreetMap contributors (ODbL). Surface textures: Poly Haven (CC0). Leaf photos: ambientCG (CC0). Trees grown with [EZ-Tree](https://github.com/dgreenheck/ez-tree) and thinned with meshoptimizer (both MIT), at build time only.
