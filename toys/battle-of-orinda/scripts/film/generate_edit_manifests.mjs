// Generates exact conform.json and multi-stem 48 kHz mix_ops.json for native `ba edit`
// Usage: node toys/battle-of-orinda/scripts/film/generate_edit_manifests.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = '/home/tetraslam/Programming/playground/toys/battle-of-orinda';
const REEL = path.join(ROOT, 'renders/film/reel');
const FPS = 24;
const SR = 48000;
const fToS = (f) => Math.round((f / FPS) * SR);
const sToS = (sec) => Math.round(sec * SR);

// Exact 21-shot master cut (total = 5,760 frames = 240.000s = 4:00 @ 24fps)
export const SHOTS = [
  { id: 'shot_01', frames: 168, act: 1 }, // 0:00 - 0:07
  { id: 'shot_02', frames: 240, act: 1 }, // 0:07 - 0:17
  { id: 'shot_03', frames: 216, act: 1 }, // 0:17 - 0:26
  { id: 'shot_04', frames: 240, act: 1 }, // 0:26 - 0:36
  { id: 'shot_05', frames: 192, act: 1 }, // 0:36 - 0:44 (Act I end = 1056f = 44.0s)

  { id: 'shot_06', frames: 264, act: 2 }, // 0:44 - 0:55
  { id: 'shot_07', frames: 216, act: 2 }, // 0:55 - 1:04
  { id: 'shot_08', frames: 240, act: 2 }, // 1:04 - 1:14
  { id: 'shot_09', frames: 240, act: 2 }, // 1:14 - 1:24
  { id: 'shot_10', frames: 240, act: 2 }, // 1:24 - 1:34 (Act II end = 2256f = 94.0s)

  { id: 'shot_11', frames: 288, act: 3 }, // 1:34 - 1:46
  { id: 'shot_12', frames: 240, act: 3 }, // 1:46 - 1:56
  { id: 'shot_13', frames: 288, act: 3 }, // 1:56 - 2:08
  { id: 'shot_14', frames: 336, act: 3 }, // 2:08 - 2:22
  { id: 'shot_15', frames: 288, act: 3 }, // 2:22 - 2:34 (Act III end = 3696f = 154.0s)

  { id: 'shot_16', frames: 288, act: 4 }, // 2:34 - 2:46
  { id: 'shot_17', frames: 288, act: 4 }, // 2:46 - 2:58
  { id: 'shot_18', frames: 336, act: 4 }, // 2:58 - 3:12
  { id: 'shot_19', frames: 336, act: 4 }, // 3:12 - 3:26 (Act IV end = 4944f = 206.0s)

  { id: 'shot_20', frames: 528, act: 5 }, // 3:26 - 3:48
  { id: 'shot_21', frames: 288, act: 5 }, // 3:48 - 4:00 (Total = 5760f = 240.0s)
];

// Compute cumulative frame offsets for each shot
const shotStart = {};
let cursor = 0;
for (const s of SHOTS) {
  shotStart[s.id] = cursor;
  cursor += s.frames;
}
const TOTAL_FRAMES = cursor; // 5760

// 1. Build conform.json for `ba edit conform`
const conform = {
  canvas: [1920, 804],
  rate: [FPS, 1],
  clips: SHOTS.map((s) => ({
    images: `shots/${s.id}/frames/take01/frame_*.png`,
    range: [1, s.frames + 1],
  })),
};

// 2. Build multi-stem 48 kHz audio mix ops for `ba edit apply`
const ops = [];
const addStem = (stem) => ops.push({ op: 'stem.set', stem });

// --- FX PRESETS (per sakuga film-mix rules: steady score w/ 2.5kHz carve; character EQ cuts through!) ---
const FX_SCORE = [
  { kind: 'highpass', hz: 32, order: 2 },
  // Carve a gentle 3.2 dB pocket at 2.4 kHz so voices cut through cleanly without ever ducking/pumping music!
  { kind: 'peaking', hz: 2400, q: 1.15, gain_db: -3.2 },
];

const FX_BRIDGE_CMD = [
  { kind: 'highpass', hz: 85, order: 4 },
  { kind: 'peaking', hz: 2600, q: 1.2, gain_db: 3.2 },
  { kind: 'compressor', threshold_db: -22, ratio: 3.0, attack_ms: 8, release_ms: 140, knee_db: 6, makeup_db: 1.5 },
  { kind: 'soft_clip', drive_db: 0.0, ceiling_db: -3.0 },
];

