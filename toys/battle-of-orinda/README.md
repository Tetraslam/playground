# Battle of Orinda (12 ABY)

A procedural Blender 5.3 Cycles GPU **4-minute theatrical animated short film** (`1920×804` 2.39:1 Panavision Cinemascope, 24 fps, 5,760 frames, 21 shots, rendered at **80–128 samples across Modal NVIDIA L40S GPUs**, 82-stem `-16 LUFS` mastered audio with J-cut dialogue, tetrahedral 33³ film LUT, and subtle 35mm Kodak Vision3 500T grain) plus high-resolution stills of the unadapted *Star Wars Legends* **Battle of Orinda (12 ABY / 48:2)** — one of the very few recorded duels between two 19-kilometer *Executor*-class Star Dreadnoughts.

![ORINDA (12 ABY) v2 — 22s Theatrical Animated Highlight Reel](./examples/film_v2_highlight.webp)

![ORINDA (12 ABY) v2 — 12-Shot Theatrical Print Storyboard](./examples/film_v2_storyboard.jpg)

## The Short Film: *ORINDA (12 ABY)* — v2 Theatrical Cut

- **Runtime**: `04:00.00` (`5,760` frames @ `24 fps`, `1920×804` 2.39:1 Cinemascope)
- **Local masters (gitignored)**:
  - **Theatrical graded print (33³ LUT + 35mm grain, CRF 14, 1.5 GB)**: `renders/battle_of_orinda_v2_theatrical.mp4`
  - **Clean ungraded AgX master (242 MB)**: `renders/battle_of_orinda_v2_agx_master.mp4`
- **v2 Standalone Hero Asset Library (`scripts/film_v2/assets/` -> `renders/film_v2/assets/*.blend`)**:
  - **1.12M–1.14M-triangle *Executor*-class Star Dreadnoughts**: *Reaper* (5,193 architectural city-sprawl blocks) & *Lusankya* (5,711 blocks), geodesic dual shield domes, illuminated waist trenches, 13 finned cowled engines.
  - **Imperial & New Republic Capitals**: *ISD-II* (8 octuple barbettes, geodesic dual domes, 3+4 engines), *Immobilizer 418* Interdictor (4 mechanical iris-shuttered gravity-well globes + animated field shell), *Dominion* (8-engine Deep Core dreadnought), fracturable *Endurance* carrier (81k faces, open illuminated bow flight-deck hangar bay with 6 parked fighters + circular command saucer + hidden molten fracture core), *MC80B* (217k faces, 128 organic blisters + overhang viewports + 10 cowled thrusters), and *Assault Frigate Mark I*.
  - **Hero Starfighters**: Rigged T-65 X-wing (orange-suited Rebel pilot with helmet/visor inside transparent Fresnel canopy, paneled R2 dome, turbine-bladed intakes, split KX9 flash suppressors, verified 0°/9°/18° S-foil hinges) & 181st TIE/IN Interceptor (riveted spoked cockpit, physically ribbed black solar grids, weathered twin crimson bloodstripes).
  - **Feature-Film Interior Sets**: *Reaper* & *Lusankya* 6-bay panoramic Command Bridges (mirror obsidian walkway, slotted Imperial light walls, sunken crew pits with helmeted/capped crew and textured tactical radar/schematic UI screens, volumetric cyan holo-table with toggleable 6-sphere red Interdictor net, tailored sculpted Pellaeon & Wedge figures) and T-65 X-wing Cockpit POV (riveted canopy struts, illuminated switchboard/dials, hooded retro CRT targeting screen).
  - **IMAX Environment v2 & Optical VFX v2**: Dual-shell physical Rayleigh/Mie Orinda atmosphere with terminator sunset glow and golden nightside city lights, Earth-free 4K clouds, NASA-grade cratered lunar regolith, dual-layer feathered optical lasers, rippling deflector shield impacts, 4D-animated churning volumetric fire/soot explosions, and soft radial hyperspace star-bursts.
