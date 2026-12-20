// PRD-88 gate (Bengkel Balok). Phase 88-0 laws (section 17): N27 limbs touch the body on any shape, N28 more varied
// faces, N29 every choice in a pop-up instead of stepping the shelf left and right. Real touch taps.
// Every law runs even when an earlier one fails.
//   TMPDIR=$HOME/.cache/qa-tmp flock -w 900 /tmp/claude-1000/kereta-browser.lock timeout 600 \
//     env QA_BASE=http://127.0.0.1:<port> [QA_SHOTS=<dir>] node tools/qa-prd88-bengkel-material.mjs
import { createHash } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import fs from 'node:fs'
const ROOT88 = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')

let puppeteer
try { puppeteer = (await import('puppeteer')).default } catch { puppeteer = (await import('/home/baguspermana7/rz-work/node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js')).default }

const base = process.env.QA_BASE || 'http://127.0.0.1:8321'
const shots = process.env.QA_SHOTS || path.join(os.tmpdir(), 'qa-prd88')
await mkdir(shots, { recursive: true })
const url = base + '/games/bengkel-balok.html'
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage()
const errors = []
page.on('pageerror', error => errors.push('pageerror ' + error.message))
page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()) })

const results = []
async function law(id, title, run) {
  if (process.env.QA_ONLY && !process.env.QA_ONLY.split(',').includes(id)) return
  try {
    const evidence = await run()
    results.push([id, true])
    console.log('PASS ' + id + ' - ' + title + ': ' + evidence)
  } catch (error) {
    results.push([id, false])
    console.log('FAIL ' + id + ' - ' + title + ': ' + String(error.message).split('\n')[0])
  }
}
const need = (condition, message) => { if (!condition) throw new Error(message) }
const hash = text => createHash('sha1').update(text).digest('hex').slice(0, 10)

async function fresh(w = 1000, h = 657) {
  await page.setViewport({ width: w, height: h, hasTouch: true })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await page.goto(url)
  await page.evaluate(() => {
    localStorage.clear()
    localStorage.setItem('dunia-players', JSON.stringify([{ animal: 'qa-alpha' }]))
    localStorage.setItem('dunia-active-slot', '[0]')
    localStorage.setItem('dunia-emosi-sound', 'off')
  })
  await page.goto(url)
  await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
  await sleep(200)
}
const S = () => page.evaluate(() => JSON.parse(render_game_to_text()))
async function tap(cx, cy) {
  const r = await page.$eval('#world', element => element.getBoundingClientRect().toJSON()), { camera } = await S()
  await page.touchscreen.tap(r.left + camera.x + (cx + .5) * camera.zoom, r.top + camera.y + (cy + .5) * camera.zoom); await sleep(70)
}
async function press(selector) {
  if (/^#(belah|angka|musik|tantang)$/.test(selector) && !(await page.$eval('#main-dialog', d => d.open))) { await pressRaw('#main-menu'); await page.waitForFunction(() => document.getElementById('main-dialog').open); await sleep(150) }
  return pressRaw(selector)
}
async function pressRaw(selector) {
  const box = await page.$eval(selector, element => { const r = element.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })
  await page.touchscreen.tap(box.x, box.y); await sleep(120)
}
const open = id => page.$eval('#' + id, element => element.open)

// N27: a point is on the body when it lies inside or on the edge of one of the body's cells (0.1 cell slack)
const off = (point, cells) => Math.min(...cells.map(([cx, cy]) => Math.hypot(Math.max(cx - point[0], 0, point[0] - cx - 1), Math.max(cy - point[1], 0, point[1] - cy - 1))))
const SHAPES = {
  L: { cells: [[-1, 2], [0, 2], [1, 2], [-1, 1], [-1, 0]], face: [-1, 0] },
  T: { cells: [[-1, 0], [0, 0], [1, 0], [0, 1], [0, 2]], face: [0, 0] },
  tangga: { cells: [[-1, 2], [0, 2], [1, 2], [0, 1], [1, 1], [1, 0]], face: [1, 0] }
}
await law('N27', 'arms and legs join the body on L, T and stair shapes', async () => {
  const out = []
  for (const [name, shape] of Object.entries(SHAPES)) {
    await fresh()
    await press('#stamp')
    for (const [x, y] of shape.cells) await tap(x, y)
    await press('#wajah')
    await page.waitForFunction(() => document.getElementById('face-dialog').open); await sleep(250)
    await page.$eval('#face-presets button[aria-label="Wajah riang"]', element => element.click())
    await page.waitForFunction(() => !document.getElementById('face-dialog').open); await sleep(150)
    await tap(...shape.face); await sleep(250)
    need(await page.evaluate(() => !!globalThis.BengkelView?.limbs), 'no BengkelView.limbs seam')
    const [body] = await page.evaluate(() => BengkelView.limbs())
    need(body, name + ': no living character')
    const bottom = body.cells.filter(cell => cell[1] === Math.max(...body.cells.map(c => c[1])))
    const worst = Math.max(...body.shoulders.map(p => off(p, body.cells)), ...body.feet.map(p => off(p, bottom)))
    out.push(name + ' ' + worst.toFixed(2))
    if (process.env.QA_SHOTS) await page.screenshot({ path: path.join(shots, 'n27-' + name + '.png') })
    need(worst <= .1, name + ': a limb joins ' + worst.toFixed(2) + ' cells away from the body (shoulders ' + JSON.stringify(body.shoulders) + ')')
  }
  return 'largest gap per shape: ' + out.join(', ')
})

await law('N28', 'faces: 72 named presets that all look different, every new part offered, every option looks different', async () => {
  await fresh()
  await press('#wajah')
  await page.waitForFunction(() => document.getElementById('face-dialog').open); await sleep(250)
  // owner 2026-12-19: 25 numbers at a time; collect version A across its ranges
  const presets = []
  for (let i = 0; i < 4; i++) {
    if (await page.$eval('#face-range button:nth-child(' + (i + 1) + ')', b => b.disabled)) continue
    await page.$eval('#face-range button:nth-child(' + (i + 1) + ')', b => b.click()); await sleep(120)
    presets.push(...await page.$$eval('#face-presets button', buttons => buttons.map(button => ({ name: button.textContent, png: button.querySelector('canvas').toDataURL() }))))
  }
  await page.$eval('#face-range button', b => b.click()); await sleep(120)
  const legacy = hash(presets.slice(0, 24).map(p => p.png).join(''))
  await page.$eval('#face-tab-mix', element => element.click()); await sleep(150)
  const rows = await page.$$eval('.mix-choices', rows => rows.map(row => ({ id: row.id, n: row.children.length, png: [...row.querySelectorAll('canvas')].map(c => c.toDataURL()), labels: [...row.children].map(b => b.getAttribute('aria-label')) })))
  const want = { 'mix-eyes': 18, 'mix-mouths': 17, 'mix-brows': 7, 'mix-toppers': 29, 'mix-cheeks': 10 }   // 17.2 + 18.7 + 18.8
  if (process.env.QA_SHOTS) { await page.screenshot({ path: path.join(shots, 'n28-racik.png') }); await page.$eval('#face-tab-presets', e => e.click()); await sleep(150); await page.screenshot({ path: path.join(shots, 'n28-presets.png') }) }
  need(presets.length === 72, presets.length + ' presets (need 72)')
  need(new Set(presets.map(p => p.name)).size === 72, 'preset names repeat')
  need(new Set(presets.map(p => p.png)).size === 72, (72 - new Set(presets.map(p => p.png)).size) + ' presets draw the same picture')   // 18.8
  for (const [id, n] of Object.entries(want)) {
    const row = rows.find(r => r.id === id)
    need(row && row.n === n, id + ': ' + (row ? row.n : 0) + ' options (need ' + n + ')')
    need(new Set(row.png).size === n, id + ': ' + (n - new Set(row.png).size) + ' options draw the same picture')
    need(new Set(row.labels).size === n, id + ': labels repeat')
  }
  return '72 presets (72 pictures), options ' + Object.entries(want).map(([k, n]) => k.slice(4) + ' ' + n).join(', ') + ' all distinct; first 24 presets picture hash ' + legacy + ' (must equal v65.99d)'
})

await law('N29', 'stamp and pattern choices in a pop-up, no left-right arrows, targets >= 48 px', async () => {
  const sizes = [[390, 844], [844, 390], [800, 1280], [1280, 800], [1000, 657]], notes = []
  for (const [w, h] of sizes) {
    await fresh(w, h)
    need(!(await page.$('#prev')) && !(await page.$('#next')), w + 'x' + h + ': the shelf still has prev/next arrows')
    need(await page.$('#shelf-all'), w + 'x' + h + ': no "Semua" button')
    const allBox = await page.$eval('#shelf-all', e => e.getBoundingClientRect().toJSON())
    need(allBox.width >= 48 && allBox.height >= 48, w + 'x' + h + ': Semua is ' + Math.round(allBox.width) + 'x' + Math.round(allBox.height))
    await press('#shelf-all'); await sleep(150)
    need(await open('pick-dialog'), w + 'x' + h + ': Semua did not open the picker')
    const grid = await page.$eval('#pick-dialog', dialog => {
      const items = [...dialog.querySelectorAll('#pick-items button')], d = dialog.getBoundingClientRect()
      return { n: items.length, small: items.filter(b => { const r = b.getBoundingClientRect(); return r.width < 48 || r.height < 48 }).length,
        outside: items.filter(b => { const r = b.getBoundingClientRect(); return r.left < d.left - 1 || r.right > d.right + 1 }).length,
        sideways: dialog.scrollWidth > dialog.clientWidth + 1 }
    })
    const catalogue = await page.evaluate(() => fetch('assets/bengkel-balok/manifest.json').then(r => r.json()).then(m => m.length))
    need(grid.n === catalogue, w + 'x' + h + ': picker shows ' + grid.n + ' of ' + catalogue + ' stamps')
    need(!grid.small && !grid.outside && !grid.sideways, w + 'x' + h + ': ' + grid.small + ' small, ' + grid.outside + ' outside, sideways scroll ' + grid.sideways)
    if (process.env.QA_SHOTS && w !== 1000) await page.screenshot({ path: path.join(shots, 'n29-pick-' + w + 'x' + h + '.png') })
    const key = await page.$eval('#pick-items button:nth-child(7)', b => b.dataset.key)
    await press('#pick-items button:nth-child(7)'); await sleep(200)
    need(!(await open('pick-dialog')), w + 'x' + h + ': tapping a stamp left the picker open')
    need((await S()).active === key, w + 'x' + h + ': picked ' + key + ', active ' + (await S()).active)
    await press('#shelf-all'); await sleep(150)
    await page.keyboard.press('Escape'); await sleep(150)
    need(!(await open('pick-dialog')), w + 'x' + h + ': Escape did not close the picker')
    await page.$eval('#corak', e => e.scrollIntoView({ block: 'center' })).catch(() => {})
    const corakVisible = await page.$eval('#corak', e => e.getBoundingClientRect().width > 0)
    if (corakVisible) {
      await press('#corak'); await sleep(150)
      need(await open('corak-dialog'), w + 'x' + h + ': Corak did not open its picker')
      const patterns = await page.$$eval('#corak-items button', bs => bs.map(b => ({ p: b.dataset.pattern, png: b.querySelector('canvas').toDataURL(), small: b.getBoundingClientRect().width < 48 || b.getBoundingClientRect().height < 48 })))
      need(patterns.length === 5 && new Set(patterns.map(p => p.png)).size === 5 && !patterns.some(p => p.small), w + 'x' + h + ': ' + patterns.length + ' patterns, ' + new Set(patterns.map(p => p.png)).size + ' distinct pictures')
      if (process.env.QA_SHOTS && w === 390) await page.screenshot({ path: path.join(shots, 'n29-corak-390.png') })
      await press('#corak-items button[data-pattern="garis"]'); await sleep(150)
      need(!(await open('corak-dialog')) && (await S()).pattern === 'garis', w + 'x' + h + ': picking garis gave ' + (await S()).pattern)
    } else notes.push(w + 'x' + h + ' Corak inside closed Atur halus')
    notes.push(w + 'x' + h + ' ' + grid.n + ' stamps')
  }
  return notes.join('; ')
})

await law('N30', 'a + pot opens 7 more colours (white, black, bright purple ...), a picked one paints and survives a reload', async () => {
  await fresh(390, 844)
  need(await page.$('#pots #pot-more'), 'no + pot')
  const box = await page.$eval('#pot-more', e => e.getBoundingClientRect().toJSON())
  need(box.width >= 48 && box.height >= 48, '+ pot is ' + Math.round(box.width) + 'x' + Math.round(box.height))
  await press('#pot-more'); await sleep(150)
  need(await open('paint-dialog'), '+ did not open the colour picker')
  const names = await page.$$eval('#paint-items button', bs => bs.map(b => b.getAttribute('aria-label')))
  for (const want of ['Warna putih', 'Warna hitam', 'Warna ungu terang']) need(names.includes(want), 'missing ' + want + ' in ' + names.join(', '))
  need(names.length >= 5 && names.length <= 7, names.length + ' extra colours (owner: 5-7)')
  await press('#paint-items button[aria-label="Warna putih"]'); await sleep(150)
  need(!(await open('paint-dialog')), 'picking a colour left the picker open')
  await press('#stamp'); await tap(0, 2); await sleep(150)
  const placed = (await S()).stamps.at(-1)
  await page.reload(); await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active); await sleep(200)
  const kept = (await S()).stamps.at(-1)
  need(kept && kept.hue === placed.hue && kept.brightness === placed.brightness, 'after a reload the white block is ' + JSON.stringify(kept && [kept.hue, kept.brightness]))
  const px = await page.evaluate(() => { const c = document.getElementById('world'), s = JSON.parse(render_game_to_text()), d = devicePixelRatio || 1, g = c.getContext('2d').getImageData(Math.round((s.camera.x + .5 * s.camera.zoom) * d), Math.round((s.camera.y + 2.5 * s.camera.zoom) * d), 1, 1).data; return [g[0], g[1], g[2]] })
  need(Math.min(...px) >= 225 && Math.max(...px) - Math.min(...px) <= 12, 'white block pixel ' + px.join(','))
  return names.length + ' extra colours; white block hue ' + kept.hue + ' brightness ' + kept.brightness + ' kept after reload, pixel ' + px.join(',')
})

