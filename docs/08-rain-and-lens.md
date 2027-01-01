# Rain and lens, 2027-01-01

The owner asked for a list of ways to improve the shower and the picture, and picked twelve of sixteen.

| Request | What was built |
|---|---|
| R1 Grey veils far off, gusts | The fog gets extra density in curtains beyond 12 m, paler than the fog because it catches the light of the whole sky. One gust changes slant and density of everything |
| R2 Splashes on more than water | On hat, shoulders, seats and lily pads, and faintly on the banks. A small picture of the boat from above says how high things are |
| R3 Drips | From eaves and branches, during the shower and for about a minute after it. They make real ripples |
| R4 Rings | Mixed sizes, fainter, some broken, more of them in a gust |
| R5 Streaks | Near ones wide and soft, far ones fine, brighter around the lantern |
| R6 Trickles | Thin running water on wet plaster and windows, close up only |
| R7 Glass | A few of the bigger drops slide by fits and starts and leave a short trail |
| L1 Smooth blur | A pass that takes the grain out, and a join that follows depth edges. The light rims around dark trees are gone |
| L2 Lamps as discs | Round, slightly oval near the edge of the picture |
| L3 Near blur | Things closer than 2.4 m spread softly over what is behind them |
| L4 Focus | Drifts to a landmark near the middle of the view after 1.4 s, if nothing hides it |
| V1 Dashed post, striped pole | See the traps below |

## Kept for another pass

- **V2** Ivy and willow branches dissolve in a dot pattern close to the camera. Still very visible when a branch hangs in front of the camera.
- **V3** Sharpen the picture when it is scaled up.
- **V4** Lightning that lights the town from one direction and throws shadows.
- **V5** Wider, softer halos around lamps in rain.

## Measured

- **Speed.** Old and new in turns, three runs each, still camera beside the castle, `scale=.7` at 1920 x 1200: dry 24.2 to 24.6 ms before (one run of 27.0 left out, everything in it was slower), 24.8 to 25.0 after. In rain 25.4 to 26.6 before, 26.1 to 26.4 after. Most of it is the lens, .7 to 1.0 ms. The chip ran slower that day than in the numbers of docs/07.
- **Flicker.** 50 frames in a row, still camera: mean change 3.6 before and 3.4 after in dry weather, 5.0 and 4.9 in rain, so the same or slightly less. While the camera is still swinging, two dry runs gave 7.3 and 7.4 before, 7.4 and 7.6 after.
- **Focus on a landmark.** Two trips of 330 m with the best bot: the focus moved once, to the castle and back, and did not hunt. It was beyond 30 m for 6% of one trip and never in the other.
- **Start-up.** One of about twenty starts of the new build in the test browser hung before the page answered. All the others started. The cause is not known.
- **Broken pixels.** None, on the hard night, the peat night, at dawn, in rain and with the lens off.

## Traps found on the way

- **A lamp's highlight on thin iron is smaller than a pixel.** It made the lantern post a dashed line. More samples did not help. `src/gfx/skiff.ts` now limits how bright iron gets by the size of a pixel on it. The first limit was too high and looked right only with the boat upright: check this one while the boat leans.
- **Fog is half size, so a thin pole took the fog of what is behind it.** `settle` averages only neighbours at the same distance, and `comp` falls back on the fog of the first 12 m.
- **A veil with the colour of the fog cannot be seen**, however dense it is.
- **Plants fade out near the camera**, so for the near blur use window bars or a wall to test.
- **Moving the boat by hand beside the lawn scatters the smoke horses.** A black blob in such a still is one of them, not a broken pixel.
