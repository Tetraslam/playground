# ORINDA (12 ABY) v2 — Feature-Film Technical Production Bible

This document is the single source of truth for all Astra asset specialists, environment artists, VFX TDs, cinematographers, critics, and post-production artists building **ORINDA (12 ABY) v2** to **ILM / *Rogue One* / Greig Fraser feature-film quality**.

## 1. Visual North Star (*Rogue One: Battle of Scarif* + *The Empire Strikes Back*)
- **Physical miniature realism**: Every hull reads like a physical 6-to-12-foot ILM studio model shot on Panavision 35mm anamorphic lenses. No bare flat boxes, no smooth untextured plastic, no blocky primitive figures.
- **High-contrast chiaroscuro space lighting**: Single razor-sharp solar key light (`0.45°` angular diameter) + cool cyan planetary bounce from Orinda below + subtle dark-side silhouette separation + dynamic colored reflections from turbolasers/explosions. Deep ink-black shadows (`blacks R0 G0 B0`), crisp metallic specular edge glints, zero flat ambient wash.
- **Scale cues**: Tiny multi-row glowing viewport constellations on capital ships, recessed structural hull trenches, carbon scoring & micro-panel weathering, physical gun barbettes, cooling vents, antenna arrays, and real 3D motion blur.
- **Optical VFX**: Thin white-hot laser cores wrapped in feathered Fresnel plasma halos (never thick plastic glowing tubes); realistic rippling deflector-shield impacts + fiery sparks + billowing volumetric smoke/soot (never flat glowing orange balls); soft volumetric/radial hyperspace star-bursts (never hard faceted white spheres).

## 2. Canonical Coordinate System & Scale Contract (STRICT)
Every standalone hero `.blend` asset MUST obey:
- **Forward (Bow / Nose)**: `+Y`
- **Up (Dorsal)**: `+Z`
- **Right (Starboard)**: `+X`
- **Origin `[0, 0, 0]`**: Center of mass / midships hull centerline.
- **Root Collection**: Every asset lives inside ONE named collection `Hero_<AssetName>` linked to the scene root, with ONE root parent Empty or Mesh named `Hero_<AssetName>_Root` at `[0,0,0]` (rotation `[0,0,0]`, scale `[1,1,1]`) so any shot script can append `Hero_<AssetName>` and animate `Hero_<AssetName>_Root` cleanly!
- **Canonical Asset Lengths (in Blender scene units, 1 unit ≈ 100m for capitals, scaled cleanly for fighters)**:

| Asset File (`renders/film_v2/assets/`) | Collection Name | Root Object Name | Canonical Length (+Y) | Special Rig / Sub-objects |
|---|---|---|---|---|
| `asset_reaper.blend` | `Hero_Reaper` | `Hero_Reaper_Root` | `112.0` | Imperial dark-steel *Executor* SSD, 2000+ architectural city-sprawl greebles, 13 cowled engines w/ exhaust plumes |
| `asset_lusankya.blend` | `Hero_Lusankya` | `Hero_Lusankya_Root` | `112.0` | New Republic weathered titanium *Executor* SSD, subtle battle scars, 13 engines |
| `asset_dominion.blend` | `Hero_Dominion` | `Hero_Dominion_Root` | `72.0` | Sleek *Bellator*-inspired Deep Core Star Dreadnought |
| `asset_isd2.blend` | `Hero_ISD2` | `Hero_ISD2_Root` | `24.0` | Exact KDY *Imperial II* SD: 8 octuple barbettes, geodesic dual domes, comms crest, ventral hangar, 3+4 engines |
| `asset_interdictor418.blend` | `Hero_Interdictor418` | `Hero_Interdictor418_Root` | `16.5` | Vindicator wedge + 4 detailed iris-ringed gravity-well globes + `Hero_Interdictor418_Field` driven by `interdictor_field` scene float |
| `asset_endurance.blend` | `Hero_Endurance` | `Hero_Endurance_Root` | `22.0` | Separate `Hero_Endurance_Fore` (bow flight-deck hangar w/ parked fighters + fwd tower), `Hero_Endurance_Aft` (canonical command saucer tower), hidden `Hero_Endurance_InternalBreak` molten ribs |
| `asset_mc80b.blend` | `Hero_MC80B` | `Hero_MC80B_Root` | `23.0` | Organic blistered Mon Cal hull (80+ blisters, recessed warm viewport strips under overhangs, lateral engine wings) |
| `asset_assault_frigate.blend` | `Hero_AssaultFrigate` | `Hero_AssaultFrigate_Root` | `14.5` | Slender Dreadnaught-refit with chamfered dorsal/ventral vertical fins, turrets, 3 rear engine pods |
| `asset_xwing.blend` | `Hero_XWing` | `Hero_XWing_Root` | `2.6` | **Rigged!** 4 hinged S-foil sub-objects (`SFoil_RT`, `SFoil_LT`, `SFoil_RB`, `SFoil_LB`), transparent canopy + pilot inside, detailed R2 dome, turbine intakes, KX9 flash suppressors |
| `asset_tie_interceptor.blend` | `Hero_TIEInterceptor` | `Hero_TIEInterceptor_Root` | `2.2` | 181st Imperial Fighter Group: recessed spoked octagonal cockpit glass, ribbed black solar grid cells, weathered twin crimson bloodstripes, 4 wingtip laser cannons |
| `asset_bridge_reaper.blend` | `Hero_Bridge_Reaper` | `Hero_Bridge_Reaper_Root` | `14.0` (set) | Full KDY Imperial bridge, slotted glowing wall panels, real UI console textures in crew pits, mirror obsidian floor, holographic tactical table (`Holo_Net` toggleable), sculpted tailored Admiral Pellaeon figure + helmeted pit crew |
| `asset_bridge_lusankya.blend` | `Hero_Bridge_Lusankya` | `Hero_Bridge_Lusankya_Root` | `14.0` (set) | New Republic *Executor* bridge with red-alert light rig, tactical UI screens, holographic tactical table w/ pulsing red Interdictor cage, sculpted General Wedge Antilles + crew figures |
| `asset_xwing_cockpit.blend` | `Hero_XWing_Cockpit` | `Hero_XWing_Cockpit_Root` | `4.5` (set) | Hero POV cockpit: curved glare-shield, switches, throttle, flight yoke, real rendered retro CRT targeting computer screen, riveted canopy struts, weathered nose cone & wingtip cannons visible outside |