// ---- PRD-88 section 18 (phases 88-1 to 88-5)
await law('N31', 'no face sheet: the Bengkel asset folders hold no picture at all, faces stay vector code (the numbered sheet was declined 2026-12-14)', async () => {
  const exts = /\.(png|jpe?g|webp|gif|avif|svg)$/i, found = []
  for (const dir of ['games/assets/bengkel-balok', 'assets/bengkel-balok']) {
    const full = path.join(ROOT88, dir)
    if (fs.existsSync(full)) for (const f of fs.readdirSync(full, { recursive: true })) if (exts.test(String(f))) found.push(dir + '/' + f)
  }
  need(!found.length, 'pictures in the Bengkel asset folders: ' + found.slice(0, 5).join(', '))
  return '0 pictures in games/assets/bengkel-balok and assets/bengkel-balok'
})

const view = () => page.evaluate(() => globalThis.BengkelView)
const lum = rgb => (Math.max(...rgb) + Math.min(...rgb)) / 2 / 255 * 100
async function px(x, y) {   // canvas pixel at a css point of the world canvas
  return page.evaluate((x, y) => { const c = document.getElementById('world'), d = devicePixelRatio || 1; return [...c.getContext('2d').getImageData(Math.round(x * d), Math.round(y * d), 1, 1).data].slice(0, 3) }, x, y)
}
async function cells(list) { for (const [x, y] of list) await tap(x, y) }
async function giveFace(x, y) {
  await press('#wajah')
  await page.waitForFunction(() => document.getElementById('face-dialog').open); await sleep(250)
  await page.$eval('#face-presets button[aria-label="Wajah riang"]', element => element.click())
  await page.waitForFunction(() => !document.getElementById('face-dialog').open); await sleep(150)
  await tap(x, y); await sleep(150)
}
const noticeText = () => page.$eval('#notice', e => e.textContent)

await law('N32', 'bevel, seams and floor shadow: seam differs >= 12 L from the cell centre, top face >= 8 L lighter than the bottom face, a shadow under a grounded column and none under a floating block', async () => {
  await fresh()
  await press('#grid')   // grid lines off: the samples read the blocks only
  await press('#stamp'); await cells([[0, 2], [1, 2], [3, -1]]); await sleep(300)
  const { camera } = await S(), z = camera.zoom, bev = Math.max(1.5, z * .13), gy = camera.y + 3 * z
  const seam = lum(await px(camera.x + z, camera.y + 2.5 * z)), centre = lum(await px(camera.x + .5 * z, camera.y + 2.5 * z))
  const top = lum(await px(camera.x + .5 * z, camera.y + 2 * z + bev * .85)), bottom = lum(await px(camera.x + .5 * z, camera.y + 3 * z - bev * .5))
  const under = lum(await px(camera.x + .5 * z, gy + z * .22)), bare = lum(await px(camera.x - 3.5 * z, gy + z * .22)), floatCol = lum(await px(camera.x + 3.5 * z, gy + z * .22))
  if (process.env.QA_SHOTS) await page.screenshot({ path: path.join(shots, 'n32-bevel.png') })
  need(Math.abs(seam - centre) >= 12, 'seam L ' + seam.toFixed(1) + ' vs centre ' + centre.toFixed(1))
  need(top - bottom >= 8, 'top face L ' + top.toFixed(1) + ' vs bottom face ' + bottom.toFixed(1))
  need(bare - under >= 3, 'no floor shadow: under the column L ' + under.toFixed(1) + ', bare floor ' + bare.toFixed(1))
  need(Math.abs(floatCol - bare) < 1.5, 'a floating block casts a shadow: ' + floatCol.toFixed(1) + ' vs bare ' + bare.toFixed(1))
  return 'seam ' + seam.toFixed(1) + ' / centre ' + centre.toFixed(1) + ' L; top ' + top.toFixed(1) + ' / bottom ' + bottom.toFixed(1) + ' L; floor under column ' + under.toFixed(1) + ', bare ' + bare.toFixed(1) + ', under floating block ' + floatCol.toFixed(1)
})

const row = (x0, x1, y) => Array.from({ length: x1 - x0 + 1 }, (_, i) => [x0 + i, y])
await law('N33', 'counting: a tap on a 13-cell character numbers 1..13 in order, then "13 kotak: 1 puluhan 3 satuan"; no block is added', async () => {
  await fresh()
  await press('#stamp'); await cells([...row(0, 6, 2), ...row(0, 5, 1)])
  await giveFace(0, 1)
  await press('#stamp')
  const before = (await S()).stamps.length
  await tap(3, 2)
  need(await page.waitForFunction(() => BengkelView.counting && BengkelView.counting(), { timeout: 2000 }).then(() => true, () => false), 'no counting started (seam BengkelView.counting)')
  const seen = []
  for (let i = 0; i < 40; i++) { const c = await page.evaluate(() => BengkelView.counting()); if (c && seen.at(-1) !== c.shown) seen.push(c.shown); if (c && c.said) break; await sleep(60) }
  await sleep(200)
  const after = (await S()).stamps.length, text = await noticeText()
  const ordered = seen.every((v, i) => !i || v > seen[i - 1]) && seen.at(-1) === 13
  need(ordered, 'numbers shown ' + seen.join(','))
  need(/13 kotak: 1 puluhan 3 satuan/.test(text), 'reading line "' + text + '"')
  need(after === before, 'a tap added ' + (after - before) + ' stamps')
  return 'numbers ' + seen[0] + '..' + seen.at(-1) + ' in ' + seen.length + ' steps; "' + text + '"; stamps ' + before + ' -> ' + after
})

await law('N34', 'magic shapes: 2x2 "Persegi 2 x 2 = 4" with <= 12 sparks, stair "Tangga 1 + 2 + 3 = 6", 2x3 "Persegi panjang 2 x 3 = 6", the same shape not twice in a row', async () => {
  const out = []
  for (const [name, list, want] of [
    ['square', [[0, 2], [1, 2], [0, 1], [1, 1]], 'Persegi 2 x 2 = 4'],
    ['stair', [[0, 2], [1, 2], [2, 2], [1, 1], [2, 1], [2, 0]], 'Tangga 1 + 2 + 3 = 6'],
    ['rect', [[0, 2], [1, 2], [2, 2], [0, 1], [1, 1], [2, 1]], 'Persegi panjang 2 x 3 = 6']]) {
    await fresh()
    await press('#stamp'); await cells(list); await sleep(120)
    const sh = await page.evaluate(() => BengkelView.shape ? BengkelView.shape() : null)
    need(sh && sh.last === want, name + ': label "' + (sh && sh.last) + '" (want "' + want + '")')
    need(sh.sparks >= 8 && sh.sparks <= 12, name + ': ' + sh.sparks + ' sparks')
    out.push(want + ' (' + sh.sparks + ' sparks)')
    if (name === 'square') {
      await sleep(1700)
      await press('#erase'); await tap(1, 1); await press('#stamp'); await tap(1, 1); await sleep(120)
      const again = await page.evaluate(() => BengkelView.shape())
      need(!again.label, 'the same square was celebrated again: "' + again.label + '"')
      out.push('rebuilt square not celebrated again')
    }
  }
  return out.join('; ')
})

async function dragCells(from, to) {
  const r = await page.$eval('#world', element => element.getBoundingClientRect().toJSON()), { camera } = await S(), z = camera.zoom
  const at = ([x, y]) => [r.left + camera.x + (x + .5) * z, r.top + camera.y + (y + .5) * z], [ax, ay] = at(from), [bx, by] = at(to)
  await page.touchscreen.touchStart(ax, ay)
  for (let i = 1; i <= 10; i++) { await page.touchscreen.touchMove(ax + (bx - ax) * i / 10, ay + (by - ay) * i / 10); await sleep(16) }
  await page.touchscreen.touchEnd(); await sleep(300)
}
await law('N35', 'join and split: character 5 dropped against character 3 -> one character, one face, "5 + 3 = 8"; Belah -> two characters 4 and 4, each with a face, "8 = 4 + 4"; one undo restores each step exactly', async () => {
  await fresh()
  await press('#stamp'); await cells([...row(-6, -2, 2), ...row(1, 3, 2)])
  await giveFace(-6, 2); await giveFace(1, 2)
  const start = JSON.stringify((await S()).stamps)
  await press('#menara'); await dragCells([-4, 2], [-2, 2])
  const joined = await S(), faces = joined.stamps.filter(s => /^face/.test(s.vector)).length, bodies = await page.evaluate(() => BengkelView.limbs())
  const label = (await page.evaluate(() => BengkelView.shape())).last, text = await noticeText()
  need(bodies.length === 1 && bodies[0].cells.length === 8, 'after the drop ' + bodies.length + ' characters of ' + bodies.map(b => b.cells.length).join('/'))
  need(faces === 1, faces + ' faces after the join')
  need(/5 \+ 3 = 8/.test(text), 'reading line "' + text + '"')
  await press('#undo'); await sleep(150)
  need(JSON.stringify((await S()).stamps) === start, 'undo after the join does not restore the two characters')
  await press('#menara'); await dragCells([-4, 2], [-2, 2])
  const merged = JSON.stringify((await S()).stamps)
  await press('#belah'); await tap(0, 2); await sleep(200)
  const split = await page.evaluate(() => BengkelView.limbs()), st = await S(), stext = await noticeText()
  need(split.length === 2 && split.every(b => b.cells.length === 4), 'after Belah ' + split.length + ' characters of ' + split.map(b => b.cells.length).join('/'))
  need(st.stamps.filter(s => /^face/.test(s.vector)).length === 2, 'faces after Belah ' + st.stamps.filter(s => /^face/.test(s.vector)).length)
  need(/8 = 4 \+ 4/.test(stext), 'reading line "' + stext + '"')
  await press('#undo'); await sleep(150)
  need(JSON.stringify((await S()).stamps) === merged, 'undo after Belah does not restore the joined character')
  return 'join: 1 character of 8, 1 face, "' + text + '"; split: 2 x 4 cells, 2 faces, "' + stext + '"; undo exact both times (label ' + label + ')'
})

// v66.13, owner screenshot "BUG PARAH ... BELAH TOKOHNYA TIDAK BISA": towers built from blocks without a face answered
// every tap with "Ketuk tokoh yang mau dibelah" and stayed whole.
await law('N35b', 'Belah cuts a tower with no face: tower 3 -> "3 = 1 + 2", square 2 x 2 -> "4 = 2 + 2", each half a character with a face; a tap on empty cells says so and changes nothing', async () => {
  await fresh()
  await press('#stamp'); await cells([[-2, 0], [-2, 1], [-2, 2], [1, 1], [2, 1], [1, 2], [2, 2]])
  const groups = () => page.evaluate(() => BengkelView.limbs().map(b => b.cells.length).sort((a, b) => a - b).join('/'))
  await press('#belah'); await tap(-2, 1); await sleep(200)
  const t1 = await noticeText(), g1 = await groups()
  need(/3 = 1 \+ 2/.test(t1), 'tower 3: reading line "' + t1 + '"')
  need(g1 === '1/2', 'tower 3: characters ' + g1)
  await tap(1, 1); await sleep(200)
  const t2 = await noticeText(), g2 = await groups()
  need(/4 = 2 \+ 2/.test(t2), 'square: reading line "' + t2 + '"')
  need(g2 === '1/2/2/2', 'square: characters ' + g2)
  const before = JSON.stringify((await S()).stamps)
  await tap(6, -3); await sleep(150)
  const t3 = await noticeText()
  need(/kosong/.test(t3), 'a tap on empty cells reads "' + t3 + '"')
  need(JSON.stringify((await S()).stamps) === before, 'a tap on empty cells changed the stamps')
  if (process.env.QA_SHOTS) await page.screenshot({ path: path.join(shots, 'n35b-belah.png') })
  return '"' + t1 + '" -> ' + g1 + '; "' + t2 + '" -> ' + g2 + '; empty: "' + t3 + '"'
})

// v66.13: the owner's row (towers one cell apart). The left half of the square always moved one cell back and stuck to
// the tower beside it: "4 = 2 + 2" on the line, but the board showed 1/2/5.
await law('N35c', 'Belah next to a neighbour: the square one cell from tower 3 splits into 2 + 2 and neither half joins the tower (characters 2/2/2/3), no cell holds two blocks', async () => {
  await fresh()
  await press('#stamp'); await cells([[-4, 1], [-4, 2], [-2, 0], [-2, 1], [-2, 2], [0, 1], [1, 1], [0, 2], [1, 2]])
  await press('#belah'); await tap(0, 1); await sleep(200)
  const text = await noticeText()
  const blocks = (await S()).stamps.filter(s => s.vector === 'block').flatMap(s => s.cells.map(([dx, dy]) => (s.x + dx) + ',' + (s.y + dy)))
  const left = new Set(blocks), sizes = []   // connected groups of blocks, faces or not (BengkelView.limbs() lists faced ones only)
  for (const start of blocks) {
    if (!left.delete(start)) continue
    const queue = [start]
    for (const key of queue) { const [x, y] = key.split(',').map(Number); for (const n of [(x + 1) + ',' + y, (x - 1) + ',' + y, x + ',' + (y + 1), x + ',' + (y - 1)]) if (left.delete(n)) queue.push(n) }
    sizes.push(queue.length)
  }
  const g = sizes.sort((a, b) => a - b).join('/')
  need(/4 = 2 \+ 2/.test(text), 'reading line "' + text + '"')
  need(g === '2/2/2/3', 'characters ' + g + ' (want 2/2/2/3)')
  need(blocks.length === new Set(blocks).size, (blocks.length - new Set(blocks).size) + ' cells hold two blocks')
  if (process.env.QA_SHOTS) await page.screenshot({ path: path.join(shots, 'n35c-belah-row.png') })
  return '"' + text + '" -> ' + g + ', ' + blocks.length + ' blocks on ' + new Set(blocks).size + ' cells'
})

