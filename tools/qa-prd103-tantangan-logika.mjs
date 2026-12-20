// qa-prd103-tantangan-logika.mjs: PRD-103 phase 1, the pure module games/data/bengkel-tantangan.js (no browser).
//   H1  every phase-1 family x level x 1,000 seeds makes a valid target; solve(card) is accepted by check; it fits the paper
//   H2  the checker accepts correct variants (shift, turn, mirror, colour, pattern, long stamps, faces, a second square
//       elsewhere) and rejects near misses (N+-1, split groups, holes, wrong shape); a fixture table per family
//   H3  the adaptive rule, simulated for 10,000 seeded children
//   H4  restore() turns damaged or foreign saved progress into a default, never an error
//   H7  no forbidden word, no emoji, no sentence over 7 words in any text the module can produce
// QA_MODULE=<path> loads another copy of the module (a mutant, to prove H2 can fail).
// QA_MUTATE=1 breaks solve() by one cell for the susun family: H1 must then report failures (red before green).
import core from '../games/data/bengkel-balok-core.js'

let T
try { T = (await import(process.env.QA_MODULE || '../games/data/bengkel-tantangan.js')).default } catch (error) {
  console.log('FAIL load - games/data/bengkel-tantangan.js: ' + String(error.message).split('\n')[0]); process.exit(1)
}
const results = []
// QA_MUTATE=1: solve() is one cell short for the susun family (the law must then fail)
const solve = c => {
  const s = T.solve(c)
  if (process.env.QA_MUTATE && c.family === 'susun' && s && s.cells.length > 1) return { ...s, cells: s.cells.slice(0, -1), state: { stamps: s.state.stamps.slice(0, -1), history: [] } }
  return s
}
const need = (condition, message) => { if (!condition) throw new Error(message) }
function law(id, title, run) {
  try { const evidence = run(); results.push([id, true]); console.log('PASS ' + id + ' - ' + title + ': ' + evidence) }
  catch (error) { results.push([id, false]); console.log('FAIL ' + id + ' - ' + title + ': ' + String(error.message).split('\n')[0]) }
}

// ---- state builders -----------------------------------------------------------------------------------------------
const UNIT = { key: 'unit', vector: 'block', cells: [[0, 0]] }
const LONG = { key: 'long3', vector: 'block', cells: [[0, 0], [1, 0], [2, 0]] }
const TALL = { key: 'tall3', vector: 'block', cells: [[0, 0], [0, 1], [0, 2]] }
function build(list, { stamp = UNIT, hue = 12, pattern, base = core.create() } = {}) {
  let st = base
  for (const [x, y] of list) st = core.place(st, stamp, x, y, hue, 0, pattern)
  return st
}
const withFace = (st, x, y) => core.place(st, { key: 'face-3', vector: 'face-3', cells: [[0, 0]] }, x, y, 0, 0)
const row = (x0, y, n) => Array.from({ length: n }, (_, i) => [x0 + i, y])
const col = (x, y0, n) => Array.from({ length: n }, (_, i) => [x, y0 - i])
const rect = (x0, y0, w, h) => { const out = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) out.push([x0 + i, y0 - j]); return out }
const shift = (list, dx, dy) => list.map(([x, y]) => [x + dx, y + dy])
const mirror = list => list.map(([x, y]) => [-x, y])
const turn = list => list.map(([x, y]) => [y, -x])
const card = key => T.cardFromKey(key)
const verdict = (list, key, opts = {}) => {
  const base = opts.baseList ? build(opts.baseList) : core.create()
  const baseline = T.baselineOf(base)
  const st = build(list, { ...opts, base })
  return T.check(st, card(key), baseline)
}

