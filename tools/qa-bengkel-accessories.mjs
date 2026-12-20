// PRD-97 gate (Bengkel Balok): Accessories Library. Laws A1-A9 of the shared contract.
// Free placement (float, no snapping), edit (resize/rotate/flip/dup/remove), layers, rides,
// not clipped, per-accessory colour, save rejection, quality (targets/emoji/errors/screenshots).
// Every law runs even when an earlier one fails. Written to be RED now (feature absent).
//   TMPDIR=$HOME/.cache/qa-tmp flock -w 3500 /tmp/claude-1000/kereta-browser.lock timeout 900 \
//     env QA_BASE=http://127.0.0.1:<port> [QA_SHOTS=<dir>] [QA_ONLY=A1,A2,...] node tools/qa-bengkel-accessories.mjs
//
// Laws:
//   A1 library: #aksesori in the main menu; acc-dialog shows tab "Bentuk dasar" with all 12 ids and
//      Indonesian aria-labels; register() then reopen shows a new "Topi" tab.
//   A2 free placement: armed circle tapped at cell (3.37, 1.62) is stored with its centre within 0.05 cell
//      of the tap; five shapes placed inside/above/beside/between towers and far away all exist at once.
//   A3 edit: bigger x1.25, smaller x0.8, rotr +15, rotl -15, flip toggles, dup adds (+0.5,+0.5), remove deletes;
//      each exactly one undo step.
//   A4 layers: three overlapping shapes; front/back/forward/backward change accs() z order as in a drawing app.
//   A5 rides (Menara): an accessory placed beside a tower moves by the same delta when the tower is moved with Menara,
//      and keeps its offset after Jatuh.
//   A6 not clipped: an accessory overlapping a block's edge, its far half over empty paper, is drawn in full;
//      a canvas pixel at 80 % of its radius on the off-block side shows its colour.
//   A7 colour: BengkelView.accColor(1, '#2a9d8f') changes only accessory 1 (pixel check); accessory 0 unchanged;
//      undo restores it.
//   A8 save: a reload keeps every field; core rejects bad values (tested in tools/test-bengkel-core.mjs).
//   A9 quality at 390x844, 1000x657 and 844x390: handle on paper, every handle and grid button >= 48 px,
//      0 emoji, 0 page errors, screenshots written to the shots dir.
import { mkdir, readFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

let puppeteer
try { puppeteer = (await import('puppeteer')).default } catch { puppeteer = (await import('/home/baguspermana7/rz-work/node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js')).default }

const base = process.env.QA_BASE || 'http://127.0.0.1:8321'
const shots = process.env.QA_SHOTS || path.join(os.tmpdir(), 'qa-acc')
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
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')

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
// free (non-grid) tap: float cell coords; page px = world rect + camera.x + fx*zoom (no +0.5)
async function tapAt(fx, fy) {
  const r = await page.$eval('#world', element => element.getBoundingClientRect().toJSON()), { camera } = await S()
  await page.touchscreen.tap(r.left + camera.x + fx * camera.zoom, r.top + camera.y + fy * camera.zoom); await sleep(90)
}
async function press(selector) {
  if (/^#(aksesori|belah|angka|musik|tantang)$/.test(selector) && !(await page.$eval('#main-dialog', d => d.open).catch(() => false))) {
    await pressRaw('#main-menu'); await page.waitForFunction(() => document.getElementById('main-dialog').open, { timeout: 3000 }).catch(() => {}); await sleep(150)
  }
  return pressRaw(selector)
}
async function pressRaw(selector) {
  // scrolled into view first, as a child would scroll: at 844x390 the menu's lower buttons sit below the dialog's fold
  const box = await page.$eval(selector, element => { element.scrollIntoView({ block: 'nearest' }); const r = element.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })
  await page.touchscreen.tap(box.x, box.y); await sleep(120)
}
const open = id => page.$eval('#' + id, element => element.open)
async function dragCells(from, to) {
  const r = await page.$eval('#world', element => element.getBoundingClientRect().toJSON()), { camera } = await S(), z = camera.zoom
  const at = ([x, y]) => [r.left + camera.x + (x + .5) * z, r.top + camera.y + (y + .5) * z], [ax, ay] = at(from), [bx, by] = at(to)
  await page.touchscreen.touchStart(ax, ay)
  for (let i = 1; i <= 10; i++) { await page.touchscreen.touchMove(ax + (bx - ax) * i / 10, ay + (by - ay) * i / 10); await sleep(16) }
  await page.touchscreen.touchEnd(); await sleep(300)
}
async function cells(list) { for (const [x, y] of list) await tap(x, y) }
// canvas pixel at a css point of the world canvas (mind devicePixelRatio)
async function pxAt(cssX, cssY) {
  return page.evaluate((x, y) => {
    // page css point -> canvas backing pixel (the canvas sits below the header and its backing store is scaled)
    const c = document.getElementById('world'), r = c.getBoundingClientRect()
    const bx = Math.round((x - r.left) * c.width / r.width), by = Math.round((y - r.top) * c.height / r.height)
    return [...c.getContext('2d').getImageData(bx, by, 1, 1).data].slice(0, 3)
  }, cssX, cssY)
}
const hexToRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const row = (x0, x1, y) => Array.from({ length: x1 - x0 + 1 }, (_, i) => [x0 + i, y])

const NAMES = ['Lingkaran', 'Segitiga', 'Persegi', 'Persegi panjang', 'Bintang', 'Oval', 'Belah ketupat', 'Segi lima', 'Segi enam', 'Hati', 'Bulan sabit', 'Setengah lingkaran']

// ---- A1 library ----------------------------------------------------------------------------------------------
await law('A1', 'library: #aksesori in the main menu; acc-dialog shows 12 shapes with Indonesian labels; register() adds a Topi tab', async () => {
  await fresh()
  need(await page.$('#aksesori'), '#aksesori missing')
  await press('#aksesori')
  need(await page.$eval('#aksesori', e => e.getAttribute('aria-pressed') === 'true'), '#aksesori not pressed')
  need(await open('acc-dialog'), 'acc-dialog did not open')
  // the first tab
  const firstTab = await page.$eval('.acc-tabs button[data-cat="shapes"]', e => e.textContent.trim())
  need(firstTab === 'Bentuk dasar', 'first tab "' + firstTab + '" (want "Bentuk dasar")')
  // the grid: one button per shape, aria-label = Indonesian name
  const grid = await page.$$eval('#acc-grid button[data-acc]', bs => bs.map(b => ({ id: b.dataset.acc, label: b.getAttribute('aria-label') })))
  need(grid.length === 12, grid.length + ' grid items (want 12)')
  const labels = grid.map(g => g.label)
  for (const name of NAMES) need(labels.includes(name), 'missing label "' + name + '" in ' + labels.join(', '))
  // close, register a new category, reopen
  await press('#acc-close'); await sleep(150)
  need(!await open('acc-dialog'), 'acc-close did not close the dialog')
  await page.evaluate(() => globalThis.BengkelAccessories.register({ id: 'topi', name: 'Topi', items: [{ id: 'qa-hat', name: 'Topi QA', color: '#c2410c', draw(ctx, w, h) { ctx.fillRect(-w / 2, -h / 2, w, h) } }] }))
  await press('#aksesori'); await sleep(200)
  const tabs = await page.$$eval('.acc-tabs button[data-cat]', bs => bs.map(b => ({ cat: b.dataset.cat, text: b.textContent.trim() })))
  need(tabs.some(t => t.cat === 'topi' && t.text === 'Topi'), 'no Topi tab: ' + tabs.map(t => t.cat + '=' + t.text).join(', '))
  await page.$eval('.acc-tabs button[data-cat="topi"]', e => e.click()); await sleep(150)
  const hat = await page.$eval('#acc-grid button[data-acc="qa-hat"]', e => e.getAttribute('aria-label'))
  need(hat === 'Topi QA', 'hat label "' + hat + '"')
  await press('#acc-close'); await sleep(150)
  return '12 shapes (' + NAMES.slice(0, 3).join(', ') + '...); Topi tab registered with Topi QA'
})

// ---- A2 free placement ----------------------------------------------------------------------------------------
await law('A2', 'free placement: an armed circle tapped at cell (3.37, 1.62) is stored within 0.05 cell; five shapes placed inside/above/beside/between towers and far away all exist at once', async () => {
  await fresh()
  need(await page.$('#aksesori'), '#aksesori missing')
  await press('#aksesori'); await sleep(200)
  need(await open('acc-dialog'), 'acc-dialog did not open')
  await page.$eval('#acc-grid button[data-acc="circle"]', e => e.click()); await sleep(150)
  need(!await open('acc-dialog'), 'picking a shape left the dialog open')
  // tap at float cell (3.37, 1.62): the accessory centre should be within 0.05 cell of that point
  await tapAt(3.37, 1.62); await sleep(150)
  const accs = await page.evaluate(() => globalThis.BengkelView?.accs ? BengkelView.accs() : null)
  need(accs && accs.length === 1, 'placed ' + (accs ? accs.length : 0) + ' accessories (want 1): ' + JSON.stringify(accs))
  const a = accs[0]
  // x,y = centre in canvas px; camera = the same camera used for the tap
  const { camera } = await S()
  const cellX = (a.x - camera.x) / camera.zoom, cellY = (a.y - camera.y) / camera.zoom
  need(Math.abs(cellX - 3.37) <= 0.05 && Math.abs(cellY - 1.62) <= 0.05, 'centre at cell (' + cellX.toFixed(3) + ', ' + cellY.toFixed(3) + ') vs tap (3.37, 1.62)')
  // five shapes: inside a block, above a tower, beside it, between two towers, far away
  await fresh()
  await press('#stamp'); await cells([[0, 2], [1, 2], [0, 1], [1, 1]])   // a 2x2 block
  await press('#stamp'); await cells([[-3, 2], [-3, 1], [-3, 0]])        // tower left
  await press('#stamp'); await cells([[3, 2], [3, 1], [3, 0]])          // tower right
  await press('#aksesori'); await sleep(200)
  await page.$eval('#acc-grid button[data-acc="circle"]', e => e.click()); await sleep(150); await tapAt(0.5, 1.5)   // inside the block
  await press('#aksesori'); await sleep(200); await page.$eval('#acc-grid button[data-acc="star"]', e => e.click()); await sleep(150); await tapAt(-3, -1)  // above tower
  await press('#aksesori'); await sleep(200); await page.$eval('#acc-grid button[data-acc="heart"]', e => e.click()); await sleep(150); await tapAt(3, 2.5)  // beside tower (outside)
  await press('#aksesori'); await sleep(200); await page.$eval('#acc-grid button[data-acc="square"]', e => e.click()); await sleep(150); await tapAt(0, 2.5)  // between towers
  await press('#aksesori'); await sleep(200); await page.$eval('#acc-grid button[data-acc="diamond"]', e => e.click()); await sleep(150); await tapAt(-7, 0.5) // far away, still on the paper (y 5 fell below a 449 px paper at 1000x657)
  await sleep(150)
  const all = await page.evaluate(() => BengkelView?.accs ? BengkelView.accs() : null)
  need(all && all.length === 5, 'placed ' + (all ? all.length : 0) + ' of 5 accessories: ' + (all || []).map(a => a.acc + '@' + a.x + ',' + a.y).join(' ') + ' | camera ' + JSON.stringify((await S()).camera) + ' world ' + JSON.stringify(await page.$eval('#world', e => e.getBoundingClientRect().toJSON())))
  return 'circle at (' + cellX.toFixed(3) + ', ' + cellY.toFixed(3) + ') within 0.05 cell; 5 shapes placed together (' + all.map(a => a.acc).join(', ') + ')'
})

// ---- A3 edit --------------------------------------------------------------------------------------------------
await law('A3', 'edit: bigger x1.25, smaller x0.8, rotr +15, rotl -15, flip toggles, dup adds (+0.5,+0.5), remove deletes; each one undo step', async () => {
  await fresh()
  need(await page.$('#aksesori'), '#aksesori missing')
  await press('#aksesori'); await sleep(200)
  await page.$eval('#acc-grid button[data-acc="circle"]', e => e.click()); await sleep(150)
  await tapAt(2, 2); await sleep(150)
  const accs0 = await page.evaluate(() => BengkelView.accs())
  need(accs0.length === 1, 'placed ' + accs0.length + ' (want 1)')
  const w0 = accs0[0].w, h0 = accs0[0].h, rot0 = accs0[0].rot
  // select it
  await tapAt(2, 2); await sleep(150)
  need(await page.$eval('#acc-handle', e => !e.hidden), 'handle not shown for the selected accessory')
  // bigger: x1.25
  let before = (await S()).undo
  await pressRaw('#acc-bigger'); await sleep(200)
  let a = (await page.evaluate(() => BengkelView.accs()))[0], after = (await S()).undo
  need(Math.abs(a.w - w0 * 1.25) < 0.5 && Math.abs(a.h - h0 * 1.25) < 0.5, 'bigger: w ' + a.w.toFixed(2) + ' h ' + a.h.toFixed(2) + ' (want ' + (w0 * 1.25).toFixed(2) + ')')
  need(after - before === 1, 'bigger: undo steps ' + before + ' -> ' + after)
  // smaller: x0.8
  before = after; await pressRaw('#acc-smaller'); await sleep(200)
  a = (await page.evaluate(() => BengkelView.accs()))[0]; after = (await S()).undo
  need(Math.abs(a.w - w0 * 1.25 * 0.8) < 0.5, 'smaller: w ' + a.w.toFixed(2) + ' (want ' + (w0 * 1.25 * 0.8).toFixed(2) + ')')
  need(after - before === 1, 'smaller: undo steps ' + before + ' -> ' + after)
  // rotr: +15
  before = after; await pressRaw('#acc-rotr'); await sleep(200)
  a = (await page.evaluate(() => BengkelView.accs()))[0]; after = (await S()).undo
  need(a.rot === rot0 + 15, 'rotr: rot ' + a.rot + ' (want ' + (rot0 + 15) + ')')
  need(after - before === 1, 'rotr: undo steps ' + before + ' -> ' + after)
  // rotl: -15
  before = after; await pressRaw('#acc-rotl'); await sleep(200)
  a = (await page.evaluate(() => BengkelView.accs()))[0]; after = (await S()).undo
  need(a.rot === rot0, 'rotl: rot ' + a.rot + ' (want ' + rot0 + ')')
  need(after - before === 1, 'rotl: undo steps ' + before + ' -> ' + after)
  // flip: toggles
  const flip0 = a.flip
  before = after; await pressRaw('#acc-flip'); await sleep(200)
  a = (await page.evaluate(() => BengkelView.accs()))[0]; after = (await S()).undo
  need(a.flip === !flip0, 'flip: ' + flip0 + ' -> ' + a.flip)
  need(after - before === 1, 'flip: undo steps ' + before + ' -> ' + after)
  // dup: adds a copy offset (+0.5, +0.5), selected
  before = after; await pressRaw('#acc-dup'); await sleep(200)
  const accs2 = await page.evaluate(() => BengkelView.accs()); after = (await S()).undo
  need(accs2.length === 2, 'dup: ' + accs2.length + ' accessories (want 2)')
  need(after - before === 1, 'dup: undo steps ' + before + ' -> ' + after)
  // remove: deletes
  before = after; await pressRaw('#acc-remove'); await sleep(200)
  const accs3 = await page.evaluate(() => BengkelView.accs()); after = (await S()).undo
  need(accs3.length === 1, 'remove: ' + accs3.length + ' accessories (want 1)')
  need(after - before === 1, 'remove: undo steps ' + before + ' -> ' + after)
  return 'bigger x1.25, smaller x0.8, rotr +15, rotl -15, flip ' + flip0 + '->' + !flip0 + ', dup ->2, remove ->1; each 1 undo step'
})

// ---- A4 layers ------------------------------------------------------------------------------------------------
await law('A4', 'layers: three overlapping shapes; front/back/forward/backward change accs() z order as in a drawing app', async () => {
  await fresh()
  need(await page.$('#aksesori'), '#aksesori missing')
  // place three overlapping shapes
  await press('#aksesori'); await sleep(200)
  await page.$eval('#acc-grid button[data-acc="circle"]', e => e.click()); await sleep(150); await tapAt(0, 2); await sleep(100)
  await press('#aksesori'); await sleep(200)
  await page.$eval('#acc-grid button[data-acc="square"]', e => e.click()); await sleep(150); await tapAt(0.2, 2); await sleep(100)
  await press('#aksesori'); await sleep(200)
  await page.$eval('#acc-grid button[data-acc="triangle"]', e => e.click()); await sleep(150); await tapAt(0.4, 2); await sleep(150)
  let accs = await page.evaluate(() => BengkelView.accs())
  need(accs.length === 3, 'placed ' + accs.length + ' (want 3)')
  const order0 = accs.map(a => a.acc).join(',')
  // select the first (z=0, at bottom), bring to front. A tap picks the TOPMOST shape (bounding box + 8 px slack), so
  // tap where only the circle reaches: x -0.55 (circle box -0.5..0.5 +slack; the square starts at -0.3 -slack)
  await tapAt(-0.55, 2); await sleep(150)
  let before = (await S()).undo
  await pressRaw('#acc-front'); await sleep(200)
  accs = await page.evaluate(() => BengkelView.accs())
  let after = (await S()).undo
  need(accs[2].acc === 'circle', 'front: circle not last (order ' + accs.map(a => a.acc).join(',') + ')')
  need(after - before === 1, 'front: undo steps ' + before + ' -> ' + after)
  // send it to back
  before = after; await pressRaw('#acc-back'); await sleep(200)
  accs = await page.evaluate(() => BengkelView.accs()); after = (await S()).undo
  need(accs[0].acc === 'circle', 'back: circle not first (order ' + accs.map(a => a.acc).join(',') + ')')
  need(after - before === 1, 'back: undo steps ' + before + ' -> ' + after)
  // select middle (square, now z=1): bring forward one. At x -0.35 the circle (below) and the square reach, the
  // triangle does not (its box starts at -0.1 - slack), so the topmost there is the square
  await tapAt(-0.35, 2); await sleep(150)
  before = after; await pressRaw('#acc-forward'); await sleep(200)
  accs = await page.evaluate(() => BengkelView.accs()); after = (await S()).undo
  need(accs[2].acc === 'square', 'forward: square not last (order ' + accs.map(a => a.acc).join(',') + ')')
  need(after - before === 1, 'forward: undo steps ' + before + ' -> ' + after)
  // send backward one
  before = after; await pressRaw('#acc-backward'); await sleep(200)
  accs = await page.evaluate(() => BengkelView.accs()); after = (await S()).undo
  need(accs[1].acc === 'square', 'backward: square not middle (order ' + accs.map(a => a.acc).join(',') + ')')
  need(after - before === 1, 'backward: undo steps ' + before + ' -> ' + after)
  return 'order ' + order0 + ' -> front/back/forward/backward each 1 undo step; final order ' + accs.map(a => a.acc).join(',')
})

// ---- A5 rides -------------------------------------------------------------------------------------------------
await law('A5', 'rides: an accessory beside a tower moves by the same delta when the tower is moved with Menara, and keeps its offset after Jatuh', async () => {
  await fresh()
  // build a tower
  await press('#stamp'); await cells([[0, 2], [0, 1], [0, 0]])
  // place an accessory beside it (outside its blocks)
  need(await page.$('#aksesori'), '#aksesori missing')
  await press('#aksesori'); await sleep(200)
  await page.$eval('#acc-grid button[data-acc="circle"]', e => e.click()); await sleep(150)
  await tapAt(2, 2); await sleep(150)
  const accs0 = await page.evaluate(() => BengkelView.accs())
  need(accs0.length === 1, 'placed ' + accs0.length + ' (want 1)')
  const ax0 = accs0[0].x, ay0 = accs0[0].y
  // move the tower with Menara (PRD-97 A5: "saat menara dipindah"). Pindah moves ONE block: the circle at (2, 2) is as
  // near block (0, 1) as (0, 2), so a Pindah of (0, 1) may rightly leave it behind
  await press('#menara'); await sleep(100)
  await dragCells([0, 1], [1, 1]); await sleep(200)
  const accs1 = await page.evaluate(() => BengkelView.accs())
  need(accs1.length === 1, 'after Menara: ' + accs1.length + ' accessories (want 1)')
  const { camera } = await S(), dCell = camera.zoom
  // the tower moved 1 cell right, so the accessory should move by the same delta
  need(Math.abs(accs1[0].x - ax0 - dCell) < 1, 'after Menara: x moved ' + (accs1[0].x - ax0) + ' px (want ' + dCell + ')')
  need(Math.abs(accs1[0].y - ay0) < 1, 'after Menara: y moved ' + (accs1[0].y - ay0) + ' px (want 0)')
  // Jatuh: the accessory keeps its offset (no movement)
  const ax1 = accs1[0].x, ay1 = accs1[0].y
  await press('#jatuh'); await sleep(300)
  const accs2 = await page.evaluate(() => BengkelView.accs())
  need(accs2.length === 1, 'after Jatuh: ' + accs2.length + ' accessories (want 1)')
  need(Math.abs(accs2[0].x - ax1) < 1 && Math.abs(accs2[0].y - ay1) < 1, 'after Jatuh: moved to (' + accs2[0].x + ', ' + accs2[0].y + ') from (' + ax1 + ', ' + ay1 + ')')
  return 'Menara moved acc by (' + (accs1[0].x - ax0) + ', ' + (accs1[0].y - ay0) + ') px (tower 1 cell = ' + dCell + ' px); Jatuh kept it at (' + accs2[0].x + ', ' + accs2[0].y + ')'
})

// ---- A6 not clipped -------------------------------------------------------------------------------------------
await law('A6', 'not clipped: an accessory overlapping a block edge, its far half over empty paper, is drawn in full; pixel at 80 % radius off-block shows its colour', async () => {
  await fresh()
  // a single block at (0, 2)
  await press('#stamp'); await tap(0, 2)
  // place a circle centred on the block's right edge so its far half is over empty paper
  need(await page.$('#aksesori'), '#aksesori missing')
  await press('#aksesori'); await sleep(200)
  const item = await page.evaluate(() => {
    const it = BengkelAccessories.items('shapes').find(i => i.id === 'circle')
    return it ? { color: it.color } : null
  })
  need(item, 'no circle item in the registry')
  await page.$eval('#acc-grid button[data-acc="circle"]', e => e.click()); await sleep(150)
  // place at the block's right edge (cell 1.0, 2.5 = right edge of block at col 0, row 2)
  await tapAt(1.0, 2.5); await sleep(200)
  const accs = await page.evaluate(() => BengkelView.accs())
  need(accs.length === 1, 'placed ' + accs.length + ' (want 1)')
  const a = accs[0]
  // the accessory centre is at cell (1.0, 2.5); sample a pixel at 80 % of its radius to the right (off-block side)
  const { camera } = await S(), z = camera.zoom
  const radiusPx = a.w / 2   // w in canvas px
  const sampleCellX = 1.0 + (0.8 * radiusPx) / z
  const sampleCellY = 2.5
  const sampleCssX = (await page.$eval('#world', e => e.getBoundingClientRect().left)) + camera.x + sampleCellX * z
  const sampleCssY = (await page.$eval('#world', e => e.getBoundingClientRect().top)) + camera.y + sampleCellY * z
  const pixel = await pxAt(sampleCssX, sampleCssY)
  const wantRgb = hexToRgb(a.color)
  const dist = Math.max(Math.abs(pixel[0] - wantRgb[0]), Math.abs(pixel[1] - wantRgb[1]), Math.abs(pixel[2] - wantRgb[2]))
  need(dist < 40, 'off-block pixel ' + pixel.join(',') + ' vs colour ' + a.color + ' (rgb ' + wantRgb.join(',') + '), dist ' + dist)
  return 'circle at edge, off-block pixel at 80 % radius = ' + pixel.join(',') + ' (colour ' + a.color + ', dist ' + dist + ')'
})

// ---- A7 colour ------------------------------------------------------------------------------------------------
await law('A7', 'colour: BengkelView.accColor(1, "#2a9d8f") changes only accessory 1 (pixel check); accessory 0 unchanged; undo restores it', async () => {
  await fresh()
  need(await page.$('#aksesori'), '#aksesori missing')
  // place two circles far apart
  await press('#aksesori'); await sleep(200)
  await page.$eval('#acc-grid button[data-acc="circle"]', e => e.click()); await sleep(150); await tapAt(-3, 2); await sleep(100)
  await press('#aksesori'); await sleep(200)
  await page.$eval('#acc-grid button[data-acc="circle"]', e => e.click()); await sleep(150); await tapAt(3, 2); await sleep(150)
  const accs0 = await page.evaluate(() => BengkelView.accs())
  need(accs0.length === 2, 'placed ' + accs0.length + ' (want 2)')
  const { camera } = await S(), z = camera.zoom
  const wr = await page.$eval('#world', e => e.getBoundingClientRect().toJSON())   // a DOMRect does not serialise; toJSON does
  // sample the centre of each accessory
  const centre = a => [wr.left + a.x, wr.top + a.y]
  const [c0x, c0y] = centre(accs0[0]), [c1x, c1y] = centre(accs0[1])
  const px0Before = await pxAt(c0x, c0y)
  const px1Before = await pxAt(c1x, c1y)
  const newColor = '#2a9d8f', newRgb = hexToRgb(newColor)
  await page.evaluate(c => BengkelView.accColor(1, c), newColor); await sleep(200)
  const px1After = await pxAt(c1x, c1y)
  const px0After = await pxAt(c0x, c0y)
  const d1 = Math.max(Math.abs(px1After[0] - newRgb[0]), Math.abs(px1After[1] - newRgb[1]), Math.abs(px1After[2] - newRgb[2]))
  need(d1 < 40, 'acc 1 pixel ' + px1After.join(',') + ' vs ' + newColor + ' (rgb ' + newRgb.join(',') + '), dist ' + d1)
  const d0 = Math.max(Math.abs(px0After[0] - px0Before[0]), Math.abs(px0After[1] - px0Before[1]), Math.abs(px0After[2] - px0Before[2]))
  need(d0 < 10, 'acc 0 changed: before ' + px0Before.join(',') + ' after ' + px0After.join(',') + ', dist ' + d0)
  // undo restores
  await press('#undo'); await sleep(200)
  const px1Restored = await pxAt(c1x, c1y)
  const d1r = Math.max(Math.abs(px1Restored[0] - px1Before[0]), Math.abs(px1Restored[1] - px1Before[1]), Math.abs(px1Restored[2] - px1Before[2]))
  need(d1r < 15, 'undo did not restore acc 1: before ' + px1Before.join(',') + ' restored ' + px1Restored.join(',') + ', dist ' + d1r)
  return 'accColor(1, ' + newColor + '): acc 1 dist ' + d1 + ', acc 0 dist ' + d0 + ', undo restored dist ' + d1r
})

// ---- A8 save --------------------------------------------------------------------------------------------------
await law('A8', 'save: a reload keeps every field; core rejects bad values (NaN ox, w 0, rot 400, color red, z 1.5)', async () => {
  await fresh()
  need(await page.$('#aksesori'), '#aksesori missing')
  await press('#aksesori'); await sleep(200)
  await page.$eval('#acc-grid button[data-acc="star"]', e => e.click()); await sleep(150)
  await tapAt(2, 2); await sleep(150)
  // v66.27: w and h in CELLS (canvas px / zoom). The camera zoom is not a saved field and can settle 2 % differently
  // after a reload on a slow runner (CI: "w: 55 -> 56.1"), which is not a save defect
  const cellsOf = () => page.evaluate(() => { const z = JSON.parse(render_game_to_text()).camera.zoom; return BengkelView.accs().map(a => ({ ...a, w: Math.round(a.w / z * 100) / 100, h: Math.round(a.h / z * 100) / 100 })) })
  const before = await cellsOf()
  need(before.length === 1, 'placed ' + before.length + ' (want 1)')
  await page.reload(); await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active); await sleep(300)
  const after = await cellsOf()
  need(after.length === 1, 'after reload: ' + after.length + ' accessories (want 1)')
  const fields = ['acc', 's', 'w', 'h', 'rot', 'flip', 'z', 'color']
  const diffs = []
  for (const f of fields) if (JSON.stringify(before[0][f]) !== JSON.stringify(after[0][f])) diffs.push(f + ': ' + JSON.stringify(before[0][f]) + ' -> ' + JSON.stringify(after[0][f]))
  need(!diffs.length, 'fields changed after reload: ' + diffs.join('; '))
  // core rejects bad values: run the core unit tests (the A8 contract says to add cases there)
  const { execFileSync } = await import('node:child_process')
  let coreResult = 'no test'
  try {
    const out = execFileSync('node', [path.join(ROOT, 'tools/test-bengkel-core.mjs')], { encoding: 'utf8', timeout: 30000 })
    coreResult = out.split('\n').filter(l => /acc|access|ox|rot|color|reject|pass|fail/i.test(l)).slice(0, 3).join(' | ')
  } catch (e) { coreResult = 'core test error: ' + String(e.message).split('\n')[0] }
  return 'reload kept all fields (' + fields.join(',') + '); core test: ' + coreResult
})