// v66.14, owner 2026-12-19: "Kasih button utk trigger ada angka bisa ditaruh di atas baloknya. Bisa ditaruh dimana aja."
await law('N39', 'Angka: a tap on a tower puts its number above it, the number follows the tower (more blocks, Belah); a tap on empty paper puts a free number set by - and +; a drag moves it anywhere; undo and a reload keep it; handle >= 48 px', async () => {
  await fresh()
  const tags = async () => (await S()).nums
  await press('#stamp'); await cells([[0, 0], [0, 1], [0, 2]])
  await press('#angka')
  need(await page.$eval('#angka', e => e.getAttribute('aria-pressed')) === 'true', 'Angka is not the pressed tool')
  await tap(0, 1); await sleep(250)
  let t = await tags()
  const { camera } = await S(), towerTop = camera.y + 0 * camera.zoom
  need(t.length === 1 && t[0].n === 3 && t[0].live && t[0].y < towerTop, 'tower 3: tags ' + JSON.stringify(t) + ' (tower top at ' + Math.round(towerTop) + ' px)')
  await press('#stamp'); await tap(0, -1); await sleep(150)
  t = await tags()
  need(t.length === 1 && t[0].n === 4, 'after a 4th block: ' + JSON.stringify(t))
  await press('#angka'); await tap(5, -2); await sleep(250)
  const sizes = await page.$$eval('#num-handle button', bs => bs.map(b => { const r = b.getBoundingClientRect(); return Math.floor(Math.min(r.width, r.height)) }))
  need(!(await page.$eval('#num-handle', e => e.hidden)) && Math.min(...sizes) >= 48, 'handle after a free tag: hidden or buttons ' + sizes)
  const trail = [JSON.stringify(await tags())]
  for (let i = 0; i < 2; i++) { await pressRaw('#num-more'); await sleep(150); trail.push(JSON.stringify(await tags())) }
  t = await tags()
  const free = t.find(q => !q.live)
  need(free && free.n === 3, 'free tag after + + : ' + trail.join(' -> '))
  await dragCells([5, -2], [3, 1]); await sleep(200)
  const moved = (await S()).stamps.find(st => st.vector === 'num' && st.n === 3 && st.x === 3 && st.y === 1)
  need(moved, 'the dragged tag is not on (3, 1): ' + JSON.stringify((await S()).stamps.filter(st => st.vector === 'num')))
  await press('#belah'); await tap(0, 1); await sleep(250)
  t = await tags()
  need(t.some(q => q.live && q.n === 2) && t.length === 2, 'after Belah 4: ' + JSON.stringify(t))
  await press('#undo'); await sleep(150)
  t = await tags()
  need(t.some(q => q.live && q.n === 4), 'undo after Belah: ' + JSON.stringify(t))
  await page.reload(); await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active); await sleep(300)
  t = await tags()
  need(t.length === 2 && t.some(q => q.live && q.n === 4) && t.some(q => !q.live && q.n === 3), 'after a reload: ' + JSON.stringify(t))
  if (process.env.QA_SHOTS) { await press('#angka'); await tap(3, 1); await sleep(300); await page.screenshot({ path: path.join(shots, 'n39-angka.png') }) }
  return 'tower 3 -> 3 above it, 4th block -> 4, free tag 1 -> 3 with + +, dragged to (3, 1), Belah -> 2, undo -> 4, reload keeps both; handle buttons ' + sizes.join('/') + ' px'
})

await law('N39b', 'Angka and Wajah handles sit by their own tag or face on the page (centre within 3 px, gap <= 24 px), and the Angka handle never covers another tag', async () => {
  await fresh()
  const look = sel => page.evaluate(sel => {   // page px: the handle box, the paper box, and the tags moved onto the page
    const h = document.getElementById(sel).getBoundingClientRect(), w = document.getElementById('world').getBoundingClientRect()
    return { hidden: document.getElementById(sel).hidden, l: h.left, t: h.top, r: h.right, b: h.bottom, nums: JSON.parse(render_game_to_text()).nums.map(q => ({ ...q, x: q.x + w.left, y: q.y + w.top })), wl: w.left, wt: w.top }
  }, sel)
  await press('#angka'); await tap(5, 0); await sleep(200); await tap(5, 1); await sleep(250)   // the lower tag is selected last: a handle above it would sit on the upper one
  const n = await look('num-handle')
  need(!n.hidden && n.nums.length === 2, 'handle hidden or tags ' + JSON.stringify(n.nums))
  const covered = n.nums.filter(q => q.x > n.l - 12 && q.x < n.r + 12 && q.y > n.t - 12 && q.y < n.b + 12)
  need(covered.length === 0, 'num handle ' + [n.l, n.t, n.r, n.b].map(Math.round) + ' covers tag(s) ' + JSON.stringify(covered))
  const own = n.nums.reduce((m, q) => q.y > m.y ? q : m)   // the lower tag is the selected one
  const ncx = (n.l + n.r) / 2, ncy = (n.t + n.b) / 2
  const side = Math.abs(ncx - own.x) <= 3 ? Math.min(Math.abs(n.b - (own.y - 14)), Math.abs(n.t - (own.y + 14))) : Math.abs(ncy - own.y) <= 3 ? Math.min(Math.abs(n.r - (own.x - 20)), Math.abs(n.l - (own.x + 20))) : 1e9
  need(side <= 24, 'num handle ' + [n.l, n.t, n.r, n.b].map(Math.round) + ' is not by its tag at ' + Math.round(own.x) + ',' + Math.round(own.y))
  if (process.env.QA_SHOTS) await page.screenshot({ path: path.join(shots, 'n39b-angka-handle.png') })
  // Wajah: the size handle is centred over the face it sizes
  await press('#stamp'); await cells([[2, 2], [2, 3]]); await giveFace(2, 2); await tap(2, 2); await sleep(250)
  const f = await look('face-handle'), { camera } = await S()
  const fx = f.wl + camera.x + 2.5 * camera.zoom, fy = f.wt + camera.y + 2.5 * camera.zoom
  need(!f.hidden && Math.abs((f.l + f.r) / 2 - fx) <= 3 && (f.b <= fy || f.t >= fy), 'face handle ' + [f.l, f.t, f.r, f.b].map(Math.round) + ' vs face centre ' + Math.round(fx) + ',' + Math.round(fy))
  if (process.env.QA_SHOTS) await page.screenshot({ path: path.join(shots, 'n39b-wajah-handle.png') })
  return 'num handle centre ' + Math.round(ncx) + ',' + Math.round(ncy) + ' by its tag ' + Math.round(own.x) + ',' + Math.round(own.y) + ' (gap ' + Math.round(side) + ' px), covers 0 tags; face handle centre x ' + Math.round((f.l + f.r) / 2) + ' over face ' + Math.round(fx)
})

await law('N39c', 'Angka on phone and tablet (390x844, 844x390, 800x1280): tower tag and free tag placed, the handle stays on the paper, buttons >= 48 px, covers no tag, 0 page errors', async () => {
  const out = [], before = errors.length
  for (const [w, h] of [[390, 844], [844, 390], [800, 1280]]) {
    await fresh(w, h)
    await press('#stamp'); await cells([[1, 1], [1, 2], [1, 3]])
    await press('#angka'); await tap(1, 2); await sleep(250)
    await tap(2, 1); await sleep(250)   // a free tag right next to the tower's tag: the handle must miss both
    const r = await page.evaluate(() => {
      const hd = document.getElementById('num-handle'), b = hd.getBoundingClientRect(), p = document.getElementById('world').getBoundingClientRect()
      const nums = JSON.parse(render_game_to_text()).nums.map(q => ({ ...q, x: q.x + p.left, y: q.y + p.top }))
      const small = [...hd.querySelectorAll('button')].map(e => e.getBoundingClientRect()).filter(q => q.width < 47.5 || q.height < 47.5).length
      return { hidden: hd.hidden, l: b.left, t: b.top, r: b.right, b: b.bottom, p: [p.left, p.top, p.right, p.bottom], nums, small }
    })
    const size = w + 'x' + h
    need(!r.hidden && r.nums.length === 2 && r.nums.some(q => q.live && q.n === 3), size + ' tags ' + JSON.stringify(r.nums) + ' hidden ' + r.hidden)
    need(r.l >= r.p[0] - .5 && r.t >= r.p[1] - .5 && r.r <= r.p[2] + .5 && r.b <= r.p[3] + .5, size + ' handle ' + [r.l, r.t, r.r, r.b].map(Math.round) + ' off the paper ' + r.p.map(Math.round))
    need(r.small === 0, size + ' ' + r.small + ' handle buttons under 48 px')
    const covered = r.nums.filter(q => q.x > r.l && q.x < r.r && q.y > r.t && q.y < r.b)
    need(!covered.length, size + ' handle covers ' + JSON.stringify(covered))
    if (process.env.QA_SHOTS) await page.screenshot({ path: path.join(shots, 'n39c-angka-' + size + '.png') })
    out.push(size + ' handle ' + [r.l, r.t, r.r, r.b].map(Math.round).join(','))
  }
  need(errors.length === before, 'page errors: ' + errors.slice(before, before + 3).join(' | '))
  return out.join('; ') + '; 0 page errors'
})

await law('N36', 'even/odd and party: a double tap on a 7-cell character -> "Ganjil, sisa 1", stamps unchanged; Musik plays 8 beats with every character hopping; reduced motion: no hop', async () => {
  await fresh()
  await press('#stamp'); await cells(row(0, 6, 2)); await giveFace(0, 2)
  await press('#stamp')
  const before = JSON.stringify((await S()).stamps)
  await tap(3, 2); await tap(3, 2); await sleep(250)
  const pr = await page.evaluate(() => BengkelView.pairs && BengkelView.pairs()), text = await noticeText()
  need(pr && pr.n === 7, 'pairs view ' + JSON.stringify(pr))
  need(/Ganjil, sisa 1/.test(text), 'reading line "' + text + '"')
  need(JSON.stringify((await S()).stamps) === before, 'the double tap changed the stamps')
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }])
  await press('#musik'); await sleep(2700)
  const party = await page.evaluate(() => BengkelView.party())
  await press('#musik'); await sleep(100)
  need(party && party.beats >= 8 && party.hopped >= 1, 'party ' + JSON.stringify(party))
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await press('#musik'); await sleep(1000)
  const calmParty = await page.evaluate(() => BengkelView.party())
  await press('#musik')
  need(calmParty && calmParty.hopped === 0 && calmParty.beats >= 3, 'reduced motion party ' + JSON.stringify(calmParty))
  return '"' + text + '", stamps unchanged; party ' + party.beats + ' beats, ' + party.hopped + ' character hopped; reduced motion ' + calmParty.beats + ' beats, 0 hops'
})

await law('N37', 'button VFX: every rail button (and Main) press gets the shared sakuga press effect (dunia-sakuga, PRD-46) exactly once, no element per press; reduced motion: none', async () => {
  await fresh()
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }])
  await press('#centre')   // the shared effect makes its one overlay canvas on the first press
  await pressRaw('#main-menu'); await sleep(200); await page.evaluate(() => document.getElementById('main-dialog').close()); await sleep(200)   // and the page mute icon is drawn once on the first dialog
  const ids = ['stamp', 'pindah', 'menara', 'erase', 'dropper', 'pan', 'jatuh', 'zoom-in', 'zoom-out', 'centre', 'grid', 'night', 'main-menu']
  const n0 = await page.evaluate(() => document.getElementsByTagName('*').length), bad = [], grew = []
  for (const id of ids) {
    const a = await page.evaluate(() => DuniaSakuga.stats.press), e0 = await page.evaluate(() => document.getElementsByTagName('*').length)
    await press('#' + id)
    const b = await page.evaluate(() => DuniaSakuga.stats.press), e1 = await page.evaluate(() => document.getElementsByTagName('*').length)
    if (b - a !== 1) bad.push(id + ' ' + (b - a))
    if (e1 !== e0) grew.push(id + ' +' + (e1 - e0))
  }
  await page.evaluate(() => document.getElementById('main-dialog').close())
  const n1 = await page.evaluate(() => document.getElementsByTagName('*').length)
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  const c0 = await page.evaluate(() => DuniaSakuga.stats.squash + DuniaSakuga.stats.wedge)
  await press('#centre'); await press('#grid')
  const c1 = await page.evaluate(() => DuniaSakuga.stats.squash + DuniaSakuga.stats.wedge)
  need(!bad.length, 'presses without exactly one effect: ' + bad.join('; '))
  need(n1 === n0, 'elements ' + n0 + ' -> ' + n1 + ' (' + grew.join('; ') + ')')
  need(c1 === c0, 'reduced motion still draws ' + (c1 - c0) + ' effects')
  return ids.length + ' buttons, 1 press effect each, elements ' + n0 + ' -> ' + n1 + '; reduced motion 0 effects'
})

