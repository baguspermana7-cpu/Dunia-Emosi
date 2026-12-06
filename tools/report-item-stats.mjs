#!/usr/bin/env node
// PRD-72 P1: the question-quality report for authors, from an exported item-stats JSON.
// Export on the device: copy localStorage 'dunia-item-stats' (or run DuniaItemStats.export() in the console) to a file.
// Lists items that are too easy (p > .95), too hard (p < .25) or ambiguous (>= 40 % of the wrong answers on one
// distractor), each with n >= 8 (rules: games/data/item-stats.js RULES). The report never edits a bank: the author does.
// Run: node tools/report-item-stats.mjs <export.json> [--json]
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const IS = createRequire(import.meta.url)(path.join(ROOT, 'games/data/item-stats.js'))
const file = process.argv.slice(2).find(a => !a.startsWith('--'))
if (!file) { console.error('usage: node tools/report-item-stats.mjs <export.json> [--json]'); process.exit(2) }
let raw
try { raw = JSON.parse(fs.readFileSync(file, 'utf8')) } catch (e) { console.error('cannot read ' + file + ': ' + e.message); process.exit(2) }
if (!raw || raw.v !== 1 || !Array.isArray(raw.items)) { console.error(file + ' is not an item-stats export ({v:1, items:[...]})'); process.exit(2) }
const r = IS.analyze(raw)
if (process.argv.includes('--json')) { console.log(JSON.stringify({ tooEasy: r.tooEasy, tooHard: r.tooHard, ambiguous: r.ambiguous, items: r.items }, null, 2)); process.exit(0) }
const pct = x => Math.round(x * 100) + ' %'
console.log(`item-stats: ${r.items} items; rules n >= ${r.rules.minN}, easy p > ${r.rules.easy}, hard p < ${r.rules.hard}, ambiguous >= ${pct(r.rules.ambiguous)} of >= ${r.rules.minWrong} wrong and ${r.rules.lead}x the next distractor`)
console.log(`too easy (${r.tooEasy.length}):`)
for (const v of r.tooEasy) console.log(`  ${v.id}  n ${v.n}  right first try ${pct(v.p)}  b ${v.b}`)
console.log(`too hard (${r.tooHard.length}):`)
for (const v of r.tooHard) console.log(`  ${v.id}  n ${v.n}  right first try ${pct(v.p)}  b ${v.b}`)
console.log(`ambiguous (${r.ambiguous.length}):`)
for (const v of r.ambiguous) console.log(`  ${v.id}  n ${v.n}  "${v.distractor}" took ${pct(v.share)} of ${v.n - v.ok} wrong answers`)
