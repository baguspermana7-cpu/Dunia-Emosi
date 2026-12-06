// PRD-70A node test: the adult placement test and daily plan (games/data/adult-plan.js) over the word bank.
// D1  yes to every word of levels 1-3 (ranks 1-2,000) and half of level 4, no after, no made-up word -> estimate in
//     2,500-3,500 and start at level 4; the same answers plus yes to made-up words give a lower estimate
// D1b the items: 10 single words per shipped level + 20 made-up words, no duplicate, each real word in its level,
//     the same seed gives the same items
// D1c the made-up words are in no English dictionary on this machine, not in the bank and not in the topic words
// D2  daily: 20 words, unseen, from the start level on, in rank order
// --mutate: the guess correction is switched off, D1's lower estimate must go red
import fs from 'node:fs'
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
globalThis.window = globalThis   // english-vocab.js registers on window; set only now, the bank loads node-style without it
require(path.resolve('games/data/english-vocab.js'))
const P = globalThis.AdultPlan
if (MUT) { const real = P.estimate; P.estimate = (list, yes, sh) => real(list.filter(x => x.real), yes, sh) }   // no guess correction

const it = P.items(B, S, 7)
const yes = {}
it.forEach(x => { if (x.real && x.level <= 3) yes[x.en] = true })
it.filter(x => x.real && x.level === 4).slice(0, 5).forEach(x => { yes[x.en] = true })
const a = P.estimate(it, yes, S)
ok(a.known >= 2500 && a.known <= 3500 && a.start === 4, `D1 levels 1-3 known, half of level 4: estimate ${a.known}, start level ${a.start} (want 2,500-3,500, level 4)`)
const guess = Object.assign({}, yes); P.PSEUDO.slice(0, 4).forEach(w => { guess[w] = true })
const b2 = P.estimate(it, guess, S)
ok(b2.known < a.known && b2.falseYes === 0.2, `D1 4 of 20 made-up words answered yes: estimate ${b2.known} < ${a.known}, guess rate ${b2.falseYes}`)
const none = P.estimate(it, {}, S), all = P.estimate(it, Object.fromEntries(it.filter(x => x.real).map(x => [x.en, true])), S)
ok(none.known === 0 && none.start === 1 && all.known === S.reduce((x, y) => x + y, 0) && all.start === S.length, `D1 bounds: all no = ${none.known} start ${none.start}; all real yes = ${all.known} start ${all.start}`)

const real = it.filter(x => x.real), uniq = new Set(it.map(x => x.en))
const inLevel = real.every(x => { const w = B.lookup(x.en); return w && w.level === x.level })
const perLevel = S.map((_, i) => real.filter(x => x.level === i + 1).length)
const same = JSON.stringify(P.items(B, S, 7)) === JSON.stringify(it), other = JSON.stringify(P.items(B, S, 8)) !== JSON.stringify(it)
ok(it.length === S.length * 10 + 20 && uniq.size === it.length && inLevel && perLevel.every(n => n === 10) && same && other,
  `D1b ${it.length} items (${perLevel.join('/')} real per level + ${it.length - real.length} made-up), duplicates ${it.length - uniq.size}, every real word in its level ${inLevel}, seed stable ${same}, other seed differs ${other}`)

const dict = new Set()
for (const f of ['/usr/share/dict/american-english', '/usr/share/dict/british-english']) if (fs.existsSync(f)) fs.readFileSync(f, 'utf8').split('\n').forEach(w => dict.add(w.trim().toLowerCase()))
const topic = new Set(globalThis.EnglishVocab.words.map(r => r[0].toLowerCase()))
const realHit = P.PSEUDO.filter(w => dict.has(w) || B.lookup(w) || topic.has(w))
// the CI runner has no /usr/share/dict: there the bank and topic words are checked and the run says the dictionary
// part was skipped; off CI a missing dictionary fails, so the full check runs before every release
const dictOk = dict.size > 50000 || (process.env.CI && dict.size === 0)
ok(dictOk && realHit.length === 0 && new Set(P.PSEUDO).size === 20, `D1c ${P.PSEUDO.length} made-up words, ${dict.size ? dict.size + ' dictionary words' : 'no dictionary on this machine (CI: bank and topic words only)'} checked, found real: ${realHit.join(' ') || 'none'}`)

const order = B.words({ audience: 'dewasa' }).sort((x, y) => x.rank - y.rank)
const seen = new Set(order.filter(w => w.level === 4).slice(0, 7).map(w => w.en))
const d = P.daily(order, en => seen.has(en), 4, 20)
const ranks = d.map(w => w.rank)
ok(d.length === 20 && d.every(w => w.level >= 4 && !seen.has(w.en)) && ranks.every((r, i) => !i || r > ranks[i - 1]),
  `D2 daily: ${d.length} words, first "${d[0] && d[0].en}" rank ${ranks[0]}, all level >= 4, none seen, rank order ${ranks.every((r, i) => !i || r > ranks[i - 1])}`)

console.log(`test-prd70-adult: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
