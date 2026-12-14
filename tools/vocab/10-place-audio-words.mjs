// Owner 2026-12-14: the Kosakata size test ("Tes ukuran kosakata", PRD-70A2) showed words such as "alms" with no way
// to hear them. The bank has 13,413 words and only the corpus key words had a clip. This picks a FIXED spoken sample
// per shipped bank level: PER_LEVEL single plain words, ordered by a hash of the word (stable, not alphabetical, not
// by rank, so the sample spreads over the whole level). The test draws its questions from this sample (wrong options
// still come from the whole level), so every test word has a listen button.
//   node tools/vocab/10-place-audio-words.mjs          write tools/english-place-words.json (input of english_tts.py --list)
//   node tools/vocab/10-place-audio-words.mjs --check  exit 1 when the file on disk is not what would be written
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..')
const PER_LEVEL = 48
require(path.join(root, 'games/data/english-bank.js'))
require(path.join(root, 'games/data/vocab/shipped.js'))
const B = globalThis.EnglishBank, S = globalThis.EnglishBankShipped.levels
const h = w => crypto.createHash('sha1').update('place:' + w).digest('hex')
const out = []
for (let l = 1; l <= S.length; l++) {
  await B.load(l)
  // the same filter as AdultPlan.items: single plain words with a meaning
  const pool = B.words({ level: l, audience: 'dewasa' }).filter(w => /^[a-z]+$/.test(w.en) && w.id)
  out.push(...pool.map(w => w.en).sort((a, b) => h(a) < h(b) ? -1 : 1).slice(0, PER_LEVEL))
}
const text = JSON.stringify([...new Set(out)].sort()) + '\n'
const file = path.join(root, 'tools/english-place-words.json')
if (process.argv.includes('--check')) {
  const same = fs.existsSync(file) && fs.readFileSync(file, 'utf8') === text
  console.log(`place-audio-words: ${JSON.parse(text).length} words; file ${same ? 'is current' : 'IS STALE'}`)
  process.exit(same ? 0 : 1)
}
fs.writeFileSync(file, text)
console.log(`place-audio-words: wrote ${JSON.parse(text).length} words (${PER_LEVEL} per level x ${S.length} levels)`)
