#!/usr/bin/env bash
set -euo pipefail
root=$(cd "$(dirname "$0")/../../.." && pwd)
post="$root/renders/film_v2/post"
mkdir -p "$post"
lut="$post/orinda_film_grade.cube"

# Display-referred SDR after AgX. Pin black and white on all three curves.
if [[ ! -s "$lut" || ${1:-} == --bake ]]; then
  (
    work=$(mktemp -d "$post/bake.XXXXXXXX")
    trap 'rm -rf "$work"' EXIT
    cd "$work"
    sakuga lut "curves=r='0/0 0.08/0.079 0.35/0.342 0.72/0.743 1/1':g='0/0 0.08/0.080 0.35/0.349 0.72/0.740 1/1':b='0/0 0.08/0.085 0.35/0.358 0.72/0.736 1/1'" --name orinda_film_grade
    mv sakuga/*.cube "$lut"
  )
fi
[[ ${1:-} == --bake ]] && exit 0
[[ $# == 2 ]] || { echo "usage: $0 input.mp4 output.mp4 | --bake" >&2; exit 2; }
ffmpeg -hide_banner -n -i "$1" -map 0:v:0 -map '0:a?' \
  -vf "lut3d=file='$lut':interp=tetrahedral,format=yuv420p,noise=alls=4:allf=t+u" \
  -c:v libx264 -preset slow -crf 14 -tune grain -c:a copy -movflags +faststart "$2"
