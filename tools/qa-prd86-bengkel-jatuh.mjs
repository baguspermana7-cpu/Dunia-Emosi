// PRD-86 gate: Bengkel Balok "Jatuhkan". One tap settles every floating block (faces ride along), one undo step, saved.
// Real touch taps on the canvas and on the buttons. Every law runs even when an earlier one fails.
//   TMPDIR=$HOME/.cache/qa-tmp flock -w 900 /tmp/claude-1000/kereta-browser.lock timeout 600 \
//     env QA_BASE=http://127.0.0.1:<port> node tools/qa-prd86-bengkel-jatuh.mjs
import { mkdir } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

let puppeteer
try { puppeteer = (await import('puppeteer')).default } catch { puppeteer = (await import('/home/baguspermana7/rz-work/node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js')).default }

const base = process.env.QA_BASE || 'http://127.0.0.1:8321'
const shots = process.env.QA_SHOTS || path.join(os.tmpdir(), 'qa-prd86')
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
// a real touch on the middle of a button
async function press(id) {
  const box = await page.$eval('#' + id, element => { const r = element.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })
  await page.touchscreen.tap(box.x, box.y); await sleep(90)
}
const blocks = state => state.stamps.filter(stamp => stamp.vector === 'block')
const faces = state => state.stamps.filter(stamp => stamp.vector === 'face-custom')
const snap = state => JSON.stringify(state.stamps)
const pos = state => state.stamps.map(stamp => stamp.vector + '@' + stamp.x + ',' + stamp.y).join(' ')
async function pickFace(name) {
  await press('wajah')
  await page.waitForFunction(() => document.getElementById('face-dialog').open)
  await sleep(250)
  await page.$eval('#face-presets button[aria-label="' + name + '"]', element => element.click())
  await page.waitForFunction(() => !document.getElementById('face-dialog').open)
  await sleep(150)
}
// ground is row 3 (rests on row 2). Build: A(-1,2) with B(-1,1) on top, then erase A so B floats;
// a lonely block at (1,0) with a face on it floats two rows; a block at (2,2) already stands.
// Columns -1..2 only: on a 390 px phone the paper is about 270 px wide and the rails cover the rest.
async function buildFloating() {
  await press('stamp')
  for (const [x, y] of [[-1, 2], [-1, 1], [1, 0], [2, 2]]) await tap(x, y)
  await pickFace('Wajah riang')
  await tap(1, 0)
  await press('erase')
  await tap(-1, 2)
  await press('stamp')
}

