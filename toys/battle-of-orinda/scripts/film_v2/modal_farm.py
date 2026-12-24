"""Modal L40S Cycles OPTIX Blender 5.3.1 render farm for ORINDA (12 ABY) v2.

Usage:
  # Upload a packed shot .blend to the Modal volume:
  modal volume put orinda-v2-farm renders/film_v2/shots/shot_01.blend /blends/shot_01.blend

  # Render one shot across parallel L40S GPUs (32-frame chunks @ 96 samples):
  modal run toys/battle-of-orinda/scripts/film_v2/modal_farm.py \
    --shot shot_01 --frames 168 --samples 96 --chunk-size 32

  # Render a batch manifest JSON [{shot, frames, samples, take}, ...] in parallel across all shots:
  modal run toys/battle-of-orinda/scripts/film_v2/modal_farm.py \
    --manifest toys/battle-of-orinda/renders/film_v2/modal_manifest.json --chunk-size 32

  # Download rendered frames back into local ba edit reel/ folder:
  modal volume get orinda-v2-farm /frames/shot_01/take01/ renders/film_v2/reel/shots/shot_01/frames/take01/
"""
from __future__ import annotations

import json
import os
import subprocess
import time
from pathlib import Path

import modal

APP_NAME = "orinda-v2-blender-farm"
VOL_NAME = "orinda-v2-farm"
BLENDER_URL = "https://download.blender.org/release/Blender5.3/blender-5.3.1-linux-x64.tar.xz"

image = (
    modal.Image.debian_slim(python_version="3.12")
    .apt_install(
        "curl",
        "xz-utils",
        "libgl1",
        "libxi6",
        "libxxf86vm1",
        "libxfixes3",
        "libxrender1",
        "libxkbcommon0",
        "libsm6",
        "libice6",
        "libx11-6",
        "libgomp1",
        "libegl1",
    )
    .run_commands(
        f"curl -fsSL {BLENDER_URL} -o /tmp/blender.tar.xz",
        "mkdir -p /opt/blender && tar -xf /tmp/blender.tar.xz -C /opt/blender --strip-components=1",
        "rm -f /tmp/blender.tar.xz",
        "/opt/blender/blender --version",
    )
)

app = modal.App(APP_NAME, image=image)
vol = modal.Volume.from_name(VOL_NAME, create_if_missing=True)

# Blender-internal Python helper executed via `blender -b file.blend --python ...`
RENDER_HELPER_PY = r"""
import os, sys, time, bpy

argv = sys.argv[sys.argv.index("--") + 1:]
out_dir = argv[0]
f_start = int(argv[1])
f_end = int(argv[2])
samples = int(argv[3])

scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "GPU"
scene.cycles.samples = samples
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.015
scene.cycles.use_denoising = True
scene.cycles.denoiser = "OPENIMAGEDENOISE"
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.image_settings.color_depth = "8"

# Enable OPTIX (with CUDA fallback) on all NVIDIA GPUs in container
prefs = bpy.context.preferences.addons["cycles"].preferences
backend = None
for cand in ("OPTIX", "CUDA"):
    try:
        prefs.compute_device_type = cand
        prefs.get_devices()
        gpus = [d for d in prefs.devices if d.type == cand]
        if gpus:
            for d in prefs.devices:
                d.use = (d.type == cand)
            backend = cand
            print(f"[modal_farm] Cycles GPU backend={cand} devices={[d.name for d in gpus]}", flush=True)
            break
    except Exception as e:
        print(f"[modal_farm] backend {cand} unavailable: {e}", flush=True)

if backend is None:
    raise RuntimeError("No Cycles GPU device (OPTIX/CUDA) available in Modal container!")

# Auto-resolve any external (unpacked) relative/absolute texture against /farm/textures/{v2,v1}
# and fail loudly if any file texture is still missing!
missing = []
for img in bpy.data.images:
    if img.source != "FILE" or img.packed_file is not None:
        continue
    p = bpy.path.abspath(img.filepath)
    if not os.path.exists(p):
        bn = os.path.basename(img.filepath.replace("\\", "/"))
        found = None
        for d in ("/farm/textures/v2", "/farm/textures/v1"):
            cand = os.path.join(d, bn)
            if os.path.exists(cand):
                found = cand
                break
        if found:
            img.filepath = found
            img.reload()
            print(f"[modal_farm] Remapped {img.name} -> {found}", flush=True)
        else:
            missing.append(f"{img.name} -> {p}")
if missing:
    raise RuntimeError("Missing external image textures in Modal container:\n  " + "\n  ".join(missing))
print(f"[modal_farm] Verified {len(bpy.data.images)} image datablocks (0 missing).", flush=True)

os.makedirs(out_dir, exist_ok=True)
t0 = time.time()
rendered = 0
skipped = 0
for frame in range(f_start, f_end + 1):
    out_path = os.path.join(out_dir, f"frame_{frame:04d}.png")
    if os.path.exists(out_path) and os.path.getsize(out_path) > 1024:
        skipped += 1
        continue
    scene.frame_set(frame)
    scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    rendered += 1

elapsed = time.time() - t0
spf = elapsed / max(1, rendered)
print(f"[modal_farm] DONE {f_start}..{f_end}: rendered={rendered} skipped={skipped} elapsed={elapsed:.1f}s ({spf:.2f}s/f)", flush=True)
"""


