// PRD-66B step 01: candidate words from the FrequencyWords list (OpenSubtitles en_50k, CC BY-SA 4.0).
// Keeps lower-case words the system spelling list knows, drops the ban list (tools/vocab/ban.txt), words under
// 2 letters and regular inflections whose lemma is also a candidate (the lemma takes the better rank; the
// inflection is recorded so an example may use it, law B3). Derived words with their own meaning stay
// (careful, carefully, careless; teacher; interesting) — the exception list below names the -s/-ed/-ing forms
// that are words in their own right.
// Output: $VOCAB_WORK/candidates.json  [{w, rank, freq, infl: [forms]}] ordered by rank, ranks renumbered 1..n.
// Run: node tools/vocab/01-candidates.mjs
import fs from 'node:fs'
import path from 'node:path'
import { SRC, readBan, writeJSON, work, LEVEL_TOP, MAX_LEVEL } from './lib.mjs'

const freqFile = path.join(SRC, 'en_50k.txt')
const dictFile = process.env.VOCAB_DICT || '/usr/share/dict/american-english'
const dict = new Set(fs.readFileSync(dictFile, 'utf8').split('\n'))
const ban = readBan()

// -s / -ed / -ing / -er / -est forms that are lemmas with their own meaning, never folded into a "base"
const OWN = new Set(`news glasses clothes pants jeans scissors means series species physics politics mathematics
  thanks goods arms wages headquarters outskirts stairs trousers shorts savings belongings congratulations surroundings
  during morning evening nothing something anything everything thing king ring sing bring spring string swing wing sting
  ceiling building meeting feeling wedding clothing painting beginning darling pudding stocking shilling sibling
  interesting interested boring bored exciting excited tired married worried scared surprised amazing amazed
  embarrassed embarrassing confused confusing pleased worrying frightened frightening annoying annoyed disappointed
  disappointing shocked shocking used fed advanced talented skilled crowded naked wicked sacred beloved
  red bed need seed feed speed weed shed bleed breed greed hundred
  bus yes this his has was is us plus gas lens bias thus famous less unless across always perhaps
  sometimes towards afterwards upstairs downstairs indoors outdoors overseas
  never ever over under after other water paper corner letter number member summer winter weather mother father
  brother sister daughter dinner finger hunger danger anger power tower flower shower river silver butter matter
  better bitter litter ladder rather either neither whether together forever however whatever whenever wherever
  never answer offer order border cover lover silver monster master mister sister officer manager
  best west rest test chest nest guest interest forest honest modest request contest protest
  teacher player singer driver writer reader worker owner leader farmer killer lover dancer`.split(/\s+/).filter(Boolean))

