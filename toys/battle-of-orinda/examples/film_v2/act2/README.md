# Orinda: Clash of the Dreadnoughts

Shots 06–10 cover 1,200 frames at 24 fps. Each sheet shows the opening, midpoint and two frames before the cut. These are 32-sample Cycles previews at half resolution.

From `toys/battle-of-orinda`, with the standalone assets and textures under `renders/film_v2`:

```bash
ba --session dir_act2 script scripts/film_v2/shots/shot_06.js \
  --root "$PWD" --module_paths "$PWD/scripts/film_v2" --params '{"mode":"preview"}'
ba --session dir_act2 session.shutdown
```

`preview` saves the 1920×804 scene in `renders/film_v2/shots` and the sheet in `renders/film_v2/previews`. Use `workbench` for blocking only or `build` to save without rendering.

## 06: First broadside

![Reaper and Lusankya exchange fire above Orinda](shot_06_preview.png)

## 07: Lusankya under fire

![Wedge on the command walkway](shot_07_preview.png)

## 08: The 181st dives

![Interceptors clear Reaper's belly](shot_08_preview.png)

## 09: Over the cruiser

![Rogue Squadron and the 181st above the MC80B](shot_09_preview.png)

## 10: Spring the net

![Pellaeon and the six gravity wells revealed at frame 148](shot_10_preview.png)
