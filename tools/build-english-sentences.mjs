#!/usr/bin/env node
// PRD-75: the English sentences a compose ("Susun dalam bahasa Inggris") question can ask, in the order their clips are
// made: level by level, sd and kecil together (the children's modes) from level 1, dewasa after.
//   node tools/build-english-sentences.mjs --list <out.json>   write the list (input of tools/english_sentence_tts.py)
//   node tools/build-english-sentences.mjs                     print counts per mode and level
import fs from 'node:fs'
import vm from 'node:vm'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const dir = path.join(root, 'games/data/english-corpus')
for (const f of fs.readdirSync(dir).filter(n => n.endsWith('.js')).sort()) require(path.join(dir, f))
const mod = { exports: {} }
vm.runInNewContext(`(function (module) { ${fs.readFileSync(path.join(root, 'games/data/english-engine.js'), 'utf8')}\n})(module)`, { module: mod, Math, Date, Object, Array, String, Number, JSON })
const E = mod.exports, idx = E.indexCorpus({ units: globalThis.EnglishCorpus.units })
const ord = [], seen = new Set(), per = {}
for (const modes of [['sd', 'kecil'], ['dewasa']]) for (let l = 0; l < idx.byLevel.sd.length; l++) for (const m of modes) {
  for (const r of idx.byLevel[m][l] || []) {
    if (!E.composeTier(r)) continue
    per[m] = per[m] || {}; per[m][l] = (per[m][l] || 0) + 1
    if (!seen.has(r.en)) { seen.add(r.en); ord.push(r.en) }
  }
}
const at = process.argv.indexOf('--list')
if (at > 0) { fs.writeFileSync(process.argv[at + 1], JSON.stringify(ord)); console.log(`english-sentences: ${ord.length} compose sentences -> ${process.argv[at + 1]}`) } else {
  console.log(`english-sentences: ${ord.length} unique compose sentences`)
  for (const [m, l] of Object.entries(per)) console.log(m, Object.entries(l).map(([k, v]) => k + ':' + v).join(' '))
}