const FX_COCKPIT_RADIO = [
  { kind: 'highpass', hz: 380, order: 4 },
  { kind: 'lowpass', hz: 3400, order: 4 },
  { kind: 'peaking', hz: 1850, q: 1.4, gain_db: 5.0 },
  { kind: 'compressor', threshold_db: -23, ratio: 4.5, attack_ms: 5, release_ms: 100, knee_db: 4, makeup_db: 2.0 },
  { kind: 'soft_clip', drive_db: 3.0, ceiling_db: -3.0 },
];

const FX_CARRIER_COMLINK = [
  { kind: 'highpass', hz: 340, order: 4 },
  { kind: 'lowpass', hz: 3100, order: 4 },
  { kind: 'peaking', hz: 2100, q: 1.5, gain_db: 4.5 },
  { kind: 'compressor', threshold_db: -23, ratio: 5.0, attack_ms: 4, release_ms: 90, knee_db: 4, makeup_db: 2.0 },
  { kind: 'soft_clip', drive_db: 4.5, ceiling_db: -3.0 },
];

const FX_HOLOCOMM = [
  { kind: 'highpass', hz: 310, order: 4 },
  { kind: 'lowpass', hz: 3600, order: 4 },
  { kind: 'peaking', hz: 1450, q: 1.6, gain_db: 4.0 },
  { kind: 'compressor', threshold_db: -22, ratio: 4.0, attack_ms: 6, release_ms: 110, knee_db: 4, makeup_db: 2.0 },
  { kind: 'soft_clip', drive_db: 2.5, ceiling_db: -3.0 },
];

// --- A. 5 SYMPHONIC ORCHESTRAL SCORE MOVEMENTS (seamless 2.5s crossfades across all 5 Acts!) ---
// Steady cinematic bed with generous pre-master headroom (-11.5 to -12.5 dB -> ~-25 dBFS active RMS)
addStem({
  id: 'score_act1',
  role: 'music',
  source: 'audio/music/act1_approach.mp3',
  at: fToS(0),
  source_in: 0,
  samples: fToS(1056 + 48),
  gain_db: -11.5,
  fade_in_ms: 1500,
  fade_out_ms: 2500,
  fade_curve: 'linear',
  fx: FX_SCORE,
});
addStem({
  id: 'score_act2',
  role: 'music',
  source: 'audio/music/act2_dreadnoughts.mp3',
  at: fToS(1056 - 24),
  source_in: 0,
  samples: fToS(1200 + 72),
  gain_db: -12.5,
  fade_in_ms: 2000,
  fade_out_ms: 2500,
  fade_curve: 'linear',
  fx: FX_SCORE,
});
addStem({
  id: 'score_act3',
  role: 'music',
  source: 'audio/music/act3_ambush_endurance.mp3',
  at: fToS(2256 - 24),
  source_in: 0,
  samples: fToS(1440 + 72),
  gain_db: -11.5,
  fade_in_ms: 2000,
  fade_out_ms: 2500,
  fade_curve: 'linear',
  fx: FX_SCORE,
});
addStem({
  id: 'score_act4',
  role: 'music',
  source: 'audio/music/act4_rogue_breakout.mp3',
  at: fToS(3696 - 24),
  source_in: 0,
  samples: fToS(1248 + 72),
  gain_db: -12.5,
  fade_in_ms: 2000,
  fade_out_ms: 2800,
  fade_curve: 'linear',
  fx: FX_SCORE,
});
addStem({
  id: 'score_act5',
  role: 'music',
  source: 'audio/music/act5_imperial_shadow.mp3',
  at: fToS(4944 - 36),
  source_in: 0,
  samples: fToS(816 + 36),
  gain_db: -4.5,
  fade_in_ms: 2500,
  fade_out_ms: 3500,
  fade_curve: 'exponential',
  fx: FX_SCORE,
});

