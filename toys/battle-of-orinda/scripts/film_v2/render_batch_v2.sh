#!/usr/bin/env bash
# Render approved ORINDA (12 ABY) v2 shots on Cycles OPTIX GPU into renders/film_v2/reel/shots/<shot>/frames/<take>/
# Usage: scripts/film_v2/render_batch_v2.sh shot_01:168:48:take01 shot_02:240:40:take01 ...
set -eo pipefail

ROOT="/home/tetraslam/Programming/playground/toys/battle-of-orinda"
SHOTS_DIR="$ROOT/renders/film_v2/shots"
REEL_SHOTS="$ROOT/renders/film_v2/reel/shots"
LOG="$ROOT/renders/film_v2/render_v2_progress.log"

for spec in "$@"; do
  IFS=':' read -r SHOT FRAMES SAMPLES TAKE <<< "$spec"
  TAKE="${TAKE:-take01}"
  OUT_DIR="$REEL_SHOTS/$SHOT/frames/$TAKE"
  BLEND="$SHOTS_DIR/$SHOT.blend"
  mkdir -p "$OUT_DIR"

  echo "[$(date -u '+%Y-%m-%d %H:%M:%S UTC')] START $SHOT ($FRAMES frames @ $SAMPLES samples, $TAKE)" | tee -a "$LOG"
  ba --session film_v2 session.open --path "$BLEND" >/dev/null
  RES="$(ba --session film_v2 render.sequence \
    --out_dir "$OUT_DIR" \
    --frame_start 1 \
    --frame_end "$FRAMES" \
    --samples "$SAMPLES")"
  echo "$RES" >> "$LOG"
  echo "[$(date -u '+%Y-%m-%d %H:%M:%S UTC')] DONE  $SHOT -> $OUT_DIR" | tee -a "$LOG"
done
