// Gate: Duel Kartu rules engine (PRD-81 laws K1, K2, K3, K4, K5, K6, K13 fairness, K14 evolution). Node only, no browser.
// Data comes from the real gym page (PLAYER_PACKAGES, TRAINERS) and the real type chart.
//   node tools/test-gym-card-engine.mjs            # all laws (sim 1,500 duels per level; SIM=4000 for the full run)
//   SIM=1000 node tools/test-gym-card-engine.mjs   # quicker sim
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import vm from 'node:vm'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const SIM = +(process.env.SIM || 1500)
let pass = 0, fail = 0
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m) } }

// ── load the browser files into one context ─────────────────────────────
const ctx = { console, Math, JSON, Object, Array, String, Number, Date }
ctx.window = ctx; ctx.globalThis = ctx
vm.createContext(ctx)
const load = f => vm.runInContext(readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f })
load('games/data/poke-type-chart.js')
load('games/data/gc-cards.js')
load('games/data/gc-evo.js')
load('games/data/gc-forms.js')
load('games/gc-engine.js')
const html = readFileSync(path.join(ROOT, 'games/gym-pokemon.html'), 'utf8')
const grab = name => { const i = html.indexOf('const ' + name + ' = ['); const j = html.indexOf('\n];', i); return vm.runInContext('(' + html.slice(i + ('const ' + name + ' = ').length, j + 2) + ')', ctx) }
const PACKS = grab('PLAYER_PACKAGES'), TRAINERS = grab('TRAINERS')
const E = ctx.GCEngine, C = ctx.GCCards
ok(PACKS.length >= 10 && TRAINERS.length >= 100, `data loaded (${PACKS.length} packs, ${TRAINERS.length} trainers)`)

const TIER = { base: 1, final: 2, mega: 3 }
function gymTier (t) { const g = TRAINERS.filter(x => x.group === t.group); const i = g.indexOf(t); return i < 3 ? 1 : (i < 6 ? 2 : 3) }
function gymLevel (t) { const g = TRAINERS.filter(x => x.group === t.group); const i = g.indexOf(t); return (i === g.length - 1 || /rivals|rockets/.test(t.group)) ? 'juara' : (i < 3 ? 'pemula' : 'penantang') }
function setup (seed, pack, trainer) {
  return E.create({ seed, p1: { name: 'Kamu', team: pack.team, tier: TIER[pack.tier] || 1 },
    p2: { name: trainer.name, team: trainer.team, tier: gymTier(trainer), sig: true }, gymType: C.mainType(trainer.team) })
}
// child policy = the 'penantang' AI with its own answer accuracy (the coach line suggests sensible plays)
const KID_MS = [4500, 9500]   // a typical 6-year-old: 4.5-9.5 s per sum
function play (st, lvl, kidAcc, opt = {}) {
  let n = 0
  while (st.phase !== 'over' && n < 2000) {
    const cmd = st.active === 0 ? E.ai(st, 'penantang', kidAcc, opt.kidMs || KID_MS) : (opt.opp ? opt.opp(st) : E.ai(st, lvl))
    if (opt.mutate) opt.mutate(st, cmd)
    const r = E.apply(st, cmd)
    if (!r.ok) throw new Error('AI sent an illegal command: ' + r.reason + ' ' + JSON.stringify(cmd))
    st = r.state; n++
  }
  return { st, n }
}

// ── K1: Garasi Tempur untouched ─────────────────────────────────────────
const gtDiff = execFileSync('git', ['-C', ROOT, 'diff', '--stat', 'HEAD', '--', 'games/gt-engine.js', 'games/data/gt-cards.js'], { encoding: 'utf8' }).trim()
ok(gtDiff === '', 'K1 gt-engine.js and gt-cards.js unchanged vs HEAD')

