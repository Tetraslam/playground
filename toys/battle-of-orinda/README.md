# Battle of Orinda (12 ABY)

A procedural Blender 5.3 Cycles OPTIX GPU **4-minute animated short film** (`1920×804` 2.39:1 Panavision Cinemascope, 24 fps, 5,760 frames, 21 shots, 82-stem 48 kHz mastered audio) and high-resolution hero still series of the **Battle of Orinda (12 ABY / 48:2)** from *Star Wars Legends* — one of the very few recorded duels between two 19-kilometer *Executor*-class Star Dreadnoughts, never adapted to live-action, animation, or a major game cinematic.

![ORINDA (12 ABY) — 20s Animated Highlight Reel](./examples/film_highlight.webp)

![ORINDA (12 ABY) — 12-Shot Film Storyboard Sheet](./examples/film_storyboard_sheet.jpg)

## The Short Film: *ORINDA (12 ABY)*

- **Runtime**: `04:00.00` (`5,760` frames @ `24 fps`, `1920×804` 2.39:1 Cinemascope)
- **Local master**: `renders/battle_of_orinda_film.mp4` (gitignored, 166 MB H.264/AAC)
- **Structure**: 21 procedural 3D shots across 5 Acts:
  1. **Act I — The Approach (`0:00–0:44`, Shots 01–05)**: Opening title drift over Orinda, *Reaper* & three *ISD-II*s eclipsing Orinda's moon with motion-blurred 181st TIE Interceptor patrol, Admiral Pellaeon on *Reaper*'s command bridge before the cyan 3D holographic table, Wedge Antilles's New Republic fleet (*Lusankya*, intact *Endurance*, *MC80B*, Assault Frigate) breaking over Orinda's limb, and Rogue Squadron's three rigged T-65 X-wings locking S-foils into ±18° attack position live on camera.
  2. **Act II — Clash of the Dreadnoughts (`0:44–1:34`, Shots 06–10)**: First *Reaper* vs. *Lusankya* emerald/crimson/cyan-ion broadside exchange, *Lusankya*'s red-alert bridge under green turbolaser strobe & camera shake, ten crimson-striped 181st TIE Interceptors diving from *Reaper*'s shadow, high-speed dogfight skimming the *MC80B*'s organic dorsal blisters, and Pellaeon snapping six red holographic Interdictor spheres onto *Reaper*'s tactical table.
  3. **Act III — The Ambush & Fall of the *Endurance* (`1:34–2:34`, Shots 11–15)**: Admiral Rogriss's *Dominion* and six *Immobilizer 418* Interdictors snapping out of hyperspace in cyan-white pseudomotion streaks, *Endurance* caught in converged green crossfire, Wedge's red-alert bridge watching *Endurance* burn outside the viewport, *Endurance* physically fracturing midships inside an expanding volumetric fireball / oblique shockwave ring / 72 tumbling hull shards, and our living 24 fps wide hero Battle of Orinda panorama.
  4. **Act IV — Rogue Squadron's Breakout Run (`2:34–3:26`, Shots 16–19)**: Rogue Leader Tycho Celchu's T-65 X-wing cockpit POV (angular canopy struts + 1977 vector CRT targeting reticle charging Interdictor #1's pulsing cyan globes), high-speed 181st TIE Interceptor chase, twin proton torpedo impact triggering electric-cyan gravity-well collapse, and *Lusankya* + New Republic escorts elongating into blinding motion-blurred hyperspace jumps.
  5. **Act V — Imperial Shadow Over Orinda (`3:26–4:00`, Shots 20–21)**: Haunting 22-second pullback across *Endurance*'s drifting wreckage as *Reaper*, *Dominion*, and three *ISD-II*s claim orbital blockade formation over Orinda, fading cleanly into end credits.
- **Audio, Music & Voice Cast (82 Verified Zero-Clip Stems in Native `ba edit`)**:
  - **Score**: 5 bespoke symphonic orchestral movements (`elevenlabs/music/v2.5`, 48 kHz instrumental) with a fixed `-3.2 dB @ 2.4 kHz` vocal pocket (zero pumping).
  - **Cast (18 lines, `elevenlabs/tts/eleven-v4`, STT-verified)**: Gilad Pellaeon (`George`), Wedge Antilles (`Chris`), Admiral Areta Bell (`Sarah`), Tycho Celchu (`Callum`), Admiral Teren Rogriss (`Bill`), Colonel Turr Phennir (`Daniel`) — processed with bespoke bridge command, pilot helmet radio bandpass, distressed carrier comlink, and holocomm EQ chains.
  - **SFX**: 18 bespoke sci-fi SFX (`elevenlabs/sound-effects/v3`) placed across 59 frame-locked cues with stereo panning and Doppler shifts (`sfx_sfoils_lock` at Shot 05 f44, `sfx_hyperspace_revert` at Shot 11 f24, `sfx_comms_static_cut` + `sfx_endurance_explosion` at Shot 14 f80/f88, `sfx_proton_torpedo_launch` + `sfx_interdictor_collapse` at Shot 18 f48/f120, `sfx_hyperspace_jump` at Shot 19 f132/f214).
  - **Master Verification (`ba edit verify --stems`)**: `-15.98 LUFS` integrated loudness (BS.1770-4 / EBU R128), `-1.75 dBTP` true peak ceiling, `0` sample A/V lag, `0` duck events.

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

### Rebuild the 4-Minute Film (`scripts/film/`)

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
