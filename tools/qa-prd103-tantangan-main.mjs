// qa-prd103-tantangan-main.mjs: PRD-103 phase 1 in a real browser (Bengkel Balok, Tantangan as a way to learn numbers).
//   H2b  the old defect C1 (a second 2 x 2 square did not finish the card) by real taps; --legacy runs only this law
//   H4   progress survives a reload, is per child, and a damaged save becomes a fresh start without a page error
//   H5   real-tap play of one card per family at 390x844, 1000x657, 2000x1314: the answer of solve() is turned into taps,
//        the card ends, the badge appears, the next card is offered, the card never covers the building; screenshots
//   H6   hints come in order 1 to 3, none before the 2nd attempt; a helped card does not raise the level
//   H8   card UI: targets >= 48 px, text >= 18 px, numeral >= 28 px, no transform on :hover, reduced motion = opacity only,
//        no violet / navy / neon colour
//   H9   the old way in still works: #tantang, BengkelView.challenge()
//   H10  the answer reaches LearningLog (domain bengkel, a Indonesian label) and does not move the Math score
//   H11  0 page errors and 0 failed requests
// QA_BASE=http://127.0.0.1:<port> to use a server you started; without it a private one is started on a free port and its
// page is checked to be this tree. QA_SHOTS=<dir> for screenshots. QA_ONLY=H5,H6 to run some laws.
import { mkdir, readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
let puppeteer
try { puppeteer = (await import('puppeteer')).default } catch { puppeteer = (await import('/home/baguspermana7/rz-work/node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js')).default }

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const LEGACY = process.argv.includes('--legacy')
const shots = process.env.QA_SHOTS || path.join(os.tmpdir(), 'qa-prd103')
await mkdir(shots, { recursive: true })
let server = null, base = process.env.QA_BASE
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
if (!base) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' }
  server = createServer(async (req, res) => {
    try {
      const file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (!file.startsWith(ROOT)) throw new Error('outside')
      const body = await readFile(file); res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' }); res.end(body)
    } catch { res.writeHead(404); res.end('no') }
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  base = 'http://127.0.0.1:' + server.address().port
}
// the page served must be this tree: compare a served file with the one on disk
{
  const served = await (await fetch(base + '/games/bengkel-balok.js')).text(), onDisk = await readFile(path.join(ROOT, 'games/bengkel-balok.js'), 'utf8')
  if (served !== onDisk) { console.log('FAIL identity - ' + base + ' does not serve this tree (games/bengkel-balok.js differs)'); process.exit(1) }
}
const url = base + '/games/bengkel-balok.html'
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage()
const errors = []
page.on('pageerror', error => errors.push('pageerror ' + error.message))
page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()) })
const results = []
async function law(id, title, run) {
  if (LEGACY && id !== 'H2b') return
  if (process.env.QA_ONLY && !process.env.QA_ONLY.split(',').includes(id)) return
  try { const evidence = await run(); results.push([id, true]); console.log('PASS ' + id + ' - ' + title + ': ' + evidence) }
  catch (error) { results.push([id, false]); console.log('FAIL ' + id + ' - ' + title + ': ' + String(error.message).split('\n')[0]) }
}
const need = (condition, message) => { if (!condition) throw new Error(message) }
const S = () => page.evaluate(() => JSON.parse(render_game_to_text()))
const T = () => page.evaluate(() => globalThis.BengkelView?.tantangan ? BengkelView.tantangan.state() : null)

