// Gate: PRD-99 Duel Kartu, opponent level (Mudah / Sedang / Sulit), the enemy attack effect, the 6-card prize, the LP-0 fix.
//   node tools/qa-prd99-duel-tingkat.mjs                         # engine laws only (Node, vm, parallel workers); SIM=2000 seeds per cell
//   QA_BASE=http://127.0.0.1:8742 node tools/qa-prd99-duel-tingkat.mjs   # + the browser laws (L9 timing, L12 chooser, L13-L15 effect, R1-R6 prize)
//   ROOT=<dir of another checkout> ...                           # run the same laws against another tree (the red lines are taken this way)
// Laws (PRD-99 bagian 5): L1 old path untouched · L3/L4/L5/L7 win bands, order, Mudah near old, extremes ·
// L6 decisions alone · L8 no peeking · L9 time · L10 determinism · L11 safety · L12 chooser · L13-L15 enemy effect ·
// G8 LP 0 by poison ends the duel · R1-R6 a won gym opens 6 cards (Lawan Teman and cup stay 3).
import { readFileSync } from 'node:fs'
import { fork } from 'node:child_process'
import path from 'node:path'
import vm from 'node:vm'

const HERE = path.dirname(new URL(import.meta.url).pathname)
const ROOT = process.env.ROOT || path.resolve(HERE, '..')
const SIM = +(process.env.SIM || 2000)
const BROWSER = !!process.env.QA_BASE
const KID_MS = [4500, 9500]                              // the reference child: a typical 6-year-old (same as K2)
const L1_HASH = process.env.L1_HASH_OVERRIDE || '1f075445'  // command-sequence hash of the pre-PRD-99 policy, 200 seeds x 3 levels

// ── load the browser files into one vm context ──────────────────────────
function makeCtx (aiTransform) {
  const ctx = { console, Math, JSON, Object, Array, String, Number, Date }
  ctx.window = ctx; ctx.globalThis = ctx
  vm.createContext(ctx)
  const load = (f, tf) => { let src; try { src = readFileSync(path.join(ROOT, f), 'utf8') } catch (e) { return false } vm.runInContext(tf ? tf(src) : src, ctx, { filename: f }); return true }
  ;['games/data/poke-type-chart.js', 'games/data/gc-cards.js', 'games/data/gc-evo.js', 'games/data/gc-forms.js', 'games/gc-engine.js'].forEach(f => load(f))
  ctx.__hasAI = load('games/gc-ai.js', aiTransform)
  const html = readFileSync(path.join(ROOT, 'games/gym-pokemon.html'), 'utf8')
  const grab = name => { const i = html.indexOf('const ' + name + ' = ['); const j = html.indexOf('\n];', i); return vm.runInContext('(' + html.slice(i + ('const ' + name + ' = ').length, j + 2) + ')', ctx) }
  const PACKS = grab('PLAYER_PACKAGES'), TRAINERS = grab('TRAINERS'), E = ctx.GCEngine, C = ctx.GCCards
  const TIER = { base: 1, final: 2, mega: 3 }
  const gymTier = t => { const g = TRAINERS.filter(x => x.group === t.group); const i = g.indexOf(t); return i < 3 ? 1 : (i < 6 ? 2 : 3) }
  const gymLevel = t => { const g = TRAINERS.filter(x => x.group === t.group); const i = g.indexOf(t); return (i === g.length - 1 || /rivals|rockets/.test(t.group)) ? 'juara' : (i < 3 ? 'pemula' : 'penantang') }
  const setup = (seed, pack, tr) => E.create({ seed, p1: { name: 'Kamu', team: pack.team, tier: TIER[pack.tier] || 1 }, p2: { name: tr.name, team: tr.team, tier: gymTier(tr), sig: true }, gymType: C.mainType(tr.team) })
  const pools = { pemula: TRAINERS.filter(t => gymLevel(t) === 'pemula'), penantang: TRAINERS.filter(t => gymLevel(t) === 'penantang'), juara: TRAINERS.filter(t => gymLevel(t) === 'juara') }
  return { ctx, E, C, PACKS, TRAINERS, setup, gymLevel, pools }
}
const fmt = x => (x * 100).toFixed(1)

