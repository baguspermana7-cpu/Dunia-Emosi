/* film-mute.js — PRD-61 (owner 2026-11-28: where a voice speaks there is always a visible mute / unmute button).
 * The film games are vendored builds with recorded voice-over, music and effects and no sound switch of their own.
 * This file is the first script of every games/film/<slug>/index.html. It makes the game obey the one sound setting
 * ('dunia-emosi-sound' = 'off' is muted) without touching the game's code:
 *   - Web Audio: every connection to the speakers is routed through one gain per AudioContext (0 when muted);
 *   - <audio> / <video>: every element that plays is muted while the setting is off.
 * film-play.html draws the button and calls DuniaFilmMute.apply() after a tap; a change made in another tab arrives
 * through the storage event. Opened on its own (not framed), the page draws the button itself.
 *   DuniaFilmMute.apply()   re-reads the setting and applies it        DuniaFilmMute.muted()   true while muted
 */
;(function (W) {
  'use strict'
  if (!W || W.DuniaFilmMute) return
  var KEY = 'dunia-emosi-sound', gains = [], media = []

  var NO_BUTTON = false; try { NO_BUTTON = W.document.currentScript.getAttribute('data-button') === 'off' } catch (e) { /* no tag to read: keep the button */ }
  function muted () { try { return W.localStorage.getItem(KEY) === 'off' } catch (e) { return false } }

  // one gain between the game and the speakers of each context, made the first time the game connects to them
  function master (dest, conn) {
    var ctx = dest.context, g = ctx.__duniaGain
    if (!g) {
      g = ctx.createGain(); g.__duniaMaster = true; g.gain.value = muted() ? 0 : 1
      conn.call(g, dest); ctx.__duniaGain = g; gains.push(g)
    }
    return g
  }
  var AN = W.AudioNode, AD = W.AudioDestinationNode
  if (AN && AD && AN.prototype.connect) {
    var conn = AN.prototype.connect, disc = AN.prototype.disconnect
    AN.prototype.connect = function (dest) {
      if (dest instanceof AD && !this.__duniaMaster) {
        var a = Array.prototype.slice.call(arguments); a[0] = master(dest, conn)
        conn.apply(this, a); return dest
      }
      return conn.apply(this, arguments)
    }
    AN.prototype.disconnect = function (dest) {
      if (dest instanceof AD && !this.__duniaMaster && dest.context.__duniaGain) {
        var a = Array.prototype.slice.call(arguments); a[0] = dest.context.__duniaGain
        return disc.apply(this, a)
      }
      return disc.apply(this, arguments)
    }
  }

  var HM = W.HTMLMediaElement
  if (HM && HM.prototype.play) {
    var play = HM.prototype.play
    HM.prototype.play = function () {
      if (media.indexOf(this) < 0) media.push(this)
      if (muted() && !this.muted) { this.muted = true; this.__duniaMuted = true }
      return play.apply(this, arguments)
    }
  }

  function apply () {
    var m = muted(), i
    for (i = 0; i < gains.length; i++) try { gains[i].gain.value = m ? 0 : 1 } catch (e) { /* a closed context */ }
    for (i = 0; i < media.length; i++) {
      var el = media[i]
      if (m) { if (!el.muted) { el.muted = true; el.__duniaMuted = true } }
      else if (el.__duniaMuted) { el.muted = false; el.__duniaMuted = false }   // only what this file muted
    }
    if (btn) draw()
  }
  W.addEventListener('storage', function (e) { if (!e.key || e.key === KEY) apply() })

  // not framed by film-play.html: the page shows its own button
  var btn = null
  var ICON = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>'
  function draw () {
    var m = muted()
    btn.innerHTML = ICON + (m ? '<path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'
      : '<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>') + '</svg>'
    btn.setAttribute('aria-pressed', m ? 'true' : 'false')
    btn.setAttribute('aria-label', m ? 'Suara mati, ketuk untuk menyalakan' : 'Suara nyala, ketuk untuk mematikan')
  }
  function own () {
    var D = W.document; if (btn || !D.body) return
    btn = D.createElement('button'); btn.type = 'button'; btn.id = 'dunia-film-mute'
    btn.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top,0px) + 10px);right:calc(env(safe-area-inset-right,0px) + 10px);z-index:2147483000;' +
      'width:52px;height:52px;display:flex;align-items:center;justify-content:center;padding:0;border:0;border-radius:16px;cursor:pointer;' +
      'color:#3a2b12;background:#ffe08a;box-shadow:0 4px 0 #d9a92e,0 8px 18px rgba(0,0,0,.5)'
    btn.addEventListener('click', function (e) {
      e.stopPropagation()
      try { var next = W.localStorage.getItem(KEY) === 'off' ? 'on' : 'off'; W.localStorage.setItem(KEY, next) } catch (err) { /* private mode: nothing to keep */ }
      apply()
    })
    draw(); D.body.appendChild(btn)
  }
  var framed = false; try { framed = W.top !== W } catch (e) { framed = true }
  // data-button="off": a page that brings its own button (page-mute.js) uses only the muting
  if (!framed && !NO_BUTTON) { if (W.document.body) own(); else W.document.addEventListener('DOMContentLoaded', own) }

  W.DuniaFilmMute = { apply: apply, muted: muted, setMuted: function () { apply() }, state: function () { return { gains: gains.map(function (g) { return g.gain.value }), media: media.map(function (el) { return el.muted }) } } }
})(typeof window !== 'undefined' ? window : null)
