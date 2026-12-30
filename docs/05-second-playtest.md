# Second play test, 2026-12-30

What the owner asked for after playing the art pass, and what was done.

| Request | What changed |
|---|---|
| N1 moonlight in the fog too strong and jagged | Shafts are weaker and softer, and each frame of fog is blended with the ones before. Filmed before and after: `before-after-start.mp4`, `before-after-moon.mp4` |
| N2 leaves glow | Darker leaf colour, less light through the leaf, lower exposure |
| N3 tree detail changes in view | Near and far versions dissolve into each other over a wide band |
| N4 more frights | A director in `src/omens.ts` picks from nine scares, with quiet time between them |
| N5 post-processing | Already there: ambient occlusion, volumetric fog, bloom, tone mapping, grading, grain, vignette. The occlusion is now stronger and works at two sizes, small corners and whole walls |
| N6 buildings primitive and new | Inside-out roofs fixed. Sills, shutters, boarded windows, doors, gutters, rafters, chimneys. Walls have damp, streaks, cracks and fallen plaster. Ivy at the foot of the walls |
| N7 crows | A flock circles, then dives at the boatman. A raised lantern scatters it |
| N8 something in the water | A long back that passes the boat, something that lifts it from below, a wave that comes at you and stops |
| N9 synagogue | Rebuilt from a photo: tall centre bay, crowned shafts, rose window, lancets, corbel frieze |
| N10, N14 ghosts and ghost boats | Black smoke figures. Two ghost boats on the first night, three on a hard one |
| N11 fog patches | Banks of fog lie on the water here and there |
| N12 sounds | Wolves, dogs, vulture, crows, screams, growls. Whispers in five areas until their lamp is linked |
| N13 help | "How to play" on the title screen, H during the game |

## Ghost boats, the rules
They drift through dark streets with a pale light on the bow. On the first night they see the boat's lantern from 30 m, a raised one from 44 m, a covered one from 6 m (34, 50 and 7.5 m on a hard night). The light turns red when they have seen you. Cover the lantern (C) or get to linked lamps. If one reaches you it takes oil: 10 on the first night, 18 on a hard one.

## Measured
- Flicker on film, share of pixels that jump hard between frames: moon stretch 8.66 to 4.27 %, start 6.81 to 5.96 %. Blown-out pixels at the start 8.55 to 1.25 %.
- Tree changes with time frozen, camera moving 25 cm a step: largest jump of a screen block 17 of 255. A deliberate hard switch gives 113.
- Bots, 32 nights each, before and after the ghost boats: defending on a hard night 12 and 11 wins, defending on the first night 29 and 28, passive on the first night 9 and 11. The defending bot covers its lantern early and is almost never seen, so this does not show how hard the ghosts are for a person.
- Speed, live play in headless Chrome, 1920x1200 window drawn at 1267x792, back to back: 53.2 fps before this round, 50.5 after.
- Sound: highest peak 0.98 with several scares at once (a soft clip on the master holds it there). Whispers sit 5.3 dB above the marsh in their areas.
- Scares with nothing forced, one five-minute run: all nine kinds came up, 11 scares, with quiet gaps. With loud frights and crows off, only the quiet kinds came.
- Clicking start at once used to freeze the game for 2.6 s while the sounds were made. They are now made on a second thread (`src/bank.worker.ts`), and about 0.6 s is left.
- Every key tested with real key events on the final production build.

## What made it slow, and what did not
- A texture read that needs derivatives makes the compiler run a branch for every pixel. In the fog this cost 0.6 ms; there the mip level is now given by hand. In the wall shader the same change gained nothing.
- The small house parts cost 1.8 ms while far away and smaller than a pixel. They now sit in their own chunks and dissolve between 58 and 82 m.
- three.js works out every lamp for every wall pixel. Lamps out of reach are now skipped.
- A depth-only first pass gained 0.3 ms net and was left out.
