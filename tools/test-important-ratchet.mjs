#!/usr/bin/env node
// PRD-63 E4 (PRD-58 F8): `!important` in style.css may only go down. Comments are not counted.
// A new rule that needs it must first remove one elsewhere, or raise BASELINE in the same commit with the reason here.
//   2026-12-05 baseline 1708 (comments excluded): 1707 at v65.55 + 1 for the reduced-motion stop of G3's floating animal, whose own
//   shorthand is `!important` and so cannot be stopped any other way.
// Run: node tools/test-important-ratchet.mjs   (--self-test proves the check can fail)
import fs from 'node:fs'
const BASELINE = 1708
const count = css => (css.replace(/\/\*[\s\S]*?\*\//g, '').match(/!important/g) || []).length
const css = fs.readFileSync(new URL('../style.css', import.meta.url), 'utf8')
if (process.argv.includes('--self-test')) {
  const worse = count(css + '\n.x { color: red !important; }')
  if (worse <= BASELINE && count(css) === BASELINE) { console.error('SELF-TEST FAILED: one more !important was not counted'); process.exit(1) }
  console.log(`self-test: one added rule counts ${worse} (baseline ${BASELINE}); a comment that says !important counts ${count(css + '/* !important */') - count(css)}`)
  process.exit(0)
}
const n = count(css)
if (n > BASELINE) { console.error(`FAIL important-ratchet: style.css has ${n} !important, baseline ${BASELINE}. Remove ${n - BASELINE} or justify a new baseline in this file.`); process.exit(1) }
console.log(`important-ratchet: style.css has ${n} !important (baseline ${BASELINE}${n < BASELINE ? ', lower it to ' + n : ''})`)
