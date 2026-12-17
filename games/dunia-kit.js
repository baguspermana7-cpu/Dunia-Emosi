/* =============================================================================
 * dunia-kit.js — window.DuniaKit: control motion for Dunia-Emosi and its games (PRD-91, owner 2026-12-16)
 *
 * Ten transitions, each driven by a damped spring (semi-implicit Euler, dt clamped to 1/30 s, so the feel is the
 * same at 30 and 60 fps) or a cubic-bezier one-shot. Only transform / opacity / clip-path / CSS variables that a
 * transform reads change per frame. prefers-reduced-motion: the end state at once, nothing runs.
 *
 *   DuniaKit.auto(root)                 enhance what is already on the page (also new nodes, via one observer):
 *       [role=switch] with a ::after knob (.set-switch, .tkh-tog)  1 squash-and-stretch knob
 *       input[type=range]                                          9 thumb tilts with drag speed
 *       [data-dk-magnet]                                           3 leans toward the pointer / finger
 *       [data-dk-hold]                                             2 hold to confirm (fires 'dk-confirm')
 *   DuniaKit.hold(btn, { ms, onConfirm })                        2
 *   DuniaKit.segment(box, itemSel, onSel)                        4 indicator: leading edge first
 *   DuniaKit.reveal(slot)                                        5 skeleton morphs into the loaded card
 *   DuniaKit.progress(btn) -> { set(p), done(label), reset() }   6 button becomes a progress bar
 *   DuniaKit.openFrom(el, x, y) / closeTo(el, x, y)              7 a menu grows from the tap point
 *   DuniaKit.search(wrap, onInput)                               8 search icon opens into a field
 *   DuniaKit.heart(btn, on)                                      10 heart fills with sloshing red liquid
 *   DuniaKit.spring({ k, c, x, onUpdate, onRest })               the solver itself (tests read it)
 * ========================================================================== */
