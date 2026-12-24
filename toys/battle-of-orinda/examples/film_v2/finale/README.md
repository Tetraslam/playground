# Orinda, Acts IV and V

Six shots, 2,064 frames at 24 fps. From `toys/battle-of-orinda`, with the v2 hero libraries and textures in `renders/film_v2/`:

```sh
ba --session dir_act45 script scripts/film_v2/shots/shot_18.js \
  --root "$PWD" --module_paths "$PWD/scripts/film_v2" --params '{"mode":"preview"}'
ba --session dir_act45 session.shutdown
```

`preview` saves the 1920×804 scene and renders three 960×402 Cycles tiles at 32 samples. `build` only saves. `workbench` checks framing. `beats` samples the action between preview frames without overwriting the scene.

| Shot | Preview | Action |
| --- | --- | --- |
| 16 · Acquisition | ![Range gate](shot_16_preview.png) | |
| 17 · Pursuit | ![181st](shot_17_preview.png) | |
| 18 · Collapse | ![Field loss](shot_18_preview.png) | ![Dome impacts](shot_18_beats.png) |
| 19 · Escape | ![Corridor](shot_19_preview.png) | ![Jump sequence](shot_19_beats.png) |
| 20 · Blockade | ![Endurance](shot_20_preview.png) | |
| 21 · Credits | ![Fade through black](shot_21_preview.png) | |
