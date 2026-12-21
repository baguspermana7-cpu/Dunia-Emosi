// PRD-101 gate (Bengkel Balok): Angka & Simbol in the Accessories Library, and the animated version when a shape
// carries a custom face. Written from the PRD contract, RED on the tree before the feature.
//   TMPDIR=$HOME/.cache/qa-tmp flock -w 3500 /tmp/claude-1000/kereta-browser.lock timeout 900 \
//     env QA_BASE=http://127.0.0.1:<port> [QA_SHOTS=<dir>] [QA_ONLY=Y1,Y2,...] node tools/qa-prd101-bengkel-simbol.mjs
//
// Laws:
//   Y1  library: tab "Angka & Simbol", 21 items with the exact ids and Indonesian names.
//   Y2  placeable: every one of the 21 is placed by REAL taps (menu, tab, item, paper) and lands under the finger.
//   Y3  glyph geometry, read from pixels: ink edge is dark (no white), the shape is inside its box, it fills >= 12 %
//       at three zooms, its holes are the holes the symbol has (0: 1, 8: 2, infinity: 2, ...), each sign passes its own
//       point tests, and each digit is closer to the Nunito digit of the same name than to any other digit.
//   Y4  a face attaches to a shape with the real Wajah tool: no new stamp, face.parts on the shape, one undo step.
//   Y5  a face on a shape animates (frames differ: blink and breath), the eyes follow the finger.
//   Y5b under reduced motion the shape is gentler, not absent (owner rule, PRD-104/105, v66.29): it still breathes and
//       sways, at most half of the normal movement (+1 px: edges are read in whole pixels), and the blink still swaps in.
//       Before v66.29 this law demanded a fixed silhouette and <= 14 renders a second.
//   Y6  saved and restored byte for byte (stamps and the stored string); a bad face is dropped, the work is kept.
//   Y7  "Lepas wajah" removes the face in one undo step; it shows only on a shape that has a face.
//   Y8  quality at 390x844, 1000x657, 844x390: handle on paper, buttons >= 48 px, 0 emoji, no "bounce"/"spring" in
//       child-facing text, screenshots written and contact sheet of all 21 at 3 zooms.
//   Y9  0 page errors and 0 4xx over the whole run.
import { mkdir, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

let puppeteer
try { puppeteer = (await import('puppeteer')).default } catch { puppeteer = (await import('/home/baguspermana7/rz-work/node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js')).default }

const base = process.env.QA_BASE || 'http://127.0.0.1:8776'
const shots = process.env.QA_SHOTS || path.join(os.tmpdir(), 'qa-simbol')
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

const IDS = ['sym-1', 'sym-2', 'sym-3', 'sym-4', 'sym-5', 'sym-6', 'sym-7', 'sym-8', 'sym-9', 'sym-0', 'sym-plus', 'sym-minus', 'sym-times',
  'sym-divide', 'sym-equals', 'sym-less', 'sym-greater', 'sym-dot', 'sym-caret', 'sym-root', 'sym-infinity']
const NAMES = ['Angka satu', 'Angka dua', 'Angka tiga', 'Angka empat', 'Angka lima', 'Angka enam', 'Angka tujuh', 'Angka delapan', 'Angka sembilan', 'Angka nol',
  'Tanda tambah', 'Tanda kurang', 'Tanda kali', 'Tanda bagi', 'Tanda sama dengan', 'Lebih kecil dari', 'Lebih besar dari', 'Titik', 'Pangkat (tanda topi)', 'Akar kuadrat', 'Tak terhingga']

async function fresh(w = 1000, h = 657, reduce = true) {
  await page.setViewport({ width: w, height: h, hasTouch: true })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }])
  await page.goto(url)
  await page.evaluate(() => {
    localStorage.clear()
    localStorage.setItem('dunia-players', JSON.stringify([{ animal: 'qa-alpha' }]))
    localStorage.setItem('dunia-active-slot', '[0]')
    localStorage.setItem('dunia-emosi-sound', 'off')
  })
  await page.goto(url)
  await boot()
}
async function boot() {
  await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
  await sleep(250)
}
const S = () => page.evaluate(() => JSON.parse(render_game_to_text()))
async function pressRaw(selector) {
  const box = await page.$eval(selector, element => { element.scrollIntoView({ block: 'nearest' }); const r = element.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })
  await page.touchscreen.tap(box.x, box.y); await sleep(140)
}
async function press(selector) {
  if (/^#(aksesori|belah|angka|musik|tantang)$/.test(selector) && !(await page.$eval('#main-dialog', d => d.open).catch(() => false))) {
    await pressRaw('#main-menu'); await page.waitForFunction(() => document.getElementById('main-dialog').open, { timeout: 3000 }).catch(() => {}); await sleep(150)
  }
  return pressRaw(selector)
}
const paper = () => page.$eval('#world', element => element.getBoundingClientRect().toJSON())
async function setZoom(n) {
  await page.evaluate(v => { const z = document.getElementById('zoom'); z.value = v; z.dispatchEvent(new Event('input', { bubbles: true })) }, n)
  await sleep(700)
}
// a page point at a fraction of the paper
async function at(fx, fy) { const r = await paper(); return [r.left + r.width * fx, r.top + r.height * fy] }
// the library by real taps: menu, tab, item, then a tap on the paper
async function placeSym(id, fx, fy) {
  await press('#aksesori'); await sleep(200)
  await pressRaw('.acc-tabs button[data-cat="' + (id.startsWith('sym-') ? 'angka-simbol' : 'shapes') + '"]'); await sleep(200)
  await pressRaw('#acc-grid button[data-acc="' + id + '"]'); await sleep(200)
  const [x, y] = await at(fx, fy)
  await page.touchscreen.tap(x, y); await sleep(160)
  return [x, y]
}
const accs = () => page.evaluate(() => BengkelView.accs())
const pagePoint = async a => { const r = await paper(); return [r.left + a.x, r.top + a.y] }
async function faceTool(name = 'Wajah ceria') {
  await pressRaw('#wajah'); await sleep(250)
  if (await page.evaluate(() => document.getElementById('face-dialog').open)) {
    await pressRaw('#face-presets button[aria-label="' + name + '"]')
    await page.waitForFunction(() => !document.getElementById('face-dialog').open); await sleep(250)
  }
  need((await S()).tool === 'face', 'the Wajah tool did not open: ' + (await S()).tool)
}
// Wajah tool + a tap on the shape `index` (drawing order): the face goes onto the shape
async function faceOn(index, name) {
  await faceTool(name)
  const a = (await accs())[index]
  const [x, y] = await pagePoint(a)
  await page.touchscreen.tap(x, y); await sleep(400)
}
async function selectSym(index) {
  await press('#aksesori'); await sleep(200)
  await pressRaw('#acc-close'); await sleep(150)
  need((await S()).tool === 'accessory', 'tool is not accessory')
  const [x, y] = await pagePoint((await accs())[index])
  await page.touchscreen.tap(x, y); await sleep(220)
}

