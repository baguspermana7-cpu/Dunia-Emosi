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
    // the two Mojo pictures are the gate's fixtures (qa-prd90-flow); no Mojo screen shows them yet (Pegunungan plays on
    // 'rockslide'), so they are mounted nowhere until a level uses them
    'mojo-bg/waterfall-port': { img: [504, 1007], spots: [
      { kind: 'waterfall', top: [0.158, 0.212, 0.415], bottom: [0.17, 0.235, 0.535], lip: 0.12, pool: [0.21, 0.55, 0.07, 0.018], prism: true },
      { kind: 'waterfall', top: [0.100, 0.122, 0.41], bottom: [0.104, 0.128, 0.50], lip: 0.1, speed: 0.8, seed: 2 },
      { kind: 'waterfall', top: [0.488, 0.530, 0.386], bottom: [0.485, 0.528, 0.43], lip: 0.1, speed: 0.6, seed: 5 }
    ] }
  }
})(typeof window !== 'undefined' ? window : globalThis)
