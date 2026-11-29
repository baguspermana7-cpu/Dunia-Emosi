import puppeteer from 'puppeteer'
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'

const base = process.env.QA_BASE || 'http://127.0.0.1:8093'
const url = base + '/games/bengkel-balok.html'
const manifest = JSON.parse(await readFile(new URL('../games/assets/bengkel-balok/manifest.json', import.meta.url)))
const shots = process.env.QA_SHOTS
if (shots) await mkdir(shots, { recursive: true })
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage()
const errors = []
page.on('pageerror', error => errors.push(error.message))
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
page.on('requestfailed', request => errors.push(request.url()))
page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()) })
const viewport = (width, height) => page.setViewport({ width, height, hasTouch: true })
const state = () => page.evaluate(() => JSON.parse(render_game_to_text()))
const ready = () => page.waitForFunction(() => JSON.parse(render_game_to_text()).active)
const click = id => page.click('#' + id)
const range = (id, value) => page.$eval('#' + id, (input, n) => {
  input.value = n
  input.dispatchEvent(new Event('input', { bubbles: true }))
}, value)
const rect = () => page.$eval('#world', e => e.getBoundingClientRect().toJSON())
const tap = async (x, y) => {
  const r = await rect()
  await page.touchscreen.tap(r.left + x, r.top + y)
}
const move = async (x, y) => {
  const r = await rect()
  await page.mouse.move(r.left + x, r.top + y)
}
const text = id => page.$eval('#' + id, e => e.textContent)
async function pick(label) {
  const handle = await page.evaluateHandle(name =>
    [...document.querySelectorAll('#catalog-items button')].find(e => e.textContent === name), label)
  try {
    const button = handle.asElement()
    assert.ok(button, 'Catalogue button missing: ' + label)
    await button.click()
  } finally {
    await handle.dispose()
  }
}
const check = (law, actual, expected, mutated, evidence) => {
  assert.throws(() => assert.deepEqual(mutated, expected), { code: 'ERR_ASSERTION' })
  console.log('RED L' + law + ' — deliberate incorrect result rejected')
  assert.deepEqual(actual, expected)
  console.log('PASS L' + law + ' — ' + evidence)
}

