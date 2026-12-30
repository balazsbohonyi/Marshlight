# Seven ideas for a 3D browser game built on the real map of Carei, Romania

## What the person asked for
An original, fun, engaging and good-looking 3D game that involves the city of Carei and specifically its map. Very realistic look: normal maps, ambient occlusion, volumetric fog, realistic light, subsurface scattering, weight maps. three.js, running in a desktop browser on their laptop. A first playable version gets built tonight by one AI coder.

## Known facts
- GPU: integrated AMD Radeon 780M (Ryzen 7 8840HS, 20 GB shared RAM), 1920x1200 at 60 Hz. Measured in an earlier three.js project of theirs: about 29 ms for one full 1920x804 pass of a scene with a detailed ocean, a ship and a 30-step volumetric cloud layer. So a game needs a reduced internal resolution, short view distance or cheap materials.
- No Blender on the machine. Models and textures are made in code, or come from CC0 libraries.
- Map data in hand (OpenStreetMap): about 5,500 building footprints (only 59 with a height or floor count), the full named street network, castle, castle park, churches, synagogue, town hall, railway station and tracks, lake, cemeteries, silos, water towers. No facade data. The town is flat.
- History, from web sources: Károlyi Castle with a 12-hectare arboretum; a plane tree planted in 1810; a 33 m Romantic-style water tower from 1888 at the park's edge; the huge Ecsed marsh next to the town, drained after 1889 by a society chaired by a Károlyi count; railway from 1871.

## Ideas

**A. The marsh comes back.** One night the drained Ecsed marsh returns: Carei's real streets are black canals under thick fog. You pole a flat-bottomed marsh boat with a lantern from the castle, relighting the town's lamps. Fog is the opponent: volumetric, drawn to dark streets, pushed back by light, and it puts out lamps you leave isolated. The real street network is the board, because lamps only hold when linked back to the water tower. Win by joining the landmarks before your oil runs out; dawn drains the town.

**B. Stork over Carei.** You are a white stork raising a brood on a Carei chimney. Fly the whole town at golden hour, ride thermals that rise from hot roofs and asphalt and sink over the park and lake, hunt frogs, bring twigs, dodge power lines and rivals, and get the chicks strong enough to migrate in August.

**C. Night plough.** A blizzard has buried Carei. You have one old snow plough and until 6 am. Snow is a real deforming surface: you push it, it piles up, and it blocks side streets. Plan a route over the real street network so the ambulance, the baker and the first train get through. Windows light up behind you as each street wakes.

**D. The 1810 plane tree.** You are the oldest tree in the castle park. Grow roots under the real town map, through soil, cellars and pipes, find water, trade with other trees through fungi, and survive seasons, droughts and roadworks. Strategy game with a cutaway underground view.

**E. Dike master, 1889.** You run the drainage of the Ecsed marsh. Real-time water flows over the land around Carei. Dig canals, set sluices, and protect the town from the Crasna's floods while the count, the farmers and the marsh fishermen all want different water levels.

**F. Echo.** You are a bat in the castle attic, almost blind. Each call sends a wave of light across the real rooftops and shows the town for a second. Hunt insects around street lamps, avoid owls, and learn the map by sound before winter.

**G. The last clock.** At midnight every clock in Carei stops and the town freezes: rain hangs in the air, a dog is caught mid-jump. You walk the frozen centre and have a few minutes of stored time to spend, unfreezing single objects to build paths up to the church towers and restart the bells.
