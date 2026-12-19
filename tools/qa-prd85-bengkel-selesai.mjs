// PRD-85 gate: Bengkel Balok, the three "nanti" items. Move a whole tower, flip a face, arrow keys in the face sheet tabs.
// Real mouse, real keyboard. Every law runs even when an earlier one fails.
//   TMPDIR=$HOME/.cache/qa-tmp flock -w 900 /tmp/claude-1000/kereta-browser.lock timeout 600 \
//     env QA_BASE=http://127.0.0.1:<port> node tools/qa-prd85-bengkel-selesai.mjs
import { mkdir } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

let puppeteer
try { puppeteer = (await import('puppeteer')).default } catch { puppeteer = (await import('/home/baguspermana7/rz-work/node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js')).default }

const base = process.env.QA_BASE || 'http://127.0.0.1:8321'
const shots = process.env.QA_SHOTS || path.join(os.tmpdir(), 'qa-prd85')
await mkdir(shots, { recursive: true })
const url = (query = '') => base + '/games/bengkel-balok.html' + query
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage()
const errors = []
page.on('pageerror', error => errors.push('pageerror ' + error.message))
page.on('console', message => { if (message.type() === 'error') errors.push('console ' + message.text()) })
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

async function fresh({ w = 1000, h = 657, reduce = true } = {}) {
  await page.setViewport({ width: w, height: h, hasTouch: true })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }])
  await page.goto(url())
  await page.evaluate(() => {
    localStorage.clear()
    localStorage.setItem('dunia-players', JSON.stringify([{ animal: 'qa-alpha' }, { animal: 'qa-beta' }]))
    localStorage.setItem('dunia-active-slot', '[0,1]')
    localStorage.setItem('dunia-emosi-sound', 'off')
  })
  await page.goto(url())
  await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
  await sleep(200)
}
const S = () => page.evaluate(() => JSON.parse(render_game_to_text()))
const rect = () => page.$eval('#world', element => element.getBoundingClientRect().toJSON())
async function centre(cx, cy) {
  const r = await rect(), { camera } = await S()
  return [r.left + camera.x + (cx + .5) * camera.zoom, r.top + camera.y + (cy + .5) * camera.zoom]
}
async function tap(cx, cy) { const [x, y] = await centre(cx, cy); await page.touchscreen.tap(x, y); await sleep(70) }
async function click(id) { await page.$eval('#' + id, element => element.click()); await sleep(90) }
const blocks = state => state.stamps.filter(stamp => stamp.vector === 'block')
const faces = state => state.stamps.filter(stamp => stamp.vector === 'face-custom')
const pos = state => state.stamps.map(stamp => stamp.vector + '@' + stamp.x + ',' + stamp.y)
async function mouseDrag(from, to) {
  const a = await centre(from[0], from[1]), b = await centre(to[0], to[1])
  await page.mouse.move(a[0], a[1]); await page.mouse.down()
  for (let i = 1; i <= 12; i++) { await page.mouse.move(a[0] + (b[0] - a[0]) * i / 12, a[1] + (b[1] - a[1]) * i / 12); await sleep(14) }
  await page.mouse.up(); await sleep(200)
}
// stick the "riang" face on a block by the tap-a-block way
async function stickFace(cx, cy) {
  await click('wajah')
  await page.waitForFunction(() => document.getElementById('face-dialog').open)
  await sleep(250)
  await page.$eval('#face-presets button[aria-label="Wajah riang"]', element => element.click())
  await page.waitForFunction(() => !document.getElementById('face-dialog').open)
  await sleep(150)
  await tap(cx, cy)
}
// an L-shaped tower (1,0) (1,1) (1,2) (2,2), one lonely block at (6,0), and a face on the top block
async function buildTower() {
  await click('stamp')
  for (const [x, y] of [[1, 0], [1, 1], [1, 2], [2, 2], [6, 0]]) await tap(x, y)
  await stickFace(1, 0)
}