// ---- Y1 ------------------------------------------------------------------------------------------------------
await law('Y1', 'library: tab "Angka & Simbol" with 21 items, exact ids and Indonesian names', async () => {
  await fresh()
  await press('#aksesori')
  const tabs = await page.$$eval('.acc-tabs button[data-cat]', bs => bs.map(b => b.dataset.cat + '=' + b.textContent.trim()))
  need(tabs.includes('angka-simbol=Angka & Simbol'), 'no "Angka & Simbol" tab: ' + tabs.join(', '))
  const items = await page.evaluate(() => globalThis.BengkelAccessories.items('angka-simbol').map(i => i.id + '=' + i.name))
  need(items.length === 21, items.length + ' items (want 21)')
  for (let i = 0; i < 21; i++) need(items.includes(IDS[i] + '=' + NAMES[i]), 'missing ' + IDS[i] + '=' + NAMES[i])
  await pressRaw('.acc-tabs button[data-cat="angka-simbol"]'); await sleep(200)
  const labels = await page.$$eval('#acc-grid button[data-acc]', bs => bs.map(b => b.dataset.acc + '=' + b.getAttribute('aria-label')))
  need(labels.length === 21, labels.length + ' grid buttons (want 21)')
  return 'tab present, 21 items, 21 grid buttons with names'
})

// ---- Y2 ------------------------------------------------------------------------------------------------------
await law('Y2', 'each of the 21 is placed by real taps and lands within .05 cell of the finger', async () => {
  await fresh()
  const worst = []
  for (let i = 0; i < 21; i++) {
    const fx = .09 + (i % 7) * .13, fy = .12 + Math.floor(i / 7) * .16
    const [px, py] = await placeSym(IDS[i], fx, fy)
    const list = await accs(), { camera } = await S()
    need(list.length === i + 1, IDS[i] + ': ' + list.length + ' accessories after the tap (want ' + (i + 1) + ')')
    const a = list.at(-1), [cx, cy] = await pagePoint(a)
    need(a.acc === IDS[i], 'placed ' + a.acc + ' (want ' + IDS[i] + ')')
    const err = Math.hypot(cx - px, cy - py) / camera.zoom
    worst.push(err)
    need(err <= .05, IDS[i] + ' centre is ' + err.toFixed(3) + ' cell from the tap')
  }
  return '21 placed by taps, worst offset ' + Math.max(...worst).toFixed(3) + ' cell'
})

