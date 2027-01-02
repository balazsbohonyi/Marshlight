# Marshlight: notes for agents

A 3D browser game set in the real streets of Carei, Romania, flooded at night. three.js, TypeScript, Vite, npm. It has to look real, frighten a little, and run on a laptop with an integrated Radeon 780M.

Where to look first:

- `README.md`: how to run it, the controls, and what each file does.
- `STORY.md`: the idea, the story of the night, the history behind it, and which parts are invented. Read it before writing in-game text or adding a creature, omen or landmark.
- `ISA.md`: goal, rules of the game, decisions, and every claim with its evidence. Read it before changing a rule or reopening a decision.
- `docs/04-art-pass.md`: what the real lamp posts, castle, monument and statue look like. Read it before remodelling one of them.
- `docs/05-second-playtest.md`, `docs/06-third-playtest.md`, `docs/07-fourth-round.md`, `docs/08-rain-and-lens.md`, `docs/09-water-and-light.md`, `docs/10-boat-bells-and-sky.md`: what the owner asked for, what was slow, real building sizes, measurements. Read them before work on speed, sound or a landmark.

## Working with the owner

- Change what was asked and leave the rest as it is. He approved the feel of poling. Leave that and the balance of the nights alone unless he asks; propose a change, then wait.
- For a new feature with more than one good shape, bring ideas first and build the ones he picks.
- Commit, push or deploy only when he asks. Commit messages carry no attribution lines and name no AI tool.
- Report only what you checked, and name what you did not. Sound quality, fear and difficulty for people are his to judge: ask him to listen or play.

## The look and the sound he wants

- **True to Carei.** Landmarks keep their real size and shape, taken from the map outline, published sizes and photos. The map can be incomplete: it holds only a third of the Greek Catholic church.
- **Worn, lightly.** Houses are weathered. The castle and the churches are only slightly aged; heavy ageing on the castle was turned down on request.
- **Dark but readable.** Trees, banks and water stand apart at night. Moonlight in the fog is soft, leaves do not glow, the water is on the light side.
- **Calm picture.** Plants do not sparkle and trees do not visibly swap detail. Judge this on moving frames, because a still hides it.
- **Real sounds.** Animals, voices, rain, thunder, bells, the pole, the boat and music instruments are recordings; synthesised ones were rejected as too electronic. Only small splashes, metal and fire are generated.
- **Dry boat, solid walls.** No water shows inside the hull, and neither the hull nor the camera enters a building.

## Rules of the code

**The simulation stands alone.** `src/sim.ts`, `src/solids.ts` and `src/brain.ts` also run in plain Node for the bots.

- They import no three.js and touch no DOM. Imports among them end in `.ts`, and the syntax must be erasable: no enums, no constructor parameter properties.
- Randomness comes from the seeded `rnd()`. Ghost boats use their own stream, `grnd()`, so that changing them does not change the fog's plans.
- The boat is a long hull with weight (`drift` and `touch` in `sim.ts`). Whatever touches it pushes and turns it at that point. Banks and walls stay the last contact in `drift`, or a lamp post can push it onto land.
- Rain, omens, flying ghosts, sound and picture read the simulation and never change it. Anything that can help or harm the player belongs in `sim.ts`.
- Every rule number lives in `T`, with the first-night overrides in `CALM` and the peat fire night in `PEAT`. Two promises are asserted by the bots: moving costs no oil, and every attack is announced.
- A changed rule also changes the help, gauge texts and map in `src/hud.ts`, the hints in `src/main.ts`, plus `README.md` and `ISA.md`.

**The map is generated.** `public/world.json` comes from `data/` through `npm run bake`. Edit `tools/bake.mjs`, bake again, and keep both in the same change. Units are metres, +x is east, +z is south, the castle is near the origin. A heading `a` points along `(sin a, cos a)`.

**A landmark has two shapes.** The model is in `src/gfx/`, the outline that stops the boat is in `src/solids.ts`. Change them together, then run `npm run bake`, because baking bends the canals away from those outlines.

**Style.** Dense code with long lines, and short plain-English comments that give the reason. Match the file you are in; reformatting buries the real change.

## How the realism is made

One idea holds it together: **everything reads the same light and the same weather.** The shared values `U` in `src/gfx/mat.ts` hold the lamps, moon, ambient light, fog and light grid, water level and rain. Walls, plants, water, fog and sky all use them, so a lamp that goes out leaves the wall, the fog and its reflection together. A new material reads `U` too, or it looks pasted in.

**Materials (PBR).**
- Walls, roofs, wood, stone and metal share one patched `MeshStandardMaterial` (`townMaterial`), with 18 scanned surfaces in texture arrays. Each scan has three files: `_d` colour, `_n` normal, `_a` packed as red = ambient occlusion, green = roughness. Colour is loaded as sRGB, the other two as plain data.
- Metalness is set per kind of surface in the shader, and rust and dirt lower it. Polished parts and scratches change roughness as well as colour.
- Two surfaces are blended per point (weight maps) by noise, height above the water and the brightness of the texture, so plaster breaks off along real edges. Streaks, cracks, damp, moss and the tide line go on top.
- Wet means darker and smoother: lower the colour and the roughness together.
- Close up, fine grain and scratches fade in, so nothing looks like plastic. Windows are set back with parallax and wake with the light grid.
- The ground, plants and water have their own cheaper shaders. The boat has its own scans in `public/boat/`. The boatman is a glTF model from Blender (`public/man/`) with standard materials; `src/gfx/boatman.ts` adds rain and a soft edge light from `U`. Leaves let some light through (subsurface scattering).