try {
  for (const [w, h] of [[390, 844], [844, 390], [1280, 800]]) {
    const size = w + 'x' + h
    await fresh({ w, h })
    let floating, settled
    await law('G2-build-' + size, 'a floating block, a floating block with a face, and a standing block exist before the tap', async () => {
      need(!!(await page.$('#jatuh')), 'no #jatuh button')
      await buildFloating()
      floating = await S()
      const b = blocks(floating), f = faces(floating)
      need(b.length === 3 && f.length === 1, 'setup: ' + pos(floating))
      need(b.some(x => x.x === -1 && x.y === 1) && b.some(x => x.x === 1 && x.y === 0) && b.some(x => x.x === 2 && x.y === 2), 'setup positions: ' + pos(floating))
      await page.screenshot({ path: path.join(shots, 'before-' + size + '.png') })
      return '3 blocks + 1 face: ' + pos(floating)
    })
    await law('G2-drop-' + size, 'tap Jatuhkan: floating blocks land on the ground row, the face rides, the standing block stays, one undo step', async () => {
      const undoBefore = floating.undo
      await press('jatuh')
      settled = await S()
      const b = blocks(settled), f = faces(settled)
      need(b.length === 3, 'block count ' + b.length)
      need(b.some(x => x.x === -1 && x.y === 2), 'the block over the gap did not land on row 2: ' + pos(settled))
      need(b.some(x => x.x === 1 && x.y === 2), 'the lonely block did not land on row 2: ' + pos(settled))
      need(b.some(x => x.x === 2 && x.y === 2), 'the standing block moved: ' + pos(settled))
      need(f.length === 1 && f[0].x === 1 && f[0].y === 2, 'the face did not travel with its block: ' + pos(settled))
      need(settled.undo === undoBefore + 1, 'one tap must be one undo step, history ' + undoBefore + ' -> ' + settled.undo)
      await sleep(150)
      await page.screenshot({ path: path.join(shots, 'after-' + size + '.png') })
      return pos(settled) + '; undo ' + undoBefore + ' -> ' + settled.undo
    })
    await law('G2-undo-' + size, 'one Urungkan restores the floating state exactly', async () => {
      await press('undo')
      const back = await S()
      need(snap(back) === snap(floating), 'undo did not restore exactly: ' + pos(back) + ' wanted ' + pos(floating))
      need(back.undo === floating.undo, 'undo count ' + back.undo + ' wanted ' + floating.undo)
      return 'stamps byte-identical to the floating state (' + pos(back) + ')'
    })
    await law('G2-reload-' + size, 'the settled state survives a reload', async () => {
      await press('jatuh')
      const again = await S()
      need(snap(again) === snap(settled), 'second settle differs from the first: ' + pos(again))
      await page.reload()
      await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
      const loaded = await S()
      need(snap(loaded) === snap(settled), 'reload lost the settled state: ' + pos(loaded))
      return 'reload gives ' + pos(loaded)
    })
    await law('G2-idle-' + size, 'tap with nothing floating: a short "Semua balok sudah berdiri", no change, no undo step', async () => {
      const before = await S()
      await press('jatuh')
      const after = await S()
      const text = await page.$eval('#notice', element => element.textContent)
      need(snap(after) === snap(before) && after.undo === before.undo, 'a tap on a standing scene changed the state')
      need(text === 'Semua balok sudah berdiri', 'notice text: ' + JSON.stringify(text))
      return JSON.stringify(text) + ', undo stays ' + after.undo
    })
    await law('G2-button-' + size, 'Jatuhkan is >= 48 px, inside the window, a labelled button, no emoji on the page', async () => {
      const vw = await page.evaluate(() => innerWidth), vh = await page.evaluate(() => innerHeight)
      const b = await page.$eval('#jatuh', element => { const r = element.getBoundingClientRect(); return { w: r.width, h: r.height, l: r.left, t: r.top, r: r.right, b: r.bottom, label: element.getAttribute('aria-label'), tag: element.tagName } })
      need(b.tag === 'BUTTON' && b.label && /jatuh/i.test(b.label), 'label ' + b.label)
      need(b.w >= 47.5 && b.h >= 47.5 && b.l >= -.5 && b.t >= -.5 && b.r <= vw + .5 && b.b <= vh + .5, 'button box ' + JSON.stringify(b))
      const rail = await page.$$eval('.rail button', buttons => buttons.filter(x => x.id !== 'active-well' || x.checkVisibility()).map(x => { const r = x.getBoundingClientRect(); return { id: x.id, w: r.width, h: r.height, l: r.left, t: r.top, r: r.right, b: r.bottom } }))
      for (const x of rail) need(x.w >= 47.5 && x.h >= 47.5 && x.l >= -.5 && x.t >= -.5 && x.r <= vw + .5 && x.b <= vh + .5, 'rail button ' + x.id + ' ' + JSON.stringify(x))
      const emoji = await page.evaluate(() => {
        const text = document.body.innerText + ' ' + [...document.querySelectorAll('[title],[aria-label],[data-label]')].map(e => (e.title || '') + (e.getAttribute('aria-label') || '') + (e.dataset.label || '')).join(' ')
        return (text.match(/\p{Extended_Pictographic}/gu) || []).join('')
      })
      need(emoji === '', 'emoji on the page: ' + emoji)
      return 'button ' + Math.round(b.w) + 'x' + Math.round(b.h) + ', ' + rail.length + ' rail buttons all >= 48 px and inside the window, no emoji'
    })
  }

  // the animation: with motion allowed the fall takes 300-500 ms and ends; with reduced motion the result is instant
  await fresh({ w: 844, h: 390, reduce: false })
  await law('G2-motion', 'motion on: falls for 300-500 ms then rests; reduced motion: no fall at all', async () => {
    await buildFloating()
    const t0 = Date.now()
    await press('jatuh')
    const early = await S()
    need(early.falling === 1, 'no fall in flight right after the tap')
    await page.waitForFunction(() => JSON.parse(render_game_to_text()).falling === 0, { timeout: 2000, polling: 16 })
    const took = Date.now() - t0
    need(took >= 300 && took <= 700, 'the fall lasted ' + took + ' ms (tap overhead included), wanted about 300-500')
    await fresh({ w: 844, h: 390, reduce: true })
    await buildFloating()
    await press('jatuh')
    const calm = await S()
    need(calm.falling === 0, 'reduced motion still animates')
    need(blocks(calm).some(x => x.x === 1 && x.y === 2), 'reduced motion: not settled instantly: ' + pos(calm))
    return 'fall in flight after the tap, over in ' + took + ' ms; reduced motion: falling 0 and already landed'
  })

  await law('G2-errors', 'no page errors across all runs', async () => {
    need(errors.length === 0, 'page errors: ' + errors.slice(0, 3).join(' | '))
    return '0 page errors'
  })
} finally {
  await browser.close()
}
const failed = results.filter(([, ok]) => !ok).map(([id]) => id)
console.log((failed.length ? 'FAIL' : 'PASS') + ' PRD-86 Bengkel Balok jatuh: ' + (results.length - failed.length) + '/' + results.length + ' laws green' + (failed.length ? ', failing: ' + failed.join(', ') : ''))
process.exit(failed.length ? 1 : 0)