try {
  await fresh()
  await law('L1', 'tower tool: every block connected to the touched one moves by the same delta with its face, the lonely block stays, one undo restores all', async () => {
    await buildTower()
    const before = await S()
    need(blocks(before).length === 5 && faces(before).length === 1, 'setup: ' + pos(before).join(' '))
    need(!!(await page.$('#menara')), 'no #menara tool button')
    await click('menara')
    need((await S()).tool === 'tower', 'tool is ' + (await S()).tool)
    await mouseDrag([1, 2], [4, 3])   // grab the BOTTOM block, +3 +1
    const after = await S()
    const want = before.stamps.map(stamp => (stamp.x === 6 && stamp.y === 0) ? stamp.x + ',' + stamp.y : (stamp.x + 3) + ',' + (stamp.y + 1))
    const got = after.stamps.map(stamp => stamp.x + ',' + stamp.y)
    need(JSON.stringify(got) === JSON.stringify(want), 'moved: ' + got.join(' ') + ' wanted ' + want.join(' '))
    need(after.undo === before.undo + 1, 'one gesture must be one undo step, history ' + before.undo + ' -> ' + after.undo)
    await click('undo')
    const back = await S()
    need(JSON.stringify(pos(back)) === JSON.stringify(pos(before)), 'undo did not restore: ' + pos(back).join(' '))
    // the old single-block tool still moves one block (plus its own face) only
    await click('pindah')
    await mouseDrag([1, 2], [1, 5])
    const single = await S()
    need(single.stamps.filter((stamp, i) => stamp.x !== before.stamps[i].x || stamp.y !== before.stamps[i].y).length === 1, 'Pindah moved more than the one block')
    return 'tower: 6 stamps (5 blocks + 1 face) -> L-shape and face all +3,+1, lonely block fixed at 6,0; 1 undo step; undo restored all; Pindah still moves 1'
  })

  await fresh()
  await law('L2', 'flip: the face mirrors on the canvas, persists through reload, undo un-flips', async () => {
    await click('stamp'); await tap(1, 0); await tap(2, 0)
    const crop = () => page.evaluate(({ cx, cy }) => {
      const c = document.getElementById('world'), g = c.getContext('2d'), k = c.width / c.getBoundingClientRect().width
      const cam = JSON.parse(render_game_to_text()).camera, z = cam.zoom * k
      const x0 = Math.round((cam.x + (cx + .15) * cam.zoom) * k), y0 = Math.round((cam.y + (cy + .12) * cam.zoom) * k)
      const w = Math.round(.7 * z), h = Math.round(.55 * z), d = g.getImageData(x0, y0, w, h).data
      return { w, h, d: Array.from(d) }
    }, { cx: 1, cy: 0 })
    await page.mouse.move(2, 2); await sleep(300)
    const C = await crop()   // the bare block under the face: its shading is not symmetric, so it is masked out below
    // an asymmetric face (wink: one eye shut) so a mirror is visible
    await click('wajah')
    await page.waitForFunction(() => document.getElementById('face-dialog').open)
    await sleep(250)
    await page.$eval('#face-presets button[aria-label="Wajah geli"]', element => element.click())
    await page.waitForFunction(() => !document.getElementById('face-dialog').open)
    await sleep(150)
    await tap(1, 0)
    await tap(1, 0)   // second tap on the face selects it (the first one placed it)
    await page.mouse.move(2, 2)   // keep the hover ghost off the face
    let s = await S()
    need(faces(s).length === 1 && s.selected >= 0, 'face not selected: faces ' + faces(s).length + ' selected ' + s.selected)
    need(!!(await page.$('#face-flip')), 'no #face-flip button')
    // a placed face cheers, and since v66.10 laughs for 1.3 s (squeezed eyes, mouth going): compare calm faces only.
    // Wait for the state, not a fixed time: a 1.1 s sleep caught the laugh on CI (IoU 0.40 vs 0.45)
    await page.waitForFunction(() => { const f = JSON.parse(render_game_to_text()).faces || []; return f.length && f[0].mood === 'calm' }, { timeout: 5000 })
    await sleep(100)
    const A = await crop()
    await click('face-flip'); await sleep(120)
    const B = await crop()
    s = await S()
    need(faces(s)[0].flip === true, 'flip flag not set')
    // face mask = pixels that differ from the bare block; the flipped face's mask must match the MIRRORED calm mask
    const mask = (X) => { const m = new Uint8Array(X.w * X.h); for (let k = 0; k < m.length; k++) { let d = 0; for (let ch = 0; ch < 3; ch++) d += Math.abs(X.d[k * 4 + ch] - C.d[k * 4 + ch]); m[k] = d > 60 ? 1 : 0 } return m }
    const MA = mask(A), MB = mask(B)
    const iou = (mir) => { let and = 0, or = 0; for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) { const a = MA[y * A.w + (mir ? A.w - 1 - x : x)], b = MB[y * A.w + x]; and += a & b; or += a | b } return or ? and / or : 0 }
    const plain = iou(false), mirror = iou(true), area = MA.reduce((t, v) => t + v, 0)
    need(area > 50 && mirror >= 0.8 && mirror > plain + 0.05, 'face mask is not mirrored: IoU mirrored ' + mirror.toFixed(3) + ' plain ' + plain.toFixed(3) + ' area ' + area)
    // undo is one step back in this sitting (the undo list is not saved: restore() starts it empty, PRD-62)
    await click('undo')
    s = await S()
    need(faces(s).length === 1 && !faces(s)[0].flip, 'undo did not un-flip: ' + JSON.stringify({ undoLeft: s.undo, faces: faces(s).map(f => ({ x: f.x, y: f.y, flip: f.flip, scale: f.scale })), n: s.stamps.length }))
    await tap(1, 0); await sleep(150)   // undo deselects (the stamp object changed): select the face again
    s = await S()
    need(s.selected >= 0, 'face not re-selected after undo')
    await click('face-flip'); await sleep(120)
    await page.reload()
    await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
    s = await S()
    need(faces(s).length === 1 && faces(s)[0].flip === true, 'flip lost on reload: ' + JSON.stringify(faces(s)))
    return 'flip flag true, face mask mirrored (IoU ' + mirror.toFixed(3) + ' vs unmirrored ' + plain.toFixed(3) + '), false after undo, flipped again and true after reload'
  })

  await fresh()
  await law('L3', 'sheet tabs: Left/Right/Home/End move focus AND selection, roving tabindex, aria-controls', async () => {
    await click('wajah')
    await page.waitForFunction(() => document.getElementById('face-dialog').open)
    await sleep(250)
    const st = () => page.evaluate(() => ({
      focus: document.activeElement.id,
      sel: ['face-tab-presets', 'face-tab-mix'].filter(id => document.getElementById(id).getAttribute('aria-selected') === 'true'),
      tab: ['face-tab-presets', 'face-tab-mix'].map(id => document.getElementById(id).tabIndex),
      shown: ['face-presets', 'face-mix'].filter(id => !document.getElementById(id).hidden)
    }))
    await page.focus('#face-tab-presets')
    const log = []
    for (const [key, focus, panel] of [['ArrowRight', 'face-tab-mix', 'face-mix'], ['ArrowRight', 'face-tab-presets', 'face-presets'], ['ArrowLeft', 'face-tab-mix', 'face-mix'], ['Home', 'face-tab-presets', 'face-presets'], ['End', 'face-tab-mix', 'face-mix']]) {
      await page.keyboard.press(key); await sleep(60)
      const s = await st()
      need(s.focus === focus && s.sel.join() === focus && s.shown.join() === panel, key + ' -> ' + JSON.stringify(s))
      need(s.tab[focus === 'face-tab-presets' ? 0 : 1] === 0 && s.tab[focus === 'face-tab-presets' ? 1 : 0] === -1, key + ' tabindex ' + s.tab)
      log.push(key + '=' + focus.replace('face-tab-', ''))
    }
    const controls = await page.evaluate(() => ['face-tab-presets', 'face-tab-mix'].map(id => document.getElementById(id).getAttribute('aria-controls')))
    need(controls.join() === 'face-presets,face-mix', 'aria-controls ' + controls)
    return log.join(' ') + '; focus, aria-selected, panel and roving tabindex agree each time'
  })

  for (const [w, h] of [[390, 844], [844, 390], [1280, 800]]) {
    await fresh({ w, h })
    await law('L4-' + w + 'x' + h, 'new tool and flip button on screen, >= 48 px, rail not clipped, 0 page errors', async () => {
      await buildTower()
      await click('menara')
      const rail = await page.$$eval('.rail button', buttons => buttons.filter(x => x.id !== 'active-well' || x.checkVisibility()).map(b => { const r = b.getBoundingClientRect(); return { id: b.id, w: r.width, h: r.height, l: r.left, t: r.top, r: r.right, b: r.bottom } }))
      const vw = await page.evaluate(() => innerWidth), vh = await page.evaluate(() => innerHeight)
      for (const b of rail) need(b.w >= 47.5 && b.h >= 47.5 && b.l >= -.5 && b.t >= -.5 && b.r <= vw + .5 && b.b <= vh + .5, 'rail button ' + b.id + ' ' + JSON.stringify(b))
      await click('wajah'); await sleep(50)
      if (await page.$eval('#face-dialog', d => d.open)) await page.$eval('#face-close', e => e.click())
      await click('wajah')   // a face tool without a pending face opens the sheet: pick one, then select the placed face
      await page.waitForFunction(() => document.getElementById('face-dialog').open); await sleep(250)
      await page.$eval('#face-presets button[aria-label="Wajah riang"]', e => e.click())
      await page.waitForFunction(() => !document.getElementById('face-dialog').open); await sleep(150)
      await tap(1, 0)   // tap the face to select it (handle appears)
      await page.waitForFunction(() => !document.getElementById('face-handle').hidden)
      const flip = await page.$eval('#face-flip', b => { const r = b.getBoundingClientRect(); return { w: r.width, h: r.height, l: r.left, r: r.right, t: r.top, b: r.bottom } })
      need(flip.w >= 47.5 && flip.h >= 47.5 && flip.l >= 0 && flip.r <= vw && flip.t >= 0 && flip.b <= vh, 'flip button ' + JSON.stringify(flip))
      // the whole size handle must sit on the paper, never over a rail
      const paper = await rect(), handle = await page.$eval('#face-handle', h => h.getBoundingClientRect().toJSON())
      need(handle.left >= paper.left - .5 && handle.right <= paper.right + .5 && handle.top >= paper.top - .5 && handle.bottom <= paper.bottom + .5,
        'size handle spills off the paper: handle ' + Math.round(handle.left) + '..' + Math.round(handle.right) + ' paper ' + Math.round(paper.left) + '..' + Math.round(paper.right))
      if (w === 390) await page.screenshot({ path: path.join(shots, 'tools-390x844.png') })
      return rail.length + ' rail buttons all >= 48 px and inside the window; flip button ' + Math.round(flip.w) + 'x' + Math.round(flip.h)
    })
  }
  await law('L4-errors', 'no page errors across all runs', async () => {
    need(errors.length === 0, 'page errors: ' + errors.slice(0, 3).join(' | '))
    return '0 page errors'
  })
} finally {
  await browser.close()
}
const failed = results.filter(([, ok]) => !ok).map(([id]) => id)
console.log((failed.length ? 'FAIL' : 'PASS') + ' PRD-85 Bengkel Balok selesai: ' + (results.length - failed.length) + '/' + results.length + ' laws green' + (failed.length ? ', failing: ' + failed.join(', ') : ''))
process.exit(failed.length ? 1 : 0)