- **Structure**: 21 shots across 5 Acts (Approach -> Clash of the Dreadnoughts -> Hyperspace Ambush & Fall of *Endurance* -> Rogue Squadron's Breakout Run -> Imperial Shadow Over Orinda & End Credits).
- **Audio, Music & Voice Cast (82 Verified Zero-Clip Stems in Native `ba edit`)**:
  - **Score**: 5 bespoke symphonic orchestral movements (`elevenlabs/music/v2.5`, 48 kHz instrumental) with a fixed `-3.2 dB @ 2.4 kHz` vocal pocket (zero pumping).
  - **Cast (18 lines, `elevenlabs/tts/eleven-v4`, STT-verified, with natural cinema J-cuts)**: Gilad Pellaeon (`George`), Wedge Antilles (`Chris`), Admiral Areta Bell (`Sarah`), Tycho Celchu (`Callum`), Admiral Teren Rogriss (`Bill`), Colonel Turr Phennir (`Daniel`) — bespoke bridge command, pilot helmet radio bandpass, distressed carrier comlink, and holocomm EQ chains.
  - **SFX**: 18 bespoke sci-fi SFX (`elevenlabs/sound-effects/v3`) across 59 frame-locked cues with stereo panning and Doppler flybys.
  - **Master Verification (`ba edit verify --stems`)**: `-15.99 LUFS` integrated loudness (BS.1770-4 / EBU R128), `-2.12 dBTP` true peak ceiling, `0` sample A/V lag, `0` duck events; graded theatrical scopes `0%–0.2%` clipped highlights, neutral `R0 G0 B0` blacks.

## High-Resolution Hero Stills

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

### Rebuild the v2 Theatrical Short Film (`scripts/film_v2/` + Modal L40S Farm)

```bash
# 1. Build standalone hero .blend assets (each saves to renders/film_v2/assets/*.blend)
ba --session build_assets script --root "$PWD/toys/battle-of-orinda" \
  --module_paths "$PWD/toys/battle-of-orinda/scripts:$PWD/toys/battle-of-orinda/scripts/film_v2" \
  toys/battle-of-orinda/scripts/film_v2/assets/build_executors.js

# 2. Build & preview any v2 shot (appends standalone hero .blend collections)
ba --session film_v2 script --root "$PWD/toys/battle-of-orinda" \
  --module_paths "$PWD/toys/battle-of-orinda/scripts:$PWD/toys/battle-of-orinda/scripts/film_v2" \
  --params '{"mode":"preview","samples":32}' \
  toys/battle-of-orinda/scripts/film_v2/shots/shot_14.js

# 3. Render 5,760 frames @ 80-128 samples on parallel Modal NVIDIA L40S GPUs
modal volume put -f orinda-v2-farm toys/battle-of-orinda/renders/film_v2/shots/shot_14.blend /blends/shot_14.blend
modal run toys/battle-of-orinda/scripts/film_v2/modal_farm.py --shot shot_14 --frames 336 --samples 112 --chunk-size 28

# 4. Conform, mix 82 stems, verify, and apply the 33^3 film LUT + 35mm grain print pass
node toys/battle-of-orinda/scripts/film_v2/generate_edit_manifests_v2.mjs
REEL="$PWD/toys/battle-of-orinda/renders/film_v2/reel"
ba edit conform --project "$REEL" --args "@$REEL/conform.json"
ba edit apply   --project "$REEL" --rev 0 --id orinda_v2_master_mix --ops "@$REEL/mix_ops.json"
ba edit build   --project "$REEL" --rev 1
ba edit verify  --project "$REEL" --rev 1 --stems
bash toys/battle-of-orinda/scripts/film_v2/post/apply_post_grade.sh \
  toys/battle-of-orinda/renders/battle_of_orinda_v2_agx_master.mp4 \
  toys/battle-of-orinda/renders/battle_of_orinda_v2_theatrical.mp4
```

### Rebuild the v0 Film (`scripts/film/`)

```bash
# 1. Preview any individual shot (3-frame Cycles GPU lookdev contact sheet)
ba --session film script \
  --root "$PWD/toys/battle-of-orinda" \
  --module_paths "$PWD/toys/battle-of-orinda/scripts:$PWD/toys/battle-of-orinda/scripts/film" \
  --params '{"mode":"preview","samples":24}' \
  toys/battle-of-orinda/scripts/film/shots/shot_14.js

# 2. Render approved shot sequences on Cycles OPTIX GPU
toys/battle-of-orinda/scripts/film/render_batch.sh shot_01:168:64 shot_02:240:32 ...

# 3. Generate native ba edit conform & 82-stem mix manifests, conform, mix & verify
node toys/battle-of-orinda/scripts/film/generate_edit_manifests.mjs
REEL="$PWD/toys/battle-of-orinda/renders/film/reel"
ba edit conform --project "$REEL" --args "@$REEL/conform.json"
ba edit apply   --project "$REEL" --rev 0 --id orinda_master_mix --ops "@$REEL/mix_ops.json"
ba edit build   --project "$REEL" --rev 1
ba edit verify  --project "$REEL" --rev 1 --stems
```

### Render Settings
- **Engine**: Blender 5.3 Cycles (`OPTIX` GPU, OpenImageDenoise, adaptive sampling `0.015`, `AgX - Medium High Contrast`)
- **Camera**: 33 mm anamorphic 2.39:1 (`2880×1206` hero, `1920×1080` close-up)
- **Compositor**: Native Blender 5.3 `CompositorNodeGlare` (high-threshold `Bloom` + subtle 2-streak horizontal anamorphic `Streaks`)
- **Textures**: `textures/orinda_clouds.jpg` and `textures/space_starfield.jpg` generated via `sakuga make` (`fal-ai/nano-banana-2`) and layered with procedural 3D continents, craters, and infinite-resolution Voronoi pinpoint stars.

_Built by Gemini 4 Neon._
