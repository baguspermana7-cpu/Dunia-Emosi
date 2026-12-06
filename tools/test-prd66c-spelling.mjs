#!/usr/bin/env node
// test-prd66c-spelling — PRD-66C S1: Spelling Adventure (G27) grows from 330 words by >= 250 pictured words.
//   C1 every new word: lowercase letters only, in the system dictionary, a meaning (id) and a part of speech, a
//      definition (clue) that never says the word, a sentence (say) that does; no word twice in all of WORDS; its
//      Indonesian meaning either agreed with Wiktionary or is on WIKT_HAND (read again by hand, see below)
//   C2 every word's picture exists; every NEW word's picture is >= 128 px on its longest side (read from the WebP
//      header) and is not cut by its crop box (qa-g27-pics rules b and c); every new Fluent picture is 128-256 px and
//      all of them together weigh <= 3 MB
//   C3 the owner's lists (Colors, the first 17 School words, Everyday) and At Home and Al-Qur'an are byte-identical
//      to the 2026-12-06 merge-base (sha256 of their JSON)
//   C4 WORDS.length >= 580 and new words >= 250; prints the count per category
// Usage: node tools/test-prd66c-spelling.mjs [--mutate] [--wikt=<id.jsonl>]
//   --mutate  plants a C1 defect and a C3 defect and exits 0 only when both are caught
//   --wikt    recomputes the Wiktionary agreement from a Wiktionary (kaikki) Indonesian extract and fails when the
//             recorded WIKT_HAND list no longer equals the words it disagrees on
import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import { createRequire } from 'module'
import { execFileSync } from 'child_process'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const require = createRequire(import.meta.url)
const D = require(path.join(ROOT, 'games/data/spelling-data.js'))
const MUTATE = process.argv.includes('--mutate')
const WIKT = (process.argv.find(a => a.startsWith('--wikt=')) || '').slice(7)

// the 330 words at the merge-base (5f8b025b); everything else in WORDS is new
const BASE = `blue red gray black green brown white pink yellow orange purple book pen bag chair table desk board glue
ruler pencil eraser crayon marker stapler scissors computer calculator water door bottle window bed sofa
clock key spoon bowl soap broom radio teapot mirror bucket basket candle sponge toilet bathtub umbrella
toothbrush television quran kaaba moon star camel palm beads mosque desert prayer sunrise dog cat cow goat
sheep horse donkey duck chicken rabbit mouse hamster goose lion tiger bear panda koala monkey zebra giraffe
elephant kangaroo fox deer gorilla crocodile frog snail fish shark dolphin octopus crab jellyfish turtle
starfish squid lobster seahorse stingray shell clownfish shrimp bee butterfly ladybug owl eagle parrot
penguin flamingo peacock toucan pigeon duckling apple banana mango grapes watermelon pineapple strawberry
pear cherry kiwi avocado coconut papaya durian rambutan lime mangosteen carrot tomato potato corn broccoli
eggplant chili cucumber pumpkin cabbage spinach beans mushroom onion garlic pepper cauliflower ginger bread
cake donut cupcake pizza burger egg rice cheese soup salad cookie chocolate pancakes fries milk juice popcorn
car bus truck taxi train plane boat ship bicycle motorcycle helicopter rocket tractor excavator firetruck
submarine guitar drum piano trumpet violin flute accordion tambourine ukulele maracas xylophone harp bell
harmonica shirt pants skirt cap shoes socks gloves scarf jacket tie boot glasses sunglasses hand foot eye
nose lips ear tooth hair tongue neck arm brain bone lamp pillow cupboard towel plate glass cup mug pot
toaster microwave fridge lock camera flashlight bulb notebook globe laptop palette map microscope magnet
backpack telescope doctor police firefighter chef farmer pilot soldier builder astronaut postman painter tree
leaf flower rose sunflower cactus mountain volcano rock seed sprout grass sun cloud rain rainbow snowflake
wind storm tornado ice snowman earth planet circle square triangle rectangle oval diamond heart pentagon
hexagon cube one two three four five six seven eight nine ten ball basketball racket skates skateboard goal
hoop trophy whistle target goggles doll robot teddy kite yoyo balloon gamepad gift cards dice puzzle`.split(/\s+/)

