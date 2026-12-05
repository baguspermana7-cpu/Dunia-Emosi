#!/usr/bin/env node
// PRD-58 A2 (PRD-63 63F): inside one tier the levels are no longer the same: the upper half plays more rounds.
// Pure node: DIFF, levelCount, levelDiff and diffRow are cut out of game.js and run alone.
//   node tools/test-prd58a-levels.mjs [--mutate]
import fs from 'node:fs'
let src = fs.readFileSync(new URL('../game.js', import.meta.url), 'utf8')
if (process.argv.includes('--mutate')) src = src.replace('return pos<Math.floor(a/2)?b:', 'return true?b:')
const cut = (re) => { const m = src.match(re); if (!m) throw new Error('not found: ' + re); return m[0] }
const code = cut(/const DIFF = \{[\s\S]*?\n\}; function diffRow\(k\)\{[^\n]*?\} \} (?=\/\/)/) + '\n' + cut(/function levelCount\(g\) \{[^\n]*\}/) + '\n' + cut(/function levelDiff\(g, lv\) \{[^\n]*\}/)
const state = { currentGame: 3, selectedLevelNum: 1 }
const api = new Function('state', code + '\nreturn { DIFF, levelCount, levelDiff, diffRow }')(state)
let bad = 0
const law = (ok, m) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + m) }
const row = (g, lv) => { state.currentGame = g; state.selectedLevelNum = lv; return api.diffRow(api.levelDiff(g, lv)) }
const rows = [3, 7, 8].map(g => ({ g, r1: row(g, 1), r7: row(g, 7) }))
law(rows.every(x => api.levelDiff(x.g, 1) === api.levelDiff(x.g, 7) && (x.r1.rounds !== x.r7.rounds || x.r1.choices !== x.r7.choices)), '1 level 1 and level 7 share a tier and differ: ' + rows.map(x => `G${x.g} ${x.r1.rounds}r/${x.r1.choices}c vs ${x.r7.rounds}r/${x.r7.choices}c`).join(', '))
let mono = true, cap = true, seq = []
for (let lv = 1; lv <= 20; lv++) { const r = row(3, lv); seq.push(r.rounds); if (r.rounds > 12 || r.choices > 6) cap = false; if (lv > 1 && api.levelDiff(3, lv) === api.levelDiff(3, lv - 1) && r.rounds < row(3, lv - 1).rounds) mono = false }
law(mono && cap, '2 rounds never fall inside a tier and never pass 12 (levels 1-20: ' + seq.join(' ') + ')')
law(api.DIFF.easy.rounds === 6 && api.DIFF.medium.rounds === 10 && api.DIFF.hard.rounds === 12, '3 the base table is unchanged (6, 10, 12)')
const sites = src.split('\n').map((l, i) => /diffRow\(/.test(l) && !/function diffRow/.test(l) ? i + 1 : 0).filter(Boolean)
law(sites.length === 3, '4 G3, G7 and G8 read their row through diffRow: game.js lines ' + sites.join(', '))
law(src.split('\n').length - 1 === 10283, '5 game.js keeps 10283 lines')
console.log(bad ? `prd58a-levels: ${bad} FAILED` : 'ALL PASS')
process.exit(bad ? 1 : 0)