async function fresh(w = 1000, h = 657, { reduce = false, players = 1, active = 0 } = {}) {
  await page.setViewport({ width: w, height: h, hasTouch: true })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }])
  await page.goto(url)
  await page.evaluate((players, active) => {
    localStorage.clear()
    localStorage.setItem('dunia-players', JSON.stringify([{ animal: 'qa-alpha' }, { animal: 'qa-beta' }].slice(0, players)))
    localStorage.setItem('dunia-active-slot', '[' + active + ']')
    localStorage.setItem('dunia-emosi-sound', 'off')
  }, players, active)
  await page.goto(url)
  await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
  await sleep(250)
}
async function reload() {
  await page.reload()
  await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
  await sleep(250)
}
async function tap(cx, cy) {
  const r = await page.$eval('#world', element => element.getBoundingClientRect().toJSON()), { camera } = await S()
  const x = r.left + camera.x + (cx + .5) * camera.zoom, y = r.top + camera.y + (cy + .5) * camera.zoom
  need(x > r.left + 2 && x < r.right - 2 && y > r.top + 2 && y < r.bottom - 2, 'cell ' + cx + ',' + cy + ' is off the paper (' + Math.round(x) + ',' + Math.round(y) + ' in ' + Math.round(r.width) + 'x' + Math.round(r.height) + ')')
  await page.touchscreen.tap(x, y); await sleep(70)
}
async function pressRaw(selector) {
  const box = await page.$eval(selector, element => { const r = element.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })
  await page.touchscreen.tap(box.x, box.y); await sleep(140)
}
async function press(selector) {
  if (/^#(belah|angka|musik|tantang)$/.test(selector) && !(await page.$eval('#main-dialog', d => d.open))) { await pressRaw('#main-menu'); await page.waitForFunction(() => document.getElementById('main-dialog').open); await sleep(150) }
  return pressRaw(selector)
}
async function giveFace(x, y) {
  await press('#wajah')
  await page.waitForFunction(() => document.getElementById('face-dialog').open); await sleep(250)
  await page.$eval('#face-presets button[aria-label="Wajah riang"]', element => element.click())
  await page.waitForFunction(() => !document.getElementById('face-dialog').open); await sleep(150)
  await tap(x, y); await sleep(150)
}
async function dragCells(from, to) {
  const r = await page.$eval('#world', element => element.getBoundingClientRect().toJSON()), { camera } = await S(), z = camera.zoom
  const at = ([x, y]) => [r.left + camera.x + (x + .5) * z, r.top + camera.y + (y + .5) * z], [ax, ay] = at(from), [bx, by] = at(to)
  await page.touchscreen.touchStart(ax, ay)
  for (let i = 1; i <= 10; i++) { await page.touchscreen.touchMove(ax + (bx - ax) * i / 10, ay + (by - ay) * i / 10); await sleep(16) }
  await page.touchscreen.touchEnd(); await sleep(300)
}
const solveOf = key => page.evaluate(key => { const s = BengkelTantangan.solve(BengkelTantangan.cardFromKey(key)); return { cells: s.cells, faces: s.faces, bodies: s.bodies, join: s.join } }, key)
const openCard = key => page.evaluate(key => BengkelView.tantangan.start(key), key)
// Hapus semua asks twice (the second tap confirms); a new card is opened on an empty paper so its baseline is empty
async function clearPaper() { await pressRaw('#clear'); await pressRaw('#clear'); await sleep(150); need((await S()).count === 0, 'the paper is not empty after Hapus semua') }
const text = selector => page.$eval(selector, e => e.textContent.trim())
// build the answer of solve() with real taps (Cap tool, then each cell; gabung: faces and a Menara drag)
async function build(key) {
  const s = await solveOf(key)
  await press('#stamp')
  if (!s.bodies.length) { for (const [x, y] of s.cells) await tap(x, y); return s }
  for (const body of s.bodies) for (const [x, y] of body.cells) await tap(x, y)
  for (const body of s.bodies) await giveFace(...body.face)
  await press('#menara'); await dragCells(s.join.from, [s.join.from[0] + s.join.dx, s.join.from[1]])
  return s
}
const waitDone = () => page.waitForFunction(() => BengkelView.tantangan.state().phase === 'done', { timeout: 6000 })
  .catch(async () => { throw new Error('the card did not finish: ' + JSON.stringify(await T()) + ', cells ' + (await S()).count + ', notice "' + await text('#notice') + '"') })

// ---- H2b ----------------------------------------------------------------------------------------------------------------
await law('H2b', 'old defect C1: a second 2 x 2 square, built after the card was shown, finishes it (real taps)', async () => {
  await fresh()
  await press('#stamp'); for (const [x, y] of [[0, 1], [1, 1], [0, 2], [1, 2]]) await tap(x, y)
  await sleep(500)
  const old = await page.evaluate(() => BengkelView.shape().last)
  need(/Persegi 2 x 2/.test(old), 'the first square was not recognised: "' + old + '"')
  const modern = await page.evaluate(() => !!BengkelView.tantangan)
  if (modern) await openCard('s2'); else { await press('#tantang'); await sleep(200) }
  const card = await page.evaluate(() => BengkelView.challenge())
  need(/2 x 2/.test(card), 'the card is "' + card + '"')
  await sleep(1000)
  const still = await page.evaluate(() => BengkelView.challenge())
  need(/2 x 2/.test(still), 'the old square alone finished the card')
  for (const [x, y] of [[4, 1], [5, 1], [4, 2], [5, 2]]) await tap(x, y)
  await sleep(1200)
  const after = await page.evaluate(() => BengkelView.challenge())
  need(after === '', 'the second 2 x 2 square did not finish the card: still "' + after + '"')
  return 'the first square left the card open ("' + card + '"), the second finished it' + (modern ? ' (new card)' : ' (old card)')
})

// ---- H5 / H8 collect ------------------------------------------------------------------------------------------------------
const VIEWS = [{ w: 390, h: 844 }, { w: 1000, h: 657 }, { w: 2000, h: 1314 }]
const FAMILY = [{ family: 'hitung', key: 'h7' }, { family: 'susun', key: 'r2x3' }, { family: 'gabung', key: 'g2+3' }]
// the biggest answers of each family on the narrowest screen (6 columns of 40 px): they must be buildable without zooming
const WIDEST = [{ family: 'hitung', key: 'h20' }, { family: 'susun', key: 'r3x6' }, { family: 'susun', key: 'r4x5' }, { family: 'gabung', key: 'g9+11' }]
const measures = []
async function measure(tag) {
  const m = await page.evaluate(() => {
    const rect = e => { const r = e.getBoundingClientRect(); return { w: r.width, h: r.height, l: r.left, t: r.top, r: r.right, b: r.bottom } }
    const visible = e => e && !e.hidden && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0
    const targets = ['#tk-pic', '#tk-check', '#tk-skip', '#tk-help'].map(s => [s, document.querySelector(s)]).filter(([, e]) => visible(e)).map(([s, e]) => [s, rect(e)])
    const font = s => { const e = document.querySelector(s); return e && visible(e) && e.textContent.trim() ? parseFloat(getComputedStyle(e).fontSize) : null }
    return { targets, say: font('#tk-say'), hint: font('#tk-hint'), num: font('#tk-num'), card: rect(document.getElementById('tantang-kartu')), world: rect(document.getElementById('world')),
      cellBox: (() => { const j = JSON.parse(render_game_to_text()), cells = j.stamps.filter(s => s.vector === 'block').flatMap(s => s.cells.map(([dx, dy]) => [s.x + dx, s.y + dy])); if (!cells.length) return null; const wr = document.getElementById('world').getBoundingClientRect(), z = j.camera.zoom
        return { l: wr.left + j.camera.x + Math.min(...cells.map(c => c[0])) * z, r: wr.left + j.camera.x + (Math.max(...cells.map(c => c[0])) + 1) * z, t: wr.top + j.camera.y + Math.min(...cells.map(c => c[1])) * z, b: wr.top + j.camera.y + (Math.max(...cells.map(c => c[1])) + 1) * z } })() }
  })
  measures.push({ tag, ...m }); return m
}

await law('H5', 'real-tap play, one card per family at 3 sizes: card ends, badge, next card offered, card clear of the building, screenshots', async () => {
  const out = []
  for (const vp of VIEWS) for (const { family, key } of FAMILY.concat(vp.w === 390 ? WIDEST : [])) {
    const tag = family + (FAMILY.some(f => f.key === key) ? '' : '-' + key) + '@' + vp.w + 'x' + vp.h
    if (process.env.QA_FAMILY && process.env.QA_FAMILY !== family) continue
    try {
    await fresh(vp.w, vp.h)
    if (key === 'h7') { await press('#tantang'); await page.waitForFunction(() => BengkelView.tantangan.state().open); await openCard(key) } else await openCard(key)
    const first = await T(); need(first.open && first.key === key && first.phase === 'open', tag + ': card not open ' + JSON.stringify(first))
    await sleep(300)
    await page.screenshot({ path: path.join(shots, 'h5-' + tag + '-1card.png') })
    await build(key); await sleep(300)
    const mid = await measure(tag + ' building')
    need(!mid.cellBox || mid.cellBox.b <= mid.card.t || mid.cellBox.t >= mid.card.b || mid.cellBox.r <= mid.card.l || mid.cellBox.l >= mid.card.r, tag + ': the card covers the building')
    await waitDone().catch(error => { throw new Error(tag + ': ' + error.message) })
    await sleep(500)
    const done = await T(); need(done.outcome === 'bersih', tag + ': outcome ' + done.outcome)
    await page.screenshot({ path: path.join(shots, 'h5-' + tag + '-2done.png') })
    const badges = await page.evaluate(() => JSON.parse(avatarScopedGet('bengkel-balok-badges', '[]')))
    need(badges.includes('tantang_' + family), tag + ': no badge tantang_' + family + ' in ' + badges.join(','))
    need(badges.includes('tantangan_pertama'), tag + ': the first-challenge badge is missing')
    await measure(tag + ' done')
    need(await text('#tk-check') === 'Lagi', tag + ': next card not offered ("' + await text('#tk-check') + '")')
    await pressRaw('#tk-check'); await sleep(700)   // past the shared press effect (dunia-sakuga) so sizes are read at rest
    const next = await T(); need(next.open && next.phase === 'open' && next.key !== key, tag + ': next card ' + JSON.stringify(next))
    await page.screenshot({ path: path.join(shots, 'h5-' + tag + '-3next.png') })
    await measure(tag + ' next')
    out.push(tag + ' ' + key + ' ok, next ' + next.key)
    } catch (error) { await page.screenshot({ path: path.join(shots, 'h5-' + tag + '-FAILED.png') }).catch(() => {}); throw new Error(tag + ': ' + error.message) }
  }
  return out.join('; ')
})

await law('H8', 'card UI: targets >= 48 px, text >= 18 px, numeral >= 28 px, no hover transform, reduced motion = opacity only, no violet/navy/neon', async () => {
  need(measures.length >= 9, 'H5 measured ' + measures.length + ' times (run H5 first)')
  let smallest = 999, say = 999, num = 999, hint = 999, rows = 0
  for (const m of measures) {
    for (const [s, r] of m.targets) { rows++; smallest = Math.min(smallest, r.w, r.h); need(r.w >= 48 && r.h >= 48, m.tag + ' ' + s + ' is ' + r.w.toFixed(2) + 'x' + r.h.toFixed(2) + ' px') }
    if (m.say != null) { say = Math.min(say, m.say); need(m.say >= 18, m.tag + ' sentence ' + m.say + ' px') }
    if (m.hint != null) { hint = Math.min(hint, m.hint); need(m.hint >= 18, m.tag + ' hint ' + m.hint + ' px') }
    if (m.num != null) { num = Math.min(num, m.num); need(m.num >= 28, m.tag + ' numeral ' + m.num + ' px') }
    need(m.card.r <= (m.world.r + 400) && m.card.l >= -1 && m.card.r <= m.card.l + m.card.w + 1, m.tag + ' card outside the page')
  }
  need(measures.some(m => m.world.h >= 150), 'the paper is smaller than 150 px at every size')
  const paper = measures.filter(m => /building/.test(m.tag)).map(m => m.tag.split(' ')[0] + ' paper ' + Math.round(m.world.w) + 'x' + Math.round(m.world.h) + ' card ' + Math.round(m.card.w) + 'x' + Math.round(m.card.h))
  // hover, colours, reduced motion on a live card
  await fresh(390, 844); await openCard('h4'); await sleep(300)
  if (process.env.QA_MUTANT_CSS) await page.addStyleTag({ content: process.env.QA_MUTANT_CSS })   // proof that H8 can fail: QA_MUTANT_CSS='#tk-num{background:#8b5cf6}'
  const hover = []
  for (const s of ['#tk-pic', '#tk-check', '#tk-skip', '#tk-help']) { const el = await page.$(s); await el.hover(); const t = await page.$eval(s, e => getComputedStyle(e).transform); hover.push(t); need(t === 'none', s + ' moves on hover: ' + t) }
  await pressRaw('#tk-help'); await sleep(900)   // hint 1 on the bar: its text is a child's text too
  const hm = await measure('hint-shown 390x844'); need(hm.hint != null, 'no hint text to measure'); hint = Math.min(hint, hm.hint); need(hm.hint >= 18, 'hint text ' + hm.hint + ' px')
  for (const [s, r] of hm.targets) need(r.w >= 48 && r.h >= 48, 'with a hint shown ' + s + ' is ' + r.w.toFixed(2) + 'x' + r.h.toFixed(2) + ' px')
  const bad = await page.evaluate(() => {
    const hsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let h = 0, s = 0
      if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360 }
      return { h, s, l } }
    const parse = c => { const m = /rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[, /]+([\d.]+))?/.exec(c); return m && (m[4] === undefined || +m[4] > .05) ? [+m[1], +m[2], +m[3]] : null }
    const wrong = ({ h, s, l }) => (h >= 255 && h <= 300 && s > .2 && l > .1 && l < .95) || (h >= 200 && h <= 262 && l < .3 && s > .25) || (s > .9 && l > .45 && l < .7 && (h < 20 || h > 70))
    const list = []
    for (const e of document.querySelectorAll('#tantang-kartu, #tantang-kartu *')) {
      const cs = getComputedStyle(e)
      for (const p of ['color', 'backgroundColor', 'borderTopColor', 'boxShadow', 'outlineColor']) for (const c of String(cs[p]).match(/rgba?\([^)]*\)/g) || []) { const rgb = parse(c); if (rgb && wrong(hsl(rgb))) list.push(e.id + ' ' + p + ' ' + c) }
    }
    const cv = document.querySelector('#tk-pic canvas'); if (cv) { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, seen = new Set(); for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { const k = (d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4); if (!seen.has(k)) { seen.add(k); if (wrong(hsl([d[i], d[i + 1], d[i + 2]]))) list.push('picture ' + d[i] + ',' + d[i + 1] + ',' + d[i + 2]) } } }
    return list
  })
  need(!bad.length, 'colours in the violet / navy / neon band: ' + bad.slice(0, 4).join(' | '))
  const motion = async reduce => { await fresh(390, 844, { reduce }); const props = await page.evaluate(async () => { BengkelView.tantangan.start('h3'); await new Promise(r => requestAnimationFrame(r)); const set = new Set(); for (const a of document.getAnimations()) { const t = a.effect && a.effect.target; if (t && t.closest && t.closest('#tantang-kartu')) for (const k of a.effect.getKeyframes()) for (const p of Object.keys(k)) if (!['offset', 'easing', 'composite', 'computedOffset'].includes(p)) set.add(p) } return [...set] }); return props }
  const calm = await motion(true)
  need(calm.every(p => p === 'opacity'), 'reduced motion animates ' + calm.join(','))
  const normal = await motion(false)
  need(normal.includes('opacity'), 'the card does not fade in at all (' + normal.join(',') + ')')
  return 'targets >= ' + Math.round(smallest) + ' px over ' + rows + ' boxes, sentence >= ' + say + ' px, hint >= ' + hint + ' px, numeral >= ' + num + ' px, hover transform none x4, no violet/navy/neon, reduced motion animates [' + calm.join(',') + '] (normal [' + normal.join(',') + ']); ' + paper.join('; ')
})

