/*
 * bengkel-acc-sfx.js - soft instrument sounds for characters playing accessories
 * (Bengkel Balok). Pure Web Audio synthesis: no audio files, no network, no libraries.
 *
 * Purpose: when a character plays a guitar / drum / triangle / keys / sings / blows,
 * the game calls BengkelAccSfx.hit(act, info) on each musical event and this module
 * decides whether a sound is actually made. It is deliberately sparse so it never
 * becomes annoying:
 *
 *   - Per-act minimum gap between sounds:
 *       strum 280 ms, drum 210 ms, keys 260 ms, strike 500 ms, sing/blow 1200 ms.
 *   - Sessions: after 4 s of continuous hits for one act the act goes silent for 12 s
 *     (a rest), then a new session may start. "Continuous" means consecutive hits
 *     never more than 2.5 s apart. Tracked per act.
 *   - Global cap: at most 2 sounds in any 1 s window across all acts.
 *   - Nothing plays while document.hidden, while disabled, or without an AudioContext.
 *   - Every skipped call increments stats().skipped.
 *
 * Sound design: every note is <= 350 ms, attack >= 5 ms (linear ramp from near
 * zero), exponential release, so there are no clicks. Each voice peaks at <= 0.7
 * and is scaled by a master level of 0.10 (<= 0.12). If the user prefers reduced
 * motion the level is halved.
 *
 * API:
 *   BengkelAccSfx.hit(act, { side: 0|1, strength: 0..1, now: ms }) -> boolean
 *   BengkelAccSfx.setContext(ctx)   // game's own AudioContext, may be null
 *   BengkelAccSfx.setEnabled(bool)
 *   BengkelAccSfx.stats()           // { played, skipped }
 */
