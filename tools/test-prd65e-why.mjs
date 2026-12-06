#!/usr/bin/env node
// test-prd65e-why — PRD-65E (docs/prd/PRD-65-sim-simulasi-berkendara.md §65E): every option of every SIM practice
// question carries its own reason, so a learner sees WHY the option they picked is right or wrong.
// E1a every question has 4 reasons (one per option), each with non-empty id and en text
// E1b no reason equals the general explanation q.ex (in its language)
// E1c every reason is at most 160 characters
// E1d accuracy limit: every number in a reason already appears in that question's ex, opts or rule (numbers are
//     compared after removing thousands separators, so "AED 1.000" and "AED 1,000" are both 1000)
// E1e the right option's reason has no "salah"/"wrong"; a wrong option's reason never claims "benar"/"correct"
// Usage: node tools/test-prd65e-why.mjs
import { createRequire } from 'module'
const require = createRequire(import.meta.url)
const B = require('../games/uae/uae-sim-bank.js')
let pass = 0, fail = 0
const ok = (c, m) => { if (c) pass++; else fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const nums = s => (String(s).match(/\d+(?:[.,]\d{3})*/g) || []).map(x => x.replace(/[.,]/g, ''))
const qs = B.questions
const bad = { count: [], empty: [], same: [], long: [], num: [], word: [] }
for (const q of qs) {
  const w = q.why
  if (!Array.isArray(w) || w.length !== q.opts.length || q.opts.length !== 4) { bad.count.push(q.id); continue }
  const allowed = new Set([q.ex.id, q.ex.en, q.rule || '', ...q.opts.flatMap(o => [o.id, o.en])].flatMap(nums))
  w.forEach((r, i) => {
    for (const l of ['id', 'en']) {
      const t = r && typeof r[l] === 'string' ? r[l].trim() : ''
      const tag = `${q.id}#${i}.${l}`
      if (!t) { bad.empty.push(tag); continue }
      if (t === q.ex[l].trim()) bad.same.push(tag)
      if (t.length > 160) bad.long.push(`${tag} (${t.length})`)
      const extra = nums(t).filter(n => !allowed.has(n))
      if (extra.length) bad.num.push(`${tag} [${extra}]`)
      const right = i === q.a
      const re = right ? (l === 'id' ? /\bsalah\b/i : /\bwrong\b/i) : (l === 'id' ? /\bbenar\b/i : /\bcorrect\b/i)
      if (re.test(t)) bad.word.push(tag)
    }
  })
}
ok(qs.length === 90, `bank has ${qs.length} questions (90 expected)`)
ok(!bad.count.length, `E1a ${qs.length - bad.count.length} of ${qs.length} questions have 4 reasons aligned with the options${bad.count.length ? ': missing ' + bad.count.slice(0, 5).join(', ') + (bad.count.length > 5 ? ' …' : '') : ''}`)
ok(!bad.empty.length && !bad.count.length, `E1a every reason has id and en text (${bad.empty.length} empty${bad.empty.length ? ': ' + bad.empty.slice(0, 4).join(', ') : ''})`)
ok(!bad.same.length && !bad.count.length, `E1b no reason repeats the general explanation (${bad.same.length}${bad.same.length ? ': ' + bad.same.slice(0, 4).join(', ') : ''})`)
ok(!bad.long.length && !bad.count.length, `E1c every reason <= 160 chars (${bad.long.length} over${bad.long.length ? ': ' + bad.long.slice(0, 4).join(', ') : ''})`)
ok(!bad.num.length && !bad.count.length, `E1d numbers in reasons ⊆ numbers in ex/opts/rule (${bad.num.length} with new numbers${bad.num.length ? ': ' + bad.num.slice(0, 6).join('; ') : ''})`)
ok(!bad.word.length && !bad.count.length, `E1e right reasons never say salah/wrong, wrong reasons never say benar/correct (${bad.word.length}${bad.word.length ? ': ' + bad.word.slice(0, 4).join(', ') : ''})`)
console.log(`test-prd65e-why: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