// ---- Y3 ------------------------------------------------------------------------------------------------------
const HOLES = { 'sym-0': 1, 'sym-4': 1, 'sym-6': 1, 'sym-8': 2, 'sym-9': 1, 'sym-infinity': 2 }
// point tests on the FILL mask, (u, v) in the silhouette box: Y = shape colour here, N = no shape colour here
const SIGN = {
  'sym-plus': 'Y.5,.5 Y.2,.5 Y.8,.5 Y.5,.2 Y.5,.8 N.15,.15 N.85,.15 N.15,.85 N.85,.85',
  'sym-minus': 'A>2.2 Y.5,.5 Y.2,.5 Y.8,.5',
  'sym-times': 'Y.5,.5 Y.25,.25 Y.75,.75 Y.25,.75 Y.75,.25 N.5,.12 N.5,.88 N.12,.5 N.88,.5',
  'sym-divide': 'Y.5,.5 Y.2,.5 Y.8,.5 Y.5,.13 Y.5,.87 N.5,.3 N.5,.7',
  'sym-equals': 'Y.5,.18 Y.5,.82 Y.2,.18 Y.8,.82 N.5,.5',
  'sym-less': 'Y.18,.5 Y.8,.14 Y.8,.86 N.8,.5 N.15,.1 N.15,.9',
  'sym-greater': 'Y.82,.5 Y.2,.14 Y.2,.86 N.2,.5 N.85,.1 N.85,.9',
  'sym-dot': 'A<1.08 A>.92 Y.5,.5 N.08,.08 N.92,.08 N.08,.92 N.92,.92',
  'sym-caret': 'Y.5,.35 Y.17,.75 Y.83,.75 N.5,.85 N.12,.15 N.88,.15',
  'sym-root': 'Y.85,.1 N.1,.1 N.9,.9 Y.33,.88 Y.17,.57',
  'sym-infinity': 'A>1.7 Y.5,.5 N.5,.12 N.5,.88'
}
const GLYPH_CODE = `(async (IDS, HOLES, SIGN) => {
  const FILL = [42, 157, 143], out = {}
  await document.fonts.load('900 120px Nunito')
  function raster(item, k) {
    const W = Math.ceil(item.w * k + 48), H = Math.ceil(item.h * k + 48), c = document.createElement('canvas')
    c.width = W; c.height = H
    const g = c.getContext('2d', { willReadFrequently: true })
    g.translate(W / 2, H / 2)
    if (item.path) { item.path(g, item.w * k, item.h * k); g.fillStyle = '#2a9d8f'; g.fill(); g.stroke() } else item.draw(g, item.w * k, item.h * k, '#2a9d8f')
    const d = g.getImageData(0, 0, W, H).data, fill = new Uint8Array(W * H), sil = new Uint8Array(W * H)
    let x0 = W, y0 = H, x1 = -1, y1 = -1, white = 0, edgeBright = 0, edges = 0
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, a = d[i + 3]
      if (a > 128) {
        sil[y * W + x] = 1
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
        const near = Math.abs(d[i] - FILL[0]) + Math.abs(d[i + 1] - FILL[1]) + Math.abs(d[i + 2] - FILL[2])
        if (near < 70) fill[y * W + x] = 1
        const luma = .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]
        if (luma > 200) white++
      }
    }
    // the outer edge: a drawn pixel that touches a fully transparent one
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = (y * W + x) * 4
      if (d[i + 3] < 128) continue
      if (d[i - 3] === 0 || d[i + 7] === 0 || d[i - W * 4 + 3] === 0 || d[i + W * 4 + 3] === 0) {
        edges++
        const luma = .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]
        if (luma >= 80) edgeBright++
      }
    }
    return { W, H, fill, sil, x0, x1, y0, y1, white, edges, edgeBright, area: sil.reduce((s, v) => s + v, 0), fillArea: fill.reduce((s, v) => s + v, 0) }
  }
  const frac = (r, mask, u, v) => {
    const cx = Math.round(r.x0 + u * (r.x1 - r.x0)), cy = Math.round(r.y0 + v * (r.y1 - r.y0)); let n = 0, t = 0
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { n += mask[(cy + dy) * r.W + cx + dx]; t++ }
    return n / t
  }
  function holes(r) {   // components of "not shape colour" that never touch the border
    const seen = new Uint8Array(r.W * r.H); let count = 0
    for (let s = 0; s < r.W * r.H; s++) {
      if (seen[s] || r.fill[s]) continue
      const stack = [s]; seen[s] = 1; let size = 0, border = false
      while (stack.length) {
        const p = stack.pop(); size++
        const x = p % r.W, y = (p - x) / r.W
        if (x === 0 || y === 0 || x === r.W - 1 || y === r.H - 1) border = true
        for (const q of [p - 1, p + 1, p - r.W, p + r.W]) if (q >= 0 && q < r.W * r.H && !seen[q] && !r.fill[q] && !(Math.abs((q % r.W) - x) > 1)) { seen[q] = 1; stack.push(q) }
      }
      if (!border && size > 40) count++
    }
    return count
  }
  // a digit drawn by the font at OUR stroke thickness (the thin Nunito digit, thickened by a round stroke so that stroke
  // width over height equals ours), as a 40 x 56 mask of its own bounding box: only the digit's shape differs
  function fontMask(ch) {
    const box = fill => { const c = document.createElement('canvas'); c.width = 320; c.height = 380
      const g = c.getContext('2d', { willReadFrequently: true }); g.font = '300 200px Nunito'; g.textAlign = 'center'; g.fillStyle = g.strokeStyle = '#000'; g.lineJoin = g.lineCap = 'round'
      fill(g); const d = g.getImageData(0, 0, 320, 380).data; let x0 = 320, y0 = 380, x1 = -1, y1 = -1
      for (let y = 0; y < 380; y++) for (let x = 0; x < 320; x++) if (d[(y * 320 + x) * 4 + 3] > 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
      return { d, x0, y0, x1, y1 } }
    const thin = box(g => g.fillText(ch, 160, 260)), centre = thin.y1 - thin.y0 + 1
    const fat = box(g => { g.lineWidth = .351 * centre; g.fillText(ch, 160, 260); g.strokeText(ch, 160, 260) })
    return grid(x => y => fat.d[(Math.round(y) * 320 + Math.round(x)) * 4 + 3] > 128, fat.x0, fat.y0, fat.x1, fat.y1)
  }
  const GW = 40, GH = 56
  function grid(test, x0, y0, x1, y1) {
    const m = new Uint8Array(GW * GH)
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) m[j * GW + i] = test(x0 + (i + .5) / GW * (x1 - x0 + 1))(y0 + (j + .5) / GH * (y1 - y0 + 1)) ? 1 : 0
    return m
  }
  const iou = (a, b) => { let i = 0, u = 0; for (let k = 0; k < a.length; k++) { i += a[k] & b[k]; u += a[k] | b[k] } return i / u }
  const digits = {}
  for (let n = 0; n <= 9; n++) digits[n] = fontMask(String(n))
  const rows = []
  for (const id of IDS) {
    const item = BengkelAccessories.get(id), row = { id, notes: [] }
    out[id] = row
    if (!item) { row.notes.push('item missing'); continue }
    const r = raster(item, 200)
    row.notes.push('box ' + item.w + 'x' + item.h)
    if (r.white) row.notes.push(r.white + ' light pixels (white) on the shape')
    if (r.edgeBright) row.notes.push(r.edgeBright + '/' + r.edges + ' edge pixels are not dark ink')
    const bw = (r.x1 - r.x0 + 1) / 200, bh = (r.y1 - r.y0 + 1) / 200
    if (bw > item.w + .02 || bh > item.h + .02) row.notes.push('outside its own box: ' + bw.toFixed(2) + 'x' + bh.toFixed(2) + ' in ' + item.w + 'x' + item.h)
    if (r.x0 < 12 || r.y0 < 12 || r.x1 > r.W - 13 || r.y1 > r.H - 13) row.notes.push('reaches past its box by more than 12 px at 200 px a cell')
    for (const k of [12, 36, 72]) { const q = raster(item, k); const cover = q.area / (item.w * k * item.h * k); if (cover < .12 || !q.fillArea) row.notes.push('zoom ' + k + ' covers ' + (cover * 100).toFixed(0) + ' %') }
    const want = HOLES[id] ?? 0, got = holes(r)
    if (got !== want) row.notes.push('holes ' + got + ' (want ' + want + ')')
    row.holes = got
    const aspect = (r.x1 - r.x0 + 1) / (r.y1 - r.y0 + 1)
    for (const t of (SIGN[id] || '').split(' ').filter(Boolean)) {
      if (t[0] === 'A') { const [op, num] = [t[1], Number(t.slice(2))]; if (op === '>' ? !(aspect > num) : !(aspect < num)) row.notes.push('aspect ' + aspect.toFixed(2) + ' fails ' + t); continue }
      const [u, v] = t.slice(1).split(',').map(Number), f = frac(r, r.fill, u, v)
      if (t[0] === 'Y' && f < .7) row.notes.push('no colour at (' + u + ',' + v + '): ' + f.toFixed(2))
      if (t[0] === 'N' && f > .15) row.notes.push('colour at (' + u + ',' + v + ') where there should be none: ' + f.toFixed(2))
    }
    if (/^sym-[0-9]$/.test(id)) {
      const mine = grid(x => y => r.sil[Math.round(y) * r.W + Math.round(x)] === 1, r.x0, r.y0, r.x1, r.y1)
      const score = Object.fromEntries(Object.entries(digits).map(([n, m]) => [n, iou(mine, m)]))
      const me = id.slice(4), own = score[me], rivals = Object.entries(score).filter(([n]) => n !== me).sort((a, b) => b[1] - a[1])
      const kin = rivals.filter(([n]) => (HOLES['sym-' + n] ?? 0) === (HOLES[id] ?? 0))[0]   // thick strokes make every digit alike: the same-holes rival is the real test
      row.iou = Math.round(own * 100) / 100
      row.rival = rivals[0][0] + ':' + rivals[0][1].toFixed(2) + (kin ? ' kin ' + kin[0] + ':' + kin[1].toFixed(2) : '')
      if (own <= rivals[0][1]) row.notes.push('reads as ' + rivals[0][0] + '? own ' + own.toFixed(2) + ' vs ' + rivals[0][0] + ' ' + rivals[0][1].toFixed(2))
      else if (kin && own - kin[1] < .03) row.notes.push('too close to ' + kin[0] + ': own ' + own.toFixed(2) + ' vs ' + kin[1].toFixed(2))
    }
  }
  // contact sheet: every symbol at three zooms
  const sheet = document.createElement('canvas'); sheet.width = 21 * 90; sheet.height = 3 * 110 + 10
  const sg = sheet.getContext('2d'); sg.fillStyle = '#f3e7cf'; sg.fillRect(0, 0, sheet.width, sheet.height)
  IDS.forEach((id, i) => [24, 48, 72].forEach((k, j) => {
    const item = BengkelAccessories.get(id); if (!item) return
    sg.save(); sg.translate(i * 90 + 45, 5 + j * 110 + 55); item.draw ? item.draw(sg, item.w * k, item.h * k, item.color) : item.path(sg, item.w * k, item.h * k); sg.restore()
  }))
  out.sheet = sheet.toDataURL('image/png')
  return out
})`
await law('Y3', 'glyph geometry from pixels: dark edge, in the box, covers 12 %, holes, sign point tests, digits read as their own digit', async () => {
  await fresh()
  const result = await page.evaluate(`${GLYPH_CODE}(${JSON.stringify(IDS)}, ${JSON.stringify(HOLES)}, ${JSON.stringify(SIGN)})`)
  if (result.sheet) await writeFile(path.join(shots, 'contact-sheet.png'), Buffer.from(result.sheet.split(',')[1], 'base64'))
  const bad = IDS.map(id => result[id]).filter(r => r.notes.some(n => !/^box /.test(n)))
  need(!bad.length, bad.length + ' of 21 fail: ' + bad.slice(0, 4).map(r => r.id + ' [' + r.notes.filter(n => !/^box /.test(n)).join('; ') + ']').join(' | '))
  const digits = IDS.filter(id => /^sym-[0-9]$/.test(id)).map(id => id.slice(4) + ':' + result[id].iou + '/' + result[id].rival)
  return '21/21 pass; digit IoU own/best-rival ' + digits.join(' ')
})