// ── K3: the hit = answer + speed (+ minor element) ──────────────────────
{
  const st0 = setup(11, PACKS[0], TRAINERS[0])
  const pv = E.preview(st0, 0), R = E.RULES
  ok(pv.glance === R.WRONG_DMG, `K3 wrong answer = ${R.WRONG_DMG} (${pv.glance})`)
  ok(E.speedBonus(2000) === 2 && E.speedBonus(R.SPEED_FAST_MS) === 2 && E.speedBonus(6000) === 1 && E.speedBonus(R.SPEED_OK_MS + 1) === 0, 'K3 speed bonus steps 2 / 1 / 0')
  const hit = (ms, correct) => {
    let s = JSON.parse(JSON.stringify(st0)); const p = s.active
    s.players[p].active.star = 4
    s = E.apply(s, { type: 'attack', attack: 0, p }).state
    const r = E.apply(s, { type: 'answer', correct, ms, p }); return r.events.find(e => e.t === 'attack')
  }
  const f = hit(1500, true), m = hit(6000, true), sl = hit(12000, true), w = hit(1500, false)
  ok(f.dmg + f.absorbed === pv.total + 2 && m.dmg + m.absorbed === pv.total + 1 && sl.dmg + sl.absorbed === pv.total, `K3 right fast/ok/slow = total +2/+1/+0 (${f.dmg}, ${m.dmg}, ${sl.dmg}; total ${pv.total})`)
  ok(w.dmg + w.absorbed === R.WRONG_DMG, `K3 a fast WRONG answer is still ${R.WRONG_DMG} (${w.dmg})`)
}

// ── K14: evolution: one right answer per stage (owner 2026-12-13, was 2), same gain for every species ─
{
  let st = setup(21, PACKS[0], TRAINERS[0]), stages = [], gains = [], guard = 0
  while (st.phase !== 'over' && guard++ < 600 && stages.length < 2) {
    const cmd = st.active === 0 ? E.ai(st, 'penantang', 1, [1000, 2000]) : E.ai(st, 'pemula', 0)
    const before = st.players[0].active && { mx: st.players[0].active.maxHp, b: E.preview(st, 0, 0) && E.preview(st, 0, 0).base }
    const r = E.apply(st, cmd); st = r.state
    const evo = r.events.find(e => e.t === 'evolve' && e.p === 0)
    if (evo) { stages.push(evo.stage); gains.push([evo.maxHp - before.mx, E.preview(st, 0, 0) ? E.preview(st, 0, 0).base - before.b : 1]) }
  }
  ok(stages.join() === '1,2', `K14 two stages reached by right answers (${stages})`)
  ok(gains.every(g => g[0] === E.RULES.EVO_HP), `K14 each stage +${E.RULES.EVO_HP} max HP (${JSON.stringify(gains)})`)
  // owner 2026-12-13 "jangan evolusinya sekedar super" + "ada mega tapi gambar nggak berubah": a stage is a real next
  // species, or the species' Mega/Gigantamax form WITH its own picture, else a power stage that keeps name and picture
  const fs = await import('node:fs')
  const show = slug => [0, 1, 2].map(n => { const f = E.formOf({ slug, name: slug }, n); return f.name.toLowerCase() + ':' + f.look }).join('>')
  const names = ['charmander', 'charizard', 'pikachu', 'tauros', 'sudowoodo', 'lapras'].map(show)
  ok(names[0] === 'charmander:base>charmeleon:evo>charizard:evo' && names[1] === 'charizard:base>mega charizard x:mega>mega charizard x:power' && names[2] === 'pikachu:base>raichu:evo>mega raichu x:mega' && names[4] === 'sudowoodo:base>sudowoodo:power>sudowoodo:power' && names[5] === 'lapras:base>gigantamax lapras:gmax>gigantamax lapras:power', `K14 chain, then Mega/Gigantamax with its own name, then power (${names})`)
  let wrong = [], n = 0
  for (const pk of PACKS) for (const m of pk.team) for (let k = 1; k <= E.RULES.EVO_MAX; k++) {
    n++; const f = E.formOf({ slug: m.slug, name: m.name }, k), prev = E.formOf({ slug: m.slug, name: m.name }, k - 1)
    const changes = f.slug !== prev.slug, art = /-(mega|gmax)/.test(f.slug) ? fs.existsSync('assets/Pokemon/forms/' + f.slug + '.webp') : true
    if ((f.look === 'power') === changes || !art || (f.look === 'power' && f.name !== prev.name) || (/^(Super|Raksasa) /.test(f.name))) wrong.push(m.slug + '@' + k + ':' + f.name)
  }
  ok(n > 100 && wrong.length === 0, `K14 every stage of every pack card: a new name always comes with a new picture that exists (${n} stages, wrong ${wrong.slice(0, 4)})`)
  const packMega = PACKS.flatMap(p => p.team).filter(m => /-(mega|gmax)/.test(m.slug)).map(m => m.slug)
  const miss = packMega.filter(sl => !fs.existsSync('assets/Pokemon/forms/' + sl + '.webp'))
  ok(packMega.length >= 6 && miss.length === 0, `K14 every Mega/Gigantamax team card has its own picture (${packMega.length} cards, missing ${miss})`)
}

