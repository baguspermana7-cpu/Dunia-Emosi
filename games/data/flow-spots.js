/* games/data/flow-spots.js — where the flowing surfaces are in each painted background (PRD-90). Coordinates are
 * fractions of the picture (0..1), measured on the picture itself (pixel scan for the blue-white water, then checked
 * by eye on a zoomed crop); `img` is the picture's own size so DuniaFlow maps them with the CSS "cover, centre" fit.
 * Gate W1 (tools/qa-prd90-flow.mjs) re-checks that every spot covers painted water/lava, so a new picture with stale
 * numbers fails instead of floating a waterfall over a cliff.
 *   top / bottom: [x left, x right, y]   pool: [cx, cy, rx, ry]   lip: share of the fall that bends over the edge
 *   mist: puffs at the foot (default: only where there is a pool)   prism: the one faint bow (one per picture)
 */
;(function (W) {
  'use strict'
  W.DuniaFlowSpots = {
    'mojo-bg/waterfall-land': { img: [967, 595], spots: [
      { kind: 'waterfall', top: [0.155, 0.205, 0.375], bottom: [0.166, 0.222, 0.588], lip: 0.12 },   // its foot is behind the tree: no pool, no mist
      { kind: 'waterfall', top: [0.244, 0.288, 0.395], bottom: [0.238, 0.31, 0.625], lip: 0.12, pool: [0.274, 0.66, 0.07, 0.035], seed: 3, prism: true },
      { kind: 'waterfall', top: [0.500, 0.528, 0.35], bottom: [0.489, 0.522, 0.495], lip: 0.1, speed: 0.7, seed: 5 }
    ] },
    // Duel Kartu water gym (Misty): an underwater hall; two big see-through cascades at the sides and two curtains behind
    // the arches. They pour into the sea, so no pool, no mist and no bow.
    'gym/water_m': { img: [893, 1600], spots: [
      { kind: 'waterfall', top: [0.072, 0.124, 0.556], bottom: [0.078, 0.126, 0.735], lip: 0.1, gain: 0.6, mist: false },
      { kind: 'waterfall', top: [0.875, 0.935, 0.556], bottom: [0.872, 0.925, 0.735], lip: 0.1, gain: 0.6, mist: false, seed: 4 },
      { kind: 'waterfall', top: [0.135, 0.205, 0.345], bottom: [0.15, 0.21, 0.44], lip: 0.12, gain: 0.45, mist: false, speed: 0.8, seed: 2 },
      { kind: 'waterfall', top: [0.79, 0.86, 0.345], bottom: [0.785, 0.845, 0.44], lip: 0.12, gain: 0.45, mist: false, speed: 0.8, seed: 6 }
    ] },
    // PRD-90 phase 3: the fire gym (Kiawe, Red: Wela Volcano / Mt. Silver) — lava pours from the sky band above the
    // hall (the picture's top 14 % is a grey band, so every fall starts at y 0.145). Measured by a row scan for
    // bright lava (r > 225, g > 95, b < 120), widest first so the gate's W2/W4 read a fall that is wide on a phone.
    // Two falls splash into the lava pools at y 0.29; the thin ones end on the ridge (no pool, so no smoke puff).
    'gym/volcano_m': { img: [893, 1600], spots: [
      { kind: 'lavafall', top: [0.773, 0.827, 0.145], bottom: [0.766, 0.828, 0.284], lip: 0.04, pool: [0.79, 0.292, 0.026, 0.006], gain: 0.85 },
      { kind: 'lavafall', top: [0.557, 0.575, 0.145], bottom: [0.558, 0.574, 0.284], lip: 0.04, pool: [0.575, 0.292, 0.035, 0.006], gain: 0.85, speed: 0.9, seed: 3 },
      { kind: 'lavafall', top: [0.128, 0.148, 0.145], bottom: [0.128, 0.150, 0.212], lip: 0.04, gain: 0.8, speed: 0.8, seed: 5 },
      { kind: 'lavafall', top: [0.316, 0.329, 0.205], bottom: [0.316, 0.329, 0.272], lip: 0.04, gain: 0.8, speed: 0.7, seed: 7 }
    ] },
    // Garasi Tempur 'Gunung Api' (PRD-90 phase 3, v66.3): the picture's lava falls, measured by row scans of bright lava
    // (r > 190, r > b + 70). Land: the big cascade on the left (two parts: it pours out, then falls behind the tower), the
    // skull's mouth and the fall under it, one on the right. Portrait: the skull's mouth. The canvas sits inside the
    // parallax layer (.px-bg), so the falls move with the picture.
    'gt-arena/gunung-api-land': { img: [2000, 1388], spots: [
      { kind: 'lavafall', top: [0.040, 0.085, 0.170], bottom: [0.065, 0.100, 0.300], lip: 0.1, speed: 0.9 },
      { kind: 'lavafall', top: [0.075, 0.100, 0.300], bottom: [0.078, 0.115, 0.430], lip: 0.03, pool: [0.10, 0.445, 0.025, 0.007], seed: 2 },
      { kind: 'lavafall', top: [0.558, 0.598, 0.270], bottom: [0.558, 0.595, 0.340], lip: 0.12, pool: [0.577, 0.343, 0.022, 0.005], speed: 0.8, seed: 3 },
      { kind: 'lavafall', top: [0.562, 0.584, 0.355], bottom: [0.562, 0.584, 0.460], lip: 0.04, pool: [0.574, 0.462, 0.018, 0.004], gain: 0.85, seed: 5 },
      { kind: 'lavafall', top: [0.800, 0.815, 0.280], bottom: [0.810, 0.830, 0.350], lip: 0.05, gain: 0.85, speed: 0.7, seed: 7 }
    ] },
    'gt-arena/gunung-api-port': { img: [990, 2000], spots: [
      { kind: 'lavafall', top: [0.425, 0.545, 0.282], bottom: [0.415, 0.555, 0.330], lip: 0.12, speed: 0.8 }
    ] },
    // Garasi Tempur Kanyon Lava (v66.7): the three lava falls of the landscape picture: the cascade over the top of
    // the cliff behind the logo, the upper left fall, the right fall. Measured with W1's lava rule: .74 / .96 / .80;
    // the lower left segment wiggles (.62-.67) and is left out. Its white waterfalls are streaks of white with dark
    // gaps (W1 water .39-.69): a smooth sheet would paint the gaps, so they stay still. The portrait picture has only
    // such waterfalls: no flow there, and its pixel lava band stays.
    'gt-arena/kanyon-lava-land': { img: [2000, 1384], spots: [
      { kind: 'lavafall', top: [0.470, 0.525, 0.045], bottom: [0.475, 0.520, 0.120], lip: 0.1, speed: 0.8 },
      { kind: 'lavafall', top: [0.344, 0.358, 0.140], bottom: [0.341, 0.354, 0.190], lip: 0.05, seed: 2 },
      { kind: 'lavafall', top: [0.576, 0.589, 0.205], bottom: [0.576, 0.590, 0.290], lip: 0.05, speed: 0.9, seed: 3 }
    ] },
    // PRD-90 phase 4b (v66.6): Garasi Tempur Bawah Laut is an arena under the sea with a sand floor, so the caustic
    // net lies on that floor (strongest at the start grid, fading up toward the surface) and light shafts come down
    // from the top. It replaces the pixel wave band (garasi-tempur.js weather()).
    'gt-arena/bawah-laut-land': { img: [2000, 1447], spots: [
      { kind: 'caustics', rect: [0, 0, 1, 1], floor: 0.7, rays: 4, gain: 0.9 }
    ] },
    'gt-arena/bawah-laut-port': { img: [990, 2000], spots: [
      { kind: 'caustics', rect: [0, 0, 1, 1], floor: 0.78, rays: 3, gain: 0.85, seed: 3 }
    ] },
    // PRD-90 phase 5 (v66.6): Timmy Kapal's home picture (scene 'harbor-dawn'), laid out 'center bottom / cover'. The
    // quad is the harbour water between the far boats' waterline and the near dock edge (which slopes down to the right);
    // sun = the sun's column, where the glints gather. The picture masks the posts and boats standing in it.
    'tk-scene/sunset-port-land': { img: [2000, 1354], spots: [
      { kind: 'sea', quad: [[0.30, 0.575], [1.0, 0.575], [1.0, 0.725], [0.30, 0.625]], sun: 0.60 }
    ] },
    'tk-scene/sunset-port-port': { img: [870, 2000], spots: [
      { kind: 'sea', quad: [[0.38, 0.558], [1.0, 0.55], [1.0, 0.685], [0.38, 0.585]], sun: 0.775 }
    ] },
    // the two Mojo pictures are the gate's fixtures (qa-prd90-flow); no Mojo screen shows them yet (Pegunungan plays on
    // 'rockslide'), so they are mounted nowhere until a level uses them
    'mojo-bg/waterfall-port': { img: [504, 1007], spots: [
      { kind: 'waterfall', top: [0.158, 0.212, 0.415], bottom: [0.17, 0.235, 0.535], lip: 0.12, pool: [0.21, 0.55, 0.07, 0.018], prism: true },
      { kind: 'waterfall', top: [0.100, 0.122, 0.41], bottom: [0.104, 0.128, 0.50], lip: 0.1, speed: 0.8, seed: 2 },
      { kind: 'waterfall', top: [0.488, 0.530, 0.386], bottom: [0.485, 0.528, 0.43], lip: 0.1, speed: 0.6, seed: 5 }
    ] }
  }
})(typeof window !== 'undefined' ? window : globalThis)
