#!/usr/bin/env node
// PRD-63 E5: every gate (tools/qa-*.mjs, test-*.mjs, audit-*.mjs, test-*.py) is either run by CI or listed in tools/orphan-gates.json.
// "In CI" = the file name appears in tools/ci-verify.sh, in a script that ci-verify.sh names (one level), or in .github/workflows/*.yml.
// A new gate that CI does not run must be wired into ci-verify.sh or listed in the JSON with a decision (archive | add-later) and a reason.
// A listed gate that gets wired, or is removed, must leave the JSON. The two sets must be equal.
// Run: node tools/test-orphan-gates.mjs   (--print writes the JSON of the current orphans to stdout, to refresh the list)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const rd = p => fs.readFileSync(path.join(root, p), 'utf8')
const gates = fs.readdirSync(path.join(root, 'tools')).filter(f => /^(qa|test|audit)-.*\.mjs$|^test-.*\.py$/.test(f)).sort()
const ci = rd('tools/ci-verify.sh')
const called = [...new Set((ci.match(/tools\/[A-Za-z0-9_.-]+\.(?:sh|mjs|js|py)/g) || []))].filter(p => fs.existsSync(path.join(root, p)))
const hay = [ci, ...called.map(rd)]
const wf = path.join(root, '.github/workflows')
if (fs.existsSync(wf)) for (const f of fs.readdirSync(wf)) if (/\.ya?ml$/.test(f)) hay.push(rd('.github/workflows/' + f))
const text = hay.join('\n')
const named = g => new RegExp('(?<![A-Za-z0-9_.-])' + g.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z0-9_-])').test(text)
const orphans = gates.filter(g => !named(g)).map(g => 'tools/' + g)
if (process.argv.includes('--print')) {
  const old = new Map(JSON.parse(rd('tools/orphan-gates.json')).map(e => [e.file, e]))
  console.log(JSON.stringify(orphans.map(file => old.get(file) || { file, decision: 'add-later', reason: 'not reviewed' }), null, 2))
  process.exit(0)
}
const listed = JSON.parse(rd('tools/orphan-gates.json'))
const bad = listed.filter(e => !['archive', 'add-later'].includes(e.decision) || !e.reason)
const set = new Set(listed.map(e => e.file))
const missing = orphans.filter(f => !set.has(f))
const stale = [...set].filter(f => !orphans.includes(f))
console.log(`orphan-gates: ${gates.length} gates total, ${gates.length - orphans.length} in CI, ${orphans.length} orphans (${listed.length} listed)`)
if (missing.length || stale.length || bad.length) {
  for (const f of missing) console.error(`  not in CI and not in orphan-gates.json: ${f}`)
  for (const f of stale) console.error(`  listed in orphan-gates.json but ${fs.existsSync(path.join(root, f)) ? 'now run by CI' : 'gone from disk'}: ${f}`)
  for (const e of bad) console.error(`  bad entry (decision must be archive|add-later, reason non-empty): ${e.file}`)
  console.error('FAIL orphan-gates: the orphans on disk differ from tools/orphan-gates.json. Wire the gate into ci-verify.sh or fix the list.')
  process.exit(1)
}
console.log('PASS orphan-gates')