// ── K4: type rule follows calcTypeMult for every pair ───────────────────
{
  let bad = 0
  for (const a of C.TYPES) for (const d of C.TYPES) {
    const st = setup(5, PACKS[0], TRAINERS[0])
    const me = st.players[st.active], op = st.players[1 - st.active]
    st.defs[st.cards[me.active.inst]] = Object.assign({}, st.defs[st.cards[me.active.inst]], { type: a })
    st.defs[st.cards[op.active.inst]] = Object.assign({}, st.defs[st.cards[op.active.inst]], { type: d })
    const m = ctx.calcTypeMult(a, d), pv = E.preview(st, 0)
    const want = m >= 1.5 ? 'super' : (m < 1 ? 'weak' : 'plain'), got = pv.superEff ? 'super' : (pv.notEff ? 'weak' : 'plain')
    if (want !== got) bad++
  }
  ok(bad === 0, `K4 324 type pairs match calcTypeMult (${bad} wrong)`)
}

// ── K6: engine correctness over 2,000 seeds ─────────────────────────────
{
  let illegalChanged = 0, dupChanged = 0, handOver = 0, starBad = 0, neg = 0, unfinished = 0, noMonOpen = 0, nondet = 0
  for (let s = 1; s <= 2000; s++) {
    const pack = PACKS[s % PACKS.length], tr = TRAINERS[s % TRAINERS.length]
    let st = setup(s, pack, tr)
    if (!st.players.every(P => P.active)) noMonOpen++
    // an illegal command changes nothing
    const h0 = E.hash(st), r0 = E.apply(st, { type: 'answer', correct: true, id: 'x' })
    if (r0.ok || E.hash(r0.state) !== h0) illegalChanged++
    let n = 0, log = []
    while (st.phase !== 'over' && n < 2000) {
      const cmd = Object.assign({ id: 'k' + n }, E.ai(st, st.active === 0 ? 'penantang' : gymLevel(tr), st.active === 0 ? 0.8 : undefined))
      const r = E.apply(st, cmd); if (!r.ok) { unfinished++; break }
      const r2 = E.apply(r.state, cmd); if (!r2.duplicate || E.hash(r2.state) !== E.hash(r.state)) dupChanged++
      st = r.state; n++; log.push(E.hash(st))
      for (const P of st.players) {
        if (P.hand.length > 7) handOver++
        if (P.active && (P.active.star < 0 || P.active.star > 4)) starBad++
        if (P.lp < 0 || (P.active && P.active.hp < 0)) neg++
      }
    }
    if (st.phase !== 'over') unfinished++
    if (s <= 50) { // determinism: replay the same seed
      let s2 = setup(s, pack, tr), m = 0
      while (s2.phase !== 'over' && m < n) { s2 = E.apply(s2, Object.assign({ id: 'k' + m }, E.ai(s2, s2.active === 0 ? 'penantang' : gymLevel(tr), s2.active === 0 ? 0.8 : undefined))).state; if (E.hash(s2) !== log[m]) { nondet++; break } m++ }
    }
  }
  ok(illegalChanged === 0, `K6 illegal command changes nothing (${illegalChanged})`)
  ok(dupChanged === 0, `K6 repeated id ignored (${dupChanged})`)
  ok(handOver === 0, `K6 hand <= 7 (${handOver})`)
  ok(starBad === 0, `K6 star 0-4 (${starBad})`)
  ok(neg === 0, `K6 no negative HP/LP (${neg})`)
  ok(unfinished === 0, `K6 every duel ends (${unfinished})`)
  ok(noMonOpen === 0, `K6 opening always has a jagoan (${noMonOpen})`)
  ok(nondet === 0, `K6 deterministic replay (${nondet})`)
}

