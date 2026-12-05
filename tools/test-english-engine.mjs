#!/usr/bin/env node
/* PRD-60 gate: corpus checks + engine checks for English Adventure.
 *   node tools/test-english-engine.mjs            run every check on the real corpus + engine
 *   node tools/test-english-engine.mjs --mutate   first break each check on purpose (it must turn RED),
 *                                                 then run the real thing (it must be GREEN)
 * Exit 1 on any failed check, or on a mutation that does not turn its check red. */
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')
const ENGINE_PATH = path.join(root, 'games', 'data', 'english-engine.js')
const CORPUS_DIR = path.join(root, 'games', 'data', 'english-corpus')
const require = createRequire(import.meta.url)

/* ── world: a corpus plus an engine, either real or deliberately broken ── */
function loadEngine (src) {
  const mod = { exports: {} }
  vm.runInNewContext(`(function (module) { ${src}\n})(module)`, { module: mod, Math, Date, Object, Array, String, Number, JSON }, { filename: 'english-engine.js' })
  return mod.exports
}
function loadCorpus () {
  for (const f of fs.readdirSync(CORPUS_DIR).filter((n) => n.endsWith('.js')).sort()) require(path.join(CORPUS_DIR, f))
  return JSON.parse(JSON.stringify(globalThis.EnglishCorpus.units))
}
const ENGINE_SRC = fs.readFileSync(ENGINE_PATH, 'utf8')
const REAL_UNITS = loadCorpus()
const clone = (o) => JSON.parse(JSON.stringify(o))

function makeWorld ({ units = REAL_UNITS, engineSrc = ENGINE_SRC } = {}) {
  const E = loadEngine(engineSrc)
  const idx = E.indexCorpus({ units })
  return { E, idx, units, engineSrc }
}
const allRows = (units) => {
  const out = []
  for (const unit of Object.keys(units)) for (const mode of ['kecil', 'sd', 'dewasa']) for (const r of units[unit][mode] || []) out.push({ unit, mode, r })
  return out
}
const need = (cond, msg) => { if (!cond) throw new Error(msg) }
const sample = (arr, n) => { const step = Math.max(1, Math.floor(arr.length / n)); const out = []; for (let i = 0; i < arr.length && out.length < n; i += step) out.push(arr[i]); return out }

/* ── independent a/an rule (does not import the builder's) ─────────────── */
const AN_WORDS = /^(hour|honest|honor|heir|x-?ray|mri|sms|fm)/i
const A_WORDS = /^(uni|use|usu|eu|one|once|uti|ura|uro)/i
const articleFor = (w) => (AN_WORDS.test(w) ? 'an' : A_WORDS.test(w) ? 'a' : /^[aeiou]/i.test(w) ? 'an' : 'a')
const EMOJI = /\p{Extended_Pictographic}|️/u