// ---- Y4 ------------------------------------------------------------------------------------------------------
await law('Y4', 'a face attaches to a shape with the real Wajah tool: face.parts on the shape, no new stamp, one undo step', async () => {
  await fresh()
  await placeSym('sym-8', .5, .25)
  const before = await S()
  const stampsBefore = JSON.stringify(before.stamps)
  await faceOn(0)
  const after = await S(), sym = after.stamps.find(s => s.acc === 'sym-8')
  need(sym, 'the shape is gone')
  need(sym.face && sym.face.parts && sym.face.parts.eye, 'the shape has no face.parts: ' + JSON.stringify(sym.face))
  need(after.stamps.length === before.stamps.length, 'stamp count ' + before.stamps.length + ' -> ' + after.stamps.length + ' (a face-custom was added?)')
  need(!after.stamps.some(s => s.vector === 'face-custom'), 'a face-custom stamp exists')
  need(after.undo === before.undo + 1, 'undo steps ' + before.undo + ' -> ' + after.undo + ' (want +1)')
  await pressRaw('#undo'); await sleep(200)
  need(JSON.stringify((await S()).stamps) === stampsBefore, 'one undo did not restore the shape without a face')
  return 'face.parts.eye=' + sym.face.parts.eye + ', stamps ' + after.stamps.length + ', undo +1 and restored'
})