;(function () {
  'use strict'
  if (globalThis.BengkelAccSfx) return

  var MASTER = 0.1 // master level, must stay <= 0.12
  var ATTACK = 0.008 // seconds, must stay >= 0.005
  var FLOOR = 0.0001 // exponential ramps cannot reach 0

  var GAP = { strum: 280, drum: 210, keys: 260, strike: 500, sing: 1200, blow: 1200 }
  var SESSION_MS = 4000 // continuous play allowed before a rest (owner: "tidak terus-terusan")
  var REST_MS = 12000 // silence after a session
  var CONTINUOUS_MS = 2500 // hits closer than this belong to the same session
  var GLOBAL_WINDOW_MS = 1000
  var GLOBAL_MAX = 2 // a guitar and a drum together saturated 4 a second: too busy (v66.20 play gate F1)

  // C major then G major arpeggio, one note per strum hit.
  var CHORD_NOTES = [
    261.63, 329.63, 392.0, 523.25, 392.0, 329.63, // C4 E4 G4 C5 G4 E4
    196.0, 246.94, 293.66, 392.0, 293.66, 246.94 // G3 B3 D4 G4 D4 B3
  ]
  // C major pentatonic, C5 D5 E5 G5 A5.
  var PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0]

  var ctx = null
  var enabled = true
  var played = 0
  var skipped = 0
  var recent = [] // timestamps (ms) of the last sounds, for the global cap
  var acts = {} // per act: { lastPlay, lastHit, sessionStart, restUntil }
  var chordIdx = 0
  var keyIdx = 0
  var noiseBuf = null
  var noiseBufCtx = null

  function clamp01(v) {
    v = +v
    if (!(v >= 0)) return 0
    return v > 1 ? 1 : v
  }

  function reducedMotion() {
    try {
      return typeof globalThis.matchMedia === 'function' &&
        !!globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches
    } catch (e) {
      return false
    }
  }

  function pageHidden() {
    try {
      return typeof document !== 'undefined' && !!document.hidden
    } catch (e) {
      return false
    }
  }

  // ---- low-level voice helpers -------------------------------------------

  // Gain node with a click-free envelope: ramp up over ATTACK, exponential release.
  // peak is the final linear amplitude, dur the total note length in seconds.
  function envelope(c, t, peak, dur, level) {
    var g = c.createGain()
    var p = Math.max(FLOOR * 2, peak * level)
    g.gain.setValueAtTime(FLOOR, t)
    g.gain.linearRampToValueAtTime(p, t + ATTACK)
    g.gain.exponentialRampToValueAtTime(FLOOR, t + dur)
    g.connect(c.destination)
    return g
  }

  function osc(c, type, freq, t, stopAt, dest) {
    var o = c.createOscillator()
    o.type = type
    o.frequency.setValueAtTime(freq, t)
    o.connect(dest)
    o.start(t)
    o.stop(stopAt)
    return o
  }

  function lowpass(c, freq, dest) {
    var f = c.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.setValueAtTime(freq, c.currentTime)
    f.connect(dest)
    return f
  }

  function getNoise(c) {
    if (noiseBuf && noiseBufCtx === c) return noiseBuf
    var rate = c.sampleRate || 44100
    var n = Math.max(1, Math.floor(rate * 0.12))
    var buf = c.createBuffer(1, n, rate)
    var data = buf.getChannelData(0)
    for (var i = 0; i < n; i++) data[i] = Math.random() * 2 - 1
    noiseBuf = buf
    noiseBufCtx = c
    return buf
  }

  // ---- voices -------------------------------------------------------------

  function voiceStrum(c, t, s, level) {
    var f0 = CHORD_NOTES[chordIdx % CHORD_NOTES.length]
    chordIdx++
    var dur = 0.34
    var env = envelope(c, t, 0.45 * s, dur, level)
    var lp = lowpass(c, 2500, env)
    // Three quick detuned partials give a plucked, slightly chorused body.
    osc(c, 'triangle', f0, t, t + dur + 0.02, lp)
    osc(c, 'triangle', f0 * 1.004, t, t + dur + 0.02, lp)
    osc(c, 'sawtooth', f0 * 0.997, t, t + dur + 0.02, lp)
    // The filter closes fast after the pluck so the tail is mellow.
    lp.frequency.exponentialRampToValueAtTime(600, t + dur)
  }

  function voiceDrum(c, t, s, side, level) {
    var body, dur
    if (side === 1) {
      // Soft tom: sine with a pitch drop.
      dur = 0.28
      body = envelope(c, t, 0.7 * s, dur, level)
      var o = osc(c, 'sine', 120, t, t + dur + 0.02, body)
      o.frequency.exponentialRampToValueAtTime(70, t + 0.16)
      return
    }
    // Soft snare: short filtered noise burst plus a 180 Hz body.
    dur = 0.12
    var nGain = envelope(c, t, 0.55 * s, dur, level)
    var bp = c.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(2200, t)
    bp.connect(nGain)
    var src = c.createBufferSource()
    src.buffer = getNoise(c)
    src.connect(bp)
    src.start(t)
    src.stop(t + dur + 0.02)
    body = envelope(c, t, 0.45 * s, 0.1, level)
    osc(c, 'sine', 180, t, t + 0.12, body)
  }

  function voiceStrike(c, t, s, level) {
    var dur = 0.34
    var env = envelope(c, t, 0.18 * s, dur, level)
    osc(c, 'sine', 2600, t, t + dur + 0.02, env)
  }

  function voiceKeys(c, t, s, level) {
    var f = PENTATONIC[keyIdx % PENTATONIC.length]
    keyIdx = (keyIdx + 1 + Math.floor(Math.random() * 3)) % PENTATONIC.length
    var dur = 0.3
    var env = envelope(c, t, 0.4 * s, dur, level)
    osc(c, 'triangle', f, t, t + dur + 0.02, env)
    var env2 = envelope(c, t, 0.12 * s, 0.2, level)
    osc(c, 'sine', f * 2, t, t + 0.22, env2)
  }

  function voiceHum(c, t, s, base, level) {
    var dur = 0.25
    var env = envelope(c, t, 0.3 * s, dur, level)
    var o = osc(c, 'sine', base, t, t + dur + 0.02, env)
    // Slow vibrato: 5 Hz LFO, +/- 4 Hz.
    var lfo = c.createOscillator()
    var depth = c.createGain()
    lfo.type = 'sine'
    lfo.frequency.setValueAtTime(5, t)
    depth.gain.setValueAtTime(4, t)
    lfo.connect(depth)
    depth.connect(o.frequency)
    lfo.start(t)
    lfo.stop(t + dur + 0.02)
  }

  function play(act, side, strength) {
    var c = ctx
    var t = c.currentTime + 0.005
    var level = MASTER * (reducedMotion() ? 0.5 : 1)
    var s = 0.6 + 0.4 * clamp01(strength)
    switch (act) {
      case 'strum': voiceStrum(c, t, s, level); break
      case 'drum': voiceDrum(c, t, s, side, level); break
      case 'strike': voiceStrike(c, t, s, level); break
      case 'keys': voiceKeys(c, t, s, level); break
      case 'sing': voiceHum(c, t, s, 330, level); break
      case 'blow': voiceHum(c, t, s, 440, level); break
      default: return false
    }
    return true
  }

  // ---- public API ---------------------------------------------------------

  function skip() {
    skipped++
    return false
  }

  function hit(act, info) {
    if (!enabled || !ctx || pageHidden()) return skip()
    if (!Object.prototype.hasOwnProperty.call(GAP, act)) return skip()

    var now = info && typeof info.now === 'number' && isFinite(info.now) ? info.now : Date.now()
    var side = info && info.side === 1 ? 1 : 0
    var strength = info ? info.strength : 0.7

    var a = acts[act]
    if (!a) a = acts[act] = { lastPlay: -Infinity, lastHit: -Infinity, sessionStart: -Infinity, restUntil: -Infinity }

    // Session tracking runs on every hit, played or not.
    if (now < a.restUntil) return skip() // resting: hits during a rest do not extend it
    if (now - a.lastHit > CONTINUOUS_MS || now < a.lastHit) a.sessionStart = now
    a.lastHit = now
    if (now - a.sessionStart >= SESSION_MS) {
      a.restUntil = now + REST_MS
      a.lastHit = -Infinity // the next hit after the rest opens a fresh session
      return skip()
    }

    if (now - a.lastPlay < GAP[act]) return skip()

    // Global cap: at most GLOBAL_MAX sounds in any GLOBAL_WINDOW_MS window.
    var kept = []
    for (var i = 0; i < recent.length; i++) {
      if (now - recent[i] < GLOBAL_WINDOW_MS && recent[i] <= now) kept.push(recent[i])
    }
    recent = kept
    if (recent.length >= GLOBAL_MAX) return skip()

    // A suspended context would queue sounds and release them as a burst: ask it to
    // wake up (needs a user gesture, which the game normally already has) and skip.
    if (ctx.state === 'suspended') {
      try { if (typeof ctx.resume === 'function') ctx.resume() } catch (e) { /* ignore */ }
      return skip()
    }

    try {
      if (!play(act, side, strength)) return skip()
    } catch (e) {
      return skip()
    }
    a.lastPlay = now
    recent.push(now)
    played++
    return true
  }

  globalThis.BengkelAccSfx = {
    hit: hit,
    setContext: function (c) {
      ctx = c || null
      noiseBuf = null
      noiseBufCtx = null
    },
    setEnabled: function (on) {
      enabled = !!on
    },
    stats: function () {
      return { played: played, skipped: skipped }
    }
  }
})()
