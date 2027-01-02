# Boat, bells and sky, 2027-01-02

| Request | What was built |
|---|---|
| More realistic curves | The boat has weight. A turn builds up over about half a second, the stern swings out, the hull drifts outwards and turns on a little after the key is let go. Braking with S turns it tighter |
| Longer push with Space | One push carries 18.3 m, before 8.5 m |
| Boat gets stuck | It was not the water level, there is none in the rules. See below |
| Real church bells, louder | Two recorded bells, pitched into one big bell and three village bells. 6 dB louder |
| Real poling and boat sounds | Recordings of oars, rowing boats, creaking ships and sliding wood for the stroke, creaks in hard turns, the pole's knock, scraping, bumps, water at the hull and the wake |
| Night sky without mountains | The old photo had real hills up to 20 degrees high. The new one has only sky, its dark patches are filled, and its stars are made small and soft |
| Clouds move in the wind | They drift across the moon, about three times faster than before |

## Why the boat got stuck

The old boat was a circle with a round stop at every lamp post. Running into a post or bank took its speed, and the next push went into the same spot. Now the hull is long and thin, and whatever touches it turns it, as on a real boat. A push with the bow against something shoves off and swings the bow to the side with more water. Two pushes that lead nowhere make him back out.

Time until the boat is free, with only W held:

| Runs into | Before | After |
|---|---|---|
| Lamp post | 93% never, in the time of the test | 0% never, median 3.0 s |
| Bank | 42% never, median 9.3 s | 2% never, median 1.8 s |

## Measured

Old is commit 80bf643.

- **Speed**: W holds 6.59 m/s, before 6.61. Space every 1.6 s gives 6.38, before 5.25. Space every 2.5 s gives 4.76, before 3.38. Space every 1.1 s gives 7.69, before 7.87.
- **Turn of 90 degrees** from 6 m/s: 1.18 s, before .90 s with no build-up.
- **Price of the weight**: simple steering that looks only at the next corner touches the banks more often, 66 times in 3500 s, before 19. It never stuck.
- **Bots**, 120 nights each: 81 won, before 79. The balance did not move. Moving still costs no oil.
- **Water under the boat**: never less than 1.07 m, before 1.35 m, because the hull may now come closer to a bank. Bow or stern over the edge of a bank .02% of the time, before 8.92%, never inside a wall, also when rammed at 7 m/s.
- **Sound levels**: bell -16 dB, before -22. Background and rain the same, push 1 dB quieter. Highest peak .98, so nothing clips.
- **Stars while the camera turns**, each followed from frame to frame: brightness jumps by 6.8%, before 9.3%, with about half as many stars again. Brightness of the town the same within 1%.
- **Clouds** at 30 frames a second against the same moment drawn afresh: off by .5 to 1.3 of 255, twice that with 16 rows a frame, so now 32 are drawn.
- **Picture**: no broken pixels at night, in rain, on the peat night and at dawn. Flashes in the distance as before (dawn 900, before 903). Frame time the same within the noise of the laptop.

Nobody has listened to the sounds. They were chosen by their description and spectrogram.

## The title picture

The boatman was hard to see on the title screen. The sim does not run there, so its fog stayed as thick as in the first second of a night, and the shade behind the text covered him as well. `stage` in `src/view.ts` now lets the fog settle and puts the boat on the moat west of the castle. `TITLE` holds the place and the camera: the boat sits right of the text, the castle behind it. A night still starts where it did. A GitHub link stands in the bottom left corner while loading and on the title screen.

## Traps found on the way

- **Two cloud pictures of different age show every edge twice** once the clouds move visibly. The sky shifts each picture by its own age times the wind (`uCGo`) before it blends them. Wind carries the whole cloud; only the small old drift in `w` may change its shape, or the blend shows again.
- **Small bright stars flash when the camera turns**, because they fall between the pixels of the screen. The first version of the new sky did. `prick` in `tools/skies.mjs` holds the brightest back and makes all one soft pixel wide. Judge a sky while turning. The flash counter for far things is no use here: a steady dot that crosses one of its blocks counts as a flash.
- **Banks and walls must be the last contact in `drift`.** Otherwise a lamp post can push the boat onto land.
- **The side for shoving off is remembered.** Choosing it again at every push made the boat swing left and right on one spot.
- **A steering bot needs to look ahead** (`brain.ts` counts the turn that is still in the boat), or it weaves.
- **A file name is not a sound.** One recording called wooden creaks was a toy frog. The bells have birds in their tails, so the tails are low-passed.
