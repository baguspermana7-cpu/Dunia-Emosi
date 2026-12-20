// PRD-96 gate (Bengkel Balok background music). Owner 2026-12-19: "Bengkel balok kasih background music ini volume
// 20-30% aja. Ada 2 ini gantian aja terus." Real taps, the shared DuniaMusic player, audio muted at the browser.
//   TMPDIR=$HOME/.cache/qa-tmp flock -w 900 /tmp/claude-1000/kereta-browser.lock timeout 600 \
//     env QA_BASE=http://127.0.0.1:<port> node tools/qa-bengkel-bgm.mjs
// L1 silent before the first tap; after it the first song plays at 20-30 % volume
// L2 the two songs take turns: 1 -> 2 -> 1
// L3 the page sound switch stops and restarts it
// L4 the Musik latar switch in the menu stops it, and the choice survives a reload
// L5 Pesta musik: the theme dips under the party tune and comes back after it
// L6 a hidden tab pauses it
// L7 both files are served (200, or 304 from the cache) and small (< 400 kB); 0 page errors
// L8 a strict device (iPad/iPhone Safari, an Android app WebView): play() works only inside a tap and unlocks that one
//    player, and audio.volume is read-only. The music still starts on the first tap, sounds at 20-30 %, and song 2 follows
let puppeteer
try { puppeteer = (await import('puppeteer')).default } catch { puppeteer = (await import('/home/baguspermana7/rz-work/node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js')).default }

const base = process.env.QA_BASE || 'http://127.0.0.1:8321'
const url = base + '/games/bengkel-balok.html'
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--mute-audio'] })
const page = await browser.newPage()
const errors = [], files = new Map()
page.on('pageerror', error => errors.push('pageerror ' + error.message))
page.on('response', response => {
  if (response.status() >= 400) errors.push(response.status() + ' ' + response.url())
  const m = response.url().match(/bengkel-tema-\d\.mp3/)
  if (m) files.set(m[0], response.status())
})

const results = []
async function law(id, title, run) {
  try { results.push([id, true, await run()]); console.log('PASS ' + id + ' - ' + title + ': ' + results.at(-1)[2]) }
  catch (error) { results.push([id, false]); console.log('FAIL ' + id + ' - ' + title + ': ' + String(error.message).split('\n')[0]) }
}
const need = (condition, message) => { if (!condition) throw new Error(message) }
const bgm = () => page.evaluate(() => globalThis.BengkelView?.bgm?.() ?? null)
async function until(test, ms, what) {
  const end = Date.now() + ms
  let last
  while (Date.now() < end) { last = await bgm(); if (last && test(last)) return last; await sleep(100) }
  throw new Error(what + ' within ' + ms + ' ms; last ' + JSON.stringify(last))
}
async function pressRaw(selector) {
  const box = await page.$eval(selector, element => { const r = element.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })
  await page.touchscreen.tap(box.x, box.y); await sleep(150)
}
async function menu(selector) {
  await pressRaw('#main-menu'); await page.waitForFunction(() => document.getElementById('main-dialog').open); await sleep(150)
  await pressRaw(selector)
}
async function tapPaper() {
  const r = await page.$eval('#world', element => element.getBoundingClientRect().toJSON())
  await page.touchscreen.tap(r.left + r.width * .8, r.top + r.height * .2); await sleep(150)
}
async function open() {
  await page.goto(url)
  await page.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active)
  await sleep(300)
}

await page.setViewport({ width: 1000, height: 657, hasTouch: true })
await page.goto(url)
await page.evaluate(() => {
  localStorage.clear()
  localStorage.setItem('dunia-players', JSON.stringify([{ animal: 'qa-alpha' }]))
  localStorage.setItem('dunia-active-slot', '[0]')
  localStorage.setItem('dunia-emosi-sound', 'on')
})
await open()

await law('L1', 'silent before the first tap; after it song 1 plays at 20-30 % volume', async () => {
  const before = await bgm()
  need(before && !before.playing, 'before a tap: ' + JSON.stringify(before))
  await pressRaw('#pan'); await tapPaper()
  const s = await until(b => b.playing && b.vol >= .2, 3000, 'no music at 20 % or more')
  need(s.vol <= .3 && s.src === 'bengkel-tema-1.mp3', 'playing ' + JSON.stringify(s))
  return 'before: playing ' + before.playing + '; after a tap: ' + s.src + ' at ' + Math.round(s.vol * 100) + ' %'
})

await law('L2', 'the two songs take turns: 1 -> 2 -> 1', async () => {
  const two = await until(b => b.playing && b.src === 'bengkel-tema-2.mp3', 26000, 'song 2 did not follow song 1')
  const one = await until(b => b.playing && b.src === 'bengkel-tema-1.mp3', 26000, 'song 1 did not follow song 2')
  return 'song 2 at ' + Math.round(two.vol * 100) + ' %, then song 1 again at ' + Math.round(one.vol * 100) + ' %'
})

await law('L3', 'the page sound switch stops it and starts it again', async () => {
  await pressRaw('#sound')
  const off = await until(b => !b.playing, 3000, 'still playing with sound off')
  await pressRaw('#sound')
  const on = await until(b => b.playing && b.vol >= .2, 3000, 'silent after sound on')
  return 'sound off: playing ' + off.playing + '; on: ' + Math.round(on.vol * 100) + ' %'
})