// --- B. ALL 18 CHARACTER DIALOGUE LINES (exact frame-locked dramatic timing, ~-18 to -21 dBFS active RMS!) ---
const dialogueCues = [
  // [id, file, shotId, offsetFramesInShot, fx, gainDb, pan]
  ['dlg_L01', 'audio/dialogue/L01_pellaeon_endor.mp3',     'shot_02', 36,  FX_BRIDGE_CMD,      +1.5,  0.0],
  ['dlg_L02', 'audio/dialogue/L02_pellaeon_wait.mp3',      'shot_03', 24,  FX_BRIDGE_CMD,      -1.5,  0.08],
  ['dlg_L03', 'audio/dialogue/L03_wedge_formup.mp3',       'shot_04', 20,  FX_BRIDGE_CMD,      -1.5, -0.05],
  ['dlg_L04', 'audio/dialogue/L04_tycho_sfoils.mp3',       'shot_05', 14,  FX_COCKPIT_RADIO,   -1.0,  0.0],
  ['dlg_L05', 'audio/dialogue/L05_pellaeon_fire.mp3',      'shot_06', 18,  FX_BRIDGE_CMD,      -0.5, -0.08],
  ['dlg_L06', 'audio/dialogue/L06_wedge_deflectors.mp3',   'shot_07', 22,  FX_BRIDGE_CMD,      -2.0,  0.05],
  ['dlg_L07', 'audio/dialogue/L07_phennir_engage.mp3',     'shot_08', 24,  FX_COCKPIT_RADIO,   -1.5, -0.10],
  ['dlg_L08', 'audio/dialogue/L08_tycho_181st.mp3',        'shot_09', 36,  FX_COCKPIT_RADIO,   -0.5,  0.08],
  ['dlg_L09', 'audio/dialogue/L09_pellaeon_trap.mp3',      'shot_10', 30,  FX_BRIDGE_CMD,      -1.5,  0.05],
  ['dlg_L10', 'audio/dialogue/L10_rogriss_onstation.mp3',  'shot_11', 64,  FX_HOLOCOMM,        -0.5, -0.10],
  ['dlg_L11', 'audio/dialogue/L11_bell_trapped.mp3',       'shot_12', 24,  FX_CARRIER_COMLINK, -3.5,  0.0],
  ['dlg_L12', 'audio/dialogue/L12_wedge_punchhole.mp3',    'shot_13', 28,  FX_BRIDGE_CMD,      -1.5, -0.05],
  ['dlg_L13', 'audio/dialogue/L13_bell_final.mp3',         'shot_14', 4,   FX_CARRIER_COMLINK, -3.0,  0.0],
  ['dlg_L14', 'audio/dialogue/L14_tycho_torpedoes.mp3',    'shot_16', 24,  FX_COCKPIT_RADIO,   -0.5,  0.0],
  ['dlg_L15', 'audio/dialogue/L15_phennir_cutoff.mp3',     'shot_17', 34,  FX_COCKPIT_RADIO,   -3.0, -0.10],
  ['dlg_L16', 'audio/dialogue/L16_tycho_corridor.mp3',     'shot_18', 150, FX_COCKPIT_RADIO,   -0.5,  0.0],
  ['dlg_L17', 'audio/dialogue/L17_wedge_jump.mp3',         'shot_19', 112, FX_BRIDGE_CMD,      -1.5,  0.0],
  ['dlg_L18', 'audio/dialogue/L18_pellaeon_outro.mp3',     'shot_20', 144, FX_BRIDGE_CMD,      +1.5,  0.0],
];

for (const [id, source, shotId, offF, fx, gain_db, pan] of dialogueCues) {
  addStem({
    id,
    role: 'dialogue',
    source,
    at: fToS(shotStart[shotId] + offF),
    gain_db,
    pan,
    fade_in_ms: 20,
    fade_out_ms: 40,
    fx,
  });
}

// --- C. CINEMATIC AMBIENCE & 40+ FRAME-EXACT SPACE BATTLE SFX CUES ---
// Subtle deep-space low rumble across space exterior Acts I-V
const spaceBeds = [
  ['amb_space_1', 'shot_01', 0, 168 + 240, -17.0],
  ['amb_space_2', 'shot_04', 0, 240 + 192, -16.5],
  ['amb_space_3', 'shot_06', 0, 264,       -16.0],
  ['amb_space_4', 'shot_08', 0, 240 + 240, -16.5],
  ['amb_space_5', 'shot_11', 0, 288 + 240, -16.0],
  ['amb_space_6', 'shot_14', 0, 336 + 288, -16.0],
  ['amb_space_7', 'shot_16', 0, 288 + 288, -16.5],
  ['amb_space_8', 'shot_18', 0, 336 + 336, -16.5],
  ['amb_space_9', 'shot_20', 0, 528 + 200, -15.5],
];
for (const [id, shotId, offF, durF, gain_db] of spaceBeds) {
  addStem({
    id,
    role: 'ambience',
    source: 'audio/sfx/sfx_space_rumble.mp3',
    at: fToS(shotStart[shotId] + offF),
    samples: Math.min(sToS(17.8), fToS(durF)),
    gain_db,
    fade_in_ms: 500,
    fade_out_ms: 700,
  });
}