// ── K13: fairness ──────────────────────────────────────────────────────
{
  // a) every jagoan of every pack and gym: same HP, same attacks; both sides 6 jagoan
  let unequal = 0, sizes = new Set()
  for (const t of [...PACKS.map(p => p.team), ...TRAINERS.map(t => t.team)]) {
    const d = C.deck(t, 3, 0), mons = d.ids.filter(id => d.defs[id])
    sizes.add(mons.length)
    for (const id of mons) { const m = d.defs[id]; if (m.hp !== C.MON_HP || m.attacks.map(a => a.cost + '/' + a.dmg).join() !== C.ATTACKS.map(a => a.cost + '/' + a.dmg).join()) unequal++ }
  }
  ok(unequal === 0 && sizes.size === 1 && sizes.has(6), `K13 all jagoan equal, every deck 6 jagoan (${unequal} unequal, sizes ${[...sizes]})`)
  // b) both sides are dealt the same support cards in the same order
  let diff = 0
  for (let s = 1; s <= 300; s++) {
    const st = setup(s, PACKS[s % PACKS.length], TRAINERS[s % TRAINERS.length])
    const seq = P => P.hand.concat(P.deck).map(i => st.cards[i]).filter(id => id.indexOf('m:') !== 0).join()
    if (seq(st.players[0]) !== seq(st.players[1])) diff++
  }
  ok(diff === 0, `K13 same support cards in the same order for both sides (${diff} of 300 differ)`)
  // c) equal skill = coin flip (who starts alternates by the coin)
  const mirror = (n, acc, ms) => { let w = 0; for (let s = 1; s <= n; s++) { let st = setup(500000 + s, PACKS[s % PACKS.length], TRAINERS[s % TRAINERS.length]); st = play(st, 'pemula', acc, { kidMs: ms, opp: x => E.ai(x, 'penantang', acc, ms) }).st; if (st.winner === 0) w++ } return w / n }
  const m1 = mirror(SIM, 0.75, [4000, 9000])
  console.log(`K13 equal skill: side 0 wins ${(m1 * 100).toFixed(1)}%`)
  ok(m1 >= 0.45 && m1 <= 0.55, `K13 equal skill wins 45-55% (${(m1 * 100).toFixed(1)}%)`)
  // d) skill decides: answers and speed move the result a lot, the element a little
  const n = Math.max(600, SIM >> 1)
  const rate = (acc, ms, lvl = 'penantang') => sim(lvl, acc, n, { kidMs: ms }).win
  const best = rate(0.95, [1500, 3500], 'juara'), worst = rate(0.4, [9000, 14000], 'pemula')
  const fast = rate(0.8, [1500, 3800]), slow = rate(0.8, [8500, 13000]), right = rate(0.95, KID_MS), wrong = rate(0.55, KID_MS)
  const typed = t => sim('penantang', 0.8, n, { prep: st => { for (const id of Object.keys(st.defs)) if (id.startsWith('m:0:')) st.defs[id] = Object.assign({}, st.defs[id], { type: t(st) }) } }).win
  const goodT = typed(st => C.TYPES.find(a => ctx.calcTypeMult(a, st.gymType) >= 1.5) || 'normal')
  const badT = typed(st => C.TYPES.find(a => ctx.calcTypeMult(a, st.gymType) < 1) || 'normal')
  console.log(`K13 best ${(best * 100).toFixed(1)}% worst ${(worst * 100).toFixed(1)}% | fast ${(fast * 100).toFixed(1)} slow ${(slow * 100).toFixed(1)} | right .95 ${(right * 100).toFixed(1)} .55 ${(wrong * 100).toFixed(1)} | element good ${(goodT * 100).toFixed(1)} bad ${(badT * 100).toFixed(1)}`)
  ok(best >= 0.85, `K13 accurate + fast child beats even juara >= 85% (${(best * 100).toFixed(1)})`)
  ok(worst <= 0.25, `K13 inaccurate + slow child loses to pemula, wins <= 25% (${(worst * 100).toFixed(1)})`)
  ok(fast - slow >= 0.2, `K13 speed moves the win rate >= 20 points (${((fast - slow) * 100).toFixed(1)})`)
  ok(right - wrong >= 0.3, `K13 right answers move the win rate >= 30 points (${((right - wrong) * 100).toFixed(1)})`)
  const el = goodT - badT
  ok(el >= 0.03 && el <= 0.25 && el < (fast - slow) && el < (right - wrong), `K13 element is minor: 3-25 points and below speed and answers (${(el * 100).toFixed(1)})`)
}

