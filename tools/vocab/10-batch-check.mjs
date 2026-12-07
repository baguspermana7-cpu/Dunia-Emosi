// PRD-66B stage growth: check one meaning batch against its word list before step 03 reads it.
// Run: node tools/vocab/10-batch-check.mjs <words.list> <batch.txt>
// Passes when: every listed word has exactly one line and no other word does; 5 '|' fields; pos is one of
// n v adj adv pron prep conj det num int x; a taught word (pos not x) has a meaning, an example and its Indonesian
// translation; the meaning does not contain the English word (law B1); the example contains the word or a form
// starting with its first 3 letters (cried for cry); an x line gives a reason or "=lemma". Exit 1 with the first
// 20 problems otherwise.
import fs from 'node:fs'
const [list, batch] = process.argv.slice(2)
if (!list || !batch) { console.log('usage: 10-batch-check.mjs <words.list> <batch.txt>'); process.exit(2) }
const want = fs.readFileSync(list, 'utf8').split('\n').map(s => s.trim()).filter(Boolean)
const POS = new Set(['n', 'v', 'adj', 'adv', 'pron', 'prep', 'conj', 'det', 'num', 'int', 'x'])
const seen = new Map(), bad = []
let taught = 0, x = 0
fs.readFileSync(batch, 'utf8').split('\n').forEach((line, i) => {
  if (!line.trim() || line.startsWith('#')) return
  const p = line.split('|').map(s => s.trim()), at = 'line ' + (i + 1)
  if (p.length !== 5) return bad.push(`${at}: ${p.length} fields`)
  const [w, pos, m, ex, exId] = p
  if (seen.has(w)) return bad.push(`${at}: ${w} twice`)
  seen.set(w, 1)
  if (!want.includes(w)) return bad.push(`${at}: ${w} is not in the list`)
  if (!POS.has(pos)) return bad.push(`${at}: ${w} pos "${pos}"`)
  if (pos === 'x') { x++; if (!m) bad.push(`${at}: ${w} x without a reason`); return }
  taught++
  if (!m || !ex || !exId) return bad.push(`${at}: ${w} empty field`)
  if (new RegExp('(^|[^a-z])' + w + '([^a-z]|$)', 'i').test(m)) bad.push(`${at}: ${w} meaning contains the word`)
  if (!new RegExp('(^|[^a-z])' + w.slice(0, 3), 'i').test(ex)) bad.push(`${at}: ${w} example lacks the word`)
})
const missing = want.filter(w => !seen.has(w))
if (missing.length) bad.push(`missing ${missing.length}: ${missing.slice(0, 10).join(' ')}`)
console.log(`batch ${batch.split('/').pop()}: ${seen.size} of ${want.length} words, taught ${taught}, not taught ${x}, problems ${bad.length}`)
bad.slice(0, 20).forEach(b => console.log('  ' + b))
process.exit(bad.length ? 1 : 0)
