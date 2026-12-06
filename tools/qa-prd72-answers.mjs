#!/usr/bin/env node
// qa-prd72-answers — PRD-72 P1 in a real browser.
//   L-P1a 50 seeded answers through the real tap paths of 3 games (Timmy TKQuiz 17, Kereta quiz 17, Kuis Matematika 16)
//         land in LearningLog.recent() with `chosen` = the value tapped first, on 50/50 rows; item-stats counts them
//   L-P1d with the CPU slowed 4x: SoalEngine.pick({count: 10}) p95 < 8 ms (kereta profile, real history),
//         DuniaItemStats.record (what PRD-72 adds to every answer) p95 < 2 ms; the whole emit p95 is printed too
// Usage: QA_BASE=http://127.0.0.1:8247/ node tools/qa-prd72-answers.mjs
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/?$/, '/')
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok', m) } else { fail++; console.log('  ✗', m) } }
const PLAYERS = JSON.stringify([{ name: 'Kakak', animal: '🦁' }])
let seed = 72
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647

const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--mute-audio', '--disable-audio-output'] })
const p = await b.newPage(); await p.setViewport({ width: 1280, height: 800, hasTouch: true })
const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 160)))
await p.goto(BASE + 'manifest.json')
await p.evaluate(pl => { localStorage.clear(); localStorage.setItem('dunia-players', pl); localStorage.setItem('dunia-active-slot', JSON.stringify([0, 1])) }, PLAYERS)
const recent = () => p.evaluate(() => window.LearningLog ? window.LearningLog.recent(100) : [])
const rows = []          // [{ game, tapped }] what this script tapped first, in order
let logged = []          // the learning-log rows those taps produced

// ── 1. Timmy (TKQuiz): one question per mount; a seeded share is answered wrong first ──
await p.goto(BASE + 'games/timmy-kapal.html?nocine=1', { waitUntil: 'load' }); await sleep(2500)
for (let i = 0; i < 17; i++) {
  await p.evaluate(i => {
    const old = document.getElementById('qa-host'); if (old) old.remove()
    const host = document.createElement('div'); host.id = 'qa-host'; host.style.cssText = 'position:fixed;inset:0;z-index:2147480000;background:#fff'
    document.body.appendChild(host)
    const q = TKQuiz.make('matematika', 1, TKQuiz.rng(100 + i), { kind: ['add', 'sub', 'count'][i % 3] })
    window.__qaQ = q
    TKQuiz.mount(host, [{ ...q, choices: q.choices.slice() }], { topInset: 0, reducedMotion: true, sound: false, hints: true })
  }, i)
  await sleep(500)
  const wrongFirst = rnd() < 0.4
  const tap = async right => p.evaluate(async r => {
    const a = String(window.__qaQ.answer)
    const o = [...document.querySelectorAll('#qa-host .tkq-opt:not([disabled])')].find(x => (x.dataset.c === a) === r)
    if (!o) return null
    o.click(); await new Promise(res => setTimeout(res, 60))
    if (o.classList.contains('armed')) o.click()
    return o.dataset.c
  }, right)
  const first = await tap(!wrongFirst)
  if (wrongFirst) { await sleep(250); await tap(true) }
  rows.push({ game: 'timmy-kapal', tapped: first })
  await sleep(350)
}
logged = logged.concat((await recent()).filter(r => r.game === 'timmy-kapal'))
const timmyStats = await p.evaluate(() => window.DuniaItemStats ? window.DuniaItemStats.size() : -1)

// ── 2. Kereta quiz: KeretaQuiz.ask, the real overlay buttons ──
await p.goto(BASE + 'games/kereta-maze.html', { waitUntil: 'load' }); await sleep(2000)
for (let i = 0; i < 17; i++) {
  const wrongFirst = rnd() < 0.4
  const first = await p.evaluate(async (i, wrongFirst) => {
    const host = document.createElement('div'); host.className = 'qa-kq'; document.body.appendChild(host)
    let closed = false
    window.KeretaQuiz.ask(['sinyal', 'muat', 'loket'][i % 3], host, () => { closed = true })
    const q = window.KeretaQuiz.current()
    if (!q) return null
    const btns = [...host.querySelectorAll('.kq-choice')]
    const right = btns.find(x => q.choices[+x.dataset.i] === q.answer), wrong = btns.find(x => q.choices[+x.dataset.i] !== q.answer)
    const firstBtn = wrongFirst && wrong ? wrong : right
    firstBtn.click()
    if (firstBtn !== right) right.click()
    for (let k = 0; k < 40 && !closed; k++) await new Promise(res => setTimeout(res, 50))
    host.remove()
    return q.choices[+firstBtn.dataset.i]
  }, i, wrongFirst)
  rows.push({ game: 'kereta-maze', tapped: first })
}
logged = logged.concat((await recent()).filter(r => r.game === 'kereta-maze'))

