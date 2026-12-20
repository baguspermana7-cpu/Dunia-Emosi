/* PRD-98 shared lane-change swipe for the train games (balapan-kereta, lokomotif-pemberani).
 *
 * One implementation, listening on `document` (capture) so a swipe that STARTS on the control band,
 * the HUD or a ticket still counts: those bars sit above the canvas and used to swallow the touch.
 *
 *   TrainSwipe.attach({ up: fn, down: fn, canGo: () => bool, ignore: 'css selector list' })
 *
 * - touch / pen only, first finger only (pointerId tracked, a second finger is ignored)
 * - decided while moving, not on release: |dy| >= T and |dy| >= 1.5 * |dx|  (or a fast flick)
 * - exactly ONE lane per swipe, a tap never moves
 * - pointercancel / visibilitychange / blur clear the state
 * - a swipe that starts on a button / link / dialog / listed overlay is ignored (buttons keep their
 *   own handlers, so nothing fires twice)
 */
(function () {
  'use strict'
  if (window.TrainSwipe) return
  var BASE_IGNORE = 'button, a, input, select, textarea, [role="dialog"], [data-noswipe]'

  function attach(o) {
    var ignore = BASE_IGNORE + (o.ignore ? ', ' + o.ignore : '')
    var st = null   // { id, x, y, t, used }
    function reset() { st = null }
    function threshold() { return Math.max(30, 0.045 * Math.min(window.innerWidth, window.innerHeight)) }

    document.addEventListener('pointerdown', function (e) {
      if (!e.isPrimary || (e.pointerType !== 'touch' && e.pointerType !== 'pen')) return
      if (st) return                        // a finger is already tracked
      var t = e.target
      if (t && t.closest && t.closest(ignore)) { st = null; return }
      st = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, used: false }
    }, { capture: true, passive: true })

    document.addEventListener('pointermove', function (e) {
      if (!st || e.pointerId !== st.id || st.used) return
      var dx = e.clientX - st.x, dy = e.clientY - st.y
      var ady = Math.abs(dy), adx = Math.abs(dx)
      if (ady < 16 || ady < 1.5 * adx) return          // not vertical enough yet
      var dt = Math.max(1, e.timeStamp - st.t)
      var fast = ady / dt >= 0.5
      if (ady < threshold() && !fast) return
      st.used = true                                    // one lane per swipe
      if (o.canGo && !o.canGo()) return
      if (dy < 0) o.up(); else o.down()
    }, { capture: true, passive: true })

    function end(e) { if (st && e.pointerId === st.id) reset() }
    document.addEventListener('pointerup', end, { capture: true, passive: true })
    document.addEventListener('pointercancel', end, { capture: true, passive: true })
    document.addEventListener('visibilitychange', reset)
    window.addEventListener('blur', reset)
  }

  window.TrainSwipe = { attach: attach }
})()
