// Gate: PRD-92 Kartu Taktik rules (owner 2026-12-18 "kartu non pokemon ... bervariasi dan balance agar ada suatu meta";
// "kartu batu petir ... instant evolusi"; "serangan paralyze atau sleep"; "tidak bisa serang giliran selanjutnya tapi
// bayar LP"). Node only, no browser. Data: the real gym page (PLAYER_PACKAGES, TRAINERS) and the real engine files.
//   node tools/test-prd92-engine.mjs           # all laws
//   SIM=2 node tools/test-prd92-engine.mjs     # twice the simulated duels (tighter numbers, slower)
// Laws
//   C1 every condition does exactly what its card says (turns, HP, Bintang, LP), checked on a hand-made state
//   C2 a hold (lumpuh, segel, tidur) is followed by one turn of resistance: no endless lock
//   C3 Cermin sends the next condition back once
//   C4 Batu Evolusi: +1 stage now (same +HP for every species), never past the last stage, not on a held jagoan
//   C5 a condition from an attack needs the STRONG attack answered right AND fast
//   D1 a tactic deck is DECK_N known cards, <= DECK_COPY of one kind, <= DECK_PTS points; every ready-made deck passes
//   D2 two different tactic decks: jagoan at the same deck positions for both sides; same seed + same commands = same duel
//   F1 2,000 duels with random legal tactic decks: the AI never sends an illegal command, every duel ends, hand <= 7,
//      Bintang 0-4, no negative HP or LP
//   M1 META: each ready-made deck wins 45-55 % on average against the others, no matchup outside 35-65 %, and the
//      triangle holds: Kendali beats Evolusi, Bertahan beats Kendali, Evolusi beats Bertahan (each >= 53 %)
//   M2 type balance: a one-type team wins 44-56 % against mixed teams for every one of the 18 types
//   P1-P4 Jurus Pamungkas: opens at LP <= 10 with the rival 15+ ahead, once per duel per side; 3 right = 10, fewer =
//      3 per right; a shield absorbs it; the computer uses the same rule; it is a comeback chance, not a sure win
//   M3 gyms (their style deck) against a child at 80 % with Seimbang stay in the PRD-81 K2 bands per level
import { readFileSync } from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const K = +(process.env.SIM || 1)
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok ' + m) } else { fail++; console.log('  FAIL ' + m) } }

const ctx = { console, Math, JSON, Object, Array, String, Number, Date }
ctx.window = ctx; ctx.globalThis = ctx
vm.createContext(ctx)
const load = f => vm.runInContext(readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f })
for (const f of ['games/data/poke-type-chart.js', 'games/data/gc-cards.js', 'games/data/gc-evo.js', 'games/data/gc-forms.js', 'games/gc-engine.js']) load(f)
const E = ctx.GCEngine, C = ctx.GCCards
if (!C.PRESET || !C.deckCheck || !E.COND_OF) { console.log('FAIL the engine has no tactic decks or conditions (PRD-92 not built)'); console.log('test-prd92-engine: 0 passed, 1 failed'); process.exit(1) }
const html = readFileSync(path.join(ROOT, 'games/gym-pokemon.html'), 'utf8')
const grab = name => { const i = html.indexOf('const ' + name + ' = ['); const j = html.indexOf('\n];', i); return vm.runInContext('(' + html.slice(i + ('const ' + name + ' = ').length, j + 2) + ')', ctx) }
const PACKS = grab('PLAYER_PACKAGES'), TRAINERS = grab('TRAINERS')

let r0 = 12345
const rnd = () => (r0 = (r0 * 1103515245 + 12345) >>> 0) / 4294967296
const T = C.TYPES
const mono = t => Array.from({ length: 6 }, (_, i) => ({ slug: t + i, name: t + i, type: t }))
const mixed = () => Array.from({ length: 6 }, (_, i) => { const t = T[Math.floor(rnd() * T.length)]; return { slug: t + i, name: t + i, type: t } })
const P = k => C.PRESET[k].ids.slice()
const apply = (st, cmd) => { const r = E.apply(st, cmd); if (!r.ok) throw new Error('illegal ' + r.reason + ' ' + JSON.stringify(cmd)); return r }
const run = (st, acc = 0.75, ms = [2500, 8000], lvl = 'penantang', max = 3000) => { let k = 0; while (st.phase !== 'over' && k < max) { st = apply(st, E.ai(st, lvl, acc, ms)).state; k++ } return st }

