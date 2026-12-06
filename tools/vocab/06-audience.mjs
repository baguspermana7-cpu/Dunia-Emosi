// PRD-66B step 06: audience code per word, the same codes EnglishVocab uses (VocabEngine AUD):
//   k = small children and up: a concrete noun of level 1-3 that HAS a real picture (step 07)
//   s = primary school and adults: level 1-6
//   a = adults only: level 7-10
// Run after 07-art (needs art.json). Output: $VOCAB_WORK/audience.json {word: k|s|a}
import { readJSON, writeJSON, work } from './lib.mjs'

const art = readJSON(work('art.json'))
const aud = {}
for (const w of readJSON(work('leveled.json'))) aud[w.w] = w.pos === 'n' && art[w.w] && w.level <= 3 ? 'k' : w.level <= 6 ? 's' : 'a'
writeJSON(work('audience.json'), aud)
const c = {}; for (const v of Object.values(aud)) c[v] = (c[v] || 0) + 1
console.log('audience:', JSON.stringify(c))
