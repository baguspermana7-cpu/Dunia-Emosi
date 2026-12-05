// PRD-63 B2 — G28 Stinky & Dirty level 2 and 3 cards + gating. Pure node, no browser.
//   node tools/test-prd63b-stinky.mjs            laws 1-4 (prints PASS/FAIL per law, exit 1 on any FAIL)
//   node tools/test-prd63b-stinky.mjs --mutate   removes the gate in this run's copy of sd-session.js: law 4 MUST fail
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { spawnSync } from 'node:child_process'
const ROOT = path.resolve(new URL('.', import.meta.url).pathname, '..')
const MUTATE = process.argv.includes('--mutate')
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8')
const ctx = { location: { pathname: '/Dunia-Emosi/games/stinky-dirty.html' } }; ctx.window = ctx
vm.runInNewContext(rd('games/data/sd-cards.js'), ctx)
vm.runInNewContext(rd('games/data/sd-cards-l23.js'), ctx)
let sess = rd('games/sd-session.js')
if (MUTATE) {
  const gate = 'if (!level || level <= 1) return true'
  if (!sess.includes(gate)) { console.log('FAIL mutate: gate line not found in sd-session.js'); process.exit(1) }
  sess = sess.replace(gate, 'return true')   // gate removed: every level is always eligible
}
vm.runInNewContext(sess, ctx)
const { WORLDS, CARDS } = ctx.SDCards
const S = ctx.SDSession
const wk = WORLDS.map(w => w.key)
const L = n => CARDS.filter(c => c.level === n)
let failed = 0
const law = (n, ok, msg) => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'} law ${n}: ${msg}`) }

// ── law 1: counts ────────────────────────────────────────────────────────────
{
  const per = []
  let ok = L(1).length === 72 && L(2).length >= 24 && L(3).length >= 24
  for (const w of wk) for (const n of [2, 3]) {
    const k = CARDS.filter(c => c.world === w && c.level === n).length
    per.push(`${w}:L${n}=${k}`); if (k < (n === 2 ? 8 : 4)) ok = false   // level 2 needs 8 per world, or the gate to level 3 (8 right) could never open
  }
  const ids = CARDS.map(c => c.id)
  if (new Set(ids).size !== ids.length) ok = false
  if (!L(2).every(c => /^[A-Z]{3}-L2-\d\d$/.test(c.id)) || !L(3).every(c => /^[A-Z]{3}-L3-\d\d$/.test(c.id))) ok = false
  law(1, ok, `L1=${L(1).length} L2=${L(2).length} L3=${L(3).length} unique ids=${new Set(ids).size}/${ids.length} · ${per.join(' ')}`)
}

// ── law 2: validator + sprite/archetype/scene reuse from the same world's level 1 ──
{
  const r = spawnSync(process.execPath, [path.join(ROOT, 'tools/sd-validate-cards.mjs')], { encoding: 'utf8' })
  const last = (r.stdout.trim().split('\n').pop() || '').trim()
  const sprites = c => [].concat((c.beats || []).map(b => b.s), (c.options || []).map(o => o.s), (c.left || []).map(o => o.s), (c.right || []).map(o => o.s), c.target ? [c.target.s] : []).filter(Boolean)
  const base = {}
  for (const c of L(1)) { const b = base[c.world] = base[c.world] || { sp: new Set(), ar: new Set(), sc: new Set() }; sprites(c).forEach(s => b.sp.add(s)); b.ar.add(c.archetype); b.sc.add(c.scene) }
  const bad = []
  const BEATS = new Set(['show', 'say', 'move', 'hop', 'hide', 'cover', 'wait'])
  for (const c of CARDS.filter(c => c.level > 1)) {
    const b = base[c.world]
    if (!b.ar.has(c.archetype)) bad.push(`${c.id}: archetype ${c.archetype}`)
    if (!b.sc.has(c.scene)) bad.push(`${c.id}: scene ${c.scene}`)
    for (const s of sprites(c)) if (!s.startsWith('shape:') && !s.startsWith('text:') && !b.sp.has(s)) bad.push(`${c.id}: sprite ${s}`)
    for (const bt of c.beats) if (!BEATS.has(bt.t)) bad.push(`${c.id}: beat ${bt.t}`)
  }
  console.log(`  validator last line: ${last} (exit ${r.status})`)
  bad.slice(0, 8).forEach(x => console.log('  ' + x))
  law(2, r.status === 0 && /ALL PASS/.test(last) && bad.length === 0, `validator exit ${r.status}, ${bad.length} sprite/archetype/scene/beat violations`)
}

