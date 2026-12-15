#!/usr/bin/env node
// PRD-79 (owner 2026-12-10: "jangan sampai ada bug, progress yg relokasi uae harus bisa simpan"): every tick on the
// UAE relocation pages is kept, whatever the parent does between taps.
// Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd79-save.mjs
//   S1 reload: a tick survives a reload (Dokumen, Visa, Koper, SIM)
//   S2 two tabs: a tick made in tab B is still there after tab A, opened earlier, makes its own tick
//      (each page used to hold its whole record in memory and write all of it back)
//   S3 back button: tick on page A, go to Beranda and tap "Tandai selesai", come back with Back, tick again on A:
//      both ticks are kept (a page restored from the back/forward cache held the old record)
//   S4 tab A shows the tick made in tab B without a reload (it redraws when another tab saves)
//   S6 Beranda left open, a step ticked in another tab, then "Tandai selesai" on Beranda: both are kept
//   S7 the first save asks the browser to keep the site's storage (navigator.storage.persist), once per page
//   S5 0 page errors
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8097').replace(/\/$/, '')
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const KEYS = { docs: 'dunia-uae-docs-v1', family: 'dunia-uae-family-v1', sim: 'dunia-uae-sim-v1', koper: 'dunia-uae-koper-v1' }
// each tool: page, storage key, how to tick control number i, how to read what is ticked from storage
const TOOLS = [
  { name: 'dokumen', url: '/games/pindah-abudhabi.html', key: KEYS.docs, sel: '[data-act="status"][data-v="done"]', done: d => Object.keys(d.steps || {}).filter(k => d.steps[k].status === 'done') },
  { name: 'visa', url: '/games/visa-keluarga-uae.html', key: KEYS.family, sel: '[data-act="status"][data-v="done"]', done: d => Object.keys(d.steps || {}).filter(k => d.steps[k].status === 'done') },
  { name: 'sim', url: '/games/ujian-sim-abudhabi.html', key: KEYS.sim, sel: '[data-act="pstatus"][data-v="done"]', prep: '[data-act="process"]', done: d => Object.keys((d.process || {}).steps || {}).filter(k => d.process.steps[k].status === 'done') },
  { name: 'koper', url: '/games/koper-uae.html', key: KEYS.koper, sel: 'input[type="checkbox"][data-id]', done: d => [...Object.keys(d.got || {}).filter(k => d.got[k]), ...Object.values(d.gotp || {}).flatMap(o => Object.keys(o || {}).filter(k => o[k]))] }
]
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--mute-audio'] })
const errs = []
const open = async (ctx, url) => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(url + ': ' + String(e.message).slice(0, 100))); await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true }); await p.goto(BASE + url, { waitUntil: 'load' }); await sleep(900); return p }
const tick = (p, sel, i, prep) => p.evaluate((sel, i, prep) => { if (prep && !document.querySelector(sel)) { const o = document.querySelector(prep); if (o) o.click() } const l = [...document.querySelectorAll(sel)].filter(e => e.getAttribute('aria-pressed') !== 'true' && !e.checked); const e = l[i]; if (!e) return null; const id = e.dataset.id || e.closest('[id]').id; e.click(); return id }, sel, i, prep)
const stored = (p, key) => p.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}'), key)
try {
  for (const t of TOOLS) {
    const ctx = await b.createBrowserContext()
    // S1 reload
    let a = await open(ctx, t.url)
    await tick(a, t.sel, 0, t.prep); await sleep(300); await a.reload({ waitUntil: 'load' }); await sleep(900)
    let n1 = t.done(await stored(a, t.key)).length
    if (t.prep) await a.evaluate(s => { const o = document.querySelector(s); if (o) o.click() }, t.prep)
    const shown = await a.evaluate(sel => document.querySelectorAll(sel.replace(/\]$/, '][aria-pressed="true"]').replace('input[type="checkbox"][data-id][aria-pressed="true"]', 'input[type="checkbox"][data-id]:checked')).length, t.sel)
    ok(n1 === 1 && shown >= 1, `S1 ${t.name}: after a reload ${n1} tick kept, ${shown} shown ticked`)
    // S2 two tabs: A open first, B ticks, then A ticks
    const bTab = await open(ctx, t.url)
    await tick(bTab, t.sel, 0, t.prep); await sleep(300)
    await tick(a, t.sel, 3, t.prep); await sleep(300)
    if (t.prep) await a.evaluate(s => { const o = document.querySelector(s); if (o && !document.querySelector('[data-act="pstatus"]')) o.click() }, t.prep)
    const live = await a.evaluate(sel => sel.startsWith('input') ? document.querySelectorAll(sel + ':checked').length : document.querySelectorAll(sel.replace(/\]$/, '][aria-pressed="true"]')).length, t.sel)
    let n2 = t.done(await stored(a, t.key)).length
    ok(n2 === 3, `S2 ${t.name}: two tabs, 3 ticks made (1 + tab B + tab A), ${n2} kept`)
    ok(live >= 3, `S4 ${t.name}: tab A shows ${live} ticks after tab B saved (3 expected, no reload)`)
    await bTab.close()
    // S3 back button: A -> Beranda (tick there with Tandai selesai when the tool has one) -> Back -> tick on A
    await a.goto(BASE + '/games/relokasi-uae.html', { waitUntil: 'load' }); await sleep(900)
    const before = t.done(await stored(a, t.key)).length
    // a tick made elsewhere while A is away: write it the way another page would (read, change, write)
    await a.evaluate((k, name) => { const d = JSON.parse(localStorage.getItem(k) || '{}')
      if (name === 'koper') { d.got = Object.assign({}, d.got, { 'zz-elsewhere': true }) } else { const box = name === 'sim' ? (d.process = d.process || {}) : d; box.steps = Object.assign({}, box.steps, { 'zz-elsewhere': { status: 'done' } }) }
      localStorage.setItem(k, JSON.stringify(d)) }, t.key, t.name)
    await a.goBack({ waitUntil: 'load' }); await sleep(900)
    await tick(a, t.sel, 5, t.prep); await sleep(300)
    const d3 = await stored(a, t.key), n3 = t.done(d3).length
    ok(n3 === before + 2 && t.done(d3).includes('zz-elsewhere'), `S3 ${t.name}: away-tick kept after Back + a new tick: ${n3} of ${before + 2}`)
    await a.close(); await ctx.close()
  }
  // S6 Beranda open first; a documents step ticked in another tab; then Tandai selesai on Beranda
  {
    const ctx = await b.createBrowserContext()
    const home = await open(ctx, '/games/relokasi-uae.html'), docs = await open(ctx, '/games/pindah-abudhabi.html')
    const mine = await tick(docs, '[data-act="status"][data-v="done"]', 2); await sleep(300)
    await home.bringToFront()
    // a slow CI runner had not drawn the row yet (v65.99w run: "Tandai selesai (null)"): wait for it, up to 10 s
    await home.waitForSelector('[data-tr-done^="docs:"]', { timeout: 10000 }).catch(() => {})
    const tr = await home.evaluate(() => { const e = document.querySelector('[data-tr-done^="docs:"]'); if (!e) return null; const id = e.dataset.trDone; e.click(); return id })
    await sleep(1200)
    const d = await stored(docs, KEYS.docs), done = Object.keys(d.steps || {}).filter(k => d.steps[k].status === 'done')
    ok(!!tr && done.length === 2, `S6 Beranda Tandai selesai (${tr}) after a tick in another tab: ${done.length} of 2 kept [${done.join(', ')}]`)
    await ctx.close()
  }
  // S7 persistent storage asked at the first save
  {
    const ctx = await b.createBrowserContext(), p = await ctx.newPage()
    await p.evaluateOnNewDocument(() => { window.__persist = 0; if (navigator.storage) { navigator.storage.persisted = () => Promise.resolve(false); navigator.storage.persist = () => { window.__persist++; return Promise.resolve(true) } } })
    await p.goto(BASE + '/games/pindah-abudhabi.html', { waitUntil: 'load' }); await sleep(900)
    const before = await p.evaluate(() => window.__persist)
    await tick(p, '[data-act="status"][data-v="done"]', 0); await sleep(200); await tick(p, '[data-act="status"][data-v="done"]', 1); await sleep(300)
    const after = await p.evaluate(() => window.__persist)
    ok(after === 1, `S7 persistent storage asked ${after} time(s) after 2 saves (${before} before any save)`)
    await ctx.close()
  }
  ok(!errs.length, `S5 page errors ${errs.length} ${errs[0] || ''}`)
} finally { await b.close() }
console.log(`qa-prd79-save: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
