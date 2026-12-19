#!/usr/bin/env node
// PRD-63 E6: the browser gates of tools/ci-verify.sh split over parallel CI jobs lose nothing and repeat nothing.
// Runs the real run() function over the real gate lines with CI_DRY=1 (nothing is launched).
//   node tools/test-ci-shards.mjs            laws
//   node tools/test-ci-shards.mjs --mutate   a gate line that bypasses run() must fail law 1
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { plan, SHARDS } from './ci-shard-plan.mjs'
const N = SHARDS
let src = fs.readFileSync(new URL('./ci-verify.sh', import.meta.url), 'utf8')
if (process.argv.includes('--mutate')) src = src.replace('  run env QA_BASE="http://127.0.0.1:$port" node tools/qa-prd60-english.mjs', '  QA_BASE="http://127.0.0.1:$port" node tools/qa-prd60-english.mjs')
const fn = src.slice(src.indexOf('gate_n=0'), src.indexOf('\n}\n', src.indexOf('run() {')) + 3)
const body = src.slice(src.indexOf('if [ "${CI_SMOKE:-}" = "1" ]'))
const gateLines = body.split('\n').filter(l => /node tools\//.test(l) && !/^\s*(#|echo)/.test(l))
const wrapped = gateLines.filter(l => /^  run /.test(l))
const dry = shard => execFileSync('bash', ['-c', 'set -euo pipefail\nport=1\n' + fn + wrapped.join('\n')], { env: { ...process.env, CI_DRY: '1', CI_SHARD: shard === null ? '' : shard + '/' + N }   /* '' on purpose: in CI the job's own CI_SHARD is in the environment */, encoding: 'utf8' }).split('\n').filter(l => l.startsWith('DRY ')).map(l => (l.match(/tools\/[\w.-]+/) || [l])[0] + ' ' + l.length)
let bad = 0
const law = (ok, m) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + m) }
law(wrapped.length === gateLines.length && wrapped.length >= 50, `1 every browser gate goes through run(): ${wrapped.length} of ${gateLines.length}` + (wrapped.length === gateLines.length ? '' : '; bypass: ' + gateLines.filter(l => !/^  run /.test(l))[0].trim().slice(0, 80)))
const all = dry(null), shards = Array.from({ length: N }, (_, k) => dry(k))
law(all.length === wrapped.length, `2 without CI_SHARD all ${all.length} gates run`)
const union = shards.flat()
law(union.length === all.length && union.slice().sort().join() === all.slice().sort().join(), `3 ${N} shards: ${shards.map(s => s.length).join(' + ')} = ${union.length}, the same gates as the full run, none twice`)
// 4 (v66.0g): balanced by measured seconds, not by count; LPT keeps the gap under the longest single gate
let secs = {}; try { secs = JSON.parse(fs.readFileSync(new URL('./ci-gate-seconds.json', import.meta.url), 'utf8')).seconds || {} } catch (_) {}
if (process.argv.includes('--mutate-order')) secs = {}   // no measurements: every gate weighs the median, the split is by count again
const p4 = plan(src, secs, N), times = p4.shards.map(sh => Math.round(sh.s)), longest = Math.max(...p4.cost.map(c => c.s))
const measured = p4.cost.filter(c => Number.isFinite(secs[c.name])).length
law(measured >= wrapped.length * .8 && Math.max(...times) - Math.min(...times) <= longest && p4.shards.every((sh, k) => sh.gates.join() === shards[k].map(g => all.indexOf(g) + 1).join()),
  `4 shards balanced by measured time: ${times.join(' / ')} s predicted, gap <= the longest gate (${Math.round(longest)} s), ${measured} of ${wrapped.length} gates measured, run() follows the plan`)
const wf = fs.readFileSync(new URL('../.github/workflows/pages.yml', import.meta.url), 'utf8')
const m = wf.match(/shard: \[([\d, ]+)\]/), ks = m ? m[1].split(',').map(s => +s) : []
law(ks.join() === Array.from({ length: N }, (_, k) => k).join() && wf.includes("CI_SHARD: '${{ matrix.shard }}/" + N + "'") && /needs: verify/.test(wf), `5 the workflow runs shards ${ks.join(', ')} of ${N} and deploy needs all of them`)
console.log(bad ? `ci-shards: ${bad} FAILED` : 'ALL PASS')
process.exit(bad ? 1 : 0)