// ---- H1 ---------------------------------------------------------------------------------------------------------------
law('H1', 'each family x 3 levels x 1,000 seeds: valid target, solvable, fits the paper', () => {
  need(Array.isArray(T.FAMILIES) && ['hitung', 'susun', 'gabung'].join() === T.FAMILIES.join(), 'FAMILIES is ' + JSON.stringify(T.FAMILIES))
  need(T.MAXL === 3, 'MAXL is ' + T.MAXL)
  const lines = []
  let failures = 0
  for (const family of T.FAMILIES) {
    let made = 0, widest = 0, tallest = 0
    for (let level = 1; level <= T.MAXL; level++) {
      const seen = new Set()
      for (let seed = 1; seed <= 1000; seed++) {
        const rng = T.rng(seed * 7919 + level)
        const c = T.generate(family, level, rng, [])
        const bad = m => { failures++; if (failures <= 3) console.log('   target ' + family + ' L' + level + ' seed ' + seed + ': ' + m) }
        if (!c || c.family !== family || c.level !== level || typeof c.key !== 'string') { bad('wrong card ' + JSON.stringify(c)); continue }
        if (!c.prompt || !Number.isInteger(c.prompt.numerals) || c.prompt.numerals < 1 || c.prompt.numerals > 20) { bad('numerals ' + JSON.stringify(c.prompt)); continue }
        if (typeof c.prompt.words !== 'string' || !c.prompt.words || !c.prompt.picture || !Array.isArray(c.hints) || c.hints.length !== 3) { bad('prompt/hints incomplete'); continue }
        const again = T.cardFromKey(c.key)
        if (JSON.stringify(again.goal) !== JSON.stringify(c.goal) || again.level !== level) { bad('cardFromKey(' + c.key + ') differs'); continue }
        const s = solve(c)
        if (!s || !Array.isArray(s.cells) || !s.cells.length) { bad('solve gave nothing'); continue }
        const xs = s.cells.map(p => p[0]), ys = s.cells.map(p => p[1])
        widest = Math.max(widest, Math.max(...xs) - Math.min(...xs) + 1); tallest = Math.max(tallest, Math.max(...ys) - Math.min(...ys) + 1)
        const verdictOf = T.check(s.state, c, T.baselineOf(core.create()), s.event)
        if (!verdictOf.ok) { bad(c.key + ' solve is not accepted: ' + verdictOf.why); continue }
        if (Math.max(...xs) - Math.min(...xs) + 1 > 6 || Math.max(...ys) - Math.min(...ys) + 1 > 6) { bad(c.key + ' does not fit the paper (6 x 6 cells, measured at 390 x 844)') ; continue }
        // a solved card that still has its answer on the paper must not be accepted twice: baseline now holds it
        if (family !== 'gabung' && T.check(s.state, c, T.baselineOf(s.state), s.event).ok) { bad(c.key + ' accepted a group already in the baseline'); continue }
        seen.add(c.key); made++
      }
      need(seen.size >= (family === 'gabung' ? 5 : 4), family + ' L' + level + ' made only ' + seen.size + ' different targets')
    }
    lines.push(family + ' x ' + T.MAXL + ' x 1000 (' + made + ' valid, widest ' + widest + ', tallest ' + tallest + ')')
  }
  need(failures === 0, failures + ' invalid targets')
  return lines.map(l => 'H1 ok ' + l).join('; ')
})

