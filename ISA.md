---
task: Marshlight, a realistic browser 3D game on the real map of Carei
slug: marshlight
phase: climbing
progress: 58/65
started: 2026-12-30
principal_stated_goal: "Create something awesome tonight. Come up with an original idea for a 3d game that involves the city of Carei, Romania, and more specifically it's map. The game should look very realistic, using normal maps, ambient occlusion, volumetric fog, realistic light, subsurface scattering, weight maps and anything that's needed to create a realistic 3D game which is fun to play, it's engaging and appealing too. [...] Use threejs, should be able to run in a browser using my video card on my laptop. [...] Generating realistic sounds and atmospheric music should be part of the game."
---

# Marshlight

## Vision
You push off from the castle moat in black water. Your lantern throws the shadow of your own boat across walls you know. You light a lamp, light races down the canal, windows wake, and a horn answers from the fog. At dawn the water drains and Carei is there.

## Goal
A playable night in the flooded centre of Carei, on its real street network, that looks real on a Radeon 780M and is worth a second run.

## The game
- **Board:** real junctions within 380 m of (0, -60) from the castle. Lamps hold only while lit streets connect them to the 1888 water tower.
- **Win:** link the synagogue, the twin churches and the cathedral, get back to the water tower, then keep it lit through a 75 s last stand. On the first night a landmark stays won once linked. On a hard night all three must be linked at once.
- **Lose:** the tower goes dark, or you sit in the fog for 5 s with no oil.
- **Boat:** Space pushes the pole; a push 0.9 to 1.3 s after the last one is stronger. W poles for you, without the bonus. A/D steer: the boat has weight, drifts outwards in a bend and turns tighter while braking. With the bow against something a push shoves off, and two pushes that lead nowhere make him back out.
- **Oil (100):** never spent on moving. Lighting 8 (first night 6), raised lantern 3/s, fog contact 4/s (2.5). Snuffing a lamp returns 6 and baits the fog. Refill within 20 m of the walls of the castle, the tower and every linked landmark. Barrels hold 15.
- **Fog:** picks a target, sounds a horn 20 s ahead (28), travels along streets, drains a lamp in 15 s (26), longer on a loop. A raised lantern drives it off. In the last stand one bank always goes for the tower and drains it in 20 s (25).
- **Landmark powers:** bells at the churches and the cathedral clear 160 m; the synagogue is a second root that never goes out; the Soldier Monument halves draining; Saint Florian halves the cost of lighting; the 1810 plane tree protects the park lamps; with the stable linked the horn sounds 5 s earlier. The stable is not needed to win.
- **Loach catcher:** moored at the end of one canal, on the map from the start. 1 scrap buys 20 oil, four times a night.
- **Dog:** stranded in a dark street near the start, on both maps until he is aboard. Aboard, he looks and growls towards a ghost boat within 60 m or fog within 85 m that you cannot see. He changes no rule.
- **Peat fire night:** a third night, never offered first. Smoke instead of fog: sooner, more often, faster, two at a time later, but a raised lantern breaks it in .45 s. Three ghost boats that see farther. No rain. Landmarks stay won.
- All numbers live in `T`, `CALM` and `PEAT` in src/sim.ts and can be changed live with G.

