// Gate: PRD-100 Duel Kartu, 13 new tactic cards (Kartu Jaga zone of ONE face-up card, Taktik Kilat, Arena, Alat).
//   node tools/qa-prd100-kartu-taktik.mjs                            # engine + AI laws (Node, vm; workers for the AI rates)
//   QA_BASE=http://127.0.0.1:8780 node tools/qa-prd100-kartu-taktik.mjs   # + the browser laws (real taps, 3 sizes, screenshots)
//   ROOT=<dir of another checkout> ...                               # the same laws against another tree (the red lines)
//   SEEDS=1000 (AI rate seeds per level)   SHOTS=<dir> (screenshots)
// Laws
//   C1  the 13 cards exist with kind/points; a deck holds <= 3 guards, 2 arenas, 2 tools; old decks and the Jaga deck stay valid
//   Z1  the guard zone holds ONE card (second one refused 'guardFull'), face up (its id resolves to a card), set on own turn,
//       never fires on its owner's own turn, fires ONCE, is thrown away at the start of its owner's next turn
//   Z2  no chain: while a guard runs st.resolving is true and no second guard fires; no new phase
//   K1  Dinding Pantul   right STRONG attack: defender takes 0, shield stays, attacker takes ceil(dmg/2) capped 5, HP floor 1
//   K2  Sikap Bertahan   attack cancelled before the question, Bintang paid, turn ends, attacker cannot attack for exactly its
//                        next turn and takes half (rounded up); the turn after it can attack again
//   K3  Jubah Redam      the first hit of the next turn is 50 % (rounded up) before the shield; ONE opponent turn, then gone
//   K4  Jerat Tumbuh     no evolution from the right answer (rights -1) and none from Batu Evolusi (stone + Bintang spent)
//   K5  Peluit Larangan  the owner pays 2 LP, the tactic/arena/tool card is cancelled into the Buangan; refused at LP <= 2; Kilat is not
//   K6  Tameng Terakhir  a blow that would take the last HP leaves 1; LP falls by the HP lost only; Pamungkas is not answered
//   K7  Lubang Licin     a chosen swap costs the jagoan 3 HP (floor 1, LP too); coming in after a K.O. does not
//   K8  Sapu Bersih      Kilat: pays 2 LP, sweeps a guard / the arena / a tool; refused with no target or LP <= 2; free of the 2-card limit, one per turn
//   K9  Kejar Poin       only when 8+ LP behind: +3 HP and Bintang +1 (Kilat)
//   K10 Taman Pemulih    each side's hurt jagoan mends 1 HP at its own turn start; one arena for both sides (new replaces old)
//   K11 Gelanggang Sunyi guards cannot be set or fire; the ones on the table are thrown away
//   K12 Sabuk Tekad      every attack +1 (preview too); gone with the jagoan (swap, K.O.)
//   K13 Gelang Penangkal the jagoan resists para/seal/sleep/guard; Segel is refused BEFORE paying LP
//   G8  LP 0 from a reflected hit ends the duel with the right winner
//   S1  safety: random legal decks holding the new cards, 3 levels: every duel ends, no illegal AI command, hand <= 7, Bintang 0-4
//   A1  the computer at Sedang and Sulit PLAYS every new card (rate > 0 over >= 1,000 seeds per level, random legal decks)
//   A2  no peeking: its decision is unchanged when every card it cannot see is swapped (a leaking copy IS caught)
//   A3  it respects the cards on the table: with a Dinding Pantul against it, it never opens with the strong attack
import { readFileSync, mkdirSync } from 'node:fs'
import { fork } from 'node:child_process'
import path from 'node:path'
import vm from 'node:vm'

const HERE = path.dirname(new URL(import.meta.url).pathname)
const ROOT = process.env.ROOT || path.resolve(HERE, '..')
const SEEDS = +(process.env.SEEDS || 1000)
const BROWSER = !!process.env.QA_BASE
const WORKER = process.argv[2] === '--worker'
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok ' + m) } else { fail++; console.log('  FAIL ' + m) } }
const law = (name, fn) => { if (WORKER) return; try { fn() } catch (e) { fail++; console.log('  FAIL ' + name + ': ' + String(e && e.message || e).split('\n')[0]) } }

const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2B55}\u{1F000}-\u{1F2FF}]/u
const NEW = ['gc-pantul', 'gc-bertahan', 'gc-jubah', 'gc-tumbuh', 'gc-peluit', 'gc-tameng', 'gc-licin', 'gc-sapu', 'gc-kejar', 'gc-taman', 'gc-sunyi', 'gc-sabuk', 'gc-gelang']
const KIND = { 'gc-pantul': 'guard', 'gc-bertahan': 'guard', 'gc-jubah': 'guard', 'gc-tumbuh': 'guard', 'gc-peluit': 'guard', 'gc-tameng': 'guard', 'gc-licin': 'guard', 'gc-sapu': 'quick', 'gc-kejar': 'quick', 'gc-taman': 'arena', 'gc-sunyi': 'arena', 'gc-sabuk': 'tool', 'gc-gelang': 'tool' }

function makeCtx (aiTransform) {
  const ctx = { console, Math, JSON, Object, Array, String, Number, Date }
  ctx.window = ctx; ctx.globalThis = ctx
  vm.createContext(ctx)
  const load = (f, tf) => { let src; try { src = readFileSync(path.join(ROOT, f), 'utf8') } catch (e) { return false } vm.runInContext(tf ? tf(src) : src, ctx, { filename: f }); return true }
  ;['games/data/poke-type-chart.js', 'games/data/gc-cards.js', 'games/data/gc-evo.js', 'games/data/gc-forms.js', 'games/gc-engine.js'].forEach(f => load(f))
  ctx.__hasAI = load('games/gc-ai.js', aiTransform)
  return ctx
}

