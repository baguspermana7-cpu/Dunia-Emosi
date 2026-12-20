// qa-bengkel-nudge-hold.mjs: v66.26, two owner "critical bug" reports (2026-12-20, tablet video + screenshot).
//   R1 reach: on a big character (5 x 10) a guitar placed low on the body is held with both hands, a microphone at the
//      bottom with one (it was out of a fixed 1.85-cell reach from the shoulders, so the arms hung free).
//   R2 face nudge: arrow buttons next to - / + move the selected face .1 cell per tap (right x3 = +.3, down = +.1),
//      one undo step each, it stays on its character.
//   R3 accessory nudge: the same pad moves the selected accessory .1 cell per tap.
//   R4 holds still: while its face (or accessory) is selected the character stops swaying and breathing (canvas
//      pixels identical over 1 s); with nothing selected it moves (the still is the selection, not a frozen page).
//   R5 layout: both handles at 390x844 and 1280x800 inside the paper, every button >= 48 px, screenshots.
//   R7 the star stays free: with the taller handle, a part selected low on the paper put its handle over the paper's
//      star button (main menu) at 390 px, and the next tap on the star hit the handle. At 390x844 and 844x390, for
//      a character high, middle and low on the paper, the star's centre hit-tests to #main-menu with either handle open.
import { mkdir } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
let puppeteer
try { puppeteer = (await import('puppeteer')).default } catch { puppeteer = (await import('/home/baguspermana7/rz-work/node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js')).default }

const base = process.env.QA_BASE || 'http://127.0.0.1:8321'
const shots = process.env.QA_SHOTS || path.join(os.tmpdir(), 'qa-nudge-hold')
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
  try { const evidence = await run(); results.push([id, true]); console.log('PASS ' + id + ' - ' + title + ': ' + evidence) } catch (error) { results.push([id, false]); console.log('FAIL ' + id + ' - ' + title + ': ' + String(error.message || error).slice(0, 400)) }
}
const need = (condition, message) => { if (!condition) throw new Error(message) }
const S = () => page.evaluate(() => JSON.parse(render_game_to_text()))
const block = (x, y) => ({ key: 'unit', vector: 'block', x, y, hue: 50, brightness: 0, cells: [[0, 0]] })
const FACE = (x, y) => ({ key: 'face-custom', vector: 'face-custom', x, y, hue: 0, brightness: 0, cells: [[0, 0]], parts: { eye: 'round', mouth: 'smile' } })
const acc = (id, x, y, ox, oy) => ({ key: 'acc', vector: 'acc', acc: id, x, y, hue: 0, brightness: 0, cells: [[0, 0]], ox, oy, s: 1, rot: 0, flip: false, z: 0, color: '#c2410c' })
const BIG = []; for (let y = 0; y < 10; y++) for (let x = 0; x < 5; x++) BIG.push(block(x, y))
const SMALL = [block(0, 0), block(1, 0), block(0, 1), block(1, 1), block(0, 2), block(1, 2)]

async function seed(stamps, { w = 1000, h = 657, reduced = false } = {}) {
  await page.setViewport({ width: w, height: h, hasTouch: true })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }])
  await page.goto(url)
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('dunia-players', JSON.stringify([{ animal: 'qa-alpha' }])); localStorage.setItem('dunia-active-slot', '[0]'); localStorage.setItem('dunia-emosi-sound', 'off') })
  await page.goto(url)
  await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
  await page.evaluate(stamps => avatarScopedSet('bengkel-balok-v1', JSON.stringify({ slot: 0, slots: [JSON.stringify({ v: 1, stamps }), null, null] })), stamps)
  await page.reload()
  await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
  await sleep(500)
}
async function at(cx, cy) {
  const r = await page.$eval('#world', e => e.getBoundingClientRect().toJSON()), { camera } = await S()
  return [r.left + camera.x + cx * camera.zoom, r.top + camera.y + cy * camera.zoom]
}
const tapSel = async sel => { const el = await page.$(sel); need(el, sel + ' missing'); await el.tap(); await sleep(250) }
async function selectFace() {
  await tapSel('#wajah')
  if (await page.evaluate(() => document.getElementById('face-dialog').open)) {
    await tapSel('#face-presets button[aria-label="Wajah ceria"]')
    await page.waitForFunction(() => !document.getElementById('face-dialog').open); await sleep(250)
  }
  const f = (await S()).faces[0]
  await page.touchscreen.tap(...await at(f.x + (f.fx || 0) + .5, f.y + (f.fy || 0) + .5)); await sleep(350)
  need(await page.evaluate(() => !document.getElementById('face-handle').hidden), 'the face handle did not open')
}
async function selectAcc() {
  // #aksesori sits in the main menu (as a child reaches it)
  if (!(await page.$eval('#main-dialog', d => d.open))) { await tapSel('#main-menu'); await page.waitForFunction(() => document.getElementById('main-dialog').open, { timeout: 3000 }) }
  const box = await page.$eval('#aksesori', e => { e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })
  await page.touchscreen.tap(...box); await sleep(350)
  if (await page.evaluate(() => document.getElementById('acc-dialog').open)) { await tapSel('#acc-close') }
  need((await S()).tool === 'accessory', 'the accessory tool did not open: ' + (await S()).tool)
  const a = (await page.evaluate(() => BengkelView.accs()))[0], r = await page.$eval('#world', e => e.getBoundingClientRect().toJSON())   // canvas px
  await page.touchscreen.tap(r.left + a.x, r.top + a.y); await sleep(350)
  need(await page.evaluate(() => !document.getElementById('acc-handle').hidden), 'the accessory handle did not open')
}
const held = async () => (await page.evaluate(() => BengkelView.hands()))[0]?.filter(h => h.target).length ?? -1