await law('N38', 'performance at CPU 4x: a 40-block scene with a living face idles <= 350 ms of main-thread work a second (N20), and counting it keeps every frame callback (JS) p95 <= 24 ms (a 30 fps frame at 4x leaves 9 ms for raster)', async () => {
  await fresh()
  await press('#stamp')
  for (let y = 2; y >= -2; y--) for (let x = -4; x <= 3; x++) await tap(x, y)
  await giveFace(-4, 2)
  await press('#stamp')
  const cdp = await page.target().createCDPSession()
  await cdp.send('Performance.enable'); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  try {
    await sleep(1200)
    const work = async ms => { const get = async () => (await cdp.send('Performance.getMetrics')).metrics.find(m => m.name === 'TaskDuration').value; const a = await get(); await sleep(ms); return (await get() - a) * 1000 / (ms / 1000) }
    const idle = [await work(3000), await work(3000), await work(3000)].sort((a, b) => a - b)[1]
    await page.evaluate(() => { const raf = window.requestAnimationFrame.bind(window); window.__cb = []; window.requestAnimationFrame = f => raf(t => { const a = performance.now(); f(t); window.__cb.push(performance.now() - a) }) })
    await tap(0, 0); await sleep(2500)
    const [p95, n] = await page.evaluate(() => { const d = window.__cb.slice().sort((a, b) => a - b); return [d[Math.floor(d.length * .95)] || 0, d.length] })
    need(idle <= 350, 'idle main-thread work ' + Math.round(idle) + ' ms a second')
    need(n >= 20 && p95 <= 24, 'frame callbacks while counting: p95 ' + p95.toFixed(1) + ' ms over ' + n)
    return 'idle ' + Math.round(idle) + ' ms/s (median of 3); counting ' + n + ' frame callbacks, p95 ' + p95.toFixed(1) + ' ms'
  } finally { await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }) }
})

// ---- PRD-88 88a: shared tokens, colours, no white line, no hover, quiet page, offline, night ---------------------
const MAT = fs.existsSync(path.join(ROOT88, 'games/data/dunia-material.css')) ? fs.readFileSync(path.join(ROOT88, 'games/data/dunia-material.css'), 'utf8') : ''
const BBCSS = fs.readFileSync(path.join(ROOT88, 'games/bengkel-balok.css'), 'utf8')
const BBHTML = fs.readFileSync(path.join(ROOT88, 'games/bengkel-balok.html'), 'utf8')
const PRD88 = fs.readFileSync(path.join(ROOT88, 'docs/prd/PRD-88-bengkel-material.md'), 'utf8')
const nocomment = t => t.replace(/\/\*[\s\S]*?\*\//g, '')
const TOK87 = [...new Set([...PRD88.slice(PRD88.indexOf('### 5.2'), PRD88.indexOf('### 5.3')).matchAll(/`(--gc-[a-z0-9-]+)`/g)].map(m => m[1]))]
  .flatMap(t => /\.\.\d$/.test(t) ? [] : [t])
for (const fam of ['gold', 'bronze', 'iron', 'crimson']) for (let i = 1; i <= 4; i++) TOK87.push('--gc-' + fam + '-' + i)
const TOKBB = [...new Set([...nocomment(MAT).matchAll(/(--bb-[a-z0-9-]+)\s*:/g)].map(m => m[1]))]
const hslOf = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, x = 0; if (mx !== mn) { const d = mx - mn; x = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60 } return [h, x, l] }
// colours on screen: every computed colour, gradient stop and shadow colour of visible elements
const SCAN = () => {
  const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, x = 0; if (mx !== mn) { const d = mx - mn; x = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60 } return [h, x, l] }
  const cols = t => [...String(t).matchAll(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/g)].map(m => ({ h: hsl(+m[1], +m[2], +m[3]), a: m[4] === undefined ? 1 : +m[4], t: m[0] }))
  const out = { violet: [], neon: [], white: [], navy: [] }
  for (const e of document.querySelectorAll('body *')) {
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e)
    if (r.width < 2 || r.height < 2 || cs.visibility === 'hidden' || cs.display === 'none' || e.closest('dialog:not([open])')) continue
    if (e.closest('#paint-items')) continue   // the owner's own extra paint colours (17.6) are paint, not interface
    const nm = (e.id ? '#' + e.id : e.tagName.toLowerCase()) + (e.classList[0] ? '.' + e.classList[0] : '')
    const isPot = e.closest('#pots') && e.style.getPropertyValue('--pot')
    const all = [cs.color, cs.backgroundColor, cs.backgroundImage, cs.boxShadow, cs.borderTopColor, cs.outlineColor]
    for (const c of cols(all.join(' '))) {
      if (c.a >= .15 && c.h[0] >= 235 && c.h[0] <= 300 && c.h[1] >= .25) out.violet.push(nm + ' ' + c.t)
      if (c.a >= .15 && c.h[0] >= 75 && c.h[0] <= 165 && c.h[1] >= .70 && c.h[2] >= .55) out.neon.push(nm + ' ' + c.t)
    }
    if (!isPot && r.width * r.height >= 600) { const bg = cols(cs.backgroundColor)[0]; if (bg && bg.a >= .5 && bg.h[2] <= .25 && bg.h[0] >= 200 && bg.h[0] <= 250 && bg.h[1] >= .25) out.navy.push(nm + ' ' + bg.t) }
    // white lines: spread box-shadow, border, outline (focus excepted)
    const line = []
    for (const sh of cs.boxShadow === 'none' ? [] : cs.boxShadow.split(/,(?![^(]*\))/)) { if (/inset/.test(sh)) continue; const n = (sh.replace(/rgba?\([^)]*\)/, '').match(/-?[\d.]+px/g) || []).map(parseFloat); if (n.length >= 4 && n[3] > 0) line.push(...cols(sh)) }
    for (const side of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(cs['border' + side + 'Width']) > 0 && cs['border' + side + 'Style'] !== 'none') line.push(...cols(cs['border' + side + 'Color']))
    if (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 && !e.matches(':focus-visible')) line.push(...cols(cs.outlineColor))
    for (const c of line) if (c.a >= .5 && c.h[2] >= .9 && c.h[1] <= .2) out.white.push(nm + ' ' + c.t)
  }
  for (const k in out) out[k] = [...new Set(out[k])]
  return out
}

await law('N1', '44 PRD-87 tokens and 32 --bb-* tokens defined on the Bengkel root (day and night), the token sheet loads once before bengkel-balok.css, 0 loose hex colours in bengkel-balok.css, the canvas paper equals --bb-paper', async () => {
  need(TOK87.length === 44, TOK87.length + ' PRD-87 tokens named in 5.2 (need 44)')
  need(TOKBB.length === 32, TOKBB.length + ' --bb-* tokens in dunia-material.css (need 32)')
  const links = [...BBHTML.matchAll(/<link[^>]+href="([^"?]+)/g)].map(m => m[1])
  need(links.filter(h => h === 'data/dunia-material.css').length === 1, 'dunia-material.css linked ' + links.filter(h => h === 'data/dunia-material.css').length + ' times')
  need(links.indexOf('data/dunia-material.css') < links.indexOf('bengkel-balok.css'), 'token sheet loads after bengkel-balok.css')
  const loose = [...nocomment(BBCSS).matchAll(/:[^;{}]*?(#[0-9a-fA-F]{3,8})\b(?![\w-])/g)].map(m => m[1])
  need(!loose.length, loose.length + ' loose hex colours in bengkel-balok.css: ' + loose.slice(0, 5).join(' '))
  const miss = []
  for (const nightOn of [false, true]) {
    await fresh(390, 844)
    if (nightOn) { await press('#night'); await sleep(150) }
    const empty = await page.evaluate(names => names.filter(n => !getComputedStyle(document.documentElement).getPropertyValue(n).trim()), [...TOK87, ...TOKBB])
    miss.push(...empty.map(n => (nightOn ? 'night ' : 'day ') + n))
    const want = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bb-paper').trim())
    // paper near the centre (the corners carry the canvas vignette, 18.4): the closest of 9 samples a few px apart,
    // so a grid line under one sample does not count
    const hex = [1, 3, 5].map(i => parseInt(want.slice(i, i + 2), 16))
    const px = await page.evaluate(hex => { const c = document.getElementById('world'), g = c.getContext('2d'), cx = c.width / 2, cy = c.height * .35; let best = null, bd = 1e9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const p = [...g.getImageData(Math.round(cx + i * 7), Math.round(cy + j * 7), 1, 1).data].slice(0, 3), d = Math.max(...p.map((v, k) => Math.abs(v - hex[k]))); if (d < bd) { bd = d; best = p } } return best }, hex)
    // at night the canvas lamp light (18.4) warms the paper, so night compares the colour paint() hands the canvas
    if (!nightOn) need(px.every((v, i) => Math.abs(v - hex[i]) <= 2), 'day canvas paper ' + px.join(',') + ' vs --bb-paper ' + want)
    else { const used = await page.evaluate(() => globalThis.BengkelView.paint().paper); need(used.toLowerCase() === want.toLowerCase(), 'night canvas paper colour ' + used + ' vs --bb-paper ' + want) }
  }
  need(!miss.length, miss.length + ' tokens empty: ' + miss.slice(0, 6).join(', '))
  return TOK87.length + ' + ' + TOKBB.length + ' tokens defined day and night; sheet linked once before the page sheet; 0 loose hex; canvas paper = --bb-paper (day pixel, night paint())'
})

await law('N2', 'no violet: the Warna slider and the 8 base pots never give hue 235-300 (sat >= 25 %), no pot is hue 66-83, no violet computed colour on the page (the owner\'s Ungu terang paint in the + picker excepted, 17.6)', async () => {
  await fresh(390, 844)
  const pots = await page.$$eval('#pots button:not(#pot-more)', bs => bs.map(b => b.style.getPropertyValue('--pot')))
  const vp = pots.filter(c => { const m = c.match(/hsl\(([\d.]+) ([\d.]+)%/); return m && +m[1] >= 235 && +m[1] <= 300 && +m[2] >= 25 })
  need(pots.length === 8 && !vp.length, pots.length + ' base pots, violet ' + vp.join(' '))
  const bad = await page.evaluate(() => { const V = globalThis.BengkelView, out = []; for (let v = 0; v <= 82; v++) for (let b = -50; b <= 50; b++) { const h = V.sliderHue(v), m = V.color(h, b).match(/hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)/); if (m && +m[1] >= 235 && +m[1] <= 300 && +m[2] >= 25) out.push(v + '/' + b) } return out })
  need(!bad.length, bad.length + ' slider values are violet, e.g. ' + bad.slice(0, 3).join(' '))
  const sc = await page.evaluate(SCAN)
  need(!sc.violet.length, 'violet on the page: ' + sc.violet.slice(0, 4).join('; '))
  return '83 x 101 slider pairs, 8 base pots and every computed colour: 0 violet'
})

await law('N3', 'no neon green: no colour() pair and no computed colour is hue 75-165 with sat >= 70 % and L >= 55 %', async () => {
  await fresh(390, 844)
  const bad = await page.evaluate(() => { const V = globalThis.BengkelView, out = []; for (let h = 0; h <= 100; h++) for (let b = -50; b <= 50; b++) { const m = V.color(h, b).match(/hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)/); if (m && +m[1] >= 75 && +m[1] <= 165 && +m[2] >= 70 && +m[3] >= 55) out.push(h + '/' + b) } return out })
  need(!bad.length, bad.length + ' colour() pairs are neon green, e.g. ' + bad.slice(0, 3).join(' '))
  const sc = await page.evaluate(SCAN)
  need(!sc.neon.length, 'neon on the page: ' + sc.neon.slice(0, 4).join('; '))
  return '101 x 101 colour() pairs and every computed colour: 0 neon green'
})

await law('N4', 'no white line: no visible spread shadow, border or outline (focus excepted) with L >= 90 %, sat <= 20 %, alpha >= .5, at 390x844 and 1280x800', async () => {
  const found = []
  for (const [w, h] of [[390, 844], [1280, 800]]) { await fresh(w, h); found.push(...(await page.evaluate(SCAN)).white.map(x => w + ': ' + x)) }
  need(!found.length, found.length + ' white lines: ' + found.slice(0, 4).join('; '))
  return '0 white lines at 2 sizes'
})

await law('N5', "no hover lift: 0 ':hover' in bengkel-balok.css and dunia-material.css; a mouse over every rail button changes no transform or shadow", async () => {
  const n = (nocomment(BBCSS).match(/:hover/g) || []).length + (nocomment(MAT).match(/:hover/g) || []).length
  need(n === 0, n + " ':hover' selectors")
  await fresh(1280, 800)
  await page.mouse.move(2, 2); await sleep(100)
  const ids = await page.$$eval('.rail button', bs => bs.map((b, i) => (b.dataset.qa = 'r' + i)))
  const moved = []
  for (const id of ids) {
    const sel = '[data-qa="' + id + '"]', before = await page.$eval(sel, e => { const c = getComputedStyle(e); return c.transform + '|' + c.boxShadow })
    const b = await page.$eval(sel, e => e.getBoundingClientRect().toJSON()); await page.mouse.move(b.left + b.width / 2, b.top + b.height / 2); await sleep(120)
    const after = await page.$eval(sel, e => { const c = getComputedStyle(e); return c.transform + '|' + c.boxShadow })
    if (after !== before) moved.push(id)
    await page.mouse.move(2, 2)
  }
  need(!moved.length, moved.length + ' rail buttons change under the mouse')
  return "0 ':hover'; " + ids.length + ' rail buttons unchanged under the mouse'
})

