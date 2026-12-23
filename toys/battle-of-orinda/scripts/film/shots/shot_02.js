// SHOT 02 (0:07-0:17, 240 frames @ 24fps): REAPER ARRIVES LIKE A SHADOW
// Classic A New Hope / Rogue One low-angle upward gaze! The 19-km Executor-class Reaper glides
// relentlessly overhead from upper-left to lower-right, flanked by three ISD-IIs eclipsing Orinda's moon.
// Dialogue (Pellaeon): "Twelve years since Endor... and the New Republic still mistakes our patience for surrender."
import { initShotScene, keyCameraTrack, keyShipTrack, addInstance, FILM_DIR } from '../film_common.js';
import { buildExecutorSSD, buildISD2, buildTIEInterceptor181 } from '../film_assets.js';

const SHOT = 'shot_02';
const FRAMES = 240;
const samples = (typeof params !== 'undefined' && params.samples) || 48;
const mode = (typeof params !== 'undefined' && params.mode) || 'preview';

const { C, cols, mats, cam } = await initShotScene({
  width: 1920,
  height: 804,
  frameStart: 1,
  frameEnd: FRAMES,
  samples,
  lens: 28.0,
  motionBlur: true,
});

// Colossal Reaper gliding ominously overhead from port-aft toward starboard-bow!
// Calibrated roll (0.24) lets Orinda's star rake crisply across Reaper's sunken city-sprawl & prow!
const reaper = await buildExecutorSSD('S02_Reaper', mats, cols.imp, { length: 120, isRepublic: false, seed: 1983 });
keyShipTrack(reaper, [
  { frame: 1, loc: [-78, 86, 44], fwd: [0.88, -0.34, -0.18], roll: 0.24 },
  { frame: FRAMES, loc: [-12, 60, 30], fwd: [0.88, -0.34, -0.18], roll: 0.20 },
]);

// Three Imperial II-class Star Destroyers in crisp flanking wedge echelon!
const isd1 = await buildISD2('S02_ISD1', mats, cols.imp, { length: 24, seed: 1601 });
keyShipTrack(isd1, [
  { frame: 1, loc: [-52, 22, 16], fwd: [0.88, -0.34, -0.18], roll: 0.32 },
  { frame: FRAMES, loc: [18, -4, 4], fwd: [0.88, -0.34, -0.18], roll: 0.28 },
]);
const isd2 = addInstance(isd1, 'S02_ISD2', cols.imp, [-118, 128, 66], [0.88, -0.34, -0.18], 0.30, 0.95);
keyShipTrack(isd2, [
  { frame: 1, loc: [-118, 128, 66], fwd: [0.88, -0.34, -0.18], roll: 0.30 },
  { frame: FRAMES, loc: [-54, 102, 54], fwd: [0.88, -0.34, -0.18], roll: 0.30 },
]);
const isd3 = addInstance(isd1, 'S02_ISD3', cols.imp, [-20, 148, 72], [0.88, -0.34, -0.18], 0.22, 0.92);
keyShipTrack(isd3, [
  { frame: 1, loc: [-20, 148, 72], fwd: [0.88, -0.34, -0.18], roll: 0.22 },
  { frame: FRAMES, loc: [44, 122, 60], fwd: [0.88, -0.34, -0.18], roll: 0.22 },
]);

// Patrol pair of 181st TIE Interceptors sweeping gracefully beneath Reaper's bow for scale!
const tie = await buildTIEInterceptor181('S02_TIE1', mats, cols.imp, { scale: 0.95 });
keyShipTrack(tie, [
  { frame: 1, loc: [-42, -32, 12], fwd: [0.88, -0.28, -0.14], roll: 0.45 },
  { frame: FRAMES, loc: [62, -62, -2], fwd: [0.88, -0.28, -0.14], roll: 0.30 },
]);
const tie2 = addInstance(tie, 'S02_TIE2', cols.imp, [-47, -28, 14.5], [0.88, -0.28, -0.14], 0.42, 0.92);
keyShipTrack(tie2, [
  { frame: 1, loc: [-47, -28, 14.5], fwd: [0.88, -0.28, -0.14], roll: 0.42 },
  { frame: FRAMES, loc: [57, -58, 0.5], fwd: [0.88, -0.28, -0.14], roll: 0.28 },
]);

// Slow majestic low-angle dolly tilting UP at Reaper's towering dagger bow & city-sprawl!
keyCameraTrack(cam, [
  { frame: 1, loc: [18, -56, -4], target: [-38, 66, 36], roll: -0.04, lens: 28 },
  { frame: FRAMES, loc: [4, -64, 4], target: [-6, 62, 26], roll: 0.02, lens: 31 },
], { interp: 'BEZIER' });

C.view_layer.update();
const blendPath = `${FILM_DIR}/shots/${SHOT}.blend`;
await ba.session.save({ path: blendPath });

if (mode === 'preview' || mode === 'workbench') {
  const sheet = await ba.render.contact_sheet({
    path: `${FILM_DIR}/previews/${SHOT}_${mode}.png`,
    preset: mode === 'workbench' ? 'workbench' : 'scene',
    device: 'GPU',
    tile_width: 960,
    tile_height: 402,
    frames: [1, 120, 238],
  });
  return { shot: SHOT, blend: blendPath, preview: sheet.path };
}
return { shot: SHOT, blend: blendPath, frames: FRAMES };
