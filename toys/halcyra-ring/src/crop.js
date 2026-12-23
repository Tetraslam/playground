// crop.js: render one region at final pixel density. params: {out, box:[x0,x1,y0,y1] in 0..1 from bottom-left, samples}
const r = C.scene.render, [x0, x1, y0, y1] = params.box;
r.use_border = true; r.use_crop_to_border = true;
r.border_min_x = x0; r.border_max_x = x1; r.border_min_y = y0; r.border_max_y = y1;
let out;
try { out = await ba.render.frame({ path: params.out, width: 3840, height: 1608, samples: params.samples ?? 32, device: 'GPU', attach: 'none' }); }
finally { r.use_border = false; r.use_crop_to_border = false; }
return { path: out.path, ms: out.render_ms };
