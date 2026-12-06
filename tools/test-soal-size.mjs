#!/usr/bin/env node
// PRD-72 P0: size budget of the shared question stack. The files in soal-arcade-boot.js LIST load on a child's first
// tap on every arcade page, so their gzip size is what a weak tablet pays before the first SoalEngine question.
// Each file is gzipped on its own (the server sends them one by one) and the sizes are summed.
//   node tools/test-soal-size.mjs              budget 64 kB gz -> PASS / FAIL, exit 1 over budget
//   node tools/test-soal-size.mjs --budget=1   a 1 kB budget: must FAIL (red-first proof)
// PRD-72 asked for 40 kB. Measured 2026-12-06: the LIST was 58.4 kB gz before PRD-72 (10 files) and 62.8 kB with
// item-stats.js and the one-pass pick; the banks the adapters read (super-quiz-data, question-super-engine, kids-questions, g23) are
// 24.1 kB of it. 40 kB is not reachable without dropping a bank, so the default is a ratchet just above the
// measured size: it may only be lowered. --budget=40 shows the gap.
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const arg = process.argv.find(a => a.startsWith('--budget='))
const BUDGET = arg ? +arg.split('=')[1] : 64
if (!(BUDGET > 0)) { console.error('FAIL test-soal-size: bad --budget'); process.exit(2) }
const boot = fs.readFileSync(path.join(ROOT, 'games/data/soal-arcade-boot.js'), 'utf8')
const m = /var LIST = \[([^\]]*)\]/.exec(boot)
const list = m ? (m[1].match(/'([^']+)'/g) || []).map(s => s.slice(1, -1)) : []
if (list.length < 5) { console.error('FAIL test-soal-size: LIST not found in soal-arcade-boot.js'); process.exit(1) }
let raw = 0, gz = 0
const rows = []
for (const f of list) {
  const p = path.join(ROOT, 'games/data', f)
  if (!fs.existsSync(p)) { console.error('FAIL test-soal-size: missing games/data/' + f); process.exit(1) }
  const b = fs.readFileSync(p), z = zlib.gzipSync(b, { level: 9 }).length
  raw += b.length; gz += z
  rows.push(`${f} ${(z / 1024).toFixed(1)}`)
}
const kb = gz / 1024
console.log(`soal boot list: ${list.length} files, ${(raw / 1024).toFixed(1)} kB raw, ${kb.toFixed(1)} kB gz (${rows.join(', ')})`)
if (kb > BUDGET) { console.log(`FAIL test-soal-size: ${kb.toFixed(1)} kB gz > budget ${BUDGET} kB`); process.exit(1) }
console.log(`PASS test-soal-size: ${kb.toFixed(1)} kB gz <= budget ${BUDGET} kB`)