// ── helpers on hand-made states ─────────────────────────────────────────
function kit (ctx) {
  const E = ctx.GCEngine, C = ctx.GCCards
  const mono = t => Array.from({ length: 6 }, (_, i) => ({ slug: t + i, name: t + i, type: t }))
  const P = k => C.PRESET[k].ids.slice()
  const clone = o => JSON.parse(JSON.stringify(o))
  const ap = (st, cmd) => { const r = E.apply(st, Object.assign({ p: st.active }, cmd)); if (!r.ok) throw new Error('illegal ' + r.reason + ' ' + JSON.stringify(cmd)); return r }
  const no = (st, cmd) => { const r = E.apply(st, Object.assign({ p: st.active }, cmd)); return r.ok ? null : r.reason }
  // P0 on turn, both actives, 4 Bintang, hands emptied of tactic cards (so a test controls what is in play)
  const fresh = () => {
    const st = E.create({ seed: 7, first: 0, p1: { team: mono('normal'), tactic: P('seimbang') }, p2: { team: mono('normal'), tactic: P('seimbang') } })
    st.players.forEach(p => { p.hand = p.hand.filter(x => E.def(st, x).cat === 'mon'); if (p.active) p.active.star = 4 })
    return st
  }
  const give = (st, pi, id) => { const inst = 'cz' + (st.next++); st.cards[inst] = id; st.players[pi].hand.push(inst); return inst }
  const play = (st, pi, id, extra) => { const inst = give(st, pi, id); return ap(st, Object.assign({ type: 'playSup', card: inst }, extra || {})) }
  const evs = (r, t) => r.events.filter(e => e.t === t)
  // a jagoan card in the hand of pi (taken from the deck when the hand holds none)
  const monInHand = (st, pi) => { const P = st.players[pi]; let m = P.hand.filter(x => E.def(st, x).cat === 'mon')[0]; if (!m) { m = P.deck.filter(x => E.def(st, x).cat === 'mon')[0]; P.deck.splice(P.deck.indexOf(m), 1); P.hand.push(m) } return m }
  // P1 sets guard `id` on its own turn (P0 ends its turn, P1 plays, P1 ends): P0 is on turn again with P1's guard face up
  const withGuard = (st0, id) => {
    let st = ap(st0, { type: 'endTurn' }).state
    st.players[1].active.star = 4
    st = play(st, 1, id).state
    st = ap(st, { type: 'endTurn' }).state
    st.players[0].active.star = 4; st.players[0].hand = st.players[0].hand.filter(x => E.def(st, x).cat === 'mon')
    return st
  }
  const strong = (st, ms = 9000) => { let r = ap(st, { type: 'attack', attack: 1 }); const a = ap(r.state, { type: 'answer', correct: true, ms }); return { events: r.events.concat(a.events), state: a.state } }
  const small = (st, ms = 9000) => { let r = ap(st, { type: 'attack', attack: 0 }); const a = ap(r.state, { type: 'answer', correct: true, ms }); return { events: r.events.concat(a.events), state: a.state } }
  return { E, C, mono, P, clone, ap, no, fresh, give, play, evs, withGuard, strong, small, monInHand }
}

if (!WORKER) console.log('PRD-100 Kartu Taktik: engine laws (ROOT ' + ROOT + ')')
const ctx0 = makeCtx(), K = kit(ctx0), { E, C } = K

