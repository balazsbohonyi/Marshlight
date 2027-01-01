# Water and light, 2027-01-01

The four items left over from docs/08, and the water: on dark canals the way ahead could not be seen, and still water looked like plastic.

| Request | What was built |
|---|---|
| Water, colour | Lighter and bluer. Dark reflections far ahead get a faint sheen of the sky, so the canal stands out from its banks, also with the lantern covered |
| Water, see-through | It was 94% opaque one metre from the bank, over a cobbled bed nobody could see. Now the depth of the bed decides, and red light is lost first, so deep water turns blue-green. The bed bends with the waves |
| Water, caustics | Every lamp and the moon throw a slow net of light on the bed: two drifting pictures, made by sending rays through a wave (`causticTile`) |
| V2 Fading ivy | Nearer than about 5 m each spray draws back into its own stem, at its own distance, and is gone 2 to 4 m from the camera, so a bush no longer hides the boat. Reeds and stems grow thin instead. No dots from fading |
| V3 Sharpness | The last step stretches the picture to the screen itself, with a little sharpening. Switch: sharpening, in G. The choice is not remembered |
| V4 Lightning | A strong flash borrows the moon's light and shadow maps, so walls, trees and the boat throw shadows away from it. A weak one only brightens the air and the clouds, as before |
| V5 Wet air | Street lamps get a wide soft halo while it rains. The boat's lantern does not, because its glow stands in the way of the view |

## Measured

Old is commit e584c5f. Both builds on the same frames.

- **Brightness of the water ahead** (0 to 255): 89 to 98 and 88.5 to 92.5 on two dark canals, 100 to 105 on open water, 43.8 to 47.5 with the lantern covered. The banks hardly changed. Colour does more here than brightness.
- **Broken pixels**: none on the hard and the peat night, dry and in rain, and at dawn.
- **Flashes beyond 35 m**: none strong at night before or after, small ones 24 before and 21 after. At dawn 973 small ones before and 890 after, strong ones 3 before and 4 after, out of five views of 46 frames. Full sharpening gave 1077 at dawn, so there it is turned down to a fifth.
- **Flicker**, three places. Still boat, dry: .9 before, .75 after. In rain 2.4 before and after, with 15% more blocks that change a lot. Gliding boat, dry: lower half 1.66 before and 1.75 after, upper half the same.
- **Lightning**, mean brightness in six flashes: 65 before, 68 to 103 at the peak, never below 64 afterwards.
- **Speed**, in turns, `scale=.7` at 1920 x 1200: 26.6 and 28.4 ms before, 29.9 and 29.9 after when dry; 29.5 and 27.7 before, 32.6 and 31.0 after in rain. So 2 to 3 ms slower. Sharpening is .76 of it. The laptop was running slowly, and steps that did not change also drifted by up to .3 ms.

## Traps found on the way

- **An edge pixel belongs to two places.** Half of it can show far water while its depth says pole. It got the fog of the pole, and the unfogged water lit up as a row of bright dashes. `comp` now works out the share and gives it the fog of the place behind. Look for this whenever something far gets brighter.
- **The shine of wet stone does not belong under water.** With it the bed looked like glazed paving and hid the caustics.
- **A seed head floats when its stalk goes first.** All parts of a plant must fade by one rule.
- **The sky must not read `uMoonDir`**, because a flash turns it. It reads `uSkyDir`, which has to be right before `env()` runs, or the light of the sky is baked from the wrong side for the whole session.
- **Lightning can make the picture darker.** It took the moon away and came from behind trees: 65 fell to 50. So it takes over only while it is clearly stronger than the moon.
- **The canvas is now as large as the screen**, larger than the picture the game draws. Scripts that compare frames should shrink it to `pipe.w` by `pipe.h` first, or the numbers do not compare.
