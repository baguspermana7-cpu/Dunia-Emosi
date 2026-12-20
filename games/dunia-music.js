/* games/dunia-music.js — window.DuniaMusic: background music that loops with no seam and never overlaps another track
 * (owner 2026-10-18: Mojo theme on the menus, "Life Is a Highway" for the film racers, "Nothing Can Stop Me Now" for
 * Blippi's air race; 40-60 % volume; "loop deliver dengan sempurna").
 *
 *   var m = DuniaMusic.track(src, { vol: 0.5 })   // one per song
 *   var m = DuniaMusic.track([srcA, srcB], { vol: 0.25 })   // two songs taking turns, A B A B ... (v66.14, Bengkel)
 *   m.want(bool)        // play / fade out (call it as often as you like; it is idempotent)
 *   m.duck(k)           // 0..1 multiplier (e.g. under a narrator's voice)
 *   m.state()           // { playing, vol, t, src }
 *
 * The files are prepared by tools/make-music-loop.py: the tail is crossfaded into the head, so the last sample flows
 * into the first. An <audio loop> still clicks or gaps at the wrap (decoder padding), so each track runs TWO players
 * and hands over 0.35 s before the end with an equal-power crossfade -- the wrap is inaudible.
 * One track at a time: wanting a track fades every other DuniaMusic track out first (no two songs at once).
 * Playback starts after the first tap (autoplay rule); a hidden tab pauses everything.
 *
 * v66.16 strict devices (iPad/iPhone Safari, Android app WebViews): play() is allowed only inside a tap's own handler,
 * and each <audio> needs its own first start there; a play() from the 100 ms timer was refused without any error, so the
 * owner heard nothing. Every tap now starts the wanted player inside the handler and primes the other player muted.
 * iOS also keeps audio.volume at 1, so there the level goes through a Web Audio gain node instead.
 */
;(function (W, D) {
  'use strict'
  if (W.DuniaMusic) return
  var tracks = [], gesture = false, HAND = 0.35, ctx = null
  var fixedVol = (function () { try { var a = new Audio(); a.volume = 0.5; return Math.abs(a.volume - 0.5) > 0.01 } catch (e) { return false } })()
  function level (a, v) { if (a.__dmGain) a.__dmGain.gain.value = v; else a.volume = v }
  function route (a) {   // iOS only: the element's volume is read-only, so its level goes through a gain node
    if (!fixedVol || a.__dmGain) return
    try {
      var AC = W.AudioContext || W.webkitAudioContext
      ctx = ctx || new AC()
      var g = ctx.createGain(); g.gain.value = 0
      ctx.createMediaElementSource(a).connect(g); g.connect(ctx.destination)
      a.__dmGain = g
    } catch (e) {}
  }
  function unlock () {   // runs inside the tap itself: the only moment a strict device lets a player start
    gesture = true
    if (ctx && ctx.state === 'suspended' && ctx.resume) ctx.resume().catch(function () {})
    for (var i = 0; i < tracks.length; i++) tracks[i].unlock()
  }
  ;['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { W.addEventListener(ev, function () { gesture = true }, { capture: true, passive: true }) })
  ;['pointerup', 'touchend', 'click', 'keydown'].forEach(function (ev) { W.addEventListener(ev, unlock, { capture: true, passive: true }) })
  function track (src, o) {
    o = o || {}
    var A = [new Audio(), new Audio()], cur = 0, vol = 0, wantOn = false, duck = 1, xf = -1, base = o.vol == null ? 0.5 : o.vol
    // two songs: each player holds one, so every hand-over at the end of a file switches song (one or two songs only)
    A.forEach(function (a, i) { a.preload = 'auto'; a.src = Array.isArray(src) ? src[i % src.length] : src; a.volume = 0 })
    function play (a) { var p = a.play(); if (p && p.catch) p.catch(function () {}) }
    var T = {
      unlock: function () {
        A.forEach(function (a, i) {
          route(a)
          if (a.__dmOk) return
          if (i === cur && wantOn && !D.hidden) { a.__dmOk = true; var q = a.play(); if (q && q.catch) q.catch(function () { a.__dmOk = false }); return }   // the wanted song starts in the tap
          a.__dmOk = true; a.muted = true   // the other player: a silent start and stop now, so the timer may start it later
          var p = a.play()
          var done = function () { if (a !== A[cur] || !wantOn) { a.pause(); a.currentTime = 0 } a.muted = false }
          if (p && p.then) p.then(done, function () { a.muted = false; a.__dmOk = false }); else done()
        })
      },
      want: function (v) {
        v = !!v
        if (v && !wantOn) tracks.forEach(function (t) { if (t !== T) t.want(false) })   // one song at a time
        wantOn = v
      },
      duck: function (k) { duck = Math.max(0, Math.min(1, k)) },
      // out = the level actually applied to the playing element (the gain node on iOS)
      state: function () { var a = A[cur]; return { playing: !a.paused, vol: +vol.toFixed(2), out: +(a.__dmGain ? a.__dmGain.gain.value : a.volume).toFixed(2), t: +a.currentTime.toFixed(1), src: a.src.split('/').pop().split('?')[0] } },
      tick: function () {
        var on = wantOn && gesture && !D.hidden
        var target = on ? base * duck : 0
        vol += (target - vol) * 0.16; if (Math.abs(target - vol) < 0.004) vol = target
        var a = A[cur], b = A[1 - cur]
        if (on && a.paused) play(a)
        // hand over to the other player just before the end of the file (equal-power crossfade, HAND seconds)
        var d = a.duration
        if (on && d && isFinite(d) && xf < 0 && a.currentTime > d - HAND) { xf = 0; b.currentTime = 0; play(b) }
        if (xf >= 0) {
          xf = Math.min(1, xf + 0.1 / HAND)
          level(a, vol * Math.cos(xf * Math.PI / 2)); level(b, vol * Math.sin(xf * Math.PI / 2))
          if (xf >= 1) { a.pause(); a.currentTime = 0; cur = 1 - cur; xf = -1 }
        } else { level(a, Math.max(0, Math.min(1, vol))); if (!b.paused && !b.muted) b.pause() }
        if (!on && vol <= 0.003) { A.forEach(function (x) { if (!x.paused) x.pause() }) }
      }
    }
    tracks.push(T)
    return T
  }
  setInterval(function () { for (var i = 0; i < tracks.length; i++) tracks[i].tick() }, 100)
  D.addEventListener('visibilitychange', function () { for (var i = 0; i < tracks.length; i++) tracks[i].tick() })
  W.DuniaMusic = { track: track, all: function () { return tracks } }
})(window, document)
