// PRD-66B gate: Kosakata teaches the word bank, not only the 649 topic words (owner 2026-12-06: "Kosakata kok masih
// 649. Kan saya bilang harus ada 15000-20000").
// K1 after the bank loads, the Kosakata index holds the curated words plus every shipped bank word it lacks
//    (= EnglishBankShipped.kosakata) for an adult learner, and the map summary says so
// K2 every shipped bank level forms a unit whose first level is open without finishing the topics
// K3 a bank level plays: its lesson starts and the first step shows a bank word
// K4 the map stays light: at most 400 level nodes drawn (far locked bank levels are counted, not drawn)
// K5 the English Adventure tile shows the same count; 0 page errors, 0 failed requests for vocab files
// Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd66b-kosakata-bank.mjs
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok ' + m) } else { fail++; console.log('  ✗ ' + m) } }
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--mute-audio'] })
try {
  const p = await b.newPage(), errs = [], bad = []
  p.on('pageerror', e => errs.push(String(e).slice(0, 140)))
  p.on('response', r => { if (/\/vocab\//.test(r.url()) && r.status() >= 400) bad.push(r.status() + ' ' + r.url().split('/').pop()) })
  await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
  await p.goto(BASE + '/games/english-kosakata.html', { waitUntil: 'load' })
  await p.evaluate(() => { const b = [...document.querySelectorAll('[data-mode="dewasa"]')][0]; if (b) b.click() })
  const t0 = Date.now()
  const got = await p.waitForFunction(() => { const k = window.__kosakata, s = window.EnglishBankShipped; return k && k.bank && s && k.bank().loaded.length === s.levels.length }, { timeout: 30000 }).then(() => true).catch(() => false)
  const ms = Date.now() - t0
  const st = await p.evaluate(() => ({ bank: window.__kosakata.bank ? window.__kosakata.bank() : null, ship: window.EnglishBankShipped || null, sum: (document.getElementById('kv-sum') || {}).innerText || '',
    units: [...document.querySelectorAll('.kv-unit b')].map(e => e.textContent), more: document.querySelectorAll('.kv-more').length }))
  ok(got, `K1 every shipped bank level loaded (${st.bank ? st.bank.loaded.join(',') : 'no bank API'} of ${st.ship ? st.ship.levels.length : '?'}) in ${ms} ms`)
  const want = st.ship ? st.ship.kosakata : -1
  ok(st.bank && st.bank.words === want, `K1 adult index holds ${st.bank && st.bank.words} words (want ${want} = topic words + bank words they lack)`)
  ok(new RegExp('dari ' + want + ' kata').test(st.sum.replace(/\./g, '')), `K1 map summary names the count: "${st.sum.split('\n')[0].slice(0, 80)}"`)
  const bankUnits = st.units.filter(u => /^Kata umum \d+$/.test(u))
  ok(st.ship && bankUnits.length === st.ship.levels.length, `K2 one unit per bank level: ${bankUnits.join(' | ')}`)
  const firsts = await p.evaluate(() => [...document.querySelectorAll('.kv-node')].filter(n => /Kata umum \d+, bagian 1,/.test(n.getAttribute('aria-label'))).map(n => !n.disabled))
  ok(firsts.length === bankUnits.length && firsts.every(Boolean), `K2 the first level of every bank unit is open (${firsts.filter(Boolean).length}/${firsts.length})`)
  ok(st.bank && st.bank.drawn <= 400 && st.more >= 1, `K4 ${st.bank && st.bank.drawn} level nodes drawn of ${st.bank && st.bank.levels}; ${st.more} "level lagi" notes`)
  // K3: play the first level of "Kata umum 3"
  const n3 = await p.evaluate(() => { const n = [...document.querySelectorAll('.kv-node')].find(n => /Kata umum 3, bagian 1,/.test(n.getAttribute('aria-label'))); return n ? +n.dataset.level : 0 })
  ok(n3 > 0, `K3 "Kata umum 3, bagian 1" is on the map (level ${n3})`)
  if (n3) {
    await p.click(`.kv-node[data-level="${n3}"]`); await sleep(300)
    const sheetP = await p.evaluate(() => document.getElementById('kv-sheet-p').textContent)
    ok(/^Tahap 1 /.test(sheetP), `K3 a bank unit starts at stage 1, new words met before typed: "${sheetP.slice(0, 40)}"`)
    await p.click('#kv-start'); await sleep(600)
    const ls = await p.evaluate(() => { const s = window.__kosakata.state(), st = window.__kosakata.step(); return { lesson: s.lesson, en: st && (st.en || (st.w && st.w.en)) || null, bank: st && window.EnglishBank.lookup(st.en || (st.w && st.w.en) || '') } })
    ok(ls.lesson && ls.lesson.n === n3 && ls.lesson.steps > 0, `K3 the lesson of level ${n3} started with ${ls.lesson && ls.lesson.steps} steps`)
    ok(!!(ls.bank && ls.bank.level === 3), `K3 its first word "${ls.en}" is a bank level-3 word (${ls.bank ? 'level ' + ls.bank.level : 'not in the bank'})`)
  }
  ok(!errs.length, `K5 page errors on Kosakata: ${errs.length}${errs.length ? ' ' + errs[0] : ''}`)
  ok(!bad.length, `K5 failed vocab requests: ${bad.length}${bad.length ? ' ' + bad.slice(0, 3).join(' ') : ''}`)
  await p.goto(BASE + '/games/english-adventure.html', { waitUntil: 'load' }); await sleep(500)
  const tile = await p.evaluate(() => (document.getElementById('en-vocab-n') || {}).textContent || '')
  ok(tile.replace(/\./g, '').indexOf(String(want)) === 0, `K5 English Adventure tile reads "${tile}" (want ${want})`)
} finally { await b.close() }
console.log(`qa-prd66b-kosakata-bank: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