// ---- H4 ----------------------------------------------------------------------------------------------------------------
await law('H4', 'progress persists per child across a reload; a damaged save is a fresh start with no page error', async () => {
  await fresh(1000, 657, { players: 2, active: 0 })
  for (const key of ['h1', 'h2', 'h3']) { await clearPaper(); await openCard(key); await build(key); await waitDone(); await sleep(200) }
  let p = await page.evaluate(() => BengkelView.tantangan.progress())
  need(p.fam.hitung.done === 3 && p.fam.hitung.L === 2, 'after 3 clean cards: done ' + p.fam.hitung.done + ' level ' + p.fam.hitung.L)
  await reload()
  const again = await page.evaluate(() => BengkelView.tantangan.progress())
  need(JSON.stringify(again) === JSON.stringify(p), 'progress changed over a reload')
  const keys = await page.evaluate(() => Object.keys(localStorage).filter(k => k.includes('bengkel-tantangan-v1')))
  need(keys.length === 1 && /qa-alpha/.test(keys[0]), 'storage keys ' + keys.join(','))
  await page.evaluate(() => localStorage.setItem('dunia-active-slot', '[1]')); await reload()
  const other = await page.evaluate(() => BengkelView.tantangan.progress())
  need(other.fam.hitung.done === 0 && other.fam.hitung.L === 1, 'the second child sees the first child\'s progress: ' + JSON.stringify(other.fam.hitung))
  await clearPaper(); await openCard('h1'); await build('h1'); await waitDone()
  await page.evaluate(() => localStorage.setItem('dunia-active-slot', '[0]')); await reload()
  const back = await page.evaluate(() => BengkelView.tantangan.progress())
  need(back.fam.hitung.done === 3 && back.fam.hitung.L === 2, 'child 1 lost progress: ' + JSON.stringify(back.fam.hitung))
  const both = await page.evaluate(() => Object.keys(localStorage).filter(k => k.includes('bengkel-tantangan-v1')))
  need(both.length === 2, 'two children, ' + both.length + ' keys')
  const before = errors.length
  for (const junk of ['{"v":1,"fam":', '{"v":7,"fam":{}}', 'null', '{"v":1,"fam":{"hitung":{"L":"x"}}}']) {
    await page.evaluate(junk => avatarScopedSet('bengkel-tantangan-v1', junk), junk); await reload()
    const fresh0 = await page.evaluate(() => BengkelView.tantangan.progress())
    need(fresh0.fam.hitung.L === 1 && fresh0.fam.hitung.done === 0 && fresh0.n === 0, 'damaged save ' + junk + ' gave ' + JSON.stringify(fresh0.fam.hitung))
    await press('#tantang'); await page.waitForFunction(() => BengkelView.tantangan.state().open)
  }
  need(errors.length === before, 'page errors on damaged saves: ' + errors.slice(before).join(' | '))
  return '3 clean cards -> level 2 (done 3), same after reload, second child fresh, first child intact, 2 keys; 4 damaged saves -> fresh start, 0 errors'
})

