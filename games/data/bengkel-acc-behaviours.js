// games/data/bengkel-acc-behaviours.js: what a character does with an accessory it holds (PRD-97 phase 4).
// A behaviour is a pure function of the character's clock t (seconds) and the motion options o = { amp, tempo }
// (reduced motion: amp .3, tempo .6, gentler but not still). Every motion comes from a phase of t, so it loops
// without a seam. It returns any of:
//   grip:   { [grip index]: [dx, dy] }  a grip moved inside the item's own box (-.5..5): the hand follows it
//   pose:   { rot, about, dy }          a rigid turn of the accessory in degrees about grip `about` (else its
//                                       centre), and a lift in cells; the picture itself is never stretched
//   aim:    { gap }                     turn the item's aim point to the mouth, `gap` cells from it (microphone)
//   strike: [k0, k1]                    drum: how far each stick is lifted (0 = the tip on the head)
//   body:   { bob }                     the body lifts by bob cells (a nod on the beat)
//   talk:   true                        the mouth moves (the face's talking state)
// New behaviours: BengkelAccBehaviours.register('id', fn); an item names it as hold.act in its registry entry.
;(function () {
  'use strict'
  if (globalThis.BengkelAccBehaviours) return
  const TAU = Math.PI * 2
  const linger = (s, k) => Math.sign(s) * Math.pow(Math.abs(s), k)   // a sine whose peaks stay a little longer
  const rise = k => .5 - .5 * Math.cos(TAU * k)                       // 0 at the strike, 1 at the top, smooth both ways
  const BEAT = 60 / 100                                               // 100 beats a minute
  const acts = {
    // guitar: the lead hand (grip 0) stays on the neck; the play hand (grip 1) strums across the strings, two strokes a
    // beat; the guitar rocks 2 degrees about the neck hand and the body nods once a beat
    strum(t, o) {
      const period = BEAT / 2 / o.tempo, s = linger(Math.sin(TAU * t / period), .6), a = .18 * o.amp
      return { grip: { 1: [.68 * a * s, .73 * a * s] }, pose: { rot: 2 * o.amp * s, about: 0 }, body: { bob: -.025 * o.amp * rise(t / (BEAT / o.tempo)) } }
    },
    // microphone: turned so its head points at the mouth, .35 cell away; the mouth sings
    sing(t, o) { return { aim: { gap: .35 }, talk: true, body: { bob: -.02 * o.amp * rise(t / (BEAT / o.tempo)) } } },
    // drum: two sticks strike in turn, 2.4 strokes a second each, opposite phases
    drum(t, o) { const k = t * 2.4 * o.tempo; return { strike: [rise(k) * o.amp, rise(k + .5) * o.amp], body: { bob: -.02 * o.amp * rise(k * 2) } } },
    // trumpet, megaphone, whistle: the mouthpiece at the mouth, a small buzz
    blow(t, o) { return { aim: { gap: .08 }, talk: true, pose: { rot: Math.sin(TAU * t * 6 * o.tempo) * o.amp } } },
    // triangle: the lead hand holds the string still, the play hand taps with the beater twice a second
    strike(t, o) { const k = rise(t * 2 * o.tempo) * o.amp; return { grip: { 1: [-.06 * k, -.08 * k] } } },
    // piano: two hands press in turn, three times a second
    keys(t, o) { const p = Math.sin(TAU * t * 3 * o.tempo) * o.amp; return { grip: { 0: [0, .05 * Math.max(0, p)], 1: [0, .05 * Math.max(0, -p)] } } },
    // flag, wand, racket, baton: a wide wave about the hand
    wave(t, o) { return { pose: { rot: 14 * o.amp * Math.sin(TAU * t * .9 * o.tempo), about: 0 } } },
    // anything else held: a slow lift
    hold(t, o) { return { pose: { dy: -.03 * o.amp * rise(t * .5 * o.tempo) } } }
  }
  globalThis.BengkelAccBehaviours = {
    get: id => acts[id] || acts.hold,
    ids: () => Object.keys(acts),
    register(id, fn) { if (typeof id !== 'string' || !/^[a-z0-9-]{1,30}$/.test(id) || typeof fn !== 'function') return false; acts[id] = fn; return true }
  }
})()
