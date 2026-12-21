/* ============================================================================
 * gc-engine.js — window.GCEngine. Duel Kartu rules engine (Gym, PRD-81).
 *
 * Built on the Garasi Tempur engine design (gt-engine.js): same API, same guarantees.
 *   var st = GCEngine.create({ seed, p1:{name,team,tier}, p2:{name,team,tier,sig:true}, gymType })
 *   var r  = GCEngine.apply(st, cmd)   // -> { ok, state, events, reason }
 *   GCEngine.legal(st) / ai(st, level) / preview(st, attackIdx) / hash(st)
 * ONE place for every rule and number. The UI only reads state and replays events.
 * Pure and deterministic (seeded mulberry32), serialisable (card defs live IN the state).
 * Commands carry an `id`; a repeated id is ignored. An illegal command changes nothing.
 *
 * Why a sibling file and not hooks inside gt-engine.js: gt-engine is truck-shaped at 14 places
 * (fuel, parts, strongVs, 'truck'). Bending it for a second game risks Garasi Tempur; this file
 * keeps gt-engine.js byte-identical (PRD-81 law K1) and copies only the pure rule shapes.
 *
 * FAIR RULES (owner 2026-12-12, "super adil"): a hit is decided ONLY by
 *   1. the answer: right = full hit, wrong = WRONG_DMG;
 *   2. the answer's speed: right within SPEED_FAST_MS +2, within SPEED_OK_MS +1 (the 'answer' command carries ms);
 *   3. a minor element effect: strong type +1 (a weak type takes nothing away).
 * Both sides get the same HP, the same attacks, the same 4-jagoan count and the same support cards dealt in the
 * same order; who starts is a coin. No field, weather, combo, boost, signature or skip cards change a number.
 *
 * Phases: 'turn' (play cards / attack / end) · 'challenge' (attack question open) ·
 *         'typequiz' (Tebak Tipe question open) · 'weather' (Ubah Cuaca: pick one) ·
 *         'finale' (Jurus Pamungkas: FIN_Q quick questions in a row) · 'over'.
 *
 * PRD-92 Jurus Pamungkas: once per duel per side, when the side's LP is FIN_LP or less AND the other side leads by
 * FIN_GAP or more. FIN_Q questions in a row; all right = a hit of FIN_ALL, fewer = FIN_EACH per right answer.
 * No Bintang cost, a held (sideways) jagoan cannot use it, a shield absorbs it like an attack, the turn ends.
 *
 * PRD-100 Kartu Taktik baru (13 cards, no hidden trap): kinds guard | quick | arena | tool (games/data/gc-cards.js).
 *   P.guard  = null | { inst, set }  the one face-up Kartu Jaga of a side; it fires ONCE on the other side's next turn
 *                                    (springGuard) and is thrown away at the start of its owner's next turn
 *   P.quick  = Taktik Kilat played this turn (free of the 2-card limit, one per turn)
 *   st.arena = null | { id, owner, inst }  one arena for both sides
 *   active.tool / active.toolFx      a tool that sticks to the jagoan and goes to the Buangan when it leaves
 *   status.cond 'guard' (Bertahan)   the attacker cannot attack for its next turn and takes half
 *   st.resolving                     true while a guard runs: no second guard, no chain
 * ==========================================================================*/