// ---- H6 ----------------------------------------------------------------------------------------------------------------
await law('H6', 'hints: none before the 2nd attempt, then 1, 2, 3 in order; a helped card never raises the level; skip is gentle', async () => {
  await fresh(1000, 657)
  await openCard('h5'); await press('#stamp')
  const log = []
  const hintNow = async () => (await T()).hint
  need(await hintNow() === 0, 'a hint is shown at the start')
  await pressRaw('#tk-check'); need(await hintNow() === 0, 'a hint after the 1st attempt: ' + await hintNow()); log.push('1st attempt: no hint ("' + await text('#notice') + '")')
  await pressRaw('#tk-check'); need(await hintNow() === 1, 'no hint 1 after the 2nd attempt'); need(await text('#tk-hint') === 'Ketuk Cap, lalu ketuk kertas.', 'hint 1 text "' + await text('#tk-hint') + '"')
  need(await page.$eval('#stamp', e => e.dataset.hint === '1'), 'the Cap tool is not lit by hint 1'); log.push('2nd: hint 1 + Cap lit')
  const small = await page.$eval('#tk-pic', e => e.getBoundingClientRect().width)
  await pressRaw('#tk-check'); const s3 = await T(); need(s3.hint === 2, 'no hint 2 after the 3rd attempt'); await sleep(250)
  const big = await page.$eval('#tk-pic', e => e.getBoundingClientRect().width); need(big > small + 8, 'the picture did not grow (' + small + ' -> ' + big + ')'); need((await T()).counting, 'the picture does not count on hint 2'); log.push('3rd: hint 2, picture ' + Math.round(small) + ' -> ' + Math.round(big) + ' px, counts')
  await pressRaw('#tk-check'); const s4 = await T(); need(s4.hint === 3 && s4.ghost && Number.isInteger(s4.ghost.x), 'no dashed cell on the 4th attempt: ' + JSON.stringify(s4)); log.push('4th: hint 3, dashed cell ' + s4.ghost.x + ',' + s4.ghost.y)
  for (let i = 0; i < 4; i++) await pressRaw('#tk-check')
  const s8 = await T(); need(s8.hint === 3, 'a 4th hint appeared (' + s8.hint + ')'); need(s8.attempts >= 8, 'attempts ' + s8.attempts)
  for (let i = 0; i < 5; i++) await tap(-2 + i, 2)
  await waitDone(); const done = await T(); need(done.outcome === 'dibantu', 'outcome ' + done.outcome); log.push('finished after hints: dibantu')
  // helped cards do not raise the level
  for (const key of ['h1', 'h2', 'h3']) { await clearPaper(); await openCard(key); await pressRaw('#tk-help'); await build(key); await waitDone() }
  const p = await page.evaluate(() => BengkelView.tantangan.progress())
  need(p.fam.hitung.L === 1 && p.fam.hitung.done === 4, 'helped cards: level ' + p.fam.hitung.L + ' done ' + p.fam.hitung.done); log.push('4 helped cards: level stays 1')
  // idle counts as an attempt
  await clearPaper(); await openCard('h6'); await page.evaluate(() => BengkelView.tantangan.idle(400)); await press('#stamp'); await tap(0, 2)
  await sleep(1100); need((await T()).attempts >= 1, 'an idle pause did not count as an attempt'); log.push('idle pause = attempt')
  // skip
  const k0 = (await T()).key; await pressRaw('#tk-skip'); await sleep(200)
  const sk = await T(); need(sk.open && sk.phase === 'open' && sk.key !== k0, 'skip did not offer another card'); need(!/salah|gagal/i.test(await text('#notice')), 'harsh skip text'); log.push('skip: next card, notice "' + await text('#notice') + '"')
  return log.join('; ')
})