// Bridge interiors quiet hum + red alert klaxons
for (const [id, shotId, durF, isAlert] of [
  ['amb_bridge_s03', 'shot_03', 216, false],
  ['amb_bridge_s07', 'shot_07', 216, true],
  ['amb_bridge_s10', 'shot_10', 240, false],
  ['amb_bridge_s13', 'shot_13', 288, true],
]) {
  addStem({
    id,
    role: 'ambience',
    source: 'audio/sfx/sfx_bridge_ambience.mp3',
    at: fToS(shotStart[shotId]),
    samples: fToS(durF),
    gain_db: -11.5,
    fade_in_ms: 250,
    fade_out_ms: 250,
  });
  if (isAlert) {
    addStem({
      id: id + '_alert',
      role: 'sfx',
      source: 'audio/sfx/sfx_red_alert.mp3',
      at: fToS(shotStart[shotId] + 12),
      samples: Math.min(sToS(7.8), fToS(durF - 24)),
      gain_db: -13.5,
      fade_in_ms: 200,
      fade_out_ms: 400,
    });
  }
}

// Action & Setpiece SFX timed to exact animation frames!
const sfxCues = [
  // Shot 02: Reaper colossal overhead rumble + 181st TIE Interceptor patrol pass @ f100
  { id: 'sfx_s02_ssd',   src: 'sfx_ssd_pass.mp3',          shot: 'shot_02', off: 4,   gain: -5.5, pan: -0.25 },
  { id: 'sfx_s02_tie',   src: 'sfx_tie_scream.mp3',        shot: 'shot_02', off: 86,  gain: -6.5, pan: 0.35, doppler: { apex: sToS(1.6), speed: 120, closest: 8 } },
  // Shot 04: Lusankya passing overhead
  { id: 'sfx_s04_ssd',   src: 'sfx_ssd_pass.mp3',          shot: 'shot_04', off: 10,  gain: -7.5, pan: 0.15 },
  // Shot 05: Rogue Squadron S-foils lock @ f48 + X-wing thrust roar!
  { id: 'sfx_s05_sfoil', src: 'sfx_sfoils_lock.mp3',       shot: 'shot_05', off: 44,  gain: -2.0, pan: 0.0 },
  { id: 'sfx_s05_xw',    src: 'sfx_xwing_flyby.mp3',       shot: 'shot_05', off: 78,  gain: -6.0, pan: -0.15 },
  // Shot 06: First Dreadnought broadside eruption @ f45!
  { id: 'sfx_s06_tb1',   src: 'sfx_turbolaser_heavy.mp3',  shot: 'shot_06', off: 44,  gain: -3.5, pan: -0.35 },
  { id: 'sfx_s06_tb2',   src: 'sfx_turbolaser_volley2.mp3',shot: 'shot_06', off: 96,  gain: -4.0, pan: 0.35 },
  { id: 'sfx_s06_imp',   src: 'sfx_hull_impacts.mp3',      shot: 'shot_06', off: 132, gain: -4.5, pan: 0.25 },
  // Shot 07: Lusankya bridge taking hits @ f42 & f130!
  { id: 'sfx_s07_imp1',  src: 'sfx_hull_impacts.mp3',      shot: 'shot_07', off: 38,  gain: -3.5, pan: -0.10 },
  { id: 'sfx_s07_tb',    src: 'sfx_turbolaser_heavy.mp3',  shot: 'shot_07', off: 112, gain: -5.0, pan: 0.15 },
  // Shot 08: 181st TIE Interceptor swarm howling dive!
  { id: 'sfx_s08_swarm', src: 'sfx_tie_swarm.mp3',         shot: 'shot_08', off: 12,  gain: -2.5, pan: 0.0 },
  { id: 'sfx_s08_tie2',  src: 'sfx_tie_scream.mp3',        shot: 'shot_08', off: 118, gain: -4.5, pan: -0.35, doppler: { apex: sToS(1.8), speed: 140, closest: 6 } },
  // Shot 09: Dogfight over MC80B!
  { id: 'sfx_s09_xw',    src: 'sfx_xwing_flyby.mp3',       shot: 'shot_09', off: 18,  gain: -4.0, pan: -0.30, doppler: { apex: sToS(1.6), speed: 115, closest: 7 } },
  { id: 'sfx_s09_tie',   src: 'sfx_tie_scream.mp3',        shot: 'shot_09', off: 84,  gain: -4.5, pan: 0.40,  doppler: { apex: sToS(1.7), speed: 135, closest: 6 } },
  { id: 'sfx_s09_vol',   src: 'sfx_turbolaser_volley2.mp3',shot: 'shot_09', off: 110, gain: -4.5, pan: 0.0 },
  // Shot 10: Distant battle + red net snap hum @ f148!
  { id: 'sfx_s10_tb',    src: 'sfx_turbolaser_volley2.mp3',shot: 'shot_10', off: 36,  gain: -9.5, pan: 0.0 },
  { id: 'sfx_s10_net',   src: 'sfx_gravity_well_hum.mp3',  shot: 'shot_10', off: 146, gain: -7.5, pan: 0.0, maxSec: 3.8 },
  // Shot 11: DOMINION HYPERSPACE REVERSION @ f28 + INTERDICTORS @ f54 + GRAVITY WELLS @ f118!
  { id: 'sfx_s11_rev1',  src: 'sfx_hyperspace_revert.mp3', shot: 'shot_11', off: 24,  gain: -1.5, pan: -0.25 },
  { id: 'sfx_s11_rev2',  src: 'sfx_hyperspace_revert.mp3', shot: 'shot_11', off: 54,  gain: -3.5, pan: 0.35 },
  { id: 'sfx_s11_grav',  src: 'sfx_gravity_well_hum.mp3',  shot: 'shot_11', off: 116, gain: -4.5, pan: 0.0 },
  // Shot 12: Endurance hammered in crossfire!
  { id: 'sfx_s12_tb',    src: 'sfx_turbolaser_heavy.mp3',  shot: 'shot_12', off: 12,  gain: -3.5, pan: -0.25 },
  { id: 'sfx_s12_imp1',  src: 'sfx_hull_impacts.mp3',      shot: 'shot_12', off: 52,  gain: -2.5, pan: 0.15 },
  { id: 'sfx_s12_imp2',  src: 'sfx_hull_impacts.mp3',      shot: 'shot_12', off: 140, gain: -2.5, pan: -0.15 },
  // Shot 13: Lusankya bridge watching Endurance burn!
  { id: 'sfx_s13_imp',   src: 'sfx_hull_impacts.mp3',      shot: 'shot_13', off: 100, gain: -5.5, pan: 0.0 },
  // Shot 14: BELL STATIC CUT @ f84 -> SEISMIC ENDURANCE REACTOR DETONATION @ f88!!
  { id: 'sfx_s14_tb',    src: 'sfx_turbolaser_heavy.mp3',  shot: 'shot_14', off: 6,   gain: -5.5, pan: -0.20, maxSec: 3.0 },
  { id: 'sfx_s14_cut',   src: 'sfx_comms_static_cut.mp3',  shot: 'shot_14', off: 80,  gain: -2.0, pan: 0.0 },
  { id: 'sfx_s14_boom',  src: 'sfx_endurance_explosion.mp3',shot:'shot_14', off: 88,  gain: +1.0, pan: 0.0 },
  // Shot 15: Wide Hero Battle of Orinda Panorama!
  { id: 'sfx_s15_tb1',   src: 'sfx_turbolaser_heavy.mp3',  shot: 'shot_15', off: 12,  gain: -3.5, pan: -0.30 },
  { id: 'sfx_s15_vol',   src: 'sfx_turbolaser_volley2.mp3',shot: 'shot_15', off: 96,  gain: -3.5, pan: 0.30 },
  { id: 'sfx_s15_xw',    src: 'sfx_xwing_flyby.mp3',       shot: 'shot_15', off: 160, gain: -4.5, pan: 0.20 },
  // Shot 16: X-wing Cockpit POV charging Interdictor!
  { id: 'sfx_s16_grav',  src: 'sfx_gravity_well_hum.mp3',  shot: 'shot_16', off: 12,  gain: -7.5, pan: 0.0 },
  { id: 'sfx_s16_vol',   src: 'sfx_turbolaser_volley2.mp3',shot: 'shot_16', off: 72,  gain: -4.5, pan: -0.25 },
  { id: 'sfx_s16_tie',   src: 'sfx_tie_scream.mp3',        shot: 'shot_16', off: 168, gain: -4.0, pan: 0.35, doppler: { apex: sToS(1.4), speed: 150, closest: 5 } },
  // Shot 17: 181st Interceptor Chase!
  { id: 'sfx_s17_swarm', src: 'sfx_tie_swarm.mp3',         shot: 'shot_17', off: 14,  gain: -3.5, pan: -0.20 },
  { id: 'sfx_s17_xw',    src: 'sfx_xwing_flyby.mp3',       shot: 'shot_17', off: 112, gain: -4.0, pan: 0.25 },
  { id: 'sfx_s17_tb',    src: 'sfx_turbolaser_volley2.mp3',shot: 'shot_17', off: 156, gain: -4.5, pan: 0.0 },
  // Shot 18: PROTON TORPEDO LAUNCH @ f52 -> INTERDICTOR GRAVITY-WELL COLLAPSE @ f122!!
  { id: 'sfx_s18_torp',  src: 'sfx_proton_torpedo_launch.mp3', shot: 'shot_18', off: 48,  gain: -1.5, pan: -0.20 },
  { id: 'sfx_s18_coll',  src: 'sfx_interdictor_collapse.mp3',  shot: 'shot_18', off: 120, gain: +0.5, pan: 0.15 },
  { id: 'sfx_s18_imp',   src: 'sfx_hull_impacts.mp3',          shot: 'shot_18', off: 148, gain: -3.5, pan: 0.15 },
  // Shot 19: MC80B JUMP @ f142 + LUSANKYA COLOSSAL HYPERSPACE JUMP @ f222!!
  { id: 'sfx_s19_tb',    src: 'sfx_turbolaser_heavy.mp3',  shot: 'shot_19', off: 18,  gain: -5.5, pan: -0.35 },
  { id: 'sfx_s19_jmp1',  src: 'sfx_hyperspace_jump.mp3',   shot: 'shot_19', off: 132, gain: -4.0, pan: 0.25 },
  { id: 'sfx_s19_jmp2',  src: 'sfx_hyperspace_jump.mp3',   shot: 'shot_19', off: 214, gain: +0.5, pan: 0.10 },
  // Shot 20: Imperial Blockade Aftermath (slow ominous Reaper glide + quiet TIE patrol!)
  { id: 'sfx_s20_ssd',   src: 'sfx_ssd_pass.mp3',          shot: 'shot_20', off: 36,  gain: -6.5, pan: -0.20 },
  { id: 'sfx_s20_tie',   src: 'sfx_tie_scream.mp3',        shot: 'shot_20', off: 260, gain: -11.5, pan: 0.30, doppler: { apex: sToS(2.0), speed: 95, closest: 14 } },
];