// ── K2: balance (child at 80 % vs each level) ───────────────────────────
function sim (lvl, kidAcc, n, opt = {}) {
  const pool = TRAINERS.filter(t => gymLevel(t) === lvl)
  let win = 0, turns = [], limit = 0
  for (let s = 1; s <= n; s++) {
    const tr = pool[s % pool.length], pack = PACKS[s % PACKS.length]
    let st = setup(100000 + s, pack, tr)
    if (opt.prep) opt.prep(st)
    st = play(st, lvl, kidAcc, opt).st
    if (st.winner === 0) win++
    if (st.why === 'turnLimit') limit++
    turns.push(st.turn)
  }
  turns.sort((a, b) => a - b)
  return { win: win / n, med: turns[turns.length >> 1], limit: limit / n }
}
const BANDS = { pemula: [0.70, 0.85], penantang: [0.55, 0.70], juara: [0.40, 0.55] }
const K2 = {}
for (const lvl of Object.keys(BANDS)) {
  const r = K2[lvl] = sim(lvl, 0.8, SIM)
  console.log(`K2 ${lvl}: child 80% wins ${(r.win * 100).toFixed(1)}%  median turns ${r.med}  turn-limit ${(r.limit * 100).toFixed(1)}%`)
  ok(r.win >= BANDS[lvl][0] && r.win <= BANDS[lvl][1], `K2 ${lvl} win ${(r.win * 100).toFixed(1)}% in ${BANDS[lvl].map(x => x * 100).join('-')}%`)
  ok(r.med >= 8 && r.med <= 14, `K2 ${lvl} median turns ${r.med} in 8-14`)
  ok(r.limit < 0.02, `K2 ${lvl} turn limit ${(r.limit * 100).toFixed(1)}% < 2%`)
}

// ── K5: no single support kind or the signature card decides a duel ─────
{
  const base = K2.penantang.win, n = Math.max(500, SIM >> 2)
  const ref = sim('penantang', 0.8, n).win
  let worst = 0, worstK = ''
  for (const kind of Object.keys(C.MIX)) {
    const r = sim('penantang', 0.8, n, { prep: st => {
      for (const P of st.players) for (const k of ['deck', 'hand']) P[k] = P[k].filter(i => st.cards[i] !== kind)
    } })
    const d = Math.abs(r.win - ref)
    if (d > worst) { worst = d; worstK = kind }
  }
  console.log(`K5 largest swing ${(worst * 100).toFixed(1)} points (${worstK}), base ${(base * 100).toFixed(1)}%`)
  ok(worst <= 0.08, `K5 removing one card kind moves the win rate <= 8 points (${(worst * 100).toFixed(1)}, ${worstK})`)
}