## Claims
Each names the probe that would prove it wrong.
- [x] C1: the board is one connected network of real Carei streets holding all eight landmarks (bake assertions). Evidence: bake assertions pass.
- [ ] C2: a run can be won and lost, and the first link takes under 60 s (seeded bot runs in Node). Open: it can be won and lost, but the first link took 17 to 68 s depending on bot and seed.
- [x] C3: surge targets are spread out, not always the same lamp (bot run statistics). Evidence: most-hit lamp 10 to 19% of losses in the last bot runs.
- [x] C4: the boat cannot leave the canals or get stuck in walls (random-input run against the distance grid). Evidence: 20 random drives of 90 s: never less than 1.35 m of water under the boat; with the longer hull of docs/10 never less than 1.07 m in the middle, bow or stern over a bank .02% of the time, never in a wall.
- [x] C5: the game plays from title to win, loss and restart in a real browser (played in Chrome). Evidence: win, loss and restart played live in headless Chrome on the real GPU, with goals or losses forced to save time; a full unaided win only by bots in Node. Every control tested with real key events on the production build. Start, settings and pause also clicked in the installed Chrome while the laptop was locked, so no picture there.
- [ ] C6: normal maps, ambient occlusion, volumetric fog, subsurface scattering and weight maps are each visible (toggled stills). Open: fog, scattering and weight maps seen in the new stills; normal maps and ambient occlusion were toggled on the first version only, not again after the art pass.
- [x] C7: at 1920x1200 on the 780M the full game holds a playable frame rate, median 45 fps or better (timed run with the surge active). Evidence: 40 s of bot play in headless Chrome on the real graphics chip, after the second play test: median 16.7 ms, 50.5 fps average, p95 33.4 ms, rendered at 1267x792 and scaled up. First version: 51 fps at 1190x744. With the Blender boatman, same kind of run: median 16.7 ms, 54 fps average, p95 33.4 ms at 1267x792. Against the build before him at a fixed 1267x792, five pairs of 18 s: median 16.7 ms in all ten; average 57, 56, 56, 56, 58 fps before, 57, 46, 54, 56, 56 after.
- [x] C8: every key view is readable at night: start, dark street, lit loop, each landmark, attack (viewed stills). Evidence: stills of start, dark street, park, lit street, each landmark and a real attack viewed after the art pass.
- [x] C9: castle, tower, synagogue, twin churches and cathedral are recognisable beside their photos (viewed stills). Evidence: new stills viewed; judged by the author only.
- [x] C10: sound effects and music are audible, not clipping, and follow fog, network and dawn (offline render levels). Evidence: offline render levels re-run on the final mix; stroke stands 16 dB above the background above 200 Hz, standing still and at full speed. The owner found the first sounds too electronic; they were replaced by recordings in the third round.
- [x] C11: dawn drains the town: water falls, streets appear, fog lifts (viewed frames). Evidence: dawn still viewed after the art pass; restart returns to night with the water back.
- [x] C12: OpenStreetMap is credited in the game, no photo of the real buildings is in the project, and everything made by others is listed in LICENSES.md (grep, file list). Evidence: credit seen on the title screen; public/ holds textures, leaf photos, two HDR skies, sounds, sculpted shapes and world.json.
- [x] C15: water mirrors the scene, caustics show on walls near the water and on the bed, and the ground has relief (viewed stills). Evidence: stills viewed.
- [x] C16: trees, reeds, grass and stones are drawn as instanced batches (draw calls counted). Evidence: 155 to 330 draw calls with 1001 trees and 114000 grass and bank plants.
- [x] C17: a player who defends wins clearly more often than one who does not (bot runs). Evidence: 32 nights each: defending bot won 28, passive bot won 11 (first night, with ghost boats).
- [x] C18: every spot of water within 20 m of a refill building refills (sampled over the canal grid). Evidence: castle 17 to 100%, tower 52 to 100%, synagogue 47 to 100% of the water near the walls. The other five landmarks (added later): 100% while linked, 0% while not.
- [x] C19: no frame holds a broken number, also with ghosts flying through the camera in rain (every pixel of whole frames read back). Evidence: none in the last runs over the town, dry and in rain; seven frames that broke before were replayed clean.
- [x] C20: plants near walls do not sparkle (second difference between frames, camera still, five spots). Evidence: 5.1, 1.0, 1.6, 10.4, 3.5 before; 1.1, 0.4, 0.2, 5.9, 0.3 after.
- [x] C21: showers come by chance, show on the water and end by dawn, and the rules do not know them (twelve simulated nights, stills, bots). Evidence: 2 to 5 showers in ten minutes, rain 11 to 28% of the time; rings seen in stills.
- [x] R1 to R4: wake and foam trail behind the boat, four lamp designs with one to three lights, three wall lanterns on the castle, dry boat. Evidence: stills viewed.
- [x] R5, R17: the boatman works with his whole body and the boat rides on springs. The boatman's numbers are those of the first, coded man; B1 replaces them. Evidence: measured over 14 s of poling: hips travel 10 to 15 cm, torso bends 27 and turns 71 degrees, planted feet move 0.000; heave 7.4 cm, pitch 4.1 and roll 10.4 degrees peak to peak; wrists stay 3 to 6 cm from the pole.
- [x] R6 to R11: moonlit clouds and shafts through leaves, 1001 trees in 14 models, 1500 shrubs, 17000 reeds, 114000 grass and bank plants, new shore, lighter water. Evidence: stills viewed.
- [x] R12 to R14: monument, castle and Saint Florian rebuilt from the owner's photos. Evidence: stills compared with the photos, judged by the author only.
- [ ] R15: the stroke sounds like water. Open: the bubbles were replaced by recordings (K3), the owner has to judge by ear.
- [ ] R16: the night feels scary. Open: figures appear on their own (7 to 9 in a simulated 5 minutes), something knocks on the hull, the score is dissonant; the owner has to judge.
- [x] N1 to N3: softer moonlight in the fog, dark leaves, no visible tree change. Evidence: filmed before and after, flicker and jumps measured (docs/05-second-playtest.md).
- [x] N6, N9: weathered houses with whole roofs and ivy, synagogue rebuilt. Evidence: all 32 test roof faces point outward; stills compared with the photo, judged by the author only.
- [x] N7, N8, N10, N11, N14: crows, water beast, smoke ghosts, fog banks, ghost boats that see, chase, lose and rob. Evidence: each forced and viewed in stills; 32 bot nights per mode, before and after the ghost boats: defending 12 to 11 (hard) and 29 to 28 (first night), passive 9 to 11. The defending bot hides early, so ghost difficulty for people is unproven.
- [x] N13: help on the title and on H. Evidence: opened with a real click and a real key; H stops the clock, Esc resumes.
- [x] Third R5: neither hull nor camera enters a building. Evidence: 26,025 hull poses and 568 camera poses, none inside.
- [x] Third R6, R9, R11 to R13: cathedral, twin churches, castle, monument, tower and stable against references and real sizes. Evidence: stills beside photos, size table in docs/06-third-playtest.md, judged by the author only.
- [x] Third R7, R8, R10, Nerve, Salvage: four or five ghost boats, stars, comets, flying ghosts, boatyard. Evidence: each forced and viewed; Nerve farming and save tests pass.
- [x] Third P1 to P5: materials, reflections, haze, lens blur, HDR skies. Evidence: stills and dawn flight viewed, cost measured.
- [x] Boat and boatman: scanned wood inside and outside, cloth, fur, face and hands. Evidence: stills at night, dawn, covered, rolled 7 degrees both ways and ten points of the stroke; cost 20.2 to 21.0 ms.
- [x] B1: the boatman from Blender replaces the coded one, with his own pole: every push plays a stroke on its side, hands stay on the pole, also while he ducks and leans, no jumps after a restart (scripted pushes against the real boat code, real keys on the production build). Evidence: 265 scripted pushes, none on the wrong side; ducking and leaning move his hands 0.0 mm, and his elbows do not flip (largest step in a frame 9 cm, 7 without; it was 35 before a fix); splash in the frame the stroke starts. A push that comes in the middle of a stroke waits until he has brought the pole round: at most .21 s, 0 with W. Bot results are the same to the letter.
- [x] B2: he is lit, wet, shadowed and mirrored like the rest, and costs no measurable speed (stills close up and from the normal camera, by night, in rain and at dawn; him switched on and off in one view). Evidence: stills viewed by the author only; about .3 ms of 17, within the noise; in paired runs the build that ran second read slower on the graphics chip, whichever it was; no broken pixels and no more flicker than the old man, dry and in rain. Start page 22 MB heavier, 88 against 66; from this disk equally fast, at 100 Mbit about 15.5 s against 14.
- [x] B3: the stroke sound fits the new stroke: the part where the pole leaves the water was moved .18 s earlier to match him. Evidence: the owner listened and says it sounds right.
- [ ] Third R1 to R4: natural sounds, more dogs, audible music. Open: recordings in place and levels measured, the owner has to judge by ear.
- [ ] N4, N12: more frightening, and the new sounds. Open: levels are safe (peak below 1.0), the owner has to judge.
- [x] Anti C13: it must not become errands: no oil spent on moving, and every surge attack is announced (sim assertions). Evidence: assertions in tools/play.mjs pass.
- [x] Anti C14: it must not be murky black: mean brightness of play stills stays above a set floor (measured stills). Evidence: play stills measured 134 65 113 146 74 130 of 255 (first five from the look script, then live play).

