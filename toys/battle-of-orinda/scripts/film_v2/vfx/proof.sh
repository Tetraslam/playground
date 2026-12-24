#!/usr/bin/env bash
# Run after lookdev.js in the astra_vfx session. Pass --assemble to reuse the three negatives.
set -euo pipefail
cd "$(dirname "$0")/../../../renders/film_v2/assets"
if [[ ${1:-} != --assemble ]]; then
  for f in 20 62 152; do
    ba --session astra_vfx render.frame --frame "$f" --samples 64 --device GPU --path "$PWD/vfx_$f.png"
  done
fi
ffmpeg -loglevel error -y -i vfx_62.png \
  -vf 'lut3d=../post/orinda_film_grade.cube:interp=tetrahedral,format=yuv420p,noise=alls=4:allf=t+u' \
  -frames:v 1 vfx_print.png
sakuga look --scopes vfx_62.png vfx_print.png
magick vfx_62.png -crop 480x540+0+0 +repage \
  \( vfx_print.png -crop 480x540+480+0 +repage \) +append \
  -stroke '#b8d0d9' -draw 'line 480,0 480,540' vfx_split.png
caption() {
  magick "vfx_$1.png" -fill '#03070ee0' -draw 'rectangle 0,498 960,540' \
    -font Liberation-Sans -pointsize 17 -fill '#ebf2fa' -annotate +24+525 "$2" "vfx_$1_caption.png"
}
caption 20 '01    /    Dual-layer optical lasers & shield impact'
caption 62 '02    /    4D volumetric explosion & wispy shockwave'
caption 152 '03    /    Soft radial hyperspace flash'
caption split '04    /    AgX negative                                                                     Orinda LUT + 35 mm grain'
ba --session astra_vfx script - <<'EOF'
const folder='/home/tetraslam/Programming/playground/toys/battle-of-orinda/renders/film_v2/assets/';
return await ba.render.contact_sheet({path:folder+'vfx_v2_lookdev.png',
  images:[20,62,152,'split'].map(f=>folder+'vfx_'+f+'_caption.png'),
  label_position:'none',cols:2,gutter:0,tile_width:960,tile_height:540});
EOF
