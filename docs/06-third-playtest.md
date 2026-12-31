# Third play test, 2026-12-30

What the owner asked for after the second round, and what was done.

| Request | What changed |
|---|---|
| R1, R4 sounds and screams too electronic | Wolves, dogs, crows, vulture, horses, screams, moans and whispers are now real recordings (all CC0, see `LICENSES.md`) |
| R2 more dogs | A quiet bed of far barking plus single dogs |
| R3 no music heard | There were only sparse low chords. Now a written theme played with sampled instruments, with its own volume in G |
| R5 bow inside buildings | The hull collides with the building outlines (`src/solids.ts`). One canal that ran along a castle tower was bent away from it |
| R6 cathedral, twin churches | Both rebuilt from new references, lightly aged |
| R7 more ghost boats | Four on the first night, five on a hard one (two and three before) |
| R8 stars, comets | Stars between the clouds. A comet lights the ground for four seconds and shows what was standing in the dark |
| R9 castle ageing too strong | Wear turned down |
| R10 flying ghosts | Lemon green ones lead to oil or lost things. Orange ones lead to a ghost boat. Later some green ones lie |
| R11 monument, true sizes | Rebuilt as the stone block composition by Vida Geza at its real size. All landmark sizes checked, table below |
| R12 water tower | Rebuilt from references |
| R13 the stable | It stood there as an ordinary house. Now modelled as the real one, with horses that panic when something is close |
| P1 materials | Roughness, metalness and normals per material, scratches and wear |
| P2 water reflections | They were planar already. Now sharper, calmer water, with the haze in them too |
| P3 distance haze | Contrast and colour fade with distance towards blue grey |
| P4 lens blur | Focus follows the boat. Switch and strength in G |
| P5 HDR skies | One for night, one for dawn. They light the scene as well |

Added from the ideas list: comets that reveal, ghosts that lead or lie, the stable as an alarm, Nerve, Salvage and the boatyard.

## Boat and boatman

The boat is built from single boards: three overlapping planks a side, bare lining, nine ribs, floorboards, benches with knees, decks, posts, rope, keg and crate. Three wood scans: weathered grey under thin, worn tar outside, brown inside, hewn timber for ribs and posts. The rules and the collision outline are untouched. Rail and rubbing strake stand about 3 cm further out than on the old hull; pressed bow first against the castle, the synagogue and the water tower it stops 0.48 to 0.69 m from the wall. The boatman was sculpted again (30,000 triangles, 4 mm detail in face and hands), wears scanned wool, knit, linen and leather, and has real strands of fur on hat, collar, cuffs, hem and beard. His movement is the same.

Cost, old and new measured on the same evening at six spots, two runs each: 20.2 ms before, 21.0 ms after, about as much as two runs of the same version differ. Live run 48 fps with automatic resolution (0.62 of 1920 x 1200). Download grows by 16 MB.

## Oil, black flashes, thin plants, rain

| Report | Cause | What changed |
|---|---|---|
| No oil near a landmark | The rule measured 20 m to one junction, not to the building, and also wanted the castle linked | Measured to the walls. Castle and tower always give oil, every other landmark while it is linked (at first only the synagogue did). The oil gauge says so, the map shows drops |
| Black areas when a ghost flies through the camera | One pixel of the ghost came out as "not a number", and the glow spread it over a third of the screen | The sum can no longer break, and the glow throws broken values away |
| Thin plants sparkle | Blades thinner than a pixel jumped between pixels, and their fog and blur did too | Blades never get thinner than a pixel, they turn transparent instead. Far reeds are drawn after the fog. Leaves tremble less with distance |
| Cattail heads floating as dark blocks (seen in Chrome while checking the row above) | Plants drawn after the fog took an even share of it, but the lantern's glow is all in the first metres | The fog pass also stores the fog of the first 12 m, and the plants read that |
| Rain now and then | New | One drifting shower at a time. Streaks lit by lamps and moon, rings and splashes on the water, soaked walls and ground that dry slowly, thicker clouds, a real recording |

Measured: dry weather costs about as much as before (22.3 to 22.9 ms against 21.9 at six spots), full rain 1 to 2 ms more. That was before the fog pass got its second picture; after it, measured in turns at one spot with the laptop at a lower clock: 29.5 and 31.1 ms, against 34.7 and 41.7 for the version before this round of fixes. Four samples per pixel were tried for the plants and dropped: 2.5 ms for little gain.

## Sizes

Length x width x height in metres. The last column is read from the built geometry: walls about 3 m above the street, and the highest point.

| Building | Real | Source | In the game |
|---|---|---|---|
| Orthodox cathedral | 40.4 x 20.0, 41.5 to the top of the cross | map, [carei.ro](https://carei.ro/obiective/catedrala-ortodoxa) | 38.4 x 19.9 x 41.7 |
| Soldier monument (1964) | 18 x 5 x 12 | [carei.ro](https://carei.ro/obiective/monumentul-ostasului-roman) | 18.2 x 6.2 x 12.6 with its steps |
| Water tower (1888) | 33 high, outline 10.1 x 9.5 | [carei.ro](https://carei.ro/obiective/parcul-dendrologic), map | 10.2 x 9.8 at the foot, 33.0 high |
| Karolyi stable | 114.0 x 15.6 | map | 115.1 x 16.6 with buttresses, 15.2 high (from photos) |
| Synagogue | 31.9 x 19.2 | map | 34.1 x 21.3 with corner shafts, 19.6 high (from a photo) |
| Castle | 64.5 x 49.2 | map | 65.2 x 49.9, 26.5 high (from photos) |
| Orthodox church of the twins | 30.5 x 11.0 | map | 30.6 x 14.0 with side apses, 34.1 high (from photos) |
| Greek Catholic church of the twins | map holds only a 12.5 x 9.0 part | map | 27.1 x 16.7 x 37.5, all judged from photos |
| Ordinary houses | outline | map | outline from the map, height from its floor count, or estimated from the area where it has none |

## Measured
- Hull: driven under power at five angles from every point of every canal, 26,025 poses, bow and stern never inside a building. Camera: 568 poses, none inside a wall, nearest 0.55 m.
- Narrowest canal passage 1.9 m from the centre line to a wall, for a boat 0.66 m to each side.
- Bots, 8 nights each: 2, 0, 7 and 3 wins (hard good, hard average, first night average, first night passive). Before this round's last map change 2, 0, 7 and 4.
- Nerve: ten minutes of sitting covered pays nothing. Following ghost boats on purpose pays 4 to 9 times.
- Frame cost at six fixed spots and fixed resolution: 15.5 to about 19.5 ms. Live self-playing run with automatic resolution: 47.3 to 49.8 fps in two runs, against 48.6 for the version before.
- Sound levels: music alone -24.0 dB, marsh alone -29.0 dB, everything at once peaks at 0.98. On the production build after a real click the music starts within half a second and stays between -21 and -25 dB for the whole minute measured. The new sounds have not been judged by ear yet.
- Every key tested with real key events on the production build. The lens switch survives a reload.
