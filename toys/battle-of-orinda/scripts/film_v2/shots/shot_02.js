import { stage } from './act1.js';

const FRAMES = 240;
const { flight, dolly, env, bounce, finish } = await stage('shot_02', FRAMES, { shutter: 0.31 });
env.moon.location = [745, 4200, 523];
bounce([-24, -49, -12], [-12, 83, 15], 190000, 130);
env.rimObj.data.energy = 0.94;
flight('reaper', [-53, 101, 21], [27, 67, 6], 0.53);
flight('isd2', [-61, 133, 8], [16, 100, -6], 0.48);
flight('isd2', [-10, 164, 44], [67, 131, 30], 0.42);
flight('isd2', [-9, 125, 2], [68, 92, -12], 0.51);
flight('tie_interceptor', [-43, 36, 4.5], [45, 7, -4.5], 0.47);
flight('tie_interceptor', [-49, 39, 6], [39, 10, -3], 0.67);
dolly(
  [1, [0, 0, 0], [-12, 100, 8], 32, -0.04],
  [120, [2, 5, 1], [0, 105, 10], 33, 0],
  [FRAMES, [6, 8, 1], [24, 108, 12], 34, 0.035],
);
return await finish(params.mode);
