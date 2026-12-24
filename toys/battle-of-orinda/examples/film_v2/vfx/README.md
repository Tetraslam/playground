# Orinda optical tests

![Salvo, shield, rupture, hyperspace and split print](vfx_v2_lookdev.png)

From `toys/battle-of-orinda`, with the v2 ISD and environment textures built:

```sh
ba --session astra_vfx session.reset --width 960 --height 540 --fps 24
ba --session astra_vfx script scripts/film_v2/vfx/lookdev.js --root "$PWD" --module_paths "$PWD/scripts"
scripts/film_v2/post/apply_post_grade.sh --bake
scripts/film_v2/vfx/proof.sh
ba --session astra_vfx session.shutdown
```

Frames 20, 62 and 152 use Cycles at 64 samples with AgX Medium High Contrast.
The last panel splits frame 62 at the centre. Left is the compositor output.
Right adds the display-referred LUT and temporal grain. Finish an SDR master
once with `scripts/film_v2/post/apply_post_grade.sh input.mp4 output.mp4`.

For a single aimed shot, use `count: 1`, both spreads zero, `fLaunch` and
`fHit`. The leading edge reaches `target` at `fHit`. `color` takes `green`,
`red` or `ion`; `impactStyle` takes `shield`, `hull` or neither. Build the
effects before rendering, then evaluate the desired frame with `scene.frame_set`.

![Reversion, impacts, detonation and jump at 16 samples](vfx_timing.png)

_Built by Astra._