// ---- Y5 / Y5b: watch the canvas ------------------------------------------------------------------------------
const WATCH_CODE = `((ms, step) => new Promise(resolve => {
  const c = document.getElementById('world'), g = c.getContext('2d', { willReadFrequently: true }), sc = c.width / c.getBoundingClientRect().width
  const sym = BengkelView.symFace()[0], size = sym.size, box = { x: Math.round((sym.cx - size * 1.1) * sc), y: Math.round((sym.cy - size * 1.5) * sc), w: Math.round(size * 2.2 * sc), h: Math.round(size * 3 * sc) }
  const eye = { x: Math.round((sym.cx - size * .42) * sc), y: Math.round((sym.cy - size * .26) * sc), w: Math.round(size * .84 * sc), h: Math.round(size * .3 * sc) }
  const hashes = new Set(), tops = [], lefts = [], bottoms = [], rights = [], whites = [], blinks = [], looks = [], frames = []
  let paper = null
  const timer = setInterval(() => {
    const d = g.getImageData(box.x, box.y, box.w, box.h).data
    if (!paper) paper = [d[0], d[1], d[2]]
    let h = 0, t = box.h, b = -1, l = box.w, r = -1
    for (let y = 0; y < box.h; y++) for (let x = 0; x < box.w; x++) {
      const i = (y * box.w + x) * 4
      h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) | 0
      if (Math.abs(d[i] - paper[0]) + Math.abs(d[i + 1] - paper[1]) + Math.abs(d[i + 2] - paper[2]) > 60) { t = Math.min(t, y); b = Math.max(b, y); l = Math.min(l, x); r = Math.max(r, x) }
    }
    hashes.add(h); tops.push(t); bottoms.push(b); lefts.push(l); rights.push(r)
    const e = g.getImageData(eye.x, eye.y, eye.w, eye.h).data; let w = 0
    for (let i = 0; i < e.length; i += 4) if (e[i] > 235 && e[i + 1] > 235 && e[i + 2] > 235) w++
    whites.push(w)
    const f = BengkelView.symFace()[0]; blinks.push(f.blink); looks.push(f.look[0])
  }, step)
  setTimeout(() => {
    clearInterval(timer)
    const frames = BengkelView.symFrames()
    resolve({ n: tops.length, distinct: hashes.size, topRange: Math.max(...tops) - Math.min(...tops), leftRange: Math.max(...lefts) - Math.min(...lefts), bottomRange: Math.max(...bottoms) - Math.min(...bottoms), rightRange: Math.max(...rights) - Math.min(...rights),
      whiteMin: Math.min(...whites), whiteMax: Math.max(...whites), blinkMin: Math.min(...blinks), blinkMax: Math.max(...blinks), frames, lookMin: Math.min(...looks), lookMax: Math.max(...looks) })
  }, ms)
}))`
async function livingShape(reduce) {
  await fresh(1000, 657, reduce)
  await setZoom(72)
  await placeSym('sym-8', .5, .42)
  await faceOn(0)
  await page.mouse.move(5, 5)   // a finger far from the shape
  await sleep(1800)             // the pop and the laugh are over
}
let y5Move = 0
await law('Y5', 'a face on a shape animates: frames differ (blink, breath), and the eyes follow the finger', async () => {
  await livingShape(false)
  const w = await page.evaluate(`${WATCH_CODE}(6000, 30)`)
  { const f = (await page.evaluate(() => BengkelView.symFace()))[0], r = await paper()
    await page.screenshot({ path: path.join(shots, 'face-on-8-zoom72.png'), clip: { x: Math.max(0, r.left + f.cx - 140), y: Math.max(0, r.top + f.cy - 170), width: 280, height: 340 } }) }
  y5Move = w.topRange + w.bottomRange + w.leftRange + w.rightRange
  need(w.n > 60, 'only ' + w.n + ' frames sampled in 6 s')
  need(w.distinct >= 8, 'only ' + w.distinct + ' distinct frames in 6 s (a still picture)')
  need(w.topRange + w.bottomRange >= 1, 'the silhouette never moved (no breath): top range ' + w.topRange + ', bottom ' + w.bottomRange)
  need(w.blinkMin < .5 && w.blinkMax > .95, 'no blink seen: ' + w.blinkMin + '..' + w.blinkMax)
  need(w.whiteMin < w.whiteMax * .8, 'the eyes never closed in the pixels: white ' + w.whiteMin + '..' + w.whiteMax)
  // the finger: left of the shape, then right of it
  const a = (await page.evaluate(() => BengkelView.symFace()))[0], r = await paper()
  await page.mouse.move(r.left + a.cx - 300, r.top + a.cy); await sleep(220)
  const left = (await page.evaluate(() => BengkelView.symFace()))[0].look[0]
  await page.mouse.move(r.left + a.cx + 300, r.top + a.cy); await sleep(220)
  const right = (await page.evaluate(() => BengkelView.symFace()))[0].look[0]
  need(left < -.2 && right > .2, 'look x ' + left.toFixed(2) + ' (finger left) / ' + right.toFixed(2) + ' (finger right)')
  return w.distinct + ' distinct frames of ' + w.n + ', silhouette moved ' + w.topRange + '+' + w.bottomRange + ' px, blink ' + w.blinkMin.toFixed(2) + '..' + w.blinkMax.toFixed(2) +
    ', white px ' + w.whiteMin + '..' + w.whiteMax + ', look ' + left.toFixed(2) + ' / ' + right.toFixed(2) + ', ' + w.frames + ' renders in the last second'
})
await law('Y5b', 'reduced motion is gentler, not absent: it moves at most half of normal (+1 px) and still blinks', async () => {
  await livingShape(true)
  const w = await page.evaluate(`${WATCH_CODE}(12500, 40)`)
  const move = w.topRange + w.bottomRange + w.leftRange + w.rightRange
  need(w.n > 100, 'only ' + w.n + ' frames sampled')
  need(move >= 1, 'the silhouette never moved under reduced motion: a still picture (' + [w.topRange, w.bottomRange, w.leftRange, w.rightRange].join(',') + ')')
  need(move <= 0.5 * y5Move + 1, 'reduced motion moves ' + move + ' px, normal ' + y5Move + ' px: not gentler (want <= half + 1)')
  need(w.distinct >= 2, 'a still picture: ' + w.distinct + ' distinct frame')
  need(w.whiteMin < w.whiteMax * .85, 'the blink never swapped in the pixels: white ' + w.whiteMin + '..' + w.whiteMax)
  return 'moved ' + move + ' px (normal ' + y5Move + '), ' + w.distinct + ' distinct frames of ' + w.n + ' in 12.5 s, white px ' + w.whiteMin + '..' + w.whiteMax + ', ' + w.frames + ' renders in the last second'
})

