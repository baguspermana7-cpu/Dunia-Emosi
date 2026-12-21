/* ============================================================================
 * gym-legend.js — window.GymLegend: "Legenda Mengamuk", the bonus round after every Duel Kartu (PRD-83, 2026-12-13)
 *
 * Owner: like Garasi Tempur's Monster Rush, a raging legendary Pokemon at the end, a fast-answer bonus round; the
 * legend about 3x the players' Pokemon; P1 bottom-left, P2 top-right; every right answer fires a random projectile;
 * rocks and buildings fall at random; the legend's own effects (Zapdos = lightning).
 *
 *   GymLegend.run({ host, players: [{ name, img, type, cpu: { acc, ms: [lo, hi] } | null }, ...], type, n, pvp,
 *                   mathQ: () => { q, ans, choices } }) -> Promise<{ slug, name, calmed, scores: [a, b] }>
 *   GymLegend.pick(type, n) -> slug        GymLegend.state() -> live state (test seam)
 *   GymLegend.answer(pi) -> right answer of player pi's question (test seam)   GymLegend.finish() -> end now (test seam)
 *
 * Reuses: GTMonsterAnim (animated sheets, data/legend-sheets.js), VFX.Poke.launch (projectiles), the duel's question
 * maker and the engine's CPU LEVELS. Motion = transform/opacity, ease-out, no bounce; every effect node is removed
 * when its animation ends and the live count is capped at 60. Reduced motion: no debris, no signature effects, a
 * still legend; a right answer is a 150 ms fade flash.
 * ==========================================================================*/
