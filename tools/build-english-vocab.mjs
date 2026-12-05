#!/usr/bin/env node
// PRD-60 section 27: the vocabulary bank of English Adventure, generated from the same lexicon as the sentences.
//   node tools/build-english-vocab.mjs           writes games/data/english-vocab.js
//   node tools/build-english-vocab.mjs --check   exit 1 when the file on disk is not what the lexicon gives today
// One entry per word: [en, id, kind, topic, audience, example en, example id]
//   kind      n noun, a adjective, v verb, x phrase
//   audience  k = small children too (a picture can show it), s = school age and up, a = adults only
// Order inside a topic = the lexicon's own order (most common first), so a later level never holds easier words.
import fs from 'node:fs'
import { POOLS } from './english-corpus/lexicon.mjs'

const ROOT = new URL('..', import.meta.url).pathname
const OUT = ROOT + 'games/data/english-vocab.js'
// topic order = the order a learner meets them; the last seven are the adult errands of PRD-60
const TOPICS = [['greetings', 'Salam'], ['family', 'Keluarga'], ['feelings', 'Perasaan'], ['colours', 'Warna dan sifat'], ['numbers', 'Angka'], ['food', 'Makanan'], ['home', 'Rumah'],
  ['school', 'Sekolah'], ['time', 'Waktu'], ['weather', 'Cuaca'], ['shopping', 'Belanja'], ['transport', 'Kendaraan'], ['health', 'Kesehatan'],
  ['supermarket', 'Supermarket'], ['taxi', 'Taksi'], ['doctor', 'Dokter'], ['schooloffice', 'Kantor sekolah'], ['landlord', 'Sewa rumah'], ['bank', 'Bank'], ['government', 'Kantor pemerintah']]
const ALIAS = { feel: 'feelings', col: 'colours', size: 'colours', N: 'time', when: 'time' }
const SKIP_POOL = /^(S|greetings\.name|greetings\.new)\b|\.name$/
const ADULT = new Set(['supermarket', 'taxi', 'doctor', 'schooloffice', 'landlord', 'bank', 'government'])

const w = { EnglishCorpus: { units: {} } }; w.window = w
for (const f of fs.readdirSync(ROOT + 'games/data/english-corpus/')) new Function('window', 'globalThis', fs.readFileSync(ROOT + 'games/data/english-corpus/' + f, 'utf8'))(w, w)
// the shortest sentence that uses the word, preferring the simplest audience
const example = {}
for (const mode of ['kecil', 'sd', 'dewasa']) for (const u of Object.values(w.EnglishCorpus.units)) for (const r of u[mode] || []) {
  const kw = String(r[3] || '').toLowerCase()
  if (!kw) continue
  const has = example[kw]
  if (!has || (has.mode === mode && r[0].length < has.en.length)) example[kw] = { en: r[0], id: r[1], mode }
}

// 22 words appear in no corpus sentence at all: a hand-written example each (2026-12-06), used only when the corpus has none
const EXTRA = Object.fromEntries([
  ['boy', 'The boy is my friend.', 'Anak laki-laki itu teman saya.'], ['girl', 'The girl is happy.', 'Anak perempuan itu senang.'],
  ['baby', 'The baby is sleeping.', 'Bayi itu sedang tidur.'], ['student', 'I am a student.', 'Saya seorang murid.'],
  ['man', 'The man is tall.', 'Pria itu tinggi.'], ['woman', 'The woman is kind.', 'Wanita itu baik hati.'],
  ['forty dirhams', 'It costs forty dirhams.', 'Harganya empat puluh dirham.'], ['under the bed', 'The ball is under the bed.', 'Bolanya ada di bawah tempat tidur.'],
  ['exam', 'I have an exam tomorrow.', 'Saya ada ujian besok.'], ['five dirhams', 'The bread is five dirhams.', 'Rotinya lima dirham.'],
  ['eight dirhams', 'The milk is eight dirhams.', 'Susunya delapan dirham.'], ['packet', 'I need a packet of rice.', 'Saya perlu sebungkus beras.'],
  ['organic', 'Do you have organic vegetables?', 'Apakah ada sayuran organik?'], ['twelve dirhams', 'The eggs are twelve dirhams.', 'Telurnya dua belas dirham.'],
  ['cucumber', 'I want one cucumber.', 'Saya mau satu timun.'], ['seat belt', 'Please wear your seat belt.', 'Tolong pakai sabuk pengaman.'],
  ['registration', 'Where is the registration desk?', 'Di mana meja pendaftaran?'], ['furniture', 'Does the flat have furniture?', 'Apakah apartemennya ada perabot?'],
  ['currency', 'The currency here is the dirham.', 'Mata uang di sini adalah dirham.'], ['three hundred dirhams', 'The fee is three hundred dirhams.', 'Biayanya tiga ratus dirham.'],
  ['queue', 'Please wait in the queue.', 'Tolong tunggu di antrean.'], ['document', 'I need this document.', 'Saya perlu dokumen ini.']
].map(r => [r[0], { en: r[1], id: r[2], mode: 'extra' }]))

