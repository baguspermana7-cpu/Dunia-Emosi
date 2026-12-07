// PRD-70A2 node test: the adult placement test (meaning choice) and daily plan (games/data/adult-plan.js).
// M1  items: 8 per shipped level, in level order, 4 different options each, exactly one is the answer, no wrong
//     option shares a word with the answer, the same seed gives the same items
// M2  scoring: right on levels 1-3 and "Belum tahu" after -> 2,000, start level 4; blind guessing (1 in 4 right)
//     on every level -> under 500; turning a skip into a wrong answer never raises the estimate
// M3  early stop: "Belum tahu" from level 3 on stops the test after level 4 (32 items, not 48)
// D2  daily: 20 words, unseen, from the start level on, in rank order
// --mutate: the guess correction is switched off (wrong answers count as skips); M2's guessing law must go red
import path from 'node:path'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const MUT = process.argv.includes('--mutate')
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok  ' + m) } else { fail++; console.log('  ✗  ' + m) } }
require(path.resolve('games/data/english-bank.js'))
require(path.resolve('games/data/vocab/shipped.js'))
require(path.resolve('games/data/adult-plan.js'))
const B = globalThis.EnglishBank, S = globalThis.EnglishBankShipped.levels
for (let l = 1; l <= S.length; l++) await B.load(l)
const P = globalThis.AdultPlan
if (MUT) { const real = P.estimate; P.estimate = (list, ans, sh) => real(list, Object.fromEntries(Object.entries(ans).map(([k, v]) => [k, v === 'wrong' ? 'skip' : v])), sh) }

const it = P.items(B, S, 7)
const toks = s => String(s).toLowerCase().split(/[^a-zÀ-ɏ]+/).filter(t => t.length >= 3)
const per = S.map((_, i) => it.filter(x => x.level === i + 1).length)
const ordered = it.every((x, i) => !i || x.level >= it[i - 1].level)
const badOpts = it.filter(x => x.opts.length !== 4 || new Set(x.opts).size !== 4 || x.opts.filter(o => o === x.answer).length !== 1 ||
  x.opts.some(o => o !== x.answer && toks(o).some(t => toks(x.answer).includes(t))) || (B.lookup(x.en) || {}).id !== x.answer)
const same = JSON.stringify(P.items(B, S, 7)) === JSON.stringify(it), other = JSON.stringify(P.items(B, S, 8)) !== JSON.stringify(it)
ok(per.every(n => n === 8) && ordered && !badOpts.length && same && other,
  `M1 ${it.length} items (${per.join('/')} per level), level order ${ordered}, items with a bad option set ${badOpts.length}${badOpts[0] ? ' e.g. ' + badOpts[0].en + ': ' + badOpts[0].opts.join(' / ') : ''}, seed stable ${same}, other seed differs ${other}`)
console.log('      e.g. ' + it.filter(x => x.level === 4).slice(0, 2).map(x => `${x.en}: ${x.opts.join(' / ')} (answer ${x.answer})`).join('; '))

const ans3 = {}; it.forEach(x => { ans3[x.en] = x.level <= 3 ? 'right' : 'skip' })
const a = P.estimate(it, ans3, S)
ok(a.known === 2000 && a.start === 4, `M2 right on levels 1-3, "Belum tahu" after: estimate ${a.known}, start level ${a.start} (want 2000, 4)`)
const guess = {}; it.forEach((x, i) => { guess[x.en] = i % 4 === 0 ? 'right' : 'wrong' })
const g = P.estimate(it, guess, S)
ok(g.known < 500, `M2 blind guessing, 1 in 4 right on every level: estimate ${g.known} (want under 500)`)
let rises = 0
for (const x of it) { const w = Object.assign({}, ans3); if (w[x.en] !== 'skip') continue; w[x.en] = 'wrong'; if (P.estimate(it, w, S).known > a.known) rises++ }
ok(rises === 0, `M2 a skip turned into a wrong answer raises the estimate ${rises} times (want 0)`)

const ans2 = {}; let asked = 0
for (let i = 0; i < it.length; i++) { ans2[it[i].en] = it[i].level <= 2 ? 'right' : 'skip'; asked++; if (P.stopAfter(it, ans2, i)) break }
const e2 = P.estimate(it, ans2, S)
ok(asked === 32 && e2.known === 1000 && e2.start === 3, `M3 "Belum tahu" from level 3: stopped after ${asked} items (want 32), estimate ${e2.known}, start ${e2.start}`)
let full = 0; for (let i = 0; i < it.length; i++) { full++; if (P.stopAfter(it, ans3, i)) break }
ok(full === 40, `M3 right through level 3: the test runs ${full} items (stops after level 5, want 40)`)

const order = B.words({ audience: 'dewasa' }).sort((x, y) => x.rank - y.rank)
const seen = new Set(order.filter(w => w.level === 4).slice(0, 7).map(w => w.en))
const d = P.daily(order, en => seen.has(en), 4, 20)
const ranks = d.map(w => w.rank)
ok(d.length === 20 && d.every(w => w.level >= 4 && !seen.has(w.en)) && ranks.every((r, i) => !i || r > ranks[i - 1]),
  `D2 daily: ${d.length} words, first "${d[0] && d[0].en}" rank ${ranks[0]}, all level >= 4, none seen, rank order ${ranks.every((r, i) => !i || r > ranks[i - 1])}`)

console.log(`test-prd70-adult: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