// ---- R1 reach -----------------------------------------------------------------------------------------------------
await law('R1', 'big character (5 x 10): a guitar low on the body is held by 2 hands, a microphone at the bottom by 1', async () => {
  const out = []
  for (const [id, x, y, ox, oy, want] of [['guitar-star', 2, 5, 0, 0, 2], ['mic', 3, 8, .2, 0, 1], ['drum', 2, 6, 0, 0, 2]]) {
    await seed([...BIG, FACE(1, 1), acc(id, x, y, ox, oy)])
    const n = await held()
    need(n === want, id + ' at ' + x + ',' + y + ': ' + n + ' hands (want ' + want + ')')
    const hs = (await page.evaluate(() => BengkelView.hands()))[0].filter(h => h.target)
    for (const h of hs) need(Math.hypot(h.hand[0] - h.target[0], h.hand[1] - h.target[1]) <= 2, id + ' ' + h.side + ' hand ' + h.hand.map(Math.round) + ' is not on its grip ' + h.target.map(Math.round))
    out.push(id + ' ' + n)
  }
  await page.screenshot({ path: path.join(shots, 'big-holds-drum.png') })
  return out.join(', ') + ' (hands on their grips within 2 px)'
})

// ---- R2 face nudge ------------------------------------------------------------------------------------------------
await law('R2', 'face arrows: right x3 = +.3 cell, down = +.1 cell, one undo step each, still on its character', async () => {
  await seed([...SMALL, FACE(0, 0)])
  await selectFace()
  const f0 = (await S()).faces[0]
  for (let i = 0; i < 3; i++) await tapSel('#face-handle [data-nudge="right"]')
  await tapSel('#face-handle [data-nudge="down"]')
  const f1 = (await S()).faces[0], dx = (f1.x + f1.fx) - (f0.x + f0.fx), dy = (f1.y + f1.fy) - (f0.y + f0.fy)
  need(Math.abs(dx - .3) < .011 && Math.abs(dy - .1) < .011, 'face moved ' + dx.toFixed(3) + ', ' + dy.toFixed(3) + ' (want .3, .1)')
  need((await S()).alive === 1, 'the face left its character')
  need(await page.evaluate(() => !document.getElementById('face-handle').hidden), 'the handle closed after a nudge')
  await tapSel('#undo')
  const f2 = (await S()).faces[0]
  need(Math.abs((f2.y + f2.fy) - (f0.y + f0.fy)) < .011 && Math.abs((f2.x + f2.fx) - (f1.x + f1.fx)) < .011, 'one undo did not take back exactly the last nudge')
  return 'moved ' + dx.toFixed(2) + ', ' + dy.toFixed(2) + '; one undo = one nudge'
})

// ---- R3 accessory nudge -------------------------------------------------------------------------------------------
await law('R3', 'accessory arrows: left x2 = -.2 cell, up = -.1 cell', async () => {
  await seed([...SMALL, FACE(0, 0), acc('mic', 1, 1, .9, 0)])
  await selectAcc()
  const a0 = (await page.evaluate(() => BengkelView.accs()))[0]
  await tapSel('#acc-handle [data-nudge="left"]'); await tapSel('#acc-handle [data-nudge="left"]'); await tapSel('#acc-handle [data-nudge="up"]')
  const a1 = (await page.evaluate(() => BengkelView.accs()))[0], z = (await S()).camera.zoom, dx = (a1.x - a0.x) / z, dy = (a1.y - a0.y) / z
  need(Math.abs(dx + .2) < .051 && Math.abs(dy + .1) < .051, 'accessory moved ' + dx.toFixed(2) + ', ' + dy.toFixed(2) + ' (want -.2, -.1)')
  need(await page.evaluate(() => !document.getElementById('acc-handle').hidden), 'the handle closed after a nudge')
  return 'moved ' + dx.toFixed(2) + ', ' + dy.toFixed(2)
})

