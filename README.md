# Marshlight

The marsh has come back for Carei. You pole a boat through the flooded streets, relight the lamps, and keep the fog off until dawn.

It is a 3D browser game on the real street map of the centre of Carei, Romania, built with three.js and TypeScript.

The marsh is real. The huge Ecsed marsh began just north of the town until 1898, when a society led by a count of Carei drained it. In the game the water comes back for one night. The streets are the board, light is the only thing that keeps them a town, and the fog comes for every lamp you light.

[STORY.md](STORY.md) has the whole story: the idea of the game, the tale of the night, the history of the marsh and of Carei, and what is real and what is invented.

## Run it

```
npm install
npm run dev
```

Open the address it prints, in Chrome or Edge. `npm run build` makes a static copy in `dist`.

## Play

- **Space** pushes the pole. Push again when the ring turns amber to go faster. **W** poles for you.
- **A** and **D** steer. The boat is heavy: it takes a moment to start turning, slides outwards and turns on a little. **S** brakes and turns tighter. If the bow runs into something, the next push shoves off. Drag the mouse to look around.
- **E** lights a lamp. Lamps stay lit only while a chain of lit streets reaches the water tower.
- **Shift** raises the lantern. Hold it near the fog to drive it off.
- **C** covers the lantern, so ghost boats lose you. Their light turns red when they have seen you. If one catches you it steals oil. Let one pass close by while you are covered and you earn oil instead.
- Oil comes back by itself within 20 m of the walls of the castle and the water tower, and of every other landmark while it is linked. The drops on the map mark them.
- **T** gives the loach catcher 1 scrap for 20 oil. He sits by his fire at the end of one of the canals, a fish on the map, and has four cans a night.
- Green flying ghosts lead to oil or lost things, orange ones to a ghost boat. Late in the night some green ones lie.
- Fish lost things out of the dark canals. At the end of the night they buy a better lantern, pole or hull. Each one also has something to tell and goes on a shelf that fills over several nights. All of it is kept in this browser.
- A dog is stranded on a floating door in a dark street near the start, a dog's head on the map until he is aboard. Pole up to him and he comes aboard. He growls towards ghost boats and fog you cannot see yet.
- The amber diamond on both maps is the next lamp. On the small one it slides along the edge to show the way.
- **Q** snuffs a lamp, which baits the fog. **B** rings the bells of a lit church.
- **H** help, **Tab** map, **P** pause, **M** sound, **G** settings and live rule tuning (lens blur, sharpening, distance haze, reflections, music volume, loud frights and crows can be changed there), **F** frame rate.

Link the synagogue, the twin churches and the cathedral, then keep the tower lit until sunrise.

There are three nights: the first night, the hard night and the peat fire night. On the last one the bog itself burns under a red sky, and smoke comes instead of fog: more often, faster and later two at a time, but a raised lantern breaks it at once.

## How it is put together

| Path | What it does |
|---|---|
| `tools/bake.mjs` | Turns the OpenStreetMap extract into canals, lamps, buildings and landmarks (`npm run bake`) |
| `src/sim.ts` | The rules. No rendering, so bots can play it in Node (`npm run bots`) |
| `src/solids.ts` | Building outlines the hull cannot enter |
| `src/yard.ts` | The boatyard: scrap, upgrades, the shelf of found things with their lines, and the save |
| `src/gfx/` | Materials, town, plants, boat, sky and the render pipeline |
| `src/gfx/tower.ts`, `cathedral.ts`, `churches.ts`, `monument.ts`, `stable.ts`, `castle.ts` | One file per landmark, sharing `parts.ts` |
| `src/gfx/rain.ts` | Showers that drift over the town in gusts: streaks, splashes on water, banks and the boat, drips from eaves and trees afterwards, and now and then lightning behind the clouds. Water, walls, clouds, fog, sound and the drops on the picture read the same shower. It never touches the rules |
| `src/gfx/wisps.ts`, `src/gfx/comet.ts` | The flying ghosts and the comets |
| `src/gfx/skiff.ts` | The boat, board by board |
| `src/gfx/near.ts` | The small shadow maps of the boat and everyone aboard, drawn in every frame, and in rain a picture of the boat from above, so that drops land on what is there |
| `src/gfx/boatman.ts` | The boatman and his pole, made in Blender (`public/man/`): plays his strokes in step with the pushes, ducks and leans with his hands kept on the pole |
| `src/gfx/dog.ts`, `src/gfx/catcher.ts`, `src/gfx/horses.ts`, `src/gfx/embers.ts` | The dog, the loach catcher in his boat, the smoke horses in front of the stable, and the sparks of the peat fire night |
| `src/omens.ts` | Decides when something frightens you: figures, crows, the thing in the water. Never touches the rules. Ghost boats do, so they live in `src/sim.ts` |
| `src/audio.ts`, `src/wet.ts` | Mixes and places the sound. Animals, voices, music, bells, the pole and the boat are recordings; `wet.ts` builds small splashes from single bubbles at run time |
| `src/bank.ts`, `src/bank.worker.ts` | Loads the clips from `public/snd/` and makes the generated ones on a second thread |
| `tools/sounds.mjs`, `tools/music.mjs`, `tools/dsp.mjs` | Cut the recordings and play the score with sampled instruments into `public/snd/` |
| `tools/skies.mjs` | Packs the two HDR skies into `public/sky/`, fills dark patches of the night and makes its stars small and soft (needs ImageMagick) |
| `src/hud.ts` | Interface and map |
| `tools/trees.mjs`, `tools/leaves.mjs` | Grow the trees and pack the leaf sheet into `public/tree/` |
| `tools/boattex.mjs` | Packs the wood scans into `public/boat/` (needs ImageMagick) |
| `tools/statues.mjs`, `tools/watcher.mjs`, `tools/dog.mjs` | Sculpt Saint Florian, the figures and the dog into `public/sculpt/` |
| `tools/shot.mjs`, `tools/live.mjs`, `tools/lab.mjs` | Stills, live runs and scripted checks in headless Chrome |

## Credits

Every recording, texture, sky and package is listed in [LICENSES.md](LICENSES.md). Map data © OpenStreetMap contributors (ODbL). Surface textures, cloth and the dawn sky: Poly Haven (CC0). Boatman's body: MakeHuman system assets (CC0). Night sky, boat planks and leaf photos: ambientCG (CC0). Trees grown with [EZ-Tree](https://github.com/dgreenheck/ez-tree) and thinned with meshoptimizer (both MIT), at build time only.