// ── R1 the pictures of the 13 cards (hand-made SVG in games/data/gc-art.js) ──
law('R1', () => {
  let src = null; try { src = readFileSync(path.join(ROOT, 'games/data/gc-art.js'), 'utf8') } catch (e) {}
  if (!src) { ok(false, 'R1 games/data/gc-art.js exists'); return }
  const c = { module: {}, console }; c.window = c; c.globalThis = c; vm.createContext(c); vm.runInContext(src, c)
  const A = c.GCArt || {}
  const ids = NEW.map(x => x.slice(3)), svg = A.svg || {}
  const shapes = k => (String(svg[k]).match(/<(path|rect|circle|ellipse|line|polygon|polyline)\b/g) || []).length
  const hue = h => { const r = parseInt(h.slice(1, 3), 16) / 255, g = parseInt(h.slice(3, 5), 16) / 255, b = parseInt(h.slice(5, 7), 16) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn
    if (!d) return -1; let x = mx === r ? ((g - b) / d) % 6 : (mx === g ? (b - r) / d + 2 : (r - g) / d + 4); x *= 60; return x < 0 ? x + 360 : x }
  const badHue = k => (String(svg[k]).match(/#[0-9a-fA-F]{6}\b/g) || []).filter(h => { const x = hue(h), mx = Math.max(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), mn = Math.min(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))); return x >= 235 && x <= 300 && mx - mn > 20 })
  ok(ids.every(k => typeof svg[k] === 'string' && A.color && A.color[k] && A.ribbon && A.ribbon[k] && A.fx && A.fx[k]), 'R1 every new card has a picture, a colour, a ribbon word and a light of its own')
  ok(ids.every(k => shapes(k) >= 6), 'R1 every picture has at least 6 shapes (' + ids.map(k => k + ' ' + shapes(k)).join(', ') + ')')
  ok(ids.every(k => !/<(text|image|foreignObject)\b/.test(svg[k]) && !EMOJI_RE.test(svg[k]) && Buffer.byteLength(svg[k]) <= 4096), 'R1 no <text>, <image> or emoji in a picture, each at most 4 KB (' + ids.map(k => Buffer.byteLength(svg[k])).join(', ') + ')')
  ok(ids.every(k => badHue(k).length === 0) && ids.every(k => hue(A.color[k]) < 235 || hue(A.color[k]) > 300), 'R1 no violet or navy hue (235-300) in any picture or card colour' + ids.filter(k => badHue(k).length).map(k => ' ' + k + ' ' + badHue(k)).join(''))
  ok(new Set(ids.map(k => svg[k])).size === 13, 'R1 the 13 pictures are all different')
})

// ── C1 cards, kinds, deck limits ────────────────────────────────────────
law('C1', () => {
  const have = NEW.filter(id => C.get(id))
  ok(have.length === 13, `C1 the 13 new cards exist (${have.length} of 13)`)
  ok(NEW.every(id => C.get(id) && C.get(id).kind === KIND[id] && C.PTS[id] > 0 && C.get(id).cat === 'sup' && C.get(id).text.length <= 70), 'C1 each has its kind, points, cat sup and a text of <= 70 characters')
  const base = C.PRESET.seimbang.ids.slice(0, 6)
  ok(C.deckCheck(['gc-pantul', 'gc-bertahan', 'gc-jubah', 'gc-tumbuh', 'gc-ramuan', 'gc-cari', 'gc-tukar', 'gc-tebak', 'gc-bangkit', 'gc-bintang']) === 'guards', 'C1 a 4th Kartu Jaga is refused by deckCheck (guards)')
  ok(C.deckCheck(['gc-taman', 'gc-sunyi', 'gc-tumbuh', 'gc-licin', 'gc-ramuan', 'gc-cari', 'gc-tukar', 'gc-tebak', 'gc-bangkit', 'gc-bintang']) === null && C.deckCheck(['gc-taman', 'gc-taman', 'gc-sunyi', 'gc-tumbuh', 'gc-ramuan', 'gc-cari', 'gc-tukar', 'gc-tebak', 'gc-bangkit', 'gc-bintang']) === 'arenas', 'C1 two arenas pass, three are refused (arenas)')
  ok(C.deckCheck(['gc-sabuk', 'gc-gelang', 'gc-sabuk', 'gc-tumbuh', 'gc-ramuan', 'gc-cari', 'gc-tukar', 'gc-tebak', 'gc-bangkit', 'gc-bintang']) === 'tools', 'C1 a 3rd tool is refused (tools)')
  ok(Object.keys(C.PRESET).every(k => C.deckCheck(C.PRESET[k].ids) === null) && C.PRESET.jaga && C.deckPts(C.PRESET.jaga.ids) === 16, 'C1 every ready-made deck is valid and the Jaga deck is 16 points with 3 guards')
})

// ── Z1 / Z2 the zone ────────────────────────────────────────────────────
law('Z1', () => {
  let st = K.fresh(), r = K.play(st, 0, 'gc-pantul')
  st = r.state
  ok(st.players[0].guard && C.get(st.cards[st.players[0].guard.inst]).name === 'Dinding Pantul', 'Z1 a Kartu Jaga played from the hand sits face up in the zone (its card resolves to its name)')
  ok(K.evs(r, 'guardSet').length === 1 && st.players[0].played === 1, 'Z1 the set costs one of the two card slots and sends guardSet')
  const inst2 = K.give(st, 0, 'gc-jubah')
  ok(K.no(st, { type: 'playSup', card: inst2 }) === 'guardFull', 'Z1 a second Kartu Jaga is refused: guardFull')
  // never on its own turn: P0 attacks into its own guard: nothing fires; then P1 attacks and it fires; then P0 turn: zone empty
  st = K.small(st).state
  ok(st.players[0].guard && st.active === 1, 'Z1 it does not fire on its owner own turn')
  st.players[1].active.star = 4
  let a = K.strong(st)
  ok(K.evs(a, 'guardFire').length === 1 && a.state.players[0].guard === null && a.state.players[0].discard.length >= 1, 'Z1 it fires exactly once and goes to the Buangan')
  // expires: set a guard, opponent does not attack, owner next turn start: gone with guardEnd expire
  st = K.fresh(); st = K.play(st, 0, 'gc-jubah').state
  let e = K.ap(st, { type: 'endTurn' }); e = K.ap(e.state, { type: 'endTurn' })
  ok(e.state.players[0].guard === null && K.evs(e, 'guardEnd').some(x => x.why === 'expire'), 'Z1 a guard nobody triggered is thrown away when its owner next turn starts')
})
law('Z2', () => {
  let st = K.withGuard(K.fresh(), 'gc-pantul')
  const fired = []
  const r = K.strong(st); r.events.forEach(e => { if (e.t === 'guardFire') fired.push(e) })
  ok(fired.length === 1 && r.state.resolving === false && ['turn', 'over'].indexOf(r.state.phase) >= 0 && r.state.phase !== 'guard', 'Z2 one guardFire, st.resolving back to false, no new phase')
})

// ── K1 Dinding Pantul ───────────────────────────────────────────────────
law('K1', () => {
  let st = K.withGuard(K.fresh(), 'gc-pantul')
  st.players[1].active.status.shield = 2; st.players[1].active.status.shieldT = 2
  const hp1 = st.players[1].active.hp, hp0 = st.players[0].active.hp, lp0 = st.players[0].lp, lp1 = st.players[1].lp
  const r = K.strong(st)
  const at = K.evs(r, 'attack')[0]
  ok(at && at.dmg === 0 && at.reflected === 4, `K1 strong right answer: defender takes 0 (dmg ${at && at.dmg}), reflects ${at && at.reflected} = ceil(8/2)`)
  ok(r.state.players[1].active.hp === hp1 && r.state.players[1].lp === lp1 && r.state.players[1].active.status.shield === 2, 'K1 defender HP, LP and shield untouched')
  ok(K.evs(r, 'chip').some(e => e.why === 'reflect' && e.amount === 4) && r.state.players[0].lp === lp0 - 4, 'K1 the attacker loses 4 HP and 4 LP (the right answer then evolves it: +3 HP)')
  // a small attack, and a wrong answer, do not trigger it
  const s = K.small(K.withGuard(K.fresh(), 'gc-pantul'))
  ok(K.evs(s, 'guardFire').length === 0 && K.evs(s, 'guardEnd').some(e => e.why === 'expire'), 'K1 a small attack does not wake it (the guard just runs out)')
  let w = K.withGuard(K.fresh(), 'gc-pantul'); w = K.ap(w, { type: 'attack', attack: 1 }).state; w = K.ap(w, { type: 'answer', correct: false, ms: 9000 })
  ok(K.evs(w, 'guardFire').length === 0, 'K1 a wrong answer does not wake it')
  // cap 5 and HP floor 1: damage 10 -> 5; attacker at 3 HP keeps 1
  let c = K.withGuard(K.fresh(), 'gc-pantul'); c.players[0].active.hp = 3
  const f = K.strong(c, 3000); const at2 = K.evs(f, 'attack')[0]
  ok(at2.reflected === 5 && f.state.players[0].active.hp === 1, `K1 fast answer: reflect capped at 5 (${at2.reflected}), the attacker stays at 1 HP (${f.state.players[0].active.hp})`)
})

// ── K2 Sikap Bertahan ───────────────────────────────────────────────────
law('K2', () => {
  let st = K.withGuard(K.fresh(), 'gc-bertahan')
  const star0 = st.players[0].active.star
  const r = K.ap(st, { type: 'attack', attack: 1 })
  ok(r.state.phase === 'turn' && r.state.active === 1 && K.evs(r, 'attackCancel').length === 1 && !K.evs(r, 'challenge').length, 'K2 the attack is cancelled before any question and the turn passes')
  ok(r.state.players[0].active.star === star0 - 2 + 0 && r.state.players[0].active.status.cond === 'guard', `K2 the Bintang of the move is paid (${star0} -> ${r.state.players[0].active.star}) and the attacker stands guard`)
  // P1 hits the guarding card: half (ceil(8/2)=4), then P0 turn: cannot attack; P1 turn; P0 turn again: free
  let s = r.state; s.players[1].active.star = 4
  const hit = K.strong(s); ok(K.evs(hit, 'attack')[0].dmg === 5 || K.evs(hit, 'attack')[0].dmg === 4, `K2 the guarding jagoan takes half (${K.evs(hit, 'attack')[0].dmg}, a 9000 ms answer = 8 -> 4)`)
  s = hit.state
  ok(K.no(s, { type: 'attack', attack: 0 }) === 'guarded', 'K2 on its next turn it cannot attack (guarded)')
  s = K.ap(s, { type: 'endTurn' }).state; s = K.ap(s, { type: 'endTurn' }).state
  ok(K.no(s, { type: 'attack', attack: 0 }) === null, 'K2 the turn after that it attacks again: the guard lasted exactly one turn')
})

// ── K3 Jubah Redam ──────────────────────────────────────────────────────
law('K3', () => {
  let st = K.withGuard(K.fresh(), 'gc-jubah')
  const at = K.evs(K.strong(st), 'attack')[0]
  ok(at.dmg === 4, `K3 the hit of 8 is halved to 4 (${at.dmg})`)
  const odd = K.evs(K.small(K.withGuard(K.fresh(), 'gc-jubah'), 9000), 'attack')[0]
  ok(odd.dmg === 2, `K3 3 -> 2 (rounded up): ${odd.dmg}`)
  // shield: halved FIRST, then the shield takes its 2
  let sh = K.withGuard(K.fresh(), 'gc-jubah'); sh.players[1].active.status.shield = 2; sh.players[1].active.status.shieldT = 2
  const a3 = K.evs(K.strong(sh), 'attack')[0]
  ok(a3.dmg === 2 && a3.absorbed === 2, `K3 halved before the shield: 8 -> 4, shield 2 absorbs 2, the rest ${a3.dmg}`)
  // exactly one opponent turn: the next P0 attack is full
  let n = K.strong(K.withGuard(K.fresh(), 'gc-jubah')).state       // P1 on turn
  n = K.ap(n, { type: 'endTurn' }).state; n.players[0].active.star = 4
  ok(n.players[1].guard === null && K.evs(K.strong(n), 'attack')[0].dmg === 9, 'K3 the next attack is full (8 +1 for the evolution the first hit gave): it fired once, and is gone')
  // not attacked: gone at its owner next turn
  let x = K.fresh(); x = K.play(x, 0, 'gc-jubah').state; x = K.ap(x, { type: 'endTurn' }).state; x = K.ap(x, { type: 'endTurn' }).state
  ok(x.players[0].guard === null, 'K3 if the opponent does not attack it expires')
})

// ── K4 Jerat Tumbuh ─────────────────────────────────────────────────────
law('K4', () => {
  let st = K.withGuard(K.fresh(), 'gc-tumbuh')
  const r = K.small(st)
  ok(K.evs(r, 'evolve').length === 0 && r.state.players[0].active.evo === 0 && r.state.players[0].active.rights === 0 && K.evs(r, 'guardFire').length === 1, 'K4 the right answer does not evolve the jagoan and does not count towards it')
  const r2 = K.small(K.ap(r.state, { type: 'endTurn' }).state)
  ok(r2.state.players[0].active.evo === 1, 'K4 the next right answer evolves it (the guard was used up)')
  let b = K.withGuard(K.fresh(), 'gc-tumbuh'); b.players[0].active.star = 4
  const star = b.players[0].active.star, stone = K.play(b, 0, 'gc-batu')
  ok(K.evs(stone, 'evolve').length === 0 && stone.state.players[0].active.evo === 0 && stone.state.players[0].active.star === star, 'K4 Batu Evolusi: no evolution (Bintang cost 0 for the stone)')
})

// ── K5 Peluit Larangan ──────────────────────────────────────────────────
law('K5', () => {
  let st = K.withGuard(K.fresh(), 'gc-peluit'); st.players[0].active.hp = 9; st.players[0].lp = 30
  const lp1 = st.players[1].lp
  const r = K.play(st, 0, 'gc-ramuan')
  ok(K.evs(r, 'cancel').length === 1 && r.state.players[0].active.hp === 9 && r.state.players[1].lp === lp1 - 2, `K5 Ramuan cancelled (HP stays 9) and the owner paid 2 LP (${lp1} -> ${r.state.players[1].lp})`)
  ok(r.state.players[1].guard === null && r.state.players[0].discard.length >= 1, 'K5 the guard is used up, the cancelled card is in the Buangan')
  let q = K.withGuard(K.fresh(), 'gc-peluit'), qr = K.play(q, 0, 'gc-sapu', { target: 'guard' })
  ok(K.evs(qr, 'cancel').length === 0, 'K5 a Taktik Kilat is not cancelled by the Peluit')
  let low = K.withGuard(K.fresh(), 'gc-peluit'); low.players[1].lp = 2
  const lr = K.play(low, 0, 'gc-cari')
  ok(K.evs(lr, 'cancel').length === 0 && lr.state.players[1].guard, 'K5 at LP <= 2 the Peluit cannot be paid: nothing is cancelled and the guard stays')
  // an Arena that is cancelled never enters the table
  let a = K.withGuard(K.fresh(), 'gc-peluit'); const ar = K.play(a, 0, 'gc-taman')
  ok(ar.state.arena === null && K.evs(ar, 'cancel')[0] && K.evs(ar, 'cancel')[0].moved === true, 'K5 a cancelled Arena does not enter the table')
})

// ── K6 Tameng Terakhir ──────────────────────────────────────────────────
law('K6', () => {
  let st = K.withGuard(K.fresh(), 'gc-tameng'); st.players[1].active.hp = 5
  const lp1 = st.players[1].lp
  const r = K.strong(st), at = K.evs(r, 'attack')[0]
  ok(r.state.players[1].active && r.state.players[1].active.hp === 1 && at.dmg === 4 && r.state.players[1].lp === lp1 - 4, `K6 a lethal blow leaves 1 HP (hp ${r.state.players[1].active && r.state.players[1].active.hp}), LP falls by 4 only (${lp1} -> ${r.state.players[1].lp})`)
  let n = K.withGuard(K.fresh(), 'gc-tameng'); const nr = K.strong(n)
  ok(K.evs(nr, 'guardFire').length === 0 && K.evs(nr, 'guardEnd').some(e => e.why === 'expire'), 'K6 a non-lethal blow does not wake it')
  // Pamungkas is not answered by any guard
  let f = K.withGuard(K.fresh(), 'gc-tameng'); f.players[1].active.hp = 3; f.players[0].lp = 8; f.players[1].lp = 30; f.players[0].active.star = 0
  const fin = K.ap(f, { type: 'finale' }); let s = fin.state, ev = []
  for (let i = 0; i < 3; i++) { const q = K.ap(s, { type: 'finAnswer', correct: true }); s = q.state; ev = ev.concat(q.events) }
  ok(!ev.some(e => e.t === 'guardFire') && (s.players[1].active === null || s.players[1].active.hp === 0 || s.players[1].lp < 30), 'K6 Jurus Pamungkas is not answered by the guard')
})

// ── K7 Lubang Licin ─────────────────────────────────────────────────────
law('K7', () => {
  let st = K.withGuard(K.fresh(), 'gc-licin')
  const hand = K.monInHand(st, 0)
  const lp0 = st.players[0].lp
  const r = K.ap(st, { type: 'playMon', card: hand })
  ok(K.evs(r, 'guardFire').length === 1 && r.state.players[0].active.hp === r.state.players[0].active.maxHp - 3 && r.state.players[0].lp === lp0 - 3, `K7 a chosen swap: the jagoan that came in lost 3 HP and 3 LP (hp ${r.state.players[0].active.hp})`)
  // coming in after a K.O. is not a choice: the guard must not fire on a forced entry (promote)
  let k = K.fresh(); K.monInHand(k, 0); K.monInHand(k, 0); k = K.ap(k, { type: 'endTurn' }).state; k.players[1].active.star = 4
  k = K.play(k, 1, 'gc-licin').state
  k.players[0].active.hp = 1; k.players[0].lp = 20
  const ko = K.strong(k)
  let ev = ko.events.slice(), s2 = ko.state
  if (s2.phase === 'promote') { const pr = K.ap(s2, { type: 'promote', card: s2.players[0].hand.filter(x => E.def(s2, x).cat === 'mon')[0] }); ev = ev.concat(pr.events); s2 = pr.state }
  ok(s2.players[0].active && s2.players[0].active.hp === s2.players[0].active.maxHp && s2.players[1].guard && !ev.some(e => e.t === 'guardFire'), 'K7 after a K.O. the next jagoan comes in free: the guard does not fire and stays up')
})

// ── K8 Sapu Bersih, K9 Kejar Poin ───────────────────────────────────────
law('K8', () => {
  let st = K.withGuard(K.fresh(), 'gc-jubah'); st.players[0].lp = 30
  const inst = K.give(st, 0, 'gc-sapu')
  const L = E.legal(st).filter(c => c.card === inst)
  ok(L.length === 1 && L[0].target === 'guard', `K8 legal() offers one Sapu per target that exists (${L.map(c => c.target)})`)
  const r = K.ap(st, { type: 'playSup', card: inst, target: 'guard' })
  ok(r.state.players[1].guard === null && r.state.players[0].lp === 28 && r.state.players[1].discard.length > 0, 'K8 sweeps the rival guard into its Buangan and pays 2 LP')
  ok(r.state.players[0].played === 0 && K.evs(r, 'guardEnd')[0].why === 'swept', 'K8 a Kilat uses none of the 2 card slots')
  // two Kilat in one turn: refused
  const i2 = K.give(r.state, 0, 'gc-kejar')
  ok(K.no(r.state, { type: 'playSup', card: i2 }) === 'quickLimit', 'K8 a second Taktik Kilat in one turn: quickLimit')
  ok(K.no(st, { type: 'playSup', card: K.give(st, 0, 'gc-sapu'), target: 'arena' }) === 'noTarget', 'K8 no arena on the table: a sweep of the arena is refused')
  let low = K.withGuard(K.fresh(), 'gc-jubah'); low.players[0].lp = 2
  ok(K.no(low, { type: 'playSup', card: K.give(low, 0, 'gc-sapu') }) === 'lowLP', 'K8 refused at LP <= 2 (lowLP)')
  let none = K.fresh(); ok(K.no(none, { type: 'playSup', card: K.give(none, 0, 'gc-sapu') }) === 'noTarget', 'K8 refused with nothing to sweep (noTarget)')
  // tool and arena
  let t = K.fresh(); t = K.play(t, 0, 'gc-taman').state; const ar = K.give(t, 0, 'gc-sapu'); const rr = K.ap(t, { type: 'playSup', card: ar, target: 'arena' })
  ok(rr.state.arena === null && rr.state.players[0].discard.length > 0, 'K8 sweeps the arena into its owner Buangan')
})
law('K9', () => {
  let st = K.fresh(); st.players[0].lp = 30; st.players[1].lp = 38; st.players[0].active.hp = 8; st.players[0].active.star = 1
  const lp0 = st.players[0].lp
  const r = K.play(st, 0, 'gc-kejar')
  ok(r.state.players[0].active.hp === 11 && r.state.players[0].active.star === 2 && r.state.players[0].lp === lp0 + 3, `K9 8 LP behind: +3 HP (11), Bintang +1 (2), LP +3`)
  let n = K.fresh(); n.players[0].lp = 32; n.players[1].lp = 38
  ok(K.no(n, { type: 'playSup', card: K.give(n, 0, 'gc-kejar') }) === 'notBehind', 'K9 only 6 behind: notBehind')
})

// ── K10 Taman Pemulih, K11 Gelanggang Sunyi ────────────────────────────
law('K10', () => {
  let st = K.fresh(); st = K.play(st, 0, 'gc-taman').state
  st.players[0].active.hp = 10; st.players[1].active.hp = 10
  let e = K.ap(st, { type: 'endTurn' })
  ok(e.state.players[1].active.hp === 11 && K.evs(e, 'heal').some(h => h.why === 'taman'), `K10 the rival jagoan mends 1 HP at its own turn start too (${e.state.players[1].active.hp})`)
  e = K.ap(e.state, { type: 'endTurn' })
  ok(e.state.players[0].active.hp === 11, 'K10 and mine at mine')
  const sun = K.play(K.fresh(), 0, 'gc-sunyi'); const t2 = K.give(sun.state, 0, 'gc-taman')
  ok(K.ap(sun.state, { type: 'playSup', card: t2 }).state.arena.id === 'gc-taman' && K.ap(sun.state, { type: 'playSup', card: t2 }).events.some(x => x.t === 'arenaEnd'), 'K10 one arena for both sides: a new one replaces the old')
})
law('K11', () => {
  let st = K.fresh(); st = K.play(st, 0, 'gc-jubah').state
  const g = K.ap(K.ap(st, { type: 'endTurn' }).state, { type: 'endTurn' }).state       // back to P0 with the jubah thrown away; set another and add sunyi
  let s2 = K.play(g, 0, 'gc-jubah').state
  const sn = K.play(s2, 0, 'gc-sunyi')
  ok(sn.state.players[0].guard === null && K.evs(sn, 'guardEnd').some(e => e.why === 'sunyi'), 'K11 a guard already on the table is thrown away when Sunyi comes')
  const p1 = K.ap(sn.state, { type: 'endTurn' }).state
  ok(K.no(p1, { type: 'playSup', card: K.give(p1, 1, 'gc-tumbuh') }) === 'sunyi', 'K11 a guard cannot be set while Sunyi is on the table (refused: sunyi)')
})

// ── K12 Sabuk, K13 Gelang ───────────────────────────────────────────────
law('K12', () => {
  let st = K.fresh(); st = K.play(st, 0, 'gc-sabuk').state
  ok(E.preview(st, 0).total === 4 && E.preview(st, 1).total === 9, `K12 preview +1 on both attacks (${E.preview(st, 0).total}, ${E.preview(st, 1).total})`)
  ok(K.evs(K.strong(st), 'attack')[0].dmg === 9, 'K12 the strong attack really hits for 9')
  const mon = K.monInHand(st, 0)
  const sw = K.ap(st, { type: 'playMon', card: mon })
  ok(sw.state.players[0].active.tool === null || sw.state.players[0].active.tool === undefined, 'K12 the new jagoan has no tool')
  ok(K.evs(sw, 'toolLost').length === 1 && sw.state.players[0].discard.some(x => x === st.players[0].active.tool), 'K12 the belt went to the Buangan when the jagoan left')
  let k = K.fresh(); k = K.play(k, 0, 'gc-sabuk').state; k = K.ap(k, { type: 'endTurn' }).state; k.players[1].active.star = 4; k.players[0].active.hp = 5
  const ko = K.strong(k, 3000)
  ok(K.evs(ko, 'toolLost').some(e => e.why === 'ko'), 'K12 a K.O. sends the belt to the Buangan')
  ok(K.no(st, { type: 'playSup', card: K.give(st, 0, 'gc-sabuk') }) === 'hasTool', 'K12 a second tool on the same jagoan is refused (hasTool)')
})
law('K13', () => {
  let st = K.fresh(); st = K.play(st, 0, 'gc-gelang').state
  st = K.ap(st, { type: 'endTurn' }).state
  st.players[1].active.star = 4; st.players[1].lp = 30
  const seal = K.give(st, 1, 'gc-segel'), lp = st.players[1].lp
  ok(K.no(st, { type: 'playSup', card: seal }) === 'ward' && st.players[1].lp === lp, 'K13 Segel Rantai is refused before it costs LP (ward)')
  const sl = K.give(st, 1, 'gc-tidur'); ok(K.no(st, { type: 'playSup', card: sl }) === 'ward', 'K13 Lagu Tidur is refused (ward)')
  const po = K.give(st, 1, 'gc-racun'); ok(K.no(st, { type: 'playSup', card: po }) === null, 'K13 Serbuk Racun still works (a hurt condition)')
  // Sikap Bertahan from the Gelang side: the attacker with a Gelang attacks into Bertahan: the attack is cancelled, the condition is not set
  let g = K.fresh(); g = K.play(g, 0, 'gc-gelang').state; g = K.withGuard(g, 'gc-bertahan')
  const r = K.ap(g, { type: 'attack', attack: 0 })
  ok(K.evs(r, 'attackCancel').length === 1 && r.state.players[0].active.status.cond === null, 'K13 Bertahan still cancels the attack, but the Gelang keeps the jagoan free of the stance')
})

// ── G8 LP 0 from a reflected hit ────────────────────────────────────────
law('G8', () => {
  let st = K.withGuard(K.fresh(), 'gc-pantul'); st.players[0].lp = 3; st.players[0].active.hp = 14
  const r = K.strong(st, 3000)
  ok(r.state.phase === 'over' && r.state.winner === 1 && r.state.why === 'lp', `G8 LP 0 by the reflected hit ends the duel: phase ${r.state.phase}, winner ${r.state.winner}`)
})

// ── S1 safety over random legal decks with the new cards (no AI policy dependence on diff) ─────────
law('S1', () => {
  let r0 = 4242
  const rnd = () => (r0 = (r0 * 1103515245 + 12345) >>> 0) / 4294967296
  const ids = Object.keys(C.PTS), randDeck = () => { for (let t = 0; t < 400; t++) { const d = []; for (let i = 0; i < 10; i++) d.push(ids[Math.floor(rnd() * ids.length)]); if (!C.deckCheck(d)) return d } return C.PRESET.jaga.ids.slice() }
  let bad = 0, unfinished = 0, hand = 0, star = 0, neg = 0, used = {}, n = 0
  const N = 300
  for (let s = 1; s <= N; s++) {
    const lvl = ['pemula', 'penantang', 'juara'][s % 3]
    let st = E.create({ seed: 900 + s, p1: { team: K.mono('normal'), tactic: randDeck() }, p2: { team: K.mono('fire'), tactic: randDeck() } }), k = 0
    while (st.phase !== 'over' && k++ < 3000) {
      const cmd = E.ai(st, lvl, 0.75, [2500, 8000], ['mudah', 'sedang', 'sulit'][s % 3])
      const r = E.apply(st, cmd); n++
      if (!r.ok) { bad++; break }
      r.events.forEach(e => { if (e.t === 'support') used[st.cards[e.card]] = 1 })
      st = r.state
      for (const P of st.players) { if (P.hand.length > 7) hand++; if (P.active && (P.active.star < 0 || P.active.star > 4)) star++; if (P.lp < 0 || (P.active && P.active.hp < 0)) neg++ }
    }
    if (st.phase !== 'over') unfinished++
  }
  ok(bad === 0 && unfinished === 0 && hand === 0 && star === 0 && neg === 0, `S1 ${N} duels, ${n} commands: ${bad} illegal, ${unfinished} unfinished, ${hand} hand>7, ${star} Bintang off range, ${neg} negative`)
})

// ── A: the computer, parallel workers ──────────────────────────────────
if (process.argv[2] === '--worker') {
  const [, , , job, diff, from, to] = process.argv
  const cx = makeCtx(), k = kit(cx), EE = cx.GCEngine, CC = cx.GCCards
  let r0 = 1000 + (+from)
  const rnd = () => (r0 = (r0 * 1103515245 + 12345) >>> 0) / 4294967296
  const ids = Object.keys(CC.PTS)
  const randDeck = () => { for (let t = 0; t < 600; t++) { const d = []; for (let i = 0; i < 10; i++) d.push(ids[Math.floor(rnd() * ids.length)]); if (!CC.deckCheck(d)) return d } return CC.PRESET.jaga.ids.slice() }
  const out = { played: {}, fired: {}, inDeck: {}, duels: 0, illegal: 0, unfinished: 0 }
  for (let s = +from; s < +to; s++) {
    const d0 = randDeck(), d1 = randDeck()
    let st = EE.create({ seed: 3000 + s, p1: { team: k.mono('normal'), tactic: d0 }, p2: { team: k.mono('fire'), tactic: d1 } }), n = 0
    const seenP = {}, seenF = {}
    d0.forEach(id => { out.inDeck[id] = (out.inDeck[id] || 0) + 1 })   // seat 0 plays at the level under test; seat 1 is the old Mudah policy (it does not read a guard)
    while (st.phase !== 'over' && n++ < 3000) {
      const cmd = EE.ai(st, 'penantang', undefined, undefined, st.active === 0 ? diff : 'mudah')
      const r = EE.apply(st, cmd)
      if (!r.ok) { out.illegal++; break }
      r.events.forEach(e => { if (e.t === 'support' && e.p === 0) seenP[st.cards[e.card]] = 1; if (e.t === 'guardFire' && e.p === 0) seenF[r.state.cards[e.card]] = 1 })
      st = r.state
    }
    if (st.phase !== 'over') out.unfinished++
    out.duels++
    Object.keys(seenP).forEach(i => { out.played[i] = (out.played[i] || 0) + 1 }); Object.keys(seenF).forEach(i => { out.fired[i] = (out.fired[i] || 0) + 1 })
  }
  process.send(out); process.exit(0)
}
const runWorkers = (diff, total, n = 4) => new Promise(resolve => {
  const per = Math.ceil(total / n), acc = { played: {}, fired: {}, inDeck: {}, duels: 0, illegal: 0, unfinished: 0 }
  let left = n
  for (let i = 0; i < n; i++) {
    const w = fork(process.argv[1], ['--worker', 'rates', diff, String(i * per), String(Math.min(total, (i + 1) * per))], { env: Object.assign({}, process.env), stdio: ['ignore', 'ignore', 'inherit', 'ipc'] })
    w.on('message', m => { for (const key of ['played', 'fired', 'inDeck']) for (const id of Object.keys(m[key])) acc[key][id] = (acc[key][id] || 0) + m[key][id]; acc.duels += m.duels; acc.illegal += m.illegal; acc.unfinished += m.unfinished })
    w.on('exit', () => { if (!--left) resolve(acc) })
  }
})

// A2 no peeking + A3 respect (in-process)
function peekCheck (cx, perDiff) {
  const k = kit(cx), EX = cx.GCEngine, CC = cx.GCCards
  let checked = 0, differ = 0
  for (const diff of ['sedang', 'sulit']) {
    let got = 0
    for (let s = 1; got < perDiff && s < 400; s++) {
      const deck = [CC.PRESET.jaga.ids, ['gc-bertahan', 'gc-tameng', 'gc-sapu', 'gc-taman', 'gc-sabuk', 'gc-kejar', 'gc-ramuan', 'gc-cari', 'gc-tukar', 'gc-tebak'], ['gc-peluit', 'gc-licin', 'gc-gelang', 'gc-sunyi', 'gc-sapu', 'gc-ramuan', 'gc-bintang', 'gc-cari', 'gc-tukar', 'gc-bangkit']][s % 3]
      let st = EX.create({ seed: 60000 + s, p1: { team: k.mono('normal'), tactic: deck }, p2: { team: k.mono('fire'), tactic: CC.PRESET.jaga.ids } }), n = 0
      while (st.phase !== 'over' && n++ < 3000 && got < perDiff) {
        if (n % 5 === 0 && st.phase === 'turn') {
          const a = JSON.stringify(EX.ai(st, 'penantang', undefined, undefined, diff))
          const m = JSON.parse(JSON.stringify(st)), me = m.active, hid = m.players[1 - me]
          const pool = hid.hand.concat(hid.deck), ids = pool.map(x => m.cards[x]).reverse()
          pool.forEach((x, i) => { m.cards[x] = ids[(i + 1) % ids.length] })
          m.players[me].deck = m.players[me].deck.slice().reverse(); m.rng = (m.rng * 31 + 17) | 0
          const b = JSON.stringify(EX.ai(m, 'penantang', undefined, undefined, diff))
          checked++; got++; if (a !== b) differ++
        }
        const r = EX.apply(st, EX.ai(st, 'penantang', st.active === 0 ? 0.8 : undefined, st.active === 0 ? [4500, 9500] : undefined, st.active === 0 ? undefined : diff)); st = r.state
      }
    }
  }
  return { checked, differ }
}

const main = async () => {
  law('A2', () => {
    if (!ctx0.__hasAI) throw new Error('games/gc-ai.js missing')
    const r = peekCheck(ctx0, 200)
    ok(r.checked >= 300 && r.differ === 0, `A2 hidden cards swapped (other hand + deck, own deck order, rng) with Kartu Jaga in play: ${r.differ} of ${r.checked} Sedang/Sulit decisions changed`)
    const src = readFileSync(path.join(ROOT, 'games/gc-ai.js'), 'utf8')
    const leak = s => s.replace('function view (st, me) {', 'function view (st, me) { return JSON.parse(JSON.stringify(st)) }\n  function viewREAL (st, me) {').replace('var ko = finishing(c, g)', "if (c.O.hand.length && E.def(v, c.O.hand[0]).cat === 'mon') push(g.atk[0], 'peek'); var ko = finishing(c, g)")
    const rl = peekCheck(makeCtx(leak), 200)
    ok(rl.differ > 0 && src.length > 0, `A2 red line: an AI that reads the other side hand is caught (${rl.differ} of ${rl.checked} decisions changed)`)
  })
  law('A3', () => {
    if (!ctx0.__hasAI) throw new Error('games/gc-ai.js missing')
    let strongOpen = 0, checked = 0
    for (const diff of ['sedang', 'sulit']) for (let s = 1; s <= 60; s++) {
      let st = K.fresh(); st.seed = s; st.rng = s * 7919
      st = K.ap(st, { type: 'endTurn' }).state; st.players[1].active.star = 4
      st = K.play(st, 1, 'gc-pantul').state                          // the computer is player 1? no: P0 is a human-like policy below
      st = K.ap(st, { type: 'endTurn' }).state                       // P0 turn again, P1 holds Pantul
      st.players[0].active.star = 4; st.players[0].active.hp = 14; st.players[1].active.hp = 14
      const c = E.ai(st, 'penantang', undefined, undefined, diff)
      checked++; if (c.type === 'attack' && c.attack === 1) strongOpen++
    }
    ok(checked > 0 && strongOpen === 0, `A3 against a Dinding Pantul the computer never opens with the strong attack (${strongOpen} of ${checked} Sedang/Sulit decisions)`)
  })
  for (const diff of ['sedang', 'sulit']) {
    const r = await runWorkers(diff, SEEDS)
    const rate = id => (r.played[id] || 0) / Math.max(1, r.inDeck[id] || 0)
    const dead = NEW.filter(id => !(r.played[id] > 0))
    ok(r.duels >= SEEDS && r.illegal === 0 && r.unfinished === 0, `A1 ${diff}: ${r.duels} duels with random legal decks, ${r.illegal} illegal, ${r.unfinished} unfinished`)
    ok(dead.length === 0, `A1 ${diff}: every new card is played at least once over ${r.duels} seeds` + (dead.length ? ' (never: ' + dead.join(' ') + ')' : ''))
    console.log('     ' + diff + ' plays per deck-slot: ' + NEW.map(id => id.slice(3) + ' ' + (rate(id) * 100).toFixed(0) + '%').join(', '))
    const fires = ['gc-pantul', 'gc-bertahan', 'gc-jubah', 'gc-tumbuh', 'gc-peluit', 'gc-tameng', 'gc-licin']
    const nofire = fires.filter(id => !(r.fired[id] > 0))
    ok(nofire.length === 0, `A1 ${diff}: every Kartu Jaga also fires at least once` + (nofire.length ? ' (never: ' + nofire.join(' ') + ')' : ''))
  }
  if (BROWSER) { const b = await import('./qa-prd100-browser.mjs'); await b.run({ ok, base: process.env.QA_BASE, shots: process.env.SHOTS, NEW }) }
  console.log(`\nPRD-100 Kartu Taktik: ${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
}
if (process.argv[2] !== '--worker') main()