// ---- Y6 save --------------------------------------------------------------------------------------------------
const stored = () => page.evaluate(() => Object.keys(localStorage).filter(k => /bengkel-balok/.test(k)).sort().map(k => k + '=' + localStorage.getItem(k)))
await law('Y6', 'saved and restored byte for byte; a bad face is dropped and the work kept', async () => {
  await fresh()
  await setZoom(40)
  await placeSym('circle', .15, .2)
  const picks = [['sym-3', .3, .3], ['sym-plus', .5, .3], ['sym-infinity', .7, .3], ['sym-root', .85, .3], ['sym-0', .5, .5]]
  for (const [id, fx, fy] of picks) await placeSym(id, fx, fy)
  await faceOn(1); await faceOn(5)
  await page.evaluate(() => { BengkelView.accColor(2, '#2a9d8f'); BengkelView.accPatch(3, { s: 1.5, rot: 45 }) })
  await sleep(300)
  const before = await S(), keep = await stored(), n = before.stamps.length
  need(n === 6 && before.stamps.filter(s => s.face).length === 2, 'setup: ' + n + ' stamps, ' + before.stamps.filter(s => s.face).length + ' with a face')
  need(keep.some(k => k.includes('sym-3') && k.includes('parts')), 'the stored string has no symbol with a face')
  await page.reload(); await boot()
  const after = await S(), kept = await stored()
  need(JSON.stringify(after.stamps) === JSON.stringify(before.stamps), 'stamps differ after the reload')
  const cellsOf = list => JSON.stringify(list.map(a => [a.acc, a.s, a.rot, a.flip, a.z, a.color, a.anchor, a.ox, a.oy]))
  need(cellsOf(after.accs) === cellsOf(before.accs), 'accessories differ after the reload')
  need(JSON.stringify(kept) === JSON.stringify(keep), 'the stored string changed by loading')
  // a bad face: parts the core rejects must cost the face only
  const bad = await page.evaluate(() => {
    const key = Object.keys(localStorage).find(k => /bengkel-balok-v1/.test(k)), saved = JSON.parse(localStorage.getItem(key)), work = JSON.parse(saved.slots[saved.slot])
    const sym = work.stamps.find(s => s.face); sym.face = { parts: { eye: 'no-such-eye', mouth: 'smile' } }
    saved.slots[saved.slot] = JSON.stringify(work); localStorage.setItem(key, JSON.stringify(saved)); return work.stamps.length
  })
  await page.reload(); await boot()
  const worn = await S()
  need(worn.stamps.length === bad, 'a bad face emptied the work: ' + worn.stamps.length + ' of ' + bad + ' stamps')
  need(worn.stamps.filter(s => s.face).length === 1, 'the bad face was kept (or the good one lost): ' + worn.stamps.filter(s => s.face).length + ' faces')
  return n + ' stamps (2 faces, colour, size, turn) identical after reload, stored string identical; bad face dropped, ' + worn.stamps.length + '/' + bad + ' stamps kept'
})