// a state on player 0's turn with full control over both actives
function fresh (tac0, tac1, t0 = 'electric', t1 = 'water') {
  const st = E.create({ seed: 7, first: 0, p1: { team: mono(t0), tactic: tac0 || P('seimbang') }, p2: { team: mono(t1), tactic: tac1 || P('seimbang') } })
  return st
}
// put a support card into the hand of player pi and play it
function give (st, pi, id) { const inst = 'cz' + (st.next++); st.cards[inst] = id; st.players[pi].hand.push(inst); st.players[pi].played = 0; return inst }
const clone = o => JSON.parse(JSON.stringify(o))

// ── C1 conditions do what the card says ─────────────────────────────────
{
  // Segel Rantai: pays value LP, the other side cannot attack next turn and gets no Bintang; ends after that turn
  let st = fresh()
  const seal = C.get('gc-segel'), lp0 = st.players[0].lp
  st.players[1].active.star = 1
  let r = apply(st, { type: 'playSup', card: give(st, 0, 'gc-segel'), p: 0 }); st = r.state
  const paid = lp0 - st.players[0].lp, cond = st.players[1].active.status.cond
  st = apply(st, { type: 'endTurn', p: 0 }).state             // player 1's turn starts sealed
  const star1 = st.players[1].active.star, atk1 = E.why(st, { type: 'attack', attack: 0, p: 1 })
  st = apply(st, { type: 'endTurn', p: 1 }).state
  const after = st.players[1].active.status
  ok(paid === seal.value && cond === 'seal' && star1 === 1 && atk1 === 'sealed' && !after.cond && after.resist === 1,
    `C1 Segel: pays ${paid} LP (card says ${seal.value}), next turn no Bintang (${star1}) and no attack (${atk1}), then ends with 1 turn of resistance (${after.resist})`)
  // Segel cannot be paid with too little LP
  let s2 = fresh(); s2.players[0].lp = seal.value
  ok(E.why(s2, { type: 'playSup', card: give(s2, 0, 'gc-segel'), p: 0 }) === 'lowLP', 'C1 Segel refused when LP <= its price (lowLP)')
  // Lagu Tidur: the first turn asleep is lost for sure (no question), the second opens with a wake question
  let s3 = fresh()
  s3 = apply(s3, { type: 'playSup', card: give(s3, 0, 'gc-tidur'), p: 0 }).state
  s3 = apply(s3, { type: 'endTurn', p: 0 }).state
  const t1 = { phase: s3.phase, atk: E.why(s3, { type: 'attack', attack: 0, p: 1 }) }
  s3 = apply(s3, { type: 'endTurn', p: 1 }).state; s3 = apply(s3, { type: 'endTurn', p: 0 }).state
  const t2 = s3.phase
  const woke = apply(clone(s3), { type: 'wake', correct: true, p: 1 }).state, stay = apply(clone(s3), { type: 'wake', correct: false, p: 1 }).state
  let s3b = apply(stay, { type: 'endTurn', p: 1 }).state
  ok(t1.phase === 'turn' && t1.atk === 'asleep' && t2 === 'wake' && !woke.players[1].active.status.cond && E.why(woke, { type: 'attack', attack: 0, p: 1 }) === null &&
    stay.players[1].active.status.cond === 'sleep' && !s3b.players[1].active.status.cond,
    `C1 Tidur: turn 1 asleep without a question (${t1.phase}, ${t1.atk}), turn 2 opens with the wake question (${t2}); right = awake and may attack, wrong = asleep until that turn ends`)
  // Serbuk Racun: -1 HP at the start of 3 own turns, then gone
  let s4 = fresh()
  s4 = apply(s4, { type: 'playSup', card: give(s4, 0, 'gc-racun'), p: 0 }).state
  const hp = [s4.players[1].active.hp]
  for (let i = 0; i < 4; i++) { s4 = apply(s4, { type: 'endTurn', p: 0 }).state; hp.push(s4.players[1].active.hp); s4 = apply(s4, { type: 'endTurn', p: 1 }).state }
  ok(hp.join() === [hp[0], hp[0] - 1, hp[0] - 2, hp[0] - 3, hp[0] - 3].join() && !s4.players[1].active.status.ail, `C1 Racun: HP at its turns ${hp.join(' > ')} (-1 three times, then gone)`)
  // burn: -1 on the attack and -1 HP at the start of 2 own turns; wet: the next automatic Bintang does not come
  let s5 = fresh(); s5.players[0].active.status.ail = 'burn'; s5.players[0].active.status.ailT = 2
  const pvB = E.preview(s5, 0), s5b = fresh(); const pv0 = E.preview(s5b, 0)
  let s6 = fresh(); s6.players[1].active.status.ail = 'wet'; s6.players[1].active.status.ailT = 1; const st0 = s6.players[1].active.star
  s6 = apply(s6, { type: 'endTurn', p: 0 }).state
  ok(pvB.total === pv0.total - 1 && s6.players[1].active.star === st0 && !s6.players[1].active.status.ail,
    `C1 Terbakar: jurus ${pv0.total} -> ${pvB.total}; Basah: Bintang ${st0} -> ${s6.players[1].active.star} at its turn, then dry`)
  // Penawar clears both slots and heals 1
  let s7 = fresh(); const A7 = s7.players[0].active; A7.status.cond = 'para'; A7.status.condT = 1; A7.status.ail = 'poison'; A7.status.ailT = 2; A7.hp -= 3
  const h7 = A7.hp; s7 = apply(s7, { type: 'playSup', card: give(s7, 0, 'gc-penawar'), p: 0 }).state
  ok(!s7.players[0].active.status.cond && !s7.players[0].active.status.ail && s7.players[0].active.hp === h7 + 1, 'C1 Penawar: both condition slots cleared, +1 HP')
}
// ── C2 a hold cannot be chained into a lock ─────────────────────────────
{
  let st = fresh(); st.players[1].active.star = 1
  st = apply(st, { type: 'playSup', card: give(st, 0, 'gc-segel'), p: 0 }).state
  st = apply(st, { type: 'endTurn', p: 0 }).state; st = apply(st, { type: 'endTurn', p: 1 }).state
  const again = ['gc-segel', 'gc-tidur'].map(id => E.why(st, { type: 'playSup', card: give(st, 0, id), p: 0 }))
  ok(again.every(w => w === 'resists'), `C2 right after a seal ends, another seal or sleep is refused (${again.join(', ')})`)
  // a poison and a seal sit together (two slots): a poison never blocks a seal
  let s2 = fresh(); s2.players[1].active.star = 1
  s2 = apply(s2, { type: 'playSup', card: give(s2, 0, 'gc-racun'), p: 0 }).state
  ok(E.why(s2, { type: 'playSup', card: give(s2, 0, 'gc-segel'), p: 0 }) === null, 'C2 a poisoned jagoan can still be sealed (hold and hurt are separate slots)')
}
// ── C3 Cermin ───────────────────────────────────────────────────────────
{
  let st = fresh(); st.players[1].active.status.mirror = 1
  st = apply(st, { type: 'playSup', card: give(st, 0, 'gc-racun'), p: 0 }).state
  ok(!st.players[1].active.status.ail && st.players[0].active.status.ail === 'poison' && !st.players[1].active.status.mirror, 'C3 Cermin: the poison goes back to the player who played it, once')
}
// ── C4 Batu Evolusi ─────────────────────────────────────────────────────
{
  let st = fresh(); const A = st.players[0].active, hp0 = A.maxHp
  st = apply(st, { type: 'playSup', card: give(st, 0, 'gc-batu'), p: 0 }).state
  const e1 = st.players[0].active.evo, g1 = st.players[0].active.maxHp - hp0
  st = apply(st, { type: 'playSup', card: give(st, 0, 'gc-batu'), p: 0 }).state
  st.players[0].played = 0
  const max = E.why(st, { type: 'playSup', card: give(st, 0, 'gc-batu'), p: 0 })
  let s2 = fresh(); s2.players[0].active.status.cond = 'para'; s2.players[0].active.status.condT = 1
  const heldW = E.why(s2, { type: 'playSup', card: give(s2, 0, 'gc-batu'), p: 0 })
  ok(e1 === 1 && g1 === E.RULES.EVO_HP && st.players[0].active.evo === E.RULES.EVO_MAX && max === 'evoMax' && heldW === 'held',
    `C4 Batu: stage ${e1} at once (+${g1} HP, every species +${E.RULES.EVO_HP}), stops at stage ${E.RULES.EVO_MAX} (${max}), refused while held (${heldW})`)
}
// ── C5 a condition from an attack: strong + right + fast only ───────────
{
  const hit = (attack, correct, ms) => { let st = fresh(); st.players[0].active.star = 4; st = apply(st, { type: 'attack', attack, p: 0 }).state; st = apply(st, { type: 'answer', correct, ms, p: 0 }).state; const s = st.players[1].active && st.players[1].active.status; return s ? (s.cond || s.ail || '-') : 'ko' }
  const fast = hit(1, true, 2000), slow = hit(1, true, 6000), weak = hit(0, true, 2000), wrong = hit(1, false, 2000)
  ok(fast === E.COND_OF.electric && slow === '-' && weak === '-' && wrong === '-', `C5 electric strong+right+fast = ${fast}; slow ${slow}, light attack ${weak}, wrong ${wrong}`)
}
// ── P Jurus Pamungkas (PRD-92 §4.2) ─────────────────────────────────────
{
  const R = E.RULES
  // a state on player 0's turn: player 0 at lp0, player 1 at lp1, both actives with lots of HP (no K.O. in the way)
  const lo = R.FIN_LP, hi = R.FIN_LP + R.FIN_GAP
  const at = (lp0, lp1) => { const st = fresh(); st.players[0].lp = lp0; st.players[1].lp = lp1; st.players[1].active.hp = st.players[1].active.maxHp = 40; return st }
  const why = st => E.why(st, { type: 'finale', p: 0 })
  const sealed = at(lo, hi); sealed.players[0].active.status.cond = 'seal'; sealed.players[0].active.status.condT = 1
  const used = at(lo, hi); used.players[0].finUsed = true
  const g = { open: why(at(lo, hi)), lp16: why(at(lo + 1, hi + 5)), gap9: why(at(lo, hi - 1)), used: why(used), sealed: why(sealed),
    inLegal: E.legal(at(lo, hi)).some(c => c.type === 'finale'), notInLegal: !E.legal(at(lo + 1, hi + 5)).some(c => c.type === 'finale') }
  ok(R.FIN_LP === 10 && R.FIN_GAP === 15 && g.open === null && g.lp16 === 'finNotYet' && g.gap9 === 'finNotYet' && g.used === 'finUsed' && g.sealed === 'sealed' && g.inLegal && g.notInLegal,
    `P1 opens only at LP <= ${R.FIN_LP} with the rival ${R.FIN_GAP}+ ahead (${JSON.stringify(g)})`)
  // damage: all right = FIN_ALL, fewer = FIN_EACH per right answer; a shield absorbs; the turn ends
  const hitWith = (answers, shield) => {
    let st = at(lo, hi); if (shield) { st.players[1].active.status.shield = shield; st.players[1].active.status.shieldT = 2 }
    const hp0 = st.players[1].active.hp, lp1 = st.players[1].lp
    st = apply(st, { type: 'finale', p: 0 }).state
    const mid = { phase: st.phase, atk: E.why(st, { type: 'attack', attack: 0, p: 0 }), end: E.why(st, { type: 'endTurn', p: 0 }) }
    let evs = []
    for (const a of answers) { const r = apply(st, { type: 'finAnswer', correct: a, p: 0 }); st = r.state; evs = evs.concat(r.events) }
    const hitEv = evs.find(e => e.t === 'attack' && e.finale)
    return { dmg: hp0 - st.players[1].active.hp, lp: lp1 - st.players[1].lp, active: st.active, phase: st.phase, used: st.players[0].finUsed, mid, qs: evs.filter(e => e.t === 'finQ').length, ev: !!hitEv }
  }
  const h3 = hitWith([true, true, true]), h2 = hitWith([true, false, true]), h1 = hitWith([false, false, true]), h0 = hitWith([false, false, false]), hs = hitWith([true, true, true], 3)
  ok(h3.dmg === R.FIN_ALL && h3.lp === R.FIN_ALL && h2.dmg === 2 * R.FIN_EACH && h1.dmg === R.FIN_EACH && h0.dmg === 0 && hs.dmg === R.FIN_ALL - 3,
    `P2 damage: 3 right ${h3.dmg} (LP ${h3.lp}), 2 right ${h2.dmg}, 1 right ${h1.dmg}, 0 right ${h0.dmg}, 3 right into a shield of 3 ${hs.dmg}`)
  ok(h3.mid.phase === 'finale' && h3.mid.atk === 'answerFirst' && h3.mid.end === 'answerFirst' && h3.qs === R.FIN_Q && h3.ev && h3.active === 1 && h3.phase === 'turn' && h3.used === true,
    `P2 ${h3.qs} questions in a row, nothing else meanwhile (${h3.mid.atk}), then the turn passes (active ${h3.active}) and it is spent`)
  // once per duel: open again on a later own turn, still refused
  let st = at(lo, hi)
  st = apply(st, { type: 'finale', p: 0 }).state
  for (let i = 0; i < R.FIN_Q; i++) st = apply(st, { type: 'finAnswer', correct: false, p: 0 }).state
  st = apply(st, { type: 'endTurn', p: 1 }).state
  st.players[0].lp = lo; st.players[1].lp = hi + 5
  const twice = E.why(st, { type: 'finale', p: 0 }), rivalOpen = (() => { const s = at(hi, lo); s.active = 1; return E.why(s, { type: 'finale', p: 1 }) })()
  ok(twice === 'finUsed' && rivalOpen === null, `P3 once per duel (${twice}); the rival gets it under the same rule (${rivalOpen === null ? 'open' : rivalOpen})`)
  // the computer takes it when it opens and no plain attack K.O.s now
  const aiPick = E.ai(at(lo, hi), 'juara').type, aiPemula = E.ai(at(lo, hi), 'pemula').type
  const ko = at(lo, hi); ko.players[1].active.hp = 1; ko.players[0].active.star = 4
  const aiKo = E.ai(ko, 'juara').type
  ok(aiPick === 'finale' && aiPemula === 'finale' && aiKo === 'attack', `P3 the computer takes it when open (juara ${aiPick}, pemula ${aiPemula}) but finishes a K.O. with a plain attack (${aiKo})`)
  // how often it happens, and that it is a comeback, not a win button (reported; M1 and M3 below must still hold)
  // its own team stream: the sections below must see the same random teams whether or not this one runs
  let q0 = 4242; const qr = () => (q0 = (q0 * 1103515245 + 12345) >>> 0) / 4294967296
  const mixedP = () => Array.from({ length: 6 }, (_, i) => { const t = T[Math.floor(qr() * T.length)]; return { slug: t + i, name: t + i, type: t } })
  let duels = 0, used0 = 0, dmgSum = 0, hits = 0, comeback = 0
  for (let s = 1; s <= 600 * K; s++) {
    let x = E.create({ seed: 77000 + s, p1: { team: mixedP(), tactic: P('seimbang') }, p2: { team: mixedP(), tactic: P('seimbang') } }), k = 0
    while (x.phase !== 'over' && k < 3000) { const r = apply(x, E.ai(x, 'penantang', 0.75, [2500, 8000])); x = r.state; k++
      for (const e of r.events) if (e.t === 'attack' && e.finale) { hits++; dmgSum += e.raw } }
    duels++
    const f = x.log.filter(e => e.t === 'finale')
    if (f.length) used0++
    if (f.length && f.some(e => e.p === x.winner)) comeback++
  }
  ok(used0 / duels >= 0.05 && used0 / duels <= 0.8 && hits > 0, `P4 Jurus Pamungkas comes up in ${(used0 / duels * 100).toFixed(1)} % of ${duels} duels (5-80 %), mean hit ${(dmgSum / Math.max(1, hits)).toFixed(2)}; its user still wins ${(comeback / Math.max(1, used0) * 100).toFixed(1)} % of those (a comeback chance, not a sure win)`)
  ok(comeback / Math.max(1, used0) <= 0.45, `P4 the side that needed it wins at most 45 % of those duels (${(comeback / Math.max(1, used0) * 100).toFixed(1)} %)`)
}
// ── D1 deck rules ───────────────────────────────────────────────────────
{
  const presets = Object.keys(C.PRESET).map(k => [k, C.deckCheck(P(k)), C.deckPts(P(k))])
  const cases = [[P('seimbang').slice(0, 9), 'count'], [P('seimbang').concat('gc-cari'), 'count'], [['gc-cari', 'gc-cari', 'gc-cari', 'gc-tebak', 'gc-tukar', 'gc-bangkit', 'gc-panggil', 'gc-panggil', 'gc-lemas', 'gc-lemas'], 'copies'],
    [['gc-ramuan', 'gc-ramuan', 'gc-perisai', 'gc-perisai', 'gc-racun', 'gc-racun', 'gc-segel', 'gc-segel', 'gc-tidur', 'gc-tidur'], 'points'], [P('seimbang').slice(0, 9).concat('gc-xyz'), 'unknown']]
  const got = cases.map(([d, want]) => C.deckCheck(d) === want)
  const fallback = C.deck(mono('fire'), 1, 0, cases[3][0]).ids.filter(id => id.indexOf('m:') !== 0).sort().join() === C.deck(mono('fire'), 1, 0).ids.filter(id => id.indexOf('m:') !== 0).sort().join()
  ok(presets.every(p => p[1] === null && p[2] <= C.DECK_PTS) && got.every(Boolean) && fallback,
    `D1 ready-made decks valid (${presets.map(p => p[0] + ' ' + p[2]).join(', ')} of ${C.DECK_PTS}); short/long/copies/points/unknown refused (${got}); an invalid deck falls back to the mirror mix (${fallback})`)
  ok(Object.keys(C.PTS).length >= 17 && Object.keys(C.PTS).every(id => C.get(id) && C.get(id).cat === 'sup'), `D1 ${Object.keys(C.PTS).length} tactic card kinds, each a real support card`)
}
// ── D2 dealing and replay ───────────────────────────────────────────────
{
  let bad = 0, nondet = 0
  for (let s = 1; s <= 200; s++) {
    const a = E.create({ seed: s, p1: { team: mixed(), tactic: P('kendali') }, p2: { team: mixed(), tactic: P('evolusi') } })
    const pos = pl => pl.hand.concat(pl.deck).map(x => E.def(a, x).cat === 'mon')
    // the opening hand may swap one jagoan in (mulligan); compare the deck pattern only when neither side had one
    if (!a.log.some(e => e.t === 'mulligan') && pos(a.players[0]).join() !== pos(a.players[1]).join()) bad++
    let x = clone(a), y = clone(a)
    for (let k = 0; k < 60 && x.phase !== 'over'; k++) { const c = E.ai(clone(x), 'penantang', 0.7); x = apply(x, c).state; y = apply(y, c).state }
    if (E.hash(x) !== E.hash(y)) nondet++
  }
  ok(bad === 0 && nondet === 0, `D2 jagoan at the same deck positions for both decks (${bad} of 200 differ); same commands = same duel (${nondet} differ)`)
}
// ── F1 fuzz with random legal decks ─────────────────────────────────────
{
  const ids = Object.keys(C.PTS)
  const rdeck = () => { for (;;) { const d = [], n = {}; while (d.length < C.DECK_N) { const k = ids[Math.floor(rnd() * ids.length)]; if ((n[k] || 0) < C.DECK_COPY) { n[k] = (n[k] || 0) + 1; d.push(k) } } if (!C.deckCheck(d)) return d } }
  let illegal = 0, unfinished = 0, hand = 0, star = 0, neg = 0, n = 0
  for (let s = 1; s <= 2000 * K; s++) {
    let st = E.create({ seed: 500 + s, p1: { team: mixed(), tactic: rdeck() }, p2: { team: mixed(), tactic: rdeck() } }), k = 0
    while (st.phase !== 'over' && k < 3000) {
      const lv = ['pemula', 'penantang', 'juara'][s % 3], c = E.ai(st, lv, 0.5 + (s % 5) / 10, [1500, 9000])
      const r = E.apply(st, c); if (!r.ok) { illegal++; break }
      st = r.state; k++
      for (const pl of st.players) { if (pl.hand.length > E.RULES.HAND_LIMIT) hand++; if (pl.lp < 0) neg++; if (pl.active) { if (pl.active.star < 0 || pl.active.star > E.RULES.STAR_MAX) star++; if (pl.active.hp < 0) neg++ } }
    }
    if (st.phase !== 'over') unfinished++
    n++
  }
  ok(illegal === 0 && unfinished === 0 && hand === 0 && star === 0 && neg === 0, `F1 ${n} duels with random legal decks: illegal AI commands ${illegal}, unfinished ${unfinished}, hand > 7 ${hand}, Bintang out of 0-4 ${star}, negative HP/LP ${neg}`)
}
// ── M1 the meta ─────────────────────────────────────────────────────────
{
  const names = Object.keys(C.PRESET), M = {}, N = 300 * K
  for (const a of names) for (const b of names) {
    if (a >= b) continue
    let w = 0, g = 0
    for (let i = 0; i < N; i++) {
      const t0 = mixed(), t1 = mixed()
      const x = run(E.create({ seed: 1000 + i, first: 0, p1: { team: t0, tactic: P(a) }, p2: { team: t1, tactic: P(b) } })).winner
      const y = run(E.create({ seed: 1000 + i, first: 0, p1: { team: t0, tactic: P(b) }, p2: { team: t1, tactic: P(a) } })).winner
      if (x === 0) w++; if (x !== null) g++; if (y === 1) w++; if (y !== null) g++
    }
    M[a + '>' + b] = w / g; M[b + '>' + a] = 1 - w / g
  }
  const pct = v => (v * 100).toFixed(1)
  names.forEach(a => console.log('    ' + a.padEnd(9) + names.map(b => a === b ? '   -  ' : pct(M[a + '>' + b]).padStart(6)).join('')))
  const avg = names.map(a => [a, names.filter(b => b !== a).reduce((s, b) => s + M[a + '>' + b], 0) / (names.length - 1)])
  const all = Object.values(M)
  ok(avg.every(([, v]) => v >= 0.45 && v <= 0.55), `M1 every ready-made deck averages 45-55 % (${avg.map(([a, v]) => a + ' ' + pct(v)).join(', ')})`)
  ok(all.every(v => v >= 0.35 && v <= 0.65), `M1 no matchup outside 35-65 % (lowest ${pct(Math.min(...all))}, highest ${pct(Math.max(...all))})`)
  const tri = [['kendali', 'evolusi'], ['bertahan', 'kendali'], ['evolusi', 'bertahan']].map(([a, b]) => [a, b, M[a + '>' + b]])
  ok(tri.every(t => t[2] >= 0.53), `M1 a triangle, each side has a counter: ${tri.map(t => t[0] + ' > ' + t[1] + ' ' + pct(t[2])).join(', ')}`)
}
// ── M2 type balance ─────────────────────────────────────────────────────
{
  const N = 100 * K, res = []
  for (const t of T) {
    let w = 0, g = 0
    for (let i = 0; i < N; i++) {
      const o = mixed()
      const a = run(E.create({ seed: 9000 + i, first: 0, p1: { team: mono(t), tactic: P('seimbang') }, p2: { team: o, tactic: P('seimbang') } })).winner
      const b = run(E.create({ seed: 9000 + i, first: 0, p1: { team: o, tactic: P('seimbang') }, p2: { team: mono(t), tactic: P('seimbang') } })).winner
      if (a === 0) w++; if (a !== null) g++; if (b === 1) w++; if (b !== null) g++
    }
    res.push([t, w / g])
  }
  res.sort((a, b) => a[1] - b[1])
  ok(res.every(([, v]) => v >= 0.44 && v <= 0.56), `M2 one-type teams win 44-56 % for every type (lowest ${res[0][0]} ${(res[0][1] * 100).toFixed(1)}, highest ${res[res.length - 1][0]} ${(res[res.length - 1][1] * 100).toFixed(1)})`)
}
// ── M3 gyms with their style deck stay in the PRD-81 bands ──────────────
// M3b (PRD-100 §6.2): once M3 holds, the trap gyms (ghost, bug) play the Jaga deck, so the computer uses the new cards too
for (const ty of ['ghost', 'bug']) ok(C.GYM_STYLE[ty] === 'jaga' && C.deckCheck(C.PRESET.jaga.ids) === null, `M3b ${ty} gym plays the Jaga deck: ${C.GYM_STYLE[ty]}`)
{
  const TIER = { base: 1, final: 2, mega: 3 }
  const gymLevel = t => { const g = TRAINERS.filter(x => x.group === t.group); const i = g.indexOf(t); return (i === g.length - 1 || /rivals|rockets/.test(t.group)) ? 'juara' : (i < 3 ? 'pemula' : 'penantang') }
  const gymTier = t => { const g = TRAINERS.filter(x => x.group === t.group); const i = g.indexOf(t); return i < 3 ? 1 : (i < 6 ? 2 : 3) }
  const BANDS = { pemula: [0.70, 0.85], penantang: [0.55, 0.70], juara: [0.40, 0.55] }
  for (const lvl of Object.keys(BANDS)) {
    const pool = TRAINERS.filter(t => gymLevel(t) === lvl), n = 800 * K
    let win = 0
    for (let s = 1; s <= n; s++) {
      const tr = pool[s % pool.length], pk = PACKS[s % PACKS.length], style = C.GYM_STYLE[C.mainType(tr.team)] || 'seimbang'
      let st = E.create({ seed: 100000 + s, p1: { name: 'Kamu', team: pk.team, tier: TIER[pk.tier] || 1, tactic: P('seimbang') },
        p2: { name: tr.name, team: tr.team, tier: gymTier(tr), sig: true, tactic: P(style) }, gymType: C.mainType(tr.team) })
      let k = 0
      while (st.phase !== 'over' && k < 3000) { st = apply(st, st.active === 0 ? E.ai(st, 'penantang', 0.8, [4500, 9500]) : E.ai(st, lvl)).state; k++ }
      if (st.winner === 0) win++
    }
    ok(win / n >= BANDS[lvl][0] && win / n <= BANDS[lvl][1], `M3 ${lvl}: a child at 80 % with Seimbang wins ${(win / n * 100).toFixed(1)} % against the gyms' style decks (band ${BANDS[lvl].map(x => Math.round(x * 100)).join('-')} %)`)
  }
}
console.log(`test-prd92-engine: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