// a word that is never a key word still gets an example: the shortest sentence that contains it as a whole word
const all = []
for (const mode of ['kecil', 'sd', 'dewasa']) for (const u of Object.values(w.EnglishCorpus.units)) for (const r of u[mode] || []) all.push({ en: r[0], id: r[1], mode, low: ' ' + r[0].toLowerCase().replace(/[^a-z' -]/g, ' ').replace(/\s+/g, ' ') + ' ' })
all.sort((a, b) => ['kecil', 'sd', 'dewasa'].indexOf(a.mode) - ['kecil', 'sd', 'dewasa'].indexOf(b.mode) || a.en.length - b.en.length)
const anyExample = key => all.find(s => s.low.includes(' ' + key + ' ')) || null
const NUMBER = /^(nol|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|seratus|seribu)$|belas$|puluh/
const seen = new Map()
for (const [pool, list] of Object.entries(POOLS)) {
  if (SKIP_POOL.test(pool)) continue
  const head = pool.split('.')[0], topic = ALIAS[head] || head
  if (!TOPICS.some(t => t[0] === topic)) continue
  list.forEach((e, rank) => {
    const en = String(e.en || '').trim(), id = String(e.id || '').trim()
    if (!en || !id || en.toLowerCase() === id.toLowerCase()) return           // names and words that are the same in both languages
    if (/^[A-Z]/.test(en) && !/^(I|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December)\b/.test(en)) return
    if (en.split(' ').length > 3) return
    const key = en.toLowerCase()
    const aud = e.a || ADULT.has(topic) ? 'a' : e.k ? 'k' : 's'
    const old = seen.get(key)
    if (old) { if ('ksa'.indexOf(aud) < 'ksa'.indexOf(old.aud)) old.aud = aud; return }   // first pool wins, the widest audience is kept
    seen.set(key, { en, id, kind: e.kind || 'x', topic: NUMBER.test(id) ? 'numbers' : topic, aud, rank, ex: example[key] || anyExample(key) || EXTRA[key] })
  })
}
const rows = [...seen.values()].sort((a, b) => TOPICS.findIndex(t => t[0] === a.topic) - TOPICS.findIndex(t => t[0] === b.topic) || 'ksa'.indexOf(a.aud) - 'ksa'.indexOf(b.aud) || a.rank - b.rank || a.en.localeCompare(b.en))
const text = '/* GENERATED by tools/build-english-vocab.mjs from tools/english-corpus/lexicon.mjs. Do not edit by hand. */\n' +
  ';(function (root) {\n  root.EnglishVocab = {\n    topics: ' + JSON.stringify(TOPICS) + ',\n    words: [\n' +
  rows.map(r => '      ' + JSON.stringify([r.en, r.id, r.kind, r.topic, r.aud, r.ex ? r.ex.en : '', r.ex ? r.ex.id : ''])).join(',\n') + '\n    ]\n  }\n})(typeof window !== \'undefined\' ? window : globalThis)\n'

if (process.argv.includes('--check')) {
  const disk = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : ''
  if (disk !== text) { console.error('FAIL english-vocab: games/data/english-vocab.js is stale; run node tools/build-english-vocab.mjs'); process.exit(1) }
  console.log('english-vocab: fresh, ' + rows.length + ' words')
} else {
  fs.writeFileSync(OUT, text)
  const by = {}; for (const r of rows) by[r.topic] = (by[r.topic] || 0) + 1
  console.log('english-vocab: ' + rows.length + ' words; ' + ['k', 's', 'a'].map(a => a + ' ' + rows.filter(r => r.aud === a).length).join(', ') + '; with example ' + rows.filter(r => r.ex).length)
  console.log(Object.entries(by).map(([k, v]) => k + ' ' + v).join(', '))
}