**Light.** The moon, or the sun at dawn, casts one shadow map that follows the boat. The lantern casts its own shadows. The boat and the man in it have small maps of their own. The nearest lamps come from a fixed pool. Two HDR skies, with the clouds in front, are turned into environment maps that light and reflect in every PBR surface. Occlusion comes twice: baked into the models, and screen-space at two sizes for corners and whole walls.

**Planar reflections** (`render` in `src/gfx/pipeline.ts`, `src/gfx/water.ts`).
- The town is drawn again from a camera mirrored below the water, at half size, and cut off at the water line.
- The water shader bends that picture with its waves and mixes it by viewing angle (Fresnel): see-through blue-green looking down, a mirror at a low angle. Dark reflections further ahead get a faint sheen of the sky, which is what makes a dark canal readable. Reflected things get fog and haze for the full distance the light travels.
- Waves are three drifting layers plus a live simulation around the boat for wake and pole rings. Highlights, foam, algae, rain rings and caustics on walls and bed complete it.
- How clear the water is depends on the real depth of the bed. `water.ts` repeats the formula of `ground()` in `town.ts`, so change them together. The ground shader bends the bed with the waves and adds the net of light (`tCaus`) of every lamp and the moon.

**Volumetric fog and light** (`fog` and `settle` in `src/gfx/pipeline.ts`).
- Each ray takes 15 steps at half resolution, closer together near the camera. Density comes from the simulation's fog grid, height above the water and drifting 3D noise.
- Every step asks the moon's shadow map whether it is lit, which makes the shafts between leaves and roofs. Farther out a height picture of the town answers instead. Every lamp and the lantern also light the fog around them, more when you look towards them.
- The steps are jittered, then blended with earlier frames and scaled up along depth edges. That is what makes so few steps look smooth.

**Atmospheric perspective** (`HAZE` in `src/gfx/mat.ts`). Separate from the fog: with distance, colours lose contrast and saturation and turn blue-grey, warmer at dawn. Bright lamps resist it. Water reflections and far reeds use the same function.

**Lens blur** (focus in `src/view.ts`, five passes in `src/gfx/pipeline.ts`). Everything up to about 28 m stays sharp, and only the distance softens a little. A stronger blur from 15 m on was turned down: the picture looked washed out, and dark canals lost the edges and lights that make them readable. A sharp object must not bleed into the blur behind it. The player can turn it off in G.
- Far: `blur` gathers at half size with a pattern turned per pixel, `tidy` takes the grain out, `lens` joins it to the sharp picture along depth edges. Do not boost bright points there: it turns every glint into a flash.
- Near (closer than 1.5 m): `nmask` finds where there is anything, `nearb` spreads it over what is behind and keeps a second picture of that background.
- `gaze` moves the focus slowly to a landmark that is looked at for 1.4 s. Everything nearer stays sharp.

**Rain** (`src/gfx/rain.ts`). One gust, `uGust`, drives all of it: the slant of the streaks and, through `squall()` in `src/gfx/mat.ts`, the density of streaks, rings, splashes and the grey veils in the fog. Something new that reacts to rain reads `rainAt` times `squall`. Drips go on for about a minute after a shower and make real ripples. `mist` in the pipeline widens the halos of the street lamps in rain.

**Lightning** (`strike` in `src/view.ts`). A flash borrows the moon's light and its shadow maps while it is clearly the stronger of the two, because the number of lights is fixed. `uMoonDir` is therefore the strongest light, not always the moon; the sky and the clouds read `uSkyDir`. `rush` redraws the shadows in the frame the light jumps.

**Sky.** Ray-marched clouds are drawn a few rows per frame into a dome texture and hide the moon and stars properly. The pictures are up to two seconds old, so `uCGo` shifts each along the wind by its own age before they are blended. New noise in `dens` must travel with the wind, or cloud edges show twice. The night photo must have no land in it, and its stars must stay soft, or they flash when the camera turns.

**Final grade.** Glow, slight colour fringing at the edges, vignette, a cool tint in the shadows, ACES tone mapping and fine grain. Everything before it is in linear half-float, so tone or gamma belongs only here. Then `sharp` stretches the picture to the size of the screen, sharpens it a little and adds the grain. It never leaves the range of the neighbouring pixels, so it makes no rims, and at dawn it does almost nothing, because far edges would glitter.

To see what one effect does, switch it in G, or set `view.pipe.on` (`ao`, `fog`, `refl`, `bloom`, `lens`, `air`, `sharp`) from a `lab.mjs` script. The boat keeps moving there. For two stills of exactly the same view, run `tools/shot.mjs` with and without `nofog`, `noao` or `norefl`.

