// qa-weather-fx.mjs: laws for games/dunia-weather.js (shared ambient weather behind the game backgrounds)
//   W1 each mode draws: canvas pixels change between frames; the snow mask grows over time on a test background
//   W2 rAF stops while the tab is hidden and after destroy (rAF requests counted), and resumes when visible again
//   W3 prefers-reduced-motion: a still, faint picture, no frame loop after the first
//   W4 every wired page: script tag carries the page's own ?v= token, 0 page errors, the canvas exists, pointer-events none,
//      and the file is in the offline runtime list
//   W5 budget: < 3 ms of JS per frame (headless, gym-pokemon Duel Kartu table)
//   W6 pick(): fire->lava, water->waves, ice->snow, flying/dragon->wind, the rest seeded among the calm modes, deterministic
//   QA_BASE=http://127.0.0.1:84xx [QA_SHOTS=dir] node tools/qa-weather-fx.mjs
import puppeteer from 'puppeteer'
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const shots = process.env.QA_SHOTS
if (shots) fs.mkdirSync(shots, { recursive: true })
let pass = 0, fail = 0
const law = (c, m) => { if (c) { pass++; console.log('PASS ' + m) } else { fail++; console.log('FAIL ' + m) } }
const sleep = ms => new Promise(r => setTimeout(r, ms))

// every page that mounts the module, and how to bring its canvas on screen
const PAGES = [
  { p: 'garasi-tempur' }, { p: 'mojo-swoptops', mojo: true }, { p: 'mojo-chase-embed', mojo: true }, { p: 'balapan-kereta' }, { p: 'balapan-kereta-side' },
  { p: 'pokemon-run' }, { p: 'pokemon-birds' }, { p: 'pokemon-bawah-laut' }, { p: 'mario-pokemon' }, { p: 'gym-pokemon', table: true },
]

// W4 static half: the script tag, with the page's own token, and the offline list entry
for (const pg of PAGES) {
  const html = fs.readFileSync(path.join(root, 'games', pg.p + '.html'), 'utf8')
  const mine = html.match(/dunia-weather\.js\?v=([^"']+)/)
  const other = html.match(/sw-reload\.js\?v=([^"']+)|vfx-engine\.js\?v=([^"']+)|dunia-icons\.js\?v=([^"']+)/)
  const tok = other && (other[1] || other[2] || other[3])
  law(!!mine && !!tok && mine[1] === tok, `W4 ${pg.p}.html loads dunia-weather.js with the page token (${mine ? mine[1] : 'missing'} vs ${tok})`)
}
{
  let off = ''
  try { off = fs.readFileSync(path.join(root, 'games/data/offline-runtime.json'), 'utf8') } catch (e) {}
  law(/games\/dunia-weather\.js/.test(off) || /"dunia-weather\.js"/.test(off), 'W4 games/data/offline-runtime.json lists dunia-weather.js')
}

// our own tiny static server when QA_BASE is not given
let srv = null, base = process.env.QA_BASE
if (!base) {
  const MT = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' }
  srv = http.createServer((q, s) => {
    const f = path.join(root, decodeURIComponent(q.url.split('?')[0]))
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end() }
    s.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s)
  })
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); base = 'http://127.0.0.1:' + srv.address().port
}
base = base.replace(/\/$/, '')
const MODES = ['lava', 'waves', 'snow', 'wind', 'rain']
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] })

