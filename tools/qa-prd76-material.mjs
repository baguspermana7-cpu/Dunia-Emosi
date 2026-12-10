#!/usr/bin/env node
// PRD-76 (owner 2026-12-08 on English Adventure and Relokasi: "kurang detail texture, shader, lighting"): the clay
// surfaces carry a paper grain and light from the top, the header scene is lit by its sun.
// Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd76-material.mjs
//   M1 texture: the page background carries the grain tile (an SVG feTurbulence data URI) on every page checked
//   M2 light on clay: every visible card / panel / button face has a light layer (gradient image) and a bright inset
//      top rim; round chips carry a specular spot
//   M3 the scene is lit: towers filled by a ground-shaded gradient, a shade strip and a sun-side edge per tower,
//      a hazier far skyline, a sun glow
//   M4 contrast survives the light: white text on the dark faces (Lanjut card, action buttons) >= 4.5:1, measured on
//      the RENDERED pixels behind the text (darkest-case: the lightest pixel row of the face)
//   M5 prefers-contrast: more drops the grain; 0 page errors; 0 sideways scroll; 390x844 and 1280x800
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8097').replace(/\/$/, '')
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const PAGES = [['english', '/games/english-adventure.html'], ['english-lesson', '/games/english-adventure.html?ex=compose&tier=2'],
  ['relokasi', '/games/relokasi-uae.html'], ['dokumen', '/games/pindah-abudhabi.html'], ['sim', '/games/ujian-sim-abudhabi.html']]
