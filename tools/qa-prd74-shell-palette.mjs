#!/usr/bin/env node
// PRD-74 (owner 2026-12-07, full UI/UX pass): the app shell speaks one design language, the "Kebun Pagi" palette
// (games/dunia-palette.css, owner 2026-12-06: violet primaries and navy-cast panels banned). The shell is what every
// child and parent passes through: hub welcome, mode, names, game map, progress, settings, parent gate, Cek Kemampuan.
// Game worlds keep their own art. Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd74-shell-palette.mjs
//   S1 no shell surface paints violet: every visible element's text, background, border and gradient colours sit
//      outside the violet hue band (235-300 deg, saturation >= 25 %, alpha >= .15). Pictures (img, canvas, svg) excluded.
//   S2 no label breaks inside a word: game map tile names and buttons wrap only between words
//   S3 tap targets >= 44 px, 0 sideways scroll, 0 page errors; at 390x844 and 1280x800
//   S5 while a dialog is open (settings, parent gate) no cinema layer (.dcine, z 2147483000) is visible over it
//   S4 everything tappable is reachable by keyboard: an [onclick] that is not a button or link has a role and a tabindex
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8097').replace(/\/$/, '')
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }

const STATES = [
  ['hub welcome', 'index.html', null],
  ['hub mode', 'index.html', "showScreen('screen-mode')"],
  ['hub names', 'index.html', "showScreen('screen-names')"],
  ['hub map', 'index.html', "showScreen('screen-menu')"],
  ['hub progress gate', 'index.html', 'showDashboard()'],
  ['hub settings', 'index.html', 'openSettingsFromPause()'],
  ['cek kemampuan', 'games/cek-kemampuan.html', null]
]

const probe = () => {
  const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60 } return [h, s, l] }
  const violet = str => [...String(str).matchAll(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/g)].some(m => { const a = m[4] === undefined ? 1 : +m[4]; if (a < .15) return false; const [h, s] = hsl(+m[1], +m[2], +m[3]); return h >= 235 && h <= 300 && s >= .25 })
  const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && cs.visibility !== 'hidden' && +cs.opacity > .05 && e.checkVisibility && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) }
  const name = e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.classList[0] ? '.' + e.classList[0] : '')) + ' "' + (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 18) + '"'
  const bad = [], split = [], small = [], keys = []
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('svg, canvas, [aria-hidden="true"]') || /^(IMG|CANVAS|SVG|VIDEO|SCRIPT|STYLE|PICTURE|SOURCE)$/i.test(e.tagName) || !vis(e)) continue
    const cs = getComputedStyle(e), own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
    // a surface = something you read or press, or a panel holding text that is smaller than the screen; full-screen
    // backdrops and empty decorations are scenery (the hero art, the map sky)
    const r0 = e.getBoundingClientRect(), act = e.matches('button, input, select, textarea, a[href], [onclick], [role=button], [tabindex]')
    const panel = !own && !act && r0.width * r0.height < innerWidth * innerHeight * .6 && (e.textContent || '').trim().length > 0
    if (!own && !act && !panel) continue
    const parts = [cs.backgroundColor, cs.backgroundImage.startsWith('url') ? '' : cs.backgroundImage, cs.boxShadow]
    ;['Top', 'Right', 'Bottom', 'Left'].forEach(s => { if (parseFloat(cs['border' + s + 'Width']) > 0) parts.push(cs['border' + s + 'Color']) })
    if (own) parts.push(cs.color)
    if (parts.some(violet)) bad.push(name(e) + (window.__v ? ' ' + parts.filter(violet).join(' ').slice(0, 80) : ''))
    if (own && e.matches('button *, button, [class*="tile"] *, [class*="label"], [class*="name"], [class*="node"] *')) {
      for (const n of e.childNodes) {
        if (n.nodeType !== 3) continue
        const re = /\S+/g; let m
        while ((m = re.exec(n.textContent))) { const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); const tops = new Set([...rg.getClientRects()].filter(r => r.width > 0).map(r => Math.round(r.top))); if (tops.size > 1) split.push(m[0]) }
      }
    }
    if (e.matches('[onclick]:not(button):not(a):not(input):not([onclick*="event.target===this"])') && !(e.tabIndex >= 0 && e.getAttribute('role'))) keys.push(name(e))
    if (e.matches('button, a[href], [role=button]')) { const r = e.getBoundingClientRect(); if (r.width < 44 || r.height < 44) small.push(name(e) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)) }
  }
  return { bad: [...new Set(bad)], split: [...new Set(split)], small, keys, sx:document.documentElement.scrollWidth - innerWidth }
}

const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--mute-audio'] })
try {
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    for (const [label, path, js] of STATES) {
      const p = await b.newPage(), errs = []
      p.on('pageerror', e => errs.push(String(e.message).slice(0, 100)))
      await p.setViewport({ width: w, height: h, isMobile: w < 900, hasTouch: w < 900 })
      await p.goto(BASE + '/' + path, { waitUntil: 'load' }); await sleep(1500)
      if (process.env.VERBOSE) await p.evaluate(() => { window.__v = 1 })
      if (js) { await p.evaluate(js); await sleep(900) }
      const views = [await p.evaluate(probe)]
      if (label === 'hub map') for (let i = 1; i <= 8; i++) {   // the map is long: check it screen by screen
        const moved = await p.evaluate(k => { const before = scrollY; window.scrollTo({ top: k * innerHeight * .8, behavior: 'instant' }); return scrollY !== before }, i)   // html has scroll-behavior: smooth
        if (!moved) break
        await sleep(350); views.push(await p.evaluate(probe))
      }
      const bad = [...new Set(views.flatMap(v => v.bad))], split = [...new Set(views.flatMap(v => v.split))], small = [...new Set(views.flatMap(v => v.small))], sx = Math.max(...views.map(v => v.sx))
      const tag = `${w}x${h} ${label}`
      ok(!bad.length, `S1 ${tag}: violet surfaces ${bad.length} ${bad.slice(0, process.env.VERBOSE ? 40 : 4).join(process.env.VERBOSE ? '\n      ' : ', ')}`)
      ok(!split.length, `S2 ${tag}: words broken across lines ${split.length} ${split.slice(0, 5).join(' ')}`)
      ok(!small.length && sx <= 0 && !errs.length, `S3 ${tag}: targets < 44 px ${small.length} ${small.slice(0, 3).join(', ')}; sideways ${sx}; page errors ${errs.length} ${errs[0] || ''}`)
      const keys = [...new Set(views.flatMap(v => v.keys))]
      if (/settings|gate/.test(label)) {
        const cine = await p.evaluate(() => { const dlg = [...document.querySelectorAll('[aria-modal="true"]')].find(d => d.getBoundingClientRect().width > 0 && getComputedStyle(d).display !== 'none'); return { dlg: !!dlg, cine: [...document.querySelectorAll('.dcine')].filter(c => getComputedStyle(c).visibility !== 'hidden' && getComputedStyle(c).display !== 'none').length } })
        ok(cine.dlg && !cine.cine, `S5 ${tag}: dialog open ${cine.dlg}, cinema layers drawn over it ${cine.cine}`)
      }
      ok(!keys.length, `S4 ${tag}: tappable things a keyboard cannot reach (no role + tabindex) ${keys.length} ${keys.slice(0, 3).join(', ')}`)
      await p.close()
    }
  }
} finally { await b.close() }
console.log(`qa-prd74-shell-palette: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