// ── worker side: one heavy job per process, JSON out ────────────────────
if (process.argv[2] === '--worker') {
  const [, , , job, arg] = process.argv
  const M = makeCtx(), { E, PACKS, TRAINERS, setup, pools } = M
  const dz = d => (d === 'legacy' ? undefined : d)
  // a duel: the reference child (seat 0) against the computer; kid = acc / ms of the reference child
  const duel = (st, lvl, diff, kidAcc, kidMs, hook) => {
    let n = 0
    while (st.phase !== 'over' && n < 3000) {
      const cmd = st.active === 0 ? E.ai(st, 'penantang', kidAcc, kidMs) : E.ai(st, lvl, undefined, undefined, dz(diff))
      if (hook) hook(st, cmd)
      const r = E.apply(st, cmd); if (!r.ok) throw new Error('illegal ' + r.reason + ' ' + JSON.stringify(cmd))
      st = r.state; n++
    }
    return st
  }
  let out
  if (job === 'bands') {   // L3 / L5 / L7: win rate of the reference child per gym group, per difficulty
    out = { groups: {}, best: null, worst: null }
    for (const lvl of Object.keys(pools)) {
      let w = 0
      for (let s = 1; s <= SIM; s++) { const tr = pools[lvl][s % pools[lvl].length], pack = PACKS[s % PACKS.length]; if (duel(setup(100000 + s, pack, tr), lvl, arg, 0.8, KID_MS).winner === 0) w++ }
      out.groups[lvl] = w / SIM
    }
    const n7 = Math.max(600, SIM >> 1)
    const ex = (lvl, acc, ms) => { let w = 0; for (let s = 1; s <= n7; s++) { const tr = pools[lvl][s % pools[lvl].length], pack = PACKS[s % PACKS.length]; if (duel(setup(100000 + s, pack, tr), lvl, arg, acc, ms).winner === 0) w++ } return w / n7 }
    out.best = ex('juara', 0.95, [1500, 3500]); out.worst = ex('pemula', 0.4, [9000, 14000])
  } else if (job === 'safety') {   // L11: every gym, 3 levels' worth of seeds, nothing illegal, everything ends
    let bad = [], unfinished = 0, hand = 0, star = 0, neg = 0, calls = 0
    for (let s = 1; s <= SIM; s++) {
      const tr = TRAINERS[s % TRAINERS.length], pack = PACKS[s % PACKS.length]
      let st = setup(200000 + s, pack, tr), n = 0
      while (st.phase !== 'over' && n < 3000) {
        const cmd = st.active === 0 ? E.ai(st, 'penantang', 0.8, KID_MS) : E.ai(st, M.gymLevel(tr), undefined, undefined, arg)
        const r = E.apply(st, cmd); calls++
        if (!r.ok) { if (bad.length < 5) bad.push(s + ':' + r.reason + ':' + JSON.stringify(cmd)); break }
        st = r.state; n++
        for (const P of st.players) { if (P.hand.length > 7) hand++; if (P.active && (P.active.star < 0 || P.active.star > 4)) star++; if (P.lp < 0 || (P.active && P.active.hp < 0)) neg++ }
      }
      if (st.phase !== 'over') unfinished++
    }
    out = { bad, unfinished, hand, star, neg, calls }
  } else if (job === 'pair') {   // L6: decisions alone: equal answer lever, computer against computer, seats alternate
    const [a, b] = arg.split('>'), n = Math.max(1000, SIM * 3 / 4 | 0)
    let wa = 0, wb = 0
    for (let s = 1; s <= n; s++) {
      const tr = TRAINERS[s % TRAINERS.length], pack = PACKS[s % PACKS.length], seatA = s % 2
      let st = setup(300000 + s, pack, tr), k = 0
      while (st.phase !== 'over' && k++ < 3000) {
        const d = st.active === seatA ? a : b
        const r = E.apply(st, E.ai(st, 'penantang', 0.75, KID_MS, d)); if (!r.ok) throw new Error('illegal ' + r.reason)
        st = r.state
      }
      if (st.winner === seatA) wa++; else if (st.winner === 1 - seatA) wb++
    }
    out = { a: wa, b: wb, rate: wa / Math.max(1, wa + wb), n }
  } else if (job === 'l1') {   // L1: the command sequence of the policy without a level
    let h = 2166136261, cmds = 0
    const mix = s => { for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } }
    for (const lvl of Object.keys(pools)) for (let s = 1; s <= 200; s++) {
      const tr = pools[lvl][s % pools[lvl].length], pack = PACKS[s % PACKS.length]
      duel(setup(900000 + s, pack, tr), lvl, 'legacy', 0.8, KID_MS, (st, cmd) => { if (st.active === 1) { mix(JSON.stringify(cmd)); cmds++ } })
    }
    out = { hash: (h >>> 0).toString(16), cmds }
  }
  process.stdout.write('@@' + JSON.stringify(out) + '\n')
  process.exit(0)
}

// ── main ────────────────────────────────────────────────────────────────
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('ok   ' + m) } else { fail++; console.log('FAIL ' + m) } }
const runWorker = (job, arg) => new Promise((res, rej) => {
  const p = fork(new URL(import.meta.url).pathname, ['--worker', job, arg || ''], { silent: true, env: { ...process.env, SIM: String(SIM), ROOT } })
  let o = '', e = ''
  p.stdout.on('data', d => { o += d }); p.stderr.on('data', d => { e += d })
  p.on('close', code => { const m = o.match(/@@(.*)\n/); if (m) res(JSON.parse(m[1])); else rej(new Error(job + ' ' + arg + ' exit ' + code + ': ' + e.slice(0, 400))) })
})
const safe = async (job, arg) => { if (process.env.ONLY === 'l8') return null; try { return await runWorker(job, arg) } catch (e) { console.log('worker failed:', e.message.split('\n')[0]); return null } }
const M = makeCtx(), { E, C, PACKS, TRAINERS, setup, pools } = M
const dz = d => (d === 'legacy' ? undefined : d)
const t0 = Date.now()
console.log(`PRD-99 gate on ${ROOT}  (SIM ${SIM}, browser ${BROWSER ? process.env.QA_BASE : 'off'})`)

// ONLY=browser: run just the browser laws (the engine laws take ~15 minutes at SIM=2000)
if (process.env.ONLY === 'browser') {
  await browserLaws()
  console.log(`\nPRD-99 browser laws: ${pass} passed, ${fail} failed in ${((Date.now() - t0) / 1000).toFixed(0)} s`)
  process.exit(fail ? 1 : 0)
}

// the heavy engine jobs start now, in parallel, and are read below
const jobs = {
  l1: safe('l1'),
  legacy: safe('bands', 'legacy'), mudah: safe('bands', 'mudah'), sedang: safe('bands', 'sedang'), sulit: safe('bands', 'sulit'),
  safeM: safe('safety', 'mudah'), safeS: safe('safety', 'sedang'), safeU: safe('safety', 'sulit'),
  pairSM: safe('pair', 'sedang>mudah'), pairUS: safe('pair', 'sulit>sedang')
}

// ── G8: LP 0 from poison ends the duel (found by PRD-100; red on the old engine: winner null, lp 0) ──
{
  let st = setup(7, PACKS[0], TRAINERS[0])
  const who = st.active, me = st.players[who]
  me.active.status.ail = 'poison'; me.active.status.ailT = 3; me.lp = 1; me.active.hp = Math.max(me.active.hp, 6)
  let n = 0, last = st
  while (last.phase !== 'over' && n++ < 40) {
    const r = E.apply(last, Object.assign(last.active === who ? { type: 'endTurn', p: who } : { type: 'endTurn', p: last.active }, { id: 'g' + n })); if (!r.ok) break
    last = r.state
  }
  ok(last.phase === 'over' && last.winner === 1 - who && last.players[who].lp === 0 && last.why === 'lp', `G8 LP 0 from poison ends the duel for the other side (phase ${last.phase}, winner ${last.winner}, lp ${last.players[who].lp}, why ${last.why})`)
}

