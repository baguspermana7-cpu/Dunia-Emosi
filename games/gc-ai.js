/*
 * gc-ai.js — window.GCAI. PRD-99: the computer's Sedang and Sulit levels for Duel Kartu.
 *
 * GCEngine.ai(st, level, acc, ms, diff) hands over here when diff is 'sedang' or 'sulit'; Mudah is the old policy
 * (two safety fixes, kept inside gc-engine.js). Every decision below is made on a PUBLIC VIEW of the duel (view()):
 *   - the other side's hand and deck are N unknown markers (their sizes show on screen, their contents do not),
 *   - the computer's own deck is an unordered set (sorted), the duel's rng is removed, the log is empty.
 * Peeking is impossible by construction, not only forbidden: nothing outside view() can reach a hidden card. The
 * gate (tools/qa-prd99-duel-tingkat.mjs) checks that by swapping the hidden zones and by reading this file.
 * The computer's answers (right or wrong, how long) come from its own random stream (mulberry32 over public numbers),
 * never from st.rng, so a computer decision does not shift the shuffles after it.
 * Search is bounded by a fixed number of plans (TOP_K), never by the clock; the clock only guards a runaway.
 */
;(function () {
  'use strict'
  var W = typeof window !== 'undefined' ? window : globalThis
  function eng () { return W.GCEngine }

  // acc: added to the gym level's accuracy (capped); k: multiplies the answer-time range
  var DIFFS = { mudah: { dAcc: 0, max: 1, k: 1 }, sedang: { dAcc: 0, max: 0.85, k: 1 }, sulit: { dAcc: 0.055, max: 0.90, k: 0.85 } }
  var TOP_K = 6          // plans searched per decision (Sulit)
  var GUARD_MS = 400     // runaway guard only; never reached on a normal machine (the gate asserts it)
  var WEIGHT = { lp: 1, hp: 0.5, ko: 3, type: 1.2, evo: 0.8, star: 1.6, hold: 2.5, ail: 1, shield: 0.8, dmgToScore: 1.5, koLoss: 5, guard: 1.5, tool: 1 }

  function profile (diff, gymLevel) {
    var E = eng(), L = E.LEVELS[gymLevel] || E.LEVELS.pemula, d = DIFFS[diff] || DIFFS.mudah
    var acc = diff === 'mudah' || !DIFFS[diff] ? L.acc : Math.min(d.max, Math.max(L.acc, L.acc + d.dAcc))
    return { acc: acc, ms: [Math.round(L.ms[0] * d.k), Math.round(L.ms[1] * d.k)] }
  }

  /* ── the public view ─────────────────────────────────────────────────── */
  /*VIEW-BEGIN*/
  function view (st, me) {
    var cards = {}, unk = '?unk'
    var defs = Object.assign({}, st.defs); defs[unk] = { cat: 'unk', name: '?' }
    var seen = function (inst) { cards[inst] = st.cards[inst]; return inst }
    var players = st.players.map(function (P, pi) {
      var q = JSON.parse(JSON.stringify(P)), known = {}
      if (q.active) known[q.active.inst] = 1
      q.discard.forEach(function (x) { known[x] = 1 })
      q.discard.forEach(seen)
      if (q.active) seen(q.active.inst)
      // PRD-100: a Kartu Jaga, an Arena and a tool are face up for both players: public by rule, never hidden
      if (q.guard) seen(q.guard.inst)
      if (q.active && q.active.tool) seen(q.active.tool)
      if (pi === me) {
        q.hand.forEach(function (x) { known[x] = 1; seen(x) })
        q.deck = q.deck.slice().sort(); q.deck.forEach(function (x) { known[x] = 1; seen(x) })
      } else {
        q.hand = q.hand.map(function (x, i) { cards['?h' + i] = unk; return '?h' + i })
        q.deck = q.deck.map(function (x, i) { cards['?d' + i] = unk; return '?d' + i })
        q.sig = null
      }
      ;['wounds', 'evo'].forEach(function (k) { Object.keys(q[k] || {}).forEach(function (inst) { if (pi !== me && !known[inst]) delete q[k][inst] }) })
      return q
    })
    if (st.arena) cards[st.arena.inst] = st.cards[st.arena.inst]
    return { arena: st.arena || null, resolving: false, v: st.v, lib: st.lib, seed: st.seed, rng: 1, turn: st.turn, active: st.active, phase: st.phase, winner: st.winner, why: st.why,
      gymType: st.gymType, weather: st.weather, maxTurns: st.maxTurns, tactic: st.tactic, cards: cards, defs: defs, players: players, seen: {}, log: [],
      pending: st.pending, next: st.next }
  }
  /*VIEW-END*/

  // the computer's own random stream: public numbers only (so hidden cards and st.rng cannot move an answer)
  function stream (v, me, tag) {
    var h = 2166136261
    var mix = function (n) { h ^= (n | 0); h = Math.imul(h, 16777619) }
    mix(v.seed); mix(v.turn); mix(me); mix(tag)
    v.players.forEach(function (P) {
      mix(P.lp); mix(P.right); mix(P.wrong); mix(P.fast || 0); mix(P.played); mix(sizes(P)); mix(P.discard.length)
      mix(P.active ? P.active.hp * 7 + P.active.star : -1)
    })
    var t = h >>> 0
    return function () {
      t = (t + 0x6D2B79F5) | 0
      var r = Math.imul(t ^ (t >>> 15), t | 1)
      r ^= r + Math.imul(r ^ (r >>> 7), r | 61)
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296
    }
  }
  function typeMult (a, d) { return typeof W.calcTypeMult === 'function' ? W.calcTypeMult(a, d) : 1 }
  // the only two places outside view() that name a hand or a deck: our own hand, and the sizes both sides show on screen
  function ownHand (P) { return P.hand }   /*OWN-HAND*/
  function sizes (P) { return P.hand.length * 64 + P.deck.length }   /*COUNTS*/
  function clamp01 (x) { return x < 0 ? 0 : (x > 1 ? 1 : x) }
  function oppAcc (O) { var n = O.right + O.wrong; return n >= 3 ? Math.min(0.95, Math.max(0.35, (O.right + 1) / (n + 2))) : 0.7 }

  /* ── numbers shared by Sedang and Sulit ──────────────────────────────── */
  function mk (v, me, pr) {
    var c = { v: v, me: me, pr: pr, P: v.players[me], O: v.players[1 - me], a: pr.acc }
    c.my = c.P.active; c.op = c.O.active
    c.thr = threat(c)
    return c
  }
  // the most the other jagoan can do to ours on its next turn (best answer, fast), from public numbers
  function threat (c) {
    var E = eng(), op = c.op, my = c.my
    if (!op || !my) return 0
    if (E.stat(op).stun > 0 || E.held(op) || c.O.skip > 0) return 0
    var d = E.def(c.v, op.inst), best = 0
    d.attacks.forEach(function (a, i) { if (a.cost <= Math.min(E.RULES.STAR_MAX, op.star + 1)) best = Math.max(best, E.preview(c.v, i, 1 - c.me).right) })
    return Math.max(0, best - (E.stat(my).shield || 0))
  }
  function monHp (c, inst) { var E = eng(); return E.def(c.v, inst).hp - (c.P.wounds[inst] || 0) }
  function multOf (c, atkInst, defInst) { var E = eng(); return typeMult(E.def(c.v, atkInst).type, E.def(c.v, defInst).type) }

  /* ── the value of a position (for me), used by Sulit ─────────────────── */
  function koCount (s, P) { var E = eng(); return P.discard.filter(function (x) { return E.def(s, x).cat === 'mon' }).length }
  function value (s, me) {
    var E = eng(), P = s.players[me], O = s.players[1 - me]
    if (s.phase === 'over') return s.winner === me ? 1000 : (s.winner === 1 - me ? -1000 : 0)
    var v = WEIGHT.lp * (P.lp - O.lp) + WEIGHT.hp * ((P.active ? P.active.hp : 0) - (O.active ? O.active.hp : 0)) + WEIGHT.ko * (koCount(s, O) - koCount(s, P))
    v += WEIGHT.guard * ((P.guard ? 1 : 0) - (O.guard ? 1 : 0))
    if (s.arena && s.arena.id === 'gc-taman' && P.active && O.active) v += Math.max(-3, Math.min(3, 0.4 * ((P.active.maxHp - P.active.hp) - (O.active.maxHp - O.active.hp))))
    if (P.active && O.active) {
      var m1 = multOf({ v: s }, P.active.inst, O.active.inst), m2 = multOf({ v: s }, O.active.inst, P.active.inst)
      v += WEIGHT.type * ((m1 >= 1.5 ? 1 : (m1 < 1 ? -1 : 0)) - (m2 >= 1.5 ? 1 : (m2 < 1 ? -1 : 0)))
      v += WEIGHT.evo * ((P.active.evo || 0) - (O.active.evo || 0)) + WEIGHT.star * 0.25 * (P.active.star - O.active.star)
      v += WEIGHT.shield * ((E.stat(P.active).shield || 0) - (E.stat(O.active).shield || 0))
      if (E.held(P.active)) v -= WEIGHT.hold
      if (E.held(O.active)) v += WEIGHT.hold
      if (E.stat(P.active).ail) v -= WEIGHT.ail
      if (E.stat(O.active).ail) v += WEIGHT.ail
      v += WEIGHT.tool * ((P.active.tool ? 1 : 0) - (O.active.tool ? 1 : 0))
    }
    return v
  }
  // the other side's likely answer, from what is on screen: the best attack it can pay for, at its own accuracy
  function replyCost (s, me) {
    var E = eng(), P = s.players[me], O = s.players[1 - me]
    if (s.phase !== 'turn' || s.active === me || !O.active || !P.active) return 0
    if (E.stat(O.active).stun > 0 || E.held(O.active) || O.skip > 0) return 0
    var ao = oppAcc(O), best = 0, bestKo = 0, d = E.def(s, O.active.inst)
    var gd = P.guard && !(s.arena && s.arena.id === 'gc-sunyi') ? E.def(s, P.guard.inst) : null, ge = gd && gd.effect   // PRD-100: my own Kartu Jaga is on the table
    d.attacks.forEach(function (a, i) {
      if (a.cost > O.active.star + (ge ? 1 : 0)) return   // with a guard of mine on the table the next turn's Bintang counts: that is when it answers
      var pv = E.preview(s, i, 1 - me), sh = E.stat(P.active).shield || 0
      var hitN = Math.max(0, pv.total + 1 - sh), rk = pv.rightOk - sh
      if (ge === 'bertahan') { hitN = 0; rk = 0 } else if (ge === 'pantul' && i === 1) { hitN = 0; rk = 0 } else if (ge === 'jubah') { hitN = Math.ceil(hitN / 2); rk = Math.ceil(rk / 2) }
      var ev = ao * hitN + (1 - ao) * 1
      var cost = ev * WEIGHT.dmgToScore + (rk >= P.active.hp && ge !== 'tameng' ? ao * WEIGHT.koLoss : 0) + (rk >= P.lp ? ao * 1000 : 0)
      if (cost > best) best = cost
    })
    return best
  }

  /* ── what to do this turn ────────────────────────────────────────────── */
  function groupsOf (c, L) {
    var E = eng(), g = { atk: L.filter(function (x) { return x.type === 'attack' }), sup: L.filter(function (x) { return x.type === 'playSup' }), mon: L.filter(function (x) { return x.type === 'playMon' }) }
    g.by = function (eff) { return g.sup.filter(function (x) { return E.def(c.v, x.card).effect === eff })[0] }
    g.fin = L.filter(function (x) { return x.type === 'finale' })[0]
    g.end = L.filter(function (x) { return x.type === 'endTurn' })[0]
    return g
  }
  function shieldOf (c) { return c.op ? (eng().stat(c.op).shield || 0) : 0 }
  function atkDmg (c, x) { return Math.max(0, eng().preview(c.v, x.attack).rightOk - shieldOf(c)) }
  function atkEV (c, x) { var pv = eng().preview(c.v, x.attack); return c.a * (pv.total + 1) + (1 - c.a) * pv.glance }
  // an attack that ends the duel or the jagoan right now (the answer right, at the middle speed)
  function finishing (c, g) {
    return g.atk.filter(function (x) { var d = atkDmg(c, x); return c.op && (d >= c.op.hp || d >= c.O.lp) }).sort(function (x, y) { return atkDmg(c, y) - atkDmg(c, x) })[0]
  }
  // Jurus Pamungkas: the legacy expected-value rule (a hit that is at least the best attack's, or no attack at all)
  function finaleWanted (c, g) {
    var E = eng(), R = E.RULES, a = c.a
    if (!g.fin) return false
    var finEV = R.FIN_EACH * (R.FIN_Q * a - R.FIN_Q * a * a * a) + R.FIN_ALL * a * a * a, atk = -1
    g.atk.forEach(function (x) { atk = Math.max(atk, atkEV(c, x)) })
    return finEV >= atk
  }
  // does playing this support card (or swapping in this jagoan) keep our jagoan above the coming hit?
  function saves (c, x) {
    var E = eng(), my = c.my, thr = c.thr, hp = my.hp
    if (x.type === 'playMon') { return monHp(c, x.card) > thr }
    var a = E.def(c.v, x.card)
    switch (a.effect) {
      case 'heal': return hp + a.value > thr && hp < thr + a.value + 1
      case 'cure': return hp + a.value > thr
      case 'stone': return hp + E.RULES.EVO_HP > thr
      case 'shield': return hp > thr - a.value
      case 'stun': case 'skip': case 'seal': case 'sleep': return true
      case 'down': return hp > thr - a.value
      case 'swapIn': return ownHand(c.P).some(function (m) { return E.def(c.v, m).cat === 'mon' && monHp(c, m) > thr })
      default: return false
    }
  }
  // ordered wishes: the first that is legal is what the greedy level plays; Sulit searches around the first few
  function wanted (c, L) {
    var E = eng(), v = c.v, P = c.P, O = c.O, my = c.my, op = c.op, g = groupsOf(c, L), out = [], R = E.RULES
    var push = function (cmd, why) { if (cmd) out.push({ cmd: cmd, why: why }) }
    // PRD-100: read the Kartu Jaga on the table (public) and do not walk into it. Sedang reads Dinding Pantul; Sulit reads every guard.
    var og = O.guard && !(v.arena && v.arena.id === 'gc-sunyi') ? E.def(v, O.guard.inst) : null, oe = og ? og.effect : null
    if (oe === 'pantul') g.atk = g.atk.filter(function (x) { return x.attack !== 1 })
    if (oe === 'bertahan' && c.top) g.atk = []
    if (oe === 'peluit') g.sup = g.sup.filter(function (x) { var d = E.def(v, x.card); return d.kind === 'quick' || d.kind === 'guard' || ['stone', 'seal', 'sleep', 'poison', 'mirror', 'pull', 'sabuk', 'gelang', 'taman', 'sunyi'].indexOf(d.effect) < 0 })
    if (oe === 'tumbuh') g.sup = g.sup.filter(function (x) { return E.def(v, x.card).effect !== 'stone' })
    if (oe === 'licin' && !(c.op && c.thr >= my.hp)) { g.mon = []; g.sup = g.sup.filter(function (x) { return E.def(v, x.card).effect !== 'swapIn' }) }
    var ko = finishing(c, g)
    if (!ko && finaleWanted(c, g)) push(g.fin, 'finale')
    if (ko) push(ko, 'ko')
    var thr = c.thr, hp = my.hp, frac = hp / my.maxHp
    // survive: what keeps us above the coming hit
    if (op && thr >= hp) {
      ;['stun', 'skip', 'sleep', 'seal', 'heal', 'stone', 'shield', 'cure', 'down', 'swapIn'].forEach(function (eff) {
        var x = g.by(eff); if (x && saves(c, x)) {
          if (eff === 'swapIn') { var tgt = ownHand(P).filter(function (m) { return E.def(v, m).cat === 'mon' && monHp(c, m) > thr }).sort(function (a, b) { return multOf(c, b, op.inst) - multOf(c, a, op.inst) })[0]; push({ type: 'playSup', card: x.card, target: tgt, p: x.p }, 'save') }
          else push(x, 'save')
        }
      })
      g.mon.filter(function (x) { return saves(c, x) }).sort(function (a, b) { return multOf(c, b.card, op.inst) - multOf(c, a.card, op.inst) }).slice(0, 1).forEach(function (x) { push(x, 'save') })
    }
    // type: a better matched jagoan in hand
    if (op) {
      var mine = multOf(c, my.inst, op.inst)
      if (mine <= 0.5 || (mine < 1 && frac < 0.7)) {
        var sw = g.mon.filter(function (x) { return multOf(c, x.card, op.inst) >= 1.5 && monHp(c, x.card) >= 6 })[0]
        if (sw) push(sw, 'type')
      }
    }
    // evolve now: +1 damage and +3 HP from this hit on
    push(g.by('stone'), 'stone')
    if (op) {
      var os = E.stat(op)
      if (!E.held(op) && op.star >= 1) { push(g.by('sleep'), 'sleep'); if (P.lp > 12) push(g.by('seal'), 'seal') }
      if (op.hp >= 6) push(g.by('poison'), 'poison')
      if (frac <= 0.5 && my.maxHp - hp >= 2) push(g.by('heal'), 'heal')
      if (thr >= 4) { push(g.by('stun'), 'stun'); push(g.by('shield'), 'shield'); push(g.by('down'), 'down') }
      if (frac < 0.5 || op.hp > hp) push(g.by('skip'), 'skip')
      if (op.star >= 1 && !E.stat(my).mirror) push(g.by('mirror'), 'mirror')
      if (os.stun === 0) { /* nothing */ }
    }
    // PRD-100: own Kartu Jaga, Taktik Kilat, Arena, Alat
    var sapuTo = function (t) { return g.sup.filter(function (x) { return E.def(v, x.card).effect === 'sapu' && x.target === t })[0] }
    var hasG = ownHand(P).some(function (x) { return E.def(v, x).kind === 'guard' })
    if (P.lp > 10 && og && (oe === 'pantul' || (oe === 'bertahan' && c.top) || oe === 'peluit' || oe === 'jubah')) push(sapuTo('guard'), 'sapu')
    if (P.lp > 12 && op && op.tool) push(sapuTo('tool'), 'sapu')
    if (P.lp > 12 && v.arena && v.arena.owner !== c.me && ((v.arena.id === 'gc-sunyi' && hasG) || (v.arena.id === 'gc-taman' && frac >= 0.7))) push(sapuTo('arena'), 'sapu')
    push(g.by('kejar'), 'kejar')
    if (op && !P.guard) {
      var gb = null, gbs = 0
      g.sup.forEach(function (x) { var d = E.def(v, x.card); if (d.kind !== 'guard') return; var sc = E.guardScore(v, c.me, d.effect); if (sc > gbs) { gbs = sc; gb = x } })
      push(gb, 'guard')
    }
    if (!v.arena && frac <= 0.8 && op) push(g.by('taman'), 'arena')
    if (op && O.guard && !hasG) push(g.by('sunyi'), 'arena')
    if (canAtkNow(g)) { push(g.by('sabuk'), 'tool') }
    var canAtk = g.atk.length > 0
    if (op && !(my.toolFx)) push(g.by('gelang'), 'tool')
    if (canAtk) { push(g.by('boost'), 'boost') }
    push(g.by('call'), 'call')
    if (ownHand(P).length <= 5) push(g.by('draw'), 'draw')
    push(g.by('revive'), 'revive')
    var strong = my && oe !== 'pantul' ? E.def(v, my.inst).attacks[1] : null
    if (g.by('star') && (!canAtk || (strong && my.star < strong.cost && my.star + 1 >= strong.cost))) push(g.by('star'), 'star')
    // a full hand wastes the next draw: spend the cheapest harmless card
    if (ownHand(P).length >= R.HAND_LIMIT - 1) { push(g.by('star'), 'room'); push(g.by('heal'), 'room'); push(g.by('boost'), 'room') }
    if (op && canAtk) push(g.by('typeQuiz'), 'quiz')
    // attacks, by expected damage; the strong one is waited for only when it is one star away and worth 2 more damage
    var atks = g.atk.slice().sort(function (x, y) { return atkEV(c, y) - atkEV(c, x) })
    var wait = false
    if (strong && my.star < strong.cost && my.star + 1 >= strong.cost && hp > thr && atks.length && atks[0].attack === 0 && op) {
      wait = E.preview(v, 1).total - E.preview(v, 0).total >= 2
    }
    if (wait && g.end) push(g.end, 'wait')
    atks.forEach(function (x) { push(x, 'attack') })
    push(g.end, 'end')
    return { list: out, g: g, atks: atks }
  }
  function canAtkNow (g) { return g.atk.length > 0 }
  function pickSedang (c, L) {
    var w = wanted(c, L)
    return w.list.length ? w.list[0].cmd : { type: 'endTurn', p: c.me }
  }

  /* ── Sulit: two plies with the real engine on the public view ────────── */
  var SPEEDS = [3000, 6000, 9500]   // representative answer times: fast, middle, slow
  function answerOutcomes (pr) {
    var E = eng(), lo = pr.ms[0], hi = Math.max(lo + 1, pr.ms[1]), span = hi - lo
    var pf = clamp01((E.RULES.SPEED_FAST_MS - lo) / span), po = clamp01((E.RULES.SPEED_OK_MS - lo) / span) - pf
    var out = [{ w: 1 - pr.acc, correct: false, ms: SPEEDS[1] }]
    if (pf > 0) out.push({ w: pr.acc * pf, correct: true, ms: SPEEDS[0] })
    if (po > 0) out.push({ w: pr.acc * po, correct: true, ms: SPEEDS[1] })
    if (1 - pf - po > 0) out.push({ w: pr.acc * (1 - pf - po), correct: true, ms: SPEEDS[2] })
    return out
  }
  function runPlan (c, plan) {
    var E = eng(), s = c.v, i, r
    for (i = 0; i < plan.pre.length; i++) { r = E.apply(s, plan.pre[i]); if (!r.ok) return null; s = r.state }
    var me = c.me
    if (plan.close.type === 'attack') {
      r = E.apply(s, plan.close); if (!r.ok) return null
      var st1 = r.state, tot = 0, outs = answerOutcomes(c.pr)
      for (i = 0; i < outs.length; i++) {
        var r2 = E.apply(st1, { type: 'answer', correct: outs[i].correct, ms: outs[i].ms, p: me })
        if (!r2.ok) return null
        tot += outs[i].w * (value(r2.state, me) - replyCost(r2.state, me))
      }
      return tot
    }
    if (plan.close.type === 'finale') return null
    r = E.apply(s, plan.close); if (!r.ok) return null
    return value(r.state, me) - replyCost(r.state, me)
  }
  function pickSulit (c, L, t0) {
    var w = wanted(c, L), g = w.g
    // a finishing blow or the finale is taken as the greedy level takes it
    if (w.list.length && (w.list[0].why === 'ko' || w.list[0].why === 'finale')) return w.list[0].cmd
    var pres = w.list.filter(function (x) { return x.why !== 'attack' && x.why !== 'end' && x.why !== 'wait' && x.why !== 'finale' && x.why !== 'ko' &&
      x.why !== 'quiz' && x.why !== 'call' && x.why !== 'draw' && x.why !== 'revive' })
    // static pre-moves that touch the deck are not searched (the public view has the deck as a set)
    var stat = w.list.filter(function (x) { return x.why === 'call' || x.why === 'draw' || x.why === 'revive' })
    if (stat.length && w.list.indexOf(stat[0]) < w.list.length - 1) {
      // play them first when nothing better precedes them
      if (!pres.length) return stat[0].cmd
    }
    var closers = w.atks.slice(0, 2).concat(g.end ? [g.end] : [])
    var seen = {}, pre = [[]]
    pres.slice(0, 2).forEach(function (x) { var k = JSON.stringify(x.cmd); if (!seen[k]) { seen[k] = 1; pre.push([x.cmd]) } })
    if (pres.length >= 2 && pres[0].cmd.card !== pres[1].cmd.card) pre.push([pres[0].cmd, pres[1].cmd])
    var plans = []
    // the cheap plans first (bare closers), then each prelude with the best attack, then the rest
    closers.forEach(function (cl) { plans.push({ pre: [], close: cl }) })
    pre.slice(1).forEach(function (p) { if (w.atks[0]) plans.push({ pre: p, close: w.atks[0] }); if (g.end) plans.push({ pre: p, close: g.end }) })
    plans = plans.slice(0, TOP_K)
    var best = null, bv = -Infinity
    for (var i = 0; i < plans.length; i++) {
      if (Date.now() - t0 > GUARD_MS) { pickSulit.guard = (pickSulit.guard || 0) + 1; return pickSedang(c, L) }
      var val = runPlan(c, plans[i])
      if (val !== null && val > bv + 1e-9) { bv = val; best = plans[i] }
    }
    if (!best) return pickSedang(c, L)
    return best.pre.length ? best.pre[0] : best.close
  }

  /* ── entry point ─────────────────────────────────────────────────────── */
  // returns a command, or null when the duel's own old rule should answer (a weather pick, or no jagoan on the table yet)
  function choose (st, gymLevel, diff, acc, ms) {
    var E = eng(), me = st.active, pr = profile(diff, gymLevel), t0 = Date.now()
    if (acc !== undefined) pr.acc = acc
    if (ms) pr.ms = ms
    var v = view(st, me), rnd = stream(v, me, 1)
    switch (v.phase) {
      case 'challenge': return { type: 'answer', correct: rnd() < pr.acc, ms: Math.round(pr.ms[0] + rnd() * (pr.ms[1] - pr.ms[0])), p: me }
      case 'typequiz': return { type: 'typeAnswer', correct: rnd() < pr.acc, p: me }
      case 'wake': return { type: 'wake', correct: rnd() < pr.acc, p: me }
      case 'finale': return { type: 'finAnswer', correct: rnd() < pr.acc, p: me }
      case 'weather': return null
      case 'promote': return promote(v, me)
    }
    var P = v.players[me]
    if (!P.active) return null
    var L = E.legal(v), c = mk(v, me, pr)
    c.top = diff === 'sulit'
    var cmd = diff === 'sulit' ? pickSulit(c, L, t0) : pickSedang(c, L)
    cmd.p = me
    return E.why(st, cmd) ? { type: 'endTurn', p: me } : cmd
  }
  // the jagoan to send in after a K.O.: the best type against the one on the table, then the healthiest
  function promote (v, me) {
    var E = eng(), opp = v.players[1 - me].active
    var opts = E.legal(v).filter(function (x) { return x.type === 'promote' })
    if (!opts.length) return null
    var c = { v: v, P: v.players[me] }
    var score = function (x) { return (opp ? multOf(c, x.card, opp.inst) * 10 : 0) + monHp(c, x.card) / 20 }
    return opts.slice().sort(function (a, b) { return score(b) - score(a) })[0]
  }

  W.GCAI = { profile: profile, view: view, choose: choose, DIFFS: DIFFS, TOP_K: TOP_K, GUARD_MS: GUARD_MS, guards: function () { return pickSulit.guard || 0 } }
  if (typeof module !== 'undefined' && module.exports) module.exports = W.GCAI
})()