// a blank page on our origin with a counted requestAnimationFrame and a generated forest-ish background
async function blank (reduced) {
  const page = await browser.newPage()
  await page.setViewport({ width: 390, height: 844 })
  if (reduced) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await page.setRequestInterception(true)
  page.on('request', r => r.url() === base + '/__wfx.html'
    ? r.respond({ status: 200, contentType: 'text/html', body: '<!doctype html><meta charset=utf-8><body style="margin:0;background:#123"><div id=h style="position:relative;width:390px;height:300px;overflow:hidden"></div>' })
    : r.continue())
  const errs = []; page.on('pageerror', e => errs.push(e.message))
  await page.evaluateOnNewDocument(() => {
    window.__raf = 0; const o = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = f => { window.__raf++; return o(f) }
  })
  await page.goto(base + '/__wfx.html')
  await page.addScriptTag({ url: base + '/games/dunia-weather.js' }).catch(() => {})
  await page.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 130; c.height = 100; const x = c.getContext('2d')
    x.fillStyle = '#1d3b2a'; x.fillRect(0, 0, 130, 100)
    x.fillStyle = '#2f6b3a'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(15 + i * 20, 30 + (i % 2) * 14, 12, 0, 7); x.fill() }
    x.fillStyle = '#3d8a9a'; x.fillRect(20, 62, 80, 22); x.fillStyle = '#6c8f3a'; x.fillRect(0, 88, 130, 12)
    window.__bg = c.toDataURL()
  })
  return { page, errs }
}
const hash = (page) => page.evaluate(() => { const c = document.querySelector('canvas[data-dunia-weather]'); if (!c) return null
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0, a = 0
  for (let i = 0; i < d.length; i += 4) { h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7 + d[i + 3] * 11) | 0; if (d[i + 3]) a++ }
  return { h, a, w: c.width, hh: c.height } })

// W6 pick()
{
  const { page } = await blank(false)
  const r = await page.evaluate(() => {
    const D = window.DuniaWeather; if (!D || !D.pick) return null
    const p = (type, seed) => D.pick({ type, seed })
    const rest = []; for (let s = 1; s <= 40; s++) rest.push(p('grass', s))
    return { fire: p('fire', 1), water: p('water', 2), ice: p('ice', 3), flying: p('flying', 4), dragon: p('dragon', 5),
      again: [p('grass', 7), p('grass', 7), p('grass', 7)], rest: Array.from(new Set(rest)), none: p('', 1) }
  })
  law(!!r && r.fire === 'lava' && r.water === 'waves' && r.ice === 'snow' && r.flying === 'wind' && r.dragon === 'wind', `W6 types map fire/water/ice/flying/dragon: ${r && [r.fire, r.water, r.ice, r.flying, r.dragon]}`)
  law(!!r && r.again[0] === r.again[1] && r.again[1] === r.again[2] && r.rest.length >= 2 && r.rest.every(m => ['waves', 'snow', 'wind', 'rain'].includes(m)), `W6 other types: seeded, deterministic, calm pool ${r && r.rest}`)
  await page.close()
}

// W1 each mode draws; snow grows
for (const mode of MODES) {
  const { page, errs } = await blank(false)
  const ok = await page.evaluate((mode) => { try { window.__w = window.DuniaWeather.mount(document.getElementById('h'), { mode, bgUrl: window.__bg, intensity: 1, seed: 5, timeScale: 25 }); return true } catch (e) { return false } }, mode)
  await sleep(500); const a = await hash(page); const s1 = await page.evaluate(() => window.__w && window.__w.state && window.__w.state().snow)
  await sleep(900); const b = await hash(page); const s2 = await page.evaluate(() => window.__w && window.__w.state && window.__w.state().snow)
  law(ok && !!a && !!b && a.a > 0 && a.h !== b.h && errs.length === 0, `W1 ${mode}: draws and animates (${a && a.a} px lit, hash ${a && a.h} -> ${b && b.h}) errors ${errs.length}`)
  if (mode === 'snow') law(typeof s1 === 'number' && typeof s2 === 'number' && s2 > s1 && s1 >= 0, `W1 snow mask grows on the test bg: ${s1} -> ${s2}`)
  if (shots) await page.screenshot({ path: `${shots}/w1-${mode}.png` })
  await page.close()
}