## Rendering traps

- **three.js is pinned to an exact version.** Materials patch its built-in shaders with `.replace('#include <…>')`. If an upgrade renames a chunk, the replace does nothing and gives no error. Check every patched material after an upgrade.
- **Far things flash when a value is wrong for one pixel in one frame.** Two causes so far. Light worked out per vertex is stretched beyond the edge of a triangle smaller than a pixel, so pass it on as `centroid varying`. And polished metal far away glints, so `far_` in the town material makes it dull with distance. Look for negative colours too, not only for broken numbers.
- **One broken number becomes a big black patch**, because the glow spreads it. Guard `pow`, `sqrt`, `normalize` and divisions against negative or zero input where they happen. The filter in the first glow step is only a safety net.
- **The number of lights is fixed** (`NL` in `src/gfx/mat.ts`: a pool of lamps plus the lantern). Changing it at run time recompiles the shaders and freezes the game.
- **Layers:** 0 is drawn everywhere, 1 only in the main view, 2 only in shadows and the reflection. Use 1 for the detailed version and 2 for its light double.
- **Order of a frame:** scene, ambient occlusion, fog, lens blur, then thin plants, smoke, flying ghosts and rain on top, then glow and grading. Whatever is drawn after the fog must add its own fog. The lantern's glow sits in the first metres, so read the separate 12 m fog picture, as the thin plants do.
- **Half-size pictures and thin things.** Fog and occlusion are half size. Read depth at the exact pixel they were made from, and blend only neighbours at the same distance, or a pole takes the fog of the far bank and breaks into stripes.
- **An edge pixel belongs to two places.** Its depth is the near thing, half of its colour may be what is behind. `comp` gives that half the fog of the place behind; without it far bright water makes dashes along the pole.
- **Plants near the camera shrink, they do not fade.** With two samples per pixel any fading is a pattern of dots. All parts of one plant follow one rule, or seed heads float.
- **Nothing thinner than a pixel.** Widen it to a pixel and lower its opacity instead (`uPix`), or it flickers.
- **Texture reads inside a shader branch** need the mip level given by hand. Otherwise the compiler runs the branch for every pixel.
- **Plants are instanced and lit per vertex.** Lighting them per pixel cost more than the rest of the scene.
- **Reflections and shadows update on alternate frames**, so a one-frame check can show an old one. The lantern's shadow map turns with the boat (`holdShadow` and `aimShadow` in `src/gfx/boat.ts`); without that the bow flickers and the shadow's edges crawl over the hull.
- **What moves with the boat is not in the big shadow maps.** The moon's map is redrawn on every fourth frame only, so a moving thing in it jumps. The boat, the man and the dog aboard have two small maps of their own, drawn in every frame (`src/gfx/near.ts`). A third, from above, is drawn only in rain and tells the splashes how high the boat and the man are. Anything the moon lights has to multiply its shadow with `boatMoon` from `BOATSH` in `src/gfx/mat.ts`, or the boat throws no shadow on it. Water and ground read a blurred outline with one sample; twelve samples cost 2 ms.

## Checking a change

There is no unit test suite. Pick the checks that match the change:

| Change | Check |
|---|---|
| Any code | `npm run build` |
| Rules, map or outlines | `npm run bots`, before and after. Eight nights per setting is noisy, so compare more seeds with `BATCH=1`, `BATCH=2` and so on |
| Picture | Stills from `tools/shot.mjs` or `tools/lab.mjs`, looked at by eye, with zero shader or console errors. Then a look in normal Chrome, which has shown faults the stills did not |
| Effects that move | Many frames in a row, read back for broken pixels and flicker, in dry weather and in rain |
| Speed | Old and new in turns, at a fixed resolution (`scale=`), one run at a time. The laptop's clock drifts, so numbers from different days do not compare |
| Keys, start-up, sound loading | The production build (`npm run build`, then `npm run preview`, which only serves the last build) with real key events |

- `node tools/lab.mjs script.mjs outDir "bot=0&seed=5"` opens the real game in headless Chrome. The script's default export receives `{ ev, wait, shot, cdp, dir }`, and in the page `window.__bot.hook` gives `begin`, `sim`, `view` and `hud`. Keep `bot` in the query, because the tool waits for that hook. `bot=0` is the passive player, and it still steers the boat once play begins.
- After setting `lit` on a lamp by hand, call `sim.relink(true)`; otherwise nothing counts as linked.
- Run one GPU job at a time. Bot runs use only the CPU and can run side by side.
- Give the tools an output folder outside the project. `npm run shots` writes to `stills/`, which git does not ignore.
- The Chrome path in the tools is the Windows default.

## Things made by others

- Every new recording, texture, model or package gets a row in `LICENSES.md` with its source link and terms. Prefer CC0. Material with a non-commercial licence stays out.
- Photos of the real buildings, and any photo the owner sends, are for looking at only. They never enter the project.
- Original downloads stay outside the repository. The scripts in `tools/` turn them into the small files in `public/`, so change the script and run it again when a file must change.
- The OpenStreetMap credit stays on the title screen.