await law('N22', 'quiet page: 0 running CSS animations with no notice or dialog; 0 elements with mix-blend-mode, backdrop-filter or filter outside dialogs', async () => {
  await fresh(390, 844); await sleep(1500)
  const r = await page.evaluate(() => {
    const notice = document.getElementById('notice'), quiet = !notice || !notice.textContent.trim()
    const anims = document.getAnimations().filter(a => a.playState === 'running' && !(a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('dialog,#notice')))
    const fx = [...document.querySelectorAll('body *')].filter(e => !e.closest('dialog') && e.getBoundingClientRect().width > 0).filter(e => { const c = getComputedStyle(e); return c.mixBlendMode !== 'normal' || (c.backdropFilter && c.backdropFilter !== 'none') || c.filter !== 'none' }).map(e => e.id || e.className)
    return { quiet, anims: anims.map(a => (a.animationName || a.constructor.name) + ' ' + ((a.effect && a.effect.target && (a.effect.target.id || a.effect.target.className)) || '')), fx }
  })
  need(!r.anims.length, r.anims.length + ' running animations: ' + r.anims.slice(0, 3).join(', '))
  need(!r.fx.length, r.fx.length + ' elements with blend/filter: ' + r.fx.slice(0, 3).join(', '))
  return '0 running animations, 0 blend/filter elements (notice ' + (r.quiet ? 'empty' : 'shown, excluded') + ')'
})

await law('N24', 'offline: no request leaves the origin; dunia-material.css with the page token is in the Bengkel entry of the offline manifest; the token sheet holds no url()', async () => {
  const outside = []
  const on = req => { const u = req.url(); if (!u.startsWith(base) && !u.startsWith('data:') && !u.startsWith('blob:')) outside.push(u) }
  page.on('request', on)
  await fresh(390, 844); await sleep(800)
  page.off('request', on)
  need(!outside.length, outside.length + ' requests outside the origin: ' + outside.slice(0, 2).join(' '))
  need(!/url\(/.test(nocomment(MAT)), 'url() in dunia-material.css')
  const man = JSON.parse(fs.readFileSync(path.join(ROOT88, 'games/data/offline-manifest.json'), 'utf8'))
  const tok = (BBHTML.match(/data\/dunia-material\.css\?v=([^"]+)/) || [])[1]
  const flat = JSON.stringify(man)
  need(tok && flat.includes('games/data/dunia-material.css?v=' + tok), 'offline manifest lacks games/data/dunia-material.css?v=' + tok)
  return '0 outside requests; no url() in the token sheet; manifest lists dunia-material.css?v=' + tok
})

await law('N25', 'night: no navy surface (>= 600 px2, L <= 25 %, hue 200-250, sat >= 25 %) with Malam on', async () => {
  await fresh(390, 844); await press('#night'); await sleep(200)
  const sc = await page.evaluate(SCAN)
  need(!sc.navy.length, 'navy surfaces: ' + sc.navy.slice(0, 4).join('; '))
  return '0 navy surfaces at night'
})

// ---- PRD-88 88b: performance ------------------------------------------------------------------------------------
async function scene39() {   // 39 boxes + 1 living character with a face, as in section 2.7
  await fresh()
  await press('#stamp')
  for (let y = 2; y >= -2; y--) for (let x = -4; x <= 3; x++) if (!(x === 3 && y === -2)) await tap(x, y)
  await giveFace(-4, 2)
  await press('#stamp')
}
await law('N20', 'idle: 39 boxes + 1 face, CPU 4x <= 350 ms work a second, CPU 1x <= 120 ms; <= 2 layouts and <= 8 style recalcs in 4 s (median of 3)', async () => {
  await scene39()
  const cdp = await page.target().createCDPSession()
  await cdp.send('Performance.enable')
  const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]))
  const win = async ms => { const a = await m(); await sleep(ms); const b = await m(); return { work: (b.TaskDuration - a.TaskDuration) * 1000 / (ms / 1000), layout: b.LayoutCount - a.LayoutCount, style: b.RecalcStyleCount - a.RecalcStyleCount } }
  const med = xs => xs.slice().sort((a, b) => a - b)[1]
  try {
    await sleep(1200)
    const n1 = [await win(4000), await win(4000), await win(4000)]
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await sleep(800)
    const n4 = [await win(3000), await win(3000), await win(3000)]
    const r = { w1: med(n1.map(x => x.work)), w4: med(n4.map(x => x.work)), layout: med(n1.map(x => x.layout)), style: med(n1.map(x => x.style)) }
    const txt = 'CPU 1x ' + Math.round(r.w1) + ' ms/s, CPU 4x ' + Math.round(r.w4) + ' ms/s, ' + r.layout + ' layouts and ' + r.style + ' style recalcs in 4 s (medians)'
    need(r.w4 <= 350 && r.w1 <= 120 && r.layout <= 2 && r.style <= 8, txt)
    return txt
  } finally { await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }) }
})

await law('N21', 'falling: 13 blocks fall one row at CPU 4x, frame JS p95 <= 24 ms and longest <= 50 ms (median of 3); frame gaps reported; at DPR 3 the canvas is <= 2x its CSS width', async () => {
  const runs = []
  for (let i = 0; i < 3; i++) {
    await fresh()
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }])
    await press('#stamp')
    for (let x = -6; x <= 6; x++) await tap(x, 1)
    const cdp = await page.target().createCDPSession()
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await sleep(600)
    await page.evaluate(() => { const raf = window.requestAnimationFrame.bind(window); window.__cb = []; window.__gap = []; let last = 0; window.requestAnimationFrame = f => raf(t => { if (last) window.__gap.push(t - last); last = t; const a = performance.now(); f(t); window.__cb.push(performance.now() - a) }) })
    await press('#jatuh'); await sleep(900)
    runs.push(await page.evaluate(() => { const q = (d, p) => { d = d.slice().sort((a, b) => a - b); return d[Math.min(d.length - 1, Math.floor(d.length * p))] || 0 }; return { p95: q(window.__cb, .95), max: Math.max(0, ...window.__cb), gap95: q(window.__gap, .95), gapMax: Math.max(0, ...window.__gap), n: window.__cb.length } }))
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
  }
  const med = k => runs.map(r => r[k]).sort((a, b) => a - b)[1]
  await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 3, hasTouch: true }); await page.goto(url); await page.waitForFunction(() => globalThis.render_game_to_text); await sleep(300)
  const ratio = await page.evaluate(() => { const c = document.getElementById('world'); return c.width / c.getBoundingClientRect().width })
  await page.setViewport({ width: 1000, height: 657, deviceScaleFactor: 1, hasTouch: true })
  const txt = 'frame JS p95 ' + med('p95').toFixed(1) + ' ms, longest ' + med('max').toFixed(1) + ' ms; frame gaps p95 ' + med('gap95').toFixed(0) + ' ms, longest ' + med('gapMax').toFixed(0) + ' ms (' + med('n') + ' frames); canvas at DPR 3 = ' + ratio.toFixed(2) + 'x its CSS width'
  need(med('n') >= 5 && med('p95') <= 24 && med('max') <= 50 && ratio <= 2.01, txt)
  return txt
})

// ---- PRD-88 88c: layout kept, no dead space, layers, press, notice placement ------------------------------------
const SIZES88 = [[390, 844], [844, 390], [1280, 800], [800, 1280], [1000, 656]]
const BASE88 = path.join(ROOT88, 'tools/qa-prd88-layout-baseline.json')
const BOXES88 = () => {
  const box = e => { if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] }
  const rails = [...document.querySelectorAll('.rail')]
  return { header: box(document.querySelector('header')), railL: box(rails[0]), railR: box(rails[1]), world: box(document.getElementById('world')), readout: box(document.querySelector('.readout')), tray: box(document.querySelector('.tray')), shelf: box(document.querySelector('.shelf')), shelfItems: box(document.getElementById('shelf-items')), dpad: box(document.querySelector('.dpad')), pots: box(document.getElementById('pots')), order: [...document.querySelectorAll('button')].filter(b => !b.closest('dialog') && b.id !== 'active-well' && !b.dataset.nudge)   /* v66.26 arrow pads live in the floating handles */.map(b => b.id || b.getAttribute('aria-label') || '').join('|').length }
}
await law('N10', 'layout kept: header, both rails, the paper, read-out, tray, shelf and shelf items within 6 px of the v65.99x record at 5 sizes (d-pad and pots 10 px), the button order unchanged', async () => {
  const now = {}
  for (const [w, h] of SIZES88) { await fresh(w, h); now[w + 'x' + h] = await page.evaluate(BOXES88) }
  if (process.env.QA_RECORD || !fs.existsSync(BASE88)) { fs.writeFileSync(BASE88, JSON.stringify(now, null, 1)); return 'recorded ' + Object.keys(now).length + ' sizes' }
  const base = JSON.parse(fs.readFileSync(BASE88, 'utf8')), bad = []
  for (const k in base) for (const part in base[k]) {
    if (part === 'order') { if (base[k].order !== now[k].order) bad.push(k + ' button order'); continue }
    const tol = part === 'dpad' || part === 'pots' ? 10 : 6, a = base[k][part], b = now[k][part]
    if (!a || !b) { if (a !== b) bad.push(k + ' ' + part + ' missing'); continue }
    // PRD-88 7.6: the Corak swatch may widen its button by 34 px, which moves the pot rack sideways on its line
    const d = Math.max(...a.map((v, i) => Math.abs(v - b[i]) - (part === 'pots' && (i === 0 || i === 2) ? 34 - tol : 0)))
    if (d > tol) bad.push(k + ' ' + part + ' ' + d + ' px [' + a + '] -> [' + b + ']')
  }
  need(!bad.length, bad.length + ' boxes moved: ' + bad.slice(0, +(process.env.QA_MORE || 4)).join('; '))
  return SIZES88.length + ' sizes within tolerance of the record'
})

await law('N9', 'no dead space: in each rail the space under the last button is <= 16 px or <= 5 % of the rail', async () => {
  const out = [], bad = []
  for (const [w, h] of [[390, 844], [844, 390], [1280, 800]]) {
    await fresh(w, h)
    const r = await page.evaluate(() => [...document.querySelectorAll('.rail')].map(rail => { const rr = rail.getBoundingClientRect(), last = Math.max(...[...rail.children].filter(c => c.getBoundingClientRect().height > 0).map(c => c.getBoundingClientRect().bottom)); return [Math.round(rr.bottom - last), Math.round(rr.height)] }))
    r.forEach(([gap, hh], i) => { out.push(w + 'x' + h + (i ? ' right ' : ' left ') + gap + '/' + hh); if (gap > 16 && gap > hh * .05) bad.push(w + 'x' + h + (i ? ' right ' : ' left ') + gap + ' px of ' + hh) })
  }
  need(!bad.length, 'dead space: ' + bad.join('; '))
  return out.join(', ')
})

// the outer lip of a box-shadow list: the largest y offset of a non-inset, unblurred shadow
const LIP88 = String.raw`(cs => { let best = 0; for (const part of (v => { const o = []; let d = 0, c = ''; for (const ch of v) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { o.push(c); c = '' } else c += ch } o.push(c); return o })(cs.boxShadow)) { if (/inset/.test(part)) continue; const n = part.replace(/rgba?\([^)]*\)/g, '').match(/-?[\d.]+px/g); if (n && n.length >= 2 && parseFloat(n[2] || 0) === 0) best = Math.max(best, parseFloat(n[1])) } return best })`
const PRESS88 = ['header button', '.rail button', '.pots button', '.dpad button', '.fine summary', '#corak', '#clear', '#save', '#shelf-items button', '#shelf-all']
await law('N6', 'a clear press: every header, rail and tray button goes down >= 3 px and its lip shrinks >= 2 px while held, back within 200 ms of release', async () => {
  const bad = [], seen = []
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    await fresh(w, h)
    // every match in DOM order (stable across a shelf re-render); hidden or disabled ones are skipped when their turn comes
    const tagAll = () => page.evaluate(sel => [...document.querySelectorAll(sel.join(','))].map((b, i) => { b.dataset.qaPress = i; return i }), PRESS88)
    const list = await tagAll()
    for (const i of list) {
      await tagAll()   // the shelf re-renders after a press: tag again, same order
      const q = '[data-qa-press="' + i + '"]'
      if (await page.$eval(q, b => b.disabled || b.getBoundingClientRect().width < 1 || !b.checkVisibility())) continue
      const read = () => page.$eval(q, (b, lip) => { const cs = getComputedStyle(b), m = new DOMMatrix(cs.transform === 'none' ? undefined : cs.transform); return { id: b.id || b.getAttribute('aria-label') || b.textContent.trim().slice(0, 12), y: m.m42, lip: eval(lip)(cs) } }, LIP88)
      const rest = await read(), box = await page.$eval(q, b => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })
      await page.mouse.move(box[0], box[1]); await page.mouse.down(); await sleep(160)
      const down = await read()
      await page.mouse.up(); await sleep(200)
      // a shelf item re-renders on select: read whatever button now sits under the same point
      await page.evaluate(([x, y], i) => { const b = document.elementFromPoint(x, y)?.closest('button'); if (b) b.dataset.qaPress = i }, box, i)
      const back = await read()
      if (down.y - rest.y < 3 || rest.lip - down.lip < 2) bad.push(w + ' ' + rest.id + ' down ' + (down.y - rest.y).toFixed(1) + ' lip ' + rest.lip + '->' + down.lip)
      if (Math.abs(back.y - rest.y) > .5 || back.lip !== rest.lip) bad.push(w + ' ' + rest.id + ' not back ' + back.y + ' lip ' + back.lip)
      seen.push(rest.id)
      if (await page.evaluate(() => { const any = document.querySelector('dialog[open], details[open]'); for (const d of document.querySelectorAll('dialog[open]')) d.close(); document.querySelectorAll('details[open]').forEach(d => d.open = false); return !!any })) await sleep(300)   // a closing dialog still takes the next press
    }
  }
  need(!bad.length, bad.length + ' weak presses: ' + bad.slice(0, 5).join('; '))
  return seen.length + ' presses at 2 sizes: down 3 px, lip 4 -> 1'
})