// W2 hidden + destroy
{
  const { page } = await blank(false)
  await page.evaluate(() => { window.__w = window.DuniaWeather.mount(document.getElementById('h'), { mode: 'wind', bgUrl: window.__bg, seed: 2 }) })
  await sleep(400)
  const run = await page.evaluate(() => window.__raf)
  await sleep(300); const run2 = await page.evaluate(() => window.__raf)
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')) })
  await sleep(150); const h0 = await page.evaluate(() => window.__raf); await sleep(500); const h1 = await page.evaluate(() => window.__raf)
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')) })
  await sleep(400); const v1 = await page.evaluate(() => window.__raf)
  await page.evaluate(() => window.__w.destroy())
  await sleep(150); const d0 = await page.evaluate(() => window.__raf); await sleep(500); const d1 = await page.evaluate(() => window.__raf)
  const gone = await page.evaluate(() => !document.querySelector('canvas[data-dunia-weather]'))
  law(run2 - run > 10, `W2 rAF runs while visible (${run2 - run} requests in 300 ms)`)
  law(h1 === h0, `W2 no rAF request while hidden (${h1 - h0} in 500 ms)`)
  law(v1 - h1 > 10, `W2 loop resumes when visible again (${v1 - h1} requests in 400 ms)`)
  law(d1 === d0 && gone, `W2 no rAF request after destroy (${d1 - d0} in 500 ms), canvas removed ${gone}`)
  await page.close()
}

// W3 reduced motion
for (const mode of MODES) {
  const { page, errs } = await blank(true)
  await page.evaluate((mode) => { window.__r0 = window.__raf; window.__w = window.DuniaWeather.mount(document.getElementById('h'), { mode, bgUrl: window.__bg, seed: 3 }) }, mode)
  await sleep(250); const a = await hash(page); await sleep(700); const b = await hash(page)
  const r = await page.evaluate(() => ({ req: window.__raf - window.__r0, fr: window.__w.state().frames }))
  law(!!a && a.a > 0 && a.h === b.h && r.req <= 1 && r.fr <= 1 && errs.length === 0, `W3 ${mode} reduced motion: still picture (${a && a.a} px), ${r.req} rAF requests, ${r.fr} frames`)
  await page.close()
}