// ── L10: determinism, and a computer decision never moves st.rng ────────
{
  let bad = 0, shifted = 0
  for (const diff of ['mudah', 'sedang', 'sulit']) for (let s = 1; s <= 25; s++) {
    const tr = TRAINERS[(s * 11) % TRAINERS.length], pack = PACKS[s % PACKS.length]
    const hashes = []
    for (let rep = 0; rep < 3; rep++) {
      let st = setup(400000 + s, pack, tr), k = 0
      while (st.phase !== 'over' && k++ < 3000) {
        let cmd
        if (st.active === 0) cmd = E.ai(st, 'penantang', 0.8, KID_MS)
        else { const r0 = st.rng; cmd = E.ai(st, M.gymLevel(tr), undefined, undefined, diff); if (diff !== 'mudah' && st.rng !== r0) shifted++ }
        st = E.apply(st, cmd).state
      }
      hashes.push(E.hash(st))
    }
    if (new Set(hashes).size !== 1) bad++
  }
  ok(bad === 0, `L10 one seed, one result: 3 runs identical for 3 levels x 25 seeds (${bad} differ)`)
  ok(shifted === 0, `L10 a Sedang or Sulit decision never moves st.rng (${shifted} moved)`)
}

// ── L8: no peeking ──────────────────────────────────────────────────────
// the AI's decision on a state must equal its decision on the same state with every card it cannot see replaced:
// the other side's hand and deck (a permutation of which card is which), its own deck order, and the duel's rng
function peekCheck (MX, perDiff) {
  const { E: EX, PACKS: PK, TRAINERS: TR, setup: su } = MX
  let checked = 0, differ = 0
  for (const diff of ['sedang', 'sulit']) {
    let got = 0
    for (let s = 1; got < perDiff && s < 400; s++) {
      const tr = TR[(s * 5) % TR.length], pack = PK[s % PK.length]
      let st = su(500000 + s, pack, tr), k = 0
      while (st.phase !== 'over' && k++ < 3000 && got < perDiff) {
        if (k % 6 === 0 && st.phase === 'turn') {
          const a = JSON.stringify(EX.ai(st, 'penantang', undefined, undefined, diff))
          const m = JSON.parse(JSON.stringify(st)), me = m.active, hid = m.players[1 - me]
          const pool = hid.hand.concat(hid.deck), ids = pool.map(x => m.cards[x]).reverse()
          pool.forEach((x, i) => { m.cards[x] = ids[(i + 1) % ids.length] })          // each hidden card becomes another one
          m.players[me].deck = m.players[me].deck.slice().reverse()                    // our own deck order
          m.rng = (m.rng * 31 + 17) | 0
          const b = JSON.stringify(EX.ai(m, 'penantang', undefined, undefined, diff))
          checked++; got++; if (a !== b) differ++
        }
        const r = EX.apply(st, EX.ai(st, 'penantang', st.active === 0 ? 0.8 : undefined, st.active === 0 ? KID_MS : undefined, st.active === 0 ? undefined : diff)); st = r.state
      }
    }
  }
  return { checked, differ }
}
{
  const r = peekCheck(M, 250)
  ok(M.ctx.__hasAI && r.checked >= 400 && r.differ === 0, `L8 hidden cards swapped (other hand + deck, own deck order, rng): ${r.differ} of ${r.checked} Sedang/Sulit decisions changed`)
  // the check must be able to fail: an AI that reads the other side's hand (leaking view + a rule that uses it) is caught
  let src = ''; try { src = readFileSync(path.join(ROOT, 'games/gc-ai.js'), 'utf8') } catch (e) {}
  if (src) {
    const leak = s => s.replace('function view (st, me) {', 'function view (st, me) { return JSON.parse(JSON.stringify(st)) }\n  function viewREAL (st, me) {').replace('var ko = finishing(c, g)', "if (c.O.hand.length && E.def(v, c.O.hand[0]).cat === 'mon') push(g.atk[0], 'peek'); var ko = finishing(c, g)")
    const MX = makeCtx(leak), rl = peekCheck(MX, 250)
    ok(rl.differ > 0, `L8 red line: an AI that reads the other side's hand is caught (${rl.differ} of ${rl.checked} decisions changed)`)
    // static: nothing outside view() names a rng, and a hand or deck only through the two marked helpers
    const noComments = src.replace(/\/\*(?!VIEW|OWN-HAND|COUNTS)[\s\S]*?\*\//g, m => '').split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n')
    const outside = noComments.replace(/\/\*VIEW-BEGIN\*\/[\s\S]*?\/\*VIEW-END\*\//, '')
    const rngHits = (outside.match(/\.rng\b/g) || []).length
    const handHits = outside.split('\n').filter(l => /\.(hand|deck)\b/.test(l) && !/\/\*(OWN-HAND|COUNTS)\*\//.test(l)).length
    ok(rngHits === 0 && handHits === 0, `L8 static: gc-ai.js outside view() has ${rngHits} .rng and ${handHits} unmarked .hand/.deck reads`)
  } else ok(false, 'L8 static: games/gc-ai.js exists')
}
if (process.env.ONLY === 'l8') { console.log(`\nPRD-99 L8 only: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0) }

// ── L1: the old path is untouched ───────────────────────────────────────
const l1 = await jobs.l1
ok(l1 && l1.hash === L1_HASH, `L1 no level given = the old policy: command hash ${l1 && l1.hash} (want ${L1_HASH}, ${l1 && l1.cmds} commands, 200 seeds x 3 levels)`)

// ── L3 / L4 / L5 / L7: win bands ────────────────────────────────────────
const R = { legacy: await jobs.legacy, mudah: await jobs.mudah, sedang: await jobs.sedang, sulit: await jobs.sulit }
const BANDS = { mudah: { pemula: [0.70, 0.85], penantang: [0.55, 0.70], juara: [0.40, 0.55], avg: [0.58, 0.70] },
  sedang: { pemula: [0.55, 0.72], penantang: [0.40, 0.58], juara: [0.25, 0.42], avg: [0.40, 0.55] },
  sulit: { pemula: [0.30, 0.48], penantang: [0.18, 0.35], juara: [0.10, 0.28], avg: [0.18, 0.35] } }
for (const d of ['legacy', 'mudah', 'sedang', 'sulit']) if (R[d]) console.log(`     ${d.padEnd(7)} child 80%: ` + Object.keys(R[d].groups).map(k => k + ' ' + fmt(R[d].groups[k])).join(' | ') + `  | best ${fmt(R[d].best)} worst ${fmt(R[d].worst)}`)
for (const d of ['mudah', 'sedang', 'sulit']) {
  const g = R[d] && R[d].groups; if (!g) { ok(false, `L3 ${d} measured`); continue }
  const avg = (g.pemula + g.penantang + g.juara) / 3, B = BANDS[d]
  ok(['pemula', 'penantang', 'juara'].every(k => g[k] >= B[k][0] && g[k] <= B[k][1]) && avg >= B.avg[0] && avg <= B.avg[1], `L3 ${d}: child wins ${fmt(g.pemula)} / ${fmt(g.penantang)} / ${fmt(g.juara)} (avg ${fmt(avg)}) in ${['pemula', 'penantang', 'juara'].map(k => B[k].map(x => Math.round(x * 100)).join('-')).join(' / ')} (avg ${B.avg.map(x => Math.round(x * 100)).join('-')})`)
}
if (R.mudah && R.sedang && R.sulit) {
  const ks = ['pemula', 'penantang', 'juara']
  ok(ks.every(k => R.mudah.groups[k] - R.sedang.groups[k] >= 0.08 && R.sedang.groups[k] - R.sulit.groups[k] >= 0.08), `L4 order in every gym group, >= 8 points apart: ` + ks.map(k => `${k} ${fmt(R.mudah.groups[k])}>${fmt(R.sedang.groups[k])}>${fmt(R.sulit.groups[k])}`).join(' | '))
}
if (R.mudah && R.legacy) ok(['pemula', 'penantang', 'juara'].every(k => Math.abs(R.mudah.groups[k] - R.legacy.groups[k]) <= 0.03), `L5 Mudah is the old level: within 3 points per group (` + ['pemula', 'penantang', 'juara'].map(k => `${k} ${fmt(R.mudah.groups[k])} vs old ${fmt(R.legacy.groups[k])}`).join(' | ') + ')')
if (R.mudah && R.sedang && R.sulit) ok(R.mudah.best >= 0.85 && R.sedang.best >= 0.70 && R.sulit.best >= 0.50 && R.mudah.worst <= 0.25, `L7 a sharp child (acc .95, fast) still wins vs juara: Mudah ${fmt(R.mudah.best)} >= 85, Sedang ${fmt(R.sedang.best)} >= 70, Sulit ${fmt(R.sulit.best)} >= 50; a slow weak child vs Mudah pemula ${fmt(R.mudah.worst)} <= 25`)

// ── L6: decisions alone ─────────────────────────────────────────────────
const pSM = await jobs.pairSM, pUS = await jobs.pairUS
if (pSM && pUS) {
  ok(pSM.rate >= 0.55, `L6 same answer lever, Sedang beats Mudah ${fmt(pSM.rate)}% >= 55 (${pSM.a}-${pSM.b} of ${pSM.n})`)
  ok(pUS.rate >= 0.55, `L6 same answer lever, Sulit beats Sedang ${fmt(pUS.rate)}% >= 55 (${pUS.a}-${pUS.b} of ${pUS.n})`)
} else ok(false, 'L6 measured')

// ── L11: safety ─────────────────────────────────────────────────────────
for (const [k, d] of [['safeM', 'mudah'], ['safeS', 'sedang'], ['safeU', 'sulit']]) {
  const r = await jobs[k]
  ok(r && r.bad.length === 0 && r.unfinished === 0 && r.hand === 0 && r.star === 0 && r.neg === 0, `L11 ${d}: ${SIM} duels over every gym, ${r && r.calls} commands: illegal ${r && r.bad.length} ${r && r.bad[0] || ''}, unfinished ${r && r.unfinished}, hand>7 ${r && r.hand}, star ${r && r.star}, negative ${r && r.neg}`)
}

// ── L9 (node half): time per Sulit decision on the reference machine ────
{
  const ts = []
  for (let s = 1; s <= 12; s++) {
    const tr = TRAINERS[(s * 13) % TRAINERS.length], pack = PACKS[s % PACKS.length]
    let st = setup(600000 + s, pack, tr), k = 0
    while (st.phase !== 'over' && k++ < 3000) {
      let cmd
      if (st.active === 0) cmd = E.ai(st, 'penantang', 0.8, KID_MS)
      else { const t = process.hrtime.bigint(); cmd = E.ai(st, M.gymLevel(tr), undefined, undefined, 'sulit'); ts.push(Number(process.hrtime.bigint() - t) / 1e6) }
      st = E.apply(st, cmd).state
    }
  }
  ts.sort((a, b) => a - b)
  const p = q => ts[Math.min(ts.length - 1, Math.floor(ts.length * q))]
  ok(ts.length > 200 && p(0.95) <= 50 && ts[ts.length - 1] <= 120 && (!M.ctx.GCAI || M.ctx.GCAI.guards() === 0), `L9 node: Sulit decision p50 ${p(0.5).toFixed(2)} ms, p95 ${p(0.95).toFixed(2)} ms, max ${ts[ts.length - 1].toFixed(2)} ms over ${ts.length} decisions (<= 50 / <= 120; clock guard fired ${M.ctx.GCAI ? M.ctx.GCAI.guards() : 'n/a'} times)`)
}

// ── L14 (node half): the effect tier follows the result, never the side ──
{
  const src = readFileSync(path.join(ROOT, 'games/gc-engine.js'), 'utf8')
  const m = src.match(/function vfxTier \(ev\) \{[\s\S]*?\n  \}/)
  const readsSide = !m || /\bev\.p\b|\.byP\b/.test(m[0])
  const share = { 0: [0, 0], 1: [0, 0] }
  if (E.vfxTier) for (let s = 1; s <= 300; s++) {
    const tr = TRAINERS[(s * 7) % TRAINERS.length], pack = PACKS[s % PACKS.length]
    let st = setup(700000 + s, pack, tr), k = 0
    while (st.phase !== 'over' && k++ < 3000) {
      const r = E.apply(st, st.active === 0 ? E.ai(st, 'penantang', 0.8, KID_MS) : E.ai(st, M.gymLevel(tr), undefined, undefined, 'sedang')); st = r.state
      for (const ev of r.events) if (ev.t === 'attack') { const t = E.vfxTier(ev); share[ev.p][1]++; if (t === 'big' || t === 'ko') share[ev.p][0]++ }
    }
  }
  const sh = p => share[p][1] ? share[p][0] / share[p][1] : -1
  ok(!!E.vfxTier && !readsSide && share[0][1] > 500 && Math.abs(sh(0) - sh(1)) <= 0.10, `L14 vfxTier never reads the attacker; share of big/ko hits: child ${fmt(sh(0))}% (${share[0][1]} attacks) vs computer ${fmt(sh(1))}% (${share[1][1]}), within 10 points`)
}

// ── browser laws ────────────────────────────────────────────────────────
if (BROWSER) await browserLaws()
else console.log('     (browser laws L9-throttled, L12, L13-L15, R1-R6 skipped: set QA_BASE)')

console.log(`\nPRD-99: ${pass} passed, ${fail} failed in ${((Date.now() - t0) / 1000).toFixed(0)} s`)
process.exit(fail ? 1 : 0)

// ═══ browser laws (real taps, headless Chrome; run under the shared browser lock) ═════
async function browserLaws () {
  const puppeteer = (await import('puppeteer')).default
  const base = process.env.QA_BASE, url = base + '/games/gym-pokemon.html', shots = process.env.QA_SHOTS
  if (shots) await (await import('node:fs/promises')).mkdir(shots, { recursive: true })
  const want = k => !process.env.BL || process.env.BL.split(',').includes(k)   // BL=l13 runs one block of the browser laws
  const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2B55}\u{1F000}-\u{1F2FF}]/u
  const sleep = ms => new Promise(r => setTimeout(r, ms))
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] })
  const PLAYERS = JSON.stringify([{ animal: 'lion', name: 'A' }, { animal: 'tiger', name: 'B' }])
  async function open (size, opt = {}) {
    const [w, h] = size.split('x').map(Number), bctx = await browser.createBrowserContext(), page = await bctx.newPage(), errors = []   // a fresh profile per page: no child carries over from another page
    await page.setViewport({ width: w, height: h, hasTouch: true, isMobile: w < 900 })
    if (opt.reduced) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errors.push(m.text()) })
    // two children on this browser: the first reload of a page seeds them, later reloads keep what the page stored
    await page.evaluateOnNewDocument(P => { try { if (!sessionStorage.getItem('qa99')) { sessionStorage.setItem('qa99', '1'); localStorage.setItem('dunia-players', P); localStorage.setItem('dunia-active-slot', '[0,1]') } } catch (e) {} }, PLAYERS)
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 }); await sleep(1500)
    if (await page.evaluate(() => { const o = document.getElementById('pkg-overlay'); return !!o && getComputedStyle(o).display !== 'none' })) { await tap(page, '#pkg-grid .pkg-card'); await sleep(700) }
    return { page, errors, w, h }
  }
  async function tap (page, sel) {
    for (let i = 0; i < 5; i++) {
      const el = await page.$(sel); if (!el) { if (i === 4) throw new Error('missing ' + sel); await sleep(200); continue }
      try { await el.evaluate(e => e.scrollIntoView({ block: 'nearest', inline: 'nearest' })) } catch (e) { continue }
      const r = await el.boundingBox(); if (!r) { await sleep(200); continue }
      await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2); return
    }
    throw new Error('no box ' + sel)
  }
  const toList = async page => { await tap(page, '#gm-mode [data-gm="card"]'); await sleep(400); await tap(page, '#gc-root [data-act="adv"]'); await sleep(300); await tap(page, '#gc-root .gc-pack:nth-child(2)'); await sleep(150); await tap(page, '#gc-root [data-act="team-next"]'); await page.waitForSelector('#gc-root [data-scr="list"]') }
  const toVs = async page => { await toList(page); await tap(page, '#gc-root .gc-tcard[aria-disabled="false"]'); await page.waitForSelector('#gc-root [data-scr="vs"]') }
  const shot = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }) }
  const diffState = page => page.evaluate(() => { const b = [...document.querySelectorAll('#gc-root [data-act="diff"]')]; return { n: b.length, on: b.filter(x => x.getAttribute('aria-checked') === 'true').map(x => x.textContent), saved: GymCard.save().diff } })

  // ── L12 the chooser, per size, with real taps ──
  for (const size of want('l12') ? ['390x844', '1000x657', '844x390'] : []) try {
    const { page, errors } = await open(size)
    await toVs(page); await shot(page, size + '-vs-default')
    const g = await page.evaluate(EM => {
      const root = document.getElementById('gc-root'), b = [...root.querySelectorAll('[data-act="diff"]')]
      const small = b.filter(x => { const r = x.getBoundingClientRect(); return r.width < 47.5 || r.height < 47.5 }).length
      const cut = [...b, ...root.querySelectorAll('.gc-diff-text, .gc-vs-info .gc-btn')].filter(e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2).length
      const inside = b.every(x => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight })
      return { n: b.length, small, cut, inside, sw: document.documentElement.scrollWidth - innerWidth, emoji: new RegExp(EM, 'u').test(root.innerText), on: b.filter(x => x.getAttribute('aria-checked') === 'true').map(x => x.textContent), role: b.every(x => x.getAttribute('role') === 'radio') && !!root.querySelector('[role="radiogroup"]') }
    }, EMOJI.source)
    ok(g.n === 3 && g.small === 0 && g.cut === 0 && g.inside && g.sw <= 0 && !g.emoji && g.role && errors.length === 0, `L12 ${size} chooser: ${g.n} radios, ${g.small} under 48 px, ${g.cut} cut, all on screen ${g.inside}, scroll ${g.sw}, emoji ${g.emoji}, errors ${errors.length} ${errors[0] || ''}`)
    ok(g.on.length === 1 && g.on[0] === 'Sedang', `L12 ${size} a new child starts on Sedang (${g.on})`)
    await tap(page, '#gc-root [data-act="diff"][data-d="sulit"]'); await sleep(150)
    let d = await diffState(page); await shot(page, size + '-vs-sulit')
    ok(d.on.join() === 'Sulit' && d.saved === 'sulit', `L12 ${size} a real tap on Sulit selects it and saves it (${d.on}, saved ${d.saved})`)
    await page.keyboard.press('ArrowLeft'); await sleep(100); d = await diffState(page)
    ok(d.on.join() === 'Sedang', `L12 ${size} the Left arrow moves to Sedang (${d.on})`)
    await tap(page, '#gc-root [data-act="diff"][data-d="sulit"]'); await sleep(100)
    await tap(page, '#gc-root [data-act="list"]'); await page.waitForSelector('#gc-root [data-scr="list"]'); await tap(page, '#gc-root .gc-tcard[aria-disabled="false"]'); await page.waitForSelector('#gc-root [data-scr="vs"]')
    d = await diffState(page)
    ok(d.on.join() === 'Sulit', `L12 ${size} leaving and entering the gym again shows Sulit (${d.on})`)
    // a started duel is frozen on its level; a reload resumes it on the same one
    await tap(page, '#gc-root [data-act="start"]'); await page.waitForFunction(() => GymCard.state() && GymCard.diff() === 'sulit', { timeout: 8000 }).catch(() => {})
    const du = await page.evaluate(() => ({ diff: GymCard.diff(), saved: GymCard.save().battle && GymCard.save().battle.diff }))
    ok(du.diff === 'sulit' && du.saved === 'sulit', `L12 ${size} the duel started on Sulit and the saved duel carries it (${du.diff}, ${du.saved})`)
    await sleep(600)
    await page.reload({ waitUntil: 'networkidle2' }); await sleep(1500)
    await tap(page, '#gm-mode [data-gm="card"]'); await sleep(400)
    const lbl = await page.evaluate(() => (document.querySelector('#gc-root [data-act="resume"]') || {}).textContent)
    ok(/Sulit/.test(lbl || ''), `L12 ${size} after a reload the resume button says Sulit ("${lbl}")`)
    await tap(page, '#gc-root [data-act="resume"]'); await page.waitForFunction(() => GymCard.state(), { timeout: 8000 }).catch(() => {})
    ok((await page.evaluate(() => GymCard.diff())) === 'sulit', `L12 ${size} the reloaded duel plays on Sulit`)
    // per child: another child starts on Sedang; the first child still has Sulit after coming back
    await page.evaluate(() => { try { window.avatarScopedSet = function () {}; localStorage.setItem('dunia-active-slot', '[1,0]') } catch (e) {} }) // test race: a running duel must not save into the other child's slot while it is switched
    await page.reload({ waitUntil: 'networkidle2' }); await sleep(1500)
    await toVs(page)
    d = await diffState(page)
    ok(d.on.join() === 'Sedang', `L12 ${size} another child starts on Sedang (${d.on})`)
    await page.evaluate(() => { try { window.avatarScopedSet = function () {}; localStorage.setItem('dunia-active-slot', '[0,1]') } catch (e) {} })
    await page.reload({ waitUntil: 'networkidle2' }); await sleep(1500)
    await tap(page, '#gm-mode [data-gm="card"]'); await sleep(400)
    const back = await page.evaluate(() => GymCard.save().diff)
    ok(back === 'sulit', `L12 ${size} back on the first child: Sulit is still saved (${back})`)
    // Lawan Teman has no chooser and never calls GCAI
    await page.evaluate(() => { window.__ai = 0; const f = GCAI.choose; GCAI.choose = function () { window.__ai++; return f.apply(this, arguments) } })
    await page.evaluate(() => GymCard.open({})); await sleep(300)
    await tap(page, '#gc-root [data-act="pvp"]'); await sleep(400)
    const pv = await page.evaluate(() => ({ chooser: !!document.querySelector('#gc-root [data-act="diff"]'), scr: ((document.querySelector('#gc-root [data-scr]') || {}).dataset || {}).scr }))
    await page.evaluate(() => { GymCard._duel(TRAINERS[0].id, 'pvp') }); await sleep(1500)
    const pv2 = await page.evaluate(() => ({ ai: window.__ai, diff: GymCard.diff(), chooser: !!document.querySelector('#gc-root [data-act="diff"]') }))
    ok(!pv.chooser && !pv2.chooser && pv2.diff === null && pv2.ai === 0, `L12 ${size} Lawan Teman: no chooser (${pv.scr}), diff ${pv2.diff}, GCAI.choose called ${pv2.ai} times`)
    await page.close()
  } catch (e) { ok(false, `L12 ${size} chooser flow broke: ${String(e.message).split('\n')[0]}`) }

  // ── L9 in the browser: Sulit under a 6x CPU throttle ──
  if (want('l9')) try {
    const { page } = await open('390x844'), cdp = await page.createCDPSession()
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 })
    // a real Sulit duel start: the game makes the first (compiling) decision behind the intro, like a player would meet it
    await page.evaluate(() => { GymCard.open({}); GymCard.save().diff = 'sulit'; GymCard._duel(TRAINERS[0].id, 'adv') }); await sleep(1500)
    const r = await page.evaluate(() => {
      const E = GCEngine, C = GCCards, ts = [], TIER = { base: 1, final: 2, mega: 3 }
      for (let s = 1; s <= 8; s++) {
        const tr = TRAINERS[(s * 13) % TRAINERS.length], pk = PLAYER_PACKAGES[s % PLAYER_PACKAGES.length]
        let st = E.create({ seed: 900 + s, p1: { name: 'K', team: pk.team, tier: TIER[pk.tier] || 1 }, p2: { name: tr.name, team: tr.team, tier: 2, sig: true }, gymType: C.mainType(tr.team) }), k = 0
        while (st.phase !== 'over' && k++ < 3000) {
          let cmd
          if (st.active === 0) cmd = E.ai(st, 'penantang', 0.8, [4500, 9500])
          else { const t = performance.now(); cmd = E.ai(st, 'penantang', undefined, undefined, 'sulit'); ts.push(performance.now() - t) }
          st = E.apply(st, cmd).state
        }
      }
      ts.sort((a, b) => a - b); return { n: ts.length, p50: ts[ts.length >> 1], p95: ts[Math.floor(ts.length * 0.95)], max: ts[ts.length - 1], guards: GCAI.guards() }
    })
    ok(r.n > 100 && r.p95 <= 50 && r.max <= 120 && r.guards === 0, `L9 Chrome 390x844, CPU throttled 6x: Sulit decision p50 ${r.p50.toFixed(1)} ms, p95 ${r.p95.toFixed(1)} ms (<= 50), max ${r.max.toFixed(1)} ms (<= 120) over ${r.n}; clock guard fired ${r.guards}`)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await page.close()
  } catch (e) { ok(false, `L9 throttled timing broke: ${String(e.message).split('\n')[0]}`) }

  // ── L13 / L15: the enemy attack shows the same effect as the child's ──
  if (want('l13')) try {
    const { page } = await open('390x844')
    await page.evaluate(() => { window.__rec = []; const P = VFX.Poke, f = P.signature; P.signature = function (type, from, to, o) { const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), r = f.apply(this, arguments); window.__rec.push({ type, conn: from.isConnected && to.isConnected, fy: a.top + a.height / 2, ty: b.top + b.height / 2, miss: !!(o && o.miss), r: r && { kind: r.kind, nodes: r.nodes, landMs: r.landMs, ms: r.ms } }); return r }; GymCard.open({}); GymCard._duel(TRAINERS[0].id, 'adv') })
    await page.waitForFunction(() => GymCard.state() && GymCard.state().active === 0 && !GymCard.busy() && GymCard.state().phase === 'turn', { timeout: 25000 })
    const ready = await page.evaluate(() => VFX.Poke.ready())
    const TYPES = ['fire', 'water', 'electric', 'grass', 'psychic', 'dark']
    const TIERS = { hit: { dmg: 3, speed: 1, glancing: false, superEff: false, ko: false }, big: { dmg: 8, speed: 2, glancing: false, superEff: true, ko: false }, miss: { dmg: 1, speed: 0, glancing: true, superEff: false, ko: false }, ko: { dmg: 8, speed: 2, glancing: false, superEff: false, ko: true } }
    const bad = [], seen = {}
    for (const type of TYPES) for (const tier of Object.keys(TIERS)) for (const p of [0, 1]) {
      const rec = await page.evaluate(async (type, tier, p, T) => {
        window.__rec.length = 0
        GymCard._set(s => { for (const q of [0, 1]) { const id = s.cards[s.players[q].active.inst]; s.defs[id] = Object.assign({}, s.defs[id], { type }) } })
        await new Promise(r => setTimeout(r, 450))   // the table settles (the game renders, waits ~0.5 s, then plays the hit), so the cards the hit reads are the ones that stay
        const st = GymCard.state(), A = st.players[p].active, D = st.players[1 - p].active
        const ev = { t: 'attack', p, card: A.inst, attack: 0, name: 'x', correct: !T.glancing, glancing: T.glancing, breakdown: { superEff: T.superEff, speed: T.speed }, dmg: T.dmg, absorbed: 0, hpBefore: D.hp, hpAfter: T.ko ? 0 : D.hp, target: D.inst, lp: 30, combo: 0, star: 0 }
        await GymCard._hit(ev)
        return window.__rec.slice()
      }, type, tier, p, TIERS[tier])
      const last = rec[rec.length - 1]; seen[type + '/' + tier + '/' + p] = last
      if (!last || !last.r) bad.push(`${type}/${tier}/p${p}`)
    }
    const diffs = []
    for (const type of TYPES) for (const tier of Object.keys(TIERS)) {
      const a = seen[type + '/' + tier + '/0'], b = seen[type + '/' + tier + '/1']; if (!a || !b || !a.r || !b.r) continue
      if (a.r.kind !== b.r.kind || a.r.nodes !== b.r.nodes || a.r.landMs !== b.r.landMs) diffs.push(`${type}/${tier}: child ${a.r.kind}/${a.r.nodes}/${a.r.landMs} vs enemy ${b.r.kind}/${b.r.nodes}/${b.r.landMs}`)
    }
    ok(ready && bad.length === 0 && diffs.length === 0, `L13 ${TYPES.length} types x 4 results x 2 sides: the enemy's effect equals the child's (kind, nodes, landMs); ${bad.length} sides without a signature ${bad.slice(0, 2)}, ${diffs.length} differ ${diffs.slice(0, 2)}`)
    const all = Object.entries(seen).filter(([, x]) => x && x.r)
    const dirList = all.filter(([k, x]) => (k.endsWith('/0') ? !(x.fy > x.ty) : !(x.fy < x.ty))), dirBad = dirList.length
    ok(all.length > 40 && dirBad === 0, `L13 direction: the child fires bottom to top, the enemy top to bottom (${dirBad} wrong of ${all.length}) ${dirList.slice(0, 3).map(([k, x]) => k + ' from.y ' + Math.round(x.fy) + ' to.y ' + Math.round(x.ty) + ' connected ' + x.conn)}`)
    const missOnes = Object.entries(seen).filter(([k]) => /\/miss\//.test(k))
    ok(missOnes.length === TYPES.length * 2 && missOnes.every(([, x]) => x && x.miss && x.r && x.r.nodes >= 1), `L13 a miss still flies: all ${missOnes.length} misses (child and enemy) play a projectile with >= 1 node (min ${Math.min(...missOnes.map(([, x]) => (x && x.r) ? x.r.nodes : 0))})`)
    await page.close()
    const rd = await open('390x844', { reduced: true })
    await rd.page.evaluate(() => { window.__rec = []; const P = VFX.Poke, f = P.signature; P.signature = function () { const r = f.apply(this, arguments); window.__rec.push(r); return r }; GymCard.open({}); GymCard._duel(TRAINERS[0].id, 'adv') })
    await rd.page.waitForFunction(() => GymCard.state() && GymCard.state().active === 0 && !GymCard.busy() && GymCard.state().phase === 'turn', { timeout: 25000 })
    const rr = []
    for (const p of [0, 1]) rr.push(await rd.page.evaluate(async p => { window.__rec.length = 0; const st = GymCard.state(), A = st.players[p].active, D = st.players[1 - p].active
      await GymCard._hit({ t: 'attack', p, card: A.inst, attack: 0, name: 'x', correct: true, glancing: false, breakdown: { superEff: true, speed: 2 }, dmg: 8, absorbed: 0, hpBefore: D.hp, hpAfter: D.hp, target: D.inst, lp: 30, combo: 0, star: 0 }); return window.__rec.slice(-1)[0] }, p))
    // PRD-105 (v66.29, owner rule: gentler, not absent): reduced motion is the gentle attack, it flies and lands (was a fade)
    ok(rr.every(x => x && x.kind === 'gentle' && x.ms <= 900), `L15 reduced motion: child and enemy both get ${rr.map(x => x && x.kind + '/' + x.nodes + '/' + x.ms).join(' , ')} (gentle flight, <= 900 ms)`)
    await rd.page.close()
  } catch (e) { ok(false, `L13/L15 enemy effect broke: ${String(e.message).split('\n')[0]}`) }

  // ── R1-R4, R6: the prize of a won gym is six cards ──
  for (const size of want('r') ? ['390x844', '1000x657', '844x390', '320x568'] : []) try {
    const { page, errors } = await open(size)
    await toVs(page); await tap(page, '#gc-root [data-act="start"]')
    await page.waitForFunction(() => GymCard.state() && GymCard.state().players, { timeout: 8000 })
    await page.waitForFunction(() => !GymCard.busy(), { timeout: 15000 }).catch(() => {})
    const tid = await page.evaluate(() => GymCard.save().battle.tid)
    const info = () => page.evaluate(t => { const a = GymCard.save().album || {}, team = [...new Set(TRAINERS.find(x => x.id === t).team.map(m => m.slug))]; return { owned: Object.keys(a).length, sum: Object.values(a).reduce((x, y) => x + y, 0), unowned: team.filter(s => !a[s]).length } }, tid)
    const fresh = async () => { await page.evaluate(() => GymCard.open({})); await sleep(250); await page.evaluate(t => { GymCard._duel(t, 'adv') }, tid); await page.waitForFunction(() => GymCard.state() && !GymCard.busy(), { timeout: 15000 }).catch(() => {}) }
    const b0 = await info()
    await page.evaluate(() => { const st = GymCard.state(); st.phase = 'over'; st.winner = 1; GymCard._result() }); await sleep(300)
    ok((await info()).sum === b0.sum, `R3 ${size} a lost duel gives no card (album sum ${b0.sum})`)
    await fresh()
    await page.evaluate(() => { const st = GymCard.state(); st.phase = 'over'; st.winner = null; GymCard._result() }); await sleep(300)
    ok((await info()).sum === b0.sum, `R3 ${size} a drawn duel gives no card`)
    await fresh()
    await page.evaluate(() => { const st = GymCard.state(); st.phase = 'over'; st.winner = 0; st.players[0].right = 4; st.players[0].wrong = 0; GymCard._result(); GymCard._result() })
    await page.waitForSelector('#gc-root [data-scr="pack"]', { timeout: 12000 })
    await shot(page, size + '-pack-sealed')
    const sealed = await page.evaluate(() => ({ label: (document.querySelector('#gc-root .gc-seal-body small') || {}).textContent, cards: document.querySelectorAll('#gc-root .gc-pk-card').length }))
    await tap(page, '#gc-root .gc-seal')
    await page.waitForFunction(() => document.querySelectorAll('#gc-root .gc-pk-card').length >= 3, { timeout: 5000 }).catch(() => {})
    await sleep(900); await shot(page, size + '-pack-closed')
    const b1 = await info()
    const lay = await page.evaluate(() => {
      const cs = [...document.querySelectorAll('#gc-root .gc-pk-card')], R = cs.map(c => c.getBoundingClientRect())
      return { n: cs.length, down: cs.filter(c => !c.classList.contains('open')).length, inside: R.every(r => r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight), minW: Math.min(...R.map(r => r.width)), minH: Math.min(...R.map(r => r.height)), sw: document.documentElement.scrollWidth - innerWidth }
    })
    const want = Math.min(3, b0.unowned) + 3
    ok(sealed.label === '6 kartu' && sealed.cards === 0 && lay.n === 6 && lay.down === 6 && b1.sum - b0.sum === 6, `R1/R4 ${size} a won gym: envelope "${sealed.label}", ${lay.n} cards face down, album sum +${b1.sum - b0.sum} after two result() calls (want exactly 6)`)
    ok(b1.owned - b0.owned === want, `R1 ${size} new species +${b1.owned - b0.owned} = min(3, team not owned ${b0.unowned}) + 3 = ${want}`)
    ok(lay.inside && lay.sw <= 0 && lay.minW >= 48 && lay.minH >= 48, `R6 ${size} pack screen: 6 cards inside the screen ${lay.inside} (smallest ${Math.round(lay.minW)}x${Math.round(lay.minH)} px), scroll ${lay.sw}`)
    for (let i = 0; i < 6; i++) { await tap(page, `#gc-root .gc-pk-card[data-i="${i}"]`); await sleep(240) }
    await page.waitForSelector('#gc-root [data-act="pk-done"]', { timeout: 5000 }).catch(() => {}); await sleep(900); await shot(page, size + '-pack-open')
    const fin = await page.evaluate(() => ({ open: document.querySelectorAll('#gc-root .gc-pk-card.open').length, done: !!document.querySelector('#gc-root [data-act="pk-done"]'), alb: !!document.querySelector('#gc-root .gc-dock [data-act="album"]'),
      small: [...document.querySelectorAll('#gc-root .gc-dock button')].filter(b => { const r = b.getBoundingClientRect(); return r.height < 47.5 || r.width < 47.5 }).length }))
    ok(fin.open === 6 && fin.done && fin.alb && fin.small === 0 && errors.length === 0, `R6 ${size} six real taps open all six; Selesai ${fin.done}, Buku Kartu ${fin.alb}, ${fin.small} small buttons, page errors ${errors.length} ${errors[0] || ''}`)
    if (size === '390x844') {
      // R2: kept per child: after a reload the first child still has the six, the other child's album is untouched
      await page.evaluate(() => { try { localStorage.setItem('dunia-active-slot', '[1,0]') } catch (e) {} })
      await page.reload({ waitUntil: 'networkidle2' }); await sleep(1500)
      await tap(page, '#gm-mode [data-gm="card"]'); await sleep(400)
      const sumB = await page.evaluate(() => Object.values(GymCard.save().album || {}).reduce((x, y) => x + y, 0))
      await page.evaluate(() => { try { localStorage.setItem('dunia-active-slot', '[0,1]') } catch (e) {} })
      await page.reload({ waitUntil: 'networkidle2' }); await sleep(1500)
      await tap(page, '#gm-mode [data-gm="card"]'); await sleep(400)
      const sumA2 = await page.evaluate(() => Object.values(GymCard.save().album || {}).reduce((x, y) => x + y, 0))
      ok(sumA2 === b1.sum && sumA2 - b0.sum === 6 && sumB < b1.sum, `R2 per child: child A keeps ${b0.sum} + 6 = ${sumA2} after a reload; child B's album has ${sumB} cards`)
    }
    await page.close()
  } catch (e) { ok(false, `R1-R6 ${size} prize flow broke: ${String(e.message).split('\n')[0]}`) }
  await browser.close()
}