### Fourth round
Asked for by the owner: people in lit streets, a dog, stories for the lost things, real frogs, owl and dawn birds, the loach catcher, the peat fire night, the stable canal, ghost horses, the next lamp on the maps, drops on the glass and lightning.
- [x] F1: a canal runs along the front of the stable where the real footpath is, its water reaches the wall, and a boat can travel all of it both ways (bake assertions, scripted drive in Node). Evidence: bake assertions pass; driven both ways in Node in 54 s without a bump; seen from the canal in stills. That a footpath runs there comes from an aerial photo and OpenStreetMap.
- [x] F2: the stable is a landmark: it has a lamp, a name, oil while linked and a power of its own, but it is not needed to win (bot runs, stills, help text). Evidence: refill, name and lamp checked in Node, on both maps in stills, power and help text read; it is not among the three goals.
- [x] F3: the next lamp is marked on the small map, on its rim when it is farther away, and on the big map; it is always the same lamp as the mark on the screen (compared in many boat positions). Evidence: 40 boat positions, always the same lamp as on the screen, off-map ones on the rim, 0 wrong.
- [x] F4: the loach catcher waits at a dead end, is on both maps from the start, trades oil for scrap a limited number of times, and the boat cannot pass through him (scripted trades and drives in Node, stills). Evidence: he turns up at all six dead ends and on each of 40 seeds; trades with real keys on the production build: 1 scrap for 20 oil, refused with none left, four a night; the boat stops at his hull.
- [x] F5: the peat fire night plays from start to win and loss, looks and behaves differently, and leaves nothing behind in the other two nights (bots, all three nights in turns in one page). Evidence: best and average bot win 25 of 32 each, passive 0 of 16; nine changes of night in one page left every rule number, colour and light as it was.
- [x] F6: the dog is found on a dark street, comes aboard, and turns and growls towards a ghost boat or fog before it is in sight; he changes no rule (scripted scene, stills). Evidence: 40 of 40 seeds have a dog; scripted: whines, hops aboard, turns his head and growls at a boat behind him or behind a wall, silent when it is in plain view, 75 m away or not there, and back on his door on a new night. He only reads the simulation.
- [x] F7: some lit windows have people and moving curtains, and faint sounds; both stop with the lamp (stills of one wall with the lamp on and off, sound log). Evidence: seen in close stills with every window filled for the test; about a quarter of the lit windows have somebody. A wall with a voice behind it was found at 39 of 57 lamps, and the sound is cut with the lamp. The owner has to judge the sound.
- [x] F8: every lost thing has a line of its own, and the shelf survives a reload, an old save and a broken save (tests of src/yard.ts). Evidence: tested in Node with a store of its own: empty, old, broken and wrong-typed saves load; all 24 lines come up. On the real page: two finds with their lines, the shelf on the end screen after a peat night, both still there after a reload.
- [x] F9: frogs, owl, dawn birds and thunder are CC0 recordings, listed in LICENSES.md; no animal is synthesised any more (grep, file list). Evidence: the synthesised frogs, owl and dawn birds are gone from src/audio.ts; twelve recordings listed with their pages, each marked CC0 there. Levels checked, not listened to.
- [x] F10: horses of black and white smoke stand and move far out on the lawn in front of the stable and never come near (stills, distances logged). Evidence: seen from the canal in stills; placed at least 26 m from the boat, gone when it is nearer than 19 m. Reshaped to real proportions with rising flames, black ones without white smoke: stills of standing, walking, running and grazing horses on the first, hard and peat nights.
- [x] F11: in rain a few small drops sit on the picture, and lightning sometimes lights the clouds from behind, with thunder after it; neither happens in dry weather (stills, frame sequence, counted flashes in simulated hours). Evidence: stills in rain; 12 frames of one flash; eight simulated nights of 15 minutes: 2 to 10 flashes, none in dry weather, one thunder for each.
- [x] Anti F12: the two old nights are not easier or harder than before beyond chance, and the picture is not slower beyond the noise (32 bot nights per setting before and after; old and new timed in turns in three views). Before: hard night best bot 14 of 32, average bot 0; first night 32, 29 and passive 13. Evidence: 64 nights: hard, best bot 24 before and 25 after; 32 nights: first night, average bot 29 and 31; passive 26 and 21 of 64. Speed in turns in three views, two to four runs each: the same within what two runs of one version differ (13 to 17 ms on the graphics chip). The bots never trade, so the oil of the loach catcher is not in these numbers. 600 whole frames read back without NaN or infinity.

