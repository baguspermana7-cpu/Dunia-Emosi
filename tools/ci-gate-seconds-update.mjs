#!/usr/bin/env node
// PRD-63 E6: refresh tools/ci-gate-seconds.json from the "gate seconds shard k" notices of a CI run (public API, no
// login, 60 requests an hour). A gate missing from that run (its shard stopped early) keeps its earlier value.
//   node tools/ci-gate-seconds-update.mjs <run id>
import fs from 'node:fs'
const run = process.argv[2]
if (!/^\d+$/.test(run || '')) { console.error('usage: ci-gate-seconds-update.mjs <run id>'); process.exit(2) }
const API = 'https://api.github.com/repos/baguspermana7-cpu/Dunia-Emosi'
const get = async u => { const r = await fetch(u, { headers: { accept: 'application/vnd.github+json' } }); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json() }
const FILE = new URL('./ci-gate-seconds.json', import.meta.url)
let old = { seconds: {}, runs: [] }
try { old = JSON.parse(fs.readFileSync(FILE, 'utf8')) } catch (_) {}
const jobs = (await get(`${API}/actions/runs/${run}/jobs?per_page=50`)).jobs.filter(j => /^verify/.test(j.name))
const fresh = {}
for (const j of jobs) {
  for (const a of await get(`${API}/check-runs/${j.id}/annotations`)) {
    if (!/^gate seconds shard/.test(a.title || '')) continue
    for (const part of a.message.split(',')) {
      const m = part.trim().match(/^(\d+) (\S+)$/)
      if (m && m[2] !== 'static-block') fresh[m[2]] = +m[1]
    }
  }
}
const n = Object.keys(fresh).length
if (!n) { console.error('no gate seconds in run ' + run); process.exit(1) }
const seconds = { ...old.seconds, ...fresh }
const out = { note: 'seconds per browser gate on the CI runner, from the "gate seconds" notices (tools/ci-gate-seconds-update.mjs)', runs: [...new Set([...(old.runs || []), run])], seconds: Object.fromEntries(Object.entries(seconds).sort((a, b) => b[1] - a[1])) }
fs.writeFileSync(FILE, JSON.stringify(out, null, 1) + '\n')
console.log(`run ${run}: ${n} gates measured, ${Object.keys(seconds).length} in the file`)
