// PRD-88 gate (Bengkel Balok). Phase 88-0 laws (section 17): N27 limbs touch the body on any shape, N28 more varied
// faces, N29 every choice in a pop-up instead of stepping the shelf left and right. Real touch taps.
// Every law runs even when an earlier one fails.
//   TMPDIR=$HOME/.cache/qa-tmp flock -w 900 /tmp/claude-1000/kereta-browser.lock timeout 600 \
//     env QA_BASE=http://127.0.0.1:<port> [QA_SHOTS=<dir>] node tools/qa-prd88-bengkel-material.mjs
import { createHash } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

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
  const presets = await page.$$eval('#face-presets button', buttons => buttons.map(button => ({ name: button.textContent, png: button.querySelector('canvas').toDataURL() })))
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

await browser.close()
const failed = results.filter(([, ok]) => !ok).length
console.log((failed ? 'FAIL ' : 'PASS ') + 'qa-prd88-bengkel-material: ' + (results.length - failed) + '/' + results.length + (errors.length ? ' | errors: ' + errors.slice(0, 3).join(' ; ') : ''))
if (errors.length) console.log('FAIL page errors: ' + errors.length)
process.exit(failed || errors.length ? 1 : 0)
