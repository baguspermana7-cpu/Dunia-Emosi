/**
 * DuniaBus — one shared event channel between games and the modules that listen to them (learning log, cinema,
 * telemetry). A game says what happened; it does not know who is listening.
 *
 *   DuniaBus.emit('answer', { domain, skill, item, chosen, hintsUsed, ok, tries, ms })   -> the event object that was sent
 *        (PRD-72: chosen = the value picked FIRST; missing contract fields get fallbacks, see answerContract)
 *   DuniaBus.on('answer', fn) -> off()          fn(ev) with ev = { type, game, t, ...payload }
 *   DuniaBus.on('*', fn)                         every event
 *
 * Events in use: 'answer' (one per question, once it is resolved). Planned: 'level:start', 'level:end', 'reward'.
 * A listener that throws is logged and skipped: a broken consumer must never break the game that emitted.
 * Every event is also dispatched on window as CustomEvent('dunia:<type>', { detail: ev }).
 *
 * Created 2026-11-10 (docs/PRODUCT-ASSESSMENT-2026-11-10.md, idea #8).
 */
(function () {
  'use strict'
  var W = window
  if (W.DuniaBus) return
  var subs = {}
  var game = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index'

  function on (type, fn) {
    if (typeof fn !== 'function') return function () {}
    if (!subs[type]) subs[type] = []
    subs[type].push(fn)
    return function off () { subs[type] = (subs[type] || []).filter(function (f) { return f !== fn }) }
  }

  // PRD-72 P1: every 'answer' event carries item, skill, chosen, hintsUsed and ms. An emitter that does not know one
  // gets the fallback (skill <- kind <- topic <- domain; chosen null; hintsUsed 0; ms null); old fields stay as they are.
  function answerContract (ev) {
    if (ev.skill == null || ev.skill === '') ev.skill = ev.kind || ev.topic || ev.domain || ''
    if (ev.item == null) ev.item = ''
    if (ev.chosen === undefined) ev.chosen = null
    if (typeof ev.hintsUsed !== 'number' || !(ev.hintsUsed >= 0)) ev.hintsUsed = 0
    if (typeof ev.ms !== 'number' || !isFinite(ev.ms)) ev.ms = null
  }

  function emit (type, payload) {
    // PRD-48: a hub game (index.html hosts G3, G4, G7...) names itself; otherwise the page name is the game
    var ev = { type: String(type), game: (payload && typeof payload.game === 'string' && payload.game) || game, t: Date.now() }
    if (payload) for (var k in payload) if (Object.prototype.hasOwnProperty.call(payload, k) && !(k in ev)) ev[k] = payload[k]
    if (ev.type === 'answer') answerContract(ev)
    var list = (subs[type] || []).concat(subs['*'] || [])
    for (var i = 0; i < list.length; i++) {
      try { list[i](ev) } catch (e) { if (W.console) console.error('[DuniaBus] listener failed on ' + type, e) }
    }
    try { W.dispatchEvent(new CustomEvent('dunia:' + type, { detail: ev })) } catch (e) {}
    return ev
  }

  W.DuniaBus = { on: on, emit: emit, game: game }
})()