// ---- H2 ---------------------------------------------------------------------------------------------------------------
law('H2', 'checker: accepts correct variants, rejects near misses (fixture table)', () => {
  const out = []
  // accept(list, key, opts) / reject(list, key, why, opts)
  const table = { hitung: { yes: 0, no: 0 }, susun: { yes: 0, no: 0 }, gabung: { yes: 0, no: 0 } }
  const yes = (family, name, list, key, opts) => { const v = verdict(list, key, opts); need(v.ok === true, family + ' should accept ' + name + ' for ' + key + ' (got ' + v.why + ')'); table[family].yes++ }
  const no = (family, name, list, key, why, opts) => {
    const v = verdict(list, key, opts)
    need(v.ok === false, family + ' should reject ' + name + ' for ' + key)
    if (why) need(v.why === why, family + ' ' + name + ' for ' + key + ': why ' + v.why + ', want ' + why)
    table[family].no++
  }
  // hitung 6
  const L6 = [[0, 2], [0, 1], [1, 1], [2, 1], [2, 0], [3, 0]]
  yes('hitung', 'row', row(0, 2, 6), 'h6'); yes('hitung', 'column', col(0, 2, 6), 'h6'); yes('hitung', '2x3', rect(0, 2, 3, 2), 'h6')
  yes('hitung', '3x2', rect(0, 2, 2, 3), 'h6'); yes('hitung', 'bent line', L6, 'h6'); yes('hitung', 'shifted', shift(row(0, 2, 6), 40, -9), 'h6')
  yes('hitung', 'mirrored', mirror(L6), 'h6'); yes('hitung', 'turned', turn(L6), 'h6')
  yes('hitung', 'colour and pattern', row(0, 2, 6), 'h6', { hue: 70, pattern: 3 })
  { const st = core.place(core.place(core.create(), LONG, 0, 2, 5, 0), LONG, 0, 1, 5, 0); const v = T.check(st, card('h6'), T.baselineOf(core.create())); need(v.ok, 'two long stamps give 6'); table.hitung.yes++ }
  { const st = core.place(core.place(core.create(), TALL, 0, 0, 5, 0), TALL, 1, 0, 5, 0); const v = T.check(st, card('h6'), T.baselineOf(core.create())); need(v.ok, 'two tall stamps give 6'); table.hitung.yes++ }
  { const st = withFace(build(row(0, 2, 6)), 2, 2); const v = T.check(st, card('h6'), T.baselineOf(core.create())); need(v.ok, 'a face on the blocks does not change the count'); table.hitung.yes++ }
  yes('hitung', 'an old group stays, the new one counts', row(10, 2, 6), 'h6', { baseList: rect(0, 2, 2, 2) })
  yes('hitung', 'two new groups, only one is 6', [...row(0, 2, 3), ...row(8, 2, 6)], 'h6')
  yes('hitung', 'an old group is changed into 6', [...row(0, 2, 6)], 'h6', { baseList: row(0, 2, 4) })
  no('hitung', '5', row(0, 2, 5), 'h6', 'kurang'); no('hitung', '7', row(0, 2, 7), 'h6', 'lebih'); no('hitung', '3 + 3 apart', [...row(0, 2, 3), ...row(5, 2, 3)], 'h6', 'kurang')
  no('hitung', 'diagonal touch is not joined', [[0, 2], [1, 1], [2, 0], [3, -1], [4, -2], [5, -3]], 'h6', 'kurang')
  no('hitung', 'empty paper', [], 'h6', 'kosong')
  no('hitung', 'the old group of 6 unchanged', row(0, 2, 6), 'h6', 'kosong', { baseList: row(0, 2, 6) })
  no('hitung', '20 for 6', row(0, 2, 20), 'h6', 'lebih')
  yes('hitung', 'one block', [[0, 2]], 'h1'); yes('hitung', 'twenty', rect(0, 2, 5, 4), 'h20'); no('hitung', '19 for 20', rect(0, 2, 5, 4).slice(1), 'h20', 'kurang')
  // susun: rectangle 2 x 3
  yes('susun', '2x3', rect(0, 2, 3, 2), 'r2x3'); yes('susun', '3x2 turned', rect(0, 2, 2, 3), 'r2x3'); yes('susun', 'shifted', shift(rect(0, 2, 3, 2), -30, -7), 'r2x3')
  yes('susun', 'colour and pattern', rect(0, 2, 3, 2), 'r2x3', { hue: 55, pattern: 2 })
  { const st = core.place(core.place(core.create(), LONG, 0, 2, 5, 0), LONG, 0, 1, 5, 0); need(T.check(st, card('r2x3'), T.baselineOf(core.create())).ok, 'two long stamps make 2 x 3'); table.susun.yes++ }
  { const st = withFace(build(rect(0, 2, 3, 2)), 1, 1); need(T.check(st, card('r2x3'), T.baselineOf(core.create())).ok, 'a face is allowed'); table.susun.yes++ }
  yes('susun', 'beside an old group', rect(10, 2, 3, 2), 'r2x3', { baseList: rect(0, 2, 2, 2) })
  yes('susun', 'mirrored', mirror(rect(0, 2, 3, 2)), 'r2x3')
  yes('susun', 'row 1 x 4', row(0, 2, 4), 'l4'); yes('susun', 'column 4 is a row too', col(0, 2, 4), 'l4')
  yes('susun', '5 x 4 big', rect(0, 2, 4, 5), 'r4x5')
  no('susun', 'row 1 x 6', row(0, 2, 6), 'r2x3', 'bentuk'); no('susun', '2x2 square', rect(0, 2, 2, 2), 'r2x3', 'kurang'); no('susun', '3x3 square', rect(0, 2, 3, 3), 'r2x3', 'lebih')
  no('susun', '2x3 with one hole', rect(0, 2, 3, 2).slice(1), 'r2x3', 'kurang'); no('susun', 'L shape of 6', [[0, 2], [1, 2], [2, 2], [3, 2], [0, 1], [0, 0]], 'r2x3', 'bolong')
  no('susun', 'two groups 2+4', [...rect(0, 2, 1, 2), ...rect(5, 2, 2, 2)], 'r2x3', 'kurang'); no('susun', '2x4', rect(0, 2, 4, 2), 'r2x3', 'lebih')
  no('susun', 'staircase of 6', [[0, 2], [1, 2], [2, 2], [1, 1], [2, 1], [2, 0]], 'r2x3', 'bolong')
  no('susun', 'the old 2x3 unchanged', rect(0, 2, 3, 2), 'r2x3', 'kosong', { baseList: rect(0, 2, 3, 2) })
  // susun: squares (the second 2 x 2 square case, PRD-103 C1)
  yes('susun', 'square 2x2', rect(0, 2, 2, 2), 's2'); yes('susun', 'square 3x3', rect(0, 2, 3, 3), 's3'); yes('susun', 'square 4x4', rect(0, 2, 4, 4), 's4')
  yes('susun', 'SECOND 2x2 square, the first still stands (C1)', rect(8, 2, 2, 2).concat(rect(0, 2, 2, 2)), 's2', { baseList: rect(0, 2, 2, 2) })
  yes('susun', 'square turned in the same cells', turn(rect(0, 2, 2, 2)), 's2')
  no('susun', '2x2 with a hole (3 cells)', rect(0, 2, 2, 2).slice(1), 's2', 'kurang'); no('susun', 'T tetromino', [[0, 2], [1, 2], [2, 2], [1, 1]], 's2', 'bolong')
  no('susun', 'S tetromino', [[0, 2], [1, 2], [1, 1], [2, 1]], 's2', 'bolong'); no('susun', 'row of 4', row(0, 2, 4), 's2', 'bentuk')
  no('susun', '2x3 for a square', rect(0, 2, 3, 2), 's2', 'lebih'); no('susun', '3x3 with a hole in the middle', rect(0, 2, 3, 3).filter(([x, y]) => !(x === 1 && y === 1)), 's3', 'kurang')
  no('susun', 'the old square unchanged', rect(0, 2, 2, 2), 's2', 'kosong', { baseList: rect(0, 2, 2, 2) })
  need(table.susun.yes >= 8 && table.susun.no >= 6, 'susun table too small')
  // gabung: events
  const gab = (parts, key) => T.check(core.create(), card(key), T.baselineOf(core.create()), { parts })
  for (const [key, parts] of [['g3+4', [3, 4]], ['g3+4', [4, 3]], ['g1+1', [1, 1]], ['g2+3', [3, 2]], ['g5+5', [5, 5]], ['g6+9', [9, 6]], ['g10+10', [10, 10]], ['g2+16', [16, 2]], ['g4+4', [4, 4]]]) {
    const v = gab(parts, key); need(v.ok === true, 'gabung should accept ' + parts + ' for ' + key + ' (got ' + v.why + ')'); table.gabung.yes++
  }
  for (const [key, parts, why] of [['g3+4', [3, 3], 'kurang'], ['g3+4', [2, 5], 'bagian'], ['g3+4', [7], 'bagian'], ['g3+4', [3, 4, 1], 'bagian'], ['g3+4', [4, 4], 'lebih'], ['g3+4', [1, 6], 'bagian'], ['g3+4', [], 'kosong']]) {
    const v = gab(parts, key); need(v.ok === false && v.why === why, 'gabung ' + parts + ' for ' + key + ' gave ' + v.why + ' (want ' + why + ')'); table.gabung.no++
  }
  { const v = T.check(core.create(), card('g3+4'), T.baselineOf(core.create()), null); need(!v.ok && v.why === 'kosong', 'no join yet is "kosong"'); table.gabung.no++ }
  // friendly differences
  need(verdict(row(0, 2, 5), 'h6').say === 'Hampir! Kurang 1.', 'say for 5 of 6: ' + verdict(row(0, 2, 5), 'h6').say)
  need(verdict(row(0, 2, 8), 'h6').say === 'Hampir! Lebih 2.', 'say for 8 of 6: ' + verdict(row(0, 2, 8), 'h6').say)
  need(verdict(row(0, 2, 8), 'h6').near === true && verdict(row(0, 2, 20), 'h6').near === false, 'near is true within 3 and false far away')
  need(/bolong/.test(verdict([[0, 2], [1, 2], [2, 2], [3, 2], [0, 1], [0, 0]], 'r2x3').say), 'a bent six says it has a gap')
  for (const f of ['hitung', 'susun', 'gabung']) need(table[f].yes >= 8 && table[f].no >= 6, f + ' fixtures: ' + table[f].yes + ' accept / ' + table[f].no + ' reject')
  return Object.entries(table).map(([f, t]) => f + ' ' + t.yes + ' accepted / ' + t.no + ' rejected').join('; ')
})

