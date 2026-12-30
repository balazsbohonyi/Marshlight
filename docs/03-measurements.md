# Measurements taken before round 2

GPU timings: headless Chrome on the Radeon 780M through D3D11, 1344x840 half-float target, mean of 40 repeated draws with a forced sync. Each pass was synthetic and measured alone, on a static camera, with no game logic, no page compositing and no sustained heat. Adding them up is an estimate, not a game frame time. Rerun with `node tools/bench.mjs`.

| Pass | ms |
|---|---|
| Fog, quarter resolution, 20 steps, 8 lights, 3D noise + 2D density | 0.33 |
| Fog, half resolution, 12 steps, 7 lights | 0.60 |
| Fog, half resolution, 20 steps, 8 lights | 0.91 |
| Fog, half resolution, 32 steps, 8 lights | 1.79 |
| 430 boxes + ground, standard PBR with normal map, 4 point lights | 1.55 |
| Same, 8 point lights | 1.95 |
| Same, 12 point lights | 2.56 |
| Same, 12 point lights + one shadowed spot (1024 map) | 2.78 |

Lamp graph from `node tools/lampgraph.mjs` (junctions within 28 m merged; streets cut by the area edge also count as dead ends, so real dead ends are fewer):

| Area | Lamp nodes | Streets | Bridge edges | Dead ends | Street length min / median / max |
|---|---|---|---|---|---|
| Disc of 330 m around (-120, 0) | 22 | 26 | 7 | 8 | 28 / 88 / 405 m |
| Disc of 460 m around the castle | 46 | 55 | 21 | 19 | 28 / 83 / 449 m |

Independent loops: 5 or more in the small disc, 10 or more in the large one.

Distance from each landmark to the nearest street point (footpaths and service roads left out): water tower 40 m, castle 123 m, synagogue 33 m, cathedral 43 m, twin churches 60 m, town hall 77 m.