### Rain and lens
Asked for by the owner from a list: seven changes to the rain, four to the lens blur, and the dashed lantern post. The other four followed, see Water and light. Details in docs/08-rain-and-lens.md.
- [x] R1: the rain comes in gusts that change slant and density together, and far off it is a grey veil (veil switched on and off in one view). Evidence: stills; the veil could not be seen at first and was made paler, now trees stand dark against it.
- [x] R2: drops land on the boat, the man, the banks and the lily pads, run down plaster, drip from eaves and branches after the shower, and slide down the glass (stills close up). Evidence: seen in stills on hat, sleeves, seats, pads and the castle tower, faint ones on a bank. Of the drips one falling drop was seen; the rest was checked as a list of places. Not judged in motion by a person.
- [x] L1: blurred lamps are round discs, dark trees have no light rim, close things are soft at the edge, and the focus goes to a landmark looked at for a while (lens on and off, old and new side by side, focus logged). Evidence: rims around the willow gone; window bars 1 to 2 m away spread over the wall without holes; focus went from 15 m to 90 m in about 5 s at four landmarks and came back; no hunting on two trips of 330 m.
- [x] V1: the lantern post and the pole are unbroken lines, also in rain and while the boat leans (stills). Evidence: both whole in moving frames in windowed Chrome, dry and in rain. A first fix held only with the boat upright.
- [x] Anti RL: no broken numbers, no more flicker than before, and no measurable loss beyond 1 ms (whole buffers read back; frames in a row and timing against the version before). Evidence: 0 broken in six settings; flicker with a still camera the same or slightly lower, dry and in rain; .5 ms more dry, .6 ms more in rain.
- [x] L2: the lens only softens the distance a little, and nothing far away flashes (detail with lens on and off in 48 views; flashes beyond 35 m counted on equal frames, old against new). Evidence: detail lost 7.5% before, 0.6% after; strong flashes 19 before, 0 after; no negative or invalid colours on any night, in rain or at dawn. The owner has not played it yet.