// ---- H3 ---------------------------------------------------------------------------------------------------------------
law('H3', 'adaptive rule: 3 clean up, 3 of 4 helped/skipped down, 1..4, one change per 3 cards, helped never raises (10,000 children)', () => {
  const first = { L: 1, run: [], done: 0, first: 0, maxL: 1, last: 0, due: {} }
  let r = first
  for (const o of ['bersih', 'bersih']) r = T.adapt(r, o, 4)
  need(r.L === 1, 'two clean cards raised the level to ' + r.L)
  r = T.adapt(r, 'bersih', 4); need(r.L === 2, 'three clean cards: level ' + r.L)
  r = T.adapt(r, 'bersih', 4); r = T.adapt(r, 'bersih', 4); need(r.L === 2, 'a change in the last 3 cards: level ' + r.L)
  need(first.L === 1 && first.run.length === 0, 'adapt changed its input')
  let h = { ...first, L: 3 }
  for (const o of ['dibantu', 'dibantu', 'bersih', 'dibantu']) h = T.adapt(h, o, 4)
  need(h.L === 2, '3 helped of the last 4: level ' + h.L)
  let s = { ...first, L: 2 }
  for (const o of ['lewat', 'lewat', 'lewat']) s = T.adapt(s, o, 4)
  need(s.L === 1, 'three skipped: level ' + s.L)
  let floor = { ...first, L: 1 }; for (let i = 0; i < 12; i++) floor = T.adapt(floor, 'lewat', 4)
  need(floor.L === 1, 'level fell below 1: ' + floor.L)
  let helped = { ...first, L: 1 }; for (let i = 0; i < 20; i++) helped = T.adapt(helped, i % 2 ? 'dibantu' : 'bersih', 4)
  need(helped.L === 1, 'helped cards raised the level to ' + helped.L)
  const sim = (p, cap, cards) => {
    let rng = T.rng(20261220), reached = 0, ends = [], calm = 0, maxSeen = 0
    for (let child = 0; child < 10000; child++) {
      let rec = { ...first }, top = 1, last = null, changes = []
      for (let i = 0; i < cards; i++) {
        const o = rng() < p ? 'bersih' : (rng() < .5 ? 'dibantu' : 'lewat')
        const next = T.adapt(rec, o, cap)
        need(next.L >= 1 && next.L <= cap, 'level ' + next.L + ' outside 1..' + cap)
        if (next.L !== rec.L) { need(last === null || i - last >= 3, 'two level changes within 3 cards at card ' + i); last = i; need(Math.abs(next.L - rec.L) === 1, 'jumped ' + rec.L + ' to ' + next.L); if (next.L > rec.L) need(o === 'bersih', 'a ' + o + ' card raised the level') }
        rec = next; top = Math.max(top, rec.L)
      }
      if (top >= cap) reached++
      if (rec.L <= 2) calm++
      ends.push(rec.L); maxSeen = Math.max(maxSeen, top)
    }
    return { reached: reached / 10000, calm: calm / 10000, maxSeen }
  }
  const high = sim(.95, 4, 30), low = sim(.40, 4, 30), cap3 = sim(.95, T.MAXL, 30)
  need(high.reached >= .95, 'p=0.95 reached level 4 in 30 cards for ' + Math.round(high.reached * 1000) / 10 + ' % (want 95)')
  need(low.calm >= .90, 'p=0.40 ended at level <= 2 for ' + Math.round(low.calm * 1000) / 10 + ' % (want 90)')
  need(cap3.reached >= .95 && cap3.maxSeen === T.MAXL, 'with the phase-1 cap ' + T.MAXL + ' the child reaches it for ' + cap3.reached)
  return 'p=0.95 level 4 in 30 cards: ' + Math.round(high.reached * 1000) / 10 + ' %; p=0.40 ends <= 2: ' + Math.round(low.calm * 1000) / 10 + ' %; phase-1 cap ' + T.MAXL + ' reached ' + Math.round(cap3.reached * 1000) / 10 + ' %; one change per 3 cards, no jump, helped never raises (10,000 children each)'
})