try {
  await viewport(800, 800)
  await page.evaluateOnNewDocument(() => {
    const start = OscillatorNode.prototype.start
    window.bengkelTones = 0
    OscillatorNode.prototype.start = function (...args) {
      window.bengkelTones++
      return start.apply(this, args)
    }
  })
  await page.goto(url)
  await ready()
  await page.evaluate(() => {
    localStorage.setItem('dunia-players', JSON.stringify([{ animal: 'qa-alpha' }, { animal: 'qa-beta' }]))
    localStorage.setItem('dunia-active-slot', '[0,1]')
    localStorage.setItem('dunia-emosi-sound', 'off')
  })
  await page.reload()
  await ready()

  const placements = [], targets = []
  for (const zoom of [10, 20, 40, 20]) {
    await range('zoom', zoom)
    if (targets.length === 15) {
      await click('pan')
      await move(100, 100)
      await page.mouse.down()
      await move(143, 129)
      await page.mouse.up()
      await click('stamp')
    }
    const { camera } = await state()
    for (let i = 0; i < 5; i++) {
      const x = 91 + i * 45, y = 83 + i * 19
      targets.push([Math.floor((x - camera.x) / zoom), Math.floor((y - camera.y) / zoom)])
      await tap(x, y)
      const last = (await state()).stamps.at(-1)
      placements.push([last.x, last.y])
    }
  }
  check(1, placements, targets, placements.map(([x, y]) => [x + 1, y]), '20 touch taps at zoom 10, 20, 40 and after pointer drag')

  const previous = (await state()).stamps
  await move(120, 120)
  const ghost = (await state()).ghost
  await range('hue', 73)
  await range('brightness', -20)
  await move(120, 120)
  const changed = (await state()).ghost
  await tap(120, 120)
  const painted = (await state()).stamps
  check(2, [ghost.hue !== changed.hue, ghost.brightness !== changed.brightness, painted.slice(0, -1),
    painted.at(-1).hue, painted.at(-1).brightness], [true, true, previous, 73, -20],
  [false, true, previous, 73, -20], 'ghost changed immediately and the 20 existing stamps retained their colours')

  await click('next')
  await tap(350, 190)
  const beforeErase = (await state()).stamps
  await click('erase')
  await tap(350, 190)
  const erased = (await state()).stamps
  await click('undo')
  const restored = (await state()).stamps
  await click('clear')
  await click('clear')
  const cleared = (await state()).stamps
  await click('undo')
  const restoredAll = (await state()).stamps
  check(3, [beforeErase.at(-1).cells.length, erased, restored, cleared, restoredAll],
    [8, beforeErase.slice(0, -1), beforeErase, [], beforeErase],
    [8, beforeErase, beforeErase, [], beforeErase], 'eight-cell stamp erased in one tap, undo restored it and the cleared board')

  const readings = [], coordinates = []
  for (const action of [() => click('right'), () => range('zoom', 40), () => click('centre')]) {
    await action()
    await move(179, 141)
    const { camera } = await state()
    readings.push(await text('coords'))
    coordinates.push(Math.floor((179 - camera.x) / camera.zoom) + ', ' + Math.floor((141 - camera.y) / camera.zoom))
  }
  check(4, readings, coordinates, ['0, 0'], 'readout after pan, zoom and recentre ' + readings.join(' / '))

  const names = []
  for (const entry of manifest) {
    await click('catalogue')
    await pick(entry.folder)
    await pick(entry.name)
    names.push([(await state()).active, await text('stamp-name')])
  }
  const expectedNames = manifest.map(entry => [entry.key, entry.name])
  check(5, names, expectedNames, names.slice(1), manifest.length + ' entries selected from catalogue and confirmed in readout')
  await page.reload()
  await ready()
  const afterReload = (await state()).stamps
  await page.evaluate(() => localStorage.setItem('dunia-active-slot', '[1,0]'))
  await page.reload()
  await ready()
  const sibling = (await state()).stamps
  await page.evaluate(() => avatarScopedSet('bengkel-balok-v1', '{"slot":0,"slots":["{",null,null]}'))
  await page.reload()
  await ready()
  const damaged = (await state()).stamps
  check(6, [afterReload, sibling, damaged], [beforeErase, [], []], [[], sibling, damaged],
    beforeErase.length + ' stamps survive reload, second child and corrupt data open empty')

  await page.evaluate(() => localStorage.setItem('dunia-active-slot', '[0,1]'))
  await page.reload()
  await ready()
  const sizes = [[390, 844], [844, 390], [800, 1280], [1280, 800]]
  const health = []
  for (const [w, h] of sizes) {
    await viewport(w, h)
    await page.waitForFunction(width => innerWidth === width, {}, w)
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    health.push(await page.evaluate(() => {
      const controls = [...document.querySelectorAll('button, a[href], select, input')]
        .map(e => e.getBoundingClientRect()).filter(r => r.width && r.height)
      return [
        document.documentElement.scrollWidth - innerWidth,
        Math.floor(Math.min(...controls.map(r => Math.min(r.width, r.height)))),
        (document.body.innerText.match(/\p{Extended_Pictographic}/gu) || []).length
      ]
    }))
    if (shots) await page.screenshot({ path: shots + '/' + w + 'x' + h + '.png' })
  }
  check(7, [health, errors], [sizes.map(() => [0, 48, 0]), []], [[[1, 47, 1]], ['error']],
    '390x844, 844x390, 800x1280, 1280x800 each have 0 horizontal scroll, 48 px minimum controls, 0 emoji, 0 errors')

  await click('catalogue')
  if (shots) await page.screenshot({ path: shots + '/katalog.png' })
  await click('catalog-close')
  const beforeSound = await page.evaluate(() => bengkelTones)
  await tap(140, 100)
  const silent = await page.evaluate(() => bengkelTones)
  await click('sound')
  await tap(180, 100)
  const audible = await page.evaluate(() => [bengkelTones, localStorage.getItem('dunia-emosi-sound'),
    document.documentElement.lang, document.title])
  check(8, [beforeSound, silent, ...audible], [0, 0, 1, 'on', 'id', 'Bengkel Balok'],
    [0, 1, 1, 'on', 'en', 'Bengkel Balok'], 'Indonesian UI and shared mute produce 0 muted tones and 1 enabled tone')
  assert.deepEqual(errors, [])
  console.log('PASS PRD-62 Bengkel Balok — 8/8 browser laws')
} finally {
  await browser.close()
}
