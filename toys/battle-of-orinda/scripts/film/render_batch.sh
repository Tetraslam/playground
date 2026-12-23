#!/usr/bin/env bash
# Render a list of approved Battle of Orinda film shots into reel/shots/shot_XX/frames/take01/
# Usage: scripts/film/render_batch.sh shot_02:240:32 shot_03:216:44 ...
set -eo pipefail

ROOT="/home/tetraslam/Programming/playground/toys/battle-of-orinda"
SHOTS_DIR="$ROOT/renders/film/shots"
REEL_SHOTS="$ROOT/renders/film/reel/shots"
LOG="$ROOT/renders/film/render_progress.log"

for spec in "$@"; do
  IFS=':' read -r SHOT FRAMES SAMPLES <<< "$spec"
  OUT_DIR="$REEL_SHOTS/$SHOT/frames/take01"
  BLEND="$SHOTS_DIR/$SHOT.blend"
  mkdir -p "$OUT_DIR"

  echo "[$(date -u '+%H:%M:%S UTC')] START $SHOT ($FRAMES frames @ $SAMPLES samples)" | tee -a "$LOG"
  ba --session film session.open --path "$BLEND" >/dev/null
  RES="$(ba --session film render.sequence \
    --out_dir "$OUT_DIR" \
    --frame_start 1 \
    --frame_end "$FRAMES" \
    --samples "$SAMPLES")"
  echo "$RES" >> "$LOG"
  echo "[$(date -u '+%H:%M:%S UTC')] DONE  $SHOT -> $OUT_DIR" | tee -a "$LOG"
done