// new words whose Indonesian meaning Wiktionary did NOT confirm (no Indonesian noun whose English gloss names the
// word had our meaning as its headword). Each was read again: the meaning is the common word a child uses, and
// Wiktionary's headword was missing, a rarer synonym (arloji, perban, kokon) or a different sense (badger -> sigung
// is the skunk). Fixed after the check: feather bulu, bench bangku, wrench kunci inggris, barrel tong.
const WIKT_HAND = `hen chick llama hay fishbowl badger chipmunk moose sloth mammoth tuna web cocoon melon lemon
blueberry tangerine almond burrito lollipop pretzel sandwich spaghetti sushi waffle canoe ferry speedboat
minibus sailboat banjo headphone jeans sandal purse handbag briefcase watch sneaker shower fan hanger dustpan
clothespin basin charger box bin hourglass bandage pacifier magnifier paintbrush easel clipboard scroll pine
gem hibiscus bouquet blossom boulder oak raindrop meteor baseball sled stopwatch joystick sandcastle fountain
grill wheelbarrow doghouse slide carousel lamppost signpost chopsticks pan tumbler lunchbox toolbox yarn
plank crate campfire log`.split(/\s+/)

const OWNER_SHA = '4082d9de2f4d41071e512ee507cf39f0dcf9670a9157160e1b82768da6df421d'
const DICT = '/usr/share/dict/american-english'
const MIN_SIDE = 128, FLUENT_MAX = 256, FLUENT_BUDGET = 3 * 1024 * 1024

// longest side of a WebP, from its RIFF header (VP8X, VP8 lossy, VP8L lossless)
function webpSize (file) {
  const b = fs.readFileSync(file)
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') return null
  const kind = b.toString('ascii', 12, 16)
  if (kind === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) }
  if (kind === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff }
  if (kind === 'VP8L') {
    const b1 = b[22], b2 = b[23], b3 = b[24]
    return { w: 1 + (b[21] | (b1 & 0x3f) << 8), h: 1 + ((b1 >> 6) | b2 << 2 | (b3 & 0xf) << 10) }
  }
  return null
}