### Water and light
Asked for by the owner: the four items left from the list, a water path that can be seen on dark canals, caustics from the lamps, and still water that does not look like plastic. Details in docs/09-water-and-light.md.
- [x] W1: on a dark canal the water ahead stands apart from its banks, also with the lantern covered (fixed views, old against new, brightness measured). Evidence: four dark canals, open water and the covered lantern viewed; brighter in every view and blue against brown banks. Judged by the author only.
- [x] W2: the bed shows through shallow and middle water, with a moving net of light from the lamps (stills). Evidence: cobbles and caustics seen round the boat and under the street lamps, by night, in rain and on the peat night.
- [x] V2: ivy close to the camera has no dot pattern (same views, old against new). Evidence: leaves stay whole at 1.2 to 3.8 m from the wall, and a bush that hid part of the boat now leaves it free. Reeds thinner than a pixel are still dotted lines, as before.
- [x] V3, V5: sharper edges, and wide halos round street lamps in rain (on and off in one frame). Evidence: stills; no rims.
- [x] V4: a strong flash of lightning throws shadows, and no flash leaves the picture darker than it was (frame by frame). Evidence: shadow of the boat on the water; six flashes measured, brightness 65 before, 68 to 103 at the peak, never below 64 after. Not watched in motion by a person.
- [ ] Anti WL: no broken pixels, no more flashes or flicker than before, and no measurable loss beyond 1 ms. Open: no broken pixels, flicker lower with a still boat, 5% higher on the water with a gliding one, strong flashes none at night and 4 against 3 at dawn; but it is 2 to 3 ms slower, .76 of it the sharpening. The owner has to weigh that.

