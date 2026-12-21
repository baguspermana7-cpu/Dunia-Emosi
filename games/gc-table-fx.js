/* ============================================================================
 * gc-table-fx.js — window.GCTableFX: the trading-card table moves of Duel Kartu (PRD-81, v66.0j, owner 2026-12-16
 * "skill card effect2, menarik, tcg feature dan ada deck trash mekanik").
 *
 * Looks only: every number still comes from gc-engine.js; this file never reads or changes the state.
 *   GCTableFX.fly(fromEl|rect, toEl|rect, html, { ms, scale0, scale1, rot, cls })  a card flies between two places
 *   GCTableFX.showcase(html, kind, { from, to })   a played skill card: rises to the middle, glows in its effect
 *                                                  colour, then drops into the owner's Buangan (trash) pile
 *   GCTableFX.effect(kind, el)                     the effect on the jagoan it touches (boost, down, skip, stun, star)
 *   GCTableFX.KIND                                 effect -> { col, label }
 * Every animation is transform/opacity (Web Animations), removes its own nodes, and resolves at once under
 * prefers-reduced-motion. Nodes are pointer-events:none, so a flying card never takes a tap.
 * ==========================================================================*/
;(function (W, D) {
  'use strict'
  var EASE = 'cubic-bezier(.22, 1, .36, 1)', IN = 'cubic-bezier(.55, 0, .75, .3)'
  // the glow of each skill kind; warm earth and leaf tones only (owner palette: no violet, no neon)
  var KIND = {
    heal: { col: '#5FBF6A', label: 'Pulih' }, shield: { col: '#E8C25A', label: 'Perisai' }, boost: { col: '#F08A3C', label: 'Jurus naik' },
    skip: { col: '#7FA7C9', label: 'Tertidur' }, stun: { col: '#E8B84A', label: 'Pusing' }, down: { col: '#A08A6A', label: 'Jurus turun' },
    swapIn: { col: '#6FB0A0', label: 'Ganti' }, star: { col: '#F5D27A', label: 'Bintang' }, weather: { col: '#78B4D8', label: 'Cuaca' },
    typeQuiz: { col: '#D9A441', label: 'Tebak' }, revive: { col: '#F2E3B0', label: 'Bangkit' }, draw: { col: '#C9B48A', label: 'Ambil kartu' },
    // PRD-92 tactic cards
    stone: { col: '#F2A33A', label: 'Evolusi' }, seal: { col: '#E8B84A', label: 'Segel' }, sleep: { col: '#8FB8D8', label: 'Tidur' },
    poison: { col: '#8FB03A', label: 'Racun' }, cure: { col: '#7FD6C8', label: 'Penawar' }, mirror: { col: '#CFE6EE', label: 'Cermin' },
    pull: { col: '#D8754A', label: 'Tarik' }, call: { col: '#F2B866', label: 'Panggil' }
  }
  // PRD-105: gentle plays the same table effects, softened in play(); 'skip' only when no DuniaMotion is loaded (old pages)
  function gentle () { try { return W.DuniaMotion ? W.DuniaMotion.gentle() : !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches) } catch (e) { return false } }
  function reduced () { return !W.DuniaMotion && gentle() }
  function rectOf (x) {
    if (!x) return null
    if (x.getBoundingClientRect) { var r = x.getBoundingClientRect(); return r.width || r.height ? r : null }
    return x
  }
  function layer () {
    var l = D.getElementById('gc-fx-layer')
    if (!l) { l = D.createElement('div'); l.id = 'gc-fx-layer'; l.setAttribute('aria-hidden', 'true'); D.body.appendChild(l) }
    return l
  }
  function node (cls, html) { var n = D.createElement('div'); n.className = cls; if (html) n.innerHTML = html; layer().appendChild(n); return n }
  // PRD-105 gentle: the same animation without the parts that upset a motion-sensitive child: a decorative turn is held
  // to 6 degrees, a zoom to .85-1.15, a brightness flash to 1.3. Positions (a card flying to its zone) are untouched.
  function soften (frames) {
    return frames.map(function (k) {
      var o = {}
      for (var p in k) {
        var v = k[p]
        if (typeof v === 'string' && (p === 'transform' || p === 'rotate' || p === 'scale' || p === 'filter')) {
          v = v.replace(/rotate\((-?[\d.]+)deg\)/g, function (m, n) { n = +n; return Math.abs(n) < 30 ? 'rotate(' + Math.max(-6, Math.min(6, n)) + 'deg)' : m })
            .replace(/scale\((-?[\d.]+)\)/g, function (m, n) { return 'scale(' + Math.max(0.85, Math.min(1.15, +n)) + ')' })
            .replace(/brightness\(([\d.]+)\)/g, function (m, n) { return 'brightness(' + Math.min(1.3, +n) + ')' })
          if (p === 'rotate' && /^-?[\d.]+deg$/.test(v) && Math.abs(parseFloat(v)) < 30) v = Math.max(-6, Math.min(6, parseFloat(v))) + 'deg'
          if (p === 'scale' && /^[\d.]+$/.test(v)) v = String(Math.max(0.85, Math.min(1.15, +v)))
        }
        o[p] = v
      }
      return o
    })
  }
  function play (el, frames, ms, easing, delay) {
    if (!el || !el.animate) return Promise.resolve()
    if (gentle()) frames = soften(frames)
    try {
      var a = el.animate(frames, { duration: ms, easing: easing || EASE, delay: delay || 0, fill: 'both' })
      return a.finished.then(function () {}, function () {})
    } catch (e) { return Promise.resolve() }
  }
  function centre (r) { return { x: r.left + r.width / 2, y: r.top + r.height / 2 } }

  // a card (html) flies from one rect to another; the node is a fixed box the size of the target
  function fly (from, to, html, o) {
    o = o || {}
    var a = rectOf(from), b = rectOf(to)
    if (!a || !b || reduced()) return Promise.resolve()
    var w = o.w || 96, h = o.h || Math.round(w * 1.4)
    var n = node('gc-fly' + (o.cls ? ' ' + o.cls : ''), html)
    n.style.cssText = 'width:' + w + 'px;height:' + h + 'px;left:' + (-w / 2) + 'px;top:' + (-h / 2) + 'px;font-size:' + (w / 10) + 'px'   // a .gk card is 10em wide
    var p = centre(a), q = centre(b), s0 = o.scale0 || Math.max(.25, a.width / w), s1 = o.scale1 || Math.max(.25, b.width / w)
    var mid = { x: (p.x + q.x) / 2, y: Math.min(p.y, q.y) - (o.arc == null ? 40 : o.arc) }
    return play(n, [
      { transform: 'translate(' + p.x + 'px,' + p.y + 'px) scale(' + s0 + ') rotate(0deg)', opacity: o.fade ? 0 : 1 },
      { transform: 'translate(' + mid.x + 'px,' + mid.y + 'px) scale(' + ((s0 + s1) / 2) + ') rotate(' + ((o.rot || 0) / 2) + 'deg)', opacity: 1, offset: .5 },
      { transform: 'translate(' + q.x + 'px,' + q.y + 'px) scale(' + s1 + ') rotate(' + (o.rot || 0) + 'deg)', opacity: o.land === false ? 0 : 1 }
    ], o.ms || 420, o.easing || EASE, o.delay).then(function () { n.remove() })
  }

  // a played skill card: it rises to the middle of the table and glows, then shrinks into the Buangan pile
  function showcase (html, kind, o) {
    o = o || {}
    var k = KIND[kind] || KIND.draw, vw = W.innerWidth, vh = W.innerHeight
    if (reduced()) return Promise.resolve()
    var w = Math.round(Math.min(150, vw * .34, vh * .26)), h = Math.round(w * 1.4)
    var from = rectOf(o.from) || { left: vw / 2 - 20, top: vh - 80, width: 40, height: 56 }
    var to = rectOf(o.to) || { left: vw - 60, top: vh - 80, width: 40, height: 56 }
    var c = { x: vw / 2, y: vh * .44 }, p = centre(from), q = centre(to)
    var n = node('gc-show', '<span class="gc-show-halo"></span><span class="gc-show-rays"></span><div class="gc-show-card">' + html + '</div>')
    n.style.cssText = 'width:' + w + 'px;height:' + h + 'px;left:' + (-w / 2) + 'px;top:' + (-h / 2) + 'px;--k:' + k.col + ';font-size:' + (w / 10) + 'px'
    var at = function (x, y, s, r) { return 'translate(' + x + 'px,' + y + 'px) scale(' + s + ') rotate(' + (r || 0) + 'deg)' }
    var halo = n.querySelector('.gc-show-halo'), rays = n.querySelector('.gc-show-rays')
    // the table dims while the card is shown, so the card and its light own the moment
    var dim = node('gc-show-dim'); layer().insertBefore(dim, n)
    var glow = Promise.all([
      play(dim, [{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .62 }, { opacity: 0 }], 1500, 'linear').then(function () { dim.remove() }),
      play(halo, [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1)', offset: .35 }, { opacity: .9, transform: 'scale(1.08)', offset: .75 }, { opacity: 0, transform: 'scale(1.3)' }], 1100, 'ease-out', 260),
      play(rays, [{ opacity: 0, transform: 'scale(.6) rotate(0deg)' }, { opacity: .85, transform: 'scale(1) rotate(40deg)', offset: .4 }, { opacity: 0, transform: 'scale(1.15) rotate(90deg)' }], 1100, 'linear', 260)
    ])
    var path = play(n, [
      { transform: at(p.x, p.y, Math.max(.25, from.width / w), -8), opacity: .6, offset: 0 },
      { transform: at(c.x, c.y, 1.08, 0), opacity: 1, offset: .26 },
      { transform: at(c.x, c.y - 6, 1, 0), opacity: 1, offset: .7 },
      { transform: at(q.x, q.y, Math.max(.2, to.width / w), 14), opacity: .2 }
    ], 1500, 'cubic-bezier(.3, .7, .3, 1)')
    return Promise.all([path, glow]).then(function () { n.remove(); bump(o.to) })
  }
  function bump (el) { if (el && el.animate && !reduced()) play(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.18)', offset: .4 }, { transform: 'scale(1)' }], 320) }

  // particles that leave from a card: n small nodes with their own path; css class sets the look
  function burst (el, cls, n, path, ms) {
    var r = rectOf(el); if (!r || reduced()) return Promise.resolve()
    var c = centre(r), all = []
    for (var i = 0; i < n; i++) {
      var d = node('gc-pt ' + cls), f = path(i, n, r)
      d.style.left = c.x + 'px'; d.style.top = c.y + 'px'
      all.push(play(d, f, ms + (i % 3) * 90, 'ease-out', i * 40).then((function (x) { return function () { x.remove() } })(d)))
    }
    return Promise.all(all)
  }
  function ring (el, cls, ms) {
    var r = rectOf(el); if (!r || reduced()) return Promise.resolve()
    var c = centre(r), s = Math.max(r.width, r.height) * 1.05, d = node('gc-ring ' + cls)
    d.style.cssText = 'left:' + (c.x - s / 2) + 'px;top:' + (c.y - s / 2) + 'px;width:' + s + 'px;height:' + s + 'px'
    return play(d, [{ opacity: 0, transform: 'scale(.5) rotate(0deg)' }, { opacity: 1, transform: 'scale(1) rotate(120deg)', offset: .3 }, { opacity: 1, transform: 'scale(1) rotate(300deg)', offset: .8 }, { opacity: 0, transform: 'scale(1.1) rotate(360deg)' }], ms, 'linear').then(function () { d.remove() })
  }
  // the look of a skill on its jagoan
  function effect (kind, el) {
    if (!el || reduced()) return Promise.resolve()
    if (kind === 'boost') return burst(el, 'ember', 14, function (i, n, r) {
      var x = (i / n - .5) * r.width * .9
      return [{ transform: 'translate(' + x + 'px,' + r.height * .35 + 'px) scale(.6)', opacity: 0 }, { transform: 'translate(' + x * .8 + 'px,0) scale(1)', opacity: 1, offset: .3 }, { transform: 'translate(' + x * .5 + 'px,' + (-r.height * .7) + 'px) scale(.3)', opacity: 0 }]
    }, 900)
    if (kind === 'down') return burst(el, 'dust', 12, function (i, n, r) {
      var x = (i / n - .5) * r.width
      return [{ transform: 'translate(' + x + 'px,' + (-r.height * .55) + 'px) scale(1)', opacity: 0 }, { transform: 'translate(' + x + 'px,' + (-r.height * .2) + 'px) scale(1)', opacity: .9, offset: .3 }, { transform: 'translate(' + (x * 1.1) + 'px,' + r.height * .45 + 'px) scale(.6)', opacity: 0 }]
    }, 1000)
    if (kind === 'skip') return burst(el, 'zz', 3, function (i, n, r) {
      var x = r.width * (.1 + i * .12), y0 = -r.height * .2
      return [{ transform: 'translate(' + x + 'px,' + y0 + 'px) scale(.5)', opacity: 0 }, { transform: 'translate(' + (x + 10) + 'px,' + (y0 - 24) + 'px) scale(1)', opacity: 1, offset: .4 }, { transform: 'translate(' + (x + 24) + 'px,' + (y0 - 70) + 'px) scale(1.2)', opacity: 0 }]
    }, 1300)
    if (kind === 'stun') return ring(el, 'stars', 1300)
    // PRD-92 conditions: each has its own particle and path
    if (kind === 'para') return Promise.all([ring(el, 'volt', 900), burst(el, 'spark', 10, function (i, n, r) {
      var a = i / n * Math.PI * 2, d = Math.max(r.width, r.height) * .55
      return [{ transform: 'translate(0,0) scale(.4) rotate(' + (a * 57) + 'deg)', opacity: 0 }, { transform: 'translate(' + Math.cos(a) * d * .6 + 'px,' + Math.sin(a) * d * .6 + 'px) scale(1.2) rotate(' + (a * 57 + 40) + 'deg)', opacity: 1, offset: .25 },
        { transform: 'translate(' + Math.cos(a) * d + 'px,' + Math.sin(a) * d + 'px) scale(.5) rotate(' + (a * 57 + 90) + 'deg)', opacity: 0 }]
    }, 700)])
    if (kind === 'seal') return chains(el)
    if (kind === 'sleep') return effect('skip', el)
    if (kind === 'poison') return burst(el, 'bub', 12, function (i, n, r) {
      var x = (i / n - .5) * r.width * .8, y0 = r.height * .45
      return [{ transform: 'translate(' + x + 'px,' + y0 + 'px) scale(.3)', opacity: 0 }, { transform: 'translate(' + (x + (i % 2 ? 8 : -8)) + 'px,' + (y0 - r.height * .4) + 'px) scale(1)', opacity: .95, offset: .5 }, { transform: 'translate(' + x + 'px,' + (-r.height * .5) + 'px) scale(1.4)', opacity: 0 }]
    }, 1200)
    if (kind === 'burn') return burst(el, 'ember', 16, function (i, n, r) {
      var x = (i / n - .5) * r.width
      return [{ transform: 'translate(' + x + 'px,' + r.height * .5 + 'px) scale(.8)', opacity: 0 }, { transform: 'translate(' + x * .9 + 'px,' + r.height * .2 + 'px) scale(1.3)', opacity: 1, offset: .3 }, { transform: 'translate(' + x * .6 + 'px,' + (-r.height * .6) + 'px) scale(.2)', opacity: 0 }]
    }, 1000)
    if (kind === 'wet') return burst(el, 'drop', 12, function (i, n, r) {
      var x = (i / n - .5) * r.width * 1.1
      return [{ transform: 'translate(' + x + 'px,' + (-r.height * .7) + 'px) scale(.6)', opacity: 0 }, { transform: 'translate(' + x + 'px,' + (-r.height * .3) + 'px) scale(1)', opacity: 1, offset: .3 }, { transform: 'translate(' + x + 'px,' + r.height * .55 + 'px) scale(.8)', opacity: 0 }]
    }, 900)
    if (kind === 'mirror') return ring(el, 'mirror', 1000)
    // PRD-92 Jurus Pamungkas: a gold ring and embers rising off the jagoan
    if (kind === 'finale') return Promise.all([ring(el, 'finale', 1200), effect('boost', el)])
    if (kind === 'stone') return Promise.all([ring(el, 'stone', 1100), burst(el, 'shard', 12, function (i, n, r) {
      var a = i / n * Math.PI * 2, d = Math.max(r.width, r.height) * .7
      return [{ transform: 'translate(' + Math.cos(a) * d * .15 + 'px,' + Math.sin(a) * d * .15 + 'px) scale(1) rotate(0deg)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * d + 'px,' + Math.sin(a) * d + 'px) scale(.3) rotate(' + (i % 2 ? 200 : -200) + 'deg)', opacity: 0 }]
    }, 900)])
    if (kind === 'star') return burst(el, 'star', 8, function (i, n, r) {
      var a = i / n * Math.PI * 2, d = r.width * .7
      return [{ transform: 'translate(0,0) scale(.3) rotate(0deg)', opacity: 0 }, { transform: 'translate(' + Math.cos(a) * d * .5 + 'px,' + Math.sin(a) * d * .5 + 'px) scale(1) rotate(90deg)', opacity: 1, offset: .4 }, { transform: 'translate(' + Math.cos(a) * d + 'px,' + Math.sin(a) * d + 'px) scale(.4) rotate(180deg)', opacity: 0 }]
    }, 800)
    return Promise.resolve()
  }
  // Segel Rantai: two gold chains sweep in from the corners and lock across the card with a padlock
  function chains (el) {
    var r = rectOf(el); if (!r || reduced()) return Promise.resolve()
    var c = centre(r), w = r.width * 1.5, all = []
    ;[[-1, 35], [1, -35]].forEach(function (k, i) {
      var d = node('gc-chain'); d.style.cssText = 'left:' + (c.x - w / 2) + 'px;top:' + (c.y - 9) + 'px;width:' + w + 'px'
      all.push(play(d, [{ transform: 'translateX(' + (k[0] * w) + 'px) rotate(' + k[1] + 'deg)', opacity: 0 }, { transform: 'translateX(0) rotate(' + k[1] + 'deg)', opacity: 1, offset: .45 },
        { transform: 'translateX(0) rotate(' + k[1] + 'deg) scale(1.04)', opacity: 1, offset: .8 }, { transform: 'translateX(0) rotate(' + k[1] + 'deg)', opacity: 0 }], 1300, EASE, i * 120).then(function () { d.remove() }))
    })
    var lk = node('gc-lock'); lk.style.cssText = 'left:' + (c.x - 22) + 'px;top:' + (c.y - 24) + 'px'
    all.push(play(lk, [{ transform: 'scale(2.2)', opacity: 0 }, { transform: 'scale(2.2)', opacity: 0, offset: .4 }, { transform: 'scale(1)', opacity: 1, offset: .55 }, { transform: 'scale(1.12)', opacity: 1, offset: .62 }, { transform: 'scale(1)', opacity: 1, offset: .85 }, { transform: 'scale(1)', opacity: 0 }], 1300, 'ease-out').then(function () { lk.remove() }))
    return Promise.all(all)
  }
  // LP paid for a seal: gold coins leave the payer's LP and fall into the sealed card
  function coins (from, to, n) {
    var a = rectOf(from), b = rectOf(to); if (!a || !b || reduced()) return Promise.resolve()
    var p = centre(a), q = centre(b), all = []
    for (var i = 0; i < (n || 4); i++) {
      var d = node('gc-pt coin'), dx = (i - 1.5) * 14
      all.push(play(d, [{ transform: 'translate(' + (p.x + dx) + 'px,' + p.y + 'px) scale(.6)', opacity: 0 }, { transform: 'translate(' + ((p.x + q.x) / 2 + dx) + 'px,' + (Math.min(p.y, q.y) - 60) + 'px) scale(1.2)', opacity: 1, offset: .45 },
        { transform: 'translate(' + q.x + 'px,' + q.y + 'px) scale(.5)', opacity: 0 }], 760, 'cubic-bezier(.3, .7, .3, 1)', i * 90).then((function (x) { return function () { x.remove() } })(d)))
    }
    return Promise.all(all)
  }
  W.GCTableFX = { chains: chains, coins: coins, fly: fly, showcase: showcase, effect: effect, bump: bump, KIND: KIND }
})(window, document)