// text, and the rail labels drawn by ::after, against the real pixels under them (text made transparent for the shot)
async function contrast88(scope = 'header *, .rail *, .readout *, #notice, .tray *') {
  const texts = await page.evaluate(scope => {
    const W = innerWidth, H = innerHeight, out = []
    const rgb = c => c.match(/[\d.]+/g).map(Number)
    const shown = e => { for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .05) return false } return true }
    for (const e of document.querySelectorAll(scope)) {
      if (/^(CANVAS|svg|path|SCRIPT)$/i.test(e.tagName) || (e.closest('dialog') && !scope.includes('dialog')) || (e.closest('details:not([open])') && !e.closest('summary')) || !shown(e)) continue
      let own = ''; for (const n of e.childNodes) if (n.nodeType === 3) own += n.textContent
      own = own.trim()
      const r = e.getBoundingClientRect(); if (r.width < 1 || r.bottom <= 0 || r.top >= H) continue
      { const dlg = e.closest('dialog'); if (dlg) { const q = dlg.getBoundingClientRect(); if (r.top < q.top || r.bottom > q.bottom) continue } }   // scrolled out of its dialog: not on screen
      { const top = document.elementFromPoint(Math.min(W - 1, Math.max(0, r.left + r.width / 2)), Math.min(H - 1, Math.max(0, r.top + r.height / 2))); if (top && top !== e && !e.contains(top) && !top.contains(e)) continue }   // covered (a sticky bar over a scrolled card)
      if (own && /\p{L}|\p{N}/u.test(own)) { const cs = getComputedStyle(e), fs = parseFloat(cs.fontSize); out.push({ t: own.slice(0, 20), fg: rgb(cs.color), large: fs >= 24 || (fs >= 18.66 && +cs.fontWeight >= 700), box: [r.left + 2, r.top + 2, r.right - 2, r.bottom - 2].map(Math.round) }) }
      if (e.dataset.label && getComputedStyle(e, '::after').content !== 'none') { const a = getComputedStyle(e, '::after'); out.push({ t: e.dataset.label, fg: rgb(a.color), large: false, box: [r.left + r.width / 2 - 14, r.bottom - 17, r.left + r.width / 2 + 14, r.bottom - 6].map(Math.round) }) }
    }
    return out.map(t => ({ ...t, box: [Math.max(0, t.box[0]), Math.max(0, t.box[1]), Math.min(W, t.box[2]), Math.min(H, t.box[3])] }))
  }, scope)
  const tag = await page.addStyleTag({ content: '*, *::after, *::before { color: transparent !important; text-shadow: none !important }' })
  await sleep(120)
  const png = await page.screenshot({ encoding: 'base64' })
  await tag.evaluate(t => t.remove())
  return page.evaluate(async (png, texts) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode()
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height
    const g = c.getContext('2d'); g.drawImage(img, 0, 0)
    const lin = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4) }
    const L = ([r, gg, b]) => .2126 * lin(r) + .7152 * lin(gg) + .0722 * lin(b)
    return texts.map(t => {
      const [x0, y0, x1, y1] = t.box; if (x1 - x0 < 1 || y1 - y0 < 1) return null
      const d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data, ls = []
      for (let i = 0; i < d.length; i += 16) ls.push(L([d[i], d[i + 1], d[i + 2]]))
      ls.sort((a, b) => a - b)
      const bg = ls[ls.length >> 1], fg = L(t.fg)
      return { t: t.t, ratio: (Math.max(bg, fg) + .05) / (Math.min(bg, fg) + .05), need: t.large ? 3 : 4.5 }
    }).filter(Boolean)
  }, png, texts)
}
await law('N8', 'contrast from rendered pixels: every text and rail label in the header, rails, read-out, notice and tray >= 4.5 (large 3), day and night, 3 sizes', async () => {
  const bad = []; let n = 0, min = 99
  for (const [w, h] of [[390, 844], [844, 390], [1280, 800]]) for (const night of [false, true]) {
    await fresh(w, h)
    if (night) await press('#night')
    await page.evaluate(() => BengkelView.notice('Lencana baru: Pembangun'))
    await press('#erase')   // a pressed (gold) rail button and the crimson read-out rim
    for (const r of await contrast88()) { n++; min = Math.min(min, r.ratio); if (r.ratio < r.need) bad.push(w + 'x' + h + (night ? ' night ' : ' day ') + JSON.stringify(r.t) + ' ' + r.ratio.toFixed(2)) }
  }
  need(!bad.length, bad.length + ' low: ' + bad.slice(0, 6).join('; '))
  return n + ' texts, lowest ' + min.toFixed(2)
})

await law('N11', 'layers: header, rails, read-out and the paper frame carry >= 2 background layers and an inset shadow (<= 4 each); header grain range <= 0.12 in 64x64; taps through the frame still place a block', async () => {
  await fresh(1280, 800)
  const parts = await page.evaluate(() => {
    const top = (v => { const o = []; let d = 0, c = ''; for (const ch of v) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { o.push(c); c = '' } else c += ch } o.push(c); return o }), layers = v => v === 'none' ? 0 : top(v).length
    const one = (name, e, pseudo) => { const cs = getComputedStyle(e, pseudo); return { name, bg: layers(cs.backgroundImage), sh: cs.boxShadow === 'none' ? 0 : top(cs.boxShadow).length, inset: /inset/.test(cs.boxShadow), pe: cs.pointerEvents } }
    const ws = document.querySelector('.workspace')
    const frame = one('frame', ws, '::after'), shade = one('frame', ws, '::before')
    return [one('header', document.querySelector('header')), ...[...document.querySelectorAll('.rail')].map(r => one('rail', r)), one('readout', document.querySelector('.readout')), { ...frame, inset: shade.inset, sh: Math.max(frame.sh, shade.sh) }]
  })
  const bad = parts.filter(p => p.bg < 2 || p.bg > 4 || !p.inset || p.sh > 4 || (p.name === 'frame' && p.pe !== 'none')).map(p => p.name + ' bg ' + p.bg + ' shadows ' + p.sh + ' inset ' + p.inset + ' pe ' + p.pe)
  await page.addStyleTag({ content: 'header > * { visibility: hidden !important }' }); await sleep(80)
  const png = await page.screenshot({ encoding: 'base64', clip: { x: 640, y: 2, width: 64, height: 64 } })
  const range = await page.evaluate(async png => {
    const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode()
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0)
    const d = g.getImageData(0, 0, c.width, c.height).data, lin = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4) }, ls = []
    // the grain runs nearly upright (92 deg), the plank bevel top to bottom: the grain is the spread ALONG a row
    let worst = 0
    for (let y = 0; y < c.height; y++) { const row = []; for (let x = 0; x < c.width; x++) { const i = (y * c.width + x) * 4; row.push(.2126 * lin(d[i]) + .7152 * lin(d[i + 1]) + .0722 * lin(d[i + 2])) } worst = Math.max(worst, Math.max(...row) - Math.min(...row)) }
    return worst
  }, png)
  await fresh(1280, 800)
  const before = (await S()).stamps.length, r = await page.$eval('#world', e => e.getBoundingClientRect().toJSON()), { camera } = await S()
  const col = Math.ceil(-camera.x / camera.zoom)
  await page.touchscreen.tap(r.left + Math.max(2, camera.x + col * camera.zoom + 2), r.top + camera.y + 1.5 * camera.zoom); await sleep(120)
  const after = (await S()).stamps.length
  need(!bad.length, bad.join('; '))
  need(range <= .12, 'header grain range ' + range.toFixed(3))
  need(after === before + 1, 'tap 2 px inside the frame placed ' + (after - before) + ' blocks')
  return parts.map(p => p.name + ' ' + p.bg + '/' + p.sh).join(', ') + '; grain ' + range.toFixed(3) + '; edge tap placed a block'
})

await law('N18', 'the notice never covers the building: 5 boxes on the floor, a badge notice, #notice misses every block cell at 5 sizes', async () => {
  const bad = [], out = []
  for (const [w, h] of SIZES88) {
    await fresh(w, h)
    await press('#stamp'); await cells([[-2, 2], [-1, 2], [0, 2], [1, 2], [2, 2]])
    // pan until the building sits in the bottom 70 px of the paper, where the notice lives (the v65.98 failure)
    const low = () => page.evaluate(() => { const s = JSON.parse(render_game_to_text()), w = document.getElementById('world').getBoundingClientRect(); return w.bottom - (w.top + s.camera.y + 3 * s.camera.zoom) })
    let key = '#up', gap = await low()
    for (let k = 0; k < 12 && gap > 40; k++) { await press(key); const g = await low(); if (g > gap && key === '#up') key = '#down'; gap = g }
    need(gap <= 70, w + 'x' + h + ': could not bring the building to the foot (' + Math.round(gap) + ' px above it)')
    await page.evaluate(() => BengkelView.notice('Lencana baru: Pembangun menara tinggi'))
    await sleep(250)
    const hit = await page.evaluate(() => {
      const s = JSON.parse(render_game_to_text()), z = s.camera.zoom, w = document.getElementById('world').getBoundingClientRect(), n = document.getElementById('notice').getBoundingClientRect()
      const boxes = []
      for (const st of s.stamps) for (const [dx, dy] of st.cells || []) boxes.push([w.left + s.camera.x + (st.x + dx) * z, w.top + s.camera.y + (st.y + dy) * z, z])
      return { at: document.getElementById('notice').dataset.at, cells: boxes.length, hits: boxes.filter(([x, y, z]) => n.left < x + z && n.right > x && n.top < y + z && n.bottom > y).length, n: [n.left, n.top, n.width, n.height].map(Math.round) }
    })
    out.push(w + 'x' + h + ' ' + hit.at)
    if (!hit.cells || hit.hits) bad.push(w + 'x' + h + ' notice ' + hit.n + ' at ' + hit.at + ' covers ' + hit.hits + ' of ' + hit.cells + ' cells')
  }
  need(!bad.length, bad.join('; '))
  return out.join(', ')
})

// ---- PRD-88 88d: tray, pots, shelf ------------------------------------------------------------------------------
await law('N7', 'touch targets: every visible control >= 48 px at 5 sizes and inside the catalogue, Corak and save dialogs; the first grid square >= 40 px on a phone', async () => {
  const bad = [], zooms = []
  const small = () => page.evaluate(() => [...document.querySelectorAll('button, summary, input, select, [role="button"]')].filter(e => e.checkVisibility() && !e.closest('.sr-only')).filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.width < 47.5 || r.height < 47.5) && !(e.type === 'range' && r.height >= 47.5) }).map(e => (e.id || e.getAttribute('aria-label') || e.textContent.trim().slice(0, 14)) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)))
  for (const [w, h] of SIZES88) {
    await fresh(w, h)
    const z = (await S()).camera.zoom; zooms.push(w + 'x' + h + ' ' + z)
    if (Math.min(w, h) < 520 && z < 40) bad.push(w + 'x' + h + ' first square ' + z + ' px')
    for (const x of await small()) bad.push(w + 'x' + h + ' ' + x)
    for (const opener of ['#catalogue', '#corak', '#save']) {
      await pressRaw(opener); await sleep(250)
      for (const x of await small()) bad.push(w + 'x' + h + ' ' + opener + ' open: ' + x)
      await page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close() }); await sleep(250)
    }
  }
  need(!bad.length, bad.length + ' small: ' + bad.slice(0, 6).join('; '))
  return 'all >= 48 px; first square ' + zooms.join(', ')
})

await law('N19', 'shelf: the chosen stamp wears a gold rim and a glow with transform none; >= 3 whole stamps on screen; the stamp picture fills >= 30 % of its button', async () => {
  const bad = [], out = []
  for (const [w, h] of [[390, 844], [844, 390], [1280, 800]]) {
    await fresh(w, h)
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]); await sleep(300)   // the lift is off under reduced motion: judge it with motion on
    const m = await page.evaluate(() => {
      const items = [...document.querySelectorAll('#shelf-items button')].filter(b => b.checkVisibility())
      const on = items.find(b => b.getAttribute('aria-pressed') === 'true'), cs = getComputedStyle(on)
      const whole = items.filter(b => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight }).length
      const fill = items.map(b => { const r = b.getBoundingClientRect(), c = b.querySelector('canvas').getBoundingClientRect(); return c.width * c.height / (r.width * r.height) })
      return { transform: cs.transform, gold: /linear-gradient/.test(cs.backgroundImage) && (cs.backgroundImage.match(/rgb\(242, 193, 78\)|rgb\(255, 231, 163\)/g) || []).length >= 2, glow: /rgba?\((255, 214, 107|242, 193, 78)/.test(cs.boxShadow), whole, fill: Math.min(...fill) }
    })
    out.push(w + 'x' + h + ' fill ' + Math.round(m.fill * 100) + '% whole ' + m.whole)
    if (m.transform !== 'none') bad.push(w + 'x' + h + ' chosen transform ' + m.transform)
    if (!m.gold || !m.glow) bad.push(w + 'x' + h + ' chosen gold rim ' + m.gold + ' glow ' + m.glow)
    if (m.whole < 3) bad.push(w + 'x' + h + ' ' + m.whole + ' whole stamps')
    if (m.fill < .3) bad.push(w + 'x' + h + ' picture fills ' + Math.round(m.fill * 100) + '% of its button')
  }
  need(!bad.length, bad.join('; '))
  return out.join(', ')
})