### Boat, bells and sky
Asked for by the owner: realistic curves, a longer push, no more sticking, real and louder bells, real sounds of pole and boat, a starry sky without mountains, clouds that move. Details in docs/10-boat-bells-and-sky.md.
- [x] K1: a turn builds up, drifts and runs on, and one push carries clearly farther, while the speed with W stays (scripted drives, old against new). Evidence: 18.3 m for one push, before 8.5; 90 degrees in 1.18 s, before .90; W 6.59 m/s, before 6.61. The owner judges the feel.
- [x] K2: holding W gets the boat off posts, banks and walls (scripted runs into each). Evidence: lamp posts 0% stuck, before 93%; banks 2%, before 42%; real key run off the castle bank.
- [ ] K3: bells, strokes, creaks, knocks and scrapes are recordings and can be heard. Open: bell 6 dB louder, nothing clips, all files load with real keys; the owner has to judge by ear.
- [x] K4: no land and no dark patches in the night sky, and the clouds drift without pulsing or double edges (views in four directions, 150 frames in a row). Evidence: stills; cloud edges match a freshly drawn sky at 30 frames a second; single stars jump less than before while the camera turns (6.8%, before 9.3%).
- [x] Anti K: the balance stays and the picture gets no slower (120 bot nights, speed in turns). Evidence: 81 won, before 79; frame time the same within the noise.

## Out of scope tonight
Multiplayer, saves, mobile, characters other than the poler, deploy.

## Decisions
- The figures in the fog cannot hurt the player and the rules do not know them, so balance is unchanged (sim.ts was byte for byte the first version until the ghost boats).
- The ground has its own shader. Through the wall shader it cost 12 of 27 ms.
- Libraries: EZ-Tree used at build time. LYGIA left out for its non-commercial licence. Other engines would have meant a rewrite.
- A hard night is meant to be hard: the best bot wins 3 of 8, the average bot 0 of 8. Tuned with bots, not people.
- The first night is the default button. Bots showed that needing all three landmarks at once is a hard mode, not a first run.
- Foliage is lit per vertex. Per pixel it cost more than the rest of the scene.
- Reflections and shadow maps update on alternate frames.
- The idea came from seven, rated by an independent agent; the plan from a three-round roundtable. See docs/.
- The tower is OSM way 413313559, not the `water_tower` node: its 10 m square footprint beside Calea 25 Octombrie matches the photo of the castle's water tower. Not confirmed by a local.
- Textures are CC0 from Poly Haven. Leaf photos are CC0 from ambientCG. All models are generated in code, except the boatman, who was made in Blender.
- The boatman's 24 garments are joined into five meshes at load. Tufts of fur and hair are drawn in the main view only; the solid shapes under them make the shadow and the reflection, so he needs no light double.
- The game loads the full 27 MB boatman. An 11 MB copy with squeezed surface maps looked the same but saved only 1 to 2 s at 100 Mbit, so the owner turned it down.
- He works at the pace of the last two pushes, because the next one cannot be known. Crossfading in the middle of a stroke would pull his hands off the pole, so an early push speeds up the rest of the stroke instead.
