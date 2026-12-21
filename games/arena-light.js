/* ArenaLight (PRD-102): a sun or moon crosses the sky of a Pokemon battle and the light of the whole scene follows it:
   the lit side of every card, the floor shadows, the warm / cool grade, the sky itself on the stadium plate.
   One module for the Duel Kartu table (skin 'duel') and the classic battle (skin 'classic'). ES5, no build, no library.

     var al = ArenaLight.mount(hostEl, { skin: 'duel' | 'legend' | 'classic', plate: 'gym2_m.webp', progress: fn, active: fn, p0, tau })
     al.set({ hour, hold })   pin the in-game hour (gates and screenshots)       al.cine('windup' | 'impact' | 'end')
     al.state()               { on, tier, plate, hour, phase, body, angle, elev, dim, reduced, ticks, avgMs, p95Ms, layers, ... }
     al.destroy()             ArenaLight.state() / .set() / .cine() address the newest mounted instance

   Time: the start hour is the device's local hour; a duel then advances 6 in-game hours (90 degrees of arc) as it
   progresses, and the light glides to the new hour (it never jumps). The module only READS the game (GymCard.state()
   or the progress callback); it never writes to a game, never draws a random number, never touches an engine.
   URL: ?arenalight=0 off, ?arenaq=0|1|2 pin the tier, ?arenatime=<hour 0..24> pin the start hour.
   Cost: tier 1 = two layers repainted twice a second (one when the sky is hidden), tier 2 = five times a second plus a
   cloud-shadow layer that moves on the compositor. Reduced motion: the same arc, four times slower, in 3 s steps. */