function baseCandidates (w) {
  const c = []
  const add = (b, why) => { if (b.length >= 3) c.push([b, why]) }
  if (/ies$/.test(w)) add(w.slice(0, -3) + 'y', 's')
  if (/(s|x|z|ch|sh|o)es$/.test(w)) add(w.slice(0, -2), 's')
  if (/[^s']s$/.test(w)) add(w.slice(0, -1), 's')
  if (/ied$/.test(w)) add(w.slice(0, -3) + 'y', 'ed')
  if (/ed$/.test(w)) { add(w.slice(0, -2), 'ed'); add(w.slice(0, -1), 'ed'); if (/(.)\1ed$/.test(w)) add(w.slice(0, -3), 'ed') }
  if (/ing$/.test(w)) { add(w.slice(0, -3), 'ing'); add(w.slice(0, -3) + 'e', 'ing'); if (/(.)\1ing$/.test(w)) add(w.slice(0, -4), 'ing'); if (/ying$/.test(w)) add(w.slice(0, -4) + 'ie', 'ing') }
  return c
}
// irregular forms folded into their lemma (the lemma is taught; the form is recorded for examples)
const IRREG = Object.entries({
  be: 'am is are was were been being', have: 'has had having', do: 'does did done doing', go: 'goes went gone going',
  say: 'says said', make: 'made', get: 'got gotten', know: 'knew known', think: 'thought', take: 'took taken',
  see: 'saw seen', come: 'came', give: 'gave given', find: 'found', tell: 'told', feel: 'felt', leave: 'left',
  bring: 'brought', begin: 'began begun', keep: 'kept', hold: 'held', write: 'wrote written', stand: 'stood',
  hear: 'heard', let: 'lets', mean: 'meant', meet: 'met', run: 'ran', pay: 'paid', sit: 'sat', speak: 'spoke spoken',
  lie: 'lay lain', lead: 'led', grow: 'grew grown', lose: 'lost', fall: 'fell fallen', send: 'sent', build: 'built',
  understand: 'understood', draw: 'drew drawn', break: 'broke broken', spend: 'spent', drive: 'drove driven',
  buy: 'bought', wear: 'wore worn', choose: 'chose chosen', eat: 'ate eaten', teach: 'taught', catch: 'caught',
  fight: 'fought', throw: 'threw thrown', sell: 'sold', sleep: 'slept', fly: 'flew flown', forget: 'forgot forgotten',
  swim: 'swam swum', drink: 'drank drunk', sing: 'sang sung', win: 'won', steal: 'stole stolen', ride: 'rode ridden',
  rise: 'rose risen', shake: 'shook shaken', wake: 'woke woken', hide: 'hid hidden', bite: 'bit bitten',
  feed: 'fed', lend: 'lent', hang: 'hung', light: 'lit', shine: 'shone', dig: 'dug', stick: 'stuck', strike: 'struck',
  freeze: 'froze frozen', forgive: 'forgave forgiven', bear: 'bore born borne', tear: 'tore torn', blow: 'blew blown',
  child: 'children', man: 'men', woman: 'women', person: 'people', foot: 'feet', tooth: 'teeth', mouse: 'mice',
  good: 'better best', bad: 'worse worst'
})
const FORM_OF = new Map()
for (const [lemma, forms] of IRREG) for (const f of forms.split(' ')) FORM_OF.set(f, lemma)
// irregular forms that are taught as words of their own all the same (people, children are kept as plurals of
// person/child would hide the most common forms)
for (const keep of ['people', 'children', 'better', 'best', 'left', 'found', 'born', 'used', 'rose', 'lay', 'bit', 'fed', 'light', 'lit']) FORM_OF.delete(keep)

const raw = fs.readFileSync(freqFile, 'utf8').split('\n').map(l => l.trim().split(/\s+/)).filter(p => p[0])
const seen = new Map()   // word -> {w, rank0, freq}
raw.forEach((p, i) => {
  const w = p[0]
  if (!/^[a-z]{2,}$/.test(w) || !dict.has(w) || ban.has(w) || seen.has(w)) return
  if (baseCandidates(w).some(([b]) => ban.has(b)) || ban.has(FORM_OF.get(w))) return   // idiots, killers: banned with their lemma
  seen.set(w, { w, rank0: i + 1, freq: +p[1] || 0, infl: [] })
})
const dropped = []
for (const o of seen.values()) {
  let lemma = FORM_OF.get(o.w)
  if (!lemma && !OWN.has(o.w)) {
    for (const [b] of baseCandidates(o.w)) if (seen.has(b) && b !== o.w) { lemma = b; break }
  }
  if (lemma && seen.has(lemma) && lemma !== o.w) {
    const L = seen.get(lemma)
    L.infl.push(o.w)
    if (o.rank0 < L.rank0) L.rank0 = o.rank0
    o.folded = lemma
    dropped.push([o.w, lemma])
  }
}
const list = [...seen.values()].filter(o => !o.folded).sort((a, b) => a.rank0 - b.rank0)
const limit = LEVEL_TOP[MAX_LEVEL]
const out = list.map((o, i) => ({ w: o.w, rank: i + 1, freq: o.freq, infl: o.infl }))
writeJSON(work('candidates.json'), out)
writeJSON(work('folded.json'), dropped)
console.log(`candidates ${out.length} (from ${raw.length} lines); folded inflections ${dropped.length}; stage range 1..${limit} (level <= ${MAX_LEVEL})`)
