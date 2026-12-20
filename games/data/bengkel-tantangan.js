;(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./bengkel-balok-core.js'))
  else root.BengkelTantangan = factory(root.BengkelCore)
})(globalThis, function (core) {
  'use strict'

  // PRD-103 phase 1. Bengkel Balok "Tantangan" as a way to learn number sense while building. This file is pure: no
  // DOM, no storage, no clock. It makes a card (generate), builds one answer for it (solve), judges what is on the paper
  // (check), moves the child's level (adapt, record) and reads saved progress back safely (restore). The page only shows
  // the card and calls these. Families of phase 1: hitung (build N blocks), susun (a rectangle or a square),
  // gabung (join two characters, a + b). Numbers stay within 20.

  const FAMILIES = ['hitung', 'susun', 'gabung']
  const MAXL = 3
  const OUTCOMES = ['bersih', 'dibantu', 'lewat']
  const STEPS = [1, 3, 7]   // review steps in days, the same as games/data/review-queue.js
  const DUE_MAX = 24, STICK_MAX = 6

  // ---- the words a child can read (no emoji; none of the banned words; at most 7 words a sentence) ----------------
  const UI = {
    check: 'Periksa', skip: 'Lewati', help: 'Petunjuk', again: 'Lagi', stop: 'Selesai',
    done: 'Hebat! Lagi?', empty: 'Ayo mulai membangun.', best: 'Tepat!', lvlUp: 'Naik tingkat!', skipped: 'Tidak apa-apa. Ini kartu lain.',
    tooMuch: 'Terlalu banyak. Coba kurangi.', keepOn: 'Terus bangun!', twoOnly: 'Gabung dua tokoh saja.', joinFirst: 'Gabung dua tokoh dulu.',
    pic: 'Ketuk gambar untuk menghitung.', count: 'Hitung bersama.'
  }

  // ---- seeded random: the same seed always makes the same card ---------------------------------------------------------
  function rng(seed) {
    let a = (seed >>> 0) || 1
    return function () {
      a = (a + 0x6D2B79F5) >>> 0
      let t = a
      t = Math.imul(t ^ (t >>> 15), t | 1)
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }

  // ---- targets, by family and level (level 1 is the gentlest) -------------------------------------------------------
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
  const pairs = (lo, hi, min) => { const out = []; for (let s = lo; s <= hi; s++) for (let a = min; a <= s / 2; a++) out.push('g' + a + '+' + (s - a)); return out }
  const POOL = {
    hitung: [null, range(1, 5).map(n => 'h' + n), range(6, 10).map(n => 'h' + n), range(11, 20).map(n => 'h' + n)],
    susun: [null, ['s2', 'l3', 'l4', 'l5'], ['s3', 'r2x3', 'r2x4', 'r2x5'], ['s4', 'r3x4', 'r3x5', 'r3x6', 'r4x5', 'r2x6']],
    gabung: [null, pairs(2, 5, 1), pairs(6, 10, 1), pairs(11, 20, 2)]
  }
  function parse(key) {
    let m
    if (typeof key !== 'string') return null
    if ((m = /^h(\d{1,2})$/.exec(key))) return { family: 'hitung', goal: { n: +m[1] } }
    if ((m = /^s(\d)$/.exec(key))) return { family: 'susun', goal: { shape: 'square', p: +m[1], q: +m[1] } }
    if ((m = /^l(\d{1,2})$/.exec(key))) return { family: 'susun', goal: { shape: 'row', p: 1, q: +m[1] } }
    if ((m = /^r(\d)x(\d{1,2})$/.exec(key))) return { family: 'susun', goal: { shape: 'rect', p: +m[1], q: +m[2] } }
    if ((m = /^g(\d{1,2})\+(\d{1,2})$/.exec(key))) return { family: 'gabung', goal: { a: +m[1], b: +m[2] } }
    return null
  }
  function levelOf(family, key) { for (let level = 1; level <= MAXL; level++) if (POOL[family][level].includes(key)) return level; return 0 }

  function cardFromKey(key) {
    const p = parse(key)
    if (!p) return null
    const level = levelOf(p.family, key)
    if (!level) return null
    const { goal } = p
    let words, numerals, picture, hints, kind
    if (p.family === 'hitung') {
      kind = 'hitung'; numerals = goal.n; words = 'Buat ' + goal.n + ' balok.'; picture = { kind: 'frames', n: goal.n }
      hints = ['Ketuk Cap, lalu ketuk kertas.', 'Hitung titiknya dulu.', 'Taruh balok di garis putus.']
    } else if (p.family === 'susun') {
      numerals = goal.p * goal.q; picture = { kind: 'grid', w: goal.q, h: goal.p }
      if (goal.shape === 'square') { kind = 'persegi'; words = 'Buat persegi ' + goal.p + ' x ' + goal.q + '.'; hints = ['Pakai Cap. Mulai dari sudut.', 'Sisinya sama panjang.', 'Taruh balok di garis putus.'] }
      else if (goal.shape === 'row') { kind = 'baris'; words = 'Buat 1 baris, isi ' + goal.q + '.'; hints = ['Pakai Cap. Mulai dari ujung.', 'Semua balok sebaris.', 'Taruh balok di garis putus.'] }
      else { kind = 'panjang'; words = 'Buat persegi panjang ' + goal.p + ' x ' + goal.q + '.'; hints = ['Pakai Cap. Mulai dari sudut.', 'Buat ' + goal.p + ' baris, tiap baris ' + goal.q + '.', 'Taruh balok di garis putus.'] }
    } else {
      kind = 'gabung'; numerals = goal.a + goal.b; words = 'Gabung ' + goal.a + ' dan ' + goal.b + '.'; picture = { kind: 'join', a: goal.a, b: goal.b }
      hints = ['Buat tokoh ' + goal.a + ' dan tokoh ' + goal.b + '.', 'Pakai Menara. Seret satu ke lainnya.', 'Jumlahnya ' + numerals + '. Hitung bersama.']
    }
    return { id: key, key, family: p.family, level, goal, prompt: { words, numerals, picture }, hints, skill: (p.family === 'susun' ? 'balok-' : p.family + '-') + (p.family === 'susun' ? kind + '-' : '') + level }
  }
  function generate(family, level, rnd, recent) {
    const pool = (POOL[family] || [])[Math.min(MAXL, Math.max(1, level | 0))] || []
    const fresh = pool.filter(key => !(recent || []).includes(key))
    const list = fresh.length ? fresh : pool
    return cardFromKey(list[Math.floor(rnd() * list.length) % list.length])
  }

  // ---- one answer for a card, as a state of the paper (used by the gate, the real-tap play and the last hint) ----------
  const UNIT = { key: 'unit', vector: 'block', cells: [[0, 0]] }, FACE = { key: 'face-3', vector: 'face-3', cells: [[0, 0]] }
  // K8 (measured, PRD-103 section 8): the paper at its default zoom on 390 x 844 is 266 x 322 px with cells of 40 px, so
  // 6 columns and about 6 rows above the ground. Every answer fits 6 x 6: a counted pile is as square as it can be (20 = 5 x 4);
  // a character built for Gabung is at most 5 rows high and as many columns as it needs (18 = 4 x 5), so two of them stand in 6.
  const pile = (n, w) => { const cells = []; for (let i = 0; i < n; i++) cells.push([i % w, 2 - Math.floor(i / w)]); return { w, cells } }
  const compact = n => pile(n, Math.ceil(Math.sqrt(n)))
  const tower = n => pile(n, Math.ceil(n / 5))
  function solve(card) {
    const g = card.goal
    let cells = [], faces = [], bodies = [], join = null, event = null
    if (card.family === 'hitung') {
      const c = compact(g.n), x0 = -Math.floor(c.w / 2)
      cells = c.cells.map(([x, y]) => [x + x0, y])
    } else if (card.family === 'susun') {
      const w = g.q, h = g.p, x0 = -Math.floor(w / 2)
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) cells.push([x0 + i, 2 - j])
    } else {
      const parts = [g.a, g.b], shapes = parts.map(tower)
      let x = -Math.floor((shapes[0].w + 1 + shapes[1].w) / 2)
      parts.forEach((n, k) => {
        const mine = shapes[k].cells.map(([cx, cy]) => [cx + x, cy])
        const face = mine[0]   // the bottom-left cell: a face chosen higher up puts its size handle over the next tap on a small screen
        bodies.push({ cells: mine, face }); cells.push(...mine); faces.push(face)
        x += shapes[k].w + 1
      })
      const a = bodies[0].cells, right = a.reduce((best, c) => c[0] > best[0] ? c : best, a[0])
      join = { from: right.slice(), dx: 1 }
      event = { parts: parts.slice() }
    }
    let state = core.create()
    for (const [x, y] of cells) state = core.place(state, UNIT, x, y, 12, 0)
    for (const [x, y] of faces) state = core.place(state, FACE, x, y, 0, 0)
    return { cells, faces, bodies, join, event, state }
  }

  // ---- judging what is on the paper ---------------------------------------------------------------------------------
  const sigOf = group => group.map(c => c.x + ',' + c.y).sort().join(';')
  const baselineOf = state => core.groups(state).map(sigOf).sort()
  const box = group => {
    const xs = group.map(c => c.x), ys = group.map(c => c.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
    return { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 }
  }
  const verdict = (ok, near, why, diff, say, cells) => ({ ok, near, why, diff, say, cells: cells || [] })
  const gap = (diff) => { const d = Math.abs(diff); return d <= 3 ? [true, (diff > 0 ? 'Hampir! Kurang ' : 'Hampir! Lebih ') + d + '.'] : [false, diff > 0 ? UI.keepOn : UI.tooMuch] }

  function checkJoin(card, event) {
    const parts = event && Array.isArray(event.parts) ? event.parts : []
    if (!parts.length) return verdict(false, false, 'kosong', 0, UI.joinFirst)
    const { a, b } = card.goal
    if (parts.length !== 2) return verdict(false, true, 'bagian', 0, UI.twoOnly)
    const sorted = parts.slice().sort((x, y) => x - y)
    if (sorted[0] === Math.min(a, b) && sorted[1] === Math.max(a, b)) return verdict(true, false, 'ok', 0, UI.best, event.cells)
    const diff = a + b - parts[0] - parts[1]
    if (diff === 0) return verdict(false, true, 'bagian', 0, 'Hampir! Pakai ' + a + ' dan ' + b + '.')
    const [near, say] = gap(diff)
    return verdict(false, near, diff > 0 ? 'kurang' : 'lebih', diff, say)
  }

  // check(state, card, baseline, event): baseline = baselineOf(state) taken when the card opened. Only groups that differ
  // from the baseline count, so an old building cannot finish a card, but a changed or a second one can. Looks at every
  // group, not only the first; reads cells, never the label text; colour, turn, mirror and stamp kind do not matter.
  function check(state, card, baseline, event) {
    if (card.family === 'gabung') return checkJoin(card, event)
    const old = new Set(baseline || [])
    const fresh = core.groups(state).filter(group => !old.has(sigOf(group)))
    if (!fresh.length) return verdict(false, false, 'kosong', 0, UI.empty)
    const n = card.prompt.numerals, g = card.goal
    let best = null
    for (const group of fresh) {
      const b = box(group), size = group.length, full = size === b.w * b.h
      const mine = () => group.map(c => [c.x, c.y])
      if (card.family === 'hitung') { if (size === n) return verdict(true, false, 'ok', 0, UI.best, mine()) }
      else if (size === n && full && Math.min(b.w, b.h) === g.p && Math.max(b.w, b.h) === g.q) return verdict(true, false, 'ok', 0, UI.best, mine())
      const rank = Math.abs(size - n) * 2 + (full ? 0 : 1)
      if (!best || rank < best.rank) best = { rank, size, full, b }
    }
    const diff = n - best.size
    if (diff !== 0) { const [near, say] = gap(diff); return verdict(false, near, diff > 0 ? 'kurang' : 'lebih', diff, say) }
    if (!best.full) return verdict(false, true, 'bolong', 0, g.shape === 'square' ? 'Belum persegi: ada yang bolong.' : g.shape === 'row' ? 'Belum sebaris: ada yang bolong.' : 'Belum persegi panjang: ada yang bolong.')
    return verdict(false, true, 'bentuk', 0, g.shape === 'row' ? 'Hampir! Susun sebaris saja.' : 'Hampir! Bentuknya bukan ' + g.p + ' x ' + g.q + '.')
  }

  // the next empty cell for the dashed hint (hint 3); null when nothing helps
  function nextCell(state, card, baseline) {
    if (card.family === 'gabung') return null
    const old = new Set(baseline || []), taken = new Set(core.groups(state).flat().map(c => c.x + ',' + c.y))
    const fresh = core.groups(state).filter(group => !old.has(sigOf(group))).sort((a, b) => b.length - a.length)
    const free = (x, y) => !taken.has(x + ',' + y)
    if (!fresh.length) { const first = solve(card).cells[0]; return { x: first[0], y: first[1] } }
    const group = fresh[0], b = box(group), n = card.prompt.numerals
    if (group.length >= n) return null
    if (card.family === 'hitung') {
      for (const c of group.slice().sort((p, q) => q.y - p.y || p.x - q.x)) for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1]]) if (free(c.x + dx, c.y + dy)) return { x: c.x + dx, y: c.y + dy }
      return null
    }
    const { p, q } = card.goal
    for (const [w, h] of [[q, p], [p, q]]) {
      if (b.w > w || b.h > h) continue
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = b.x0 + i, y = b.y1 - j; if (free(x, y)) return { x, y } }
    }
    return null
  }

  // ---- the child's level, per family --------------------------------------------------------------------------------------
  // 3 clean cards in a row raise it one level; 3 of the last 4 cards helped or skipped lower it one level (never below 1);
  // a change clears the run, so a level changes at most once per 3 cards; a helped card never raises it.
  function adapt(rec, outcome, cap) {
    const top = cap || MAXL, run = (rec.run || []).concat(outcome).slice(-4)
    let L = rec.L, out = run
    if (run.length >= 3 && run.slice(-3).every(o => o === 'bersih') && L < top) { L++; out = [] }
    else if (run.length >= 3 && run.filter(o => o !== 'bersih').length >= 3 && L > 1) { L--; out = [] }
    return { ...rec, L, run: out }
  }
  const outcomeOf = ({ skipped, hintsUsed }) => skipped ? 'lewat' : hintsUsed > 0 ? 'dibantu' : 'bersih'

  const freshFam = () => ({ L: 1, run: [], done: 0, first: 0, maxL: 1, last: 0, due: {} })
  const fresh = () => ({ v: 1, fam: Object.fromEntries(FAMILIES.map(f => [f, freshFam()])), stick: [], n: 0 })
  const whole = (n, hi) => Number.isInteger(n) && n >= 0 && n <= hi

  function record(progress, card, outcome, day) {
    const before = progress.fam[card.family], moved = adapt(before, outcome, MAXL)
    const due = { ...before.due }
    if (outcome !== 'bersih') due[card.key] = { box: 1, due: day + STEPS[0] }
    else if (due[card.key]) { const box = due[card.key].box + 1; if (box > STEPS.length) delete due[card.key]; else due[card.key] = { box, due: day + STEPS[box - 1] } }
    const keep = Object.keys(due).sort((a, b) => due[a].due - due[b].due || (a < b ? -1 : 1)).slice(-DUE_MAX)
    const fam = { L: moved.L, run: moved.run, done: before.done + 1, first: before.first || day, maxL: Math.max(before.maxL, moved.L), last: day, due: Object.fromEntries(keep.map(k => [k, due[k]])) }
    const next = { v: 1, fam: { ...progress.fam, [card.family]: fam }, stick: progress.stick.concat(card.key).slice(-STICK_MAX), n: progress.n + 1 }
    return { progress: next, family: card.family, from: before.L, to: fam.L, first: before.done === 0, change: Math.sign(fam.L - before.L) }
  }

  // 60 % the family that has had the fewest cards, at the child's level; 20 % a card whose review day has come; 20 % another
  // family one level lower. The same target is not offered twice within 3 cards.
  function pick(progress, day, rnd) {
    const recent = progress.stick.slice(-3), roll = rnd()
    if (roll < .2) {
      const due = []
      for (const f of FAMILIES) for (const key of Object.keys(progress.fam[f].due)) if (progress.fam[f].due[key].due <= day && !recent.includes(key)) due.push([progress.fam[f].due[key].due, key])
      due.sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1))
      for (const [, key] of due) { const c = cardFromKey(key); if (c) return c }
    }
    const order = FAMILIES.slice().sort((a, b) => progress.fam[a].done - progress.fam[b].done || FAMILIES.indexOf(a) - FAMILIES.indexOf(b))
    if (roll >= .8) { const family = order[1 + Math.floor(rnd() * (order.length - 1))]; return generate(family, Math.max(1, progress.fam[family].L - 1), rnd, recent) }
    return generate(order[0], progress.fam[order[0]].L, rnd, recent)
  }

  // the answer event the page sends (LearningLog domain 'bengkel', never 'matematika': it must not move the Math quiz level)
  const event = (card, outcome, tries, hintsUsed, ms) => ({ domain: 'bengkel', skill: card.skill, item: card.key, ok: outcome === 'bersih', tries: Math.max(1, tries | 0), hintsUsed: hintsUsed | 0, ms })

  // ---- reading saved progress back ---------------------------------------------------------------------------------------
  function restoreFam(family, x) {
    const d = freshFam()
    if (!x || typeof x !== 'object' || !Number.isInteger(x.L) || x.L < 1 || x.L > MAXL) return d
    const due = {}
    if (x.due && typeof x.due === 'object' && !Array.isArray(x.due)) {
      for (const key of Object.keys(x.due).slice(0, DUE_MAX)) {
        const c = cardFromKey(key), v = x.due[key]
        if (c && c.family === family && v && Number.isInteger(v.box) && v.box >= 1 && v.box <= STEPS.length && whole(v.due, 1e7)) due[key] = { box: v.box, due: v.due }
      }
    }
    return {
      L: x.L, run: Array.isArray(x.run) && x.run.length <= 4 && x.run.every(o => OUTCOMES.includes(o)) ? x.run.slice() : [],
      done: whole(x.done, 1e7) ? x.done : 0, first: whole(x.first, 1e7) ? x.first : 0,
      maxL: Number.isInteger(x.maxL) && x.maxL >= x.L && x.maxL <= MAXL ? x.maxL : x.L, last: whole(x.last, 1e7) ? x.last : 0, due
    }
  }
  function restore(raw) {
    try {
      const data = JSON.parse(raw)
      if (!data || data.v !== 1 || typeof data.fam !== 'object' || data.fam === null || Array.isArray(data.fam)) return fresh()
      return {
        v: 1, fam: Object.fromEntries(FAMILIES.map(f => [f, restoreFam(f, data.fam[f])])),
        stick: Array.isArray(data.stick) ? data.stick.filter(k => typeof k === 'string' && cardFromKey(k)).slice(-STICK_MAX) : [],
        n: whole(data.n, 1e9) ? data.n : 0
      }
    } catch (error) { return fresh() }
  }

  // ---- the target picture, drawn on a canvas the page owns. lit = how many dots are lit by the count (0 = none) ---------------
  function paint(ctx, card, w, h, lit, c) {
    const col = { ink: '#2b1d14', paper: '#fbf1dc', gold: '#f2c14e', green: '#1e7a3c', orange: '#c2410c', ...(c || {}) }, pic = card.prompt.picture
    ctx.clearRect(0, 0, w, h)
    ctx.lineWidth = Math.max(1.5, w / 60); ctx.strokeStyle = col.ink
    const dot = (x, y, r, k, colour) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = lit && k < lit ? col.green : colour; ctx.fill(); ctx.stroke() }
    if (pic.kind === 'frames' || pic.kind === 'join') {
      const groups = pic.kind === 'frames' ? [{ n: Math.min(10, pic.n), colour: col.gold }].concat(pic.n > 10 ? [{ n: pic.n - 10, colour: col.gold }] : []) : [{ n: pic.a, colour: col.gold }, { n: pic.b, colour: col.orange }]
      const cols = 5, cell = Math.min(w / (groups.length === 1 ? cols : cols * groups.length + (groups.length - 1) * .6), h / 2.3), top = (h - cell * 2) / 2
      const total = cell * cols * groups.length + (groups.length - 1) * cell * .6
      let k = 0
      groups.forEach((gr, gi) => {
        const x0 = (w - total) / 2 + gi * (cell * cols + cell * .6)
        if (pic.kind === 'frames') { ctx.strokeRect(x0, top, cell * cols, cell * 2); ctx.beginPath(); ctx.moveTo(x0, top + cell); ctx.lineTo(x0 + cell * cols, top + cell); for (let i = 1; i < cols; i++) { ctx.moveTo(x0 + i * cell, top); ctx.lineTo(x0 + i * cell, top + cell * 2) } ctx.stroke() }
        for (let i = 0; i < gr.n; i++) dot(x0 + (i % cols + .5) * cell, top + (Math.floor(i / cols) + .5) * cell, cell * .34, k++, gr.colour)
      })
    } else {
      const cell = Math.min((w - 8) / pic.w, (h - 8) / pic.h, w / 3), x0 = (w - cell * pic.w) / 2, y0 = (h - cell * pic.h) / 2
      let k = 0
      for (let j = 0; j < pic.h; j++) for (let i = 0; i < pic.w; i++) { ctx.fillStyle = lit && k++ < lit ? col.green : col.gold; ctx.fillRect(x0 + i * cell, y0 + j * cell, cell, cell); ctx.strokeRect(x0 + i * cell, y0 + j * cell, cell, cell) }
    }
  }

  return { FAMILIES, MAXL, UI, TEXTS: Object.values(UI), STEPS, rng, cardFromKey, generate, solve, baselineOf, check, nextCell, adapt, outcomeOf, record, pick, event, fresh, restore, paint, levelOf }
})