(function () {
  'use strict'
  var W = window, D = document, Q = (W.location && W.location.search) || ''
  if (W.ArenaLight) return
  var OFF = /[?&]arenalight=0/.test(Q)
  var PIN_Q = /[?&]arenaq=([012])/.exec(Q)
  var PIN_T = /[?&]arenatime=([0-9.]+)/.exec(Q)
  var me = D.currentScript
  var ASSET = (me && me.src ? me.src.replace(/games\/arena-light\.js.*$/, '') : '../') + 'assets/background/Gym%20pokemon/'
  var lowEnd = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)
  var mq = W.matchMedia ? W.matchMedia('(prefers-reduced-motion: reduce)') : null
  function reduced () {
    try { if (W.localStorage && W.localStorage.getItem('du-reduced-motion') === '1') return true } catch (e) {}
    return !!(mq && mq.matches)
  }
  function now () { return W.performance ? W.performance.now() : Date.now() }
  function clamp (v, a, b) { return v < a ? a : v > b ? b : v }
  function smooth (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t) }
  function lerp (a, b, t) { return a + (b - a) * t }
  function hex (s) { return [parseInt(s.substr(1, 2), 16), parseInt(s.substr(3, 2), 16), parseInt(s.substr(5, 2), 16)] }

  /* ── the sky keys (hours, siklik). Warm and teal-grey only: no violet, no navy, no neon, no glass. ───────────── */
  var KEYS = [
    { h: 3, top: '#1B3338', hor: '#35524F', key: '#CFE3E0', amb: '#2F4B4C', k: 0.40, st: 1, skyA: 0.93, ambA: 0.35 },
    { h: 6, top: '#8FB9C9', hor: '#F4BE8E', key: '#FFC38A', amb: '#E9C3A0', k: 0.70, st: 0.15, skyA: 0.70, ambA: 0.16 },
    { h: 10, top: '#6FB7E6', hor: '#CFE8F2', key: '#FFF3D2', amb: '#FFFFFF', k: 0.85, st: 0, skyA: 0.16, ambA: 0.04 },
    { h: 14, top: '#6FB7E6', hor: '#CFE8F2', key: '#FFF3D2', amb: '#FFFFFF', k: 0.85, st: 0, skyA: 0.16, ambA: 0.04 },
    { h: 16.5, top: '#7FB0C8', hor: '#F5C27A', key: '#FFB867', amb: '#F2CFA0', k: 1.0, st: 0, skyA: 0.60, ambA: 0.16 },
    { h: 18.25, top: '#5C7F8E', hor: '#E98B5A', key: '#F08A4B', amb: '#D9A27C', k: 0.60, st: 0.25, skyA: 0.82, ambA: 0.28 },
    { h: 21, top: '#1E3A3F', hor: '#3F5E5A', key: '#CFE3E0', amb: '#2F4B4C', k: 0.45, st: 1, skyA: 0.93, ambA: 0.36 },
    { h: 27, top: '#1B3338', hor: '#35524F', key: '#CFE3E0', amb: '#2F4B4C', k: 0.40, st: 1, skyA: 0.93, ambA: 0.35 }
  ]
  KEYS.forEach(function (k) { k.c = { top: hex(k.top), hor: hex(k.hor), key: hex(k.key), amb: hex(k.amb) } })
  function keyAt (h) {
    if (h < KEYS[0].h) h += 24
    var i = 0
    while (i < KEYS.length - 2 && h >= KEYS[i + 1].h) i++
    var a = KEYS[i], b = KEYS[i + 1], t = smooth((h - a.h) / (b.h - a.h)), o = { c: {} }
    ;['top', 'hor', 'key', 'amb'].forEach(function (n) { o.c[n] = [lerp(a.c[n][0], b.c[n][0], t), lerp(a.c[n][1], b.c[n][1], t), lerp(a.c[n][2], b.c[n][2], t)] })
    ;['k', 'st', 'skyA', 'ambA'].forEach(function (n) { o[n] = lerp(a[n], b[n], t) })
    return o
  }
  function rgba (c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (+a.toFixed(3)) + ')' }
  function phaseOf (h) { return h >= 5.5 && h < 8 ? 'dawn' : h >= 8 && h < 15.5 ? 'day' : h >= 15.5 && h < 17.75 ? 'golden' : h >= 17.75 && h < 19.5 ? 'dusk' : 'night' }

  /* ── per plate profile (PRD 3.5): the picture decides what the light can honestly be ──────────────────────────── */
  var PLATES = {
    gym2_m: { mood: 'open', sky: true, hz: 0.245, iw: 893, ih: 1600, mask: 'gym2_m.sky.webp' },
    gym_m: { mood: 'hall' }, forest_m: { mood: 'forest' }, water_m: { mood: 'water' }, water2_m: { mood: 'lab' }, water3_m: { mood: 'lab' },
    volcano_m: { mood: 'lava' }
  }
  function plateOf (name) { return PLATES[String(name || '').replace(/\.webp.*$/, '')] || { mood: 'hall' } }

  var cur = null

  function Light (host, o) {
    var L = this
    L.host = host; L.o = o || {}; L.skin = L.o.skin || 'duel'
    L.pname = String(L.o.plate || '').replace(/\.webp.*$/, '')
    L.pl = plateOf(L.pname)
    L.fixed = L.skin === 'classic'
    L.varHost = L.fixed ? D.documentElement : host
    L.h0 = PIN_T ? (+PIN_T[1] % 24) : (function () { var d = new Date(); return d.getHours() + d.getMinutes() / 60 })()
    L.P = L.Pt = clamp(+L.o.p0 || 0, 0, 1); L.lastInc = now(); L.last = now(); L.lp0 = 0
    L.hold = false; L.hour = L.h0
    L.timer = 0; L.ticks = 0; L.times = []; L.dead = false
    L.rm = reduced(); L.tier = 1; L.hid = false
    L.cineT = 0; L.holdUntil = 0; L.cineOn = false; L.cineTm = 0; L.strength = 1
    L.geo = null; L.cache = {}
    L.build()
    L.observe()
    L.tick(true)
  }
  var proto = Light.prototype

  proto.build = function () {
    var L = this, r = D.createElement('div')
    r.className = 'al-root' + (L.fixed ? ' al-fixed' : '')
    r.setAttribute('aria-hidden', 'true')
    L.root = r
    L.l = D.createElement('div'); L.l.className = 'al-l'
    L.v = D.createElement('div'); L.v.className = 'al-v'
    if (L.pl.sky) {
      L.s = D.createElement('div'); L.s.className = 'al-s'
      var u = 'url("' + ASSET + L.pl.mask + '")'
      L.s.style.webkitMaskImage = u; L.s.style.maskImage = u
      r.appendChild(L.s)
    }
    r.appendChild(L.l); r.appendChild(L.v)
    if (L.fixed) { D.body.appendChild(r); D.body.classList.add('al-on-classic') }
    else { host_first(L.host, r); L.host.classList.add('al-on') }
    // one light, not two: the page-wide soft-light of DuniaCinema steps aside while this one is on
    L.yielded = false
  }
  function host_first (host, el) { host.insertBefore(el, host.firstChild) }

  proto.observe = function () {
    var L = this
    L.onResize = function () { L.geo = null; L.dirty = true }
    W.addEventListener('resize', L.onResize)
    if (typeof ResizeObserver === 'function') { L.ro = new ResizeObserver(L.onResize); L.ro.observe(L.fixed ? D.documentElement : L.host) }
    L.onVis = function () { if (!D.hidden && !L.dead) { L.dirty = true; L.tick(true) } }
    D.addEventListener('visibilitychange', L.onVis)
  }

  // where the plate's horizon lands inside the layer (the table paints the plate as `center / cover`)
  proto.geometry = function () {
    var L = this
    if (L.geo) return L.geo
    var hr = L.fixed ? { left: 0, top: 0, width: W.innerWidth, height: W.innerHeight } : L.host.getBoundingClientRect()
    var ref = L.fixed ? D.body : (L.host.closest && L.host.closest('.gc-table')) || L.host
    var rr = L.fixed ? hr : ref.getBoundingClientRect()
    var g = { w: rr.width, h: rr.height, x: rr.left - hr.left, y: rr.top - hr.top, hw: hr.width, hh: hr.height, hy: 0, vis: false }
    if (L.pl.sky && g.w > 0 && g.h > 0) {
      var s = Math.max(g.w / L.pl.iw, g.h / L.pl.ih), ih = L.pl.ih * s
      g.hy = (g.h - ih) / 2 + L.pl.hz * ih
      g.vis = g.hy > Math.max(40, g.h * 0.08)
    }
    if (L.s) { var st = L.s.style; st.left = g.x + 'px'; st.top = g.y + 'px'; st.width = g.w + 'px'; st.height = g.h + 'px'; st.display = g.vis ? '' : 'none' }
    L.geo = g
    return g
  }

  proto.progress = function () {
    var L = this, p = 0
    try {
      if (L.o.progress) p = +L.o.progress() || 0
      else if (L.skin === 'duel' && W.GymCard && W.GymCard.state) {
        var st = W.GymCard.state()
        if (st) {
          var mt = st.maxTurns || 30, m = Math.min(st.players[0].lp, st.players[1].lp)
          L.lp0 = Math.max(L.lp0, st.players[0].lp, st.players[1].lp)
          p = Math.max((st.turn || 1) / mt, 1 - m / (L.lp0 || 44))
          if (st.phase === 'over') p = 1
        }
      }
    } catch (e) {}
    return clamp(p, 0, 1)
  }

  proto.tierNow = function () {
    if (PIN_Q) return +PIN_Q[1]
    var q = 1
    try { if (W.DuniaCinema && W.DuniaCinema.state) q = W.DuniaCinema.state().quality } catch (e) {}
    return Math.min(lowEnd ? 1 : 2, q)
  }

  proto.tick = function (immediate) {
    var L = this
    if (L.dead) return
    clearTimeout(L.timer)
    var t0 = now()
    if (!L.host.isConnected && !L.fixed) { L.destroy(); return }
    var active = !L.o.active || L.o.active()
    if (D.hidden || !active) {
      if (!active) { L.root.style.display = 'none'; L.unyield() }
      L.timer = setTimeout(function () { L.tick() }, 1000); return
    }
    L.rm = reduced()
    L.tier = L.tierNow()
    var dt = Math.min(3, Math.max(0, (t0 - L.last) / 1000)); L.last = t0
    if (!L.hold) {
      var target = L.progress()
      if (target > L.Pt + 1e-4) L.lastInc = t0
      L.Pt = Math.max(L.Pt, target)
      var tau = (L.o.tau || 8) * (L.rm ? 4 : 1), creep = L.rm ? 0.00018 : 0.0007
      L.P += (L.Pt - L.P) * (1 - Math.exp(-dt / tau))
      if (t0 - L.lastInc > 20000) L.P = Math.min(1, L.P + creep * dt)
      L.hour = (L.h0 + 6 * L.P) % 24
    }
    if (L.rm) L.hour = Math.round(L.hour * 4) / 4       // reduced motion: the light moves in quarter-hour steps
    if (L.tier < 1) { L.root.style.display = 'none'; L.unyield() }
    else {
      L.root.style.display = ''; L.doYield()
      // repaint only when the light has really moved (0.008 h = 0.12 degree, about half a pixel of the disc), not on every tick
      if (L.dirty || L.drawnHour == null || Math.abs(L.hour - L.drawnHour) > 0.008 || L.tier !== L.tierDrawn) { L.dirty = false; L.drawnHour = L.hour; L.tierDrawn = L.tier; L.draw() }
    }
    if (L.cineOn && t0 > L.holdUntil) L.cine('end')
    if (L.tier >= 2 && !L.rm) L.clouds(true); else L.clouds(false)
    L.ticks++
    if (L.ticks > 3) { L.times.push(now() - t0); if (L.times.length > 160) L.times.shift() }   // the first three updates build the layers (layout read, first paint); the steady cost is what counts
    L.timer = setTimeout(function () { L.tick() }, L.rm ? 3000 : (L.tier >= 2 ? 200 : 500))
  }

  proto.doYield = function () {
    var L = this
    if (L.yielded) return
    var C = W.DuniaCinema
    if (C && C.yieldLight) { C.yieldLight(true); L.yielded = true; L.strength = 1 } else L.strength = 0.6
  }
  proto.unyield = function () {
    var L = this
    if (!L.yielded) return
    try { W.DuniaCinema.yieldLight(false) } catch (e) {}
    L.yielded = false
  }

  /* the light: one arc, one set of numbers (PRD 3.3) */
  proto.solve = function () {
    var h = this.hour, th = ((((h - 6) % 12) + 12) % 12) / 12 * 180, el = Math.sin(th * Math.PI / 180)
    return { h: h, theta: th, elev: el, cos: Math.cos(th * Math.PI / 180), moon: !(h >= 6 && h < 18) }
  }

  proto.draw = function () {
    var L = this, s = L.solve(), k = keyAt(s.h), g = L.geometry(), pl = L.pl, tier = L.tier
    L.cur = { s: s, k: k }
    // the cards, the floor shadows
    var lx = clamp(50 - 46 * s.cos, 14, 86), ly = 12 + 28 * (1 - s.elev)
    var slen = clamp(1 / Math.max(Math.tan(Math.asin(Math.max(s.elev, 0.001))), 0.35), 0.9, 2.2)
    var so = clamp(((s.moon ? 0.14 : 0.18 + 0.20 * s.elev) / 0.35), 0.35, 1)
    var vs = L.varHost.style
    vs.setProperty('--lx', lx.toFixed(1) + '%'); vs.setProperty('--ly', ly.toFixed(1) + '%')
    vs.setProperty('--al-ang', (180 + (s.theta - 90) * 0.5).toFixed(1) + 'deg')
    vs.setProperty('--al-sx', (s.cos * 10).toFixed(1) + 'px'); vs.setProperty('--al-sl', slen.toFixed(2)); vs.setProperty('--al-so', so.toFixed(2))
    L.lx = lx

    var st = L.strength, day = s.moon ? 0 : 1
    var aKey = 0.38 * k.k * (0.55 + 0.45 * s.elev) * st
    // arena wide layer, top to bottom: vignette, beams, key pool, grade, ambient
    var layers = []
    layers.push('radial-gradient(120% 110% at 50% 46%,rgba(14,26,26,0) 58%,rgba(14,26,26,' + (0.10 + 0.14 * (1 - day)).toFixed(3) + ') 100%)')
    var sx = 50 - 46 * s.cos, sy
    if (g.vis) { var pyPx = g.hy - (g.hy - Math.max(10, g.hy * 0.1)) * s.elev; sy = (pyPx + g.y) / g.hh * 100; sx = (sx / 100 * g.w + g.x) / g.hw * 100 }
    else sy = 4 + 14 * (1 - s.elev)
    L.sx = sx; L.sy = sy
    var beamA = (day ? 0.15 : 0.10) * k.k * (0.4 + 0.6 * s.elev) * st * (tier >= 1 ? 1 : 0)
    var m = pl.mood
    if (m === 'lava') {
      layers.push('radial-gradient(90% 46% at 50% 104%,rgba(255,150,70,' + (0.30 * st).toFixed(3) + ') 0,rgba(255,110,40,' + (0.12 * st).toFixed(3) + ') 48%,rgba(255,110,40,0) 78%)')
    } else if (!(m === 'open' && g.vis)) {
      var ang = 45 + s.theta * 0.5
      var kc = k.c.key
      if (m === 'forest') layers.push('linear-gradient(' + ang.toFixed(1) + 'deg,rgba(0,0,0,0) 14%,' + rgba(kc, beamA * 1.2) + ' 20%,rgba(0,0,0,0) 27%,rgba(0,0,0,0) 44%,' + rgba(kc, beamA) + ' 50%,rgba(0,0,0,0) 57%,rgba(0,0,0,0) 72%,' + rgba(kc, beamA * 0.9) + ' 78%,rgba(0,0,0,0) 85%)')
      else if (m === 'water' || m === 'lab') layers.push('linear-gradient(' + (ang + (m === 'water' ? 6 : 0)).toFixed(1) + 'deg,rgba(0,0,0,0) 30%,' + rgba(kc, beamA) + ' 40%,rgba(0,0,0,0) 50%,rgba(0,0,0,0) 62%,' + rgba(kc, beamA * 0.8) + ' 70%,rgba(0,0,0,0) 78%)')
      else layers.push('linear-gradient(' + ang.toFixed(1) + 'deg,rgba(0,0,0,0) 38%,' + rgba(kc, beamA * 0.9) + ' 48%,rgba(0,0,0,0) 58%)')
    }
    layers.push('radial-gradient(ellipse 72% 54% at ' + sx.toFixed(1) + '% ' + clamp(sy, 0, 40).toFixed(1) + '%,' + rgba(k.c.key, aKey) + ' 0,' + rgba(k.c.key, aKey * 0.32) + ' 42%,' + rgba(k.c.key, 0) + ' 76%)')
    if (!(m === 'open' && g.vis)) layers.push('linear-gradient(180deg,' + rgba(k.c.top, (m === 'forest' ? 0.52 : 0.30) * k.skyA * st) + ' 0,' + rgba(k.c.hor, (m === 'forest' ? 0.36 : 0.20) * k.skyA * st) + ' 40%,' + rgba(k.c.hor, 0) + ' 66%)')
    var ambA = k.ambA * st * (L.skin !== 'classic' && m !== 'open' && m !== 'lava' ? 1 + 0.7 * (1 - day) : 1)   // the Duel Kartu plates glow by themselves: without a stronger night wash night hardly showed (lab dE 2.7-7.8); the classic battle keeps its own wash (55 % night floor)
    // the flat ambient wash is the bottom-most paint: a background colour, not a 5th gradient layer (PRD-87 M13 budget of 4)
    var bc = rgba(k.c.amb, ambA)
    if (bc !== L.cache.c) { L.cache.c = bc; L.l.style.backgroundColor = bc }
    var bi = layers.join(',')
    if (bi !== L.cache.l) { L.cache.l = bi; L.l.style.backgroundImage = bi }

    // the open sky of the stadium plate: wash, stars, the disc
    if (L.s && g.vis) {
      var sp = [], dr = clamp(g.w * 0.045, 14, 34), px = sx / 100 * g.hw - g.x, py = sy / 100 * g.hh - g.y
      var vis = smooth((s.elev - 0.02) / 0.16)
      var disc = s.moon ? [207, 227, 224] : [lerp(k.c.key[0], 255, 0.55), lerp(k.c.key[1], 255, 0.55), lerp(k.c.key[2], 255, 0.5)]
      if (vis > 0.01) {
        sp.push('radial-gradient(circle at ' + px.toFixed(1) + 'px ' + py.toFixed(1) + 'px,' + rgba(disc, vis) + ' 0,' + rgba(disc, vis) + ' ' + dr.toFixed(1) + 'px,' + rgba(k.c.key, 0.40 * vis) + ' ' + (dr + 2).toFixed(1) + 'px,' + rgba(k.c.key, 0) + ' ' + (dr * 4.2).toFixed(1) + 'px)')
      }
      if (k.st > 0.05) sp.push.apply(sp, stars(g, k.st))
      sp.push('linear-gradient(180deg,' + rgba(k.c.top, k.skyA) + ' 0,' + rgba(k.c.hor, k.skyA * 0.92) + ' ' + g.hy.toFixed(0) + 'px)')
      var si = sp.join(',')
      if (si !== L.cache.s) { L.cache.s = si; L.s.style.backgroundImage = si }
    }
    L.cloudOp = g.vis ? clamp(s.elev * 1.4, 0, 1) * (s.moon ? 0 : 1) : 0
    if (L.cl) L.cl.style.opacity = L.cloudOp
  }

  var STARS = [[.12, .06], [.27, .13], [.41, .04], [.55, .11], [.68, .05], [.83, .12], [.92, .07], [.2, .19], [.76, .18], [.48, .17], [.34, .09], [.62, .15]]
  function stars (g, a) {
    var out = []
    for (var i = 0; i < STARS.length; i++) {
      var x = STARS[i][0] * g.w, y = STARS[i][1] * g.hy, r = i % 3 ? 1.2 : 1.8
      out.push('radial-gradient(circle at ' + x.toFixed(0) + 'px ' + y.toFixed(0) + 'px,rgba(236,244,240,' + (a * (i % 3 ? 0.7 : 0.95)).toFixed(2) + ') 0,rgba(236,244,240,' + (a * 0.6).toFixed(2) + ') ' + r + 'px,rgba(236,244,240,0) ' + (r + 1.2) + 'px)')
    }
    return out
  }

  // tier 2: soft cloud shadows slide over the field (compositor only, one element)
  proto.clouds = function (on) {
    var L = this
    if (on && !L.cl && L.pl.sky && L.geometry().vis && Element.prototype.animate) {
      var c = D.createElement('div'); c.className = 'al-c'
      c.style.backgroundImage = 'radial-gradient(ellipse 14% 22% at 12% 42%,rgba(12,24,24,.16),rgba(12,24,24,0) 100%),radial-gradient(ellipse 12% 20% at 47% 66%,rgba(12,24,24,.14),rgba(12,24,24,0) 100%),radial-gradient(ellipse 16% 24% at 81% 36%,rgba(12,24,24,.15),rgba(12,24,24,0) 100%)'
      c.style.opacity = L.cloudOp || 0
      L.root.insertBefore(c, L.v)
      try { L.cla = c.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }], { duration: 70000, iterations: Infinity, easing: 'linear' }) } catch (e) {}
      L.cl = c
    } else if (!on && L.cl) { try { if (L.cla) L.cla.cancel() } catch (e) {} L.cl.remove(); L.cl = null; L.cla = null }
  }

  /* an attack dims the light for a beat, then it comes back (PRD 3.12) */
  proto.dimNow = function () {
    var L = this, t = now()
    if (!L.cineOn) return L.cineT && t < L.cineT + 400 ? 0.4 * (1 - (t - L.cineT) / 400) : 0
    return 0.4 * clamp((t - L.cineStart) / 260, 0, 1)
  }
  proto.cine = function (kind) {
    var L = this, t = now()
    if (L.dead || L.rm || L.tier < 1) return
    if (kind === 'end') {
      if (L.cineOn) { L.cineOn = false; L.cineT = t; L.v.classList.remove('on') }
      return
    }
    var hold = kind === 'windup' ? 1800 : kind === 'sig' ? 1500 : 900
    L.holdUntil = Math.max(L.holdUntil, t + hold)
    if (!L.cineOn) { L.cineOn = true; L.cineStart = t; L.v.classList.add('on') }
    clearTimeout(L.cineTm)
    L.cineTm = setTimeout(function () { L.cine('end') }, Math.max(60, L.holdUntil - t))   // the pace does not depend on the 2 Hz tick
  }

  proto.set = function (o) {
    var L = this
    if (!o) return L
    if (o.hour != null) { L.h0 = ((+o.hour % 24) + 24) % 24; L.P = 0; L.Pt = 0; L.hour = L.h0; L.lastInc = now() }
    if (o.hold != null) L.hold = !!o.hold
    if (L.hold && o.hour != null) L.hour = L.h0
    L.geo = null; L.dirty = true
    L.tick(true)
    return L
  }

  proto.state = function () {
    var L = this, c = L.cur || { s: L.solve() }, s = c.s, a = L.times.slice().sort(function (x, y) { return x - y }), n = a.length
    var sum = 0; for (var i = 0; i < n; i++) sum += a[i]
    return {
      on: !L.dead, tier: L.tier, plate: L.pname, mood: L.pl.mood, skin: L.skin, hour: +s.h.toFixed(3), phase: phaseOf(s.h), body: s.moon ? 'moon' : 'sun',
      angle: +s.theta.toFixed(2), elev: +s.elev.toFixed(3), dim: +L.dimNow().toFixed(3), reduced: L.rm, ticks: L.ticks, p: +L.P.toFixed(4), hold: L.hold,
      avgMs: n ? +(sum / n).toFixed(3) : 0, p95Ms: n ? +a[Math.min(n - 1, Math.floor(n * 0.95))].toFixed(3) : 0,
      layers: L.root ? L.root.children.length : 0, sky: !!(L.geo && L.geo.vis), lx: L.lx, sx: L.sx, sy: L.sy, yielded: L.yielded, animations: L.root && L.root.getAnimations ? L.root.getAnimations({ subtree: true }).length : 0
    }
  }

  proto.destroy = function () {
    var L = this
    if (L.dead) return
    L.dead = true
    clearTimeout(L.timer); clearTimeout(L.cineTm)
    W.removeEventListener('resize', L.onResize); D.removeEventListener('visibilitychange', L.onVis)
    if (L.ro) L.ro.disconnect()
    L.clouds(false)
    L.unyield()
    try { if (L.root.parentNode) L.root.parentNode.removeChild(L.root) } catch (e) {}
    var vs = L.varHost.style
    ;['--lx', '--ly', '--al-ang', '--al-sx', '--al-sl', '--al-so'].forEach(function (n) { vs.removeProperty(n) })
    if (L.fixed) D.body.classList.remove('al-on-classic'); else L.host.classList.remove('al-on')
    if (cur === L) cur = null
  }

  /* the attack dim is fed by the shared attack effects, wrapped once (the pattern of dunia-cinema.js hookMoments) */
  function wrap (o, k, kind) {
    if (!o || typeof o[k] !== 'function' || o[k].__al) return
    var f = o[k], w = function () { try { if (cur) cur.cine(kind) } catch (e) {} return f.apply(this, arguments) }
    w.__al = true; o[k] = w
  }
  function hook () {
    var P = W.VFX && W.VFX.Poke
    if (!P) return false
    wrap(P, 'windup', 'windup'); wrap(P, 'signature', 'sig'); wrap(P, 'impact', 'impact')
    return true
  }

  W.ArenaLight = {
    mount: function (host, o) {
      if (OFF || !host) return null
      try {
        if (cur) cur.destroy()
        var L = new Light(host, o)
        cur = L
        if (!hook()) { W.addEventListener('load', hook) }
        return L
      } catch (e) { try { if (cur) cur.destroy() } catch (x) {} cur = null; return null }
    },
    state: function () { return cur ? cur.state() : { on: false } },
    set: function (o) { return cur ? (cur.set(o), true) : false },
    cine: function (k) { if (cur) cur.cine(k) },
    version: 1
  }
})()
