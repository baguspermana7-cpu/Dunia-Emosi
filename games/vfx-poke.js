/* ============================================================================
 * vfx-poke.js — Pokemon attack effects on top of the shared VFX library (window.VFX.Poke)
 * Per move TYPE (18): wind-up aura, projectile head + type trail, impact burst,
 * crit / super-effective extra, soft whiff on a miss, heal / shield for status moves.
 * Data lives in vfx-db (sets); this file is only the grammar. Every call is
 * GUARDED + ADDITIVE: returns false when the library is not ready so the caller
 * keeps its existing effect. Timing is the caller's (duration/onHit pass through).
 * ES5, no build step.   Reduced motion is handled inside VFX.play (fade only).
 * ==========================================================================*/
(function () {
  'use strict'
  var W = (typeof window !== 'undefined' ? window : globalThis)
  if (!W.VFX || W.VFX.Poke) return
  var VFX = W.VFX

  function ctr (t) {
    if (!t) return null
    if (!t.nodeType && typeof t.x === 'number') return { x: t.x, y: t.y, w: t.w || 80, h: t.h || 80 }
    try { var r = t.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.45, w: r.width, h: r.height } } catch (e) { return null }
  }
  function setOf (type) { var s = VFX.sets && VFX.sets(type); return (s && s.head) ? s : null }
  function ready () { return !!(VFX.db && VFX.db() && VFX.play) }
  // PRD-105: true = the GENTLE version (DuniaMotion), never 'no effect': it flies and lands, without shake, zoom, flash or spin
  function red () { try { return W.DuniaMotion ? W.DuniaMotion.gentle() : !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches) } catch (e) { return false } }
  function hsl (h, s, l, a) { return 'hsla(' + h + ',' + s + '%,' + l + '%,' + (a == null ? 1 : a) + ')' }
  function rnd (a, b) { return a + Math.random() * (b - a) }

  // ── procedural shapes: guarantee a readable, opaque-cored projectile/burst even before the sprite sheets decode ──
  var SHAPE = { fire: 'orb', water: 'orb', electric: 'bolt', grass: 'leaf', ice: 'shard', fighting: 'orb', poison: 'orb', ground: 'rock',
    flying: 'ring', psychic: 'ring', bug: 'leaf', rock: 'rock', ghost: 'wisp', dragon: 'orb', dark: 'wisp', steel: 'shard', fairy: 'star', normal: 'orb' }
  var CLIP = { shard: 'polygon(50% 0,100% 50%,50% 100%,0 50%)', rock: 'polygon(12% 30%,40% 4%,78% 12%,98% 46%,84% 88%,42% 98%,6% 72%)',
    star: 'polygon(50% 0,62% 36%,100% 38%,70% 60%,82% 100%,50% 76%,18% 100%,30% 60%,0 38%,38% 36%)',
    flame: 'polygon(50% 0,64% 22%,86% 48%,92% 72%,76% 94%,50% 100%,24% 94%,8% 72%,14% 48%,36% 22%)',
    hand: 'polygon(30% 100%,28% 55%,16% 30%,24% 24%,34% 44%,36% 8%,46% 4%,48% 40%,54% 2%,64% 4%,62% 40%,72% 14%,81% 20%,74% 50%,86% 38%,92% 46%,76% 70%,72% 100%)' }
  var live = 0, sigLive = 0, gen = 0, pool = []
  function node (kind, size, z) {
    var n = pool.pop() || document.createElement('div')
    n.setAttribute('aria-hidden', 'true'); n.setAttribute('data-vfx', kind); n.setAttribute('data-vfx-tint', '')
    n.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;border-radius:50%;z-index:' + (z || 99994) + ';width:' + size + 'px;height:' + size + 'px;will-change:transform,opacity;backface-visibility:hidden;translate:-999px -999px'
    document.body.appendChild(n); live++; n._g = ++gen
    if (/^sig/.test(kind)) sigLive++
    return n
  }
  function drop (n) {
    // a pooled node must not keep an animation (fill: forwards/both) of its last use: it would rotate/scale the next effect that takes it
    try { if (n._an) { n._an.cancel(); n._an = null } } catch (e) {}
    try { if (n._spin) { n._spin.cancel(); n._spin = null } if (n._strip && n._strip.parentNode === n) n.removeChild(n._strip); n._ride = null; n.removeAttribute('data-vfx3d') } catch (e) {}
    try { if (n.parentNode) { var sg = /^sig/.test(n.getAttribute('data-vfx') || ''); n.parentNode.removeChild(n); live--; if (sg) sigLive--; n.style.cssText = ''; n.removeAttribute('data-vfx'); if (pool.length < 24 && n.tagName === 'DIV') pool.push(n) } } catch (e) {}   // v66.29: only divs are pooled (the lightning <svg> went in and came back as an invisible head or burst)
  }
  function shapeStyle (n, type, hue, size, shape) {
    var sh = shape || SHAPE[type] || 'orb', st = n.style
    if (sh === 'orb' || sh === 'wisp') {
      var dark = (type === 'ghost' || type === 'dark')
      st.background = 'radial-gradient(circle at 38% 36%,#fff 0,' + hsl(hue, 95, dark ? 72 : 78) + ' 22%,' + hsl(hue, 92, dark ? 42 : 56) + ' 55%,' + hsl(hue, 90, 38, 0.9) + ' 70%,' + hsl(hue, 90, 40, 0) + ' 74%)'
      st.boxShadow = '0 0 ' + Math.round(size * 0.2) + 'px ' + Math.round(size * 0.06) + 'px ' + hsl(hue, 95, 58, 0.7)
      if (sh === 'wisp') st.filter = 'blur(1.2px)'
    } else if (sh === 'ring') {
      st.background = 'radial-gradient(circle,' + hsl(hue, 90, 80, 0.55) + ' 0,' + hsl(hue, 90, 70, 0.15) + ' 60%,transparent 62%)'
      st.border = Math.max(5, Math.round(size * 0.1)) + 'px solid ' + hsl(hue, 95, 68)
      st.boxSizing = 'border-box'
    } else if (sh === 'leaf') {
      st.borderRadius = '0 100% 0 100%'; st.height = Math.round(size * 0.6) + 'px'
      st.background = 'linear-gradient(135deg,' + hsl(hue, 70, 70) + ',' + hsl(hue, 75, 40) + ')'
      st.boxShadow = '0 0 ' + Math.round(size * 0.3) + 'px ' + hsl(hue, 90, 55, 0.7)
    } else {
      st.borderRadius = '0'; st.clipPath = CLIP[sh]
      st.background = sh === 'flame' ? 'radial-gradient(ellipse at 50% 72%,#fff 0,' + hsl(hue + 22, 100, 76) + ' 22%,' + hsl(hue + 8, 100, 56) + ' 52%,' + hsl(hue - 8, 95, 42) + ' 86%)' : sh === 'hand' ? 'linear-gradient(0deg,' + hsl(hue, 60, 9) + ',' + hsl(hue, 55, 30) + ' 70%,' + hsl(hue, 70, 52) + ')' : sh === 'rock' ? 'linear-gradient(135deg,#c9b08a,#7a5c3a 55%,#4d3822)' : (sh === 'star' ? 'radial-gradient(circle,#fff 0,' + hsl(hue, 95, 66) + ' 42%,' + hsl(hue, 90, 48) + ' 100%)' : 'linear-gradient(135deg,#fff,' + hsl(hue, 85, 72) + ' 50%,' + hsl(hue, 85, 55) + ')')
    }
  }
  function anim (n, kf, ms, done, ease) {
    try {
      var a = n.animate(kf, { duration: ms, easing: ease || 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' })
      a.onfinish = function () { try { a.cancel() } catch (e) {} drop(n); if (done) done() }
      setTimeout(function () { drop(n) }, ms + 400)
    } catch (e) { setTimeout(function () { drop(n); if (done) done() }, ms) }
  }
  // position via the individual `translate` property: WAAPI keyframes own `transform`, so the two never fight, and nothing triggers layout
  function put (n, x, y, tf) { n.style.translate = (x - parseFloat(n.style.width) / 2).toFixed(1) + 'px ' + (y - parseFloat(n.style.height) / 2).toFixed(1) + 'px'; if (tf) n.style.transform = tf }

  // bits (embers / droplets / shards / leaves / sparkles) thrown from a point
  function bits (type, hue, x, y, count, spread, size, ms) {
    var rm = red()
    for (var i = 0; i < count; i++) {
      if (live - sigLive >= 12) return   // garnish is capped (procedural nodes: <= ~16 live; signature nodes are budgeted by their own plan)
      var n = node('bit:' + (SHAPE[type] || 'orb'), size, 99993)
      shapeStyle(n, type, hue, size); n.style.boxShadow = 'none'
      var a = (i / count) * 6.283 + rnd(-0.3, 0.3), d = spread * rnd(0.6, 1.1)
      put(n, x, y)
      if (rm) { if (i % 4) { drop(n); continue } anim(n, [{ transform: 'translate(0,0) scale(1)', opacity: 0.9 }, { transform: 'translate(' + Math.cos(a) * d * 0.5 + 'px,' + Math.sin(a) * d * 0.5 + 'px) scale(.5)', opacity: 0 }], (ms || 520) * 1.25); continue }
      anim(n, [{ transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1 },
        { transform: 'translate(' + Math.cos(a) * d + 'px,' + (Math.sin(a) * d + (type === 'water' || type === 'rock' || type === 'ground' ? d * 0.35 : -d * 0.1)) + 'px) scale(.3) rotate(' + rnd(-240, 240) + 'deg)', opacity: 0 }], ms || 520)
    }
  }

  // wind-up: aura sprite hugging the attacker + a contracting charge ring + bits drawn in
  function windup (type, el, o) {
    o = o || {}
    var s = ready() && setOf(type); if (!s || !el) return false
    var c = ctr(el); if (!c) return false
    prime([type])
    var vis = Math.max(90, Math.max(c.w, c.h) * 1.35), dur = o.duration || 340
    VFX.play(s.windup.id, { follow: el, loop: true, duration: dur, size: vis, vis: true, filter: s.windup.filter, blend: 'normal', z: 99989 })
    var hue = s.hue, t = String(type).toLowerCase()
    var ring = node('windup-ring', Math.round(vis * 1.15), 99989)
    ring.style.border = '6px solid ' + hsl(hue, 95, 65, 0.9)
    put(ring, c.x, c.y)
    anim(ring, red() ? [{ transform: 'scale(1.15)', opacity: 0 }, { transform: 'scale(1)', opacity: 0.8, offset: 0.7 }, { transform: 'scale(.95)', opacity: 0 }] : [{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'scale(1)', opacity: 0.95, offset: 0.7 }, { transform: 'scale(.85)', opacity: 0 }], dur, null, 'ease-in')
    for (var i = 0; i < (red() ? 2 : 6); i++) {
      var b = node('bit:charge', Math.max(10, Math.round(vis * 0.09)), 99990); shapeStyle(b, t, hue, 12); b.style.boxShadow = 'none'
      var a = (i / 6) * 6.283, r0 = vis * 0.8
      put(b, c.x + Math.cos(a) * r0, c.y + Math.sin(a) * r0)
      anim(b, [{ transform: 'translate(0,0) scale(1)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: 'translate(' + (-Math.cos(a) * r0) + 'px,' + (-Math.sin(a) * r0) + 'px) scale(.4)', opacity: 0.9 }], dur, null, 'ease-in')
    }
    return true
  }

  // impact: opaque flash core + shock ring + thrown bits + library sprite + recoil/shake/hit-stop
  function burst (s, type, to, o, defSize) {
    var hue = s.hue, big = !!(o.big || o.superEff || o.crit)
    var vis = Math.max(110, defSize * (big ? 1.5 : 1.25)), ms = red() ? 280 : (big ? 600 : 520)
    var core = node('impact-core', Math.round(vis), 99993)
    core.style.background = 'radial-gradient(circle,#fff 0,' + hsl(hue, 100, 88) + ' 22%,' + hsl(hue, 95, 62, 0.95) + ' 52%,' + hsl(hue, 95, 55, 0) + ' 72%)'
    put(core, to.x, to.y)
    anim(core, red() ? [{ transform: 'scale(.8)', opacity: 0.85 }, { transform: 'scale(1.1)', opacity: 0 }] : [{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1)', opacity: 0.95, offset: 0.3 }, { transform: 'scale(1.15)', opacity: 0 }], ms * 0.8)
    {
      var ring = node('impact-ring', Math.round(vis * 0.9), 99993), rr = red()
      ring.style.border = Math.max(6, Math.round(vis * 0.05)) + 'px solid ' + hsl(hue, 95, 78)
      put(ring, to.x, to.y); anim(ring, rr ? [{ transform: 'scale(.6)', opacity: 0.9 }, { transform: 'scale(1.1)', opacity: 0 }] : [{ transform: 'scale(.35)', opacity: 1 }, { transform: 'scale(1.35)', opacity: 0 }], ms)
      bits(String(type).toLowerCase(), hue, to.x, to.y, big ? 12 : 8, vis * 0.55, Math.max(14, Math.round(vis * 0.12)), ms)
    }
    VFX.play(s.impact.id, { x: to.x, y: to.y, size: vis * 1.1, vis: true, pop: [0.55, 1], blend: 'normal', filter: s.impact.filter, duration: ms, essential: true, z: 99992 })
    extras(s, to, o, vis)
  }

  // crit / super-effective extras at the impact point
  function extras (s, to, o, vis) {
    var n = o.crit ? 3 : (o.superEff ? 2 : 0)
    if (!n) return
    if (red()) n = 0   // PRD-105 gentle: the flare says 'strong hit', no spinning stars around it
    VFX.play(s.flare.id, { x: to.x, y: to.y, size: (vis || 120) * 1.3, vis: true, filter: s.flare.filter, duration: 420, essential: true, z: 99993 })
    for (var i = 0; i < n; i++) {
      var a = (i / n) * 6.283 + 0.4, d = (vis || 120) * 0.5
      VFX.play(s.crit.id, { x: to.x + Math.cos(a) * d, y: to.y + Math.sin(a) * d * 0.85, size: 44 + (o.crit ? 10 : 0), vis: true, filter: s.crit.filter,
        duration: 480, spin: (i % 2 ? 1 : -1) * 220, alpha: 0.95, z: 99993 })
    }
  }

  function shake (arena, dx, hold) {
    if (!arena || red() || !arena.animate) return
    var h = (hold || 0) / 330, tot = 330 + (hold || 0)
    var amp = [0, 1, -0.7, 0.45, -0.25, 0.1, 0]
    try {
      arena.animate(amp.map(function (a, i) { return { transform: 'translate3d(' + (a * dx).toFixed(1) + 'px,' + (-a * dx * 0.45).toFixed(1) + 'px,0)', offset: Math.min(1, [0, 0.12, 0.3, 0.48, 0.66, 0.84, 1][i] + (i > 1 ? h * 0.3 : 0)), easing: 'ease-out' } }),
        { duration: tot, easing: 'linear' })
    } catch (e) {}
  }
  function recoil (el, from, to) {
    if (!el || !el.animate) return
    var d = (from.x <= to.x ? 1 : -1) * (red() ? 0.5 : 1)   // PRD-105 gentle: half the knock-back
    try { el.animate([{ translate: '0 0' }, { translate: (d * 12) + 'px ' + (-4 * Math.abs(d)) + 'px', offset: 0.2, easing: 'cubic-bezier(.16,1,.3,1)' }, { translate: '0 0' }], { duration: 300 }) } catch (e) {}
  }

  // bolt (electric): jagged line attacker -> head
  function boltSvg () {
    var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg')
    svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('data-vfx', 'core:bolt'); svg.setAttribute('data-vfx-tint', '')
    svg.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:99994'
    var glow = document.createElementNS(NS, 'polyline'), core = document.createElementNS(NS, 'polyline')
    glow.setAttribute('fill', 'none'); glow.setAttribute('stroke', 'hsla(52,100%,60%,.55)'); glow.setAttribute('stroke-width', '16'); glow.setAttribute('stroke-linejoin', 'round')
    core.setAttribute('fill', 'none'); core.setAttribute('stroke', '#fffbe0'); core.setAttribute('stroke-width', '6'); core.setAttribute('stroke-linejoin', 'round')
    svg.appendChild(glow); svg.appendChild(core); document.body.appendChild(svg); live++
    return { svg: svg, set: function (a, b) {
      var dx = b.x - a.x, dy = b.y - a.y, L = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / L, ny = dx / L, pts = [], N = Math.max(4, Math.round(L / 34))
      for (var i = 0; i <= N; i++) { var k = i / N, j = (i === 0 || i === N) ? 0 : rnd(-18, 18); pts.push(Math.round(a.x + dx * k + nx * j) + ',' + Math.round(a.y + dy * k + ny * j)) }
      glow.setAttribute('points', pts.join(' ')); core.setAttribute('points', pts.join(' '))
    }, end: function () { drop(svg) } }
  }

  // projectile attacker -> target; o: {duration,size(min),onHit,crit,superEff,big,arena}
  function launch (type, from, to, o) {
    o = o || {}
    var s = ready() && setOf(type); var a = ctr(from), b = ctr(to)
    if (!s || !a || !b) return false
    var t = String(type).toLowerCase(), hue = s.hue
    var head = Math.max(o.size || 70, Math.round(Math.max(a.w, a.h) * 0.42) * s.hs), defSize = Math.max(b.w, b.h)
    var core = null, bolt = null, lastBit = 0
    var calm = red()   // PRD-105 gentle: the core still flies, without its spin and wobble, with a sparser trail
    if (SHAPE[t] === 'bolt') bolt = boltSvg()
    else { core = node('core:' + SHAPE[t], Math.round(head * 0.9), 99994); shapeStyle(core, t, hue, head * 0.9) }
    function end () { if (core) { drop(core); core = null } if (bolt) { bolt.end(); bolt = null } }
    var dur = o.duration || 320, ang0 = 0
    VFX.projectile(s.head.id, a, b, {
      duration: dur, size: head, vis: true, filter: s.head.filter, spin: s.headSpin || 0,
      trail: s.trail.id, trailFilter: s.trail.filter, trailScale: 0.6,
      impact: null, arc: o.arc, onHit: o.onHit,
      onStep: function (x, y, k, ang, ms) {
        if (core && calm) put(core, x, y, 'rotate(' + ang + 'deg)')
        else if (core) { put(core, x, y, 'rotate(' + (SHAPE[t] === 'leaf' || SHAPE[t] === 'shard' || SHAPE[t] === 'rock' || SHAPE[t] === 'star' ? ms * 0.8 : ang) + 'deg) scale(' + (0.96 + 0.07 * Math.sin(ms / 95)) + ')') }
        if (bolt) bolt.set(a, { x: x, y: y })
        // gentle: the flight keeps its head, core and sparse trail, no thrown bits
        if (!calm && ms - lastBit > 45) { lastBit = ms; bits(t, hue, x, y, 1, head * 0.35, Math.max(10, Math.round(head * 0.2)), 420) }
      },
      onEnd: function (p) {
        if (bolt) { try { bolt.set(a, b) } catch (e) {} var bb = bolt; bolt = null; setTimeout(function () { bb.end() }, 120) }
        end()
        if (o.noBurst) { if (o.onEnd2) try { o.onEnd2() } catch (e) {} return }
        burst(s, t, p || b, o, defSize)
        // recoil + shake (+ ~60 ms hit-stop on super-effective / crit)
        var big = !!(o.superEff || o.crit)
        recoil(typeof to.getBoundingClientRect === 'function' ? to : null, a, b)
        shake(o.arena, big ? 10 : 6, big ? 60 : 0)
      }
    })
    if (calm) setTimeout(end, Math.round(dur * 1.25) + 220)   // a safety net: onEnd drops it on landing
    return true
  }

  // impact only (callers that keep their own projectile)
  function impact (type, to, o) {
    o = o || {}
    var s = ready() && setOf(type); var b = ctr(to)
    if (!s || !b) return false
    burst(s, String(type).toLowerCase(), b, o, Math.max(b.w, b.h, 90))
    return true
  }

  // miss: soft whiff past the target
  function whiff (type, from, to) {
    var s = ready() && VFX.sets('_whiff'); var a = ctr(from), b = ctr(to)
    if (!s || !a || !b) return false
    var dir = b.x >= a.x ? 1 : -1
    VFX.play(s.windup.id, { x: b.x + dir * 64, y: b.y - 26, size: 90, vis: true, filter: s.windup.filter, duration: 520, alpha: 0.7, z: 99992 })
    VFX.play(s.impact.id, { x: b.x + dir * 40, y: b.y - 40, size: 44, vis: true, filter: s.impact.filter, duration: 420, alpha: 0.8, spin: dir * 120, z: 99992 })
    return true
  }

  // status moves: 'heal' | 'shield'
  function status (kind, el, o) {
    o = o || {}
    var s = ready() && VFX.sets(kind === 'shield' ? '_shield' : '_heal'); var c = ctr(el)
    if (!s || !c) return false
    var size = Math.max(96, (c.w || 80) * 1.5)
    VFX.play(s.windup.id, { follow: el, size: size, filter: s.windup.filter, duration: o.duration || 700, z: 99989 })
    if (s.impact) VFX.play(s.impact.id, { follow: el, size: size * 0.9, filter: s.impact.filter, duration: o.duration || 700, z: 99990, essential: true })
    if (kind !== 'shield' && s.sparkle) {
      for (var i = 0; i < 4; i++) VFX.play(s.sparkle.id, { x: c.x + (i - 1.5) * 26, y: c.y - 6 - i * 8, size: 26, filter: s.sparkle.filter, duration: 600 + i * 70, spin: 160, z: 99991 })
    }
    return true
  }

  // warm every sheet a battle can use (call once at battle start)
  function prime (types) {
    if (!ready()) return false
    var ids = [], seen = {}
    function add (p) { if (p && p.id) { if (!seen[p.id]) { seen[p.id] = 1; ids.push(p.id) } if (p.filter) VFX.bake(p.id, p.filter) } }
    var all = types || Object.keys(VFX.db().sets || {})
    for (var i = 0; i < all.length; i++) {
      var s = VFX.db().sets[all[i]]; if (!s) continue
      add(s.windup); add(s.head); add(s.trail); add(s.impact); add(s.crit); add(s.flare); add(s.sparkle)
    }
    VFX.preload(ids); return true
  }

  // ══ per-type cinematic signature attacks (owner 2026-12-19 "kurang cinematic, kurang wow ... harus unique") ══════════════
  // VFX.Poke.signature(type, from, to, o) plays one attack with its OWN shape of motion per type. A normal hit is short
  // (impact <= ~380 ms, whole effect <= 900 ms); o.big / o.ko / o.superEff is the full cinematic version (impact at
  // ~1.0-1.35 s, whole effect 1.4-2.2 s): a type-colour vignette, 2-4x the sources, the last stretch to the target slowed
  // down (slow-motion hold) and a heavier impact + shake. The impact (burst) lands at ONE moment, landMs; the caller
  // resolves HP / KO after landMs and waits for `ms` before the card changes. Every effect node animates transform +
  // opacity only (WAAPI, no per-frame JS), is tracked, and is removed again. Reduced motion: one short fade, no sweep.
  var TAU = 6.283185
  function lerp (a, b, k) { return a + (b - a) * k }
  // slow-motion approach: in a big hit the last 30 % of the time covers only the last 20 % of the distance
  function slow (k, big) { return big ? (k < 0.7 ? k / 0.7 * 0.8 : 0.8 + (k - 0.7) / 0.3 * 0.2) : k * k * (3 - 2 * k) }
  function P (t, x, y, s, r, o, sy) { return { t: t, x: x, y: y, s: s, r: r, o: o, sy: sy } }
  function cnt (c, normal, big) { var v = c.big ? big : normal; return c.ko ? Math.round(v * 1.2) : v }
  // owner 2026-12-19 "kurang bagus, harus sangat bagus" + "gunakan sculta utk buat 3d": leaves, boulders, ice crystals,
  // steel blades, stars and gems are real 3D models (tools/vfx3d/*.sculta), rendered as a 16-frame tumble with light and
  // shadow (tools/vfx3d/render.py, transparent) and played here as a sprite strip: each piece turns in space as it flies
  var DIR3D = (function () { try { var sc = document.querySelector('script[src*="vfx-poke"]'); return sc ? sc.getAttribute('src').replace(/vfx-poke[^/]*$/, '') : '' } catch (e) { return '' } })() + 'assets/vfx3d/'
  function model3d (t, shape) {
    if (shape === 'drop' || shape === 'glove') return shape
    if (shape === 'leaf' && t !== 'bug') return 'leaf'
    if (shape === 'rock') return 'rock'
    if (shape === 'shard') return t === 'steel' ? 'blade' : (t === 'ice' ? 'ice' : null)
    if (shape === 'star' && t === 'fairy') return 'star'
    if (shape === 'orb' && t === 'psychic') return 'gem'
    return null
  }
  var c3dBig = false
  function skin3d (n, m, size) {
    var st = n.style, d = Math.round(size * (c3dBig ? 2.0 : 1.55))
    st.width = st.height = d + 'px'; st.borderRadius = '0'; st.clipPath = 'none'; st.boxShadow = 'none'; st.filter = ''; st.border = '0'
    st.background = 'none'; st.overflow = 'hidden'
    n.setAttribute('data-vfx3d', m)
    // the tumble: the 16-frame strip slides under the piece's window on a step clock (a transform animation, so the
    // compositor runs it: no repaint per frame), each piece at its own speed and phase
    var k = n._strip || (n._strip = document.createElement('i'))
    k.style.cssText = 'position:absolute;left:0;top:0;width:' + (16 * d) + 'px;height:' + d + 'px;background:url("' + DIR3D + m + '.webp") 0 0 / 100% 100% no-repeat;will-change:transform'
    n.appendChild(k)
    try { n._spin = k.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(' + (-16 * d) + 'px)' }], { duration: 520 + Math.round(Math.random() * 360), iterations: Infinity, easing: 'steps(16, jump-end)', delay: -Math.round(Math.random() * 500) }) } catch (e) {}
  }
  // a DB sprite rides a moving piece while it is visible (fire, bubbles, smoke, dragon flame): the library's own animated
  // art, not a CSS blob. key = the set's slot (head / trail / impact), k = size factor
  var RIDE = { 'sig-src:fire': ['head', 2.8], 'sig-geyser:water': ['head', 2.2], 'sig-flame:dragon': ['trail', 1.8],
    'sig-charge:dragon': ['windup', 1.6], 'sig-cloud:poison': ['head', 1.5], 'sig-fume:poison': ['trail', 1.4], 'sig-mist:ghost': ['head', 1.6], 'sig-comet:normal': ['head', 1.7],
    'sig-flash:electric': ['impact', 1.4], 'sig-bug:bug': ['trail', 2.6] }
  function mk (c, label, size, shape, w, h) {
    var n = node(label, Math.round(size), 99991), m = model3d(c.t, shape)
    if (m) skin3d(n, m, size)
    else if (shape === 'flame') {   // a white-hot core; the library's animated fire rides on it (RIDE)
      n.style.width = n.style.height = Math.round(size * 0.7) + 'px'; n.style.borderRadius = '50%'
      n.style.background = 'radial-gradient(circle,#fff 0,#fff6c8 26%,' + hsl(36, 100, 60, 0.95) + ' 48%,' + hsl(20, 100, 50, 0) + ' 72%)'
      n.style.boxShadow = '0 0 ' + Math.round(size * 0.5) + 'px ' + Math.round(size * 0.12) + 'px ' + hsl(28, 100, 55, 0.75)
    } else {
      shapeStyle(n, c.t, c.hue, size, shape); n.style.filter = ''
      if (size < 30) n.style.boxShadow = 'none'
      if (w) n.style.width = w + 'px'
      if (h) n.style.height = h + 'px'
    }
    var r = RIDE[label], e = r && c.s && c.s[r[0]]
    if (e && e.id) n._ride = { id: e.id, filter: e.filter, size: Math.round(Math.max(size, w || 0) * r[1]) }
    c.n++
    return n
  }
  // one WAAPI timeline per node; `off` = when (ms after the call) the node was created, so c.end stays honest
  function play (c, n, kf, total, off) {
    var g = n._g; off = off || 0; c.end = Math.max(c.end, off + total); n.style.opacity = '0'
    try { var a = n.animate(kf, { duration: Math.max(1, total), easing: 'linear', fill: 'both' }); n._an = a; a.onfinish = function () { try { a.cancel() } catch (e) {} if (n._g === g) drop(n) } } catch (e) {}
    setTimeout(function () { if (n._g === g) drop(n) }, total + 500)
    if (n._ride) ride(n, kf, total)
  }
  function ride (n, kf, total) {
    var g = n._g, R = n._ride, on = -1, offT = 0, i, k
    n._ride = null
    for (i = 0; i < kf.length; i++) { k = kf[i].offset == null ? i / Math.max(1, kf.length - 1) : kf[i].offset; if ((kf[i].opacity == null ? 1 : kf[i].opacity) >= 0.45) { if (on < 0) on = k; offT = k } }
    if (on < 0 || offT <= on) return
    setTimeout(function () {
      if (n._g !== g || !VFX.play) return
      try { VFX.play(R.id, { follow: n, loop: true, duration: Math.max(120, (offT - on) * total), size: R.size, vis: true, filter: R.filter, z: 99992 }) } catch (e) {}
    }, on * total)
  }
  function track (c, n, pts, off) {
    var p0 = pts[0], end = pts[pts.length - 1].t || 1, kf = [], i, p, s, sy
    put(n, p0.x, p0.y)
    for (i = 0; i < pts.length; i++) {
      p = pts[i]; s = p.s == null ? 1 : p.s; sy = p.sy == null ? s : p.sy
      kf.push({ transform: 'translate(' + (p.x - p0.x).toFixed(1) + 'px,' + (p.y - p0.y).toFixed(1) + 'px) rotate(' + (p.r || 0).toFixed(0) + 'deg) scale(' + s.toFixed(2) + ',' + sy.toFixed(2) + ')', opacity: p.o == null ? 1 : p.o, offset: Math.min(1, p.t / end) })
    }
    play(c, n, kf, end, off)
  }
  // sampled travel p -> q over [t0,t1]: bow (sideways bend) lift (up bend) wobN/wobA (side wobble) sp (spin) s0/s1 y0/y1 (scale) o0/o1 (opacity)
  function trip (c, p, q, t0, t1, o) {
    o = o || {}
    var out = [], N = o.N || 6, s, k, e, dx = q.x - p.x, dy = q.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / d, ny = dx / d
    for (s = 0; s <= N; s++) {
      k = s / N; e = o.ease === 'in' ? k * k : (o.ease === 'lin' ? k : slow(k, c.big))
      var side = Math.sin(Math.PI * e) * (o.bow || 0) + (o.wobN ? Math.sin(k * TAU * o.wobN + (o.ph || 0)) * o.wobA * (1 - k * 0.6) : 0)
      out.push(P(t0 + (t1 - t0) * k, p.x + dx * e + nx * side, p.y + dy * e + ny * side - Math.sin(Math.PI * e) * (o.lift || 0),
        lerp(o.s0 == null ? 1 : o.s0, o.s1 == null ? 1 : o.s1, k), (o.r0 || 0) + (o.sp || 0) * k, lerp(o.o0 == null ? 1 : o.o0, o.o1 == null ? 1 : o.o1, k),
        o.y0 == null ? null : lerp(o.y0, o.y1 == null ? o.y0 : o.y1, k)))
    }
    return out
  }
  function aim (pts) { for (var i = 0; i < pts.length; i++) { var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; pts[i].r = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI } return pts }
  function spiral (c, p, a0, turns, r0, r1, t0, t1, o) {   // spiral about p
    o = o || {}
    var out = [], N = o.N || 8, s, k, e, an, r
    for (s = 0; s <= N; s++) {
      k = s / N; e = o.ease === 'lin' ? k : slow(k, c.big); an = a0 + turns * TAU * e; r = lerp(r0, r1, e)
      out.push(P(t0 + (t1 - t0) * k, p.x + Math.cos(an) * r, p.y + Math.sin(an) * r * (o.sq || 1) - Math.sin(Math.PI * k) * (o.lift || 0),
        lerp(o.s0 == null ? 1 : o.s0, o.s1 == null ? 1 : o.s1, k), (o.r0 || 0) + (o.sp || 0) * k, lerp(o.o0 == null ? 1 : o.o0, o.o1 == null ? 1 : o.o1, k)))
    }
    return out
  }
  function vignette (c) {
    var v = node('sig-vignette', 10, 99988), ms = c.L + 560
    // four plain linear-gradient edges (type colour darkened): the radial gradient and a big inset shadow both rastered as a
    // hard diagonal wedge in headless Chrome at 1280x800
    var e = 'rgba(8,7,6,' + (c.ko ? 0.82 : 0.7) + ')', z = 'rgba(8,7,6,0)'   // neutral dark: a type tint washed the whole table green/violet
    v.style.cssText += ';width:100vw;height:100vh;border-radius:0;translate:0 0;background:linear-gradient(to bottom,' + e + ',' + z + ' 30%),linear-gradient(to top,' + e + ',' + z + ' 30%),linear-gradient(to right,' + e + ',' + z + ' 24%),linear-gradient(to left,' + e + ',' + z + ' 24%)'
    c.n++; play(c, v, [{ opacity: 0, offset: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0.85, offset: 0.78 }, { opacity: 0, offset: 1 }], ms)
  }
  // ── the cinematic frame of a big hit / K.O. (owner 2026-12-19 "harus sangat bagus"): black bars slide in like a film,
  // on impact a white flash, speed lines rushing into the target, and the type's own 3D pieces burst out of it ──
  function letterbox (c) {
    var ms = c.L + 700, hgt = Math.round(Math.min(c.H * 0.09, 76))
    for (var i = 0; i < 2; i++) {
      var bar = node('sig-bar', 10, 99995), top = i === 0
      bar.style.cssText += ';width:100vw;height:' + hgt + 'px;border-radius:0;background:#0b0a09;translate:0 ' + (top ? 0 : c.H - hgt) + 'px'
      c.n++; play(c, bar, [{ transform: 'translateY(' + (top ? -hgt : hgt) + 'px)', opacity: 1, offset: 0 }, { transform: 'translateY(0)', opacity: 1, offset: 0.16 },
        { transform: 'translateY(0)', opacity: 1, offset: 0.86 }, { transform: 'translateY(' + (top ? -hgt : hgt) + 'px)', opacity: 1, offset: 1 }], ms)
    }
  }
  function flash (c) {
    var f = node('sig-flash', 10, 99996)
    f.style.cssText += ';width:100vw;height:100vh;border-radius:0;translate:0 0;background:radial-gradient(circle at ' + Math.round(c.b.x) + 'px ' + Math.round(c.b.y) + 'px,#fff 0,rgba(255,250,235,.8) 22%,rgba(255,250,235,0) 62%)'
    c.n++; play(c, f, [{ opacity: 0 }, { opacity: c.ko ? 0.95 : 0.7, offset: 0.12 }, { opacity: 0 }], 260)
  }
  function lines (c) {   // speed lines: thin bright rays converging on the target, the centre kept clear
    var d = Math.round(Math.min(Math.max(c.W, c.H) * 0.9, 720)), n = node('sig-lines', d, 99994)
    n.style.background = 'repeating-conic-gradient(from 0deg at 50% 50%,rgba(255,255,255,0) 0deg 5deg,rgba(255,255,255,.75) 5.6deg,rgba(255,255,255,0) 6.6deg 11deg)'
    n.style.webkitMaskImage = n.style.maskImage = 'radial-gradient(circle,transparent 0,transparent 16%,#000 38%,#000 60%,transparent 72%)'
    put(n, c.b.x, c.b.y); c.n++
    play(c, n, [{ transform: 'scale(1.25) rotate(0deg)', opacity: 0 }, { transform: 'scale(1.05) rotate(4deg)', opacity: 0.9, offset: 0.15 }, { transform: 'scale(.9) rotate(9deg)', opacity: 0 }], 520)
  }
  // the type's 3D pieces thrown out of the target on impact, falling under gravity while they tumble
  var SHATTER = { water: ['drop', 'drop'], grass: ['leaf', 'leaf'], bug: ['leaf', 'leaf'], rock: ['rock', 'rock'], ground: ['rock', 'rock'], ice: ['ice', 'shard'], steel: ['blade', 'shard'],
    fairy: ['star', 'star'], psychic: ['gem', 'orb'], flying: ['feather', 'leaf'], fighting: ['rock', 'rock'], normal: ['star', 'star'],
    // 2026-12-19 "banyak vfx utk pertarungan": seven more Sculta pieces, so every type now throws 3D debris on impact
    fire: ['flame', 'flame'], electric: ['bolt', 'bolt'], poison: ['bubble', 'bubble'], ghost: ['wisp', 'wisp'], dragon: ['scale', 'scale'], dark: ['crescent', 'crescent'] }
  var SHATTER_MIX = { flying: 'leaf', dragon: 'flame' }   // every 2nd chip of these types is this model
  function shatter (c) {
    var sh = SHATTER[c.t]; if (!sh) return
    // a late landing (fire volleys land at 1340 ms) gets shorter debris, so a K.O. stays inside 2.2 s
    var n = c.ko ? 14 : (c.big ? 10 : 6), dur = c.big ? Math.min(900, 2150 - c.L) : 480, i
    for (i = 0; i < n; i++) {
      var a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 2.6 + rnd(-0.15, 0.15), v = (c.big ? 170 : 110) * rnd(0.6, 1.1), sz = (c.big ? 26 : 20) * rnd(0.8, 1.2)
      var p = node('sig-chip:' + c.t, Math.round(sz), 99993); skin3d(p, (i % 2 && SHATTER_MIX[c.t]) || sh[0], sz); c.n++
      var pts = [], q
      for (q = 0; q <= 6; q++) { var k = q / 6; pts.push(P(k * dur, c.b.x + Math.cos(a) * v * k, c.b.y + Math.sin(a) * v * k + 260 * k * k, 1 - 0.3 * k, rnd(-40, 40) * k, q === 0 ? 1 : (k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1))) }
      track(c, p, pts)
    }
  }
  var SVGNS = 'http://www.w3.org/2000/svg'
  function dropSvg (sv) { try { if (sv.parentNode) { sv.parentNode.removeChild(sv); live--; sigLive-- } } catch (e) {} }
  function jag (x0, y0, x1, y1, amp) {
    var d = Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)) || 1, N = Math.max(5, Math.round(d / 34)), nx = -(y1 - y0) / d, ny = (x1 - x0) / d, pts = [], i, j
    for (i = 0; i <= N; i++) { j = (i === 0 || i === N) ? 0 : rnd(-amp, amp); pts.push([x0 + (x1 - x0) * i / N + nx * j, y0 + (y1 - y0) * i / N + ny * j]) }
    return pts
  }
  function poly (pts, stroke, w) {
    var pl = document.createElementNS(SVGNS, 'polyline')
    pl.setAttribute('fill', 'none'); pl.setAttribute('stroke', stroke); pl.setAttribute('stroke-width', w); pl.setAttribute('stroke-linejoin', 'round'); pl.setAttribute('stroke-linecap', 'round')
    pl.setAttribute('points', pts.map(function (p) { return Math.round(p[0]) + ',' + Math.round(p[1]) }).join(' '))
    return pl
  }

  function soft (n, hue) {   // a billowing puff: soft edge, no highlight
    n.style.background = 'radial-gradient(circle,' + hsl(hue, 65, 58, 0.9) + ' 0,' + hsl(hue, 60, 42, 0.62) + ' 48%,' + hsl(hue, 60, 35, 0) + ' 72%)'; n.style.boxShadow = 'none'
  }
  // The plans. land = [normal, big] ms; run(c) creates every node of the attack. a = attacker point, b = target point.
  var SIG = {
    fire: { kind: 'flame-volleys', land: [360, 1340], run: function (c) {
      // owner: "serangan api muncul dari banyak sumber terus menembak ke lawan": flame sources ignite around the attacker, then each fires a curving volley
      var n = cnt(c, 3, 7), L = c.L, base = Math.atan2(c.a.y - c.b.y, c.a.x - c.b.x), R = c.big ? 150 : 92, i, h
      for (i = 0; i < n; i++) {
        var f = i / (n - 1), an = base + (f - 0.5) * (c.big ? 3.5 : 2.2), sx = Math.max(26, Math.min(c.W - 26, c.a.x + Math.cos(an) * R)), sy = Math.max(26, Math.min(c.H - 26, c.a.y + Math.sin(an) * R))
        var ta = 0.26 * L * f, tf = 0.46 * L + 0.1 * L * f, tl = 0.74 * L + 0.26 * L * f
        for (h = 0; h < 2; h++) {
          var fs = (h ? 0.6 : 1) * (c.big ? 56 : 38), nd = mk(c, h ? 'sig-trail:fire' : 'sig-src:fire', fs, 'flame', fs * 0.8, fs * 1.5), lag = h ? 70 : 0
          var pts = [P(0, sx, sy, 0.2, 0, 0), P(ta + 30 + lag, sx, sy, 0.4, 0, 0.9), P(ta + 0.2 * L + lag, sx, sy, 1, 0, 1), P(tf + lag, sx, sy, 1.18, 0, 1)]
          var fl = aim(trip(c, { x: sx, y: sy }, c.b, tf + lag, tl + lag, { bow: (f - 0.5) * (c.big ? 150 : 70), lift: c.big ? 30 : 14, s0: 1.18, s1: h ? 0.5 : 0.8, o1: 0.85 }))
          fl.forEach(function (p) { p.r -= 90 })   // the flame's tip trails behind its head
          track(c, nd, pts.concat(fl.slice(1)))
        }
      }
    } },
    water: { kind: 'hydro-spiral', land: [340, 1180], run: function (c) {
      // streams of 3D water drops corkscrew from the attacker into the target, bubbles riding the leading drops;
      // on impact a geyser of drops shoots up through the target
      var ns = cnt(c, 2, 4), per = c.big ? 7 : 5, L = c.L, i, j
      for (i = 0; i < ns; i++) {
        var ph = i * TAU / ns, t1 = L - (ns - 1 - i) * 0.05 * L
        for (j = 0; j < per; j++) {
          var lag = j * (c.big ? 55 : 40), sz = (c.big ? 30 : 24) * (1 - j * 0.08), dr = mk(c, j === 0 && i < 2 ? 'sig-geyser:water' : 'sig-drop:water', sz, 'drop')
          track(c, dr, [P(0, c.a.x, c.a.y, 0.3, 0, 0)].concat(trip(c, c.a, c.b, 0.12 * L + lag, t1 + lag * 0.4, { wobN: 1.5, wobA: c.big ? 46 : 30, ph: ph, s0: 0.6, s1: 1.1, o0: 1, o1: 1, N: 10 })))
        }
      }
      var d = cnt(c, 5, 12), dur = c.big ? 760 : 420
      setTimeout(function () {
        for (var k = 0; k < d; k++) {
          var g = mk(c, 'sig-spout:water', c.big ? 26 : 20, 'drop'), x = c.b.x + (k / (d - 1) - 0.5) * (c.big ? 100 : 56), up = (c.big ? 130 : 70) + rnd(0, 40)
          track(c, g, [P(0, x, c.b.y + 12, 0.6, 0, 0), P(dur * 0.12, x, c.b.y, 1, 0, 1), P(dur * 0.5, x + rnd(-16, 16), c.b.y - up, 1, 0, 1), P(dur, x + rnd(-30, 30), c.b.y - up * 0.15, 0.6, 0, 0)], L)
        }
      }, L)
    } },
    grass: { kind: 'leaf-storm', land: [350, 1300], run: function (c) {
      // a storm of leaves spirals in from every side and tightens into the target
      var n = cnt(c, 9, 28), L = c.L, i, R0 = c.big ? 230 : 150
      for (i = 0; i < n; i++) {
        var f = i / (n - 1), sz = (c.big ? 30 : 22) + (i % 3) * 4, lf = mk(c, 'sig-leaf:grass', sz, 'leaf'), a0 = f * TAU * 2.7, t0 = 0.28 * L * ((i * 7) % n) / n, t1 = 0.72 * L + 0.28 * L * f
        var pts = spiral(c, c.b, a0, c.big ? 2.3 : 1.1, R0 * (0.7 + 0.3 * ((i * 5) % 7) / 7), 4, t0 + 1, t1, { N: 10, lift: c.big ? 56 : 20, sq: 0.8, sp: 720, s0: 0.5, s1: 0.9, o0: 0.1, o1: 0.95 })
        pts.unshift(P(0, pts[0].x, pts[0].y, 0.4, 0, 0))
        track(c, lf, pts)
      }
    } },
    electric: { kind: 'sky-bolts', land: [320, 1100], run: function (c) {
      // forked lightning strikes from above, one after another, the last one dead centre
      var n = cnt(c, 2, 5), L = c.L, i, j
      for (i = 0; i < n; i++) {
        var f = i / (n - 1), ts = L * (0.3 + 0.7 * f) - 40, tx = c.b.x + (i === n - 1 ? 0 : (i % 2 ? 1 : -1) * ((c.big ? 40 : 50) + 22 * i)), top = jag(tx + rnd(-30, 30), -20, tx, c.b.y, 22)
        var sv = document.createElementNS(SVGNS, 'svg')
        sv.setAttribute('aria-hidden', 'true'); sv.setAttribute('data-vfx', 'sig-bolt:electric'); sv.setAttribute('data-vfx-tint', '')
        sv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:99994;opacity:0;will-change:opacity'
        for (j = 0; j < (c.big ? 3 : 1); j++) {   // forks branch off the main bolt
          var m = top[2 + j] || top[2], sd = j % 2 ? 1 : -1, fk = jag(m[0], m[1], m[0] + sd * (60 + 14 * j), m[1] + 100, 12)
          sv.appendChild(poly(fk, 'hsla(52,100%,62%,.5)', 8)); sv.appendChild(poly(fk, '#fffbe0', 2.5))
        }
        sv.appendChild(poly(top, 'hsla(52,100%,60%,.55)', 14)); sv.appendChild(poly(top, '#fffbe0', 5))
        document.body.appendChild(sv); live++; sigLive++; c.n++
        var dur = c.big ? 300 : 200, kf = [{ opacity: 0, offset: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 0.3, offset: 0.3 }, { opacity: 0.95, offset: 0.46 }, { opacity: 0, offset: 1 }]
        try { var an = sv.animate(kf, { duration: dur, delay: ts, easing: 'linear', fill: 'both' }); an.onfinish = (function (s2) { return function () { dropSvg(s2) } })(sv) } catch (e) {}
        setTimeout((function (s2) { return function () { dropSvg(s2) } })(sv), ts + dur + 500)
        c.end = Math.max(c.end, ts + dur)
        var fl = mk(c, 'sig-flash:electric', c.big ? 90 : 60, 'orb')   // ground flash where it strikes
        track(c, fl, [P(0, tx, c.b.y, 0.3, 0, 0), P(ts, tx, c.b.y, 0.3, 0, 0), P(ts + 40, tx, c.b.y, 1, 0, 1), P(ts + dur, tx, c.b.y, 1.5, 0, 0)])
      }
    } },
    ice: { kind: 'shard-ring-shatter', land: [360, 1250], run: function (c) {
      // shards crystallise into a slowly turning ring above the target, then all drive inward and shatter
      var n = cnt(c, 6, 14), L = c.L, ctr0 = { x: c.b.x, y: c.b.y - (c.big ? 96 : 60) }, R = c.big ? 100 : 62, i
      for (i = 0; i < n; i++) {
        var f = i / n, a0 = f * TAU, sh = mk(c, 'sig-shard:ice', c.big ? 30 : 22, 'shard'), ta = 0.26 * L * f, tc = 0.62 * L
        var pts = spiral(c, ctr0, a0, 0.5, R, R, ta + 0.1 * L, tc, { N: 4, ease: 'lin', s0: 1, s1: 1, sp: 90 })
        pts.unshift(P(0, ctr0.x + Math.cos(a0) * R, ctr0.y + Math.sin(a0) * R, 0.2, 0, 0))
        var last = pts[pts.length - 1]
        track(c, sh, pts.concat(trip(c, last, c.b, tc, L, { s0: 1, s1: 0.45, sp: 200, o1: 0.9 }).slice(1)))
      }
    } },
    fighting: { kind: 'fist-barrage', land: [340, 1050], run: function (c) {
      // a rapid straight barrage, each hit with its own shock ring; no arcs, no waiting
      var n = cnt(c, 3, 8), L = c.L, fl = 0.5 * L, i
      for (i = 0; i < n; i++) {
        var f = i / (n - 1), ts = (L - fl) * f, st = mk(c, 'sig-fist:fighting', c.big ? 40 : 32, 'glove'), sp = { x: c.a.x + rnd(-14, 14), y: c.a.y + rnd(-10, 10) }
        track(c, st, [P(0, sp.x, sp.y, 0.3, 0, 0), P(ts + 1, sp.x, sp.y, 0.7, 0, 1)].concat(trip(c, sp, { x: c.b.x + rnd(-18, 18), y: c.b.y + rnd(-14, 14) }, ts + 2, ts + fl, { ease: 'lin', s0: 0.7, s1: 1.25, sp: 160 }).slice(1)))
        var rg = mk(c, 'sig-hit:fighting', c.big ? 90 : 64, 'ring')
        track(c, rg, [P(0, c.b.x, c.b.y, 0.3, 0, 0), P(ts + fl, c.b.x, c.b.y, 0.3, 0, 0), P(ts + fl + 1, c.b.x, c.b.y, 0.4, 0, 1), P(ts + fl + 230, c.b.x, c.b.y, 1.6, 0, 0)])
      }
    } },
    poison: { kind: 'toxic-cloud', land: [370, 1300], run: function (c) {
      // dense wisps billow out of the attacker, swell as they drift over the target, then fumes keep rising
      var n = cnt(c, 5, 14), L = c.L, i, d = cnt(c, 3, 8)
      for (i = 0; i < n; i++) {
        var f = i / (n - 1), an = f * TAU * 1.6, sp = { x: c.a.x + Math.cos(an) * 52, y: c.a.y + Math.sin(an) * 40 }, w = mk(c, 'sig-cloud:poison', (c.big ? 40 : 30) + (i % 3) * 6, 'wisp'), t0 = 0.3 * L * f
        soft(w, c.hue)
        track(c, w, [P(0, sp.x, sp.y, 0.3, 0, 0)].concat(trip(c, sp, { x: c.b.x + rnd(-24, 24), y: c.b.y + rnd(-24, 24) }, t0 + 1, 0.7 * L + 0.3 * L * f, { ease: 'lin', bow: (i % 2 ? 1 : -1) * 48, s0: 0.5, s1: c.big ? 3.1 : 2.1, o0: 0.9, o1: 0.7, N: 5 })))
      }
      setTimeout(function () {
        var dur = c.big ? 640 : 380
        for (var j = 0; j < d; j++) {
          var fm = mk(c, 'sig-fume:poison', c.big ? 44 : 32, 'wisp'), x = c.b.x + (j / (d - 1) - 0.5) * (c.big ? 100 : 56)
          soft(fm, c.hue)
          track(c, fm, [P(0, x, c.b.y + 10, 0.8, 0, 0), P(dur * 0.2, x, c.b.y, 1.2, 0, 0.8), P(dur, x + rnd(-18, 18), c.b.y - (c.big ? 100 : 56), 2.2, 0, 0)], L)
        }
      }, L)
    } },
    ground: { kind: 'quake-erupt', land: [350, 1150], run: function (c) {
      // the ground cracks under the target and columns of rock erupt one after another; a flat shockwave rolls out
      var n = cnt(c, 3, 8), L = c.L, D = c.big ? 560 : 250, i, by = c.b.y + 56
      for (i = 0; i < n; i++) {
        var f = i / (n - 1), te = 0.4 * L + 0.6 * L * f, x = c.b.x + (f - 0.5) * (c.big ? 170 : 96), H = (c.big ? 150 : 96) + rnd(0, 30), dr = rnd(-26, 26)
        var rk = mk(c, 'sig-chunk:ground', (c.big ? 40 : 30) + (i % 3) * 5, 'rock'), pts = [P(0, x, by, 0.6, 0, 0), P(te, x, by, 0.6, 0, 0), P(te + 1, x, by, 0.8, 0, 1)], q
        for (q = 1; q <= 6; q++) { var k = q / 6; pts.push(P(te + 1 + D * k, x + dr * k, by - 4 * H * k * (1 - k), 1, k * 300, k > 0.85 ? 0.2 : 1)) }
        track(c, rk, pts)
        var du = mk(c, 'sig-dust:ground', c.big ? 56 : 40, 'orb')
        track(c, du, [P(0, x, by, 0.3, 0, 0), P(te, x, by, 0.3, 0, 0), P(te + 1, x, by, 0.5, 0, 0.8), P(te + 320, x, by - 10, 1.7, 0, 0)])
      }
      var sk = mk(c, 'sig-shock:ground', c.big ? 190 : 120, 'ring')
      track(c, sk, [P(0, c.b.x, by, 0.2, 0, 0, 0.08), P(0.4 * L, c.b.x, by, 0.2, 0, 0, 0.08), P(0.4 * L + 1, c.b.x, by, 0.3, 0, 0.9, 0.1), P(L + 220, c.b.x, by, 1.6, 0, 0, 0.5)])
    } },
    flying: { kind: 'tornado-sweep', land: [360, 1300], run: function (c) {
      // owner: "tornado ... heboh": a funnel crosses the whole arena and drags debris around it before it passes through the target
      var layers = cnt(c, 3, 7), nd = cnt(c, 4, 14), L = c.L, ex = c.big ? 450 : 230, tot = L + ex, hd = Math.atan2(c.b.y - c.a.y, c.b.x - c.a.x), vx = -Math.sin(hd), vy = Math.cos(hd)
      var reach = (c.big ? 0.55 : 0.36) * Math.min(c.W, c.H), S = { x: c.b.x - vx * reach, y: c.b.y - vy * reach }, E = { x: c.b.x + vx * reach * 0.6, y: c.b.y + vy * reach * 0.6 }, N = 12, i, j, k
      function cen (t) { return t <= L ? { x: lerp(S.x, c.b.x, t / L), y: lerp(S.y, c.b.y, t / L) } : { x: lerp(c.b.x, E.x, (t - L) / ex), y: lerp(c.b.y, E.y, (t - L) / ex) } }
      for (j = 0; j < layers; j++) {
        var w = (c.big ? 40 : 30) * (1 + j * 0.55), fn = mk(c, 'sig-funnel:flying', w, 'orb', w, w * 0.42), pts = []
        fn.style.background = 'radial-gradient(ellipse,' + hsl(c.hue, 25, 94, 0.96) + ' 0,' + hsl(c.hue, 40, 74, 0.85) + ' 58%,' + hsl(c.hue, 45, 42, 0.6) + ' 100%)'; fn.style.boxShadow = 'none'
        fn.style.border = '3px solid ' + hsl(c.hue, 40, 34, 0.55); fn.style.boxSizing = 'border-box'
        for (i = 0; i <= N; i++) { k = i / N; var ce = cen(k * tot); pts.push(P(k * tot, ce.x + Math.sin(k * TAU * 3 + j * 0.9) * (3 + j * 2), ce.y - j * (c.big ? 21 : 15), 1 + 0.16 * Math.sin(k * TAU * 5 + j), 0, (i === 0 || i === N) ? 0 : 0.88 - j * 0.04, 1)) }
        track(c, fn, pts)
      }
      var topH = layers * (c.big ? 21 : 15), topW = (c.big ? 40 : 30) * (1 + (layers - 1) * 0.55)
      for (i = 0; i < nd; i++) {
        var db = mk(c, 'sig-debris:flying', c.big ? 18 : 14, i % 2 ? 'leaf' : 'rock'), th = rnd(0, TAU), rr = topW * (0.4 + 0.45 * ((i * 3) % 7) / 7), hh = topH * ((i * 5) % 9) / 9, pts2 = []
        for (k = 0; k <= N; k++) { var kk = k / N, c2 = cen(kk * tot), an = th + 3.1 * TAU * kk; pts2.push(P(kk * tot, c2.x + Math.cos(an) * rr, c2.y - hh - kk * 26 + Math.sin(an) * rr * 0.33, 1, kk * 540, (k === 0 || k === N) ? 0 : 0.95)) }
        track(c, db, pts2)
      }
    } },
    psychic: { kind: 'warp-rings', land: [350, 1200], run: function (c) {
      // rings far out snap inward onto the target, warping out of round as they go; small orbs spiral in with them
      var n = cnt(c, 3, 7), L = c.L, D = 0.55 * L, i
      for (i = 0; i < n; i++) {
        var f = i / (n - 1), ts = (L - D) * f, r = mk(c, 'sig-ring:psychic', c.big ? 150 : 110, 'ring'), s0 = c.big ? 3 : 2.4
        r.style.border = '3px solid ' + hsl(c.hue, 95, 70); r.style.background = 'none'   // the ring is scaled up to 3x: a thin border stays a line, no filled disc over the cards
        track(c, r, [P(0, c.b.x, c.b.y, s0, 0, 0, s0), P(ts + 1, c.b.x, c.b.y, s0, 0, 0.9, s0), P(ts + D * 0.3, c.b.x, c.b.y, s0 * 0.55, 20, 1, s0 * 0.3),
          P(ts + D * 0.6, c.b.x, c.b.y, s0 * 0.22, -25, 1, s0 * 0.5), P(ts + D, c.b.x, c.b.y, 0.3, 0, 0.9, 0.3)])
      }
      if (c.big) for (i = 0; i < 6; i++) {
        var o = mk(c, 'sig-orb:psychic', 24, 'orb')
        track(c, o, spiral(c, c.b, i * TAU / 6, 1.3, 84, 0, 0.1 * L, L, { N: 9, sq: 0.7, s0: 0.5, s1: 1.1, o0: 0, o1: 1 }))
      }
    } },
    bug: { kind: 'swarm', land: [340, 1100], run: function (c) {
      // a buzzing swarm of small bodies zig-zags across and closes on the target
      var n = cnt(c, 9, 24), L = c.L, i
      for (i = 0; i < n; i++) {
        var f = i / (n - 1), an = rnd(0, TAU), sp = { x: c.a.x + Math.cos(an) * 60, y: c.a.y + Math.sin(an) * 44 }, b = mk(c, 'sig-bug:bug', 10 + (i % 3) * 2, 'orb'), t0 = 0.3 * L * ((i * 7) % n) / n
        track(c, b, [P(0, sp.x, sp.y, 0.4, 0, 0)].concat(trip(c, sp, { x: c.b.x + rnd(-22, 22), y: c.b.y + rnd(-18, 18) }, t0 + 1, 0.74 * L + 0.26 * L * f, { wobN: 3.5, wobA: 30, ph: i, s0: 0.8, s1: 1, N: 10 })))
      }
    } },
    rock: { kind: 'boulder-fall', land: [360, 1250], run: function (c) {
      // shadows grow on the ground, then boulders crash down one after another
      var n = cnt(c, 2, 6), L = c.L, FD = 0.5 * L, i
      for (i = 0; i < n; i++) {
        var f = i / (n - 1), x = c.b.x + (f - 0.5) * (c.big ? 190 : 84), y = c.b.y + (i % 2 ? 14 : -6), arr = 0.5 * L + 0.5 * L * f, st = arr - FD
        var sh = mk(c, 'sig-shadow:rock', c.big ? 80 : 56, 'orb'); sh.style.background = 'radial-gradient(ellipse,rgba(20,14,8,.7),rgba(20,14,8,0) 70%)'; sh.style.boxShadow = 'none'
        track(c, sh, [P(0, x, y + 24, 0.2, 0, 0, 0.1), P(st + 1, x, y + 24, 0.2, 0, 0, 0.1), P(arr, x, y + 24, 1, 0, 0.8, 0.45), P(arr + 200, x, y + 24, 1.1, 0, 0, 0.5)])
        var rk = mk(c, 'sig-boulder:rock', (c.big ? 54 : 40) + (i % 2) * 8, 'rock'), pts = [P(0, x, y - 300, 1, 0, 0), P(st + 1, x, y - 300, 1, 0, 0)], q
        for (q = 1; q <= 6; q++) { var k = q / 6; pts.push(P(st + 1 + FD * k, x, lerp(y - 300, y, k * k), 1, 200 * k, 1)) }
        pts.push(P(arr + 160, x, y + 4, 0.9, 210, 0))
        track(c, rk, pts)
        var du = mk(c, 'sig-dust:rock', c.big ? 66 : 46, 'orb')
        track(c, du, [P(0, x, y, 0.3, 0, 0), P(arr, x, y, 0.3, 0, 0), P(arr + 1, x, y, 0.5, 0, 0.8), P(arr + 300, x, y - 8, 2, 0, 0)])
        if (c.big && c.arena) setTimeout(function () { shake(c.arena, 6, 0) }, arr)
      }
    } },
    ghost: { kind: 'shadow-hands', land: [360, 1300], run: function (c) {
      // dark hands climb out of the floor beneath the target, reach, then close in on it
      var n = cnt(c, 3, 5), L = c.L, i, sz = c.big ? 96 : 66
      for (i = 0; i < n; i++) {
        var f = i / (n - 1), x = c.b.x + (f - 0.5) * (c.big ? 200 : 104), ta = 0.1 * L + 0.22 * L * f, tr = 0.6 * L, tilt = (f - 0.5) * -46
        var hd = mk(c, 'sig-hand:ghost', sz, 'hand')
        track(c, hd, [P(0, x, c.b.y + 150, 0.5, tilt, 0, 0.3), P(ta, x, c.b.y + 150, 0.5, tilt, 0, 0.3), P(tr, x, c.b.y + 12, 1.05, tilt, 1, 1.35),
          P(lerp(tr, L, 0.5), lerp(x, c.b.x, 0.5), c.b.y + 4, 0.9, tilt * 0.5, 1, 1.15), P(L, c.b.x + (f - 0.5) * 8, c.b.y, 0.55, 0, 0.9, 0.7)])
        if (c.big && i < 5) {
          var ms = mk(c, 'sig-mist:ghost', 50, 'wisp'), mx = c.b.x + (i / 4 - 0.5) * 240
          track(c, ms, [P(0, mx, c.b.y + 110, 0.6, 0, 0), P(0.3 * L, mx, c.b.y + 80, 1.3, 0, 0.5), P(L, mx + rnd(-20, 20), c.b.y - 20, 2, 0, 0)])
        }
      }
    } },
    dragon: { kind: 'dragon-breath', land: [340, 1150], run: function (c) {
      // the attacker gathers fire, then a wide breath beam (three in a big hit) drives across the arena with flames streaming along it
      var L = c.L, tg = c.big ? 0.45 * L : 0.2 * L, hold = c.big ? 480 : 120, dx = c.b.x - c.a.x, dy = c.b.y - c.a.y, D = Math.sqrt(dx * dx + dy * dy) || 1, ang = Math.atan2(dy, dx) * 180 / Math.PI
      var nb = c.big ? 3 : 1, i, hh = c.big ? 44 : 24
      for (i = 0; i < nb; i++) {
        var ao = (i - (nb - 1) / 2) * 7, bm = mk(c, 'sig-beam:dragon', D, 'orb', D, hh), rot = 'rotate(' + (ang + ao).toFixed(1) + 'deg)'
        bm.style.borderRadius = (hh / 2) + 'px'; bm.style.transformOrigin = '0 50%'; bm.style.boxShadow = 'none'
        bm.style.background = 'linear-gradient(90deg,' + hsl(c.hue, 95, 55, 0) + ',' + hsl(c.hue, 95, 62, 0.85) + ' 14%,#fff 52%,' + hsl(c.hue, 95, 66, 0.9) + ' 90%,' + hsl(c.hue, 95, 70, 0.4) + ')'
        bm.style.translate = c.a.x.toFixed(1) + 'px ' + (c.a.y - hh / 2).toFixed(1) + 'px'
        play(c, bm, [{ transform: rot + ' scaleX(0)', opacity: 0, offset: 0 }, { transform: rot + ' scaleX(0)', opacity: 0.05, offset: tg / (L + hold) }, { transform: rot + ' scaleX(1)', opacity: 1, offset: L / (L + hold) },
          { transform: rot + ' scaleX(1) scaleY(1.15)', opacity: 0.9, offset: (L + hold * 0.7) / (L + hold) }, { transform: rot + ' scaleX(1)', opacity: 0, offset: 1 }], L + hold)
      }
      var ch = mk(c, 'sig-charge:dragon', c.big ? 70 : 48, 'orb')
      track(c, ch, [P(0, c.a.x, c.a.y, 0.2, 0, 0), P(tg * 0.6, c.a.x, c.a.y, 1, 0, 1), P(tg, c.a.x, c.a.y, c.big ? 1.7 : 1.3, 0, 1), P(tg + 160, c.a.x, c.a.y, 0.5, 0, 0)])
      var np = cnt(c, 4, 14)
      for (i = 0; i < np; i++) {
        var f = i / (np - 1), fl = mk(c, 'sig-flame:dragon', c.big ? 30 : 22, 'orb'), t0 = tg + (L - tg) * 0.7 * f
        track(c, fl, [P(0, c.a.x, c.a.y, 0.3, 0, 0)].concat(trip(c, c.a, { x: c.b.x + rnd(-14, 14), y: c.b.y + rnd(-14, 14) }, t0 + 1, Math.min(L + 40, t0 + 0.4 * L), { ease: 'lin', wobN: 2, wobA: c.big ? 36 : 16, ph: i, s0: 0.8, s1: 1.4, o0: 0.9, o1: 0.4 })))
      }
    } },
    dark: { kind: 'shadow-lash', land: [350, 1200], run: function (c) {
      // dark tendrils whip in from both sides in S-curves, then claw marks tear across the target
      var n = cnt(c, 3, 8), L = c.L, i
      for (i = 0; i < n; i++) {
        var f = i / (n - 1), ln = mk(c, 'sig-lash:dark', c.big ? 96 : 70, 'orb', c.big ? 96 : 70, c.big ? 17 : 13), t0 = 0.34 * L * f
        ln.style.borderRadius = '9px'; ln.style.boxShadow = 'none'
        ln.style.background = 'linear-gradient(90deg,rgba(0,0,0,0),' + hsl(c.hue, 40, 8) + ' 30%,' + hsl(c.hue, 55, 34) + ' 80%,' + hsl(c.hue, 70, 55) + ')'
        track(c, ln, aim([P(0, c.a.x, c.a.y, 0.4, 0, 0)].concat(trip(c, c.a, c.b, t0 + 1, 0.66 * L + 0.34 * L * f, { bow: (i % 2 ? 1 : -1) * ((c.big ? 150 : 90) - 18 * (i % 3)), wobN: 1.5, wobA: 22, s0: 0.7, s1: 1.1, N: 9 }))))
      }
      var ns = cnt(c, 2, 6), dur = c.big ? 300 : 190
      setTimeout(function () {
        for (var j = 0; j < ns; j++) {
          var sl = mk(c, 'sig-slash:dark', 100, 'orb', 7, 100), x = c.b.x + (j - (ns - 1) / 2) * (c.big ? 22 : 18), ro = -32 + (j % 2) * 8
          sl.style.borderRadius = '4px'; sl.style.boxShadow = 'none'; sl.style.background = 'linear-gradient(180deg,rgba(255,255,255,0),#f4eefb 40%,' + hsl(c.hue, 60, 40) + ')'
          track(c, sl, [P(0, x, c.b.y, 1, ro, 0, 0.1), P(dur * 0.25, x, c.b.y, 1, ro, 1, 1.2), P(dur, x, c.b.y, 1, ro, 0, 1.3)], L + j * 30)
        }
      }, L)
    } },
    steel: { kind: 'blade-ring-volley', land: [350, 1250], run: function (c) {
      // blades spin up into a ring around the attacker, then every blade is flung at the target in a straight line
      var n = cnt(c, 5, 12), L = c.L, R = c.big ? 78 : 58, tl = 0.5 * L, i, hd = Math.atan2(c.b.y - c.a.y, c.b.x - c.a.x) * 180 / Math.PI
      for (i = 0; i < n; i++) {
        var f = i / (n - 1), a0 = (i / n) * TAU, sh = mk(c, 'sig-blade:steel', c.big ? 30 : 24, 'shard'), pts = spiral(c, c.a, a0, 0.8, R, R, 1, tl + 0.06 * L * f, { N: 4, ease: 'lin', s0: 0.4, s1: 0.8, o0: 0 })
        pts[1].o = 1
        var last = pts[pts.length - 1]
        pts.unshift(P(0, pts[0].x, pts[0].y, 0.3, 0, 0))
        track(c, sh, pts.concat(trip(c, last, { x: c.b.x + rnd(-16, 16), y: c.b.y + rnd(-16, 16) }, last.t + 1, 0.8 * L + 0.2 * L * f, { ease: 'lin', s0: 0.8, s1: 0.8, y0: 1.6, y1: 1.6 }).slice(1).map(function (p) { p.r = hd + 90; return p })))
      }
      if (c.big) { var hl = mk(c, 'sig-halo:steel', 140, 'ring'); track(c, hl, [P(0, c.a.x, c.a.y, 1.5, 0, 0), P(0.15 * L, c.a.x, c.a.y, 1.3, 0, 1), P(tl, c.a.x, c.a.y, 0.6, 90, 0.9), P(tl + 120, c.a.x, c.a.y, 0.3, 90, 0)]) }
    } },
    fairy: { kind: 'star-helix', land: [360, 1250], run: function (c) {
      // two ribbons of stars twist around each other on the way to the target; sparkles pop in as they arrive
      var n = cnt(c, 6, 14), L = c.L, i, tw = cnt(c, 4, 8)
      for (i = 0; i < n; i++) {
        var f = i / (n - 1), st = mk(c, 'sig-star:fairy', (c.big ? 26 : 20) + (i % 3) * 3, 'star'), t0 = 0.34 * L * f
        track(c, st, [P(0, c.a.x, c.a.y, 0.3, 0, 0)].concat(trip(c, c.a, c.b, t0 + 1, t0 + 0.66 * L, { ease: 'lin', wobN: 2, wobA: c.big ? 46 : 30, ph: (i % 2) * Math.PI, s0: 0.6, s1: 1.2, sp: 300, o0: 0.4, o1: 1, N: 10 })))
      }
      for (i = 0; i < tw; i++) {
        var q = mk(c, 'sig-twinkle:fairy', 24, 'star'), x = c.b.x + Math.cos(i * 2.4) * (c.big ? 80 : 56), y = c.b.y + Math.sin(i * 2.4) * (c.big ? 70 : 46), tq = 0.55 * L + 0.45 * L * (i / (tw - 1))
        track(c, q, [P(0, x, y, 0.2, 0, 0), P(tq, x, y, 0.2, 0, 0), P(tq + 100, x, y, 1.3, 40, 1), P(tq + 250, x, y, 0.2, 90, 0)])
      }
    } },
    normal: { kind: 'comet', land: [320, 950], run: function (c) {
      // a clean comet: no tricks. In a big hit it charges first, then flies with afterimages
      var L = c.L, tf = c.big ? 0.55 * L : 0.1 * L, nd = c.big ? 5 : 2, i, hd = mk(c, 'sig-comet:normal', c.big ? 66 : 46, 'orb')
      track(c, hd, [P(0, c.a.x, c.a.y, 0.3, 0, 0), P(tf * 0.7, c.a.x, c.a.y, 1, 0, 1), P(tf, c.a.x, c.a.y, c.big ? 1.3 : 1, 0, 1)].concat(trip(c, c.a, c.b, tf + 1, L, { lift: 16, s0: c.big ? 1.3 : 1, s1: 0.9 }).slice(1)))
      for (i = 1; i <= nd; i++) {
        var af = mk(c, 'sig-afterimage:normal', (c.big ? 56 : 38) - i * 3, 'orb'), lag = i * 45
        track(c, af, [P(0, c.a.x, c.a.y, 0.3, 0, 0), P(tf + lag * 0.5, c.a.x, c.a.y, 0.8, 0, 0.5 - i * 0.05)].concat(trip(c, c.a, c.b, tf + lag * 0.5 + 1, L + lag * 0.5, { lift: 16, s0: 0.8, s1: 0.5, o0: 0.5 - i * 0.05, o1: 0 }).slice(1)))
      }
      if (c.big) { var rg = mk(c, 'sig-ring:normal', 150, 'ring'); track(c, rg, [P(0, c.a.x, c.a.y, 1.6, 0, 0), P(0.12 * L, c.a.x, c.a.y, 1.5, 0, 1), P(tf, c.a.x, c.a.y, 0.5, 0, 0.9), P(tf + 100, c.a.x, c.a.y, 0.2, 0, 0)]) }
    } }
  }

  // owner rule "no violet": the library tints poison, ghost, dragon and dark violet (hue 252-285). In the signature attack
  // the same sprites play, their hue turned: poison acid green-yellow, ghost spectral teal, dragon orange flame, dark crimson
  var HUEFIX = { poison: 72, ghost: 174, dragon: 24, dark: 352 }
  function fixSet (t, s) {
    var to = HUEFIX[t]; if (to == null) return s
    var d = to - s.hue, o = {}, k
    for (k in s) {
      var e = s[k]
      if (e && typeof e === 'object' && e.id) {
        var f = e.filter || '', m = f.match(/hue-rotate\((-?\d+(?:\.\d+)?)deg\)/)
        o[k] = { id: e.id, filter: m ? f.replace(m[0], 'hue-rotate(' + ((((+m[1] + d) % 360) + 360) % 360).toFixed(0) + 'deg)') : (f + ' hue-rotate(' + d + 'deg)').trim() }
      } else o[k] = e
    }
    o.hue = to
    return o
  }
  // The public entry point. Returns false when the library is not ready (the caller falls back to launch), else
  // { kind, landMs, ms, nodes }: the impact lands at landMs, the whole effect is over at ms.
  function signature (type, from, to, o) {
    o = o || {}
    var s = ready() && setOf(type), a = ctr(from), b = ctr(to)
    if (!s || !a || !b) return false
    var t = String(type).toLowerCase(); if (!SIG[t]) t = 'normal'
    s = fixSet(t, s)
    var miss = !!o.miss, big = !miss && !!(o.big || o.ko || o.superEff || o.crit), defSize = Math.max(b.w, b.h, 90), bo = { big: big, superEff: o.superEff, crit: o.crit }
    var el = to && typeof to.getBoundingClientRect === 'function' ? to : null
    // PRD-99 miss: the small flight goes past the target's side (a wide line, same direction), and nothing is hit: no burst,
    // no recoil, no shake, only the soft whiff puff
    if (miss) {
      var mx = b.x - a.x, my = b.y - a.y, ml = Math.hypot(mx, my) || 1, off = Math.max(b.w, b.h, 90) * 0.85, sg = a.x <= b.x ? 1 : -1
      b = { x: b.x + (-my / ml) * off * sg, y: b.y + (mx / ml) * off * sg, w: b.w, h: b.h }
    }
    function land () { if (miss) { whiff(t, from, to); return } burst(s, t, b, bo, defSize); recoil(el, a, b); shake(o.arena, big ? 11 : 6, big ? 110 : 0) }
    if (red()) {   // PRD-105 gentle: the projectile flies and lands (launch), no letterbox, vignette, shake or shatter
      var gd = Math.round((o.duration || 300) * 1.25)
      if (miss) { launch(t, from, b, { duration: o.duration || 300, noBurst: true, onEnd2: function () { whiff(t, from, to) } }); return { kind: 'gentle', landMs: gd, ms: gd + 320, nodes: 0 } }
      launch(t, from, to, { duration: o.duration || 300, superEff: o.superEff, crit: o.crit })
      return { kind: 'gentle', landMs: gd, ms: gd + 420, nodes: 0 }
    }
    var plan = SIG[t], L = plan.land[big ? 1 : 0]
    var c = { t: t, s: s, hue: s.hue, a: a, b: b, big: big, ko: !!o.ko, arena: o.arena, L: L, end: 0, n: 0, W: W.innerWidth || 390, H: W.innerHeight || 844 }
    if (big) { vignette(c); letterbox(c) }
    c3dBig = big
    plan.run(c)
    c3dBig = false
    setTimeout(function () { land(); if (big) { flash(c); lines(c) } shatter(c) }, L)
    return { kind: plan.kind, landMs: L, ms: Math.max(c.end, L + (big ? 950 : 540)), nodes: c.n }   // the shatter falls for 480-900 ms after the impact
  }

  VFX.Poke = { liveProcedural: function () { return live }, ready: ready, windup: windup, launch: launch, signature: signature, impact: impact, whiff: whiff, status: status, prime: prime, set: setOf,
    kinds: function () { var k = {}; for (var t in SIG) k[t] = SIG[t].kind; return k },
    types: function () { var s = ready() && VFX.db().sets || {}; return Object.keys(s).filter(function (k) { return k.charAt(0) !== '_' }) } }
})();