// ---- H4 ---------------------------------------------------------------------------------------------------------------
law('H4', 'saved progress: round trip; damaged or foreign saves become a default without an error; a card never repeats within 3', () => {
  const fresh = T.fresh()
  need(fresh.v === 1 && T.FAMILIES.every(f => fresh.fam[f] && fresh.fam[f].L === 1 && fresh.fam[f].done === 0), 'fresh() is not a clean start')
  let p = fresh, c
  for (let i = 0; i < 40; i++) { c = T.pick(p, 20000, T.rng(i * 31 + 7)); const o = i % 5 === 4 ? 'dibantu' : 'bersih'; p = T.record(p, c, o, 20000 + i).progress }
  const back = T.restore(JSON.stringify(p))
  need(JSON.stringify(back) === JSON.stringify(p), 'round trip changed the record')
  need(back.n === 40, 'card counter ' + back.n)
  const junk = ['', 'null', '[]', '{', '{"v":2}', '{"v":1}', '{"v":1,"fam":7}', '{"v":1,"fam":{"hitung":{"L":99,"run":"x","done":-5}}}', '{"v":1,"fam":{"hitung":{"L":2,"run":["bersih","bogus"],"done":3,"first":0,"maxL":2,"last":0,"due":{"h7":{"box":9,"due":"x"}}}},"stick":[1,2],"n":"z"}', 'undefined', '"text"', '12']
  for (const raw of junk) {
    let got
    try { got = T.restore(raw) } catch (error) { throw new Error('restore threw on ' + JSON.stringify(raw) + ': ' + error.message) }
    need(got && got.v === 1 && T.FAMILIES.every(f => Number.isInteger(got.fam[f].L) && got.fam[f].L >= 1 && got.fam[f].L <= T.MAXL && Array.isArray(got.fam[f].run) && got.fam[f].run.every(o => ['bersih', 'dibantu', 'lewat'].includes(o)) && got.fam[f].run.length <= 4 && got.fam[f].done >= 0), 'restore(' + JSON.stringify(raw) + ') is not valid: ' + JSON.stringify(got))
    need(Number.isInteger(got.n) && got.n >= 0 && Array.isArray(got.stick), 'counter or recent list invalid for ' + JSON.stringify(raw))
  }
  const half = T.restore('{"v":1,"fam":{"hitung":{"L":2,"run":["bersih"],"done":4,"first":3,"maxL":2,"last":5,"due":{}},"susun":{"L":"bad"}},"stick":["h7"],"n":4}')
  need(half.fam.hitung.L === 2 && half.fam.hitung.done === 4 && half.fam.susun.L === 1, 'a good family was lost with a bad one: ' + JSON.stringify(half.fam))
  // never the same target within 3 cards, 1,000 sequences
  let repeats = 0
  for (let seq = 0; seq < 1000; seq++) {
    let q = T.fresh(); const keys = []
    for (let i = 0; i < 12; i++) { const k = T.pick(q, 20000, T.rng(seq * 97 + i)); keys.push(k.key); q = T.record(q, k, 'bersih', 20000).progress }
    for (let i = 3; i < keys.length; i++) if (keys.slice(i - 3, i).includes(keys[i])) repeats++
  }
  need(repeats === 0, repeats + ' targets repeated within 3 cards')
  // review: a helped card comes due the next day (1, 3, 7 days)
  const hc = card('h7'); let q = T.record(T.fresh(), hc, 'dibantu', 100).progress
  need(q.fam.hitung.due.h7 && q.fam.hitung.due.h7.box === 1 && q.fam.hitung.due.h7.due === 101, 'a helped card is due the next day: ' + JSON.stringify(q.fam.hitung.due))
  q = T.record(q, hc, 'bersih', 101).progress; need(q.fam.hitung.due.h7 && q.fam.hitung.due.h7.box === 2 && q.fam.hitung.due.h7.due === 104, 'then 3 days: ' + JSON.stringify(q.fam.hitung.due))
  q = T.record(q, hc, 'bersih', 104).progress; need(q.fam.hitung.due.h7.due === 111, 'then 7 days: ' + JSON.stringify(q.fam.hitung.due))
  q = T.record(q, hc, 'bersih', 111).progress; need(!q.fam.hitung.due.h7, 'a clean card after the last step leaves the queue')
  return 'round trip exact, ' + junk.length + ' damaged saves -> default, a good family survives a bad one, 0 repeats in 1,000 sequences, review 1/3/7 days'
})