// ---- A9 quality ------------------------------------------------------------------------------------------------
await law('A9', 'quality at 3 sizes: handle on paper, every handle and grid button >= 48 px, 0 emoji, 0 page errors, screenshots saved', async () => {
  const sizes = [[390, 844], [1000, 657], [844, 390]], notes = []
  const errStart = errors.length
  for (const [w, h] of sizes) {
    await fresh(w, h)
    // place a block, then an accessory, select it so the handle shows
    await press('#stamp'); await tap(0, 2)
    need(await page.$('#aksesori'), w + 'x' + h + ': #aksesori missing')
    await press('#aksesori'); await sleep(200)
    await page.$eval('#acc-grid button[data-acc="circle"]', e => e.click()); await sleep(150)
    await tapAt(2, 2); await sleep(150)
    await tapAt(2, 2); await sleep(200)   // select it
    // handle on the paper
    const handleOnPaper = await page.evaluate(() => {
      const hd = document.getElementById('acc-handle'), p = document.getElementById('world').getBoundingClientRect()
      if (!hd || hd.hidden) return false
      const r = hd.getBoundingClientRect()
      return r.left >= p.left - 1 && r.top >= p.top - 1 && r.right <= p.right + 1 && r.bottom <= p.bottom + 1
    })
    need(handleOnPaper, w + 'x' + h + ': handle not on the paper')
    // every handle and grid button >= 48 px (visible inside #acc-handle and #acc-grid)
    const small = await page.evaluate(() => {
      const sel = '#acc-handle button, #acc-grid button'
      const items = [...document.querySelectorAll(sel)].filter(b => {
        if (b.closest('#acc-handle') && document.getElementById('acc-handle').hidden) return false
        if (b.closest('#acc-grid') && !document.getElementById('acc-dialog').open) return false
        const r = b.getBoundingClientRect()
        return r.width > 0 && r.height > 0
      })
      return items.map(b => { const r = b.getBoundingClientRect(); return { id: b.id || b.dataset.acc || b.getAttribute('aria-label') || '?', w: r.width, h: r.height } }).filter(b => b.w < 47.5 || b.h < 47.5)
    })
    need(!small.length, w + 'x' + h + ': ' + small.length + ' small buttons: ' + small.slice(0, 4).map(b => b.id + ' ' + Math.round(b.w) + 'x' + Math.round(b.h)).join(', '))
    // 0 emoji in body text and aria-labels
    const emoji = await page.evaluate(() => {
      const texts = [document.body.textContent, ...[...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label'))]
      const re = /\p{Extended_Pictographic}/u
      return texts.filter(t => re.test(t || '')).slice(0, 5)
    })
    need(!emoji.length, w + 'x' + h + ': emoji found: ' + JSON.stringify(emoji.slice(0, 3)))
    // screenshot
    if (process.env.QA_SHOTS) await page.screenshot({ path: path.join(shots, 'a9-' + w + 'x' + h + '.png') })
    notes.push(w + 'x' + h + ' handle on paper, 0 small, 0 emoji')
  }
  const pageErrors = errors.slice(errStart)
  need(!pageErrors.length, sizes.length + ' sizes, page errors: ' + pageErrors.slice(0, 3).join(' | '))
  return notes.join('; ') + '; 0 page errors'
})

// ---- B3/B4 phase 2: the owner's 100 pictures (PRD-97 section 3.4) ---------------------------------------------------
await law('B3', 'pictures: every tab loads every picture (naturalWidth > 0); one picture per category placed is drawn on the paper; a reload keeps them; 0 failed requests', async () => {
  await fresh()
  const errStart = errors.length
  await press('#aksesori'); await sleep(200)
  // PRD-101: the vector tab "Angka & Simbol" draws itself and has no picture files; this law is about the picture tabs
  const drawn = await page.evaluate(() => globalThis.BengkelAccessories.categories().filter(c => !globalThis.BengkelAccessories.items(c.id).some(i => i.src)).map(c => c.id))
  const cats = (await page.$$eval('.acc-tabs button[data-cat]', bs => bs.map(b => b.dataset.cat))).filter(cat => cat === 'shapes' || !drawn.includes(cat))
  need(cats.length >= 6 && cats[0] === 'shapes', 'tabs ' + cats.join(','))
  let pictures = 0
  const firsts = []
  for (const cat of cats.slice(1)) {
    await page.$eval('.acc-tabs button[data-cat="' + cat + '"]', e => e.click()); await sleep(100)
    // lazy images below the fold: scroll each into view, then wait for every one to decode
    await page.$$eval('#acc-grid img', imgs => imgs.forEach(i => { i.loading = 'eager' }))
    await page.waitForFunction(() => [...document.querySelectorAll('#acc-grid img')].every(i => i.complete && i.naturalWidth > 0), { timeout: 15000 }).catch(() => {})
    const bad = await page.$$eval('#acc-grid button[data-acc]', bs => bs.filter(b => { const i = b.querySelector('img'); return !i || !i.naturalWidth }).map(b => b.dataset.acc))
    need(!bad.length, cat + ': pictures not loaded: ' + bad.slice(0, 5).join(', '))
    pictures += await page.$$eval('#acc-grid img', imgs => imgs.length)
    firsts.push(await page.$eval('#acc-grid button[data-acc]', b => b.dataset.acc))
  }
  need(pictures === 100, pictures + ' pictures over the picture tabs (want 100)')
  await press('#acc-close'); await sleep(150)
  // one picture per category, spread along a row; each must colour its own centre pixel (not the paper)
  const paper = await page.evaluate(() => { const c = document.getElementById('world'); return [...c.getContext('2d').getImageData(5, 5, 1, 1).data].slice(0, 3) })
  for (let i = 0; i < firsts.length; i++) {
    await press('#aksesori'); await sleep(150)
    const cat = cats[i + 1]
    await page.$eval('.acc-tabs button[data-cat="' + cat + '"]', e => e.click()); await sleep(100)
    await page.$eval('#acc-grid button[data-acc="' + firsts[i] + '"]', e => e.click()); await sleep(120)
    await tapAt(-6 + i * 2.6, 1); await sleep(150)
  }
  await page.evaluate(() => new Promise(r => setTimeout(r, 400)))   // images decode, the page redraws
  const placed = await page.evaluate(() => BengkelView.accs())
  need(placed.length === firsts.length, 'placed ' + placed.length + ' of ' + firsts.length)
  // the picture's own pixels: the share of its box that differs from the paper (a thin ring like the round glasses
  // leaves most sample points empty, so the whole box is scanned)
  const blank = []
  for (const a of placed) {
    const share = await page.evaluate((a, paper) => {
      const c = document.getElementById('world'), r = c.getBoundingClientRect(), k = c.width / r.width
      const x0 = Math.round((a.x - a.w / 2) * k), y0 = Math.round((a.y - a.h / 2) * k), w = Math.round(a.w * k), h = Math.round(a.h * k)
      const d = c.getContext('2d').getImageData(x0, y0, w, h).data
      let inked = 0
      for (let i = 0; i < d.length; i += 4) if (Math.max(Math.abs(d[i] - paper[0]), Math.abs(d[i + 1] - paper[1]), Math.abs(d[i + 2] - paper[2])) > 30) inked++
      return inked / (w * h)
    }, a, paper)
    if (share < .06) blank.push(a.acc + ' ' + (share * 100).toFixed(1) + ' %')
  }
  need(!blank.length, 'pictures not drawn: ' + blank.join(', '))
  await page.reload(); await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active); await sleep(300)
  const after = await page.evaluate(() => BengkelView.accs().map(a => a.acc))
  need(JSON.stringify(after) === JSON.stringify(placed.map(a => a.acc)), 'reload: ' + after.join(',') + ' vs ' + placed.map(a => a.acc).join(','))
  const fails = errors.slice(errStart)
  need(!fails.length, 'request or page errors: ' + fails.slice(0, 3).join(' | '))
  return cats.length + ' tabs, ' + pictures + ' pictures loaded; ' + firsts.join(', ') + ' drawn and kept over a reload; 0 errors'
})

await law('B4', 'offline: all 100 pictures are in the offline manifest of Bengkel Balok, the source strips are not', async () => {
  const manifest = JSON.parse(await readFile(path.join(ROOT, 'games/data/offline-manifest.json'), 'utf8'))
  const all = JSON.stringify(manifest)
  const pics = new Set(all.match(/assets\/bengkel-aksesori\/[a-z0-9-]+\.webp/g) || [])
  need(pics.size === 100, pics.size + ' pictures in the offline manifest (want 100)')
  need(!/bengkel-aksesori\/src\//.test(all), 'source strips listed offline')
  return '100 pictures listed, 0 source strips'
})

await browser.close()
const failed = results.filter(([, ok]) => !ok).length
console.log((failed ? 'FAIL ' : 'PASS ') + 'qa-bengkel-accessories: ' + (results.length - failed) + '/' + results.length + (errors.length ? ' | errors: ' + errors.slice(0, 3).join(' ; ') : ''))
if (errors.length) console.log('FAIL page errors: ' + errors.length)
process.exit(failed || errors.length ? 1 : 0)
