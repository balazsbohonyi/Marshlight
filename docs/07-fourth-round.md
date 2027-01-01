# Fourth round, 2026-12-31

Six of eight ideas picked by the owner, plus a few requests of his own.

| Request | What was built |
|---|---|
| People in lit streets | Shadows of people behind about a quarter of the lit windows, now and then a moving curtain, a piano, muffled voices or an old radio with a waltz of 1914 close to a wall. All of it goes out with the lamp |
| A dog aboard | A small black dog, a mudi, on a floating front door near the start. On the bow he looks and growls towards a ghost boat or fog you cannot see. No rule knows him |
| Lost things with a story | 24 lines, four for each of the six kinds, and a shelf that fills over several nights. Old saves still load |
| Real frogs, owl and dawn birds | CC0 recordings. No animal is synthesised any more |
| Loach catcher from Berveni | In his boat by a small fire at the end of one canal, a fish on both maps. **T** gives 1 scrap for 20 oil, four times a night |
| Peat fire night | Third button on the title. Red sky, smoke, sparks. Rules in `PEAT` in `src/sim.ts` |
| Canal along the stable | Where the footpath is in the aerial photo and in OpenStreetMap, right at the front wall. The stable is now a landmark: a lamp, oil while linked, and the horn sounds 5 s earlier. It is not needed to win |
| Ghost horses | Three, of black and white smoke, far out on the lawn. They come apart when the boat is nearer than 19 m. After his first look: real horse proportions (1.6 m at the withers, trunk as deep as the legs are long, a full head), flames of smoke rising from the whole body, and only dark smoke on the black ones. He called the movement perfect, so the gait stays as it is |
| Next lamp on the maps | Amber diamond, the same lamp as the mark on the screen. It slides along the rim of the small map when the lamp is farther away |
| Drops on the screen | Up to about nine small lenses in heavy rain |
| Lightning | Behind the clouds, only in rain, 2 to 10 flashes in a 15 minute night, thunder after each |

## Measured

- **Balance.** The bots played the two old nights before and after. Best bot on the hard night 24 of 64 won, then 25. Average bot on the first night 29 of 32, then 31. A passive player on the first night 26 of 64, then 21. All within chance. The bots never trade with the loach catcher, so his oil is not in these numbers.
- **Peat fire night.** Best bot 25 of 32, average bot 25 of 32, passive bot 0 of 16. So it is easier than the hard night if you defend and hopeless if you do not. Tuned with bots, not people.
- **Broken pixels.** 600 whole frames read back, dry, in rain and on the peat night: no NaN and no infinity. A few pixels are slightly below zero, as often as in the version before.
- **Speed.** Old and new in turns at a fixed resolution, in front of the stable, in a lit street and in heavy rain: the same within the noise, 13 to 17 ms on the graphics chip. Flicker with a still camera in the lit street is the same too, and the new canal is as calm as the street.

## Traps found on the way

- **The moon's shadow map is blind for the first 20 cm in front of a wall.** On the new canal, moonlight showed as a white strip on the water in the shadow of the stable. A second wall inside the building, never seen, throws the shadow instead (`lower` in `src/gfx/stable.ts`).
- **The save is off with `?bot`.** Test the boatyard and the shelf on the page without it.

- **Work that is the same for the whole frame does not belong in the pixel shader.** The drops on the glass were first placed again for every pixel and cost about 1 ms in rain. `glass()` in `src/gfx/pipeline.ts` now places them once per frame.
- **The chase camera hides what is behind or beside the boatman.** The dog first sat amidships and could not be seen, so he sits on the bow deck.
- **A second seated man cannot wear the hair cards.** The beard is part of them, and it stood out in front of his bent head.