// ---- Y7 unface ------------------------------------------------------------------------------------------------
await law('Y7', '"Lepas wajah" shows only on a shape with a face, removes it in one undo step, is >= 48 px', async () => {
  await fresh()
  await setZoom(40)
  await placeSym('sym-5', .5, .3)
  await selectSym(0)
  need(await page.$eval('#acc-handle', h => !h.hidden), 'handle hidden for a selected shape')
  const hiddenBefore = await page.$eval('#acc-unface', b => b.hidden || b.getBoundingClientRect().width === 0).catch(() => true)   // not made yet counts as hidden
  need(hiddenBefore === true, '#acc-unface visible on a shape without a face: ' + hiddenBefore)
  await faceOn(0)
  await selectSym(0)
  const box = await page.$eval('#acc-unface', b => { const r = b.getBoundingClientRect(); return { w: r.width, h: r.height, hidden: b.hidden } }).catch(() => null)
  need(box && !box.hidden && box.w >= 47.5 && box.h >= 47.5, '#acc-unface not shown at >= 48 px: ' + JSON.stringify(box))
  const withFace = await S(), undo = withFace.undo
  await pressRaw('#acc-unface'); await sleep(250)
  const gone = await S()
  need(!gone.stamps[0].face, 'the face is still there')
  need(gone.undo === undo + 1, 'undo steps ' + undo + ' -> ' + gone.undo)
  await pressRaw('#undo'); await sleep(200)
  need(!!(await S()).stamps[0].face, 'undo did not bring the face back')
  return 'hidden without a face, ' + Math.round(box.w) + 'x' + Math.round(box.h) + ' px with one, removed in one step, undone'
})