// W4 + W5 on the real pages
async function openPage (pg, w, h) {
  const page = await browser.newPage()
  await page.setViewport({ width: w || 1000, height: h || 656, hasTouch: true, isMobile: (w || 1000) < 900 })
  const errs = []
  page.on('pageerror', e => errs.push(e.message))
  page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errs.push(m.text()) })
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('dunia-active-slot', '0') } catch (e) {} })
  await page.goto(`${base}/games/${pg.p}.html`, { waitUntil: 'load', timeout: 60000 })
  await sleep(2000)
  return { page, errs }
}
async function tap (page, sel) {
  for (let i = 0; i < 4; i++) {
    const el = await page.$(sel); if (!el) { await sleep(150); continue }
    try { await el.evaluate(e => e.scrollIntoView({ block: 'nearest', inline: 'nearest' })) } catch (e) { continue }
    const r = await el.boundingBox(); if (!r) { await sleep(150); continue }
    await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2); return true
  }
  return false
}
async function toTable (page) {   // gym-pokemon: chooser -> Duel Kartu -> mode -> team -> first gym -> the table
  if (await page.evaluate(() => { const o = document.getElementById('pkg-overlay'); return !!o && getComputedStyle(o).display !== 'none' })) { await tap(page, '#pkg-grid .pkg-card'); await sleep(700) }
  await tap(page, '#gm-mode [data-gm="card"]'); await sleep(500)
  await tap(page, '#gc-root [data-act="adv"]'); await sleep(400)   // the mode first (owner 2026-12-13), then the team
  await tap(page, '#gc-root .gc-pack:nth-child(2)'); await sleep(200)
  await tap(page, '#gc-root [data-act="team-next"]'); await sleep(400)
  await tap(page, '#gc-root .gc-tcard[aria-disabled="false"]'); await sleep(500)
  await tap(page, '#gc-root [data-act="start"]'); await sleep(3000)
  return !!(await page.$('.gc-table'))
}
const probe = page => page.evaluate(() => {
  const cs = [...document.querySelectorAll('canvas[data-dunia-weather]')]
  return cs.map(c => { const r = c.getBoundingClientRect(); return { pe: getComputedStyle(c).pointerEvents, w: r.width, h: r.height, mode: c.getAttribute('data-dunia-weather') } })
})
for (const pg of PAGES) {
  const { page, errs } = await openPage(pg)
  let on = true
  if (pg.table) on = await toTable(page)
  if (pg.mojo) {   // a race: build the chase host the way the embed does and mount a 20 s chase on it
    await page.evaluate(() => { const h = document.createElement('div'); h.id = 'chase-host'; document.body.appendChild(h); window.MojoChase.mount(h, window.MojoChases.config('kota', { target: 'speed', seconds: 20 })) })
    await sleep(2500)
  }
  if (pg.table) await sleep(1200)
  const cs = await probe(page)
  law(on && errs.length === 0 && cs.length >= 1 && cs.every(c => c.pe === 'none' && c.w > 40 && c.h > 40), `W4 ${pg.p}: ${cs.length} weather canvas (${cs.map(c => c.mode)}), pointer-events ${cs.map(c => c.pe)}, ${errs.length} page errors ${errs.slice(0, 1)}`)
  if (shots) await page.screenshot({ path: `${shots}/w4-${pg.p}.png` })
  if (pg.table && on) {
    // A/B on the same page: JS time per weather frame with the canvas, minus the same window without it
    const win = async () => {
      const m0 = await page.metrics(), f0 = await page.evaluate(() => window.DuniaWeather.stats().frames)
      await sleep(3000)
      const m1 = await page.metrics(), f1 = await page.evaluate(() => window.DuniaWeather.stats().frames)
      return { fr: f1 - f0, js: (m1.ScriptDuration - m0.ScriptDuration) * 1000 }
    }
    // both windows on a SETTLED table (CI 7650cb9d: 'with' was measured during the table's opening banners and the
    // CPU turn, 'without' on the idle table = 4.5 ms of table work billed to the weather): wait for idle, measure the
    // table without weather first, then mount the weather again and measure the same idle table with it
    await page.waitForFunction(() => !GymCard.busy() && !document.querySelector('#gc-root .gc-over, #gc-root .gc-dim'), { timeout: 20000 }).catch(() => {})
    await sleep(1500)
    const mode = await page.evaluate(() => { const c = document.querySelector('canvas[data-dunia-weather]'); const m = c && c.getAttribute('data-dunia-weather'); document.querySelectorAll('canvas[data-dunia-weather]').forEach(c => c.remove()); return m || 'waves' })
    await sleep(400)
    const off = await win()
    await page.evaluate(m => { window.__wx = window.DuniaWeather.mount(document.querySelector('.gc-arena'), { mode: m, band: 0.16 }) }, mode)
    await sleep(400)
    const on1 = await win(), own = await page.evaluate(() => window.DuniaWeather.stats().avgMs)
    const per = (on1.js - off.js) / Math.max(on1.fr, 1)
    law(on1.fr >= 30 && per < 3 && own >= 0 && own < 3, `W5 budget gym-pokemon table: ${on1.fr} frames, weather adds ${per.toFixed(2)} ms JS per frame (page ${on1.js.toFixed(0)} ms with, ${off.js.toFixed(0)} ms without, over 3 s), module draw ${own.toFixed(2)} ms`)
  }
  await page.close()
}

await browser.close()
if (srv) srv.close()
console.log(fail ? `qa-weather-fx: ${fail} FAILED, ${pass} passed` : `qa-weather-fx: ALL PASS (${pass})`)
process.exit(fail ? 1 : 0)