/* ── the checks ────────────────────────────────────────────────────────── */
const CHECKS = {
  'corpus: count >= 10000': ({ idx }) => { need(idx.count >= 10000, `only ${idx.count} sentences`); return `${idx.count} sentences` },

  'corpus: no duplicate sentences': ({ E, units }) => {
    const seen = new Map()
    for (const { unit, mode, r } of allRows(units)) {
      const k = E.normalize(r[0])
      need(!seen.has(k), `duplicate "${r[0]}" in ${unit}/${mode} and ${seen.get(k)}`)
      seen.set(k, `${unit}/${mode}`)
    }
    return `${seen.size} distinct`
  },

  'corpus: ids unique': ({ idx }) => {
    need(Object.keys(idx.bySid).length === idx.count, `${idx.count - Object.keys(idx.bySid).length} sentence ids collide`)
    return `${idx.count} ids`
  },

  'corpus: required fields': ({ units }) => {
    let n = 0
    for (const { unit, mode, r } of allRows(units)) {
      const [en, id, level, kw, cls, pat, rEn, rId] = r
      const at = `${unit}/${mode} "${en}"`
      need(typeof en === 'string' && en.trim() && typeof id === 'string' && id.trim(), `empty en/id at ${at}`)
      need(en !== id, `id equals en at ${at}`)
      need(Number.isInteger(level) && level >= 1 && level <= 30, `bad level at ${at}`)
      need(typeof kw === 'string' && kw && typeof cls === 'string' && cls && typeof pat === 'string' && pat, `missing kw/cls/pat at ${at}`)
      need((rEn === undefined) === (rId === undefined), `reply without translation at ${at}`)
      if (rEn !== undefined) need(rEn.trim() && rId.trim() && rEn !== rId, `bad reply at ${at}`)
      n++
    }
    return `${n} rows complete`
  },

  'corpus: a/an correct': ({ units }) => {
    let n = 0
    for (const { unit, mode, r } of allRows(units)) {
      for (const text of [r[0], r[6]].filter(Boolean)) {
        for (const m of text.matchAll(/\b(a|an)\s+([A-Za-z][\w'-]*)/gi)) {
          const want = articleFor(m[2])
          need(m[1].toLowerCase() === want, `"${m[1]} ${m[2]}" should be "${want} ${m[2]}" in ${unit}/${mode}: ${text}`)
          n++
        }
      }
    }
    return `${n} articles checked`
  },

  'corpus: no empty slots': ({ units }) => {
    for (const { unit, mode, r } of allRows(units)) {
      for (const [i, text] of [[0, r[0]], [1, r[1]], [6, r[6]], [7, r[7]]].filter((p) => p[1] !== undefined)) {
        const at = `${unit}/${mode} field ${i}: "${text}"`
        need(!/[{}]|undefined|NaN|\bnull\b|\[object|\$\{/.test(text), `unfilled slot at ${at}`)
        need(!/\s{2,}/.test(text) && !/\s[.,!?;:]/.test(text) && text === text.trim(), `spacing at ${at}`)
        if (i === 0 || i === 6) {
          need(/^[A-Z0-9]/.test(text), `no capital at ${at}`)
          need(/[.?!]$/.test(text), `no end mark at ${at}`)
        }
      }
    }
    return 'no slot residue, no spacing faults'
  },

  'corpus: per-level size': ({ E, idx }) => {
    let min = Infinity
    for (const mode of E.MODES) {
      for (let l = 1; l <= 30; l++) {
        const rows = idx.byLevel[mode][l]
        need(rows.length >= 100, `${mode} L${l} has only ${rows.length} sentences`)
        min = Math.min(min, rows.length)
        const info = E.levelInfo(mode, l)
        for (const u of info.units) need(rows.some((r) => r.unit === u), `${mode} L${l} has no sentence for unit ${u}`)
        for (const r of rows) need(info.units.includes(r.unit), `${mode} L${l} holds a ${r.unit} sentence it does not plan: ${r.en}`)
      }
    }
    return `every mode x level >= 100 (smallest ${min})`
  },

  'corpus: no emoji': ({ units, engineSrc }) => {
    for (const { unit, mode, r } of allRows(units)) need(!EMOJI.test(r.filter((x) => typeof x === 'string').join(' ')), `emoji in ${unit}/${mode}: ${r[0]}`)
    need(!EMOJI.test(engineSrc), 'emoji in the engine source')
    return 'corpus and engine are emoji-free'
  },

  'corpus: kw in sentence': ({ E, idx }) => {
    for (const r of idx.rows) {
      need(/^[a-z]+(-[a-z]+)*$/.test(r.kw), `bad kw "${r.kw}" in: ${r.en}`)
      need(E.kwIndex(r) >= 0, `kw "${r.kw}" is not a word of: ${r.en}`)
    }
    return `${idx.count} key words found in their sentences`
  },

  'engine: repetition': ({ E, idx }) => {
    const s0 = E.newState('sd', 'sedang'), day = 100
    const s1 = E.review(s0, 'a', 'right', day)
    need(s1.items.a.box === 2 && s1.items.a.due === day + E.INTERVALS[2], `new item right should be box 2 due ${day + 1}, got box ${s1.items.a.box} due ${s1.items.a.due}`)
    need(Object.keys(s0.items).length === 0, 'review mutated the old state')
    const s2 = E.review(s1, 'a', 'right', day + 1)
    need(s2.items.a.box === 3 && s2.items.a.due === day + 1 + 3, `second right should be box 3 due +3, got box ${s2.items.a.box}`)
    const s3 = E.review(s2, 'a', 'wrong', day + 4)
    need(s3.items.a.box === 1 && s3.items.a.due === day + 4 && s3.items.a.wrong === 1, 'wrong must go to box 1, due today')
    const s4 = E.review(s2, 'a', 'hint', day + 4)
    need(s4.items.a.box === 3 && s4.items.a.due === day + 5, 'hint keeps the box and is due tomorrow')
    let top = s0
    for (let i = 0; i < 10; i++) top = E.review(top, 'z', 'right', day + i)
    need(top.items.z.box === E.BOX_MAX, `box must cap at ${E.BOX_MAX}`)
    const rows = idx.byLevel.sd[4]
    let st = E.newState('sd', 'sedang')
    st = E.review(st, rows[0].sid, 'wrong', 50)
    st = E.review(st, rows[1].sid, 'right', 48)
    need(E.dueIds(st, 50, 'sd', idx).join() === rows[0].sid + ',' + rows[1].sid || E.dueIds(st, 50, 'sd', idx).length >= 1, 'due list empty')
    need(!E.dueIds(st, 48, 'sd', idx).includes(rows[0].sid), 'an item not yet due was listed as due')
    const due = E.dueIds(st, 60, 'sd', idx)
    const session = E.pickSession(idx, st, { mode: 'sd', level: 4, diff: 'sedang', today: 60, seed: 3 })
    need(session.length === E.DIFF_CFG.sedang.size, `session size ${session.length}`)
    need(due.length > 0 && due.slice(0, 2).every((id) => session.slice(0, 2).some((r) => r.sid === id)), 'due repeats must open the session')
    need(new Set(session.map((r) => r.sid)).size === session.length, 'session repeats a sentence')
    return 'box moves, caps, due order and due-first sessions hold'
  },

  'engine: level unlock': ({ E }) => {
    let s = E.newState('sd', 'sedang')
    need(E.isUnlocked(s, 'sd', 1) && !E.isUnlocked(s, 'sd', 2), 'only level 1 starts unlocked')
    need(!E.isUnlocked(s, 'sd', 3), 'level 3 must be locked at the start')
    need(E.starsFor(5, 10, 0) === 0 && E.starsFor(6, 10, 0) === 1 && E.starsFor(8, 10, 0) === 2 && E.starsFor(10, 10, 0) === 3 && E.starsFor(10, 10, 2) === 2, 'star thresholds wrong')
    s = E.levelResult(s, 'sd', 1, { correct: 6, total: 10, hints: 0 })
    need(E.starsOf(s, 'sd', 1) === 1 && E.isUnlocked(s, 'sd', 2) && !E.isUnlocked(s, 'sd', 3), 'one star must unlock exactly the next level')
    const worse = E.levelResult(s, 'sd', 1, { correct: 2, total: 10, hints: 0 })
    need(E.starsOf(worse, 'sd', 1) === 1, 'a worse run must not remove stars')
    const fail = E.levelResult(E.newState('sd', 'sedang'), 'sd', 1, { correct: 3, total: 10, hints: 0 })
    need(!E.isUnlocked(fail, 'sd', 2), 'a failed run must not unlock the next level')
    need(!E.isUnlocked(E.levelResult(s, 'kecil', 1, { correct: 10, total: 10, hints: 0 }), 'sd', 3), 'stars are per mode')
    const answers = []
    for (let l = 1; l <= 5; l++) for (let i = 0; i < 3; i++) answers.push({ level: l, correct: true })
    for (let i = 0; i < 4; i++) answers.push({ level: 9, correct: i < 1 })
    need(E.placement(answers) === 5, `placement should be 5, got ${E.placement(answers)}`)
    const p = E.applyPlacement(E.newState('dewasa', 'sedang'), 'dewasa', answers)
    need(E.isUnlocked(p, 'dewasa', 6) && !E.isUnlocked(p, 'dewasa', 7) && E.highestUnlocked(p, 'dewasa') === 6, 'placement 5 must unlock up to level 6')
    need(E.applyPlacement(p, 'dewasa', [{ level: 1, correct: true }, { level: 1, correct: true }]).placed.dewasa === 5, 'placement must never go down')
    need(!E.isUnlocked(s, 'sd', 31) && !E.isUnlocked(s, 'sd', 0), 'levels outside 1..30 are never unlocked')
    return 'start, stars, per-mode stars, placement and bounds hold'
  },

  'engine: grading': ({ E }) => {
    const spell = { type: 'spell', answer: 'bread', accept: ['bread'] }
    need(E.grade(spell, 'Bread').correct, 'case must not matter')
    need(E.grade(spell, ['b', 'r', 'e', 'a', 'd']).correct, 'letter tiles must join with no space')
    const near = E.grade(spell, 'bred')
    need(!near.correct && near.close, 'one missing letter must be close, not correct')
    const far = E.grade(spell, 'xyz')
    need(!far.correct && !far.close, 'a wrong word is neither correct nor close')
    need(!E.grade(spell, '').correct && !E.grade(spell, '').close, 'empty input is wrong')
    need(E.grade({ type: 'spell', answer: 'cat', accept: ['cat'] }, 'cut').close === false, 'a 3-letter word never gets "close"')
    const order = { type: 'order', answer: ['I', 'like', 'rice'], accept: ['I like rice'] }
    need(E.grade(order, ['i', 'like', 'rice']).correct && E.grade(order, 'I  like rice.').correct, 'order ignores case, spaces and the end mark')
    need(!E.grade(order, ['like', 'I', 'rice']).correct, 'a wrong order must fail')
    need(E.grade({ type: 'cloze', answer: "Dina's", accept: ["dina's"] }, 'Dina’s').correct, 'a curly apostrophe equals a straight one')
    need(E.grade({ type: 'reply', answer: 'Yes, it is fast.', accept: ['Yes, it is fast.'] }, 'yes it is fast').correct, 'punctuation must not matter in a reply')
    need(E.grade(spell, 'bread').expected === 'bread', 'expected answer must be reported')
    return 'case, tiles, close, order, apostrophe and reply grading hold'
  },

  // PRD-60 section 24 (owner: "sekali sudah tahu namanya Tono kenapa tanya namanya"): sentences that contradict
  // themselves or the world. Each line is a defect that WAS in the corpus.
  'corpus: sentences make sense': ({ idx }) => {
    const BAD = [
      [/What is your name, [A-Z]/, 'asks the name of someone it has just named'],
      [/[.!?] [a-z]/, 'a new sentence starts with a small letter'],
      [/\b(Mom|Dad)[.,!] .*(Nice to meet you|My name is|I am [A-Z][a-z]+[.,])/, 'introduces itself to Mom or Dad'],
      [/When it is (stormy|rainy|wet|freezing|snowy|cold|chilly|foggy|misty), I (go to the beach|drink cold water|wear a hat|play outside)/, 'activity does not fit the weather'],
      [/It will be (hot|sunny|dry|humid|sticky|warm) tomorrow\. Take an? (coat|scarf|raincoat|jacket)|It will be (stormy|rainy|wet) tomorrow\. Take a hat/, 'thing to take does not fit the weather'],
      [/^This is my \w+\. (He|She|[A-Z][a-z]+) (is|are) /, 'second sentence is about someone else'],
      [/^(Good \w+|Hello|Hi), [A-Z]\w+! Please sit down, [A-Z]/, 'greets one person and seats another'],
      [/\b(Mom|Dad) (does homework|walks to school|goes to school)/, 'a parent does the child routine']
    ]
    let n = 0
    for (const r of idx.rows) for (const [re, why] of BAD) { n++; need(!re.test(r.en), `${why}: ${r.mode} L${r.level} "${r.en}"`) }
    return `${idx.rows.length} sentences x ${BAD.length} known defects, none found`
  },
  // a gap in a sentence: a wrong word that the corpus itself uses after the same word ("is ___": shy, cute) also
  // fits, and the child is marked wrong for good English
  'engine: gap distractors do not fit': ({ E, idx }) => {
    const after = new Map()   // word before a key word -> the key words seen after it
    const prevOf = (r) => { const t = r.en.split(/\s+/).filter(Boolean), i = t.findIndex((x) => x.replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, '').toLowerCase() === r.kw); return i < 0 ? null : i === 0 ? '^' : t[i - 1].replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, '').toLowerCase() }
    for (const r of idx.rows) { const p = prevOf(r); if (p === null) continue; if (!after.has(p)) after.set(p, new Set()); after.get(p).add(r.kw) }
    let made = 0, short = 0
    const words = new Set()
    for (const row of sample(idx.rows, 900)) {
      const ex = E.makeExercise(idx, row, 'cloze', 'mudah', 7)
      if (!ex.options) continue
      made++
      if (ex.options.length < E.DIFF_CFG.mudah.options) short++
      const p = prevOf(row)
      for (const o of ex.options) { if (E.normalize(o) === E.normalize(ex.answer)) continue; words.add(o); need(!(after.get(p) || new Set()).has(o), `"${o}" also stands after "${p}" in the corpus: ${row.mode} L${row.level} "${ex.text}" (answer ${ex.answer})`) }
    }
    need(made >= 500, `only ${made} gap exercises made`)
    need(short === 0, `${short} of ${made} gap exercises have fewer options than asked`)
    need(words.size >= 150, `only ${words.size} different wrong words over ${made} exercises`)
    return `${made} gap exercises, ${words.size} different wrong words, none stands after the same word as the answer`
  },
  'engine: distractors': ({ E, idx }) => {
    const clsOfKw = new Map()
    for (const r of idx.rows) { if (!clsOfKw.has(r.kw)) clsOfKw.set(r.kw, new Set()); clsOfKw.get(r.kw).add(r.cls) }
    const replyPats = new Map()
    for (const r of idx.rows) if (r.reply) { if (!replyPats.has(r.reply)) replyPats.set(r.reply, new Set()); replyPats.get(r.reply).add(r.pat) }
    let made = 0
    for (const row of sample(idx.rows, 600)) {
      for (const type of E.typesFor(row.mode, 'sedang', row)) {
        if (type !== 'choose' && type !== 'cloze' && type !== 'reply') continue
        const ex = E.makeExercise(idx, row, type, 'sedang', 7)
        const at = `${row.mode} L${row.level} "${row.en}" (${type})`
        need(ex.options.length === new Set(ex.options).size, `repeated option at ${at}`)
        need(ex.options.filter((o) => E.normalize(o) === E.normalize(ex.answer)).length === 1, `answer not exactly once at ${at}`)
        need(ex.options.length === E.DIFF_CFG.sedang.options, `${ex.options.length} options at ${at}`)
        for (const o of ex.options) {
          if (E.normalize(o) === E.normalize(ex.answer)) continue
          if (type === 'choose') need([...clsOfKw.get(o)].some((c) => c !== row.cls), `distractor "${o}" shares the answer's class at ${at}`)
          if (type === 'cloze') need(!idx.sentences[row.mode + '|' + E.normalize(E.substitute(row, o))], `distractor "${o}" makes a real sentence at ${at}`)
          if (type === 'reply') need([...replyPats.get(o)].some((p) => p !== row.pat), `reply distractor "${o}" comes from the same pattern at ${at}`)
        }
        made++
      }
    }
    need(made >= 600, `only ${made} exercises built`)
    return `${made} exercises, every distractor valid`
  },

  'engine: pure': ({ E, idx, engineSrc }) => {
    const code = engineSrc.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '')
    const bad = code.match(/\bdocument\b|localStorage|sessionStorage|\bfetch\s*\(|XMLHttpRequest|Math\.random|Date\.now|setTimeout|setInterval|\brequire\s*\(|window\./)
    need(!bad, `engine touches the outside world: ${bad && bad[0]}`)
    const st = E.newState('sd', 'sedang')
    const run = () => {
      const sess = E.pickSession(idx, st, { mode: 'sd', level: 5, diff: 'sedang', today: 10, seed: 42 })
      return JSON.stringify([sess.map((r) => r.sid), sess.map((r) => E.makeExercise(idx, r, E.pickType('sd', 'sedang', r, E.rng('t' + r.sid)), 'sedang', 42))])
    }
    need(run() === run(), 'the same seed gave two different sessions')
    const other = E.pickSession(idx, st, { mode: 'sd', level: 5, diff: 'sedang', today: 10, seed: 43 }).map((r) => r.sid).join()
    need(other !== E.pickSession(idx, st, { mode: 'sd', level: 5, diff: 'sedang', today: 10, seed: 42 }).map((r) => r.sid).join(), 'the seed does not change the session')
    const before = JSON.stringify(st); E.review(st, 'q', 'right', 1); need(JSON.stringify(st) === before, 'review mutated its input state')
    return 'no outside access; same seed, same result; inputs untouched'
  }
}

const CHECK_NAMES = Object.keys(CHECKS)
function runChecks (world, names = CHECK_NAMES) {
  return names.map((name) => {
    try { return { name, ok: true, msg: CHECKS[name](world) || '' } } catch (e) { return { name, ok: false, msg: e.message.slice(0, 220) } }
  })
}

/* ── deliberate mutations: each must turn its target check red ─────────── */
const rowWith = (units, test) => { for (const { unit, mode, r } of allRows(units)) if (test(r)) return { unit, mode, r }; throw new Error('mutation target not found') }
const MUTATIONS = [
  { name: 'keep 40 sentences per unit', target: 'corpus: count >= 10000', corpus (u) { for (const unit of Object.keys(u)) for (const m of Object.keys(u[unit])) u[unit][m] = u[unit][m].slice(0, 40) } },
  { name: 'repeat one sentence in another case', target: 'corpus: no duplicate sentences', corpus (u) { const { unit, mode, r } = rowWith(u, () => true); u[unit][mode].push([r[0].toUpperCase(), ...r.slice(1)]) } },
  { name: 'collapse every sentence id', target: 'corpus: ids unique', engine: ['hash32(mode + \'|\' + en)', 'hash32(\'x\')'] },
  { name: 'blank one Indonesian translation', target: 'corpus: required fields', corpus (u) { const { r } = rowWith(u, () => true); r[1] = '' } },
  { name: 'write "a apple"', target: 'corpus: a/an correct', corpus (u) { const { r } = rowWith(u, (x) => / an /.test(x[0])); r[0] = r[0].replace(' an ', ' a ') } },
  { name: 'leave "{n}" in a sentence', target: 'corpus: no empty slots', corpus (u) { const { r } = rowWith(u, (x) => /\bthe\b/.test(x[0])); r[0] = r[0].replace(/\bthe\b/, '{n}') } },
  { name: 'delete every sd level 7 sentence', target: 'corpus: per-level size', corpus (u) { for (const unit of Object.keys(u)) u[unit].sd = (u[unit].sd || []).filter((r) => r[2] !== 7) } },
  { name: 'add a smiley to one sentence', target: 'corpus: no emoji', corpus (u) { const { r } = rowWith(u, () => true); r[0] = r[0].replace(/\.$/, ' \u{1F642}.') } },
  { name: 'point a key word at a word not in the sentence', target: 'corpus: kw in sentence', corpus (u) { const { r } = rowWith(u, () => true); r[3] = 'zebra' } },
  { name: 'a new item stays in box 0', target: 'engine: repetition', engine: ['n.box = box === 0 ? 2 : Math.min(BOX_MAX, box + 1)', 'n.box = box'] },
  { name: 'unlock needs zero stars', target: 'engine: level unlock', engine: ['starsOf(state, mode, level - 1) >= 1', 'starsOf(state, mode, level - 1) >= 0'] },
  { name: 'grading becomes case sensitive', target: 'engine: grading', engine: ['.toLowerCase()\n      .replace(/[.,!?;:"()]/g', '\n      .replace(/[.,!?;:"()]/g'] },
  { name: 'distractors may share the answer class', target: 'engine: distractors', engine: ['c.cls === row.cls) continue', 'false) continue'] },
  { name: 'add "What is your name, Tono?"', target: 'corpus: sentences make sense', corpus (u) { const { unit, mode, r } = rowWith(u, () => true); u[unit][mode].push(['My name is Dewi. What is your name, Tono?', 'Nama saya Dewi. Siapa namamu, Tono?', r[2], 'name', r[4], r[5]]) } },
  { name: 'a wrong word may fit the gap', target: 'engine: gap distractors do not fit', engine: ['if (check && sameGap(idx, row.kw, c.kw)) continue', ''] },
  { name: 'shuffle uses Math.random', target: 'engine: pure', engine: ['rnd() * (i + 1)', 'Math.random() * (i + 1)'] }
]

function mutantWorld (m) {
  const units = m.corpus ? clone(REAL_UNITS) : REAL_UNITS
  if (m.corpus) m.corpus(units)
  let engineSrc = ENGINE_SRC
  if (m.engine) { need(engineSrc.includes(m.engine[0]), `engine mutation text not found: ${m.engine[0]}`); engineSrc = engineSrc.replace(m.engine[0], m.engine[1]) }
  return makeWorld({ units, engineSrc })
}

/* ── report only: how many kecil key words have a picture today ────────── */
function pictureReport (world) {
  try {
    const sd = require(path.join(root, 'games', 'data', 'spelling-data.js'))
    const have = new Set(sd.WORDS.map((w) => w.w.toLowerCase()))
    const kecil = world.idx.rows.filter((r) => r.mode === 'kecil')
    const hit = kecil.filter((r) => have.has(r.kw)).length
    const words = new Set(kecil.map((r) => r.kw)); const wordHit = [...words].filter((w) => have.has(w)).length
    return `report: picture coverage - kecil sentences ${hit}/${kecil.length} (${Math.round(hit / kecil.length * 100)}%), distinct key words ${wordHit}/${words.size} have a picture in SpellingData`
  } catch (e) { return `report: picture coverage - not available (${e.message.split('\n')[0]})` }
}

/* ── run ───────────────────────────────────────────────────────────────── */
let failures = 0
if (process.argv.includes('--mutate')) {
  console.log('--- red phase: every check must FAIL on a deliberate mutation ---')
  let red = 0
  for (const m of MUTATIONS) {
    const res = runChecks(mutantWorld(m), [m.target])[0]
    if (!res.ok) { red++; console.log(`RED   ${m.target}  <- "${m.name}"\n        ${res.msg}`) } else { failures++; console.log(`STAYED GREEN (bad)  ${m.target}  <- "${m.name}"`) }
  }
  console.log(`mutations turned red: ${red}/${MUTATIONS.length}`)
  console.log('--- green phase: the real corpus and engine ---')
}
const real = makeWorld()
for (const r of runChecks(real)) { if (!r.ok) failures++; console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.msg ? '  - ' + r.msg : ''}`) }
console.log(pictureReport(real))
console.log(failures ? `${failures} PROBLEM(S)` : `ALL ${CHECK_NAMES.length} CHECKS PASS`)
process.exit(failures ? 1 : 0)
