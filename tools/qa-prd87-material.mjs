// Gate: PRD-87 Duel Kartu material, phase 87a (foundation). Laws M1-M5, M10-M13, M15 (and M14 when QA_PERF=1).
//   QA_BASE=http://127.0.0.1:<port> node tools/qa-prd87-material.mjs            run the laws
//   QA_BASE=... QA_RECORD=1 node tools/qa-prd87-material.mjs                     record the layout baseline (M15) from
//                                                                                the code under test (done once on v65.99i)
//   node tools/qa-prd87-material.mjs --static                                    M1 static part + M10 grep only
// M1  every token named in PRD-87 section 5 is defined on #gc-root; --gc-type-* equals GCCards.TYPE_COLOR
// M2  no violet (hue 235-300, sat >= 25 %, alpha >= .15) in text, fill, border, gradient or shadow on any Duel Kartu
//     screen, nor in TYPE_COLOR / SUP_COLOR; dark hues 235-300 with sat >= 10 % and L <= 35 % count too
// M3  no navy surface (area >= 600 px2, L <= 25 %, hue 200-250, sat >= 25 %)
// M4  no neon green (hue 75-165, sat >= 70 %, L >= 55 %) in computed colours, gradient stops or keyframes
// M5  no white ring (spread box-shadow, border or outline with L >= 90 %, sat <= 20 %, alpha >= .5) around cards,
//     bars, portraits, packs, gym cards, coins
// M10 0 ':hover' selectors in games/gym-card.css; a mouse over a hand card and Selesai changes no transform/shadow
// M11 reduced motion: 0 infinite animations in #gc-root
// M12 no repeating animation on box-shadow or filter (keyframes), and a resting card's box-shadow does not change
// M13 at rest: running animations <= 24, blend layers <= 6, filters <= 6, per element <= 4 backgrounds and <= 4
//     shadows, hand cards 0 blend
// M15 slot, side, tray, Selesai, Keluar and hand boxes within +-6 px of the recorded layout at 6 sizes
import puppeteer from 'puppeteer'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8097').replace(/\/$/, '')
const SIZES = (process.env.QA_SIZES || '390x844,844x390,800x1280,1280x800,1000x656,320x568').split(',')
const BASELINE = path.join(ROOT, 'tools/qa-prd87-layout-baseline.json')
const RECORD = !!process.env.QA_RECORD
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const sleep = ms => new Promise(r => setTimeout(r, ms))