// ---- Y8 quality -----------------------------------------------------------------------------------------------
await law('Y8', 'quality at 3 sizes: handle on paper, buttons >= 48 px, 0 emoji, no bounce/spring words, screenshots', async () => {
  const notes = []
  for (const [w, h] of [[390, 844], [1000, 657], [844, 390]]) {
    await fresh(w, h)
    await setZoom(w < 500 ? 36 : 44)
    await press('#aksesori'); await pressRaw('.acc-tabs button[data-cat="angka-simbol"]'); await sleep(250)
    const small = await page.$$eval('#acc-grid button, .acc-tabs button', bs => bs.filter(b => { const r = b.getBoundingClientRect(); return r.width > 0 && (r.width < 47.5 || r.height < 47.5) }).map(b => (b.dataset.acc || b.dataset.cat) + ' ' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height)))
    need(!small.length, w + 'x' + h + ': small library buttons ' + small.slice(0, 4).join(', '))
    await page.screenshot({ path: path.join(shots, 'library-' + w + 'x' + h + '.png') })
    await pressRaw('#acc-close'); await sleep(150)
    const ids = ['sym-3', 'sym-8', 'sym-plus', 'sym-times', 'sym-infinity', 'sym-root']
    for (let i = 0; i < ids.length; i++) await placeSym(ids[i], .2 + (i % 3) * .3, .22 + Math.floor(i / 3) * .3)
    await faceOn(0); await faceOn(1); await faceOn(4)
    await selectSym(1)
    const on = await page.evaluate(() => {
      const hd = document.getElementById('acc-handle'), p = document.getElementById('world').getBoundingClientRect()
      if (!hd || hd.hidden) return false
      const r = hd.getBoundingClientRect()
      return r.left >= p.left - 1 && r.top >= p.top - 1 && r.right <= p.right + 1 && r.bottom <= p.bottom + 1
    })
    need(on, w + 'x' + h + ': handle not on the paper')
    const handleSmall = await page.$$eval('#acc-handle button', bs => bs.filter(b => { const r = b.getBoundingClientRect(); return r.width > 0 && (r.width < 47.5 || r.height < 47.5) }).map(b => b.id))
    need(!handleSmall.length, w + 'x' + h + ': small handle buttons ' + handleSmall.join(', '))
    const text = await page.evaluate(() => [document.body.innerText, ...[...document.querySelectorAll('[aria-label],[title]')].flatMap(e => [e.getAttribute('aria-label'), e.title]), ...BengkelAccessories.items('angka-simbol').map(i => i.name)].join(' | '))
    need(!/\p{Extended_Pictographic}/u.test(text), w + 'x' + h + ': emoji in the text')
    need(!/bounce|spring/i.test(text), w + 'x' + h + ': a bounce/spring word in child-facing text')
    await sleep(500)
    await page.screenshot({ path: path.join(shots, 'sym-' + w + 'x' + h + '.png') })
    notes.push(w + 'x' + h + ' ok')
  }
  return notes.join(', ') + '; screenshots in ' + shots
})

// ---- Y9 -------------------------------------------------------------------------------------------------------
await law('Y9', '0 page errors and 0 failed requests over the whole run', async () => {
  need(!errors.length, errors.length + ' errors: ' + errors.slice(0, 3).join(' | '))
  return '0 errors'
})

await browser.close()
const failed = results.filter(r => !r[1]).map(r => r[0])
console.log('SUMMARY ' + (results.length - failed.length) + '/' + results.length + ' laws pass' + (failed.length ? ' (FAIL: ' + failed.join(', ') + ')' : ''))
process.exit(failed.length ? 1 : 0)
