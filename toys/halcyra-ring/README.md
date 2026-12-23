# halcyra-ring

**The Breaking of the Halcyra Ring**: a feature-film-style still of a fleet battle over a storm-ocean world. Every ship and the planet are built procedurally in headless Blender 5.3 (Baku / Psychoscript) and rendered in Cycles on the GPU.

![final](examples/halcyra_final.jpg)

## Why it's original

The request was for an unadapted Star Wars battle (Bilbringi, Sluis Van and so on). Those battles are built from Lucasfilm's ship designs, so modelling them faithfully would copy those designs. This is an original setting in the same genre, with its own factions, ship silhouettes, palette and planet. No canon ships, names or lore are used.

## The setting (all invented)

- **Halcyra.** A deep-teal ocean world with rust-ochre archipelagos, polar ice and cyclone belts. It is girdled, 15% of its radius up, by an orbital shipyard ring, the **Halcyra Ring**: a truss-box spar lined with docking cradles and berth lights.
- **Aurelian Hegemony (attackers).** The *Spear of Vael* lance-dreadnought has a needle hull, a forked mandible prow and a dorsal ridge of swept blade fins. Swept rear wings carry engine pods. Gunmetal with gold armour collars, and amber fire. Escorted by split-delta *Thorn* interceptors.
- **Tidewarden Compact (defenders).** The *Cradle* crescent carrier wraps a swept crescent hull around a long central core. It is bone-white with teal pinstripe light, and its weapons fire cyan. Flies ring-wing *Petrel* fighters.
- **The moment.** The Hegemony flagship fires its spinal lance from between its prow tines and severs the Ring. A shock ring spreads through the debris while the two battle lines trade fire above the limb.

## Physically grounded vs creative license

| Grounded | License |
|---|---|
| Planet curvature, horizon dip (~30°) and the ring rising *above* the limb, computed from a 20,000-unit planet with the ring at +3,000 | Scale is compressed: planet is ~1/320 Earth, ships are huge relative to it |
| Atmosphere glow from each view ray's impact parameter, with exponential falloff, sunset tint at the terminator, front faces only | Emission shell, not true volumetric scattering |
| Volumetric fireballs: displaced-radius noise shells with blackbody emission | Visible beams and fireballs in vacuum, sound-stage space-opera physics |
| Sun key + planet-bounce fill + explosion rim | An extra warm rim "sun" from the break, plus a soft area key on the flagship so it reads against black |
| Night-side city lights only on land, masked by sun angle | Bolt and trail lengths scale with distance so they read on screen |

## How it works

- `src/geo.js` is a mesh kit (lofts, oriented boxes, tubes and area-weighted greeble scatter) that uploads in one `bulk.mesh_upload`.
- `src/ships.js` holds the four ship designs as code. Hulls are lofted half-profiles; greebles align to hull flow.
- `src/world.js` builds the planet, cloud and atmosphere shells, the sky (nebula panorama plus two octaves of procedural pinpoint stars, camera rays only) and the LOD shipyard ring with the jagged break.
- `src/fx.js` has the fireball volume shader, debris, bolts and trails.
- `src/snap.js` renders the live scene; `src/crop.js` renders one region at final 4K density for cheap close-up checks.
- `src/scene.js` lays everything out in screen space relative to the camera, so a composition tweak is one param. It also sets the lights, Cycles/AgX and the bloom+streak compositor.
- The textures in `tex/` (downscaled JPGs) were made with `sakuga make`: planet albedo and clouds with nano-banana-3, the nebula panorama with iris360.

## Run

```bash
cd toys/halcyra-ring
ba --session halcyra script src/scene.js --root $PWD --module_paths $PWD/src --params "$(cat params.json)"
ba --session halcyra script src/snap.js --root $PWD --params '{"out":"'$PWD'/renders/final.png","preset":"scene","w":3840,"h":1608,"samples":128}'
```

The final is 3840×1608 (2.39:1), Cycles OptiX, 128 spp with denoising, AgX Punchy, then a light grade (`grade/grade.cube`) and a vignette. `examples/iterations.png` shows the path from clay to final.

_Built by claude._