await law('N9t', 'tray without holes: the pot rack fills the rest of the tray line on a wide screen (gap to the next box <= 16 px) with its pots centred and grown to >= 52 px at 1280; pots >= 48 px and even (spread <= 2 px)', async () => {
  const bad = [], out = []
  for (const [w, h] of [[390, 844], [844, 390], [1280, 800]]) {
    await fresh(w, h)
    const m = await page.evaluate(() => {
      const pots = document.getElementById('pots'), r = pots.getBoundingClientRect(), tray = document.querySelector('.tray').getBoundingClientRect()
      const kids = [...pots.querySelectorAll('button')].filter(b => b.checkVisibility()).map(b => b.getBoundingClientRect())
      const row = [...document.querySelectorAll('.tray > *, .tray .row > *, .tray .tray-top > *')].filter(e => e !== pots && e.checkVisibility()).map(e => e.getBoundingClientRect()).filter(q => q.bottom > r.top + 4 && q.top < r.bottom - 4 && q.right <= r.left + 1)
      const leftGap = row.length ? r.left - Math.max(...row.map(q => q.right)) : 0
      const gaps = []; for (let i = 1; i < kids.length; i++) if (Math.abs(kids[i].top - kids[i - 1].top) < 4) gaps.push(kids[i].left - kids[i - 1].right)
      const ends = kids.length ? [kids[0].left - r.left, r.right - kids[kids.length - 1].right] : [0, 0]
      return { ends: ends.map(Math.round), rackW: Math.round(r.width), leftGap: Math.round(leftGap), rightGap: Math.round(tray.right - r.right), min: Math.min(...kids.map(k => Math.min(k.width, k.height))), spread: gaps.length ? Math.max(...gaps) - Math.min(...gaps) : 0, size: Math.round(kids[0].width) }
    })
    out.push(w + 'x' + h + ' pot ' + m.size + ' gaps ' + m.leftGap + '/' + m.rightGap + ' spread ' + m.spread.toFixed(1))
    if (m.min < 47.5) bad.push(w + 'x' + h + ' pot ' + m.min)
    if (m.spread > 2) bad.push(w + 'x' + h + ' uneven pots ' + m.spread.toFixed(1))
    if (w >= 980 && (m.leftGap > 16 || m.rightGap > 16)) bad.push(w + 'x' + h + ' hole beside the pot rack ' + m.leftGap + ' / ' + m.rightGap + ' px')
    if (w >= 980 && Math.abs(m.ends[0] - m.ends[1]) > 8) bad.push(w + 'x' + h + ' pots not centred in their rack: ' + m.ends.join(' / ') + ' px from the ends')
    if (w >= 1200 && m.size < 52) bad.push(w + 'x' + h + ' pots stay ' + m.size + ' px in a ' + m.rackW + ' px rack (grow to 56 when there is room)')
  }
  need(!bad.length, bad.join('; '))
  return out.join(', ')
})

// ---- PRD-88 88e: the Karya sheet, the whole download, a picture on every catalogue card -------------------------
await law('N16', 'Karya: no <select>; 7 cards with a picture (a work card has non-paper pixels, an empty one says "Karya baru"); open 2 then 1 brings back work 1 byte for byte; the open card glows gold; the badge row shows every badge and the same count as earned()', async () => {
  await fresh(1280, 800)
  await press('#stamp'); await cells([[0, 2], [1, 2], [1, 1]])
  const one = JSON.stringify((await S()).stamps)
  await pressRaw('#save'); await sleep(250)
  const sheet = await page.evaluate(() => {
    const d = document.getElementById('save-dialog'), cards = [...d.querySelectorAll('.karya-card')]
    const paper = getComputedStyle(document.documentElement).getPropertyValue('--bb-paper').trim().toLowerCase()
    const hex = [1, 3, 5].map(i => parseInt(paper.slice(i, i + 2), 16))
    const inked = c => { const d2 = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d2.length; i += 4) if (Math.abs(d2[i] - hex[0]) + Math.abs(d2[i + 1] - hex[1]) + Math.abs(d2[i + 2] - hex[2]) > 60) n++; return n }
    const on = cards.find(c => c.getAttribute('aria-pressed') === 'true')
    const medals = d.querySelectorAll('.medal-tap').length, gotN = d.querySelectorAll('.medal-tap.got').length
    return { select: d.querySelectorAll('select').length, cards: cards.length, ink: cards.map(c => c.querySelector('canvas') ? inked(c.querySelector('canvas')) : -1), names: cards.map(c => c.querySelector('.karya-name')?.textContent), glow: on && /rgba?\(255, 214, 107/.test(getComputedStyle(on).boxShadow), onIndex: cards.indexOf(on), medals, gotN, count: document.getElementById('badge-count').textContent }
  })
  const earnedN = await page.evaluate(() => JSON.parse(avatarScopedGet('bengkel-balok-badges', '[]') || '[]').length).catch(() => -1)
  need(sheet.select === 0, sheet.select + ' <select> in the sheet')
  need(sheet.cards === 7, sheet.cards + ' cards')   // v66.23: seven places (owner 2026-12-20)
  need(sheet.ink[0] > 50, 'work 1 picture has ' + sheet.ink[0] + ' non-paper pixels')
  need(sheet.names[1] === 'Karya baru' && sheet.names[2] === 'Karya baru', 'empty cards say ' + sheet.names.slice(1))
  need(sheet.glow && sheet.onIndex === 0, 'open card glow ' + sheet.glow + ' at ' + sheet.onIndex)
  need(sheet.medals >= 10, sheet.medals + ' medals')
  need(new RegExp('^' + sheet.gotN + ' dari ' + sheet.medals + '$').test(sheet.count), 'count "' + sheet.count + '" vs ' + sheet.gotN + ' gold of ' + sheet.medals)
  await pressRaw('.karya-card[data-slot="1"]'); await sleep(250)
  const two = (await S()).stamps.length
  await press('#stamp'); await cells([[3, 2]])
  await pressRaw('#save'); await sleep(250); await pressRaw('.karya-card[data-slot="0"]'); await sleep(250)
  const back = JSON.stringify((await S()).stamps)
  need(two === 0, 'work 2 opened with ' + two + ' stamps')
  need(back === one, 'work 1 came back different')
  await pressRaw('#save'); await sleep(250)
  const ink2 = await page.$eval('.karya-card[data-slot="1"] canvas', c => { const d2 = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const seen = new Set(); for (let i = 0; i < d2.length; i += 4) seen.add(d2[i] >> 4 << 8 | d2[i + 1] >> 4 << 4 | d2[i + 2] >> 4); return seen.size })
  need(ink2 > 3, 'work 2 card picture shows ' + ink2 + ' colours')
  return 'no select, 3 cards, work 1 ' + sheet.ink[0] + ' inked pixels, empties say Karya baru, open card gold, ' + sheet.count + ' medals; 2 then 1 restored byte for byte; earned() ' + earnedN
})

await law('N17', 'whole download: one block panned 20 cells off screen -> the PNG is at least the block box x zoom and has the block colour where the block is', async () => {
  await fresh(1000, 657)
  await press('#stamp'); await cells([[0, 2], [6, 2]])
  for (let k = 0; k < 20; k++) await press('#left')
  await page.evaluate(() => { globalThis.__png = null; const make = URL.createObjectURL.bind(URL); URL.createObjectURL = blob => { globalThis.__png = blob; return make(blob) }; HTMLAnchorElement.prototype.click = function () {} })
  await pressRaw('#save'); await sleep(250); await pressRaw('#export'); await sleep(800)
  const r = await page.evaluate(async () => {
    const blob = globalThis.__png; if (!blob) return null
    const img = await createImageBitmap(blob), c = document.createElement('canvas'); c.width = img.width; c.height = img.height
    const g = c.getContext('2d'); g.drawImage(img, 0, 0)
    const s = JSON.parse(render_game_to_text()), zoom = Math.max(24, Math.min(48, Math.round(s.camera.zoom)))
    // blocks at cells x 0 and 6 on row 2: the picture starts one cell before the box (x0 0, y0 2)
    const px = (cx, cy) => Array.from(g.getImageData(Math.round((cx - 0 + 1.5) * zoom), Math.round((cy - 2 + 1.5) * zoom), 1, 1).data.slice(0, 3))
    const paper = getComputedStyle(document.documentElement).getPropertyValue('--bb-paper').trim().toLowerCase(), hex = [1, 3, 5].map(i => parseInt(paper.slice(i, i + 2), 16))
    const far = p => Math.abs(p[0] - hex[0]) + Math.abs(p[1] - hex[1]) + Math.abs(p[2] - hex[2]) > 60
    return { w: img.width, h: img.height, zoom, a: px(0, 2), b: px(6, 2), inA: far(px(0, 2)), inB: far(px(6, 2)), shown: s.camera.x }
  })
  need(r, 'no PNG was made')
  need(r.w >= 7 * r.zoom && r.h >= r.zoom, 'PNG ' + r.w + 'x' + r.h + ' smaller than 7 cells x ' + r.zoom)
  need(r.inA && r.inB, 'block pixels ' + r.a + ' / ' + r.b + ' look like paper')
  return 'PNG ' + r.w + 'x' + r.h + ' at ' + r.zoom + ' px a cell, both blocks drawn (' + r.a + ' / ' + r.b + ')'
})

await law('N9c', 'catalogue: every folder card has a picture and all cards are one height', async () => {
  await fresh(1280, 800)
  await pressRaw('#catalogue'); await sleep(300)
  const m = await page.evaluate(() => { const bs = [...document.querySelectorAll('#catalog-items button')]; return { n: bs.length, pics: bs.filter(b => b.querySelector('canvas')).length, hs: [...new Set(bs.map(b => Math.round(b.getBoundingClientRect().height)))], blank: bs.filter(b => !b.querySelector('canvas')).map(b => b.textContent.trim()) } })
  need(m.pics === m.n, (m.n - m.pics) + ' of ' + m.n + ' folder cards without a picture: ' + m.blank.slice(0, 6).join(', '))
  need(m.hs.length === 1 && m.hs[0] >= 96, 'card heights ' + m.hs.join(', '))
  return m.pics + ' of ' + m.n + ' cards with a picture, all ' + m.hs[0] + ' px'
})

await law('N8d', 'contrast in the dialogs and the face handle, from rendered pixels, day and night: every text >= 4.5 (large 3)', async () => {
  const bad = []; let n = 0, min = 99
  for (const night of [false, true]) {
    await fresh(1280, 800)
    if (night) await press('#night')
    await press('#stamp'); await tap(0, 2)
    await press('#wajah')   // no face waiting: the sheet opens; pick one, then the tap places it and selects it
    await page.waitForFunction(() => document.getElementById('face-dialog').open); await sleep(250)
    await page.$eval('#face-presets button[aria-label="Wajah riang"]', e => e.click())
    await page.waitForFunction(() => !document.getElementById('face-dialog').open); await sleep(150)
    await tap(0, 2)
    await page.waitForFunction(() => !document.getElementById('face-handle').hidden, { timeout: 3000 }).catch(() => {})
    const handle = await page.$eval('#face-handle', e => !e.hidden)
    if (!handle) bad.push((night ? 'night' : 'day') + ': face handle did not open')
    for (const r of await contrast88('#face-handle *')) { n++; min = Math.min(min, r.ratio); if (r.ratio < r.need) bad.push((night ? 'night ' : 'day ') + 'handle ' + JSON.stringify(r.t) + ' ' + r.ratio.toFixed(2)) }
    for (const opener of ['#save', '#catalogue', '#corak', '#wajah']) {
      await pressRaw(opener); await sleep(400)
      for (const r of await contrast88('dialog[open] *')) { n++; min = Math.min(min, r.ratio); if (r.ratio < r.need) bad.push((night ? 'night ' : 'day ') + opener + ' ' + JSON.stringify(r.t) + ' ' + r.ratio.toFixed(2)) }
      await page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close() }); await sleep(300)
    }
  }
  need(!bad.length, bad.length + ' low: ' + bad.slice(0, 6).join('; '))
  return n + ' texts, lowest ' + min.toFixed(2)
})

// ---- PRD-88 88f: first guide, one hint per tool, a sound and a visible change on every tap --------------------------
const GUIDE_TEXT = 'Ketuk kertas untuk menaruh balok'
await law('N12', 'first guide: a new child on an empty work sees guide 1, the notice stays after 4 s, a stamp shadow at cell (0, 2); the first tap ends it for good (per child); reduced motion: the guide area does not move', async () => {
  await fresh(1000, 657)
  const g0 = await S()
  need(g0.guide === 1, 'guide ' + g0.guide + ' on a new child')
  await sleep(4000)
  const text = await page.$eval('#notice', e => e.textContent)
  need(text === GUIDE_TEXT, 'notice after 4 s: "' + text + '"')
  const shadow = await page.evaluate(() => {
    const s = JSON.parse(render_game_to_text()), c = document.getElementById('world'), g = c.getContext('2d'), k = c.width / c.getBoundingClientRect().width
    const p = g.getImageData(Math.round((s.camera.x + .5 * s.camera.zoom) * k), Math.round((s.camera.y + 2.5 * s.camera.zoom) * k), 1, 1).data
    const paper = getComputedStyle(document.documentElement).getPropertyValue('--bb-paper').trim().toLowerCase(), hex = [1, 3, 5].map(i => parseInt(paper.slice(i, i + 2), 16))
    return Math.abs(p[0] - hex[0]) + Math.abs(p[1] - hex[1]) + Math.abs(p[2] - hex[2])
  })
  need(shadow > 30, 'cell (0, 2) is paper (difference ' + shadow + ')')
  const r1 = await page.$eval('#world', e => e.getBoundingClientRect().toJSON())
  const area = { x: Math.round(r1.left + g0.camera.x - g0.camera.zoom), y: Math.round(r1.top + g0.camera.y), width: Math.round(g0.camera.zoom * 3), height: Math.round(g0.camera.zoom * 3) }
  const a = await page.screenshot({ encoding: 'base64', clip: area }); await sleep(800); const b = await page.screenshot({ encoding: 'base64', clip: area })
  need(a === b, 'with reduced motion the guide area changed in 800 ms')
  await tap(4, 2)
  const g1 = await S(), key = await page.evaluate(() => avatarScopedGet('bengkel-balok-guided', ''))
  need(g1.guide === 0 && key, 'after the first tap guide ' + g1.guide + ', key "' + key + '"')
  await page.reload(); await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active); await sleep(200)
  need((await S()).guide === 0, 'guide came back after a reload')
  await press('#clear'); await press('#clear')
  need((await S()).guide === 0, 'Hapus semua brought the guide back')
  await page.evaluate(() => { localStorage.setItem('dunia-players', JSON.stringify([{ animal: 'qa-alpha' }, { animal: 'qa-beta' }])); localStorage.setItem('dunia-active-slot', '[1]') })
  await page.reload(); await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active); await sleep(200)
  need((await S()).guide === 1, 'a second child does not get the guide')
  return 'guide 1, notice kept 4 s, shadow at (0, 2) (difference ' + shadow + '), still under reduced motion, first tap ends it, kept after reload and Hapus semua, second child guided'
})