@app.function(
    gpu="L40S",
    timeout=3600,
    volumes={"/farm": vol},
    retries=modal.Retries(max_retries=2, initial_delay=5.0),
)
def render_chunk(shot: str, take: str, f_start: int, f_end: int, samples: int) -> dict:
    vol.reload()
    # Mirror exact local texture paths so both packed and external-path .blends resolve 100%!
    base_dir = Path("/home/tetraslam/Programming/playground/toys/battle-of-orinda")
    (base_dir / "renders/film_v2").mkdir(parents=True, exist_ok=True)
    for dst, src in [
        (base_dir / "renders/film_v2/textures", "/farm/textures/v2"),
        (base_dir / "textures", "/farm/textures/v1"),
    ]:
        if os.path.exists(src) and not dst.exists():
            os.symlink(src, dst)

    blend_path = f"/farm/blends/{shot}.blend"
    out_dir = f"/farm/frames/{shot}/{take}"
    if not os.path.exists(blend_path):
        raise FileNotFoundError(f"Missing {blend_path} in volume {VOL_NAME}")

    helper_path = "/tmp/render_chunk_helper.py"
    Path(helper_path).write_text(RENDER_HELPER_PY)

    t0 = time.time()
    cmd = [
        "/opt/blender/blender",
        "-b",
        blend_path,
        "--python-exit-code",
        "1",
        "--python",
        helper_path,
        "--",
        out_dir,
        str(f_start),
        str(f_end),
        str(samples),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        tail = (proc.stdout + "\n" + proc.stderr)[-4000:]
        raise RuntimeError(f"Blender failed on {shot} {f_start}..{f_end} (rc={proc.returncode}):\n{tail}")

    vol.commit()
    elapsed = time.time() - t0
    return {
        "shot": shot,
        "take": take,
        "range": [f_start, f_end],
        "samples": samples,
        "elapsed_s": round(elapsed, 2),
        "frames": f_end - f_start + 1,
    }


@app.local_entrypoint()
def main(
    shot: str = "",
    frames: int = 0,
    samples: int = 96,
    take: str = "take01",
    chunk_size: int = 32,
    manifest: str = "",
):
    jobs = []
    if manifest:
        specs = json.loads(Path(manifest).read_text())
        for sp in specs:
            sh = sp["shot"]
            f_lo = int(sp.get("frame_start", 1))
            f_hi = int(sp.get("frame_end", sp.get("frames", 0)))
            sa = int(sp.get("samples", samples))
            tk = sp.get("take", take)
            cs = int(sp.get("chunk_size", chunk_size))
            for f0 in range(f_lo, f_hi + 1, cs):
                f1 = min(f_hi, f0 + cs - 1)
                jobs.append((sh, tk, f0, f1, sa))
    elif shot and frames > 0:
        for f0 in range(1, frames + 1, chunk_size):
            f1 = min(frames, f0 + chunk_size - 1)
            jobs.append((shot, take, f0, f1, samples))
    else:
        raise ValueError("Pass either --manifest <path> or --shot <name> --frames <N>")

    print(f"Dispatching {len(jobs)} Modal L40S OPTIX chunks across {len(set(j[0] for j in jobs))} shot(s)...")
    t0 = time.time()
    results = list(render_chunk.starmap(jobs))
    total_wall = time.time() - t0
    total_frames = sum(r["frames"] for r in results)
    print(json.dumps({
        "chunks": len(results),
        "total_frames": total_frames,
        "wall_seconds": round(total_wall, 1),
        "effective_fps": round(total_frames / max(0.1, total_wall), 2),
        "sample_results": results[:6],
    }, indent=2))