// ── law 3: answer integrity ──────────────────────────────────────────────────
{
  const bad = []
  for (const c of CARDS.filter(c => c.level > 1)) {
    const o = c.options || [], a = c.answer, id = c.id
    const labels = o.map(x => x.l)
    const perm = x => Array.isArray(x) && new Set(x).size === x.length && x.every(i => Number.isInteger(i) && i >= 0)
    switch (c.archetype) {
      case 'choice': case 'image':
        if (!(Number.isInteger(a) && a >= 0 && a < o.length)) bad.push(`${id}: answer index`)
        else if (labels.filter(l => l === labels[a]).length !== 1) bad.push(`${id}: correct label not unique`)
        if (o.length < 2 || o.length > 4) bad.push(`${id}: ${o.length} options`)
        break
      case 'multi':
        if (!perm(a) || !a.every(i => i < o.length) || a.length < 2 || a.length >= o.length) bad.push(`${id}: multi answer`); break
      case 'sequence':
        if (!perm(a) || a.length !== o.length || !a.every(i => i < o.length) || !a.some((v, i) => v !== i)) bad.push(`${id}: sequence answer`); break
      case 'match':
        if (!perm(a) || a.length !== c.left.length || c.left.length !== c.right.length || !a.every(i => i < c.right.length)) bad.push(`${id}: match answer`); break
      case 'find':
        if (!c.targets.includes(a) || c.targets.filter(t => t === a).length !== 1 || !c.targets.every(t => c.beats.some(b => b.id === t))) bad.push(`${id}: find target`); break
      case 'count':
        if (!Number.isInteger(a) || a < 0 || a > 20) bad.push(`${id}: count answer`); break
      case 'drag':
        if (!perm(a) || !a.every(i => i < o.length) || a.length >= o.length) bad.push(`${id}: drag answer`); break
    }
    if (c.hints.length !== 2 || !c.story.length || !c.explain) bad.push(`${id}: hints/story/explain`)
  }
  bad.slice(0, 8).forEach(x => console.log('  ' + x))
  law(3, bad.length === 0, `${L(2).length + L(3).length} new cards checked, ${bad.length} problems`)
}

// ── law 4: gating (pure, deterministic by seed) ─────────────────────────────
{
  const SEEDS = 200
  const hist = (world, level, n) => {
    const h = {}
    CARDS.filter(c => c.world === world && c.level === level).slice(0, n).forEach(c => { h[c.id] = { seen: 1, right: 1, helped: 0, last: 1 } })
    return h
  }
  const tally = (world, history) => {
    const t = { 1: 0, 2: 0, 3: 0 }
    for (let s = 1; s <= SEEDS; s++) S.build(CARDS, world, { seed: s, history }).forEach(c => { t[c.level]++ })
    return t
  }
  const out = {}
  let a = true, b = true, c = true, d = true, e = true
  for (const w of wk) {
    const t0 = tally(w, {}); out[w] = t0
    if (t0[2] + t0[3] !== 0) a = false
    const t7 = tally(w, hist(w, 1, 7)); if (t7[2] + t7[3] !== 0) e = false          // 7 is not enough
    const t8 = tally(w, hist(w, 1, 8)); if (!(t8[2] > 0 && t8[3] === 0)) b = false
    const t2 = tally(w, hist(w, 2, 8)); if (!(t2[3] > 0)) c = false
    const again = tally(w, hist(w, 1, 8)); if (JSON.stringify(again) !== JSON.stringify(t8)) d = false   // deterministic
  }
  console.log(`  empty history, ${SEEDS} seeds x 6 worlds: cards of level>1 = ${wk.reduce((n, w) => n + out[w][2] + out[w][3], 0)}`)
  law(4, a && b && c && d && e, `empty->0 above L1: ${a}; 7 right->none: ${e}; 8 L1 right->L2 yes, L3 no: ${b}; 8 L2 right->L3 yes: ${c}; deterministic: ${d}`)
}

console.log(failed ? `\n${failed} LAW(S) FAILED${MUTATE ? ' (expected: gate removed)' : ''}` : '\nALL LAWS PASS')
process.exit(failed ? 1 : 0)
