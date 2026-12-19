/* page-mute.js — PRD-61 stage 2: a game page that makes sound shows a sound button on EVERY screen.
 * Several games draw their sound button on the home screen only. This file adds one floating copy of it for the
 * screens that have none. It does not own any sound state: a tap clicks the page's own button, and the copy shows
 * that button's state, so the two can never disagree.
 *   <script src="data/page-mute.js" data-native="#btn-sound" data-own="#btn-sound,#p-sound" defer></script>
 *   data-native  the page's own sound button (the one that is clicked)
 *   data-own     every sound button of the page; while one of them is on screen the copy is hidden
 *   data-api     for a page with several sound switches (narration, effects, music) and no single button: the name
 *                of a window object { muted(), setMuted(bool) } that silences or restores all of them. A tap then
 *                writes the one sound setting ('dunia-emosi-sound') and calls setMuted. data-own still lists the
 *                page's own sound buttons.
 *   data-avoid   selectors of screen areas that are not controls but must stay readable (a status bar): the copy
 *                is placed below them too
 *   data-on      the aria-pressed value of the page's button that means "sound on" (default "true")
 * Place: top right. When a control of the screen already sits there, the copy goes below it.
 */
;(function (W, D) {
  'use strict'
  if (!W || W.DuniaPageMute) return
  var tag = D.currentScript, NATIVE = tag && tag.getAttribute('data-native'), OWN = (tag && tag.getAttribute('data-own')) || NATIVE
  var API = tag && tag.getAttribute('data-api')
  if (!NATIVE && !API) return
  function api () { var a = API && W[API]; return a && typeof a.muted === 'function' ? a : null }
  var ON = (tag && tag.getAttribute('data-on')) || 'true', AVOID = tag && tag.getAttribute('data-avoid')
  var SIZE = 52, GAP = 10, btn = null, nat = null

  // drawn: a data-avoid element (a HUD panel) counts once it is drawn. HUD layers are often pointer-events:none, and the
  // hit test below sees straight through them (Mojo 844x390: the button sat on the timer, "00:" cut off)
  function onScreen (e, drawn) {
    if (!e || !e.getClientRects().length) return false
    var r = e.getBoundingClientRect(), s = W.getComputedStyle(e)
    if (r.width < 20 || r.height < 20 || s.visibility === 'hidden' || +s.opacity < 0.1) return false
    if (r.bottom <= 0 || r.right <= 0 || r.top >= W.innerHeight || r.left >= W.innerWidth) return false
    if (drawn) return true
    var t = D.elementFromPoint(Math.min(W.innerWidth - 1, r.left + r.width / 2), Math.min(W.innerHeight - 1, r.top + r.height / 2))
    return !!t && (e.contains(t) || t.contains(e))
  }
  function ownVisible () {
    if (!OWN) return false
    var l = D.querySelectorAll(OWN)
    for (var i = 0; i < l.length; i++) if (onScreen(l[i])) return true
    return false
  }
  // The copy draws its own icon: the page's icon is styled by rules scoped to its own button and comes out blank here.
  // State is read from the page's button: data-on is the aria-pressed value that means "sound on" (default "true").
  var SPK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>'
  var ICON_ON = SPK + '<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  var ICON_OFF = SPK + '<path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="#c0392b" stroke-width="2.4" stroke-linecap="round"/></svg>'
  function copy () {
    if (!btn) return
    var p = null, on
    if (API) { var a = api(); if (!a) return; on = !a.muted(); p = on ? 'false' : 'true' }   // pressed = muted
    else { if (!nat) return; p = nat.getAttribute('aria-pressed'); on = p == null ? !(nat.classList.contains('off') || nat.classList.contains('muted')) : p === ON }
    if (btn.__on !== on) { btn.__on = on; btn.innerHTML = on ? ICON_ON : ICON_OFF }
    if (p != null) btn.setAttribute('aria-pressed', p)
    btn.setAttribute('aria-label', on ? 'Suara nyala, ketuk untuk mematikan' : 'Suara mati, ketuk untuk menyalakan')
    btn.className = 'dunia-page-mute ' + (on ? 'is-on' : 'is-off')
  }
  // top right, or below whatever control already sits there
  function place () {
    var x = W.innerWidth - SIZE - GAP, y = GAP, els = D.querySelectorAll('button,a[href],[role="button"],input,select' + (AVOID ? ',' + AVOID : '')), n, i, hud = AVOID ? D.querySelectorAll(AVOID) : []
    var isHud = function (e) { for (var k = 0; k < hud.length; k++) if (hud[k] === e) return true; return false }
    btn.style.visibility = 'hidden'   // not in the way of its own measurement
    for (n = 0; n < 5; n++) {
      var moved = false
      for (i = 0; i < els.length; i++) {
        var e = els[i]; if (e === btn || !onScreen(e, isHud(e))) continue
        var r = e.getBoundingClientRect()
        if (r.right > x - 4 && r.left < x + SIZE + 4 && r.bottom > y - 4 && r.top < y + SIZE + 4) { y = Math.ceil(r.bottom) + 8; moved = true }
      }
      if (!moved) break
    }
    btn.style.visibility = ''
    btn.style.top = 'calc(env(safe-area-inset-top, 0px) + ' + y + 'px)'
  }
  function tick () {
    if (!btn) return
    // PRD-88 88b: write only on a change; setting hidden again every 300 ms cost a style recalc each time (13 in 4 s)
    if (ownVisible()) { if (!btn.hidden) btn.hidden = true; return }
    copy()
    if (btn.hidden) btn.hidden = false
    place()
  }
  function boot () {
    if (btn) return
    if (API) { if (!api()) { W.setTimeout(boot, 300); return } } else { nat = D.querySelector(NATIVE); if (!nat) return }
    var css = D.createElement('style')
    css.textContent = '.dunia-page-mute{position:fixed;right:calc(env(safe-area-inset-right,0px) + ' + GAP + 'px);top:' + GAP + 'px;z-index:2147482000;' +
      'width:' + SIZE + 'px;height:' + SIZE + 'px;display:flex;align-items:center;justify-content:center;padding:0;border:2px solid rgba(0,0,0,.18);' +
      'border-radius:16px;background:#fffdf5;color:#2b2140;cursor:pointer;box-shadow:0 3px 0 rgba(0,0,0,.22),0 6px 14px rgba(0,0,0,.25)}' +
      '.dunia-page-mute[hidden]{display:none}.dunia-page-mute svg,.dunia-page-mute img{width:28px;height:28px}' +
      '.dunia-page-mute.is-off{background:#eceae4;color:#6d6a78}.dunia-page-mute:active{transform:translateY(2px)}' +
      '.dunia-page-mute:focus-visible{outline:3px solid #2b2140;outline-offset:2px}'
    D.head.appendChild(css)
    btn = D.createElement('button'); btn.type = 'button'; btn.id = 'dunia-page-mute'; btn.className = 'dunia-page-mute'; btn.hidden = true
    btn.addEventListener('click', function (e) {
      e.stopPropagation()
      if (API) {
        var m = !api().muted()
        try { var was = W.localStorage.getItem('dunia-emosi-sound'); W.localStorage.setItem('dunia-emosi-sound', m ? 'off' : 'on'); void was } catch (err) { /* private mode: this session only */ }
        api().setMuted(m)
      } else nat.click()
      copy()
    })
    D.body.appendChild(btn)
    if (nat) new W.MutationObserver(copy).observe(nat, { attributes: true, childList: true, subtree: true })
    // PRD-63 E2: no work in a hidden tab (the tick read the page up to 180 times a second while hidden)
    W.setInterval(function () { if (!D.hidden) tick() }, 300); D.addEventListener('visibilitychange', function () { if (!D.hidden) tick() }); W.addEventListener('resize', tick); tick()
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot()
  W.DuniaPageMute = { tick: tick }
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null)