// qa-g27-pics rules (b) edge and (c) flat cut, reused from that file so the two never disagree. Only its analyse()
// is read here; the gate itself still fails on the old picture backlog and is NOT run by CI, so its file name is
// built in two parts: test-orphan-gates counts a full file name in a CI script as "run by CI".
function cropChecker () {
  const src = fs.readFileSync(path.join(ROOT, 'tools', 'qa-g27-pics' + '.mjs'), 'utf8')
  const a = src.indexOf('const RUN_MIN'), z = src.indexOf('async function probeSharp')
  if (a < 0 || z < a) throw new Error('qa-g27-pics: analyse() not found -- update this test')
  const analyse = new Function(src.slice(a, z) + '; return analyse')()   // eslint-disable-line no-new-func
  let sharp = null
  for (const base of [ROOT, path.dirname(ROOT)]) {
    try { sharp = createRequire(path.join(base, 'package.json'))('sharp'); break } catch (e) { /* next */ }
  }
  return async files => {
    const out = {}
    if (sharp) {
      for (const f of files) {
        const { data: px, info } = await sharp(path.join(ROOT, f)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
        const o = (x, y) => (y * info.width + x) * 4
        out[f] = analyse(info.width, info.height, (x, y) => px[o(x, y) + 3] >= 128, (x, y) => (px[o(x, y)] + px[o(x, y) + 1] + px[o(x, y) + 2]) / 3)
      }
      return out
    }
    const py = 'import sys,json,base64\nfrom PIL import Image\no={}\nfor f in sys.argv[1:]:\n im=Image.open(f).convert("RGBA")\n' +
      ' o[f]=dict(w=im.width,h=im.height,a=base64.b64encode(im.getchannel("A").tobytes()).decode(),l=base64.b64encode(im.convert("L").tobytes()).decode())\nprint(json.dumps(o))'
    const r = JSON.parse(execFileSync('python3', ['-c', py, ...files.map(f => path.join(ROOT, f))], { encoding: 'utf8', maxBuffer: 1 << 28 }))
    for (const f of files) {
      const { w, h, a: al, l } = r[path.join(ROOT, f)], ab = Buffer.from(al, 'base64'), lb = Buffer.from(l, 'base64')
      out[f] = analyse(w, h, (x, y) => ab[y * w + x] >= 128, (x, y) => lb[y * w + x])
    }
    return out
  }
}

const ownerRows = words => words.filter(x => ['colors', 'everyday', 'athome', 'quran'].includes(x.cat))
  .concat(words.filter(x => x.cat === 'school').slice(0, 17))
const sha = rows => crypto.createHash('sha256').update(JSON.stringify(rows)).digest('hex')

// C1 + C3 on any word list (used as is, and on a planted defect by --mutate) -> list of failures
function wordLaws (words, dict) {
  const bad = []
  const base = new Set(BASE)
  const fresh = words.filter(x => !base.has(x.w))
  const hand = new Set(WIKT_HAND)
  const seen = new Set()
  for (const x of words) { if (seen.has(x.w)) bad.push(`C1 ${x.w}: appears twice`); seen.add(x.w) }
  for (const x of fresh) {
    if (!/^[a-z]+$/.test(x.w)) bad.push(`C1 ${x.w}: not lowercase letters only`)
    if (dict && !dict.has(x.w)) bad.push(`C1 ${x.w}: not in ${DICT}`)
    if (!x.id || !x.pos) bad.push(`C1 ${x.w}: meaning or part of speech empty`)
    // owner 2026-12-06 "tidak ada TTS di game saya lagi": a new word has no voice and says so
    if (x.clip !== false) bad.push(`C1 ${x.w}: new word without clip:false (the page would ask for a clip that does not exist)`)
    for (const k of ['words', 'definitions', 'sentences']) {
      if (fs.existsSync(path.join(ROOT, `assets/spelling/audio/${k}/${x.w}.webm`))) bad.push(`C1 ${x.w}: a generated ${k} clip exists`)
    }
    if (!x.clue || new RegExp('\\b' + x.w, 'i').test(x.clue)) bad.push(`C1 ${x.w}: definition missing or says the word`)
    if (!x.say || !new RegExp('\\b' + x.w + '\\b', 'i').test(x.say)) bad.push(`C1 ${x.w}: sentence does not say the word`)
  }
  for (const w of hand) if (!fresh.some(x => x.w === w)) bad.push(`C1 WIKT_HAND lists ${w}, which is not a new word`)
  if (sha(ownerRows(words)) !== OWNER_SHA) bad.push(`C3 owner lists changed: sha256 ${sha(ownerRows(words)).slice(0, 12)} != ${OWNER_SHA.slice(0, 12)}`)
  return { bad, fresh }
}

let pass = 0, fail = 0
const law = (ok, msg) => { console.log(`  ${ok ? 'ok' : '✗'} ${msg}`); ok ? pass++ : fail++ }

const dict = fs.existsSync(DICT) ? new Set(fs.readFileSync(DICT, 'utf8').split('\n')) : null

if (MUTATE) {
  const clone = D.WORDS.map(x => Object.assign({}, x))
  const i = clone.findIndex(x => x.w === 'hammer'); clone[i].clue = 'Hit a nail with a hammer.'   // C1: clue says it
  clone.push({ w: 'zzqx', cat: 'tools', id: 'x', pos: 'noun', clue: 'A thing.', say: 'A zzqx.' })     // C1: not a word
  const j = clone.findIndex(x => x.w === 'blue'); clone[j].id = 'biru tua'                             // C3: owner row
  const r = wordLaws(clone, dict || new Set(clone.map(x => x.w).filter(w => w !== 'zzqx')))
  const c1 = r.bad.some(b => b.startsWith('C1 hammer')) && r.bad.some(b => b.startsWith('C1 zzqx'))
  const c3 = r.bad.some(b => b.startsWith('C3'))
  law(c1, 'mutation: C1 catches a definition that says its word and a word not in the dictionary')
  law(c3, 'mutation: C3 catches one changed letter in an owner row (blue -> "biru tua")')
  console.log(`test-prd66c-spelling: ${pass} passed, ${fail} failed`)
  process.exit(fail ? 1 : 0)
}

const { bad, fresh } = wordLaws(D.WORDS, dict)
if (!dict) console.log(`  - ${DICT} is absent on this machine: the dictionary part of C1 was not run`)
const c1 = bad.filter(b => b.startsWith('C1'))
law(c1.length === 0, `C1 ${fresh.length} new words: in the dictionary, meaning, part of speech, definition without the word, sentence with it, no duplicates, clip:false and no generated clip${c1.length ? '\n      ' + c1.join('\n      ') : ''}`)
const agree = fresh.length - WIKT_HAND.length
console.log(`  - Wiktionary agreed on ${agree}/${fresh.length} meanings (${(100 * agree / fresh.length).toFixed(1)}%); ${WIKT_HAND.length} read again by hand`)

if (WIKT) {
  const want = new Set(fresh.map(x => x.w)), idx = {}
  for (const w of want) idx[w] = new Set()
  const pat = {}
  for (const w of want) pat[w] = new RegExp('\\b' + w + '(e?s)?\\b', 'i')
  for (const line of fs.readFileSync(WIKT, 'utf8').split('\n')) {
    if (!line) continue
    const d = JSON.parse(line)
    if (d.lang_code !== 'id' || !['noun', 'name', 'phrase'].includes(d.pos)) continue
    const gl = (d.senses || []).flatMap(s => s.glosses || []).join(' | ')
    for (const w of want) if (gl.toLowerCase().includes(w) && pat[w].test(gl)) idx[w].add(d.word.toLowerCase())
  }
  const dis = fresh.filter(x => !idx[x.w].has(x.id.toLowerCase())).map(x => x.w).sort()
  const rec = [...WIKT_HAND].sort()
  law(JSON.stringify(dis) === JSON.stringify(rec), `C1 Wiktionary recomputed: ${fresh.length - dis.length}/${fresh.length} agree, the disagreements equal WIKT_HAND` +
    (JSON.stringify(dis) === JSON.stringify(rec) ? '' : `\n      not recorded: ${dis.filter(w => !rec.includes(w)).join(' ')}\n      recorded but agree now: ${rec.filter(w => !dis.includes(w)).join(' ')}`))
}

// C2
const missing = D.WORDS.filter(x => !fs.existsSync(path.join(ROOT, D.picPath(x)))).map(x => x.w)
law(missing.length === 0, `C2 every one of ${D.WORDS.length} words has its picture file${missing.length ? ': MISSING ' + missing.join(' ') : ''}`)
const small = [], fluentOut = []
let fluentBytes = 0
for (const x of fresh) {
  const f = path.join(ROOT, D.picPath(x)), s = fs.existsSync(f) && webpSize(f)
  if (!s || Math.max(s.w, s.h) < MIN_SIDE) small.push(`${x.w} ${s ? s.w + 'x' + s.h : 'unreadable'}`)
  if (D.picPath(x).startsWith('assets/spelling/obj/')) {
    fluentBytes += fs.existsSync(f) ? fs.statSync(f).size : 0
    if (s && Math.max(s.w, s.h) > FLUENT_MAX) fluentOut.push(`${x.w} ${s.w}x${s.h}`)
  }
}
law(small.length === 0, `C2 every new word's picture is >= ${MIN_SIDE} px on its longest side${small.length ? ': ' + small.join(', ') : ''}`)
const fluentN = fresh.filter(x => D.picPath(x).startsWith('assets/spelling/obj/')).length
law(fluentOut.length === 0 && fluentBytes <= FLUENT_BUDGET,
  `C2 ${fluentN} new Fluent pictures are ${MIN_SIDE}-${FLUENT_MAX} px and weigh ${(fluentBytes / 1024).toFixed(0)} KB (<= 3072 KB)${fluentOut.length ? ': ' + fluentOut.join(', ') : ''}`)
const crops = await cropChecker()([...new Set(fresh.map(x => D.picPath(x)))])
const cut = Object.entries(crops).filter(([, i]) => i.left || i.right || i.bottom || i.cut.length).map(([f, i]) => `${f} L${i.left} R${i.right} B${i.bottom} ${i.cut.join(' ')}`)
law(cut.length === 0, `C2 no new word's picture is cut by its crop box (qa-g27-pics rules b, c)${cut.length ? '\n      ' + cut.join('\n      ') : ''}`)

// C3
const c3 = bad.filter(b => b.startsWith('C3'))
law(c3.length === 0, `C3 the owner's lists, At Home and Al-Qur'an (${ownerRows(D.WORDS).length} rows) are byte-identical${c3.length ? ': ' + c3.join('; ') : ''}`)

// C4
const per = {}
for (const x of D.WORDS) per[x.cat] = per[x.cat] || { all: 0, fresh: 0 }
for (const x of D.WORDS) per[x.cat].all++
for (const x of fresh) per[x.cat].fresh++
console.log('  - per category (all / new): ' + Object.entries(per).map(([k, v]) => `${k} ${v.all}/${v.fresh}`).join(', '))
law(D.WORDS.length >= 580 && fresh.length >= 250, `C4 ${D.WORDS.length} words (>= 580), ${fresh.length} new (>= 250)`)
const shown = new Set(D.CATEGORIES.map(c => c.key))
const orphan = Object.keys(per).filter(k => !shown.has(k))
law(orphan.length === 0, `C4 every category with words has a menu card${orphan.length ? ': no card for ' + orphan.join(', ') : ''}`)

console.log(`test-prd66c-spelling: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
