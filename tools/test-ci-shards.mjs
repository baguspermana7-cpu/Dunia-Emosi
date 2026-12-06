#!/usr/bin/env node
// PRD-63 E6: the browser gates of tools/ci-verify.sh split over parallel CI jobs lose nothing and repeat nothing.
// Runs the real run() function over the real gate lines with CI_DRY=1 (nothing is launched).
//   node tools/test-ci-shards.mjs            laws
//   node tools/test-ci-shards.mjs --mutate   a gate line that bypasses run() must fail law 1
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
const N = 4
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
law(Math.max(...shards.map(s => s.length)) - Math.min(...shards.map(s => s.length)) <= 1, '4 shard sizes differ by at most one')
const wf = fs.readFileSync(new URL('../.github/workflows/pages.yml', import.meta.url), 'utf8')
const m = wf.match(/shard: \[([\d, ]+)\]/), ks = m ? m[1].split(',').map(s => +s) : []
law(ks.join() === Array.from({ length: N }, (_, k) => k).join() && wf.includes("CI_SHARD: '${{ matrix.shard }}/" + N + "'") && /needs: verify/.test(wf), `5 the workflow runs shards ${ks.join(', ')} of ${N} and deploy needs all of them`)
console.log(bad ? `ci-shards: ${bad} FAILED` : 'ALL PASS')
process.exit(bad ? 1 : 0)