(function () {
  'use strict'
  var W = window
  var ROUND_MS = 20000, LEGEND_HP = 10, FX_CAP = 60
  var LIST = ['articuno', 'zapdos', 'moltres', 'mewtwo', 'raikou', 'entei', 'suicune', 'lugia', 'ho-oh', 'regirock',
    'regice', 'registeel', 'latias', 'latios', 'kyogre', 'groudon', 'rayquaza', 'dialga', 'palkia', 'giratina',
    'reshiram', 'zekrom', 'zacian', 'zamazenta', 'eternatus']
  var NAME = { 'ho-oh': 'Ho-Oh' }
  // legend -> [its type (projectile colour), its signature effect]
  var KIND = {
    zapdos: ['electric', 'bolt'], raikou: ['electric', 'bolt'], zekrom: ['electric', 'bolt'],
    moltres: ['fire', 'fire'], entei: ['fire', 'fire'], 'ho-oh': ['fire', 'fire'], reshiram: ['fire', 'fire'],
    suicune: ['water', 'rain'], kyogre: ['water', 'rain'], palkia: ['water', 'rain'],
    articuno: ['ice', 'snow'], regice: ['ice', 'snow'],
    groudon: ['ground', 'quake'], regirock: ['rock', 'quake'],
    mewtwo: ['psychic', 'psy'], latias: ['psychic', 'psy'], latios: ['psychic', 'psy'], lugia: ['psychic', 'psy'],
    rayquaza: ['dragon', 'wind'], giratina: ['ghost', 'dark'],
    dialga: ['steel', 'steel'], registeel: ['steel', 'steel'],
    zacian: ['fairy', 'fairy'], zamazenta: ['fighting', 'fairy'], eternatus: ['poison', 'dark']
  }
  // a duel type -> the legends that answer it (PRD-83 section 2); other types take the nearest family
  var BY_TYPE = {
    electric: ['zapdos', 'raikou', 'zekrom'], fire: ['moltres', 'entei', 'ho-oh', 'reshiram'],
    water: ['suicune', 'kyogre', 'palkia'], ice: ['articuno', 'regice'], ground: ['groudon', 'regirock'],
    rock: ['regirock', 'groudon'], psychic: ['mewtwo', 'latias', 'latios', 'lugia'], dragon: ['rayquaza', 'giratina'],
    steel: ['dialga', 'registeel'], fairy: ['zacian', 'zamazenta'], fighting: ['zamazenta', 'zacian'],
    poison: ['eternatus'], dark: ['eternatus', 'giratina'], ghost: ['giratina', 'eternatus'],
    flying: ['lugia', 'rayquaza', 'articuno'], grass: ['rayquaza', 'groudon'], bug: ['rayquaza', 'zacian'],
    normal: ['mewtwo', 'lugia', 'rayquaza']
  }
  var COL = { electric: '#F5C518', fire: '#F0592A', water: '#2D8CF0', ice: '#7FD8F0', ground: '#C98A3C', rock: '#B49B6A',
    psychic: '#F2547D', dragon: '#3B7BE8', ghost: '#7158B8', steel: '#8FA3B5', fairy: '#F28BC0', fighting: '#D2452C', poison: '#A44BC4' }
  var EASE = 'cubic-bezier(.22,1,.36,1)'
  var L = null   // the live round

  function nameOf (s) { return NAME[s] || s.charAt(0).toUpperCase() + s.slice(1) }
  function pick (type, n) { var l = BY_TYPE[String(type || '').toLowerCase()] || LIST; return l[Math.abs(n | 0) % l.length] }
  // PRD-105: reduced = the GENTLE round: chaos thinner and slower, no shake, soft flashes, the attacks still fly
  function reduced () { try { return W.DuniaMotion ? W.DuniaMotion.gentle() : !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches) } catch (e) { return false } }
  function esc (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';' }) }
  function rnd (a, b) { return a + Math.random() * (b - a) }
  function el (tag, cls, css, parent) { var n = document.createElement(tag); if (cls) n.className = cls; if (css) n.style.cssText = css; if (parent) parent.appendChild(n); return n }
  function anim (n, frames, ms, ease) {
    try { var a = n.animate(frames, { duration: ms, easing: ease || EASE, fill: 'forwards' }); return a.finished.catch(function () {}) } catch (e) { return Promise.resolve() }
  }
  // one effect node: removed when its animation ends; refused once 60 are alive
  var KEEP = /gl-pop|gl-ring|gl-pillar|gl-crack|gl-bolt|gl-flash|gl-orb|gl-rock|gl-vortex|gl-shard/
  function fx (cls, css, frames, ms, ease) {
    if (!L || L.fxLayer.childElementCount >= FX_CAP) return null
    if (L.reduced) {   // PRD-105 gentle: a third of the small particles, no turn past 40 degrees, a little slower
      if (!KEEP.test(cls) && (L.fxn = (L.fxn || 0) + 1) % 3) return null
      frames = frames.map(function (k) { var o = {}; for (var p in k) o[p] = p === 'transform' && typeof k[p] === 'string' ? k[p].replace(/rotate\((-?[\d.]+)deg\)/g, function (m, n) { return 'rotate(' + Math.max(-40, Math.min(40, +n)) + 'deg)' }) : k[p]; return o })
      ms = ms * 1.25
    }
    var n = el('div', 'gl-fx-n ' + cls, css, L.fxLayer)
    anim(n, frames, ms, ease || 'ease-out').then(function () { n.remove() })
    return n
  }
  function later (fn, ms) { var id = setTimeout(function () { if (L && !L.done) fn() }, ms); L.timers.push(id); return id }

  /* ── chaos: debris and the legend's own effects ─────────────────────── */
  var ROCK = ['0,40 18,6 52,0 80,20 76,58 40,72 8,64', '0,30 30,0 70,8 82,46 50,70 12,58', '6,20 40,0 74,18 66,60 24,66']
  function debris () {
    // PRD-105 gentle: 2-3 rocks a shower (full 3-6); with the showers 1.6 x rarer that is about 40 % of the debris
    var n = L.reduced ? 2 + Math.floor(Math.random() * 2) : 3 + Math.floor(Math.random() * 4), W0 = L.stage.clientWidth, H0 = L.stage.clientHeight
    for (var i = 0; i < n; i++) {
      var x = rnd(0.06, 0.9) * W0, sz = rnd(26, 58), building = Math.random() < 0.35, rot = rnd(90, 300) * (Math.random() < 0.5 ? -1 : 1)
      var svg = building
        ? '<svg viewBox="0 0 60 80" width="' + sz + '" height="' + (sz * 1.3) + '"><rect x="2" y="2" width="56" height="76" rx="3" fill="#8E99A6" stroke="#4E5864" stroke-width="3"/>' +
          '<rect x="10" y="12" width="12" height="12" fill="#3E4A57"/><rect x="36" y="12" width="12" height="12" fill="#3E4A57"/><rect x="10" y="40" width="12" height="12" fill="#3E4A57"/><rect x="36" y="40" width="12" height="12" fill="#F5C86A"/></svg>'
        : '<svg viewBox="0 0 82 72" width="' + sz + '" height="' + (sz * 0.88) + '"><polygon points="' + ROCK[i % 3] + '" fill="#8C7B66" stroke="#4A3F33" stroke-width="4" stroke-linejoin="round"/><polygon points="18,14 40,8 46,26 24,30" fill="#A8977F"/></svg>'
      var floor = H0 * rnd(0.72, 0.92), ms = rnd(700, 1100), delay = i * rnd(60, 160)
      ;(function (x, floor, ms, delay, svg, rot) {
        later(function () {
          var r = fx('gl-rock', 'left:' + x + 'px;top:0', [{ transform: 'translateY(-90px) rotate(0)', opacity: 1 }, { transform: 'translateY(' + floor + 'px) rotate(' + rot + 'deg)', opacity: 1 }], ms, 'cubic-bezier(.55,0,1,.45)')
          if (!r) return
          r.innerHTML = svg
          later(function () {
            fx('gl-dust', 'left:' + (x - 30) + 'px;top:' + (floor - 10) + 'px', [{ transform: 'scale(.3)', opacity: 0.85 }, { transform: 'scale(1.6)', opacity: 0 }], 600)
            shake(4)
          }, ms - 20)
        }, delay)
      })(x, floor, ms, delay, svg, rot)
    }
  }
  function flash (col, peak, ms) { fx('gl-flash', 'background:' + col, [{ opacity: L && L.reduced ? Math.min(peak, 0.35) : peak }, { opacity: 0 }], ms || 260) }
  function shake (px) { if (!L.reduced) anim(L.stage, [{ transform: 'translate(0,0)' }, { transform: 'translate(' + px + 'px,' + (-px / 2) + 'px)' }, { transform: 'translate(' + (-px) + 'px,' + (px / 2) + 'px)' }, { transform: 'translate(0,0)' }], 260, 'linear') }
  function bolt () {
    var W0 = L.stage.clientWidth, H0 = L.stage.clientHeight, x = rnd(0.08, 0.92) * W0, y = H0 * rnd(0.6, 0.9), pts = [], k = 7
    for (var i = 0; i <= k; i++) pts.push(Math.round(x + (i && i < k ? rnd(-28, 28) : 0)) + ',' + Math.round(y * i / k))
    var n = fx('gl-bolt', 'left:0;top:0;width:' + W0 + 'px;height:' + H0 + 'px', [{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], 300, 'linear')
    if (n) n.innerHTML = '<svg width="' + W0 + '" height="' + H0 + '"><polyline points="' + pts.join(' ') + '" fill="none" stroke="#FFE45C" stroke-width="9" stroke-linejoin="round"/><polyline points="' + pts.join(' ') + '" fill="none" stroke="#FFFBEA" stroke-width="3" stroke-linejoin="round"/></svg>'
    flash('#FFF6C8', 0.5, 260)
    fx('gl-ring', 'left:' + (x - 40) + 'px;top:' + (y - 40) + 'px;border-color:#FFE45C', [{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(1.4)', opacity: 0 }], 420)
  }
  function signature () {
    var W0 = L.stage.clientWidth, H0 = L.stage.clientHeight, i, x
    switch (L.kind) {
      case 'bolt': bolt(); if (Math.random() < 0.4) later(bolt, 180); break
      case 'fire':
        x = rnd(0.1, 0.9) * W0
        fx('gl-pillar', 'left:' + (x - 22) + 'px;top:' + (H0 * 0.35) + 'px;height:' + (H0 * 0.55) + 'px', [{ transform: 'scaleY(0)', opacity: 1 }, { transform: 'scaleY(1)', opacity: 1, offset: 0.45 }, { transform: 'scaleY(.9)', opacity: 0 }], 650)
        for (i = 0; i < 8; i++) fx('gl-ember', 'left:' + (rnd(0.05, 0.95) * W0) + 'px;top:' + (H0 * rnd(0.7, 0.95)) + 'px', [{ transform: 'translateY(0) scale(1)', opacity: 1 }, { transform: 'translateY(-' + rnd(80, 200) + 'px) scale(.3)', opacity: 0 }], rnd(500, 800))
        break
      case 'rain':
        for (i = 0; i < 22; i++) fx('gl-rain', 'left:' + (rnd(-0.1, 1) * W0) + 'px;top:-40px', [{ transform: 'translate(0,0) rotate(18deg)', opacity: 0.9 }, { transform: 'translate(-' + (H0 * 0.32) + 'px,' + (H0 + 40) + 'px) rotate(18deg)', opacity: 0.6 }], rnd(500, 800), 'linear')
        x = rnd(0.2, 0.8) * W0
        fx('gl-vortex', 'left:' + (x - 50) + 'px;top:' + (H0 * 0.74) + 'px', [{ transform: 'rotate(0) scale(.3)', opacity: 1 }, { transform: 'rotate(540deg) scale(1.2)', opacity: 0 }], 800)
        break
      case 'snow':
        for (i = 0; i < 16; i++) fx('gl-snow', 'left:' + (rnd(0, 1) * W0) + 'px;top:-12px', [{ transform: 'translate(0,0)', opacity: 1 }, { transform: 'translate(' + rnd(-40, 40) + 'px,' + (H0 * rnd(0.5, 1)) + 'px)', opacity: 0 }], rnd(800, 1000), 'linear')
        x = rnd(0.1, 0.9) * W0
        fx('gl-shard', 'left:' + x + 'px;top:-30px', [{ transform: 'translateY(0) rotate(45deg)', opacity: 1 }, { transform: 'translateY(' + (H0 * 0.8) + 'px) rotate(405deg)', opacity: 0.2 }], 900, 'cubic-bezier(.55,0,1,.45)')
        break
      case 'quake':
        x = rnd(0.15, 0.85) * W0
        var c = fx('gl-crack', 'left:' + (x - 70) + 'px;top:' + (H0 * 0.82) + 'px', [{ opacity: 1, transform: 'scaleX(.2)' }, { opacity: 1, transform: 'scaleX(1)', offset: 0.3 }, { opacity: 0, transform: 'scaleX(1)' }], 700)
        if (c) c.innerHTML = '<svg width="140" height="24"><polyline points="0,12 24,6 44,16 70,4 92,18 116,8 140,12" fill="none" stroke="#3A2A1A" stroke-width="4"/></svg>'
        for (i = 0; i < 3; i++) fx('gl-spike', 'left:' + (x - 50 + i * 36) + 'px;top:' + (H0 * 0.82 - 40) + 'px', [{ transform: 'translateY(40px) scaleY(.2)', opacity: 1 }, { transform: 'translateY(0) scaleY(1)', opacity: 1, offset: 0.4 }, { transform: 'translateY(30px) scaleY(.6)', opacity: 0 }], 650)
        shake(6)
        break
      case 'psy':
        x = rnd(0.15, 0.85) * W0
        for (i = 0; i < 2; i++) fx('gl-ring psy', 'left:' + (x - 60) + 'px;top:' + (H0 * rnd(0.2, 0.7)) + 'px', [{ transform: 'scale(.3) rotate(0)', opacity: 1 }, { transform: 'scale(1.8) rotate(200deg)', opacity: 0 }], 700 + i * 120)
        break
      case 'wind':
        for (i = 0; i < 9; i++) fx('gl-streak', 'left:' + W0 + 'px;top:' + (H0 * rnd(0.05, 0.9)) + 'px;width:' + rnd(60, 160) + 'px', [{ transform: 'translateX(0)', opacity: 0.9 }, { transform: 'translateX(-' + (W0 + 200) + 'px)', opacity: 0.5 }], rnd(450, 800), 'linear')
        flash('#3BA55C', 0.18, 300)
        break
      case 'dark':
        flash('#1A1030', 0.25, 900)
        for (i = 0; i < 4; i++) fx('gl-smoke', 'left:' + (rnd(0, 0.9) * W0) + 'px;top:' + (H0 * rnd(0.3, 0.85)) + 'px', [{ transform: 'scale(.4)', opacity: 0.8 }, { transform: 'scale(2)', opacity: 0 }], 900)
        break
      case 'steel':
        for (i = 0; i < 7; i++) fx('gl-metal', 'left:' + (rnd(0, 1) * W0) + 'px;top:-20px', [{ transform: 'translateY(0) rotate(0)', opacity: 1 }, { transform: 'translateY(' + (H0 * rnd(0.6, 0.95)) + 'px) rotate(' + rnd(180, 520) + 'deg)', opacity: 0.3 }], rnd(650, 800), 'cubic-bezier(.55,0,1,.45)')
        flash('#DCE6F0', 0.25, 260)
        break
      case 'fairy':
        x = rnd(0.15, 0.85) * W0
        for (i = 0; i < 10; i++) { var a = Math.random() * Math.PI * 2, d = rnd(50, 120); fx('gl-glint', 'left:' + x + 'px;top:' + (H0 * 0.5) + 'px', [{ transform: 'translate(0,0) rotate(45deg) scale(1)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * d + 'px,' + Math.sin(a) * d + 'px) rotate(45deg) scale(.2)', opacity: 0 }], 900) }
        fx('gl-ring shield', 'left:' + (x - 60) + 'px;top:' + (H0 * 0.5 - 60) + 'px', [{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.6)', opacity: 0 }], 500)
        break
    }
  }
  function chaos () {
    var g = L.reduced ? 1.6 : 1   // PRD-105 gentle: the same chaos, less often (it was none at all)
    ;(function d () { later(function () { debris(); d() }, rnd(1400, 2600) * g) })()
    ;(function s () { later(function () { signature(); s() }, rnd(1100, 2200) * g) })()
    ;(function r () { later(function () { roar(); r() }, rnd(3800, 6000)) })()
  }
  function roar () {
    anim(L.legend, [{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: 'translate(-50%,-46%) scale(1.07)', offset: 0.4 }, { transform: 'translate(-50%,-50%) scale(1)' }], 700)
    flash(L.col, 0.22, 400); shake(5)
  }

  /* ── answering ──────────────────────────────────────────────────────── */
  // owner 2026-12-13 (second call): each player answers their OWN questions, independent of the other, and the most
  // right answers wins ("banyak-banyakan, tidak berhubungan"). A right answer scores and fires; a wrong one costs a short
  // pause; either way that player's next question comes and the other player is never touched. The computer answers
  // its own stream at its engine level's speed and accuracy.
  function panelHtml (pi) {
    var P = L.players[pi]
    return '<div class="gl-q"><span class="gl-who">' + esc(P.name) + '</span><b class="gl-qt"></b><span class="gl-score">0</span><span class="gl-combo">KOMBO</span></div>' +
      (P.cpu ? '<div class="gl-cpu-bar" aria-hidden="true"><i></i></div>' : '<div class="gl-choices"></div>')
  }
  function newQ (pi) {
    if (!L || L.done || !L.live) return
    var P = L.players[pi]; if (!P) return
    var q = L.mathQ(), ans = String(q.ans), ch = q.choices.slice(0, 3).map(String)
    if (ch.indexOf(ans) < 0) ch[Math.floor(Math.random() * ch.length)] = ans   // 3 choices (PRD-83), the right one always among them
    var old = L.qs[pi], Q = L.qs[pi] = { n: (old ? old.n : 0) + 1, ans: ans, text: String(q.q).replace(/\s*=\s*\?\s*$/, '') + ' = ?', done: false }
    var pan = L.panels[pi]
    pan.querySelector('.gl-qt').textContent = Q.text
    pan.classList.remove('won', 'out')
    if (P.cpu) { cpuTurn(pi, Q); return }
    var box = pan.querySelector('.gl-choices'); box.innerHTML = ''
    ch.forEach(function (c) { var b = el('button', 'gl-choice', '', box); b.type = 'button'; b.textContent = c; b.setAttribute('data-v', c) })
  }
  function cpuTurn (pi, Q) {
    var P = L.players[pi], ms = rnd(P.cpu.ms[0], P.cpu.ms[1]) * 0.6, bar = L.panels[pi].querySelector('.gl-cpu-bar i')   // bonus questions are shorter than the duel's
    if (bar) anim(bar, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], ms, 'linear')   // PRD-105: the rival's timer is information, it runs in gentle too
    later(function () { if (L.qs[pi] === Q && !Q.done) take(pi, Q, Math.random() < P.cpu.acc) }, ms)
  }
  function take (pi, Q, ok) {
    if (!L || Q.done || L.qs[pi] !== Q) return
    Q.done = true
    var pan = L.panels[pi]
    pan.classList.add(ok ? 'won' : 'out')
    ;[].forEach.call(pan.querySelectorAll('.gl-choice'), function (b) { if (b.getAttribute('data-v') === Q.ans) b.classList.add('right') })
    answered(pi, ok)
    later(function () { newQ(pi) }, ok ? 450 : 900)   // a wrong answer costs a short pause, nothing more
  }
  function onTap (e) {
    var b = e.target.closest && e.target.closest('.gl-choice'); if (!b || !L || L.done || !L.live) return
    var pi = +b.closest('.gl-panel').getAttribute('data-p'), Q = L.qs[pi]
    if (!Q || Q.done) return
    var ok = b.getAttribute('data-v') === Q.ans
    if (!ok) b.classList.add('wrong')
    take(pi, Q, ok)
  }
  function answered (pi, ok) {
    var P = L.players[pi], pan = L.panels[pi]
    if (!L.live) return
    if (!ok) {
      P.streak = 0; pan.classList.remove('combo')
      fx('gl-hurt ' + (pi ? 'p2' : 'p1'), '', [{ opacity: 0.7 }, { opacity: 0 }], 300)
      shake(6)
      anim(L.pEl[pi], [{ transform: 'translate(0,0)' }, { transform: 'translate(6px,-3px)' }, { transform: 'translate(-6px,3px)' }, { transform: 'translate(0,0)' }], 300, 'linear')
      return
    }
    P.streak++
    var combo = P.streak >= 3, pts = combo ? 2 : 1
    P.score += pts; pan.querySelector('.gl-score').textContent = P.score
    pan.classList.toggle('combo', combo)
    var type = Math.random() < 0.6 ? P.type : Object.keys(COL)[Math.floor(Math.random() * Object.keys(COL).length)]
    var Pk = W.VFX && W.VFX.Poke, from = L.pEl[pi], to = L.legend, kq = L.reduced ? 0.5 : 1   // PRD-105 gentle: the shot still flies, a smaller hop
    anim(from, [{ transform: 'translate(0,0) scale(1)' }, { transform: 'translate(' + (pi ? -10 : 10) * kq + 'px,' + (pi ? 8 : -8) * kq + 'px) scale(' + (1 + 0.12 * kq) + ')' }, { transform: 'translate(0,0) scale(1)' }], 300)
    var shot = null
    try { if (Pk && Pk.ready && Pk.ready()) shot = Pk.launch(type, from, to, { duration: 300, superEff: combo, crit: combo, arena: L.stage }) } catch (e) { shot = null }
    if (!shot) orb(from, to, COL[type] || '#FFC53D', combo)
    later(function () { damage(pts, pi, type) }, 300)
  }
  function orb (from, to, col, big) {   // fallback projectile when the VFX library is not loaded
    var a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), s = L.stage.getBoundingClientRect(), sz = big ? 40 : 26
    var x0 = a.left + a.width / 2 - s.left - sz / 2, y0 = a.top + a.height / 2 - s.top - sz / 2
    fx('gl-orb', 'left:' + x0 + 'px;top:' + y0 + 'px;width:' + sz + 'px;height:' + sz + 'px;background:' + col,
      [{ transform: 'translate(0,0) scale(.6)', opacity: 1 }, { transform: 'translate(' + (b.left + b.width / 2 - s.left - sz / 2 - x0) + 'px,' + (b.top + b.height / 2 - s.top - sz / 2 - y0) + 'px) scale(1.2)', opacity: 1 }], 300, 'cubic-bezier(.4,0,.8,.6)')
  }
  function damage (pts, pi, type) {
    if (!L.live) return
    L.hp = Math.max(0, L.hp - pts)
    L.hpFill.style.transform = 'scaleX(' + (L.hp / LEGEND_HP) + ')'
    var r = L.legend.getBoundingClientRect(), s = L.stage.getBoundingClientRect()
    fx('gl-pop', 'left:' + (r.left - s.left + r.width * rnd(0.3, 0.7)) + 'px;top:' + (r.top - s.top + r.height * 0.3) + 'px;color:' + (COL[type] || '#F5B400'),
      [{ transform: 'translateY(0) scale(.8)', opacity: 1 }, { transform: 'translateY(-46px) scale(1.1)', opacity: 0 }], 700)
    var popEl = L.fxLayer.lastElementChild; if (popEl && popEl.classList.contains('gl-pop')) popEl.textContent = '+' + pts
    {
      var kd = L.reduced ? 0.5 : 1
      anim(L.legendImg, [{ filter: 'brightness(' + (L.reduced ? 1.3 : 2.2) + ')', transform: 'translateX(0)' }, { filter: 'brightness(1)', transform: 'translateX(' + (pi ? -12 : 12) * kd + 'px)', offset: 0.4 }, { filter: 'brightness(1)', transform: 'translateX(0)' }], 380)
      fx('gl-ring', 'left:' + (r.left - s.left + r.width / 2 - 40) + 'px;top:' + (r.top - s.top + r.height / 2 - 40) + 'px;border-color:' + (COL[type] || '#fff'), [{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.5)', opacity: 0 }], 420)
    }
    if (L.hp <= 0) end(true)
  }

  /* ── round ──────────────────────────────────────────────────────────── */
  function tick () {
    if (!L || L.done) return
    var left = Math.max(0, L.t0 + ROUND_MS - performance.now())
    L.ringNum.textContent = Math.ceil(left / 1000)
    L.ring.style.setProperty('--k', left / ROUND_MS)
    if (left <= 0) return end(false)
    L.raf = requestAnimationFrame(tick)
  }
  function end (calmed) {
    if (!L || L.done || !L.live) return
    L.live = false
    var R = L
    R.timers.forEach(clearTimeout); R.timers = []; cancelAnimationFrame(R.raf)
    R.root.classList.add('over')
    var msg = calmed ? R.name + ' tenang!' : R.name + ' pergi...'
    var scores = R.players.map(function (P) { return P.score })
    var best = R.players.length < 2 || scores[0] === scores[1] ? '' : R.players[scores[0] > scores[1] ? 0 : 1].name + ' paling banyak!'
    R.banner.innerHTML = '<b>' + esc(msg) + '</b><span>' + R.players.map(function (P) { return esc(P.name) + ' ' + P.score }).join(' · ') + '</span>' +
      (best ? '<span class="gl-best">' + esc(best) + '</span>' : (R.players.length < 2 ? '' : '<span class="gl-best">Sama banyak!</span>'))
    R.banner.className = 'gl-banner show end'
    if (calmed) anim(R.legend, [{ opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }, { opacity: 0, transform: 'translate(-50%,-30%) scale(.7)' }], 900)
    setTimeout(function () { close({ slug: R.slug, name: R.name, calmed: calmed, scores: scores }) }, R.reduced ? 900 : 1800)
  }
  function close (res) {
    if (!L) return
    var R = L; L = null
    R.done = true
    R.timers.forEach(clearTimeout); cancelAnimationFrame(R.raf)
    try { R.anim && R.anim.destroy() } catch (e) {}
    try { R.al && R.al.destroy() } catch (e) {}
    R.root.removeEventListener('click', onTap)
    R.root.remove()
    R.resolve(res)
  }

  function run (o) {
    if (L) close({ slug: L.slug, name: L.name, calmed: false, scores: [0, 0] })
    return new Promise(function (resolve) {
      var slug = o.slug || pick(o.type, o.n), k = KIND[slug] || ['normal', 'bolt'], rm = reduced()
      var root = el('div', 'gl-root' + (o.pvp ? ' pvp' : ''), '', o.host || document.body)
      root.setAttribute('data-legend', slug); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Babak bonus: ' + nameOf(slug) + ' mengamuk')
      root.style.setProperty('--lc', COL[k[0]] || '#F5B400')
      if (o.bg) root.style.setProperty('--gc-arena-bg', o.bg)   // the gym's own backdrop behind the round
      root.innerHTML = '<div class="gl-panel top" data-p="1"></div>' +
        '<div class="gl-stage"><div class="gl-fx"></div>' +
        '<div class="gl-hp"><b>' + esc(nameOf(slug)) + '</b><span class="gl-hpbar"><i></i></span></div>' +
        '<div class="gl-legend"><img class="gl-limg" alt="' + esc(nameOf(slug)) + '"></div>' +
        '<div class="gl-p p1"><img alt=""></div><div class="gl-p p2"><img alt=""></div>' +
        '<div class="gl-timer" aria-hidden="true"><span>20</span></div></div>' +
        '<div class="gl-panel bot" data-p="0"></div><div class="gl-banner"></div>'
      var players = (o.players || []).slice(0, 2).map(function (p) { return { name: p.name, img: p.img, type: p.type || 'normal', cpu: p.cpu || null, score: 0, streak: 0, ans: null, lock: false } })
      L = { root: root, slug: slug, name: nameOf(slug), kind: k[1], col: COL[k[0]] || '#F5B400', players: players, mathQ: o.mathQ, reduced: rm,
        hp: LEGEND_HP, qs: [], timers: [], raf: 0, done: false, live: false, resolve: resolve,
        stage: root.querySelector('.gl-stage'), fxLayer: root.querySelector('.gl-fx'), legend: root.querySelector('.gl-legend'),
        legendImg: root.querySelector('.gl-limg'), hpFill: root.querySelector('.gl-hpbar i'), ring: root.querySelector('.gl-timer'),
        ringNum: root.querySelector('.gl-timer span'), banner: root.querySelector('.gl-banner'),
        panels: [root.querySelector('.gl-panel.bot'), root.querySelector('.gl-panel.top')], pEl: [root.querySelector('.gl-p.p1'), root.querySelector('.gl-p.p2')] }
      players.forEach(function (P, i) {
        var im = L.pEl[i].querySelector('img')
        im.onerror = function () { im.style.visibility = 'hidden' }   // never a broken-image box
        if (P.img) im.src = P.img; else im.style.visibility = 'hidden'
        L.panels[i].innerHTML = panelHtml(i)
      })
      var still = ''
      try { still = typeof W.pokeSpriteAlt2 === 'function' ? W.pokeSpriteAlt2(slug) : '' } catch (e) {}
      L.legendImg.src = still || ('../assets/legend/' + slug + '.webp')
      // PRD-102 3.2: the gym's moving light goes on over the round, late in its arc (P .75 -> 1 across the 20 s)
      try {
        var plate = (/([\w-]+)\.webp/.exec(o.bg || '') || [])[1]
        if (W.ArenaLight && plate) L.al = W.ArenaLight.mount(root, { skin: 'legend', plate: plate, p0: 0.75, tau: 2,
          progress: function (R) { return function () { return 0.75 + 0.25 * (R.live && R.t0 ? Math.min(1, (performance.now() - R.t0) / ROUND_MS) : (R.done || R.root.classList.contains('over') ? 1 : 0)) } }(L) })
      } catch (e) { L.al = null }
      try { if (W.GTMonsterAnim) L.anim = W.GTMonsterAnim.mount(L.legend, L.legendImg, 'legend/' + slug, { base: '../', reduced: rm }) } catch (e) { L.anim = null }
      if (L.anim && L.anim.el) L.legendImg = L.anim.el
      root.addEventListener('click', onTap)
      // opening: dim, the legend drops in, "AWAS! X MENGAMUK!", 3-2-1
      L.banner.innerHTML = '<b>AWAS! ' + esc(L.name.toUpperCase()) + ' MENGAMUK!</b>'
      L.banner.className = 'gl-banner show'
      var R = L, steps = rm ? [] : ['3', '2', '1']
      anim(root, [{ opacity: 0 }, { opacity: 1 }], rm ? 150 : 300)
      if (!rm) { anim(L.legend, [{ transform: 'translate(-50%,-140%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }], 900); later(function () { shake(8) }, 880) }
      var t = rm ? 400 : 1600
      steps.forEach(function (s, i) { later(function () { R.banner.innerHTML = '<b class="gl-count">' + s + '</b>' }, t + i * 450) })
      later(function () {
        R.banner.className = 'gl-banner'; R.live = true; R.t0 = performance.now()
        R.players.forEach(function (P, pi) { newQ(pi) })
        chaos(); tick()
      }, t + steps.length * 450)
    })
  }

  W.GymLegend = { run: run, pick: pick, LIST: LIST, KIND: KIND, BY_TYPE: BY_TYPE, ROUND_MS: ROUND_MS, HP: LEGEND_HP,
    state: function () { return L && { slug: L.slug, kind: L.kind, hp: L.hp, live: L.live, scores: L.players.map(function (P) { return P.score }), fx: L.fxLayer.childElementCount } },
    answer: function (pi) { var Q = L && L.qs[pi | 0]; return Q ? Q.ans : null },
    question: function (pi) { var Q = L && L.qs[pi | 0]; return Q ? { n: Q.n, text: Q.text, done: Q.done } : null },
    finish: function () { if (L) { if (!L.live) { L.live = true } end(false) } } }
})()