// ---- R4 holds still -----------------------------------------------------------------------------------------------
const bodyPixels = () => page.evaluate(() => {
  const c = document.getElementById('world'), s = JSON.parse(render_game_to_text()), z = s.camera.zoom, k = c.width / c.getBoundingClientRect().width
  // the top-right of the tower (5 wide, 10 tall): where a sway shows most; the face is at the left
  const x0 = Math.round((s.camera.x + 3.2 * z) * k), y0 = Math.round((s.camera.y - .3 * z) * k), w = Math.round(2.4 * z * k), h = Math.round(1.6 * z * k)
  const d = c.getContext('2d').getImageData(x0, y0, w, h).data
  let hash = 0; for (let i = 0; i < d.length; i += 4) hash = (hash * 31 + d[i] + d[i + 1] * 7 + d[i + 2] * 13) | 0
  return hash
})
await law('R4', 'a selected face holds its character still (pixels same over 1 s); unselected it sways', async () => {
  await seed([...BIG, FACE(1, 1)])
  const free = new Set(); for (let i = 0; i < 5; i++) { free.add(await bodyPixels()); await sleep(250) }
  need(free.size >= 3, 'unselected the tower is already still (' + free.size + ' distinct frames of 5): the law cannot tell')
  await selectFace(); await sleep(300)
  const still = new Set(); for (let i = 0; i < 5; i++) { still.add(await bodyPixels()); await sleep(250) }
  need(still.size === 1, 'with its face selected the tower still moves: ' + still.size + ' distinct frames of 5')
  return 'unselected ' + free.size + ' distinct frames of 5; face selected ' + still.size
})

// ---- R5 layout ----------------------------------------------------------------------------------------------------
await law('R5', 'both handles at 390x844 and 1280x800: inside the paper, buttons >= 48 px, screenshots', async () => {
  const notes = []
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    for (const kind of ['face', 'acc']) {
      await seed([...SMALL, FACE(0, 0), acc('mic', 1, 1, .9, 0)], { w, h })
      await (kind === 'face' ? selectFace() : selectAcc())
      const m = await page.evaluate(id => {
        const el = document.getElementById(id), r = el.getBoundingClientRect(), p = document.getElementById('world').getBoundingClientRect()
        const btns = [...el.querySelectorAll('button')].filter(b => b.offsetWidth)
        return { inside: r.left >= p.left - 1 && r.right <= p.right + 1 && r.top >= p.top - 1 && r.bottom <= p.bottom + 1, min: Math.min(...btns.map(b => Math.min(b.offsetWidth, b.offsetHeight))), pads: el.querySelectorAll('[data-nudge]').length }
      }, kind + '-handle')
      need(m.pads === 4, w + 'x' + h + ' ' + kind + ': ' + m.pads + ' arrow buttons')
      need(m.inside, w + 'x' + h + ' ' + kind + ' handle sticks out of the paper')
      need(m.min >= 48, w + 'x' + h + ' ' + kind + ' smallest button ' + m.min + ' px')
      await page.screenshot({ path: path.join(shots, kind + '-handle-' + w + 'x' + h + '.png') })
      notes.push(w + 'x' + h + ' ' + kind + ' min ' + m.min)
    }
  }
  return notes.join('; ')
})

// ---- R7 the star button stays free ------------------------------------------------------------------------------
await law('R7', 'with the face or accessory handle open, the star button (main menu) is never covered: 390x844 and 844x390, character on the floor, 2 and 4 rows up', async () => {
  const notes = []
  for (const [w, h] of [[390, 844], [844, 390]]) {
    for (const dy of [0, -2, -4]) {   // on the floor, then stacked higher (rows grow downward)
      for (const kind of ['face', 'acc']) {
        await seed([...SMALL.map(b => ({ ...b, y: b.y + dy })), FACE(0, dy), acc('mic', 1, 1 + dy, .9, 0)], { w, h })
        await (kind === 'face' ? selectFace() : selectAcc())
        const hit = await page.evaluate(id => {
          const m = document.getElementById('main-menu').getBoundingClientRect(), e = document.elementFromPoint(m.left + m.width / 2, m.top + m.height / 2)
          return { ok: !!e?.closest('#main-menu'), on: e?.closest('[id]')?.id || e?.tagName, handle: document.getElementById(id).getBoundingClientRect().toJSON() }
        }, kind + '-handle')
        need(hit.ok, w + 'x' + h + ' character at row ' + dy + ', ' + kind + ' handle: the star centre hits ' + hit.on + ' (handle ' + [hit.handle.left, hit.handle.top, hit.handle.right, hit.handle.bottom].map(Math.round) + ')')
        notes.push(w + 'x' + h + ' row ' + dy + ' ' + kind)
      }
    }
  }
  await page.screenshot({ path: path.join(shots, 'star-free-844x390.png') })
  return notes.length + ' cases, star free in all'
})

await law('R6', '0 page errors', async () => { need(errors.length === 0, errors.slice(0, 3).join(' | ')); return '0 errors' })
await browser.close()
const failed = results.filter(r => !r[1])
console.log((failed.length ? 'FAIL' : 'PASS') + ' Bengkel nudge + hold: ' + (results.length - failed.length) + '/' + results.length + ' laws green')
process.exit(failed.length ? 1 : 0)