await law('L4', 'Musik latar in the menu stops it, survives a reload, and starts it again', async () => {
  await menu('#musik-latar')
  const off = await until(b => !b.playing && !b.on, 3000, 'still playing after Musik latar off')
  need(await page.$eval('#musik-latar', e => e.getAttribute('aria-pressed')) === 'false', 'Musik latar still pressed')
  await open(); await pressRaw('#pan'); await tapPaper(); await sleep(800)
  const kept = await bgm()
  need(kept && !kept.playing && !kept.on, 'after a reload: ' + JSON.stringify(kept))
  await menu('#musik-latar')
  const on = await until(b => b.playing && b.on && b.vol >= .2, 3000, 'silent after Musik latar on')
  return 'off: playing ' + off.playing + '; after a reload still off; on again: ' + Math.round(on.vol * 100) + ' %'
})

await law('L5', 'Pesta musik: the theme dips to under 10 % and comes back after the party', async () => {
  await menu('#musik')
  const dip = await until(b => b.playing && b.vol < .1, 3000, 'no dip under the party tune')
  await menu('#musik')
  const back = await until(b => b.playing && b.vol >= .2, 3000, 'no return after the party')
  return 'party: ' + Math.round(dip.vol * 100) + ' %; after: ' + Math.round(back.vol * 100) + ' %'
})

await law('L6', 'a hidden tab pauses it', async () => {
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')) })
  const hidden = await until(b => !b.playing, 3000, 'still playing in a hidden tab')
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')) })
  const shown = await until(b => b.playing, 3000, 'not back when shown')
  return 'hidden: playing ' + hidden.playing + '; shown: playing ' + shown.playing
})

await law('L7', 'both files served and small; 0 page errors', async () => {
  const fs = await import('node:fs')
  const root = new URL('..', import.meta.url).pathname
  const sizes = ['bengkel-tema-1.mp3', 'bengkel-tema-2.mp3'].map(f => fs.statSync(root + 'assets/audio/' + f).size)
  need(files.get('bengkel-tema-1.mp3') < 400 && files.get('bengkel-tema-2.mp3') < 400, 'served: ' + JSON.stringify([...files]))
  need(sizes.every(n => n < 400000), 'sizes ' + sizes)
  need(!errors.length, errors.slice(0, 3).join(' | '))
  return 'served ' + JSON.stringify([...files]) + ', ' + sizes.map(n => Math.round(n / 1024) + ' kB').join(' + ') + ', 0 errors'
})

await law('L8', 'strict device (play only inside a tap, per player; volume read-only): music on the first tap at 20-30 %, song 2 follows', async () => {
  const strict = await browser.newPage()
  const errs = []
  strict.on('pageerror', error => errs.push(error.message))
  await strict.evaluateOnNewDocument(() => {
    // the WebKit / WebView rule: a media element may start only in a tap's own handler; once started it stays allowed
    const real = HTMLMediaElement.prototype.play, allowed = new WeakSet()
    HTMLMediaElement.prototype.play = function () {
      const e = window.event, tap = e && ['pointerup', 'touchend', 'click', 'keydown', 'mouseup'].includes(e.type)
      if (!tap && !allowed.has(this)) return Promise.reject(new DOMException('no gesture', 'NotAllowedError'))
      allowed.add(this)
      return real.call(this)
    }
    Object.defineProperty(HTMLMediaElement.prototype, 'volume', { configurable: true, get() { return 1 }, set() {} })   // iOS: always 1
  })
  await strict.setViewport({ width: 1000, height: 657, hasTouch: true })
  await strict.goto(url)
  await strict.evaluate(() => { localStorage.clear(); localStorage.setItem('dunia-players', JSON.stringify([{ animal: 'qa-alpha' }])); localStorage.setItem('dunia-active-slot', '[0]') })
  await strict.goto(url)
  await strict.waitForFunction(() => globalThis.render_game_to_text && JSON.parse(render_game_to_text()).active); await sleep(300)
  const r = await strict.$eval('#world', element => element.getBoundingClientRect().toJSON())
  await strict.touchscreen.tap(r.left + r.width * .8, r.top + r.height * .2)
  const read = () => strict.evaluate(() => globalThis.BengkelView?.bgm?.() ?? null)
  const wait = async (test, ms, what) => { const end = Date.now() + ms; let last; while (Date.now() < end) { last = await read(); if (last && test(last)) return last; await sleep(100) } throw new Error(what + ' within ' + ms + ' ms; last ' + JSON.stringify(last)) }
  const one = await wait(b => b.playing && b.out >= .2, 3000, 'no music after the first tap')
  need(one.out <= .3 && one.src === 'bengkel-tema-1.mp3', 'first song ' + JSON.stringify(one))
  const two = await wait(b => b.playing && b.src === 'bengkel-tema-2.mp3' && b.out >= .2, 26000, 'song 2 did not follow on a strict device')
  need(two.out <= .3 && !errs.length, 'song 2 ' + JSON.stringify(two) + ' errors ' + errs.slice(0, 2).join(' | '))
  await strict.close()
  return 'song 1 heard at ' + Math.round(one.out * 100) + ' %, then song 2 at ' + Math.round(two.out * 100) + ' %, 0 page errors'
})

await browser.close()
const failed = results.filter(r => !r[1])
console.log((failed.length ? 'FAIL' : 'PASS') + ' qa-bengkel-bgm: ' + (results.length - failed.length) + '/' + results.length)
process.exit(failed.length ? 1 : 0)
