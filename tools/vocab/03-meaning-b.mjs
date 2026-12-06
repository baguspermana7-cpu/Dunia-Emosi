// PRD-66B step 03: meaning source B — written by the agent in batches of ~400 words WITHOUT looking at source A
// for that batch (work/B/b-NNN.txt), and for words source A does not know, a second blind pass written in a
// fresh batch before B is read again (work/B2/b2-NNN.txt). This script only parses and checks the batch files.
// Line format: word|pos|meanings (comma separated)|example EN|example ID
//   pos x = not taught; meaning "=lemma" records the word as an inflection of lemma (became|x|=become).
// Output: $VOCAB_WORK/meaning-b.json, meaning-b2.json  {word: {pos, m, ex, exId, file}}
// Run: node tools/vocab/03-meaning-b.mjs
import fs from 'node:fs'
import path from 'node:path'
import { WORK, readJSON, writeJSON, work } from './lib.mjs'

const POS = new Set(['n', 'v', 'adj', 'adv', 'pron', 'prep', 'conj', 'det', 'num', 'int', 'x'])
const cands = new Set(readJSON(work('candidates.json')).map(c => c.w))

function parseDir (dir) {
  const out = {}, errs = []
  if (!fs.existsSync(dir)) return { out, errs }
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.txt')).sort()) {
    fs.readFileSync(path.join(dir, f), 'utf8').split('\n').forEach((line, i) => {
      if (!line.trim() || line.startsWith('#')) return
      const p = line.split('|')
      const at = `${f}:${i + 1}`
      if (p.length !== 5) return errs.push(`${at} fields ${p.length}`)
      const [w, pos, m, ex, exId] = p.map(s => s.trim())
      if (!POS.has(pos)) return errs.push(`${at} pos ${pos}`)
      if (!cands.has(w)) return errs.push(`${at} not a candidate: ${w}`)
      if (out[w]) return errs.push(`${at} duplicate ${w}`)
      if (pos !== 'x' && (!m || !ex || !exId)) return errs.push(`${at} empty field`)
      out[w] = { pos, m, ex, exId, file: f }
    })
  }
  return { out, errs }
}
const B = parseDir(path.join(WORK, 'B'))
const B2 = parseDir(path.join(WORK, 'B2'))
writeJSON(work('meaning-b.json'), B.out)
writeJSON(work('meaning-b2.json'), B2.out)
for (const e of B.errs.concat(B2.errs)) console.log('ERR', e)
console.log(`source B: ${Object.keys(B.out).length} words; blind second pass B2: ${Object.keys(B2.out).length}; errors ${B.errs.length + B2.errs.length}`)
if (B.errs.length + B2.errs.length) process.exitCode = 1