;(function (W, D) {
  'use strict'
  var EASE = 'cubic-bezier(.22, 1, .36, 1)', EASE_IN = 'cubic-bezier(.55, 0, .75, .3)'
  function reduced () {
    try { if (W.Motion && W.Motion.reduced) return !!W.Motion.reduced() } catch (e) {}
    try { return W.matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) { return false }
  }

  /* ── the spring solver: one rAF loop for every live spring ─────────────────────────────────────────────────── */
  var live = [], raf = 0, last = 0
  function tick (now) {
    raf = 0   // first: a spring whose callback throws must not leave a stale id that stops every later spring
    var dt = Math.min(1 / 30, Math.max(0, (now - (last || now)) / 1000)); last = now
    for (var i = live.length - 1; i >= 0; i--) {
      var s = live[i], n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n
      for (var j = 0; j < n; j++) { var f = -s.k * (s.x - s.target) - s.c * s.v; s.v += f * h; s.x += s.v * h }
      try {
        if (Math.abs(s.v) < s.eps && Math.abs(s.x - s.target) < s.eps) { s.x = s.target; s.v = 0; live.splice(i, 1); s.running = false; s.onUpdate(s.x, 0); if (s.onRest) s.onRest(s.x) }
        else s.onUpdate(s.x, s.v)
      } catch (e) { errors++; var k = live.indexOf(s); if (k >= 0) live.splice(k, 1); s.running = false }
    }
    raf = live.length ? W.requestAnimationFrame(tick) : 0
    if (!raf) last = 0
  }
  var errors = 0
  function spring (o) {
    var s = { k: o.k || 380, c: o.c || 26, x: o.x || 0, v: 0, target: o.x || 0, eps: o.eps || 0.002, onUpdate: o.onUpdate || function () {}, onRest: o.onRest, running: false }
    s.to = function (t, v0) {
      s.target = t; if (v0) s.v += v0
      if (reduced()) { s.x = t; s.v = 0; s.onUpdate(t, 0); if (s.onRest) s.onRest(t); return s }
      if (!s.running) { s.running = true; live.push(s); if (!raf) raf = W.requestAnimationFrame(tick) }
      return s
    }
    s.set = function (x) { s.x = s.target = x; s.v = 0; s.onUpdate(x, 0); return s }
    return s
  }
  function once (el, frames, ms, easing) {
    if (!el || !el.animate || reduced()) return Promise.resolve()
    try { return el.animate(frames, { duration: ms, easing: easing || EASE, fill: 'both' }).finished.then(function () {}, function () {}) } catch (e) { return Promise.resolve() }
  }

  /* 1 ── switch knob: travels on a spring, stretches with its speed, squashes as it lands (volume kept) ────────── */
  function isOn (el) { return el.getAttribute('aria-checked') === 'true' || el.classList.contains('on') }
  function enhanceSwitch (el) {
    if (el.__dkSw) return
    var cs; try { cs = getComputedStyle(el, '::after') } catch (e) { return }
    if (!cs || cs.content === 'none' || cs.position !== 'absolute') return
    var travel = el.clientWidth - 2 * parseFloat(cs.left) - parseFloat(cs.width)
    if (!(travel > 4)) return   // hidden now: the capture listener in boot() tries again on the first touch
    el.__dkSw = true; el.classList.add('dk-sw')
    var state = isOn(el)
    var sp = spring({ k: 520, c: 30, x: state ? travel : 0, onUpdate: function (x, v) {
      var st = Math.min(0.38, Math.abs(v) / 2200)
      el.style.setProperty('--dk-x', x.toFixed(2) + 'px'); el.style.setProperty('--dk-sx', (1 + st).toFixed(3)); el.style.setProperty('--dk-sy', (1 / (1 + st)).toFixed(3))
    } })
    sp.set(sp.x)
    new MutationObserver(function () { var on = isOn(el); if (on !== state) { state = on; sp.to(on ? travel : 0) } }).observe(el, { attributes: true, attributeFilter: ['aria-checked', 'class'] })
  }

  /* 9 ── slider thumb leans with the drag speed, stands up again on a spring ────────────────────────────────── */
  function enhanceRange (el) {
    if (el.__dkRange) return
    el.__dkRange = true; el.classList.add('dk-tilt')
    var prev = +el.value, pt = 0
    var sp = spring({ k: 260, c: 16, onUpdate: function (x) { el.style.setProperty('--dk-tilt', x.toFixed(2) + 'deg') } })
    el.addEventListener('input', function () {
      var now = performance.now(), dt = Math.max(8, now - (pt || now - 16)), span = (+el.max || 100) - (+el.min || 0)
      var vel = ((+el.value - prev) / span) / (dt / 1000)   // full widths per second
      prev = +el.value; pt = now
      sp.x = Math.max(-18, Math.min(18, sp.x + vel * 6)); sp.to(0)
    })
  }

  /* 3 ── magnetic button: leans toward the pointer within 1.4x its size; a finger leans it on press ─────────── */
  var magnets = [], mx = -1e4, my = -1e4, mQueued = false
  function enhanceMagnet (el) {
    if (el.__dkMag) return
    el.__dkMag = true
    var m = { el: el, sx: null, sy: null, sr: null }
    var put = function () { el.style.translate = m.sx.x.toFixed(2) + 'px ' + m.sy.x.toFixed(2) + 'px'; el.style.rotate = m.sr.x.toFixed(2) + 'deg' }
    m.sx = spring({ k: 300, c: 20, onUpdate: put }); m.sy = spring({ k: 300, c: 20, onUpdate: put }); m.sr = spring({ k: 300, c: 20, onUpdate: put })
    el.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') pull(m, e.clientX, e.clientY, 1) })
    el.addEventListener('pointerup', function () { pull(m, -1e4, -1e4) })
    el.addEventListener('pointercancel', function () { pull(m, -1e4, -1e4) })
    magnets.push(m)
  }
  function pull (m, x, y, force) {
    var r = m.el.getBoundingClientRect(); if (!r.width) return
    var cx = r.left + r.width / 2 - (m.sx.x || 0), cy = r.top + r.height / 2 - (m.sy.x || 0), dx = x - cx, dy = y - cy
    var reach = Math.max(r.width, r.height) * 1.4, d = Math.hypot(dx, dy)
    if (!force && d > reach) { m.sx.to(0); m.sy.to(0); m.sr.to(0); return }
    var k = force ? 0.5 : 1 - d / reach
    m.sx.to(Math.max(-8, Math.min(8, dx * 0.18 * k))); m.sy.to(Math.max(-6, Math.min(6, dy * 0.14 * k))); m.sr.to(Math.max(-4, Math.min(4, dx / r.width * 6 * k)))
  }
  function magnetMove (e) {
    if (e.pointerType && e.pointerType !== 'mouse') return
    mx = e.clientX; my = e.clientY
    if (mQueued) return
    mQueued = true
    W.requestAnimationFrame(function () { mQueued = false; magnets = magnets.filter(function (m) { return m.el.isConnected }); magnets.forEach(function (m) { pull(m, mx, my) }) })
  }

  /* 2 ── hold to confirm: fills while held, drains on a spring if let go early ───────────────────────────────── */
  function hold (btn, o) {
    if (!btn || btn.__dkHold) return
    o = o || {}; btn.__dkHold = true; btn.classList.add('dk-hold')
    var ms = o.ms || +btn.getAttribute('data-dk-hold') || 1200
    var fill = D.createElement('span'); fill.className = 'dk-hold-fill'; fill.setAttribute('aria-hidden', 'true'); btn.insertBefore(fill, btn.firstChild)
    var put = function (x) { fill.style.transform = 'scaleX(' + Math.max(0, Math.min(1, x)).toFixed(4) + ')' }
    var sp = spring({ k: 170, c: 22, onUpdate: put }), t0 = 0, run = 0, done = false
    put(0)
    function frame () {
      var p = Math.min(1, (performance.now() - t0) / ms)
      sp.set(p)   // linear in time: a child can judge how long is left
      if (p >= 1) { done = true; btn.classList.add('dk-held'); try { navigator.vibrate && navigator.vibrate(30) } catch (e) {}
        btn.dispatchEvent(new CustomEvent('dk-confirm', { bubbles: true })); if (o.onConfirm) o.onConfirm(); setTimeout(function () { btn.classList.remove('dk-held'); sp.to(0) }, 420); return }
      run = W.requestAnimationFrame(frame)
    }
    function start (e) { if (e.button > 0 || run) return; done = false; t0 = performance.now() - sp.x * ms; run = W.requestAnimationFrame(frame); try { btn.setPointerCapture(e.pointerId) } catch (er) {} }
    function stop () { if (!run) return; W.cancelAnimationFrame(run); run = 0; if (!done) sp.to(0) }
    btn.addEventListener('pointerdown', start)
    btn.addEventListener('pointerup', stop); btn.addEventListener('pointercancel', stop); btn.addEventListener('lostpointercapture', stop)
    // the keyboard: hold Enter / Space the same time
    btn.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && !run && !e.repeat) { e.preventDefault(); start({ button: 0, pointerId: -1 }) } })
    btn.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') stop() })
    btn.addEventListener('click', function (e) { if (!done) { e.preventDefault(); e.stopImmediatePropagation() } }, true)
  }

  /* 4 ── segmented pill: the edge in the direction of travel moves first, the other one follows ─────────────── */
  function segment (box, itemSel, onSel) {
    if (!box || box.__dkSeg) return box && box.__dkSeg
    var ind = D.createElement('span'); ind.className = 'dk-seg-ind'; ind.setAttribute('aria-hidden', 'true'); box.insertBefore(ind, box.firstChild)
    box.classList.add('dk-seg')
    var L = 0, R = 0, T = 0, H = 0
    var put = function () { ind.style.transform = 'translate(' + sl.x.toFixed(2) + 'px,' + st.x.toFixed(2) + 'px) scaleX(' + Math.max(0.01, (sr.x - sl.x) / 100).toFixed(4) + ')'; ind.style.height = H + 'px' }
    var sl = spring({ k: 420, c: 30, onUpdate: put }), sr = spring({ k: 420, c: 30, onUpdate: put }), st = spring({ k: 300, c: 28, onUpdate: put })
    function to (item, jump) {
      if (!item) return
      var b = box.getBoundingClientRect(), r = item.getBoundingClientRect()
      var nl = r.left - b.left + box.scrollLeft, nr = nl + r.width, nt = r.top - b.top + box.scrollTop; H = r.height
      if (jump || !R) { sl.set(nl); sr.set(nr); st.set(nt); L = nl; R = nr; T = nt; return }
      var right = nl > L
      sl.k = right ? 170 : 520; sl.c = right ? 22 : 34   // leading edge: stiff; trailing edge: soft
      sr.k = right ? 520 : 170; sr.c = right ? 34 : 22
      sl.to(nl); sr.to(nr); st.to(nt); L = nl; R = nr; T = nt
    }
    var api = { to: to }
    box.__dkSeg = api
    box.addEventListener('click', function (e) { var it = e.target.closest(itemSel); if (it && box.contains(it)) { to(it); if (onSel) onSel(it) } })
    return api
  }

  /* 5 ── skeleton to card: the slot shows a shimmering frame until its picture is ready, then morphs ────────── */
  function reveal (slot) {
    if (!slot || slot.__dkRev) return
    var img = slot.querySelector('img'); if (!img) return
    slot.__dkRev = true
    if (img.complete && img.naturalWidth) return
    slot.classList.add('dk-skel')
    var go = function () {
      if (!slot.classList.contains('dk-skel')) return
      slot.classList.remove('dk-skel'); slot.classList.add('dk-morph')
      Promise.all([once(slot, [{ clipPath: 'inset(8% 8% 8% 8% round 18px)', transform: 'scale(.96)' }, { clipPath: 'inset(0 0 0 0 round 14px)', transform: 'none' }], 420),
        once(img, [{ opacity: 0, transform: 'translateY(6px) scale(.9)' }, { opacity: 1, transform: 'none' }], 460)])
        .then(function () { slot.classList.remove('dk-morph') })
    }
    img.addEventListener('load', go, { once: true }); img.addEventListener('error', go, { once: true })
  }

  /* 6 ── a button turns into its own progress bar, then a tick, then back ───────────────────────────────────── */
  function progress (btn) {
    if (!btn) return null
    btn.classList.add('dk-prog')
    var bar = D.createElement('span'); bar.className = 'dk-prog-bar'; bar.setAttribute('aria-hidden', 'true'); btn.appendChild(bar)
    var sp = spring({ k: 200, c: 26, onUpdate: function (x) { bar.style.transform = 'scaleX(' + Math.max(0, Math.min(1, x)).toFixed(4) + ')' } })
    sp.set(0)
    return {
      set: function (p) {
        if (!btn.classList.contains('dk-prog-on')) { btn.classList.add('dk-prog-on'); btn.setAttribute('aria-busy', 'true'); once(btn, [{ clipPath: 'inset(0 0 0 0 round 999px)' }, { clipPath: 'inset(30% 0 30% 0 round 999px)' }], 320) }
        btn.setAttribute('aria-valuenow', Math.round(p * 100)); sp.to(p)
      },
      done: function (txt) {
        sp.to(1); btn.removeAttribute('aria-busy'); btn.classList.add('dk-prog-ok')
        return once(btn, [{ clipPath: 'inset(30% 0 30% 0 round 999px)' }, { clipPath: 'inset(0 0 0 0 round 999px)' }], 380).then(function () { btn.setAttribute('data-dk-done', txt || 'Selesai') })
      },
      reset: function () { btn.classList.remove('dk-prog-on', 'dk-prog-ok'); btn.removeAttribute('data-dk-done'); btn.removeAttribute('aria-valuenow'); sp.set(0) }
    }
  }

  /* 7 ── a menu grows from the point that was tapped, and shrinks back into it ──────────────────────────────── */
  function openFrom (el, x, y) {
    if (!el) return Promise.resolve()
    var r = el.getBoundingClientRect(), ox = (x == null ? r.width / 2 : x - r.left), oy = (y == null ? 0 : y - r.top)
    el.style.transformOrigin = ox + 'px ' + oy + 'px'; el.__dkFrom = [x, y]
    var rad = Math.hypot(Math.max(ox, r.width - ox), Math.max(oy, r.height - oy))
    return Promise.all([once(el, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.015)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], 380),
      once(el, [{ clipPath: 'circle(0px at ' + ox + 'px ' + oy + 'px)' }, { clipPath: 'circle(' + Math.ceil(rad) + 'px at ' + ox + 'px ' + oy + 'px)' }], 360)])
  }
  function closeTo (el, x, y) {
    if (!el) return Promise.resolve()
    var p = el.__dkFrom || [x, y]; x = x == null ? p[0] : x; y = y == null ? p[1] : y
    var r = el.getBoundingClientRect(), ox = (x == null ? r.width / 2 : x - r.left), oy = (y == null ? 0 : y - r.top)
    el.style.transformOrigin = ox + 'px ' + oy + 'px'
    return once(el, [{ transform: 'none', opacity: 1 }, { transform: 'scale(.6)', opacity: 0 }], 220, EASE_IN)
  }

  /* 8 ── search: the magnifier opens into a field (the field's frame widens on a spring) ────────────────────── */
  function search (wrap, onInput) {
    if (!wrap || wrap.__dkSearch) return
    wrap.__dkSearch = true; wrap.classList.add('dk-search')
    var btn = wrap.querySelector('.dk-search-btn'), inp = wrap.querySelector('input'), frame = wrap.querySelector('.dk-search-frame')
    var full = function () { return wrap.clientWidth }, closed = 48
    var sp = spring({ k: 340, c: 26, x: closed, onUpdate: function (w) { frame.style.transform = 'scaleX(' + (w / full()).toFixed(4) + ')'; wrap.style.setProperty('--dk-w', w.toFixed(1) + 'px') } })
    sp.set(closed)
    function open () { if (wrap.classList.contains('open')) return inp.focus(); wrap.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); sp.to(full()); inp.focus({ preventScroll: true }) }
    function shut () { if (!wrap.classList.contains('open')) return; wrap.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); inp.value = ''; if (onInput) onInput(''); sp.to(closed) }
    btn.addEventListener('click', function () { if (wrap.classList.contains('open') && !inp.value) shut(); else open() })
    inp.addEventListener('input', function () { if (onInput) onInput(inp.value) })
    inp.addEventListener('keydown', function (e) { if (e.key === 'Escape') { shut(); btn.focus() } })
    inp.addEventListener('blur', function () { if (!inp.value) setTimeout(function () { if (D.activeElement !== inp && D.activeElement !== btn) shut() }, 120) })
    return { open: open, close: shut }
  }

  /* 10 ── heart: red liquid rises inside the heart; its surface tilts and settles (slosh) ───────────────────── */
  var hid = 0
  function heartSvg () {
    var id = 'dkh' + (++hid)
    return '<svg class="dk-heart-svg" viewBox="0 0 48 44" aria-hidden="true"><defs><clipPath id="' + id + '"><path d="M24 42 6.5 25.2C1.4 20.3 1.6 12 7 7.4 11.7 3.4 18.9 4.2 22.7 9.1L24 10.8l1.3-1.7C29.1 4.2 36.3 3.4 41 7.4c5.4 4.6 5.6 12.9.5 17.8z"/></clipPath></defs>' +
      '<g clip-path="url(#' + id + ')"><g class="dk-liq"><path class="dk-wave" d="M-48 0q6-3 12 0t12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0 12 0V60H-48z"/></g></g>' +
      '<path class="dk-heart-line" d="M24 42 6.5 25.2C1.4 20.3 1.6 12 7 7.4 11.7 3.4 18.9 4.2 22.7 9.1L24 10.8l1.3-1.7C29.1 4.2 36.3 3.4 41 7.4c5.4 4.6 5.6 12.9.5 17.8z"/></svg>'
  }
  function heart (btn, on) {
    if (!btn) return
    if (!btn.__dkHeart) {
      btn.__dkHeart = true; btn.classList.add('dk-heart'); btn.insertAdjacentHTML('afterbegin', heartSvg())
      var liq = btn.querySelector('.dk-liq')
      var put = function () { liq.setAttribute('transform', 'translate(0 ' + (44 - 40 * lvl.x).toFixed(2) + ') rotate(' + tilt.x.toFixed(2) + ' 24 0)') }
      var lvl = spring({ k: 90, c: 12, onUpdate: put }), tilt = spring({ k: 120, c: 5.5, onUpdate: put })
      btn.__dkH = { lvl: lvl, tilt: tilt, put: put }
      lvl.set(on ? 1 : 0)
    }
    var h = btn.__dkH
    btn.setAttribute('aria-pressed', String(!!on))
    h.lvl.to(on ? 1 : 0, on ? 0.6 : -0.6); h.tilt.to(0, on ? 160 : -120)   // the push sets the surface rocking; it settles by itself
    if (on && !reduced()) once(btn, [{ transform: 'scale(1)' }, { transform: 'scale(.86)', offset: .3 }, { transform: 'scale(1.06)', offset: .7 }, { transform: 'scale(1)' }], 420)
    return !!on
  }

  /* auto: enhance what is on the page now and what is added later ───────────────────────────────────────────── */
  var SW = '.set-switch[role="switch"], .tkh-tog[role="switch"], [data-dk-switch]'
  function auto (root) {
    root = root || D
    Array.prototype.forEach.call(root.querySelectorAll(SW), enhanceSwitch)
    Array.prototype.forEach.call(root.querySelectorAll('input[type="range"]'), enhanceRange)
    Array.prototype.forEach.call(root.querySelectorAll('[data-dk-magnet]'), enhanceMagnet)
    Array.prototype.forEach.call(root.querySelectorAll('[data-dk-hold]'), function (b) { hold(b) })
  }
  var queued = false
  function boot () {
    auto(D)
    W.addEventListener('pointermove', magnetMove, { passive: true })
    var late = function (e) { var sw = e.target && e.target.closest && e.target.closest(SW); if (sw) enhanceSwitch(sw) }
    D.addEventListener('pointerdown', late, true); D.addEventListener('keydown', late, true)
    // a panel that becomes visible: measure its switches on the next frame (settings opened by script)
    D.addEventListener('focusin', late, true)
    try {
      new MutationObserver(function () { if (queued) return; queued = true; W.requestAnimationFrame(function () { queued = false; auto(D) }) })
        .observe(D.body, { childList: true, subtree: true })
    } catch (e) {}
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot()

  W.DuniaKit = { auto: auto, spring: spring, hold: hold, segment: segment, reveal: reveal, progress: progress, openFrom: openFrom, closeTo: closeTo,
    search: search, heart: heart, reduced: reduced, _live: function () { return live.length }, _errors: function () { return errors } }
})(window, document)
