// qa-bengkel-stuck.mjs: Bengkel Balok never gets stuck on a lost touch (owner 2026-12-20 "CRITICAL BUG ... stuck").
// A touch the system takes away (a three-finger screenshot, the notification shade, a floating bubble, an app switch)
// never sends pointerup or pointercancel to the page. Kept in the pointer list, it made every later tap look like a
// second finger: a pinch, which places nothing, until the page was reloaded.
//   S1 a lost touch (pointerdown, then nothing) followed by real taps: every tap places a block.
//   S2 a pointerdown whose capture fails (setPointerCapture throws) does not poison the list: the next tap places.
//   S3 the page hidden and shown again (app switch) mid-touch: the next tap places.
//   S4 a real two-finger pinch still zooms and places nothing (the pinch is not broken by the fix).
import os from 'node:os'
let puppeteer
try { puppeteer = (await import('puppeteer')).default } catch { puppeteer = (await import('/home/baguspermana7/rz-work/node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js')).default }
const base = process.env.QA_BASE || 'http://127.0.0.1:8321'
const url = base + '/games/bengkel-balok.html'
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage()
const errors = []
page.on('pageerror', error => errors.push('pageerror ' + error.message))
const results = []
async function law(id, title, run) {
  if (process.env.QA_ONLY && !process.env.QA_ONLY.split(',').includes(id)) return
  try { const evidence = await run(); results.push([id, true]); console.log('PASS ' + id + ' - ' + title + ': ' + evidence) } catch (error) { results.push([id, false]); console.log('FAIL ' + id + ' - ' + title + ': ' + String(error.message).split('\n')[0]) }
}
const need = (condition, message) => { if (!condition) throw new Error(message) }
const S = () => page.evaluate(() => JSON.parse(render_game_to_text()))
async function fresh() {
  await page.setViewport({ width: 1000, height: 657, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })
  await page.goto(url)
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('dunia-players', JSON.stringify([{ animal: 'qa-alpha' }])); localStorage.setItem('dunia-active-slot', '[0]'); localStorage.setItem('dunia-emosi-sound', 'off') })
  await page.goto(url)
  await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
  await sleep(300)
}
async function tapCell(cx, cy) {
  const r = await page.$eval('#world', e => e.getBoundingClientRect().toJSON()), { camera } = await S()
  await page.touchscreen.tap(r.left + camera.x + (cx + .5) * camera.zoom, r.top + camera.y + (cy + .5) * camera.zoom); await sleep(150)
}
// a lost touch: the page sees a pointerdown for a finger the system then takes away (no pointerup, no pointercancel)
const loseTouch = id => page.evaluate(id => {
  const c = document.getElementById('world'), r = c.getBoundingClientRect()
  c.dispatchEvent(new PointerEvent('pointerdown', { pointerId: id, pointerType: 'touch', isPrimary: true, button: 0, buttons: 1, clientX: r.left + 40, clientY: r.top + 40, bubbles: true }))
}, id)

await law('S1', 'a lost touch, then three real taps: three blocks placed', async () => {
  await fresh()
  await loseTouch(77)
  for (const [x, y] of [[0, 2], [2, 2], [4, 2]]) await tapCell(x, y)
  const n = (await S()).count
  need(n === 3, 'after a lost touch 3 taps placed ' + n + ' blocks')
  return '3 taps -> ' + n + ' blocks'
})

await law('S2', 'a pointerdown whose capture throws does not poison the list: the next taps place', async () => {
  await fresh()
  for (const id of [91, 92]) await loseTouch(id)   // synthetic ids: setPointerCapture throws NotFoundError on them
  await tapCell(0, 2); await tapCell(1, 1)
  const n = (await S()).count
  need(n === 2, 'after two failed captures 2 taps placed ' + n)
  return '2 taps -> ' + n + ' blocks'
})

await law('S3', 'the page hidden and shown again mid-touch (app switch): the next tap places', async () => {
  await fresh()
  const r = await page.$eval('#world', e => e.getBoundingClientRect().toJSON())
  await page.touchscreen.touchStart(r.left + 300, r.top + 200)
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) })
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); document.dispatchEvent(new Event('visibilitychange')) })
  // the system kept the finger: the browser still thinks it is down, the page must not
  await page.evaluate(() => {
    const c = document.getElementById('world'), r = c.getBoundingClientRect()
    c.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 55, pointerType: 'touch', isPrimary: false, button: 0, buttons: 1, clientX: r.left + 500, clientY: r.top + 200, bubbles: true }))
  })
  await page.touchscreen.touchEnd(); await sleep(150)
  const before = (await S()).count
  await tapCell(3, 2)
  const n = (await S()).count
  need(n === before + 1, 'after an app switch a tap placed ' + (n - before) + ' blocks')
  return 'tap after the switch -> +' + (n - before)
})

await law('S4', 'a real two-finger pinch still zooms and places nothing', async () => {
  await fresh()
  const r = await page.$eval('#world', e => e.getBoundingClientRect().toJSON()), z0 = (await S()).camera.zoom
  const cdp = await page.createCDPSession(), cx = r.left + 500, cy = r.top + 200
  const at = d => [{ x: cx - d, y: cy, id: 1 }, { x: cx + d, y: cy, id: 2 }]
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(40) })
  for (let d = 50; d <= 140; d += 10) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(d) }); await sleep(16) }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(250)
  const s = await S()
  need(s.camera.zoom > z0 * 1.3, 'zoom ' + z0 + ' -> ' + s.camera.zoom)
  need(s.count === 0, 'the pinch placed ' + s.count + ' blocks')
  await tapCell(0, 2)
  need((await S()).count === 1, 'a tap after the pinch placed ' + (await S()).count)
  return 'zoom ' + z0 + ' -> ' + s.camera.zoom.toFixed(1) + ', 0 blocks; a tap after it places 1'
})

await browser.close()
const failed = results.filter(([, ok]) => !ok).length
const real = errors.filter(e => !/NotFoundError|setPointerCapture/.test(e))
console.log((failed ? 'FAIL ' : 'PASS ') + 'qa-bengkel-stuck: ' + (results.length - failed) + '/' + results.length + (real.length ? ' | errors: ' + real.slice(0, 3).join(' ; ') : ''))
process.exit(failed || real.length ? 1 : 0)