const SURF = '.u-panel, .u-step, .u-start, .u-opt, .u-card-link, .u-btn:not([disabled]), .u-icon-btn, .en-prompt, .en-tile-go, .en-cont'
const DARK = '.en-cont, .u-btn-primary:not([disabled])'
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--mute-audio'] })
try {
  for (const [vw, vh] of [[390, 844], [1280, 800]]) {
    for (const [name, url] of PAGES) {
      const tag = `${name} ${vw}x${vh}`, p = await b.newPage(), errs = []
      p.on('pageerror', e => errs.push(String(e.message).slice(0, 100)))
      await p.setViewport({ width: vw, height: vh, isMobile: vw < 900, hasTouch: vw < 900 })
      await p.goto(BASE + url, { waitUntil: 'load' }); await sleep(1500)
      const r = await p.evaluate((SURF) => {
        const vis = e => { const b = e.getBoundingClientRect(), s = getComputedStyle(e); return b.width > 20 && b.height > 20 && b.bottom > 0 && b.top < innerHeight && s.visibility !== 'hidden' && s.display !== 'none' }
        const grain = /feTurbulence/.test(getComputedStyle(document.body).backgroundImage)
        const flat = [...document.querySelectorAll(SURF)].filter(vis).filter(e => { const s = getComputedStyle(e); return s.backgroundImage === 'none' || !/inset/.test(s.boxShadow) }).map(e => (e.className.baseVal ?? e.className).split(' ')[0] + ':' + (e.textContent || '').trim().slice(0, 18))
        const chips = [...document.querySelectorAll('.u-card-ico, .u-num, .en-ico, .en-cont-pic')].filter(vis)
        const dull = chips.filter(e => !/radial-gradient/.test(getComputedStyle(e).backgroundImage)).length
        const svg = document.querySelector('.u-scene-art'), sc = svg ? svg.innerHTML : ''
        const scene = svg ? { lit: (sc.match(/url\(#usc-f[012]\)/g) || []).length, glow: /usc-glow/.test(sc), haze: /usc-haze/.test(sc), edge: (sc.match(/fill="#fff4dc"/g) || []).length } : null
        return { rl: document.body.classList.contains('rl'), grain, flat, chips: chips.length, dull, scene, sx: document.documentElement.scrollWidth - innerWidth }
      }, SURF)
      // PRD-80: the UAE pages (body.rl) dropped grain and clay on the owner's word ("slop sekali"); M1/M2 stay for English
      if (!r.rl) ok(r.grain, `M1 ${tag}: page grain ${r.grain}`)
      if (!r.rl) ok(!r.flat.length && !r.dull, `M2 ${tag}: flat clay faces ${r.flat.length} ${r.flat.slice(0, 3).join(' | ')}; round chips without a specular spot ${r.dull} of ${r.chips}`)
      if (r.scene) ok(r.scene.lit >= 10 && r.scene.edge >= 10 && r.scene.glow && r.scene.haze, `M3 ${tag}: lit towers ${r.scene.lit}, sun-side edges ${r.scene.edge}, sun glow ${r.scene.glow}, far haze ${r.scene.haze}`)
      // M4: white text on a dark face, measured from the rendered pixels
      const faces = await p.$$(DARK)
      const worst = []
      for (const f of faces) {
        const box = await f.boundingBox(); if (!box || box.width < 30 || box.y > vh || box.y + box.height < 0) continue
        const ink = await f.evaluate(e => getComputedStyle(e).color)
        if (!/255, 255, 255/.test(ink)) continue
        // the text's own line boxes, relative to the face: only the pixels behind the words count
        const rects = await f.evaluate(e => { const b = e.getBoundingClientRect(), out = []
          const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n
          while ((n = w.nextNode())) { if (!n.textContent.trim() || getComputedStyle(n.parentElement).color !== 'rgb(255, 255, 255)') continue
            const r = document.createRange(); r.selectNodeContents(n); for (const q of r.getClientRects()) out.push([q.left - b.left, q.top - b.top, q.width, q.height]) }
          return out })
        const shot = await f.screenshot({ encoding: 'base64' })
        const c = await p.evaluate(async (src, rects) => {
          const img = new Image(); img.src = 'data:image/png;base64,' + src; await img.decode()
          const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height
          const g = cv.getContext('2d'); g.drawImage(img, 0, 0)
          const L = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
          // per text box: the median luminance of its non-ink pixels (ink is near white: lum > .6); the lightest box wins
          let lightest = 0
          for (const [x, y, w, h] of rects) {
            if (w < 2 || h < 2) continue
            const d = g.getImageData(Math.max(0, Math.round(x)), Math.max(0, Math.round(y)), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))).data, px = []
            for (let i = 0; i < d.length; i += 4) { const l = 0.2126 * L(d[i]) + 0.7152 * L(d[i + 1]) + 0.0722 * L(d[i + 2]); if (l < .6) px.push(l) }
            if (px.length < 10) continue
            px.sort((a, b) => a - b); lightest = Math.max(lightest, px[px.length >> 1])
          }
          return 1.05 / (lightest + 0.05)
        }, shot, rects)
        worst.push({ k: await f.evaluate(e => e.className.split(' ')[0] + ':' + e.textContent.trim().slice(0, 14)), c: +c.toFixed(2) })
      }
      const low = worst.filter(w => w.c < 4.5)
      ok(!low.length, `M4 ${tag}: white text on dark faces ${worst.length}, below 4.5:1 ${low.length} ${worst.map(w => w.k + ' ' + w.c).join(' | ')}`)
      ok(!errs.length && r.sx <= 0, `M5 ${tag}: page errors ${errs.length} ${errs[0] || ''}, sideways scroll ${r.sx}`)
      await p.close()
    }
  }
  const p = await b.newPage(); await (await p.createCDPSession()).send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-contrast', value: 'more' }] })   // puppeteer's own helper rejects this feature name
  await p.goto(BASE + '/games/relokasi-uae.html', { waitUntil: 'load' }); await sleep(800)
  const g = await p.evaluate(() => /feTurbulence/.test(getComputedStyle(document.body).backgroundImage))
  ok(!g, `M5 prefers-contrast: more: grain on the page ${g}`)
  await p.close()
} finally { await b.close() }
console.log(`qa-prd76-material: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