// ---- H9 ----------------------------------------------------------------------------------------------------------------
await law('H9', 'the old way in works: #tantang, BengkelView.challenge(), pressing it again moves on', async () => {
  await fresh(1000, 657)
  need(await page.evaluate(() => typeof BengkelView.challenge === 'function'), 'BengkelView.challenge missing')
  need(await page.$('#tantang') !== null, '#tantang missing')
  need(await page.evaluate(() => BengkelView.challenge()) === '', 'a challenge before any press')
  await press('#tantang'); await sleep(250)
  const a = await page.evaluate(() => BengkelView.challenge()); need(/^Buat \d+ balok\.$/.test(a) || /^(Buat|Gabung) /.test(a), 'first card "' + a + '"')
  need(await page.$eval('#tantang', e => e.getAttribute('aria-pressed')) === 'true', '#tantang not pressed')
  await press('#tantang'); await sleep(250)
  const b = await page.evaluate(() => BengkelView.challenge()); need(b && b !== a, 'pressing again kept "' + a + '"')
  return 'first card "' + a + '", second "' + b + '"; #tantang and BengkelView.challenge() present'
})

// ---- H10 ---------------------------------------------------------------------------------------------------------------
await law('H10', 'the answer reaches LearningLog (domain bengkel, Indonesian label) and the Math score does not move', async () => {
  await fresh(1000, 657)
  await page.evaluate(() => DuniaEmit('answer', { domain: 'matematika', skill: 'tambah-standard', item: '2+2', ok: true, tries: 1, ms: 900 }))
  await page.waitForFunction(() => window.LearningLog && window.DuniaMastery, { timeout: 8000 }); await sleep(300)
  const before = await page.evaluate(() => DuniaMastery.scores())
  need(typeof before.matematika === 'number', 'no Math score to compare: ' + JSON.stringify(before))
  await openCard('h3'); await build('h3'); await waitDone(); await sleep(400)
  const after = await page.evaluate(() => DuniaMastery.scores())
  need(after.matematika === before.matematika, 'the Math score moved ' + before.matematika + ' -> ' + after.matematika)
  const rec = await page.evaluate(() => LearningLog.recent(3).filter(r => r.domain === 'bengkel'))
  need(rec.length === 1 && rec[0].skill === 'hitung-1' && rec[0].item === 'h3' && rec[0].ok === true && rec[0].hintsUsed === 0, 'log rows ' + JSON.stringify(rec))
  const labels = await page.evaluate(() => ['hitung-1', 'balok-persegi-2', 'balok-panjang-2', 'balok-baris-1', 'gabung-2'].map(s => LearningLog.label(s, 'bengkel')))
  need(labels.every(l => l && l !== 'Lainnya' && l !== 'bengkel'), 'labels ' + labels.join(' | '))
  const dom = await page.evaluate(() => LearningLog.label('', 'bengkel')); need(dom === 'Bengkel Balok', 'domain label "' + dom + '"')
  return 'log row ' + JSON.stringify({ skill: rec[0].skill, item: rec[0].item, ok: rec[0].ok }) + ', labels ' + labels.join(' / ') + ', Math score ' + before.matematika + ' unchanged, Mastery has bengkel ' + (typeof after.bengkel === 'number')
})

// ---- H11 ---------------------------------------------------------------------------------------------------------------
await law('H11', '0 page errors and 0 failed requests over every path above', async () => {
  need(!errors.length, errors.length + ' errors: ' + errors.slice(0, 3).join(' | '))
  return '0 page errors, 0 responses >= 400'
})

await browser.close()
if (server) server.close()
const failed = results.filter(r => !r[1]).map(r => r[0])
console.log(failed.length ? 'FAIL: ' + failed.join(', ') : 'OK: ' + results.length + ' laws (screenshots in ' + shots + ')')
process.exit(failed.length ? 1 : 0)
