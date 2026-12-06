// PRD-66B step 02: meaning source A, built only from published dictionaries and the game's own tested corpus.
//   own     games/data/english-vocab.js (EnglishVocab, 649 tested words) — "kata yang sudah teruji tetap menang"
//   wikt    English Wiktionary, Indonesian entries (kaikki.org id extract, CC BY-SA): each Indonesian word's
//           English gloss inverted into EN -> ID ("air: water" gives water -> air)
//   idwikt  Indonesian Wiktionary, English entries (kaikki.org idwiktionary raw data, CC BY-SA): Indonesian
//           glosses of English words
// Source A never sees source B (step 03). Output: $VOCAB_WORK/meaning-a.json {word: {own:[], wikt:[], idwikt:[]}}
// Run: node tools/vocab/02-meaning-a.mjs
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'
import { SRC, ROOT, readJSON, writeJSON, work } from './lib.mjs'

const cands = readJSON(work('candidates.json'))
const want = new Set(cands.map(c => c.w))
const A = {}
const put = (w, src, m) => {
  if (!want.has(w) || !m) return
  m = m.trim().replace(/\s+/g, ' ')
  if (!m || m.length > 60) return
  const o = A[w] = A[w] || { own: [], wikt: [], idwikt: [] }
  if (!o[src].includes(m)) o[src].push(m)
}

// own corpus
const g = {}
new Function('root', fs.readFileSync(path.join(ROOT, 'games/data/english-vocab.js'), 'utf8').replace(/^\/\*[\s\S]*?\*\//, '').replace(/^\s*;\(function \(root\) \{/, '').replace(/\}\)\(typeof[\s\S]*$/, ''))(g)
for (const r of g.EnglishVocab.words) {
  const en = r[0].toLowerCase()
  if (/^[a-z]+$/.test(en)) for (const m of String(r[1]).split(/[,;/]/)) put(en, 'own', m.toLowerCase())
}

async function lines (file, fn) {
  const rl = readline.createInterface({ input: fs.createReadStream(file), crlfDelay: Infinity })
  for await (const l of rl) if (l) fn(JSON.parse(l))
}
const clean = s => s.toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/["“”.!?]/g, ' ').replace(/^\s*(to|a|an|the)\s+/, '').trim()

// enwiktionary Indonesian entries: invert English glosses
await lines(path.join(SRC, 'id.jsonl'), d => {
  if (d.lang_code !== 'id' || !d.word || /\s{2,}/.test(d.word)) return
  const id = d.word.toLowerCase()
  for (const s of d.senses || []) {
    if ((s.tags || []).some(t => /form-of|alt-of|abbreviation|obsolete|archaic|dialectal|slang|vulgar/.test(t))) continue
    let gl = (s.glosses || [])[0]
    if (!gl) continue
    // "house: a building ..." -> "house"; "second person pronoun: you, your" -> "you, your"
    gl = gl.replace(/\([^)]*\)/g, ' ')
    const colon = gl.indexOf(':')
    if (colon >= 0) gl = /^\s*[a-zA-Z]+\s*$/.test(gl.slice(0, colon)) ? gl.slice(0, colon) : gl.slice(colon + 1)
    for (const part of gl.split(/[;,]/)) {
      const en = clean(part)
      if (/^[a-z]+$/.test(en)) put(en, 'wikt', id)
    }
  }
})
// idwiktionary English entries: Indonesian glosses
await lines(path.join(SRC, 'kaikki-idwikt/raw.jsonl'), d => {
  if (d.lang_code !== 'en' || !d.word) return
  const en = d.word.toLowerCase()
  for (const s of d.senses || []) for (const gl of (s.glosses || []).slice(0, 1)) {
    for (const part of gl.split(/[;,/]/)) { const m = clean(part); if (m && m.split(' ').length <= 3) put(en, 'idwikt', m) }
  }
})
// Tatoeba eng-ind sentence pairs (CC BY 2.0 FR): Indonesian words and word pairs that appear in the translations
// of sentences containing the English word (or its folded inflections) far more often than elsewhere
// (count >= 3, lift >= 6). Evidence of usage by human translators, independent of B.
{
  const T = path.join(SRC, 'tatoeba')
  const readTsv = f => fs.readFileSync(path.join(T, f), 'utf8').split('\n').filter(Boolean).map(l => l.split('\t'))
  const ind = new Map(readTsv('ind_sentences.tsv').map(r => [r[0], r[2]]))
  const links = readTsv('ind-eng_links.tsv')
  const engIds = new Set(links.map(r => r[1]))
  const eng = new Map()
  for (const l of fs.readFileSync(path.join(T, 'eng_sentences.tsv'), 'utf8').split('\n')) {
    const t = l.indexOf('\t'); if (t < 0) continue
    const id = l.slice(0, t); if (engIds.has(id)) eng.set(id, l.slice(l.indexOf('\t', t + 1) + 1))
  }
  const formOf = new Map()
  for (const c of cands) { formOf.set(c.w, c.w); for (const f of c.infl) if (!formOf.has(f)) formOf.set(f, c.w) }
  const toks = s => s.toLowerCase().split(/[^a-z-]+/).filter(Boolean)
  const grams = s => { const t = toks(s), g = new Set(t); for (let i = 0; i + 1 < t.length; i++) g.add(t[i] + ' ' + t[i + 1]); return g }
  const df = new Map(), byWord = new Map()
  let N = 0
  for (const [iid, eid] of links) {
    const id = ind.get(iid), en = eng.get(eid)
    if (!id || !en) continue
    N++
    const g = grams(id)
    for (const x of g) df.set(x, (df.get(x) || 0) + 1)
    const ws = new Set(toks(en).map(t => formOf.get(t)).filter(Boolean))
    for (const w of ws) { const m = byWord.get(w) || { n: 0, c: new Map() }; m.n++; for (const x of g) m.c.set(x, (m.c.get(x) || 0) + 1); byWord.set(w, m) }
  }
  for (const [w, m] of byWord) {
    const top = [...m.c].filter(([x, c]) => c >= 3 && (c / m.n) / (df.get(x) / N) >= 6).sort((a, b) => b[1] - a[1]).slice(0, 12)
    for (const [x] of top) { const o = A[w] = A[w] || { own: [], wikt: [], idwikt: [] }; (o.tatoeba = o.tatoeba || []).push(x) }
  }
  console.log(`tatoeba: ${N} eng-ind pairs`)
}
for (const o of Object.values(A)) o.tatoeba = o.tatoeba || []
writeJSON(work('meaning-a.json'), A)
const n = k => Object.values(A).filter(o => o[k].length).length
console.log(`source A: ${Object.keys(A).length} of ${want.size} candidates have a meaning (own ${n('own')}, wikt ${n('wikt')}, idwikt ${n('idwikt')}, tatoeba ${n('tatoeba')})`)