// ---- H7 ---------------------------------------------------------------------------------------------------------------
law('H7', 'no forbidden word, no emoji, no sentence over 7 words in any text the module can make; no timer', () => {
  const BAD = /bounce|spring|salah|gagal|kalah|waktu habis|timer|detik/i, EMOJI = /\p{Extended_Pictographic}/u
  const seen = new Set()
  const scan = (text, where) => {
    need(typeof text === 'string' && text.length, 'empty text in ' + where)
    need(!BAD.test(text), '"' + text + '" has a forbidden word (' + where + ')')
    need(!EMOJI.test(text), '"' + text + '" has an emoji (' + where + ')')
    for (const sentence of text.split(/[.!?]+/).map(s => s.trim()).filter(Boolean)) need(sentence.split(/\s+/).length <= 7, '"' + sentence + '" is over 7 words (' + where + ')')
    seen.add(text)
  }
  for (const family of T.FAMILIES) for (let level = 1; level <= T.MAXL; level++) for (let seed = 1; seed <= 1000; seed++) {
    const c = T.generate(family, level, T.rng(seed * 31 + level), [])
    scan(c.prompt.words, c.key); for (const h of c.hints) scan(h, c.key)
  }
  // every message check() can give
  for (const [list, key] of [[row(0, 2, 5), 'h6'], [row(0, 2, 9), 'h6'], [[], 'h6'], [row(0, 2, 20), 'h6'], [rect(0, 2, 3, 2).slice(1), 'r2x3'], [[[0, 2], [1, 2], [2, 2], [3, 2], [0, 1], [0, 0]], 'r2x3'], [row(0, 2, 6), 'r2x3'], [rect(0, 2, 3, 2), 's2'], [row(0, 2, 4), 's2'], [rect(0, 2, 3, 3).filter(([x, y]) => !(x === 1 && y === 1)), 's3']])
    scan(verdict(list, key).say || verdict(list, key).why, 'check ' + key)
  for (const parts of [[3, 3], [2, 5], [7], [4, 4], [], [3, 4, 1]]) scan(T.check(core.create(), card('g3+4'), T.baselineOf(core.create()), { parts }).say, 'gabung ' + parts)
  scan(T.check(core.create(), card('g3+4'), T.baselineOf(core.create()), null).say, 'gabung none')
  for (const t of T.TEXTS || []) scan(t, 'TEXTS')
  need(T.rng(1)() !== T.rng(2)(), 'rng ignores its seed')
  return seen.size + ' different texts scanned, 0 forbidden words, 0 emoji, none over 7 words'
})

const failed = results.filter(r => !r[1]).map(r => r[0])
console.log(failed.length ? 'FAIL: ' + failed.join(', ') : 'OK: ' + results.length + ' laws')
process.exit(failed.length ? 1 : 0)