// ── L-P1d perf on the kereta page (SoalEngine + item-stats loaded), CPU 4x ──
const cdp = await p.target().createCDPSession()
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
const perf = await p.evaluate(() => {
  const SE = window.SoalEngine, p95 = a => { a.sort((x, y) => x - y); return a[Math.floor(a.length * 0.95)] }
  const pick = [], rec = [], emit = []
  for (let i = 0; i < 3; i++) SE.pick({ game: 'kereta', grade: 'kelas1', count: 10 })   // warm caches (first call normalizes packs)
  for (let i = 0; i < 120; i++) { const a = performance.now(); SE.pick({ game: 'kereta', grade: i % 2 ? 'kelas1' : 'kelas2', count: 10 }); pick.push(performance.now() - a) }
  for (let i = 0; i < 1500; i++) window.DuniaItemStats.record({ item: 'perf-' + i, ok: i % 3 > 0, chosen: '4', ms: 1000 })
  for (let i = 0; i < 300; i++) { const a = performance.now(); window.DuniaItemStats.record({ item: 'perf-' + (i * 7 % 1500), ok: i % 4 > 0, chosen: String(i % 5), ms: 1200 }); rec.push(performance.now() - a) }
  for (let i = 0; i < 60; i++) { const a = performance.now(); window.DuniaBus.emit('answer', { domain: 'matematika', skill: 'add', item: 'perf-e' + i, chosen: '3', ok: true, tries: 1, ms: 900 }); emit.push(performance.now() - a) }
  window.DuniaItemStats.flush()
  const t0 = performance.now(); window.DuniaItemStats.flush(); const write = performance.now() - t0
  return { pick: p95(pick), rec: p95(rec), emit: p95(emit), write, items: window.DuniaItemStats.size(), bytes: (localStorage.getItem('dunia-item-stats') || '').length }
})
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
// the perf answers above are not part of the 50: forget them before Kuis
await p.evaluate(() => { localStorage.removeItem('dunia-item-stats'); window.DuniaItemStats.reset() })

// ── 3. Kuis Matematika: the real choice buttons ──
await p.goto(BASE + 'games/kuis-matematika.html?nocine=1', { waitUntil: 'load' }); await sleep(1500)
await p.evaluate(() => window.__g25.startLevel(1)); await sleep(1800)
let kuis = 0
for (let guard = 0; kuis < 16 && guard < 40; guard++) {
  const ready = await p.waitForFunction(() => document.querySelectorAll('#choices button:not([disabled])').length > 1, { timeout: 8000 }).then(() => true, () => false)
  if (!ready) { await p.evaluate(() => window.__g25.startLevel(1)); await sleep(1800); continue }
  await sleep(250)
  const want = rnd() >= 0.4
  const tapped = await p.evaluate(want => {
    const ans = String((window.__g25.current() || {}).ans)
    const btn = [...document.querySelectorAll('#choices button:not([disabled])')].find(x => (x.textContent.trim() === ans) === want)
    if (!btn) return null
    const t = btn.textContent.trim(); btn.click(); return t
  }, want)
  if (tapped == null) continue
  rows.push({ game: 'kuis-matematika', tapped }); kuis++
  await sleep(2300)
}
logged = logged.concat((await recent()).filter(r => r.game === 'kuis-matematika'))
const kuisStats = await p.evaluate(() => window.DuniaItemStats ? window.DuniaItemStats.size() : -1)

// ── verdicts ──
const games = ['timmy-kapal', 'kereta-maze', 'kuis-matematika']
let withChosen = 0, matched = 0
for (const g of games) {
  const mine = rows.filter(r => r.game === g), got = logged.filter(r => r.game === g)
  for (let i = 0; i < mine.length; i++) {
    const r = got[i]
    if (r && r.chosen != null && r.chosen !== '') withChosen++
    if (r && String(r.chosen) === String(mine[i].tapped)) matched++
  }
  ok(got.length === mine.length, `${g}: ${mine.length} taps -> ${got.length} log rows`)
}
console.log(`  sample rows: ${JSON.stringify(logged.slice(0, 1))} ... ${JSON.stringify(logged.slice(-1))}`)
ok(rows.length === 50 && withChosen === 50, `L-P1a chosen on ${withChosen}/${rows.length} LearningLog rows`)
console.log(`${withChosen}/${rows.length}`)
ok(matched === 50, `L-P1a chosen = the value tapped first on ${matched}/50 rows`)
ok(rows.some(r => r.game === 'kereta-maze') && logged.some(r => !r.ok), `some answers wrong first (${logged.filter(r => !r.ok).length} of ${logged.length})`)
ok(timmyStats > 0 && kuisStats > 0, `item-stats recorded on the pages (timmy ${timmyStats} items, kuis ${kuisStats} items)`)
console.log(`  CPU 4x: pick(count:10) p95 ${perf.pick.toFixed(2)} ms; item-stats record p95 ${perf.rec.toFixed(3)} ms; whole answer emit p95 ${perf.emit.toFixed(2)} ms; one item-stats write ${perf.write.toFixed(2)} ms (${perf.items} items, ${perf.bytes} bytes)`)
ok(perf.pick < 8, `L-P1d pick(count:10) p95 ${perf.pick.toFixed(2)} ms < 8 ms (CPU 4x)`)
ok(perf.rec < 2, `L-P1d answer handling added by item-stats p95 ${perf.rec.toFixed(3)} ms < 2 ms (CPU 4x)`)
ok(!errs.length, `no page errors (${errs.slice(0, 3).join(' | ')})`)
await b.close()
console.log(fail ? `FAIL qa-prd72-answers: ${fail} failed, ${pass} passed` : `PASS qa-prd72-answers: ${pass} checks passed`)
process.exit(fail ? 1 : 0)