(function () {
  'use strict'
  var W = (typeof window !== 'undefined' ? window : globalThis)
  var C = W.GCCards || (typeof require === 'function' ? require('./data/gc-cards.js') : null)
  function evoData () { return W.GCEvo || { next: {}, peak: {} } }
  // 'charizard-mega-x' -> 'Mega Charizard X', 'lapras-gmax' -> 'Gigantamax Lapras'
  function formName (slug) {
    var m = /^(.+?)-(mega|gmax)(?:-([xy]))?$/.exec(slug); if (!m) return title(slug)
    return (m[2] === 'mega' ? 'Mega ' : 'Gigantamax ') + title(m[1]) + (m[3] ? ' ' + m[3].toUpperCase() : '')
  }
  function title (slug) { return String(slug).split('-').map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1) }).join(' ') }
  // the look of stage n for a card: the next species when the chain has one, then its Mega/Gigantamax form (real art),
  // then the same card grows stronger ('power') without a new name. Every stage adds the same EVO_HP and EVO_DMG (fair).
  function formOf (d, n) {
    var E = evoData(), slug = d.slug, name = d.name, look = 'base'
    // owner 2026-12-13 "jangan evolusinya sekedar super, bentuknya nggak berubah": a stage past the end of the chain
    // keeps the species' own name and picture (look 'power'); only a real next species is an evolution
    // past the chain: the species' Mega or Gigantamax form when its picture exists (games/data/gc-forms.js), then power
    var F = W.GCForms || {}
    for (var i = 0; i < n; i++) {
      if (E.next[slug]) { slug = E.next[slug]; name = title(slug); look = 'evo' }
      else if (look !== 'mega' && look !== 'gmax' && F[slug]) { look = F[slug][1]; slug = F[slug][0]; name = formName(slug) }
      else look = 'power'
    }
    return { slug: slug, name: name, look: look }
  }
  // how many of the stages are real evolutions (a new species)
  function evoMax (d) {
    var E = evoData(), slug = d.slug, n = 0
    while (n < RULES.EVO_MAX && E.next[slug]) { slug = E.next[slug]; n++ }
    return n
  }

  var RULES = { HAND_START: 5, HAND_LIMIT: 7, STAR_MAX: 4, STAR_AUTO: 1, SUPPORT_PER_TURN: 2, LP: 44, WRONG_DMG: 1,
    SPEED_FAST_MS: 4000, SPEED_OK_MS: 8000, SPEED_FAST: 2, SPEED_OK: 1, TYPE_BONUS: 1, TYPE_WEAK: 0, TYPE_IMMUNE: 0,
    SWAP_STAR: 1, MAX_TURNS: 30, SHIELD_TURNS: 2, EVO_RIGHTS: 1, EVO_MAX: 2, EVO_HP: 3, EVO_DMG: 1,
    FIN_LP: 10, FIN_GAP: 15, FIN_Q: 3, FIN_ALL: 10, FIN_EACH: 3 }
  // the computer's answer accuracy and answer time range (ms) per level; the child's own time comes from the tap
  var LEVELS = { pemula: { acc: 0.6, ms: [5500, 10500], sup: 0.6 }, penantang: { acc: 0.7, ms: [4000, 9000], sup: 1 }, juara: { acc: 0.74, ms: [3500, 8000], sup: 1 } }
  function speedBonus (ms) {
    if (typeof ms !== 'number' || !(ms >= 0)) return RULES.SPEED_OK   // unknown time: the middle step
    return ms <= RULES.SPEED_FAST_MS ? RULES.SPEED_FAST : (ms <= RULES.SPEED_OK_MS ? RULES.SPEED_OK : 0)
  }

  /* ── rng ─────────────────────────────────────────────────────────────── */
  function rand (st) {
    var t = (st.rng = (st.rng + 0x6D2B79F5) | 0)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  function shuffle (st, a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand(st) * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t } return a }
  function clone (o) { return JSON.parse(JSON.stringify(o)) }
  function def (st, inst) { var id = st.cards[inst]; return (st.defs && st.defs[id]) || C.get(id) }
  function cat (st, inst) { var d = def(st, inst); return d ? d.cat : null }
  function typeMult (a, d) {
    if (typeof W.calcTypeMult === 'function') return W.calcTypeMult(a, d)
    return 1
  }

  /* ── setup ───────────────────────────────────────────────────────────── */
  function newStatus () { return { stun: 0, resist: 0, down: 0, downT: 0, shield: 0, shieldT: 0, cond: null, condT: 0, ail: null, ailT: 0, mirror: 0 } }
  /* PRD-92 conditions, on the card (a swap or a K.O. clears them). Two slots: one HOLD (para, seal, sleep: the card
   * stops attacking) in status.cond, one HURT (poison, burn, wet) in status.ail, so a poison never blocks a seal.
   *   para  (Lumpuh)   cannot attack its next turn                                  card turned sideways
   *   seal  (Disegel)  the same and no Bintang that turn, from Segel Rantai (paid in LP)  card turned sideways
   *   sleep (Tidur)    cannot attack: its first turn for sure, then each turn opens with a wake question (2 turns at most)
   *   poison (Racun)   -1 HP at the start of 3 own turns
   *   burn  (Terbakar) attacks -1 and -1 HP at the start of 2 own turns
   *   wet   (Basah)    the next turn's automatic Bintang does not come
   * After para, seal or sleep ends the jagoan resists those three for one turn (no lock).
   * From an attack: the STRONG attack answered right AND fast gives the attacker's type condition (below). */
  var COND_OF = { electric: 'para', steel: 'para', dragon: 'para', psychic: 'sleep', fairy: 'sleep', ghost: 'sleep',
    poison: 'poison', grass: 'poison', bug: 'poison', fire: 'burn', ground: 'burn', rock: 'burn',
    water: 'wet', ice: 'wet', flying: 'wet', fighting: 'wet', dark: 'wet', normal: 'wet' }
  var COND_T = { para: 1, seal: 1, sleep: 2, poison: 3, burn: 2, wet: 1, guard: 2 }
  var HOLD = { para: 1, seal: 1, sleep: 1, guard: 1 }            // the conditions that stop an attack (and turn the card)
  function held (tr) { var s = tr && tr.status; return !!(s && HOLD[s.cond]) }
  // can this condition land on the jagoan now? (one condition at a time; a hold is resisted for one turn after one ends)
  function condBlock (tr, c) {
    if (!tr) return 'noTarget'
    var s = tr.status
    if (HOLD[c]) { if (tr.toolFx === 'gelang') return 'ward'; if (s.cond) return 'alreadyCond'; if (s.resist > 0 || s.stun > 0) return 'resists'; return null }
    return s.ail ? 'alreadyCond' : null
  }
  function putCond (tr, c, n) { if (HOLD[c]) { tr.status.cond = c; tr.status.condT = n } else { tr.status.ail = c; tr.status.ailT = n } }
  // put condition c on player pi's active jagoan; a Cermin on it sends the condition back to the other side once
  function setCond (st, pi, c, n, ev, from) {
    var P = st.players[pi], tr = P.active
    if (condBlock(tr, c)) return false
    if (tr.status.mirror) {
      tr.status.mirror = 0
      ev.push({ t: 'mirror', p: pi, card: tr.inst, cond: c })
      var Q = st.players[1 - pi]
      if (Q.active && !condBlock(Q.active, c) && !Q.active.status.mirror) { putCond(Q.active, c, n || COND_T[c]); ev.push({ t: 'status', p: 1 - pi, card: Q.active.inst, status: c, value: n || COND_T[c], from: 'mirror' }) }
      return true
    }
    putCond(tr, c, n || COND_T[c])
    ev.push({ t: 'status', p: pi, card: tr.inst, status: c, value: n || COND_T[c], from: from || null })
    return true
  }
  function endCond (st, pi, ev, hurt) {
    var tr = st.players[pi].active; if (!tr) return
    var s = tr.status, c = hurt ? s.ail : s.cond; if (!c) return
    if (hurt) { s.ail = null; s.ailT = 0 } else { s.cond = null; s.condT = 0; s.resist = 1 }
    ev.push({ t: 'statusEnd', p: pi, card: tr.inst, status: c })
  }
  // one evolution stage now (right answer chain or Batu Evolusi): same +HP / +damage for every species
  function evolveNow (st, pi) {
    var P = st.players[pi], A = P.active
    A.evo = (A.evo || 0) + 1; A.maxHp += RULES.EVO_HP; A.hp += RULES.EVO_HP; A.form = formOf(def(st, A.inst), A.evo)
    P.evo[A.inst] = { n: A.evo, rights: A.rights || 0 }
    return { t: 'evolve', p: pi, card: A.inst, stage: A.evo, form: A.form, hp: A.hp, maxHp: A.maxHp, real: A.form.look !== 'power' }
  }
  function monState (st, inst, P) {
    var d = def(st, inst), w = (P.wounds && P.wounds[inst]) || 0
    if (w) delete P.wounds[inst]
    var ev = (P.evo && P.evo[inst]) || { n: 0, rights: 0 }, extra = ev.n * RULES.EVO_HP
    return { inst: inst, hp: Math.max(1, d.hp + extra - w), maxHp: d.hp + extra, star: 0, status: newStatus(), evo: ev.n, rights: ev.rights, form: formOf(d, ev.n) }
  }
  function create (o) {
    var gymType = o.gymType || 'normal'
    var st = { v: 1, lib: 'gc', seed: o.seed >>> 0, rng: o.seed | 0, turn: 1, active: 0, phase: 'setup', winner: null, why: null,
      gymType: gymType, weather: null, maxTurns: o.maxTurns || RULES.MAX_TURNS, cards: {}, defs: {}, players: [], seen: {},
      log: [], pending: null, next: 1, arena: null, resolving: false }
    ;[o.p1, o.p2].forEach(function (p, pi) {
      var dk = C.deck(p.team, p.tier || 1, pi, p.tactic)
      Object.keys(dk.defs).forEach(function (id) { st.defs[id] = dk.defs[id] })
      var deck = dk.ids.map(function (id) { var inst = 'c' + (st.next++); st.cards[inst] = id; return inst })
      st.players.push({ name: p.name || ('Pemain ' + (pi + 1)), deck: deck, hand: [], discard: [], active: null, lp: RULES.LP,
        skip: 0, skipImmune: false, played: 0, swapped: false, wounds: {}, combo: 0, boost: 0, poison: 0, noSwap: 0,
        sig: null, sigUsed: false, right: 0, wrong: 0, voltUsed: false, fast: 0, evo: {}, guard: null, quick: 0 })
    })
    // one shuffle of slot KINDS, used for both decks: same support card at the same position for both sides,
    // jagoan at the same positions (each side's own jagoan in its own team order)
    var order = shuffle(st, st.players[0].deck.map(function (x) { return st.cards[x] }))
    // PRD-92: two different tactic decks keep the same SLOT pattern (jagoan at the same positions for both), and each
    // side's tactic cards fill its own support slots in its own shuffled order
    var mirror = JSON.stringify(st.players[0].deck.map(function (x) { return st.cards[x] }).filter(function (id) { return id.indexOf('m:') !== 0 }).sort()) ===
      JSON.stringify(st.players[1].deck.map(function (x) { return st.cards[x] }).filter(function (id) { return id.indexOf('m:') !== 0 }).sort())
    var ev = []
    st.tactic = !mirror
    st.players.forEach(function (P, pi) {
      var mons = P.deck.filter(function (x) { return cat(st, x) === 'mon' }), pool = {}
      P.deck.forEach(function (x) { if (cat(st, x) !== 'mon') (pool[st.cards[x]] = pool[st.cards[x]] || []).push(x) })
      var mi = 0, own = mirror ? null : shuffle(st, P.deck.filter(function (x) { return cat(st, x) !== 'mon' })), si = 0
      P.deck = order.map(function (id) { return id.indexOf('m:') === 0 ? mons[mi++] : (own ? own[si++] : pool[id].shift()) })
      P.hand = P.deck.slice(0, RULES.HAND_START); P.deck = P.deck.slice(RULES.HAND_START)
      // an opening hand always holds a jagoan (same rule as gt-engine)
      var hasMon = P.hand.some(function (x) { return cat(st, x) === 'mon' })
      if (!hasMon) {
        var ti = P.deck.findIndex(function (x) { return cat(st, x) === 'mon' })
        if (ti >= 0) { var out = P.hand.pop(); P.hand.push(P.deck[ti]); P.deck[ti] = out; ev.push({ t: 'mulligan', p: pi }) }
      }
      ev.push({ t: 'deal', p: pi, n: P.hand.length })
      promote(st, pi, ev)
    })
    if (o.first === 1) st.active = 1
    else if (o.first !== 0) st.active = rand(st) < 0.5 ? 0 : 1
    ev.push({ t: 'coin', first: st.active })
    var F = st.players[st.active]
    if (F.active) { F.active.star = RULES.STAR_AUTO; ev.push({ t: 'star', p: st.active, star: F.active.star }) }
    st.phase = 'turn'
    ev.push({ t: 'turnStart', p: st.active, turn: 1 })
    st.log = ev.slice()
    return st
  }

  /* ── field, weather, numbers ─────────────────────────────────────────── */
  var PLAIN = { plus: [], minus: [], rule: '' }
  function fieldDef (st) { return PLAIN }          // fair rules: the gym's field is scenery only
  function fieldMod (st, type) {
    var f = fieldDef(st)
    if (f.plus && f.plus.indexOf(type) >= 0) return RULES.FIELD
    if (f.minus && f.minus.indexOf(type) >= 0) return -RULES.FIELD
    return 0
  }
  function baseField (st) { return PLAIN }   // the gym's own extra rules (heal/shield/quiz/volt) ignore weather
  function stat (tr) { return (tr && tr.status) || newStatus() }

  function preview (st, idx, forPlayer) {
    var pi = forPlayer === undefined ? st.active : forPlayer
    var P = st.players[pi], O = st.players[1 - pi], tr = P.active
    if (!tr) return null
    var d = def(st, tr.inst), atk = d.attacks[idx]
    if (!atk) return null
    var tgt = O.active ? def(st, O.active.inst) : null
    var m = tgt ? typeMult(d.type, tgt.type) : 1
    var tb = tr.toolFx === 'sabuk' ? 1 : 0
    var out = { tool: tb, base: atk.dmg + (tr.evo || 0) * RULES.EVO_DMG + tb, evo: (tr.evo || 0) * RULES.EVO_DMG, cost: atk.cost, star: tr.star, mult: m,
      type: m >= 1.5 ? RULES.TYPE_BONUS : 0, weak: m <= 0.5 ? RULES.TYPE_IMMUNE : (m < 1 ? RULES.TYPE_WEAK : 0),
      field: 0, boost: P.boost, combo: 0, down: 0, burn: stat(tr).ail === 'burn' ? 1 : 0 }
    out.total = Math.max(1, out.base + out.type - out.weak + out.boost - out.burn)   // right answer, slow
    out.glance = RULES.WRONG_DMG                                          // wrong answer
    out.right = out.total + RULES.SPEED_FAST                              // right answer, fast (best case)
    out.rightOk = out.total + RULES.SPEED_OK
    out.superEff = out.type > 0; out.notEff = m < 1
    return out
  }

  /* ── legality ────────────────────────────────────────────────────────── */
  // Jurus Pamungkas: why the active side cannot use it now (null = it can)
  function finaleWhy (st) {
    if (st.phase !== 'turn') return 'answerFirst'
    var P = st.players[st.active], O = st.players[1 - st.active]
    if (P.finUsed) return 'finUsed'
    if (!P.active) return 'noMon'
    if (!O.active) return 'noTarget'
    if (P.lp > RULES.FIN_LP || O.lp - P.lp < RULES.FIN_GAP) return 'finNotYet'
    var hc = stat(P.active).cond
    if (stat(P.active).stun > 0) return 'stunned'
    if (hc === 'para') return 'paralyzed'
    if (hc === 'seal') return 'sealed'
    if (hc === 'sleep') return 'asleep'
    if (hc === 'guard') return 'guarded'
    return null
  }
  function check (st, cmd) {
    if (st.phase === 'over') return 'gameOver'
    var P = st.players[st.active], O = st.players[1 - st.active]
    if (cmd.p !== undefined && cmd.p !== st.active) return 'notYourTurn'
    if (st.phase === 'challenge') return cmd.type === 'answer' ? null : 'answerFirst'
    if (st.phase === 'typequiz') return cmd.type === 'typeAnswer' ? null : 'answerFirst'
    if (st.phase === 'weather') return (cmd.type === 'pickWeather' && C.WEATHER[cmd.kind]) ? null : 'pickWeatherFirst'
    if (st.phase === 'wake') return cmd.type === 'wake' ? null : 'answerFirst'
    if (st.phase === 'finale') return cmd.type === 'finAnswer' ? null : 'answerFirst'
    if (st.phase === 'promote') return (cmd.type === 'promote' && P.hand.indexOf(cmd.card) >= 0 && cat(st, cmd.card) === 'mon') ? null : 'chooseFirst'
    if (cmd.type === 'answer' || cmd.type === 'typeAnswer' || cmd.type === 'pickWeather' || cmd.type === 'promote' || cmd.type === 'wake' || cmd.type === 'finAnswer') return 'noQuestion'
    var inHand = cmd.card && P.hand.indexOf(cmd.card) >= 0
    switch (cmd.type) {
      case 'finale': return finaleWhy(st)
      case 'playMon':
        if (!inHand || cat(st, cmd.card) !== 'mon') return 'notAMon'
        if (!P.active) return null
        if (P.swapped) return 'swapOnce'
        if (P.noSwap > 0) return 'noSwap'
        if (P.active.star < RULES.SWAP_STAR) return 'swapStar'
        return null
      case 'playSup': {
        if (!inHand || cat(st, cmd.card) !== 'sup') return 'notASupport'
        if (!P.active) return 'noMon'
        var a = def(st, cmd.card), os = stat(O.active), ms = stat(P.active)
        // PRD-100: a Taktik Kilat is free of the 2-card limit but only one per turn
        if (a.kind === 'quick') { if ((P.quick || 0) >= 1) return 'quickLimit' } else if (P.played >= RULES.SUPPORT_PER_TURN) return 'supportLimit'
        if (a.kind === 'guard') { if (P.guard) return 'guardFull'; if (silenced(st)) return 'sunyi' }
        if (a.kind === 'arena' && st.arena && st.arena.id === a.id) return 'arenaOn'
        if (a.kind === 'tool' && P.active.tool) return 'hasTool'
        if (a.effect === 'sapu') { if (P.lp <= a.value) return 'lowLP'; var tg = sapuTargets(st, st.active); if (!tg.length || (cmd.target && tg.indexOf(cmd.target) < 0)) return 'noTarget' }
        if (a.effect === 'kejar') { if (O.lp - P.lp < 8) return 'notBehind'; if (P.active.hp >= P.active.maxHp && P.active.star >= RULES.STAR_MAX) return 'fullHP' }
        if (a.effect === 'heal' && P.active.hp >= P.active.maxHp) return 'fullHP'
        if (a.effect === 'shield' && ms.shield > 0) return 'alreadyShield'
        if (a.effect === 'boost' && P.boost > 0) return 'alreadyBoosted'
        if (a.effect === 'skip' && (O.skip > 0 || O.skipImmune)) return 'justSkipped'
        if ((a.effect === 'stun' || a.effect === 'down') && !O.active) return 'noTarget'
        if (a.effect === 'stun' && (os.stun > 0 || os.resist > 0)) return 'alreadyStunned'
        if (a.effect === 'down' && os.down > 0) return 'alreadyDown'
        if (a.effect === 'star' && P.active.star >= RULES.STAR_MAX) return 'starFull'
        if (a.effect === 'weather' && st.weather && st.weather.owner === st.active) return 'weatherOn'
        if (a.effect === 'revive' && !P.discard.some(function (x) { return cat(st, x) === 'mon' })) return 'noKO'
        if (a.effect === 'revive' && P.hand.length >= RULES.HAND_LIMIT) return 'handFull'
        if (a.effect === 'draw' && (P.hand.length >= RULES.HAND_LIMIT - 1 || (!P.deck.length && !P.discard.some(function (x) { return cat(st, x) === 'sup' && x !== cmd.card })))) return 'handFull'
        if (a.effect === 'stone') {
          if ((P.active.evo || 0) >= RULES.EVO_MAX) return 'evoMax'
          if (P.active.star < a.value) return 'needStar'
          if (held(P.active)) return 'held'
        }
        if (a.effect === 'seal') { if (P.lp <= a.value) return 'lowLP'; var sb = condBlock(O.active, 'seal'); if (sb) return sb }
        if (a.effect === 'sleep' || a.effect === 'poison') { var cb = condBlock(O.active, a.effect); if (cb) return cb }
        if (a.effect === 'cure' && !ms.cond && !ms.ail && P.active.hp >= P.active.maxHp) return 'nothingToCure'
        if (a.effect === 'mirror' && ms.mirror) return 'alreadyMirror'
        if (a.effect === 'pull' && (!O.active || !O.hand.some(function (x) { return cat(st, x) === 'mon' }))) return 'noTarget'
        if (a.effect === 'call' && (P.hand.length >= RULES.HAND_LIMIT || !P.deck.some(function (x) { return cat(st, x) === 'mon' }))) return 'noMonInDeck'
        if (a.effect === 'swapIn') {
          if (P.noSwap > 0) return 'noSwap'
          if (!P.hand.some(function (x) { return cat(st, x) === 'mon' })) return 'noMonInHand'
          if (cmd.target && (P.hand.indexOf(cmd.target) < 0 || cat(st, cmd.target) !== 'mon')) return 'badTarget'
        }
        return null
      }
      case 'attack': {
        if (!P.active) return 'noMon'
        if (!O.active) return 'noTarget'
        var atk = def(st, P.active.inst).attacks[cmd.attack]
        if (!atk) return 'noSuchAttack'
        if (stat(P.active).stun > 0) return 'stunned'
        var hc = stat(P.active).cond
        if (hc === 'para') return 'paralyzed'
        if (hc === 'seal') return 'sealed'
        if (hc === 'sleep') return 'asleep'
        if (hc === 'guard') return 'guarded'
        if (P.active.star < atk.cost) return 'needStar'
        return null
      }
      case 'endTurn': return null
    }
    return 'unknownCommand'
  }

  /* ── PRD-100: guard zone, arena, tools ───────────────────────────────── */
  function silenced (st) { return !!(st.arena && st.arena.id === 'gc-sunyi') }
  // what a Sapu Bersih of side pi can sweep: the other side's guard, the arena, the other side's tool
  function sapuTargets (st, pi) {
    var O = st.players[1 - pi], out = []
    if (O.guard) out.push('guard')
    if (st.arena) out.push('arena')
    if (O.active && O.active.tool) out.push('tool')
    return out
  }
  // the Kartu Jaga of side gi, when it answers trigger trig now (nothing while another guard runs or the arena is silent)
  function guardReady (st, gi, trig) {
    var G = st.players[gi].guard
    if (!G || st.resolving || silenced(st)) return null
    var d = def(st, G.inst)
    if (!d || d.trig !== trig) return null
    if (d.effect === 'peluit' && st.players[gi].lp <= 2) return null
    return d
  }
  // PRD-100 §4.3 hint: the rival's face-up Kartu Jaga that would answer attack idx of the side to move (declare: any attack;
  // hitStrong: the strong one; hit: a hit worth halving; lethal: a hit that takes the last HP), else null. Uses only what
  // both players already see; the real trigger still decides in resolve (a wrong answer, a shield, Bertahan)
  function guardHint (st, idx) {
    var gi = 1 - st.active, O = st.players[gi], d = O.guard && !silenced(st) ? def(st, O.guard.inst) : null
    if (!d || !O.active || (d.effect === 'peluit' && O.lp <= 2)) return null
    var pv = preview(st, idx), dmg = pv ? pv.right : 0
    if (!pv) return null
    if (d.trig === 'declare') return d
    if (d.trig === 'hitStrong') return idx === 1 ? d : null
    if (d.trig === 'hit') return dmg >= 2 ? d : null
    if (d.trig === 'lethal') return dmg >= O.active.hp ? d : null
    return null
  }
  // fire it: ONCE, no chain. fn(d) runs the effect while st.resolving is true. Returns null when nothing fired.
  function springGuard (st, gi, trig, ev, fn) {
    var d = guardReady(st, gi, trig); if (!d) return null
    var P = st.players[gi], G = P.guard
    st.resolving = true; P.guard = null; P.discard.push(G.inst)
    ev.push({ t: 'guardFire', p: gi, card: G.inst, trig: trig, effect: d.effect })
    var r = fn ? fn(d) : true
    st.resolving = false
    return { r: r }
  }
  function dropTool (st, pi, ev, why) {
    var P = st.players[pi], tr = P.active
    if (!tr || !tr.tool) return
    P.discard.push(tr.tool); ev.push({ t: 'toolLost', p: pi, card: tr.tool, why: why }); tr.tool = null; tr.toolFx = null
  }
  // a jagoan came in on purpose (swap, Ayo Ganti, Jaring Tarik): the guard of guardOwner may hurt it (Lubang Licin)
  function enterGuard (st, guardOwner, victim, ev) {
    springGuard(st, guardOwner, 'enter', ev, function (d) { hurt(st, victim, d.value, ev, 'licin') })
  }
  function stanceHalf (tr, dmg) { return tr && tr.status && tr.status.cond === 'guard' ? Math.ceil(dmg / 2) : dmg }

  /* ── transitions ─────────────────────────────────────────────────────── */
  function draw1 (st, P, pi, ev) {
    if (!P.deck.length) {
      if (!P.discard.length) { ev.push({ t: 'drawEmpty', p: pi }); return null }
      P.deck = shuffle(st, P.discard.filter(function (x) { return cat(st, x) === 'sup' })); P.discard = P.discard.filter(function (x) { return cat(st, x) !== 'sup' })
      ev.push({ t: 'reshuffle', p: pi, n: P.deck.length })
      if (!P.deck.length) { ev.push({ t: 'drawEmpty', p: pi }); return null }
    }
    var c = P.deck.shift(); P.hand.push(c)
    ev.push({ t: 'draw', p: pi, card: c })
    return c
  }
  function promote (st, pi, ev) {
    var P = st.players[pi]
    if (P.active) return true
    var hi = P.hand.findIndex(function (x) { return cat(st, x) === 'mon' })
    var src = 'hand', inst
    if (hi >= 0) { inst = P.hand.splice(hi, 1)[0] } else {
      var di = P.deck.findIndex(function (x) { return cat(st, x) === 'mon' })
      if (di < 0) return false
      inst = P.deck.splice(di, 1)[0]; src = 'deck'
    }
    P.active = monState(st, inst, P)
    ev.push({ t: 'promote', p: pi, card: inst, from: src })
    return true
  }
  function finish (st, ev, winner, why) {
    st.phase = 'over'; st.winner = winner; st.why = why
    ev.push({ t: winner === null ? 'draw' : 'win', p: winner, why: why })
  }
  function wound (P, t) { if (t.hp < t.maxHp) P.wounds[t.inst] = t.maxHp - t.hp }
  function hurt (st, pi, n, ev, why) {   // damage that is not an attack (poison, sand): HP and LP, never below 1 HP
    var P = st.players[pi]
    if (!P.active || n <= 0) return
    var take = Math.min(n, P.active.hp - 1)
    if (take <= 0) return
    P.active.hp -= take; P.lp = Math.max(0, P.lp - take)
    ev.push({ t: 'chip', p: pi, card: P.active.inst, amount: take, why: why, hp: P.active.hp, lp: P.lp })
    // PRD-99 (G8 of PRD-100): LP 0 from poison, burn or sand ends the duel too (it used to play on at LP 0)
    if (P.lp <= 0 && st.phase !== 'over') finish(st, ev, 1 - pi, 'lp')
  }
  function applySig (st, pi, ev) {
    var P = st.players[pi], O = st.players[1 - pi], s = C.get(P.sig)
    P.sigUsed = true
    if (!s) return
    ev.push({ t: 'signature', p: pi, card: s.id, name: s.name, text: s.text })
    s.ops.forEach(function (op) {
      var k = op[0], v = op[1]
      if (k === 'oppStar' && O.active) { O.active.star = Math.max(0, O.active.star + v); ev.push({ t: 'star', p: 1 - pi, star: O.active.star }) }
      if (k === 'star' && P.active) { P.active.star = Math.min(RULES.STAR_MAX, P.active.star + v); ev.push({ t: 'star', p: pi, star: P.active.star }) }
      if (k === 'boost') { P.boost += v; ev.push({ t: 'status', p: pi, status: 'boost', value: v }) }
      if (k === 'heal' && P.active) { var h0 = P.active.hp; P.active.hp = Math.min(P.active.maxHp, P.active.hp + v); var hl = P.active.hp - h0; P.lp = Math.min(RULES.LP, P.lp + hl); ev.push({ t: 'heal', p: pi, amount: hl, hp: P.active.hp, lp: P.lp }) }
      if (k === 'shield' && P.active) { var S = P.active.status; S.shield = Math.max(S.shield, v); S.shieldT = RULES.SHIELD_TURNS; ev.push({ t: 'status', p: pi, card: P.active.inst, status: 'shield', value: S.shield }) }
      if (k === 'stun' && O.active) setCond(st, 1 - pi, 'para', 1, ev, 'sig')
      if (k === 'down' && O.active) { O.active.status.down = Math.max(O.active.status.down, v); O.active.status.downT = 1; ev.push({ t: 'status', p: 1 - pi, card: O.active.inst, status: 'down', value: O.active.status.down }) }
      if (k === 'skip' && !O.skip && !O.skipImmune) { O.skip = 1; ev.push({ t: 'status', p: 1 - pi, status: 'skip' }) }
      if (k === 'poison' && O.active) setCond(st, 1 - pi, 'poison', v, ev, 'sig')
      if (k === 'noSwap') { O.noSwap = v; ev.push({ t: 'status', p: 1 - pi, status: 'noSwap', value: v }) }
      if (k === 'discard') {
        var sups = O.hand.filter(function (x) { return cat(st, x) === 'sup' })
        if (sups.length) { var c = sups[Math.floor(rand(st) * sups.length)]; O.hand.splice(O.hand.indexOf(c), 1); O.discard.push(c); ev.push({ t: 'discard', p: 1 - pi, card: c, forced: true }) }
      }
      if (k === 'cleanse' && P.active) { var Q = P.active.status; Q.stun = 0; Q.down = 0; Q.downT = 0; P.poison = 0; Q.cond = null; Q.condT = 0; Q.ail = null; Q.ailT = 0; ev.push({ t: 'statusEnd', p: pi, status: 'all' }) }
    })
  }
  function tickStatus (st, pi, ev) {
    var P = st.players[pi], tr = P.active
    if (P.noSwap > 0) P.noSwap--
    if (!tr) return
    var S = tr.status
    if (S.stun > 0) { S.stun--; if (!S.stun) { S.resist = 1; ev.push({ t: 'statusEnd', p: pi, card: tr.inst, status: 'stun' }) } } else if (S.resist > 0) S.resist--
    if (S.downT > 0) { S.downT--; if (!S.downT) { S.down = 0; ev.push({ t: 'statusEnd', p: pi, card: tr.inst, status: 'down' }) } }
    if (S.shieldT > 0) { S.shieldT--; if (!S.shieldT) { S.shield = 0; ev.push({ t: 'statusEnd', p: pi, card: tr.inst, status: 'shield' }) } }
    if (HOLD[S.cond]) { S.condT--; if (S.condT <= 0) endCond(st, pi, ev) }
  }

  function startTurn (st, ev) {
    st.active = 1 - st.active
    if (st.active === 0) st.turn++
    var pi = st.active, P = st.players[pi]
    P.swapped = false; P.played = 0; P.voltUsed = false; P.quick = 0
    ev.push({ t: 'turnStart', p: pi, turn: st.turn })
    // PRD-100: the Kartu Jaga a side set last turn is thrown away now (it fires once, or it runs out)
    if (P.guard) { var gg = P.guard; P.guard = null; P.discard.push(gg.inst); ev.push({ t: 'guardEnd', p: pi, card: gg.inst, why: 'expire' }) }
    if (st.turn > st.maxTurns) {
      var a = st.players[0], b = st.players[1]
      if (a.lp !== b.lp) return finish(st, ev, a.lp > b.lp ? 0 : 1, 'turnLimit')
      var ha = a.active ? a.active.hp : 0, hb = b.active ? b.active.hp : 0
      return finish(st, ev, ha === hb ? null : (ha > hb ? 0 : 1), 'turnLimit')
    }
    // owner 2026-12-13 "saat KO pemain bisa memilih Pokemon mana yang dikeluarkan": with two or more jagoan in hand the
    // turn waits for the player's pick (phase 'promote'); one jagoan, or only the deck, comes in by itself as before
    if (!P.active) {
      var opts = P.hand.filter(function (x) { return cat(st, x) === 'mon' })
      if (opts.length >= 2) { st.phase = 'promote'; ev.push({ t: 'choose', p: pi, options: opts.slice() }); return }
      if (!promote(st, pi, ev)) return finish(st, ev, 1 - pi, 'noMonsLeft')
    }
    turnBody(st, ev)
  }
  function turnBody (st, ev) {
    var pi = st.active, P = st.players[pi]
    if (P.hand.length < RULES.HAND_LIMIT) draw1(st, P, pi, ev); else ev.push({ t: 'drawSkip', p: pi })
    // PRD-100 Taman Pemulih: each side's hurt jagoan mends 1 HP at the start of its own turn (LP rises with it, like Ramuan)
    if (st.arena && st.arena.id === 'gc-taman' && P.active.hp < P.active.maxHp) { P.active.hp++; P.lp = Math.min(RULES.LP, P.lp + 1); ev.push({ t: 'heal', p: pi, amount: 1, hp: P.active.hp, lp: P.lp, why: 'taman' }) }
    var CS = P.active.status
    if (CS.ail === 'wet') { ev.push({ t: 'starLost', p: pi, why: 'wet' }); endCond(st, pi, ev, true) }
    else if (CS.cond === 'seal') ev.push({ t: 'starLost', p: pi, why: 'seal' })   // the chains hold the Bintang too
    else if (P.active.star < RULES.STAR_MAX) { P.active.star++; ev.push({ t: 'star', p: pi, star: P.active.star }) }
    if (P.poison > 0) { P.poison--; hurt(st, pi, 1, ev, 'poison') }   // a v66.0 saved duel (poison on the player)
    if (CS.ail === 'poison' || CS.ail === 'burn') { hurt(st, pi, 1, ev, CS.ail); CS.ailT--; if (CS.ailT <= 0) endCond(st, pi, ev, true) }
    if (st.phase === 'over') return
    if (st.weather && st.weather.kind === 'sand') {
      var ty = def(st, P.active.inst).type
      if (C.WEATHER.sand.plus.indexOf(ty) < 0) hurt(st, pi, C.WEATHER.sand.chip, ev, 'sand')
    }
    if (st.phase === 'over') return

    if (P.skip > 0) {
      P.skip--; P.skipImmune = true
      ev.push({ t: 'skipTurn', p: pi })
      return endTurn(st, ev)
    }
    P.skipImmune = false
    // asleep: the turn opens with a wake question (right = awake now and may attack)
    // the first turn asleep is lost for sure (no question yet), so Lagu Tidur always costs the other side one attack
    if (P.active && P.active.status.cond === 'sleep') {
      if (P.active.status.condT < COND_T.sleep) { st.phase = 'wake'; ev.push({ t: 'wakeQ', p: pi, card: P.active.inst }) } else ev.push({ t: 'asleep', p: pi, card: P.active.inst })
    }
  }
  function endTurn (st, ev) {
    var pi = st.active, P = st.players[pi]
    P.boost = 0
    tickStatus(st, pi, ev)
    if (st.weather && st.weather.owner === pi) {
      st.weather.t--
      if (st.weather.t <= 0) { ev.push({ t: 'weatherEnd', kind: st.weather.kind }); st.weather = null }
    }
    ev.push({ t: 'turnEnd', p: pi })
    startTurn(st, ev)
  }

  function resolveAttack (st, correct, ms, ev) {
    var pi = st.active, P = st.players[pi], O = st.players[1 - pi], pend = st.pending, gi = 1 - pi
    var pv = preview(st, pend.attack), atk = def(st, P.active.inst).attacks[pend.attack]
    var finisher = false, sp = correct ? speedBonus(ms) : 0
    var dmg = correct ? pv.total + sp : pv.glance
    pv.speed = sp; pv.ms = typeof ms === 'number' ? Math.round(ms) : null
    st.pending = null; st.phase = 'turn'   // before any guard runs: a guard that ends the duel (LP 0) must not be undone below
    P.active.star -= atk.cost
    if (correct) { P.right++; if (sp === RULES.SPEED_FAST) P.fast = (P.fast || 0) + 1 } else P.wrong++
    P.boost = 0
    var gev = []   // guard events: they play AFTER the attack event (the projectile first, then the wall)
    var evolved = null
    if (correct) {
      var A = P.active; A.rights = (A.rights || 0) + 1
      if ((A.evo || 0) < RULES.EVO_MAX && A.rights >= RULES.EVO_RIGHTS * ((A.evo || 0) + 1)) {
        // PRD-100 Jerat Tumbuh: the evolution does not happen, and this right answer does not count towards it
        if (!springGuard(st, gi, 'evolve', gev, function () { A.rights--; return true })) evolved = evolveNow(st, pi)
      }
      P.evo[A.inst] = { n: A.evo || 0, rights: A.rights }
    }
    var AS = P.active.status; AS.down = 0; AS.downT = 0
    var DS = O.active.status, absorbed = 0, reflected = 0, raw = dmg
    // PRD-100 Dinding Pantul (a right STRONG attack): the defender takes nothing and the shield stays; the attacker takes half
    if (correct && pend.attack === 1 && springGuard(st, gi, 'hitStrong', gev, function () { reflected = Math.min(5, Math.ceil(dmg / 2)); dmg = 0; return true })) { /* reflected */ }
    // PRD-100 Jubah Redam (any hit worth halving): the first hit of the next turn is halved, before the shield
    else if (dmg >= 2) springGuard(st, gi, 'hit', gev, function () { dmg = Math.ceil(dmg / 2); return true })
    dmg = stanceHalf(O.active, dmg)   // PRD-100 Bertahan: a jagoan in the guard stance takes half
    if (DS.shield > 0 && dmg > 0) {
      var cap = DS.shield + (baseField(st).shield || 0)
      absorbed = Math.min(cap, dmg); dmg -= absorbed; DS.shield = 0; DS.shieldT = 0
    }
    // PRD-100 Tameng Terakhir: a blow that would take the last HP leaves 1 (LP falls only by what HP was lost)
    if (dmg > 0 && dmg >= O.active.hp) springGuard(st, gi, 'lethal', gev, function () { dmg = O.active.hp - 1; return true })
    var before = O.active.hp
    O.active.hp = Math.max(0, O.active.hp - dmg)
    O.lp = Math.max(0, O.lp - dmg)
    ev.push({ t: 'attack', p: pi, card: P.active.inst, attack: pend.attack, name: atk.name, correct: !!correct, glancing: !correct,
      finisher: finisher && !!correct, breakdown: pv, dmg: dmg, absorbed: absorbed, hpBefore: before, hpAfter: O.active.hp,
      target: O.active.inst, lp: O.lp, combo: P.combo, star: P.active.star, reflected: reflected || undefined, raw: raw })
    if (reflected) { ev.push({ t: 'reflect', p: pi, amount: reflected }); hurt(st, pi, reflected, gev, 'reflect') }
    gev.forEach(function (e) { ev.push(e) })
    if (evolved) ev.push(evolved)
    if (st.phase === 'over') return
    if (correct && sp === RULES.SPEED_FAST && pend.attack === 1 && O.active.hp > 0 && !reflected) {
      var cond = COND_OF[def(st, P.active.inst).type] || 'wet'
      if (!condBlock(O.active, cond)) setCond(st, 1 - pi, cond, 0, ev, 'attack')
    }
    afterHit(st, pi, ev)
  }
  // after a hit (attack or Jurus Pamungkas): K.O., the K.O. card, the win, the next turn
  function afterHit (st, pi, ev) {
    var P = st.players[pi], O = st.players[1 - pi]
    if (st.phase === 'over') return
    if (O.active.hp === 0) {
      var ko = O.active.inst
      dropTool(st, 1 - pi, ev, 'ko')
      O.discard.push(ko); O.active = null; delete O.evo[ko]   // a fainted jagoan comes back (Bangkit) in its first form
      ev.push({ t: 'ko', p: 1 - pi, card: ko, byP: pi, lp: O.lp })
      if (O.lp > 0 && P.hand.length < RULES.HAND_LIMIT - 1) { var bonus = draw1(st, P, pi, ev); if (bonus) ev.push({ t: 'koReward', p: pi, card: bonus }) }
    }
    if (O.lp <= 0) return finish(st, ev, pi, 'lp')
    if (P.lp <= 0) return finish(st, ev, 1 - pi, 'lp')   // PRD-100 G8: LP 0 from a reflected hit or poison ends the duel too
    endTurn(st, ev)
  }
  function finaleAnswer (st, correct, ev) {
    var pi = st.active, P = st.players[pi], O = st.players[1 - pi], F = st.pending
    F.n++; F.marks.push(!!correct); if (correct) { F.right++; P.right++ } else P.wrong++
    ev.push({ t: 'finQ', p: pi, n: F.n, of: RULES.FIN_Q, correct: !!correct, right: F.right })
    if (F.n < RULES.FIN_Q) return
    st.pending = null; st.phase = 'turn'
    var dmg = F.right === RULES.FIN_Q ? RULES.FIN_ALL : F.right * RULES.FIN_EACH, raw = dmg
    dmg = stanceHalf(O.active, dmg)
    var DS = O.active.status, absorbed = 0
    if (DS.shield > 0 && dmg > 0) { absorbed = Math.min(DS.shield, dmg); dmg -= absorbed; DS.shield = 0; DS.shieldT = 0 }
    var before = O.active.hp
    O.active.hp = Math.max(0, O.active.hp - dmg)
    O.lp = Math.max(0, O.lp - dmg)
    ev.push({ t: 'attack', p: pi, card: P.active.inst, attack: -1, name: 'Jurus Pamungkas', correct: F.right > 0, glancing: F.right === 0,
      finisher: true, finale: true, right: F.right, raw: raw, breakdown: { superEff: false, speed: F.right === RULES.FIN_Q ? 2 : 0 },
      dmg: dmg, absorbed: absorbed, hpBefore: before, hpAfter: O.active.hp, target: O.active.inst, lp: O.lp, combo: P.combo, star: P.active.star })
    afterHit(st, pi, ev)
  }

  function exec (st, cmd, ev) {
    var pi = st.active, P = st.players[pi], O = st.players[1 - pi]
    switch (cmd.type) {
      case 'playMon': {
        P.hand.splice(P.hand.indexOf(cmd.card), 1)
        var nm = monState(st, cmd.card, P)
        if (!P.active) { P.active = nm; ev.push({ t: 'playMon', p: pi, card: cmd.card }); return }
        var old = P.active
        dropTool(st, pi, ev, 'swap')
        wound(P, old); P.deck.push(old.inst)
        nm.star = Math.max(0, old.star - RULES.SWAP_STAR); P.active = nm; P.swapped = true
        ev.push({ t: 'playMon', p: pi, card: cmd.card, swap: old.inst, star: nm.star })
        enterGuard(st, 1 - pi, pi, ev); return
      }
      case 'playSup': {
        var a = def(st, cmd.card), kd = a.kind || null, inZone = kd === 'guard' || kd === 'arena' || kd === 'tool'
        P.hand.splice(P.hand.indexOf(cmd.card), 1)
        if (!inZone) P.discard.push(cmd.card)   // a guard, an arena and a tool stay on the table until they end
        if (kd === 'quick') P.quick = (P.quick || 0) + 1; else P.played++
        ev.push({ t: 'support', p: pi, card: cmd.card, effect: a.effect, value: a.value, kind: kd })
        // PRD-100 Peluit Larangan: the other side pays 2 LP and a tactic, arena or tool card does nothing
        if (!kd || kd === 'arena' || kd === 'tool') {
          var pw = springGuard(st, 1 - pi, 'tactic', ev, function (d) {
            var G = st.players[1 - pi]; G.lp -= d.value; ev.push({ t: 'pay', p: 1 - pi, amount: d.value, lp: G.lp })
            if (inZone) P.discard.push(cmd.card)
            ev.push({ t: 'cancel', p: pi, card: cmd.card, moved: inZone }); return true
          })
          if (pw) return
        }
        if (kd === 'guard') { P.guard = { inst: cmd.card, set: st.turn }; ev.push({ t: 'guardSet', p: pi, card: cmd.card, effect: a.effect }); return }
        if (kd === 'arena') {
          if (st.arena) { st.players[st.arena.owner].discard.push(st.arena.inst); ev.push({ t: 'arenaEnd', p: st.arena.owner, card: st.arena.inst, id: st.arena.id, why: 'replace' }) }
          st.arena = { id: a.id, owner: pi, inst: cmd.card }; ev.push({ t: 'arena', p: pi, id: a.id, card: cmd.card, effect: a.effect })
          if (a.effect === 'sunyi') st.players.forEach(function (Q, qi) { if (Q.guard) { var gq = Q.guard; Q.guard = null; Q.discard.push(gq.inst); ev.push({ t: 'guardEnd', p: qi, card: gq.inst, why: 'sunyi' }) } })
          return
        }
        if (kd === 'tool') { P.active.tool = cmd.card; P.active.toolFx = a.effect; ev.push({ t: 'toolOn', p: pi, card: cmd.card, effect: a.effect }); return }
        if (a.effect === 'sapu') {
          P.lp -= a.value; ev.push({ t: 'pay', p: pi, amount: a.value, lp: P.lp })
          var tgs = sapuTargets(st, pi), tg = cmd.target && tgs.indexOf(cmd.target) >= 0 ? cmd.target : tgs[0]
          ev.push({ t: 'sweep', p: pi, target: tg })
          if (tg === 'guard') { var gs = O.guard; O.guard = null; O.discard.push(gs.inst); ev.push({ t: 'guardEnd', p: 1 - pi, card: gs.inst, why: 'swept' }) }
          if (tg === 'arena') { st.players[st.arena.owner].discard.push(st.arena.inst); ev.push({ t: 'arenaEnd', p: st.arena.owner, card: st.arena.inst, id: st.arena.id, why: 'swept' }); st.arena = null }
          if (tg === 'tool') dropTool(st, 1 - pi, ev, 'swept')
          return
        }
        if (a.effect === 'kejar') {
          var k0 = P.active.hp; P.active.hp = Math.min(P.active.maxHp, P.active.hp + a.value); var kl = P.active.hp - k0; P.lp = Math.min(RULES.LP, P.lp + kl)
          if (kl) ev.push({ t: 'heal', p: pi, amount: kl, hp: P.active.hp, lp: P.lp })
          P.active.star = Math.min(RULES.STAR_MAX, P.active.star + 1); ev.push({ t: 'star', p: pi, star: P.active.star }); return
        }
        var S = P.active.status
        if (a.effect === 'heal') { var v = a.value + (baseField(st).heal || 0); var h0 = P.active.hp; P.active.hp = Math.min(P.active.maxHp, P.active.hp + v); var hl = P.active.hp - h0; P.lp = Math.min(RULES.LP, P.lp + hl); ev.push({ t: 'heal', p: pi, amount: hl, hp: P.active.hp, lp: P.lp }) }
        if (a.effect === 'shield') { S.shield = a.value; S.shieldT = RULES.SHIELD_TURNS; ev.push({ t: 'status', p: pi, card: P.active.inst, status: 'shield', value: a.value }) }
        if (a.effect === 'boost') { P.boost += a.value; ev.push({ t: 'status', p: pi, status: 'boost', value: a.value }) }
        if (a.effect === 'skip') { O.skip = 1; ev.push({ t: 'status', p: 1 - pi, status: 'skip' }) }
        if (a.effect === 'stun') { O.active.status.stun = 1; ev.push({ t: 'status', p: 1 - pi, card: O.active.inst, status: 'stun' }) }
        if (a.effect === 'down') { O.active.status.down = a.value; O.active.status.downT = 1; ev.push({ t: 'status', p: 1 - pi, card: O.active.inst, status: 'down', value: a.value }) }
        if (a.effect === 'star') { P.active.star = Math.min(RULES.STAR_MAX, P.active.star + a.value); ev.push({ t: 'star', p: pi, star: P.active.star }) }
        if (a.effect === 'swapIn') {
          var tc = cmd.target && P.hand.indexOf(cmd.target) >= 0 ? cmd.target : P.hand.filter(function (x) { return cat(st, x) === 'mon' })[0]
          P.hand.splice(P.hand.indexOf(tc), 1)
          var oldT = P.active, nt = monState(st, tc, P)
          dropTool(st, pi, ev, 'swap')
          wound(P, oldT); P.hand.push(oldT.inst); nt.star = oldT.star; P.active = nt
          ev.push({ t: 'playMon', p: pi, card: tc, swap: oldT.inst, free: true, star: nt.star })
          enterGuard(st, 1 - pi, pi, ev)
        }
        if (a.effect === 'revive') {
          var ki = -1; for (var q = P.discard.length - 1; q >= 0; q--) if (cat(st, P.discard[q]) === 'mon') { ki = q; break }
          var back = P.discard.splice(ki, 1)[0], md = def(st, back)
          P.wounds[back] = Math.floor(md.hp / 2); P.hand.push(back)
          ev.push({ t: 'revive', p: pi, card: back, hp: md.hp - P.wounds[back] })
        }
        if (a.effect === 'stone') { P.active.star -= a.value; ev.push({ t: 'star', p: pi, star: P.active.star })
          // PRD-100 Jerat Tumbuh: the stone is spent and the Bintang paid, but the jagoan does not evolve
          if (!springGuard(st, 1 - pi, 'evolve', ev, function () { return true })) ev.push(Object.assign(evolveNow(st, pi), { stone: true })) }
        if (a.effect === 'seal') { P.lp -= a.value; ev.push({ t: 'pay', p: pi, amount: a.value, lp: P.lp }); setCond(st, 1 - pi, 'seal', 1, ev, 'card') }
        if (a.effect === 'sleep') setCond(st, 1 - pi, 'sleep', a.value, ev, 'card')
        if (a.effect === 'poison') setCond(st, 1 - pi, 'poison', a.value, ev, 'card')
        if (a.effect === 'cure') { if (S.cond || S.ail) { S.cond = null; S.condT = 0; S.ail = null; S.ailT = 0; ev.push({ t: 'statusEnd', p: pi, card: P.active.inst, status: 'all' }) } S.stun = 0; S.down = 0; S.downT = 0
          var c0 = P.active.hp; P.active.hp = Math.min(P.active.maxHp, P.active.hp + a.value); var cl = P.active.hp - c0; P.lp = Math.min(RULES.LP, P.lp + cl); if (cl) ev.push({ t: 'heal', p: pi, amount: cl, hp: P.active.hp, lp: P.lp }) }
        if (a.effect === 'mirror') { S.mirror = 1; ev.push({ t: 'status', p: pi, card: P.active.inst, status: 'mirror' }) }
        if (a.effect === 'pull') {
          var pc = O.hand.filter(function (x) { return cat(st, x) === 'mon' })[0], oo = O.active
          // like a card game's evolution cards, the pulled jagoan goes back to its first form
          dropTool(st, 1 - pi, ev, 'pull')
          O.hand.splice(O.hand.indexOf(pc), 1); wound(O, oo); O.hand.push(oo.inst); if (O.evo[oo.inst]) O.evo[oo.inst] = { n: 0, rights: 0 }
          var pn = monState(st, pc, O); pn.star = oo.star; O.active = pn
          ev.push({ t: 'playMon', p: 1 - pi, card: pc, swap: oo.inst, pulled: true, star: pn.star })
          enterGuard(st, pi, 1 - pi, ev)
        }
        if (a.effect === 'call') { var ci = P.deck.findIndex(function (x) { return cat(st, x) === 'mon' }); var cc = P.deck.splice(ci, 1)[0]; P.hand.push(cc); ev.push({ t: 'draw', p: pi, card: cc, called: true })
          if (P.hand.length < RULES.HAND_LIMIT) draw1(st, P, pi, ev) }
        if (a.effect === 'draw') { for (var dn = 0; dn < a.value && P.hand.length < RULES.HAND_LIMIT; dn++) draw1(st, P, pi, ev) }
        if (a.effect === 'weather') { st.phase = 'weather'; st.pending = { card: cmd.card, turns: a.value }; ev.push({ t: 'weatherPick', p: pi }) }
        if (a.effect === 'typeQuiz') { st.phase = 'typequiz'; st.pending = { card: cmd.card, value: a.value + (baseField(st).quiz || 0) }; ev.push({ t: 'typeQuiz', p: pi }) }
        return
      }
      case 'promote':
        P.hand.splice(P.hand.indexOf(cmd.card), 1)
        P.active = monState(st, cmd.card, P); st.phase = 'turn'
        ev.push({ t: 'promote', p: pi, card: cmd.card, from: 'hand', chosen: true })
        return turnBody(st, ev)
      case 'pickWeather':
        st.weather = { kind: cmd.kind, t: st.pending.turns, owner: pi }
        st.pending = null; st.phase = 'turn'
        ev.push({ t: 'weather', p: pi, kind: cmd.kind, turns: st.weather.t }); return
      case 'typeAnswer': {
        var val = st.pending.value
        st.pending = null; st.phase = 'turn'
        if (cmd.correct) { P.boost += val; P.right++ } else P.wrong++
        ev.push({ t: 'typeAnswer', p: pi, correct: !!cmd.correct, value: cmd.correct ? val : 0 }); return
      }
      case 'attack': {
        // PRD-100 Sikap Bertahan: the attack is cancelled before the question (the Bintang is paid), and the attacker stands guard
        var atk0 = def(st, P.active.inst).attacks[cmd.attack]
        if (springGuard(st, 1 - pi, 'declare', ev, function () {
          P.active.star -= atk0.cost; ev.push({ t: 'star', p: pi, star: P.active.star })
          ev.push({ t: 'attackCancel', p: pi, attack: cmd.attack, name: atk0.name, by: 1 - pi })
          setCond(st, pi, 'guard', COND_T.guard, ev, 'guard'); return true
        })) return endTurn(st, ev)
        st.pending = { attack: cmd.attack }; st.phase = 'challenge'
        ev.push({ t: 'challenge', p: pi, attack: cmd.attack, preview: preview(st, cmd.attack) }); return
      }
      case 'answer': return resolveAttack(st, !!cmd.correct, cmd.ms, ev)
      case 'finale':
        P.finUsed = true; st.phase = 'finale'; st.pending = { finale: true, n: 0, right: 0, marks: [] }
        ev.push({ t: 'finale', p: pi, card: P.active.inst, of: RULES.FIN_Q }); return
      case 'finAnswer': return finaleAnswer(st, !!cmd.correct, ev)
      case 'wake':
        st.phase = 'turn'
        ev.push({ t: 'wake', p: pi, correct: !!cmd.correct })
        if (cmd.correct) { endCond(st, pi, ev); P.right++ } else P.wrong++
        return
      case 'endTurn': return endTurn(st, ev)
    }
  }

  function apply (state, cmd) {
    if (!cmd || !cmd.type) return { ok: false, state: state, events: [], reason: 'badCommand' }
    if (cmd.id && state.seen[cmd.id]) return { ok: true, state: state, events: [], duplicate: true }
    var why = check(state, cmd)
    if (why) return { ok: false, state: state, events: [], reason: why }
    var st = clone(state), ev = []
    if (cmd.id) st.seen[cmd.id] = 1
    exec(st, cmd, ev)
    st.log = st.log.concat(ev)
    if (st.log.length > 400) st.log = st.log.slice(-400)
    return { ok: true, state: st, events: ev }
  }

  function legal (st) {
    var out = [], P = st.players[st.active], p = st.active
    var tryCmd = function (c) { c.p = p; if (!check(st, c)) out.push(c) }
    if (st.phase === 'over') return out
    if (st.phase === 'challenge') return [{ type: 'answer', correct: true, ms: 3000, p: p }, { type: 'answer', correct: false, ms: 3000, p: p }]
    if (st.phase === 'typequiz') return [{ type: 'typeAnswer', correct: true, p: p }, { type: 'typeAnswer', correct: false, p: p }]
    if (st.phase === 'wake') return [{ type: 'wake', correct: true, p: p }, { type: 'wake', correct: false, p: p }]
    if (st.phase === 'finale') return [{ type: 'finAnswer', correct: true, p: p }, { type: 'finAnswer', correct: false, p: p }]
    if (st.phase === 'weather') return Object.keys(C.WEATHER).map(function (k) { return { type: 'pickWeather', kind: k, p: p } })
    if (st.phase === 'promote') return P.hand.filter(function (c) { return cat(st, c) === 'mon' }).map(function (c) { return { type: 'promote', card: c, p: p } })
    P.hand.forEach(function (c) {
      tryCmd({ type: 'playMon', card: c })
      var cd = def(st, c)
      if (cd && cd.effect === 'sapu') sapuTargets(st, p).forEach(function (t) { tryCmd({ type: 'playSup', card: c, target: t }) })
      else tryCmd({ type: 'playSup', card: c })
    })
    if (P.active) def(st, P.active.inst).attacks.forEach(function (_, i) { tryCmd({ type: 'attack', attack: i }) })
    tryCmd({ type: 'finale' })
    tryCmd({ type: 'endTurn' })
    return out
  }

  /* ── AI (also the "child" policy in the simulation, with its own accuracy) ── */
  function bestWeather (st, pi) {
    var P = st.players[pi], O = st.players[1 - pi], my = def(st, P.active.inst).type, op = O.active ? def(st, O.active.inst).type : null
    var best = 'rain', bs = -9
    Object.keys(C.WEATHER).forEach(function (k) {
      var w = C.WEATHER[k], s = (w.plus.indexOf(my) >= 0 ? 2 : 0) - (w.minus.indexOf(my) >= 0 ? 2 : 0) - (op && w.plus.indexOf(op) >= 0 ? 1 : 0) + (op && w.minus.indexOf(op) >= 0 ? 1 : 0)
      if (s > bs) { bs = s; best = k }
    })
    return best
  }
  function strongVs (st, inst, oppInst) { return oppInst ? typeMult(def(st, inst).type, def(st, oppInst).type) : 1 }
  // PRD-100: how much a Kartu Jaga is worth to side pi right now, from what is on the table (public numbers only; 0 = do not set it)
  function guardScore (st, pi, eff) {
    var P = st.players[pi], O = st.players[1 - pi], my = P.active, op = O.active
    if (!my || !op) return 0
    var frac = my.hp / my.maxHp, nextStar = op.star + 1
    var canAtk = !(stat(op).stun > 0) && !held(op) && !(O.skip > 0), canStrong = canAtk && nextStar >= 2
    switch (eff) {
      case 'pantul': return canStrong ? 3 : 0
      case 'bertahan': return canAtk ? (frac < 0.5 ? 4 : 2.5) : 0
      case 'jubah': return canAtk ? 3 : 0
      case 'tumbuh': return (op.evo || 0) < RULES.EVO_MAX ? 2.5 : 0
      case 'peluit': return P.lp > 6 ? 1.5 : 0
      case 'tameng': return canAtk && frac < 0.6 ? 3.5 : 0
      case 'licin': return 1
    }
    return 0
  }
  function aiSupport (st, level, L, easy) {
    var P = st.players[st.active], O = st.players[1 - st.active], p = st.active, top = level === 'juara'
    var cands = L.filter(function (c) { return c.type === 'playSup' })
    if (!cands.length || !P.active) return null
    var by = function (e) { return cands.filter(function (c) { return def(st, c.card).effect === e })[0] }
    var roll = function () { return rand(st) < LEVELS[level].sup }
    var frac = P.active.hp / P.active.maxHp, best = 0
    if (O.active) def(st, O.active.inst).attacks.forEach(function (a) { best = Math.max(best, a.dmg) })
    var canAtk = L.some(function (c) { return c.type === 'attack' })
    var c
    var mc = stat(P.active).cond || stat(P.active).ail
    if ((c = by('cure')) && (stat(P.active).cond || stat(P.active).ail === 'poison' || stat(P.active).ail === 'burn')) return c
    if ((c = by('heal')) && frac <= (top ? 0.55 : 0.4)) return c
    if ((c = by('stone')) && (canAtk || P.active.star >= 2) && roll()) return c
    if ((c = by('call')) && roll()) return c
    // a seal is worth it when the other jagoan will have its strong attack next turn (1 Bintang now + 1 at its turn)
    if ((c = by('seal')) && O.active && P.lp > 10 && O.active.star >= 1 && roll()) return c
    if ((c = by('sleep')) && O.active && O.active.star >= 1 && roll()) return c
    if ((c = by('poison')) && O.active && O.active.hp >= 6 && roll()) return c
    if ((c = by('mirror')) && O.active && roll()) return c
    if ((c = by('pull')) && O.active && (O.active.star >= 2 || (O.active.evo || 0) > 0 || !easy && held(O.active) === false && O.active.hp <= 6) && roll()) return c   // PRD-99 Mudah: never pull a nearly beaten jagoan (the foe sends a fresh one)
    if ((c = by('draw')) && roll()) return c
    if ((c = by('revive')) && roll()) return c
    if ((c = by('star')) && !canAtk && roll()) return c
    if ((c = by('swapIn')) && O.active) {
      // PRD-92: every level swaps a held (sideways) or badly hurt jagoan out; juara also swaps for a better type
      var mine = strongVs(st, P.active.inst, O.active.inst), monsH = P.hand.filter(function (x) { return cat(st, x) === 'mon' })
      var tt = top ? monsH.filter(function (x) { return strongVs(st, x, O.active.inst) > mine })[0] : null
      if (!tt && (held(P.active) || frac <= 0.3 || stat(P.active).ail === 'poison' || stat(P.active).ail === 'burn')) tt = monsH[0]
      if (tt) return { type: 'playSup', card: c.card, target: tt, p: p }
    }
    if ((c = by('shield')) && O.active && best >= 5 && frac < 0.9 && roll()) return c
    if ((c = by('stun')) && O.active && best >= 5 && roll()) return c
    if ((c = by('skip')) && O.active && (frac < 0.5 || O.active.hp > P.active.hp) && roll()) return c
    if ((c = by('down')) && O.active && best >= 4 && roll()) return c
    if ((c = by('typeQuiz')) && canAtk && roll()) return c
    if ((c = by('boost')) && canAtk && roll()) return c
    if ((c = by('weather')) && O.active && roll()) {
      var w = C.WEATHER[bestWeather(st, p)], my = def(st, P.active.inst).type
      if (w.plus.indexOf(my) >= 0 && fieldMod(st, my) <= 0) return c
    }
    // PRD-100 Kartu Taktik baru (the old policy plays them too, so a deck of them is not dead weight; it does not read the other side's guard)
    var gb = null, gbs = 0
    cands.forEach(function (x) { var d = def(st, x.card); if (d.kind !== 'guard' || !O.active) return; var sc = guardScore(st, p, d.effect); if (sc > gbs) { gbs = sc; gb = x } })
    if (gb && !P.guard && roll()) return gb
    var sw = cands.filter(function (x) { return def(st, x.card).effect === 'sapu' })
    if (sw.length && P.lp > 10 && roll()) { var pref = ['guard', 'tool', 'arena']; sw.sort(function (a, b) { return pref.indexOf(a.target) - pref.indexOf(b.target) }); if (sw[0].target !== 'arena' || (st.arena && st.arena.owner !== p)) return sw[0] }
    if ((c = by('kejar')) && roll()) return c
    if ((c = by('taman')) && !st.arena && frac <= 0.8 && roll()) return c
    if ((c = by('sunyi')) && O.guard && roll()) return c
    if ((c = by('sabuk')) && canAtk && roll()) return c
    if ((c = by('gelang')) && !P.active.toolFx && roll()) return c
    return null
  }
  // acc / ms override the level (the simulation's child uses them); ms = [lo, hi] answer time
  // PRD-99 diff: 'sedang' and 'sulit' go to GCAI (gc-ai.js, decided on a public view); 'mudah' is this policy with two safety fixes;
  // no diff = exactly the policy before PRD-99 (the child in the simulation, the coach, a saved duel from before)
  function ai (st, level, acc, ms, diff) {
    level = LEVELS[level] ? level : 'pemula'
    if ((diff === 'sedang' || diff === 'sulit') && W.GCAI) { var hc = W.GCAI.choose(st, level, diff, acc, ms); if (hc) return hc }
    var easy = diff === 'mudah'
    var P = st.players[st.active], O = st.players[1 - st.active], L = legal(st), p = st.active
    var a = acc === undefined ? LEVELS[level].acc : acc, R = ms || LEVELS[level].ms
    if (st.phase === 'challenge') { var ok = rand(st) < a; return { type: 'answer', correct: ok, ms: Math.round(R[0] + rand(st) * (R[1] - R[0])), p: p } }
    if (st.phase === 'typequiz') return { type: 'typeAnswer', correct: rand(st) < a, p: p }
    if (st.phase === 'wake') return { type: 'wake', correct: rand(st) < a, p: p }
    if (st.phase === 'finale') return { type: 'finAnswer', correct: rand(st) < a, p: p }
    if (st.phase === 'weather') return { type: 'pickWeather', kind: bestWeather(st, p), p: p }
    if (st.phase === 'promote') return L[0]   // the first jagoan in hand: the same one the old automatic rule sent in
    var pick = function (t, f) { return L.filter(function (c) { return c.type === t && (!f || f(c)) })[0] }
    if (!P.active) return pick('playMon') || { type: 'endTurn', p: p }
    var sup = aiSupport(st, level, L, easy); if (sup) return sup
    // Jurus Pamungkas (the same rule for every level and for the child): take it when its expected hit at this accuracy
    // is at least the best attack's now, or when no attack is possible; it stays open for a later turn otherwise.
    // Expected hit: all FIN_Q right (a^3) = FIN_ALL, otherwise FIN_EACH per right answer -> FIN_EACH*(3a - 3a^3) + FIN_ALL*a^3
    var fin = pick('finale')
    if (fin) {
      var finEV = RULES.FIN_EACH * (RULES.FIN_Q * a - RULES.FIN_Q * a * a * a) + RULES.FIN_ALL * a * a * a, atkEV = -1
      L.forEach(function (c) {
        if (c.type !== 'attack') return
        var pv = preview(st, c.attack)
        if (O.active && pv.rightOk >= O.active.hp) atkEV = 99   // a plain attack K.O.s now
        atkEV = Math.max(atkEV, a * pv.rightOk + (1 - a) * pv.glance)
      })
      if (finEV >= atkEV) return fin
    }
    if (level === 'juara' && O.active && strongVs(st, P.active.inst, O.active.inst) < 1) {
      var sw = pick('playMon', function (c) { return strongVs(st, c.card, O.active.inst) > 1 })
      if (sw) return sw
    }
    var atks = L.filter(function (c) { return c.type === 'attack' })
    if (atks.length) {
      atks.sort(function (x, y) { return preview(st, y.attack).total - preview(st, x.attack).total })
      // wait for the strong attack when it is one star away and nothing threatens a KO (not for 'pemula')
      var strong = def(st, P.active.inst).attacks[1]
      // PRD-99 Mudah: a plain K.O. is checked before the wait for the strong attack
      if (easy && O.active) { var ko0 = atks.filter(function (c) { return preview(st, c.attack).rightOk >= O.active.hp })[0]; if (ko0) return ko0 }
      if (level !== 'pemula' && atks[0].attack === 0 && strong && P.active.star + 1 >= strong.cost && P.active.hp > 4 && rand(st) < 0.5) return { type: 'endTurn', p: p }
      if (O.active) { var ko = atks.filter(function (c) { return preview(st, c.attack).rightOk >= O.active.hp })[0]; if (ko) return ko }
      return atks[0]
    }
    return { type: 'endTurn', p: p }
  }

  // PRD-99 B: how big the effect of an attack is. It follows the RESULT of the attack (a miss, a hit, a big hit, a K.O.),
  // never who attacked or how long the answer took (the computer's answer time is a simulated number)
  var HEAVY = 5
  function vfxTier (ev) {
    if (!ev) return 'hit'
    if (ev.glancing) return 'miss'
    if (ev.hpAfter === 0) return 'ko'
    var b = ev.breakdown || {}
    return (b.superEff || b.speed === 2 || ev.dmg >= HEAVY) ? 'big' : 'hit'
  }
  W.GCEngine = { guardScore: guardScore, sapuTargets: sapuTargets, vfxTier: vfxTier, VFX_HEAVY: HEAVY, finaleWhy: finaleWhy, COND_OF: COND_OF, COND_T: COND_T, held: held, RULES: RULES, LEVELS: LEVELS, speedBonus: speedBonus, formOf: formOf, evoMax: evoMax, why: check, stat: stat, create: create, apply: apply, legal: legal, ai: ai,
    preview: preview, guardHint: guardHint, def: def, fieldDef: fieldDef, fieldMod: fieldMod,
    hash: function (st) { var s = JSON.stringify([st.players, st.turn, st.active, st.phase, st.winner, st.rng, st.weather, st.arena || null]); var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return (h >>> 0).toString(16) } }
  if (typeof module !== 'undefined' && module.exports) module.exports = W.GCEngine
})()