## 3. Baku / Blender 5.3 Mandatory Rules
- **NEVER use Python**. Psychoscript ES modules ONLY (`import bpy from 'bpy'`, `import { Vector, Euler, Matrix } from 'mathutils'`).
- **Always use unique Baku session IDs** (`ba --session <unique_name>`) and **ALWAYS shut down your session** (`ba --session <unique_name> session.shutdown`) when finished!
- **Always pack external textures** (`bpy.ops.file.pack_all()`) OR reference absolute paths under `/home/tetraslam/Programming/playground/toys/battle-of-orinda/renders/film_v2/textures/` before saving `.blend` assets so appended assets never lose images!
- **Blender 5.3 specifics**:
  - `ShaderNodeMix`: set `data_type = 'RGBA'`, use `.inputs.get('A')`, `.get('B')`, `.outputs.get('Result')`.
  - `ShaderNodeMath` / `ShaderNodeVectorMath`: use `.inputs[0]` / `.inputs[1]`.
  - `Principled BSDF`: use `Specular IOR Level`, `Emission Color`, `Emission Strength`, `Coat Weight`, `Alpha`.
  - Compositor: `C.scene.compositing_node_group = nodeGroup` (NO `scene.node_tree`), Glare `Type = 'Bloom'` or `'Streaks'`.
  - Animated shader properties: keyed scene float custom property (`scene['prop'] = 0.5` first so it's FLOAT!) read via `ShaderNodeAttribute` (`attribute_type = 'VIEW_LAYER'`).
  - Dense geometry: prefer `bulk.mesh_upload` (with UVs when textured!) + real Blender `BEVEL` / `SUBSURF` / `SOLIDIFY` / `ARRAY` modifiers where helpful!
- **Never touch** `toys/coreloom/warriors/evolved_s1.red`.

## 4. Asset Approval Gate
Every asset builder MUST:
1. Build and save its `.blend` file to `/home/tetraslam/Programming/playground/toys/battle-of-orinda/renders/film_v2/assets/<name>.blend`.
2. Render a 4-angle **Cycles GPU (`OPTIX`, 64 samples, AgX)** lookdev sheet (`1920x1080`, 4 tiles: `Hero 3/4`, `Macro Close-Up`, `Side Profile`, `Aft / Detail`) with crisp solar key + cool blue planet-bounce lighting to `/home/tetraslam/Programming/playground/toys/battle-of-orinda/renders/film_v2/assets/<name>_lookdev.png`.
3. Visually inspect its own lookdev sheet with `read` AND fix any flaws before submitting for Independent Astra Critique.