for (const c of sfxCues) {
  const stem = {
    id: c.id,
    role: 'sfx',
    source: `audio/sfx/${c.src}`,
    at: fToS(shotStart[c.shot] + c.off),
    gain_db: c.gain - 3.5, // generous pre-master headroom across all 45 SFX stems!
    pan: c.pan || 0.0,
    fade_in_ms: 35,
    fade_out_ms: 140,
  };
  if (c.maxSec) stem.samples = sToS(c.maxSec);
  if (c.doppler) stem.doppler = c.doppler;
  addStem(stem);
}

// --- D. BROADCAST / THEATRICAL BS.1770-4 / EBU R128 MASTERING ---
ops.push({
  op: 'mastering.set',
  mastering: {
    loudness_lufs: -16.0,
    true_peak_dbtp: -1.5,
  },
});

fs.mkdirSync(REEL, { recursive: true });
fs.writeFileSync(path.join(REEL, 'conform.json'), JSON.stringify(conform, null, 2));
fs.writeFileSync(path.join(REEL, 'mix_ops.json'), JSON.stringify(ops, null, 2));

console.log(JSON.stringify({
  total_frames: TOTAL_FRAMES,
  duration_seconds: TOTAL_FRAMES / FPS,
  shots: SHOTS.length,
  audio_ops: ops.length,
  conform_path: path.join(REEL, 'conform.json'),
  mix_ops_path: path.join(REEL, 'mix_ops.json'),
}, null, 2));
