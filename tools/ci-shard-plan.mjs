#!/usr/bin/env node
// PRD-63 E6: split the browser gates of tools/ci-verify.sh over n CI shards by measured time, not by order.
//   node tools/ci-shard-plan.mjs k n     the gate numbers (1-based, in file order) that shard k runs, space separated
//   node tools/ci-shard-plan.mjs --table [n]  the predicted seconds per shard (n = SHARDS by default)
// Seconds per gate come from tools/ci-gate-seconds.json (the "gate seconds" notices of a CI run, see pages.yml).
// A gate without a measurement counts as the median. Longest gate first, each to the shard with the least time (LPT).
import fs from 'node:fs'

// v66.12: 12 shards (was 6, ~25 min each); .github/workflows/pages.yml must list the same count (tools/test-ci-shards.mjs)
export const SHARDS = 12
// shard 0 also runs the static block of ci-verify.sh and the SoalEngine step of the workflow, before any browser gate
export const SHARD0_EXTRA = ['static-block', 'soal-engine-step']

export function gateLines (src) {
  const body = src.slice(src.indexOf('if [ "${CI_SMOKE:-}" = "1" ]'))
  return body.split('\n').filter(l => /node tools\//.test(l) && !/^\s*(#|echo)/.test(l))
}
export function plan (src, seconds, n) {
  const names = gateLines(src).map(l => (l.match(/tools\/([\w.-]+)/) || [, l])[1])
  const known = Object.entries(seconds).filter(([k, v]) => Number.isFinite(v) && !SHARD0_EXTRA.includes(k)).map(([, v]) => v).sort((a, b) => a - b)
  const median = known.length ? known[known.length >> 1] : 60
  const cost = names.map((name, i) => ({ gate: i + 1, name, s: Number.isFinite(seconds[name]) ? seconds[name] : median }))
  const shards = Array.from({ length: n }, () => ({ s: 0, gates: [] }))
  if (n > 1) for (const k of SHARD0_EXTRA) if (Number.isFinite(seconds[k])) shards[0].s += seconds[k]
  for (const g of cost.slice().sort((a, b) => b.s - a.s || a.gate - b.gate)) {
    const light = shards.reduce((a, b) => (b.s < a.s ? b : a))
    light.s += g.s; light.gates.push(g.gate)
  }
  shards.forEach(sh => sh.gates.sort((a, b) => a - b))
  return { shards, cost, median }
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const here = new URL('.', import.meta.url)
  const src = fs.readFileSync(new URL('ci-verify.sh', here), 'utf8')
  let seconds = {}
  try { seconds = JSON.parse(fs.readFileSync(new URL('ci-gate-seconds.json', here), 'utf8')).seconds || {} } catch (_) {}
  if (process.argv[2] === '--table') {
    const { shards, median } = plan(src, seconds, +(process.argv[3] || SHARDS))
    shards.forEach((sh, k) => console.log('shard ' + k + ': ' + sh.gates.length + ' gates, ' + Math.round(sh.s) + ' s'))
    console.log('median for unmeasured gates: ' + median + ' s')
  } else {
    const k = +process.argv[2], n = +process.argv[3]
    if (!(n >= 1 && k >= 0 && k < n)) { console.error('usage: ci-shard-plan.mjs k n'); process.exit(2) }
    console.log(plan(src, seconds, n).shards[k].gates.join(' '))
  }
}