// ---- static part ------------------------------------------------------------------------------------------------
const css = fs.readFileSync(path.join(ROOT, 'games/gym-card.css'), 'utf8')
const prd = fs.readFileSync(path.join(ROOT, 'docs/prd/PRD-87-duel-kartu-material.md'), 'utf8')
const sec5 = prd.slice(prd.indexOf('## 5. Sistem token'), prd.indexOf('## 6. '))
const TOKENS = [...new Set([...sec5.matchAll(/`(--gc-[a-z0-9-]+)`/g)].map(m => m[1]))]
const hovers = (css.replace(/\/\*[\s\S]*?\*\//g, '').match(/:hover/g) || []).length
ok(hovers === 0, `M10 static: ':hover' selectors in games/gym-card.css ${hovers}`)
ok(TOKENS.length >= 90, `M1 static: ${TOKENS.length} tokens named in PRD-87 section 5`)
if (process.argv.includes('--static')) { console.log(`qa-prd87-material: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0) }

// ---- browser part -----------------------------------------------------------------------------------------------
const PROBE = () => {
  const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60 } return [h, s, l] }
  const cols = str => [...String(str).matchAll(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/g)].map(m => ({ hsl: hsl(+m[1], +m[2], +m[3]), a: m[4] === undefined ? 1 : +m[4], txt: m[0] }))
  const violet = c => c.a >= .15 && c.hsl[0] >= 235 && c.hsl[0] <= 300 && (c.hsl[1] >= .25 || (c.hsl[1] >= .10 && c.hsl[2] <= .35))
  const neon = c => c.a >= .15 && c.hsl[0] >= 75 && c.hsl[0] <= 165 && c.hsl[1] >= .70 && c.hsl[2] >= .55
  const white = c => c.a >= .5 && c.hsl[2] >= .90 && c.hsl[1] <= .20
  const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 1 && r.height > 1 && r.bottom > 0 && r.top < innerHeight && cs.visibility !== 'hidden' && +cs.opacity > .05 }
  const name = e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + [...e.classList].slice(0, 2).join('.'))
  const roots = [...document.querySelectorAll('#gc-root, #gm-mode, .gc-over, .gc-cutin')]
  const els = new Set(); roots.forEach(r => { els.add(r); r.querySelectorAll('*').forEach(e => els.add(e)) })
  const out = { violet: [], navy: [], neon: [], white: [] }
  const RING = '.gk, [class*="gk-"], .gc-hpbar, .gc-face, .gc-av, [class*="gc-pack"], .gc-tcard, [class*="gt-"], .gc-coin, .gc-cutin-band'
  for (const e of els) {
    if (/^(IMG|CANVAS|SVG|svg|path|VIDEO|SCRIPT|STYLE)$/.test(e.tagName) || e.closest('svg') || !vis(e)) continue
    const cs = getComputedStyle(e), own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
    const borders = ['Top', 'Right', 'Bottom', 'Left'].filter(s => parseFloat(cs['border' + s + 'Width']) > 0).map(s => cs['border' + s + 'Color']).join(' ')
    const paint = [cs.backgroundColor, cs.backgroundImage.startsWith('url') ? '' : cs.backgroundImage, cs.boxShadow, borders, own ? cs.color : ''].join(' ')
    const all = cols(paint)
    if (all.some(violet)) out.violet.push(name(e) + ' ' + all.filter(violet)[0].txt)
    if (all.some(neon)) out.neon.push(name(e) + ' ' + all.filter(neon)[0].txt)
    const r = e.getBoundingClientRect(), bg = cols(cs.backgroundColor)[0]
    const stops = cols(cs.backgroundImage.startsWith('url') ? '' : cs.backgroundImage)
    const fills = [bg, ...stops].filter(c => c && c.a >= .5)
    if (r.width * r.height >= 600 && fills.length && fills.every(c => c.hsl[2] <= .25 && c.hsl[0] >= 200 && c.hsl[0] <= 250 && c.hsl[1] >= .25)) out.navy.push(name(e) + ' ' + fills[0].txt)
    if (e.matches(RING)) {
      const ring = []
      const parts = []; { let d = 0, cur = ''; for (const ch of cs.boxShadow) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { parts.push(cur); cur = '' } else cur += ch } parts.push(cur) }
      for (const part of parts) { const len = part.replace(/rgba?\([^)]*\)/, '').trim().split(/\s+/).filter(x => /px$/.test(x)).map(parseFloat); if (!/inset/.test(part) && len.length >= 4 && len[3] > 0 && cols(part).some(white)) ring.push('shadow ' + part.trim()) }
      if (cols(borders).some(white)) ring.push('border ' + borders)
      if (parseFloat(cs.outlineWidth) > 0 && cs.outlineStyle !== 'none' && cols(cs.outlineColor).some(white)) ring.push('outline ' + cs.outlineColor)
      if (ring.length) out.white.push(name(e) + ' ' + ring[0].slice(0, 60))
    }
  }
  // neon in keyframes (gcHeal used #7BEA9F)
  for (const a of document.getAnimations()) {
    const t = a.effect && a.effect.target; if (!t || !t.closest || !t.closest('#gc-root, #gm-mode, .gc-over')) continue
    for (const k of a.effect.getKeyframes()) for (const [p, v] of Object.entries(k)) if (/color|background|shadow|fill/i.test(p) && cols(v).some(neon)) out.neon.push('keyframes ' + (a.animationName || '') + ' ' + p)
  }
  Object.keys(out).forEach(k => { out[k] = [...new Set(out[k])] })
  return out
}

const LAYERS = () => {
  const root = document.getElementById('gc-root'); if (!root) return null
  const anims = document.getAnimations().filter(a => a.playState === 'running' && a.effect && a.effect.target && root.contains(a.effect.target))
  const els = [...root.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 })
  const blend = els.filter(e => getComputedStyle(e).mixBlendMode !== 'normal'), filt = els.filter(e => getComputedStyle(e).filter !== 'none')
  const split = v => { if (!v || v === 'none') return 0; let d = 0, n = 1; for (const ch of v) { if (ch === '(') d++; else if (ch === ')') d--; else if (ch === ',' && !d) n++ } return n }   // top-level layers
  const heavy = els.filter(e => { const cs = getComputedStyle(e); return split(cs.backgroundImage) > 4 || split(cs.boxShadow) > 4 }).map(e => { const cs = getComputedStyle(e); return e.className.toString().split(' ')[0] + ' ' + split(cs.backgroundImage) + 'bg/' + split(cs.boxShadow) + 'sh' })
  const handBlend = [...root.querySelectorAll('.gc-hand *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).mixBlendMode !== 'normal' }).length   // a display:none layer is never drawn
  const loop = anims.filter(a => { const it = a.effect.getTiming().iterations; if (it !== Infinity) return false; return a.effect.getKeyframes().some(k => 'boxShadow' in k || 'filter' in k) }).map(a => a.animationName || 'anim')
  const infinite = anims.filter(a => a.effect.getTiming().iterations === Infinity).map(a => a.animationName || 'anim')
  return { anims: anims.length, blend: blend.length, filter: filt.length, heavy: [...new Set(heavy)], handBlend, loop: [...new Set(loop)], infinite: [...new Set(infinite)] }
}

const BOXES = () => {
  const R = s => { const e = document.querySelector('#gc-root ' + s); if (!e) return null; const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map(Math.round) }
  return Object.fromEntries(['.gc-slot.op', '.gc-slot.me', '.gc-side.op', '.gc-side.me', '.gc-tray', '.gc-end', '.gc-quit', '.gc-hand'].map(s => [s, R(s)]))
}

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] })
async function tap (page, sel) {
  for (let i = 0; i < 4; i++) {
    const el = await page.$(sel); if (!el) { if (i === 3) throw new Error('missing ' + sel); await sleep(150); continue }
    try { await el.evaluate(e => e.scrollIntoView({ block: 'nearest', inline: 'nearest' })) } catch (e) { continue }
    const r = await el.boundingBox(); if (!r) { await sleep(150); continue }
    await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2); return
  }
  throw new Error('no box ' + sel)
}
async function open (size, reduced) {
  const [w, h] = size.split('x').map(Number)
  const page = await browser.newPage(), errors = []
  await page.setViewport({ width: w, height: h, hasTouch: true, isMobile: w < 900 })
  if (reduced) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  page.on('pageerror', e => errors.push(e.message))
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('dunia-active-slot', '0') } catch (e) {} })
  await page.goto(BASE + '/games/gym-pokemon.html', { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(1500)
  if (await page.evaluate(() => { const o = document.getElementById('pkg-overlay'); return !!o && getComputedStyle(o).display !== 'none' })) { await tap(page, '#pkg-grid .pkg-card'); await sleep(700) }
  return { page, errors }
}
// walk the start screens into a resting table; a probe runs at each screen
async function walk (page, at) {
  await at('mode')
  await tap(page, '#gm-mode [data-gm="card"]'); await sleep(500); await at('start')
  await tap(page, '#gc-root [data-act="adv"]'); await sleep(400); await at('team')
  await tap(page, '#gc-root .gc-pack:nth-child(2)'); await sleep(200)
  await tap(page, '#gc-root [data-act="team-next"]'); await sleep(400); await at('list')
  await tap(page, '#gc-root .gc-tcard[aria-disabled="false"]'); await sleep(500); await at('vs')
  await tap(page, '#gc-root [data-act="start"]'); await sleep(2500)
  for (let i = 0; i < 3; i++) { if (await page.$('#gc-root .gc-over .gc-btn')) { await tap(page, '#gc-root .gc-over .gc-btn'); await sleep(250) } }
  await page.waitForFunction(() => window.GymCard && !GymCard.busy(), { timeout: 15000 }).catch(() => {})
  await sleep(900); await at('table')
}

const base = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : {}
const record = {}
const colours = { violet: [], navy: [], neon: [], white: [] }
for (const size of SIZES) {
  const first = size === SIZES[0]
  const { page, errors } = await open(size, false)
  await walk(page, async state => {
    if (RECORD) return
    const r = await page.evaluate(PROBE)
    for (const k of Object.keys(colours)) colours[k].push(...r[k].map(x => size + ' ' + state + ' ' + x))
  })
  const boxes = await page.evaluate(BOXES)
  if (RECORD) { record[size] = boxes; await page.close(); continue }
  const want = base[size], drift = []
  if (want) for (const [k, v] of Object.entries(want)) { const g = boxes[k]; if (!v && !g) continue; if (!v || !g || v.some((x, i) => Math.abs(x - g[i]) > 6)) drift.push(k + ' ' + JSON.stringify(v) + '->' + JSON.stringify(g)) }
  ok(!!want && !drift.length, `M15 ${size}: layout within 6 px of the record ${want ? drift.slice(0, 3).join('; ') : '(no record)'}`)
  if (first) {
    const m1 = await page.evaluate(tokens => {
      const cs = getComputedStyle(document.getElementById('gc-root')), missing = tokens.filter(t => !cs.getPropertyValue(t).trim())
      const types = Object.entries(GCCards.TYPE_COLOR).filter(([t, c]) => cs.getPropertyValue('--gc-type-' + t).trim().toLowerCase() !== c.toLowerCase()).map(([t]) => t)
      const hsl = h => { const n = parseInt(h.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let H = 0, s = 0; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); H = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; H *= 60 } return [H, s, l] }
      const vio = Object.entries({ ...GCCards.TYPE_COLOR, ...GCCards.SUP_COLOR }).filter(([, c]) => { const [h, s, l] = hsl(c); return h >= 235 && h <= 300 && (s >= .25 || (s >= .10 && l <= .35)) }).map(([k, c]) => k + ' ' + c)
      return { missing, types, vio }
    }, TOKENS)
    ok(!m1.missing.length && !m1.types.length, `M1 ${TOKENS.length} tokens defined on #gc-root (missing ${m1.missing.length} ${m1.missing.slice(0, 4).join(' ')}); --gc-type-* = TYPE_COLOR (differ ${m1.types.join(' ') || 0})`)
    ok(!m1.vio.length, `M2 TYPE_COLOR / SUP_COLOR without violet: ${m1.vio.join(', ') || 'none'}`)
    // M10: a mouse over a hand card and Selesai changes nothing
    const hov = await page.evaluate(() => [...document.querySelectorAll('#gc-root .gc-hand .gk, #gc-root .gc-end')].slice(0, 3).map(e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, sel: e.classList.contains('gc-end') ? '.gc-end' : '.gc-hand .gk' } }))
    const moved = []
    for (const h of hov) {
      const look = () => page.evaluate((x, y) => { const e = document.elementFromPoint(x, y)?.closest('.gk, .gc-end'); if (!e) return null; const cs = getComputedStyle(e); return cs.transform + '|' + cs.boxShadow }, h.x, h.y)
      await page.mouse.move(2, 2); await sleep(250); const a = await look()
      await page.mouse.move(h.x, h.y); await sleep(350); const b = await look()
      if (a && b && a !== b) moved.push(h.sel)
    }
    ok(hov.length > 0 && !moved.length, `M10 mouse over ${hov.length} hand cards / Selesai changes transform or shadow on ${moved.join(', ') || 'none'}`)
    // M12 + M13 at rest
    const L = await page.evaluate(LAYERS)
    const shadowMoves = await page.evaluate(async () => { const e = document.querySelector('#gc-root .gc-slot .gk'); if (!e) return null; const a = getComputedStyle(e).boxShadow; await new Promise(r => setTimeout(r, 400)); return a !== getComputedStyle(e).boxShadow })
    ok(L && !L.loop.length && shadowMoves === false, `M12 no endless box-shadow/filter animation (${L ? L.loop.join(', ') || 'none' : 'no table'}); a resting card's shadow changes: ${shadowMoves}`)
    ok(L && L.anims <= 24 && L.blend <= 6 && L.filter <= 6 && !L.heavy.length && L.handBlend === 0, `M13 at rest: animations ${L && L.anims} (<= 24), blend ${L && L.blend} (<= 6), filter ${L && L.filter} (<= 6), > 4 layers ${L ? L.heavy.join(' ') || 'none' : '-'}, hand blend ${L && L.handBlend}`)
    if (process.env.QA_PERF) {
      const cdp = await page.target().createCDPSession()
      for (const rate of [1, 4]) {
        await cdp.send('Emulation.setCPUThrottlingRate', { rate })
        const fr = await page.evaluate(() => new Promise(res => { const d = []; let last = performance.now(); const t0 = last; const f = t => { d.push(t - last); last = t; if (t - t0 < 4000) requestAnimationFrame(f); else { d.sort((a, b) => a - b); res([d.length, Math.round(d[Math.floor(d.length * .95)])]) } }; requestAnimationFrame(f) }))
        console.log(`  M14 ${size} CPU ${rate}x: ${fr[0]} frames in 4 s, p95 ${fr[1]} ms`)
      }
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
    }
  }
  ok(!errors.length, `${size} page errors ${errors.length} ${errors[0] || ''}`)
  await page.close()
}
if (RECORD) {
  fs.writeFileSync(BASELINE, JSON.stringify(record, null, 1) + '\n')
  console.log('recorded ' + Object.keys(record).length + ' sizes to ' + path.relative(ROOT, BASELINE))
} else {
  for (const [k, law] of [['violet', 'M2'], ['navy', 'M3'], ['neon', 'M4'], ['white', 'M5']]) {
    const u = [...new Set(colours[k].map(x => x.replace(/^\S+ /, '')))]
    ok(!u.length, `${law} ${k}: ${u.length} ${u.slice(0, 6).join(' | ')}`)
  }
  // M11 reduced motion: no endless animation
  const { page, errors } = await open(SIZES[0], true)
  await walk(page, async () => {})
  const L = await page.evaluate(LAYERS)
  ok(L && !L.infinite.length, `M11 reduced motion: endless animations in #gc-root ${L ? L.infinite.join(', ') || 'none' : 'no table'}`)
  ok(!errors.length, `M11 page errors ${errors.length}`)
  await page.close()
}
await browser.close()
console.log(`qa-prd87-material: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
