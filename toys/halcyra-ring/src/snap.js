// snap.js — render the live scene. params: {out, preset, w, h, samples, view}
const o = { path: params.out, preset: params.preset ?? 'workbench', width: params.w ?? 960, height: params.h ?? 402, attach: 'none' };
if (params.samples) o.samples = params.samples;
if (params.view) o.view = params.view;
if (params.engine) o.engine = params.engine;
if ((params.preset ?? 'workbench') === 'scene') o.device = 'GPU';
const r = await ba.render.frame(o);
return { path: r.path, ms: r.render_ms, luma: r.stats?.mean_luma, clipped: r.stats?.clipped_pct, device: r.device };