// owner 2026-12-13 "saat KO pemain bisa memilih Pokemon mana yang dikeluarkan": with 2+ jagoan in hand the KO'd seat
// waits in phase 'promote'; only those jagoan are legal; the one picked (here the LAST, not the old automatic first)
// comes in and the turn goes on; any other command is refused
{
  let seen = 0, wrong = [], uid = 0
  for (let seed = 1; seed <= 60 && seen < 25; seed++) {
    let st = setup(seed, PACKS[seed % PACKS.length], TRAINERS[(seed * 7) % TRAINERS.length])
    for (let k = 0; k < 600 && st.phase !== 'over'; k++) {
      if (st.phase === 'promote') {
        const P = st.players[st.active], opts = E.legal(st)
        const mons = P.hand.filter(x => E.def(st, x).cat === 'mon')
        const bad = E.apply(st, { type: 'endTurn', p: st.active, id: 'x' + (++uid) })
        const pick = opts[opts.length - 1]
        const r = E.apply(st, { type: 'promote', card: pick.card, p: st.active, id: 'x' + (++uid) })
        if (!(opts.length >= 2 && opts.length === mons.length && opts.every(o => o.type === 'promote') && !bad.ok && bad.reason === 'chooseFirst' &&
          r.ok && r.state.players[st.active].active && r.state.players[st.active].active.inst === pick.card && r.state.phase !== 'promote' &&
          r.events.some(e => e.t === 'promote' && e.chosen))) wrong.push(seed)
        seen++; st = r.state; continue
      }
      const r = E.apply(st, Object.assign(E.ai(st, 'penantang'), { id: 'y' + (++uid) }))
      st = r.state
    }
  }
  ok(seen >= 10 && wrong.length === 0, `K16 a KO with 2+ jagoan in hand waits for the player's pick, the pick comes in, nothing else is legal (${seen} picks, wrong at seeds ${wrong.slice(0, 5)})`)
}
// owner 2026-12-13 "HP dan serangan sama, tidak ada kesempatan bertahan dan evolusi": a jagoan at full HP never falls to
// one hit, it takes 3+ hits (median) to fall, and a typical duel sees 2+ evolutions of the child's own jagoan
{
  let kos = 0, oneShot = 0, hits = [], evo = 0, uid = 0, n = 300
  const pool = TRAINERS.filter(t => gymLevel(t) === 'juara')
  for (let s = 1; s <= n; s++) {
    let st = setup(300000 + s, PACKS[s % PACKS.length], pool[s % pool.length]), k = 0
    const got = {}
    while (st.phase !== 'over' && k++ < 3000) {
      const maxBefore = [0, 1].map(i => st.players[i].active ? st.players[i].active.maxHp : 0)
      const r = E.apply(st, Object.assign(st.active === 0 ? E.ai(st, 'penantang', 0.8, KID_MS) : E.ai(st, 'juara'), { id: 'z' + (++uid) }))
      for (const e of r.events) {
        if (e.t === 'attack' && e.dmg > 0) { got[e.target] = (got[e.target] || 0) + 1; if (e.hpAfter === 0 && e.hpBefore >= maxBefore[1 - e.p]) oneShot++ }
        if (e.t === 'ko') { kos++; hits.push(got[e.card] || 0); delete got[e.card] }
        if (e.t === 'evolve' && e.p === 0) evo++
      }
      st = r.state
    }
  }
  hits.sort((a, b) => a - b)
  const med = hits[hits.length >> 1]
  ok(oneShot === 0 && med >= 3 && evo / n >= 2, `K17 room to hold on and evolve: ${oneShot} of ${kos} K.O.s from full HP in one hit, median ${med} hits to fall, ${(evo / n).toFixed(1)} evolutions of the child's jagoan per duel`)
}
console.log(`gym-card-engine: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
