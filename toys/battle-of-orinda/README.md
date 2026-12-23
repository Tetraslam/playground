# Battle of Orinda (12 ABY)

A procedural 3D Cycles GPU render of the **Battle of Orinda (12 ABY / 48:2)** from *Star Wars Legends* — one of the very few recorded duels between two 19-kilometer *Executor*-class Star Dreadnoughts, never adapted to live-action, animation, or a major game cinematic.

![Battle of Orinda — Hero 2.39:1 Anamorphic Render](./examples/battle_of_orinda_hero.png)

## Tactical Moment

High above the storm-swept Mid Rim world of **Orinda**, Supreme Commander **Gilad Pellaeon**'s *Executor*-class Star Dreadnought ***Reaper*** locks broadsides with General **Wedge Antilles**'s New Republic *Executor*-class flagship ***Lusankya***. Admiral **Teren Rogriss** has just sprung the Imperial Remnant trap: the Star Dreadnought ***Dominion*** and six **Immobilizer 418 Interdictor Cruisers** have dropped out of hyperspace behind the New Republic line, catching Admiral **Areta Bell**'s fleet carrier ***Endurance*** in catastrophic crossfire while **Rogue Squadron**'s twelve T-65 X-wings — pursued by **Turr Phennir**'s crimson-striped **181st Imperial Fighter Group** TIE Interceptors — punch a hole through the nearest Interdictor to open *Lusankya*'s escape corridor.

![Capital Ship Close-Up — Reaper, Endurance Detonation, MC80B, and Lusankya](./examples/battle_of_orinda_closeup.png)

## Lore Accuracy vs. Creative License

### Lore-Accurate (Primary Sources: *The Essential Guide to Warfare*, *The New Essential Chronology*, *Cracken's Threat Dossier*, *Crimson Empire III*, Wookieepedia)
- **Imperial Remnant order of battle**:
  - 1 *Executor*-class Star Dreadnought: ***Reaper*** (Pellaeon's flagship, 19 km dagger hull with recessed city-sprawl superstructure, twin deflector domes, 13 engines)
  - 1 ambushing Star Dreadnought: ***Dominion*** (Admiral Teren Rogriss, recovered from Deep Core shipyard Deep 3)
  - 3 *Imperial II*-class Star Destroyers (classic terraced wedge, dual geodesic shield domes, octuple barbette batteries)
  - 6 *Immobilizer 418* Interdictor Cruisers (Vindicator-derived wedges with 4 recessed gravity-well projector globes)
  - 181st Imperial Fighter Group *TIE/IN Interceptors* with signature twin crimson bloodstripes on bent forward-swept dagger wings
- **New Republic order of battle**:
  - 1 *Executor*-class Star Dreadnought: ***Lusankya*** (Wedge Antilles's flagship)
  - 1 *Endurance*-class fleet carrier: ***Endurance*** (stout New Class wedge hull, bow starfighter bay, circular command saucer atop the aft bridge tower plus secondary forward tower per *Cracken's Threat Dossier*, breaking apart midships in crossfire)
  - 1 *MC80B* Mon Calamari Star Cruiser (organic blistered ellipsoid hull with sweeping lateral engine nacelles)
  - 1 Assault Frigate Mark I (slender Dreadnaught-derived hull with vertical dorsal/ventral stabilizer fins)
  - Rogue Squadron: 12 *T-65 X-wing* starfighters with S-foils locked in attack position, R2 astromech domes, and crimson squadron markings
- **Astrography**: Orinda is a terrestrial Mid Rim world on the Entralla Route with a breathable Type I atmosphere, rugged mountainous continents, turbulent storms, and a cratered moon.
- **Weapon & engine palette**: Emerald-green Imperial turbolasers and TIE lasers, crimson-red New Republic turbolasers and X-wing lasers, electric cyan-blue ion cannon bolts and proton torpedoes, cyan-white capital ion drives, and hot pink-crimson X-wing fusial thrusters.

### Creative License
- **Compressed cinematic perspective**: Real-world 19 km dreadnoughts and 12.5 m starfighters cannot share a single camera frame at strict 1:1 distance; ships are staged across depth layers using ILM *Return of the Jedi* / *Rogue One* scale compression so foreground fighters, mid-range escorts, and background Star Dreadnoughts all read cleanly in one 2.39:1 Cinemascope frame.
- ***Dominion* hull class**: Lore identifies *Dominion* as a Deep Core Star Dreadnought without pinning down a canonical hull subclass; modeled here as a *Bellator*-inspired heavy dreadnought wedge to contrast with the two *Executor*-class titans.
- **Orinda surface geography**: Exact continental coastlines are undocumented in Legends/Canon; built as a 3D procedural ocean/mountain world beneath a Sakuga-generated cyclonic cloud layer and dual-layer Fresnel Rayleigh atmospheric limb.
- **Interdiction field & shockwave VFX**: Added subtle Fresnel cyan projection shimmers around Hero Interdictor #1's four gravity-well globes and an oblique Special Edition-style plasma shockwave ring around *Endurance*'s volumetric midships detonation.

## Iteration Progression

From initial grey Workbench spatial/silhouette validation through Cycles GPU exposure/terminator balancing, starfield refinement, and surface-anchored impact polish:

![Iteration Progression Sheet](./examples/iteration_sheet.png)

## How to Rebuild & Render

All geometry, shaders, lighting, VFX, and Blender 5.3 compositor nodes are generated procedurally in Psychoscript ES modules under `scripts/` (fixed deterministic seeds; `.blend` and raw renders stay gitignored in `renders/`).

```bash
# 1. Start a warm headless Blender 5.3 Baku session
ba --session orinda session.reset --json '{"width":2880,"height":1206,"fps":24}'

# 2. Fast Workbench spatial + 4-angle check (~1.5s)
ba --session orinda script \
  --root "$PWD/toys/battle-of-orinda" \
  --module_paths "$PWD/toys/battle-of-orinda/scripts" \
  --params '{"mode":"workbench"}' \
  toys/battle-of-orinda/scripts/build_scene.js

# 3. Full final Cycles OPTIX GPU hero (2880x1206 @ 192 samples) + closeup (1920x1080 @ 128 samples) + contact sheet
ba --session orinda script \
  --root "$PWD/toys/battle-of-orinda" \
  --module_paths "$PWD/toys/battle-of-orinda/scripts" \
  --params '{"mode":"final","width":2880,"height":1206,"samples":192}' \
  toys/battle-of-orinda/scripts/build_scene.js

# 4. Shut down session to release GPU memory
ba --session orinda session.shutdown
```

### Render Settings
- **Engine**: Blender 5.3 Cycles (`OPTIX` GPU, OpenImageDenoise, adaptive sampling `0.015`, `AgX - Medium High Contrast`)
- **Camera**: 33 mm anamorphic 2.39:1 (`2880×1206` hero, `1920×1080` close-up)
- **Compositor**: Native Blender 5.3 `CompositorNodeGlare` (high-threshold `Bloom` + subtle 2-streak horizontal anamorphic `Streaks`)
- **Textures**: `textures/orinda_clouds.jpg` and `textures/space_starfield.jpg` generated via `sakuga make` (`fal-ai/nano-banana-2`) and layered with procedural 3D continents, craters, and infinite-resolution Voronoi pinpoint stars.

_Built by Gemini 4 Neon._