const HINTS = [['#erase', 'Ketuk balok untuk menghapusnya'], ['#pindah', 'Seret satu balok ke tempat baru'], ['#menara', 'Seret menara, semua balok ikut'], ['#dropper', 'Ketuk balok untuk mengambil warna dan bentuknya'], ['#pan', 'Seret kertas untuk melihat ke samping'], ['#stamp', GUIDE_TEXT]]
await law('N13', 'one hint per tool: the first choice of each of the 7 tools shows its sentence, the second does not, kept across a reload, per child', async () => {
  await fresh(1000, 657)
  await tap(0, 2)   // ends the guide first
  const bad = []
  for (const [sel, text] of HINTS) { await press(sel); const t = await page.$eval('#notice', e => e.textContent); if (t !== text) bad.push(sel + ' first: "' + t + '"') }
  await press('#wajah'); await page.waitForFunction(() => document.getElementById('face-dialog').open); await sleep(200)
  await page.$eval('#face-presets button[aria-label="Wajah riang"]', e => e.click()); await sleep(250)
  { const t = await page.$eval('#notice', e => e.textContent); if (t !== 'Pilih wajah, lalu ketuk balok') bad.push('#wajah first: "' + t + '"') }
  await page.evaluate(() => BengkelView.notice(''))
  for (const [sel, text] of HINTS) { await press('#zoom-in'); await press(sel); const t = await page.$eval('#notice', e => e.textContent); if (t === text) bad.push(sel + ' hinted twice') }
  await page.reload(); await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active); await sleep(200)
  for (const [sel, text] of HINTS) { await press(sel); const t = await page.$eval('#notice', e => e.textContent); if (t === text && sel !== '#stamp') bad.push(sel + ' hinted again after a reload') }
  need(!bad.length, bad.join('; '))
  return '7 tools hinted once each, none twice, none after a reload'
})

await law('N13b', 'after one pick with Ambil the tool is Cap again, holding the picked colour', async () => {
  await fresh(1000, 657)
  await press('#pots button:nth-child(4)'); await press('#stamp'); await tap(0, 2)
  const want = (await S()).stamps[0].hue
  await press('#pots button:nth-child(1)'); await press('#dropper'); await tap(0, 2)
  const s1 = await S(), hue = await page.evaluate(() => JSON.parse(render_game_to_text()).ghost?.hue ?? null)
  need(s1.tool === 'stamp', 'tool after a pick: ' + s1.tool)
  await tap(2, 2)
  const placed = (await S()).stamps.at(-1)
  need(placed && placed.hue === want, 'the next block has hue ' + (placed && placed.hue) + ' (picked ' + want + ')')
  return 'Ambil -> Cap, the next tap places hue ' + want
})

await law('N14', 'feedback: every control in 8.2 starts the written number of sound sources with sound on and changes what the page shows within 100 ms; sound off: 0 sources', async () => {
  await fresh(1000, 657)
  await tap(0, 2); await tap(1, 2)
  await page.evaluate(() => {
    globalThis.__starts = 0
    for (const P of [AudioScheduledSourceNode.prototype, AudioBufferSourceNode.prototype]) { /* a buffer source has its own start */ const start = P.start; P.start = function (...a) { globalThis.__starts++; return start.apply(this, a) } }
  })
  const sig = () => page.evaluate(() => JSON.stringify([render_game_to_text(), [...document.querySelectorAll('[aria-pressed],[data-confirm]')].map(e => e.getAttribute('aria-pressed') + e.hasAttribute('data-confirm')), [...document.querySelectorAll('dialog')].map(d => d.open), document.getElementById('notice').textContent, document.getElementById('corak').textContent]))
  const close = () => page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close() })
  const CONTROLS = [['#erase', 1], ['#stamp', 1], ['#pindah', 1], ['#menara', 1], ['#dropper', 1], ['#pan', 1], ['#stamp', 1], ['#grid', 1], ['#grid', 1], ['#zoom-in', 1], ['#zoom-out', 1], ['#centre', 1], ['#left', 1], ['#right', 1], ['#up', 1], ['#down', 1],
    ['#pots button:nth-child(2)', 1], ['#shelf-items button[aria-pressed="false"]', 1], ['#corak', 1], ['#catalogue', 1], ['#save', 1], ['#clear', 1], ['#clear', 2]]
  const run = async on => {
    await page.evaluate(on => { localStorage.setItem('dunia-emosi-sound', on ? 'on' : 'off'); dispatchEvent(new StorageEvent('storage', { key: 'dunia-emosi-sound' })) }, on); await sleep(100)
    const out = []
    for (const [sel, want] of CONTROLS) {
      if (!(await page.$(sel))) { out.push([sel, 'missing']); continue }
      await page.evaluate(() => { globalThis.__starts = 0 })
      const before = await sig()
      const box = await page.$eval(sel, e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })
      await page.touchscreen.tap(box[0], box[1]); await sleep(100)
      const changed = (await sig()) !== before
      await sleep(150)
      out.push([sel, await page.evaluate(() => globalThis.__starts), want, changed])
      await close(); await sleep(60)
    }
    return out
  }
  const on = await run(true), bad = []
  for (const [sel, got, want, changed] of on) { if (got === 'missing') { bad.push(sel + ' missing'); continue } if (got !== want) bad.push(sel + ' ' + got + ' sources (want ' + want + ')'); if (!changed) bad.push(sel + ' no visible change in 100 ms') }
  await tap(0, 2)
  const off = await run(false)
  for (const [sel, got] of off) if (got !== 0 && got !== 'missing') bad.push('sound off: ' + sel + ' ' + got + ' sources')
  need(!bad.length, bad.length + ': ' + bad.slice(0, 12).join('; '))
  return on.length + ' controls: sources as written, each changed the page within 100 ms; sound off 0'
})

// ---- PRD-88 88g: a fall that feels its distance ------------------------------------------------------------------
const soundOn88 = () => page.evaluate(() => { localStorage.setItem('dunia-emosi-sound', 'on'); dispatchEvent(new StorageEvent('storage', { key: 'dunia-emosi-sound' })) })
const tockSpy88 = () => page.evaluate(() => {
  globalThis.__tocks = []
  const start = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (...a) { globalThis.__tocks.push(performance.now()); return start.apply(this, a) }
})
// one 1x1 block floating 1 row (x 0) and one floating 4 rows (x 3), then Jatuh; every frame is sampled
async function fallScene88(motion) {
  await fresh(1000, 657)
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: motion }])
  await press('#stamp'); await tap(0, 1); await tap(3, -2)
  await soundOn88(); await tockSpy88(); await sleep(300)
  return page.evaluate(() => new Promise(done => {
    const t0 = performance.now(), frames = []
    globalThis.__tocks = []
    document.getElementById('jatuh').click()
    const step = () => {
      const s = JSON.parse(render_game_to_text()), t = performance.now() - t0
      frames.push({ t, falling: s.falling, landings: s.landings, squash: s.squash })
      if (t < 1200) requestAnimationFrame(step); else done({ frames, tocks: globalThis.__tocks.map(x => x - t0) })
    }
    requestAnimationFrame(step)
  }))
}
await law('N15', 'Jatuhkan: the 1-row block lands first (landings 1 before 2), the 4-row block by 440 ms, the whole fall with squash <= 720 ms, squash > 0 after a landing, 2 tocks >= 80 ms apart', async () => {
  const { frames, tocks } = await fallScene88('no-preference')
  const at = n => (frames.find(f => f.landings >= n) || {}).t
  const l1 = at(1), l2 = at(2), end = (frames.find(f => f.t > (l2 || 0) && !f.falling && !f.squash) || {}).t, squashed = frames.some(f => f.squash > 0)
  need(l1 !== undefined && l2 !== undefined && l1 < l2, 'landings over time: 1 at ' + l1 + ', 2 at ' + l2)
  need(l1 >= 180 && l1 <= 290 && l2 >= 400 && l2 <= 520, 'landing times ' + Math.round(l1) + ' / ' + Math.round(l2) + ' ms (want about 220 / 440)')
  need(end !== undefined && end <= 720, 'fall and squash end at ' + end)
  need(squashed, 'squash never above 0')
  need(tocks.length === 2 && tocks[1] - tocks[0] >= 80, 'tocks at ' + tocks.map(Math.round).join(', '))
  return 'landings at ' + Math.round(l1) + ' and ' + Math.round(l2) + ' ms, all still at ' + Math.round(end) + ' ms, tocks at ' + tocks.map(Math.round).join(' and ') + ' ms'
})

await law('N23', 'reduced motion: the fall is instant, no squash, one tock; no endless animation on the page, the Karya dialog has no animation; a press still goes down 3 px', async () => {
  const { frames, tocks } = await fallScene88('reduce')
  const moving = frames.filter(f => f.falling || f.squash)
  need(!moving.length, moving.length + ' frames still falling or squashing (first ' + JSON.stringify(moving[0]) + ')')
  need(tocks.length === 1, tocks.length + ' tocks (want 1)')
  const endless = await page.evaluate(() => document.getAnimations().filter(a => a.effect?.getTiming().iterations === Infinity).length)
  need(endless === 0, endless + ' endless animations')
  await pressRaw('#save'); await sleep(50)
  const dlg = await page.evaluate(() => document.querySelector('dialog[open]')?.getAnimations({ subtree: true }).filter(a => a.playState === 'running').length ?? -1)
  need(dlg === 0, 'Karya dialog: ' + dlg + ' running animations')
  await page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close() })
  const b = await page.$eval('#grid', e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })
  const y0 = await page.$eval('#grid', e => e.getBoundingClientRect().top)
  await page.mouse.move(b[0], b[1]); await page.mouse.down(); await sleep(160)   // as N6: headless touch does not set :active
  const y1 = await page.$eval('#grid', e => e.getBoundingClientRect().top)
  await page.mouse.up()
  need(y1 - y0 >= 2.5, 'press moved ' + (y1 - y0).toFixed(1) + ' px')
  return 'instant fall, 0 squash frames, 1 tock, 0 endless animations, Karya still, press ' + (y1 - y0).toFixed(1) + ' px'
})

// ---- N26: the eye. Only with QA_SHOTS=<dir>: 3 sizes x 8 states (+ night at 390x844) saved for a person to look at
if (process.env.QA_SHOTS) await law('N26', 'screenshots: 3 sizes x 8 states and night at 390x844, saved to QA_SHOTS', async () => {
  const dir = process.env.QA_SHOTS, saved = []
  fs.mkdirSync(dir, { recursive: true })
  const shot = async name => { const f = path.join(dir, name + '.png'); await page.screenshot({ path: f }); saved.push(f) }
  const closeAll = () => page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close() })
  for (const [w, h] of [[390, 844], [844, 390], [1280, 800]]) {
    const k = w + 'x' + h
    await fresh(w, h); await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]); await sleep(500)
    await page.evaluate(() => { localStorage.setItem('bengkel-balok-guided', '') }); await shot(k + '-1-first')
    await shot(k + '-2-guide')
    for (const [x, y] of [[0, 2], [1, 2], [0, 1], [1, 1], [0, 0]]) await tap(x, y)
    await sleep(300); await shot(k + '-3-building')
    await press('#erase'); await sleep(200); await shot(k + '-4-erase')
    await press('#stamp'); await tap(3, -2); await tap(4, -1)
    await page.evaluate(() => document.getElementById('jatuh').click()); await sleep(260); await shot(k + '-5-falling')
    await sleep(600)
    await pressRaw('#catalogue'); await sleep(400); await shot(k + '-6-catalogue'); await closeAll()
    await pressRaw('#save'); await sleep(400); await shot(k + '-7-karya'); await closeAll()
    await pressRaw('#wajah'); await sleep(400); await shot(k + '-8-wajah'); await closeAll()
    if (w === 390) { await pressRaw('#night'); await sleep(300); await shot(k + '-9-night'); await pressRaw('#save'); await sleep(400); await shot(k + '-10-night-karya'); await closeAll() }
  }
  return saved.length + ' pictures in ' + dir
})

await browser.close()
const failed = results.filter(([, ok]) => !ok).length
console.log((failed ? 'FAIL ' : 'PASS ') + 'qa-prd88-bengkel-material: ' + (results.length - failed) + '/' + results.length + (errors.length ? ' | errors: ' + errors.slice(0, 3).join(' ; ') : ''))
if (errors.length) console.log('FAIL page errors: ' + errors.length)
process.exit(failed || errors.length ? 1 : 0)
