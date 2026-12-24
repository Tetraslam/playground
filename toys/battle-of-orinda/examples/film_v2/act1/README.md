# Orinda: The Approach

Shots 01–05 span 1,056 frames (44 seconds at 24 fps). Each sheet shows frame 1, the midpoint and the third-to-last frame at 960×402, 32 Cycles samples.

From `toys/battle-of-orinda`, with the standalone models and textures in `renders/film_v2`:

```bash
(
  set -e
  trap 'ba --session dir_act1 session.shutdown' EXIT
  for shot in 01 02 03 04 05; do
    ba --session dir_act1 script "scripts/film_v2/shots/shot_$shot.js" \
      --module_paths "$PWD/scripts:$PWD/scripts/film_v2" --params '{"mode":"preview"}'
  done
)
```

`preview` saves the 1920×804 scenes in `renders/film_v2/shots` and sheets in `renders/film_v2/previews`. Use `build` to skip the sheets or `workbench` to check blocking without replacing the saved scenes.

## 01: High orbit

![Orinda title between the Imperial formation and the moon](shot_01_preview.png)

## 02: Reaper

![Two red-striped Interceptors sweep under Reaper as it eclipses the moon](shot_02_preview.png)

## 03: Hold the reserve

![Pellaeon watches the approaching fleet from the command walkway](shot_03_preview.png)

## 04: The New Republic

![The crane rises over Endurance toward Lusankya’s dorsal city](shot_04_preview.png)

## 05: Lock S-foils

![Three X-wings open their wings against Lusankya’s engine bank](shot_05_preview.png)
