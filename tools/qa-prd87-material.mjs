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
// 87b:
// M6  tiers differ: base, evo 1, evo 2, Mega, Gigantamax and support cards rendered through GymCard._card carry six
//     different border-box frames, and the pixel in the middle of the left frame has its metal's hue (bronze 18-40,
//     silver sat <= .12, gold 36-52, crimson 0-14 or >= 350, iron sat <= .16)
// M7  number badges: arena numbers >= 14 px (12 on a short landscape screen), shield >= 22, crest >= 24, gem >= 18
//     (18 on short landscape), star pips >= 8; hand numbers >= 10 px, badges >= 14, pips >= 6
// M8  (cards) every badge number has contrast >= 4.5 against every opaque stop of the paint behind it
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

const BADGES = () => {
  const short = innerHeight <= 520 && innerWidth > innerHeight, bad = []
  const R = e => e.getBoundingClientRect()
  for (const [place, sel] of [['arena', '#gc-root .gc-slot .gk-mon'], ['hand', '#gc-root .gc-hand .gk-mon']]) {
    const arena = place === 'arena'
    const want = arena ? { num: short ? 12 : 14, shield: short ? 18 : 22, crest: short ? 18 : 24, gem: 18, pip: 8 } : { num: 10, shield: 14, crest: 14, gem: 14, pip: 6 }
    for (const c of document.querySelectorAll(sel)) {
      if (!R(c).width) continue
      const hp = c.querySelector('.gk-hp b')
      const chk = (e, kind, min) => { if (!e) return; const r = R(e), f = parseFloat(getComputedStyle(e).fontSize); if (f < want.num - .05) bad.push(place + ' ' + kind + ' ' + f.toFixed(1) + 'px'); if (Math.min(r.width, r.height) < min - .5) bad.push(place + ' ' + kind + ' box ' + Math.round(r.width) + 'x' + Math.round(r.height)) }
      chk(hp, 'hp', want.crest)
      c.querySelectorAll('.gk-d').forEach(e => chk(e, 'dmg', want.shield))
      c.querySelectorAll('.gk-atk .gk-cost').forEach(e => { const r = R(e); if (Math.min(r.width, r.height) < want.gem - .5) bad.push(place + ' gem ' + Math.round(r.width) + 'x' + Math.round(r.height)) })
      c.querySelectorAll('.gk-atk .gk-pip').forEach(e => { const r = R(e); if (Math.min(r.width, r.height) < want.pip - .3) bad.push(place + ' pip ' + r.width.toFixed(1)) })
    }
  }
  return [...new Set(bad)]
}
// M8 (cards): a badge number against the paint behind it (the nearest element with a fill)
const NUMCONTRAST = () => {
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]) }
  const cols = str => [...String(str).matchAll(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/g)].map(m => [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]])
  const out = []
  for (const e of document.querySelectorAll('#gc-root .gc-slot .gk-mon .gk-d, #gc-root .gc-slot .gk-mon .gk-hp b, #gc-root .gc-hand .gk-mon .gk-d, #gc-root .gc-hand .gk-mon .gk-hp b')) {
    if (!e.getBoundingClientRect().width) continue
    const fg = cols(getComputedStyle(e).color)[0]
    let n = e, stops = []
    while (n && n !== document.body) { const cs = getComputedStyle(n); stops = [...cols(cs.backgroundColor), ...cols(cs.backgroundImage.startsWith('url') ? '' : cs.backgroundImage)].filter(c => c[3] >= .5); if (stops.length) break; n = n.parentElement }
    const worst = Math.min(...stops.map(b => { const a = lum(fg), c = lum(b); return (Math.max(a, c) + .05) / (Math.min(a, c) + .05) }))
    if (worst < 4.5) out.push(e.className + (e.closest('.gc-hand') ? ' hand ' : ' arena ') + e.textContent + ' ' + worst.toFixed(1))
  }
  return [...new Set(out)]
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

// shared probes: text contrast against the plate behind it, light (white) surfaces, a press with its lip
const shadowLip = sh => Math.max(0, ...sh.split(/,(?![^(]*\))/).filter(x => !/inset/.test(x)).map(x => (x.replace(/rgba?\([^)]*\)/, '').match(/-?[\d.]+px/g) || []).map(parseFloat)).filter(n => n.length >= 3 && n[0] === 0 && n[2] === 0 && n[1] > 0).map(n => n[1]))
const OVC = sels => {
  const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }
  const lum = c => { const m = c.match(/[\d.]+/g).map(Number); return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]) }
  const opaque = s => (s.match(/rgba?\([^)]*\)/g) || []).filter(c => { const a = c.match(/[\d.]+/g); return a.length < 4 || +a[3] > .5 })
  // the topmost background layer with an opaque colour (a brushed sheen above a plate is see-through; a panel's
  // gold frame is a lower layer clipped to the border)
  const layers = v => { const out = []; let d = 0, a = 0; for (let i = 0; i < v.length; i++) { const c = v[i]; if (c === '(') d++; else if (c === ')') d--; else if (c === ',' && !d) { out.push(v.slice(a, i)); a = i + 1 } } out.push(v.slice(a)); return out }
  const stopsOf = e => { for (let b = e; b; b = b.parentElement) { const cs = getComputedStyle(b), g = layers(cs.backgroundImage).map(opaque).find(x => x.length) || []; if (g.length) return g; const c = opaque(cs.backgroundColor); if (c.length) return c } return ['rgb(255, 255, 255)'] }
  const out = []
  for (const q of sels) for (const e of document.querySelectorAll(q[0] === '#' ? q : '#gc-root ' + q)) {
    const t = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim()
    if (!e.getBoundingClientRect().width || !t) continue
    const L = lum(getComputedStyle(e).color), k = Math.min(...stopsOf(e).map(c => { const B = lum(c); return (Math.max(L, B) + .05) / (Math.min(L, B) + .05) }))
    out.push({ q, t: t.slice(0, 16), k: +k.toFixed(2) })
  }
  return out
}
const LIGHT = sels => sels.map(q => { const e = document.querySelector(q[0] === '#' ? q : '#gc-root ' + q); if (!e) return q + ' missing'; const cs = getComputedStyle(e), f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }; const st = [...(cs.backgroundImage.match(/rgba?\([^)]*\)/g) || []), cs.backgroundColor].filter(c => { const a = c.match(/[\d.]+/g); return a.length < 4 || +a[3] > .5 }); const L = st.map(c => { const m = c.match(/[\d.]+/g).map(Number); return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]) }); return { q, max: +Math.max(0, ...L).toFixed(2) } }).filter(x => typeof x === 'string' || x.max > (/timer/.test(x.q) ? .2 : .9)).map(x => typeof x === 'string' ? x : x.q + ' ' + x.max)
const pressOf = async (page, q) => {
  const read = () => page.evaluate(q => { const e = document.querySelector(q[0] === '#' ? q : '#gc-root ' + q); if (!e) return null; const cs = getComputedStyle(e), r = e.getBoundingClientRect(); return { ty: cs.transform === 'none' ? 0 : new DOMMatrix(cs.transform).f, sh: cs.boxShadow, x: r.left + r.width / 2, y: r.top + r.height / 2 } }, q)
  const rest = await read(); if (!rest) return q + ' missing'
  await page.mouse.move(rest.x, rest.y); await page.mouse.down(); await sleep(260); const down = await read()
  await page.mouse.move(2, 2); await page.mouse.up(); await sleep(300)
  const drop = down.ty - rest.ty, lip = shadowLip(rest.sh) - shadowLip(down.sh)
  return drop >= 2 && lip >= 2 ? null : `${q} drop ${drop.toFixed(1)} lip ${lip.toFixed(1)}`
}

const base = fs.existsSync(BASELINE) ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : {}
const record = {}
let startLight = [], startText = [], startPress = []
const colours = { violet: [], navy: [], neon: [], white: [] }
for (const size of SIZES) {
  const first = size === SIZES[0]
  const { page, errors } = await open(size, false)
  await walk(page, async state => {
    if (RECORD) return
    if (process.env.QA_SHOTS) { fs.mkdirSync(process.env.QA_SHOTS, { recursive: true }); await page.screenshot({ path: path.join(process.env.QA_SHOTS, size + '-0-' + state + '.png') }) }
    // 87f: start screens carry no white plate, their bar and button labels read, their buttons press with a lip
    const light = { mode: ['#gm-mode .gm-fan'], start: ['.gc-bar', '.gc-bar .gc-btn'], team: ['.gc-bar', '.gc-bar .gc-btn', '.gc-dock', '.gc-dock .gc-btn'], list: ['.gc-bar', '.gc-bar .gc-btn'], vs: ['.gc-vs .gc-btn.ghost', '.gc-vs [data-act="start"]'] }[state]
    if (light) startLight.push(...(await page.evaluate(LIGHT, light)).map(x => state + ' ' + x))
    const txt = { start: ['.gc-bar h2', '.gc-bar .gc-btn'], team: ['.gc-bar h2', '.gc-bar .gc-btn', '.gc-dock .gc-btn'], list: ['.gc-bar h2', '.gc-bar .gc-btn'], vs: ['.gc-vs .gc-btn'] }[state]
    if (txt) startText.push(...(await page.evaluate(OVC, txt)).filter(x => x.k < 4.5).map(x => state + ' ' + x.q + ' "' + x.t + '" ' + x.k))
    for (const q of { start: ['.gc-bar .gc-btn'], vs: ['.gc-vs .gc-btn.ghost', '.gc-vs [data-act="start"]'] }[state] || []) { const r = await pressOf(page, q); if (r) startPress.push(state + ' ' + r) }
    const r = await page.evaluate(PROBE)
    for (const k of Object.keys(colours)) colours[k].push(...r[k].map(x => size + ' ' + state + ' ' + x))
  })
  // the opening turn is a coin toss: wait for the player's own turn before any measure,
  // so the layout record and the tray laws read the same state every run (Selesai live, nothing animating)
  await page.waitForFunction(() => { const e = document.querySelector('#gc-root .gc-tray:not(.top) .gc-end'); return e && !e.disabled && !GymCard.busy() }, { timeout: 30000 }).catch(() => {})
  await sleep(500)
  if (process.env.QA_SHOTS && !RECORD) { fs.mkdirSync(process.env.QA_SHOTS, { recursive: true }); await page.screenshot({ path: path.join(process.env.QA_SHOTS, size + '-table.png') }) }
  const boxes = await page.evaluate(BOXES)
  if (RECORD) { record[size] = boxes; await page.close(); continue }
  const want = base[size], drift = []
  if (want) for (const [k, v] of Object.entries(want)) { const g = boxes[k]; if (!v && !g) continue; if (!v || !g || v.some((x, i) => Math.abs(x - g[i]) > 6)) drift.push(k + ' ' + JSON.stringify(v) + '->' + JSON.stringify(g)) }
  ok(!!want && !drift.length, `M15 ${size}: layout within 6 px of the record ${want ? drift.slice(0, 3).join('; ') : '(no record)'}`)
  // v66.0j: the two HUD panels never overlap (at 320x568 the rival's deck and Buangan ran 19 px under the player's HUD)
  const hudOv = await page.evaluate(() => { const a = document.querySelector('#gc-root .gc-side.op'), b = document.querySelector('#gc-root .gc-side.me'); if (!a || !b) return null
    const r = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return Math.round(Math.max(0, Math.min(r.right, q.right) - Math.max(r.left, q.left)) * Math.max(0, Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top))) })
  ok(hudOv === 0, `M15h ${size}: rival and player HUD panels overlap ${hudOv} px2`)
  ok(!startLight.length, `M5s ${size}: start-screen bars, buttons, dock and fanned cards not white: ${startLight.join(', ') || 'none'}`)
  ok(!startText.length, `M8s ${size}: start-screen bar and button labels >= 4.5:1: ${startText.length} ${startText.slice(0, 4).join(', ')}`)
  ok(!startPress.length, `M9s ${size}: Kembali, Ganti gym and Mulai duel press down with their lip: ${startPress.join('; ') || 'all'}`)
  startLight = []; startText = []; startPress = []
  const bg = await page.evaluate(BADGES), nc = await page.evaluate(NUMCONTRAST)
  // M8h (87c): every HUD text reads >= 4.5:1 against both ends of the stone plate; M18: portraits keep their size
  // (36/40/52/64 px) and no light ring sits around them
  const hud = await page.evaluate(() => {
    const lum = c => { const m = c.match(/[\d.]+/g).map(Number); const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]) }
    const rgbOf = v => { const d = document.createElement('i'); d.style.color = v; document.querySelector('#gc-root').appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c }
    const r = document.querySelector('#gc-root'), cs = getComputedStyle(r), ends = ['--gc-stone-hi', '--gc-stone-lo'].map(k => lum(rgbOf(cs.getPropertyValue(k).trim())))
    const bad = [], faces = []
    for (const side of document.querySelectorAll('#gc-root .gc-side')) {
      for (const e of side.querySelectorAll('.gc-who, .gc-lp b, .gc-lp small')) {
        if (!e.getBoundingClientRect().width || !e.textContent.trim()) continue
        const L = lum(getComputedStyle(e).color), k = Math.min(...ends.map(b => (Math.max(L, b) + .05) / (Math.min(L, b) + .05)))
        if (k < 4.5) bad.push(e.className + ' "' + e.textContent.trim() + '" ' + k.toFixed(2))
      }
      const f = side.querySelector('.gc-face'), w = Math.round(f.getBoundingClientRect().width), sh = getComputedStyle(f).boxShadow
      const light = (sh.match(/rgba?\([^)]*\)/g) || []).some(c => lum(c) > .6)
      faces.push({ w, light })
    }
    return { bad, faces }
  })
  ok(!hud.bad.length, `M8h ${size}: HUD texts >= 4.5:1 on the stone plate: ${hud.bad.length} ${hud.bad.slice(0, 3).join(', ')}`)
  ok(hud.faces.length === 2 && hud.faces.every(f => [36, 40, 52, 64].includes(f.w) && !f.light), `M18 ${size}: portraits 36/40/52/64 px with no light ring ${JSON.stringify(hud.faces)}`)
  // M16 (87d): no dead room in the tray: hand well + deck socket + Selesai cover >= 90 % of the tray's inner width,
  // the socket shows the cards left to draw, and an arena slot stands on a pedestal (never a lined box)
  const m16 = await page.evaluate(() => {
    const t = document.querySelector('#gc-root .gc-tray:not(.top)'), cs = getComputedStyle(t), inner = t.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
    const w = q => { const e = t.querySelector(q); return e ? e.getBoundingClientRect().width : 0 }
    const dk = t.querySelector('.gc-deck'), P = GymCard.state().players[+t.dataset.p]
    // a pedestal is no wider than 90 % of its card and the HP bar no wider than the card (800x1280: 84 % of a 464 px slot under a 240 px card)
    const ped = [...document.querySelectorAll('#gc-root .gc-slot')].map(sl => { const b = getComputedStyle(sl, '::before'), k = sl.querySelector('.gk'), r = k ? parseFloat(b.width) / k.getBoundingClientRect().width : 0; const hb = sl.querySelector('.gc-hpbar'), h = hb && k ? hb.getBoundingClientRect().width / k.getBoundingClientRect().width : 1; return b.backgroundImage !== 'none' && getComputedStyle(sl).borderStyle.indexOf('dashed') < 0 && r > .5 && r <= .9 && h <= 1.02 ? true : 'pedestal ' + r.toFixed(2) + ' hp bar ' + h.toFixed(2) })
    return { pct: Math.round(100 * (w('.gc-hand') + w('.gc-deck') + w('.gc-end')) / inner), deck: !!dk && w('.gc-deck') >= 30, n: dk ? dk.textContent.trim() : '-', want: String(P.deck.length), well: (h => h.backgroundImage !== 'none' ? 'image' : h.backgroundColor)(getComputedStyle(t.querySelector('.gc-hand'))), ped }
  })
  ok(m16.pct >= 90 && m16.deck && m16.n === m16.want && m16.well !== 'rgba(0, 0, 0, 0)' && m16.ped.length === 2 && m16.ped.every(x => x === true), `M16 ${size}: well + deck + Selesai = ${m16.pct} % of the tray, deck ${m16.deck} shows ${m16.n} of ${m16.want}, well ${m16.well}, pedestals ${m16.ped}`)
  // M17: ornaments never take a tap, stone grain stays quiet (luminance spread <= .12 in a 64 px sample of the tray
  // material), and the active card, its HP bar and Selesai are on top at their centres
  const orn = await page.evaluate(() => {
    const bad = []
    for (const e of document.querySelectorAll('#gc-root .gc-table *')) for (const ps of ['::before', '::after']) {
      const c = getComputedStyle(e, ps); if (c.content === 'none' || c.content === 'normal' || c.position !== 'absolute' || c.display === 'none') continue
      if (c.pointerEvents !== 'none' && !e.closest('.gc-hand')) bad.push((e.className.baseVal ?? e.className).toString().split(' ')[0] + ps)
    }
    const top = [['.gc-slot.me .gk', '.gk'], ['.gc-slot.me .gc-hpbar', '.gc-hpbar'], ['.gc-tray:not(.top) .gc-end', '.gc-end']].map(([q, c]) => { const e = document.querySelector('#gc-root ' + q); if (!e) return q + ' missing'; const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return hit && hit.closest(c) === e ? null : q + ' under ' + (hit ? hit.className : 'nothing') }).filter(Boolean)
    const t = getComputedStyle(document.querySelector('#gc-root .gc-tray')), g = document.createElement('div'); g.id = 'qa87-grain'
    g.style.cssText = 'position:fixed;left:0;top:0;width:64px;height:64px;z-index:2147483000;background-color:' + t.backgroundColor + ';background-image:' + t.backgroundImage
    document.body.appendChild(g)
    return { bad: [...new Set(bad)], top }
  })
  const gpng = await page.screenshot({ encoding: 'base64', clip: { x: 0, y: 0, width: 64, height: 64 } })
  const spread = await page.evaluate(async png => { document.getElementById('qa87-grain').remove(); const im = new Image(); im.src = 'data:image/png;base64,' + png; await im.decode(); const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0); const d = cx.getImageData(0, 0, im.width, im.height).data; const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }; let lo = 1, hi = 0; for (let i = 0; i < d.length; i += 4) { const L = .2126 * f(d[i]) + .7152 * f(d[i + 1]) + .0722 * f(d[i + 2]); lo = Math.min(lo, L); hi = Math.max(hi, L) } return +(hi - lo).toFixed(3) }, gpng)
  ok(!orn.bad.length && !orn.top.length && spread <= .12, `M17 ${size}: ornaments taking taps ${orn.bad.length} ${orn.bad.slice(0, 4).join(' ')}; covered ${orn.top.join(', ') || 0}; grain spread ${spread}`)
  // M9 (87d, table): pressed and held, Selesai and Keluar drop >= 2 px and lose >= 2 px of lip; released, back in 300 ms
  const m9 = []
  for (const q of ['.gc-tray:not(.top) .gc-end', '.gc-quit']) {
    const read = () => page.evaluate(q => { const e = document.querySelector('#gc-root ' + q); if (!e || e.disabled) return null; const cs = getComputedStyle(e), r = e.getBoundingClientRect(); return { ty: cs.transform === 'none' ? 0 : new DOMMatrix(cs.transform).f, sh: cs.boxShadow, x: r.left + r.width / 2, y: r.top + r.height / 2 } }, q)
    const rest = await read(); if (!rest) { m9.push(q + ' missing or off'); continue }
    await page.mouse.move(rest.x, rest.y); await page.mouse.down(); await sleep(260); const down = await read()
    await page.mouse.move(2, 2); await page.mouse.up(); await sleep(300); const after = await read()
    const drop = down.ty - rest.ty, lip = shadowLip(rest.sh) - shadowLip(down.sh)
    if (!(drop >= 2 && lip >= 2 && Math.abs(after.ty - rest.ty) < .5)) m9.push(`${q} drop ${drop.toFixed(1)} lip ${lip.toFixed(1)} back ${(after.ty - rest.ty).toFixed(1)}`)
  }
  ok(!m9.length, `M9 ${size}: Selesai and Keluar press down with their lip: ${m9.join('; ') || 'both'}`)
  const m8b = (await page.evaluate(OVC, ['.gc-tray:not(.top) .gc-end', '.gc-btn.gc-quit'])).filter(x => x.k < 4.5).map(x => x.q + ' "' + x.t + '" ' + x.k)
  ok(!m8b.length, `M8b ${size}: Selesai and Keluar labels >= 4.5:1 at the worst stop of their plate: ${m8b.join(', ') || 'both'}`)
  // M7b: the K.O. pick row (narrow cards) keeps every name whole with the badges in place (CI 2026-12-15, 800x1280)
  const pk = await page.evaluate(async () => {
    if (!GymCard._pick) return ['no GymCard._pick']
    const st = GymCard.state(), def = i => (st.defs && st.defs[st.cards[i]]) || GCCards.get(st.cards[i])
    const mons = Object.keys(st.cards).filter(i => { const d = def(i); return d && d.cat === 'mon' }).sort((a, b) => (def(b).name + def(b).attacks.map(x => x.name).join('')).length - (def(a).name + def(a).attacks.map(x => x.name).join('')).length).slice(0, 4)
    GymCard._pick(mons); await new Promise(r => setTimeout(r, 700))
    const cut = [...document.querySelectorAll('#gc-root .gc-pick .gk-n, #gc-root .gc-pick .gk-an')].filter(e => e.getBoundingClientRect().width && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2)).map(e => e.textContent + ' ' + e.clientWidth + '/' + e.scrollWidth)
    const n = document.querySelectorAll('#gc-root .gc-pick .gc-pick-card').length
    const ov = document.querySelector('#gc-root .gc-pick'); if (ov) ov.closest('.gc-over').remove()
    return n ? cut : ['no pick cards']
  })
  ok(!pk.length, `M7b ${size}: K.O. pick cards without cut names: ${pk.length} ${pk.slice(0, 4).join(', ')}`)
  ok(!bg.length, `M7 ${size}: badge numbers and boxes at their minimum: ${bg.length} short ${bg.slice(0, 5).join(', ')}`)
  ok(!nc.length, `M8 ${size}: badge numbers >= 4.5 against their plate: ${nc.length} ${nc.slice(0, 4).join(', ')}`)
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
    // M6: the six tiers rendered through the test seam, measured from the pixels
    const tiers = await page.evaluate(() => {
      if (!window.GymCard || typeof GymCard._card !== 'function') return null
      const st = GymCard.state(), A = st.players[GymCard.view()].active, id = st.cards[A.inst], d = (st.defs && st.defs[id]) || GCCards.get(id)
      const live = (evo, look) => Object.assign({}, A, { evo, form: { slug: d.slug, name: d.name, look } })
      const host = document.createElement('div'); host.id = 'qa87-tiers'
      host.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;display:flex;flex-wrap:wrap;align-content:flex-start;gap:14px;padding:14px;background:#000'
      const sup = GCCards.SUPPORT[0]
      host.innerHTML = [GymCard._card(d, live(0, 'base')), GymCard._card(d, live(1, 'evo')), GymCard._card(d, live(2, 'evo')), GymCard._card(d, live(2, 'mega')), GymCard._card(d, live(2, 'gmax')), GymCard._card(Object.assign({ cat: 'sup' }, sup), null)].map(h => '<div style="font-size:15px">' + h + '</div>').join('')
      document.getElementById('gc-root').appendChild(host)
      host.querySelectorAll('.gk').forEach(g => { g.style.animation = 'none'; g.style.transform = 'none' })
      return [...host.querySelectorAll('.gk')].map(g => { const r = g.getBoundingClientRect(), cs = getComputedStyle(g), bw = parseFloat(cs.borderLeftWidth); return { x: r.left + Math.max(bw, 1) / 2, y: r.top + r.height / 2, bw, img: cs.backgroundImage } })
    })
    let m6 = 'no GymCard._card'
    if (tiers) {
      const png = (await page.screenshot({ encoding: 'base64' }))
      const px = await page.evaluate(async (png, pts) => { const im = new Image(); im.src = 'data:image/png;base64,' + png; await im.decode(); const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0); const k = im.width / innerWidth; return pts.map(p => [...cx.getImageData(Math.floor(p.x * k), Math.floor(p.y * k), 1, 1).data].slice(0, 3)) }, png, tiers)
      if (process.env.QA_SHOTS) { fs.mkdirSync(process.env.QA_SHOTS, { recursive: true }); await page.screenshot({ path: path.join(process.env.QA_SHOTS, size + '-tiers.png') }) }
      await page.evaluate(() => document.getElementById('qa87-tiers').remove())
      const hsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60 } return [h, s, l] }
      const want = [['bronze', h => h[0] >= 18 && h[0] <= 40 && h[1] >= .25], ['silver', h => h[1] <= .12], ['gold', h => h[0] >= 36 && h[0] <= 52 && h[1] >= .4], ['gold', h => h[0] >= 36 && h[0] <= 52 && h[1] >= .4], ['crimson', h => (h[0] <= 14 || h[0] >= 350) && h[1] >= .4], ['iron', h => h[1] <= .16]]
      const miss = want.map(([n, f], i) => f(hsl(px[i])) && tiers[i].bw >= 1.5 ? null : n + ' rgb(' + px[i].join(',') + ') border ' + tiers[i].bw.toFixed(1)).filter(Boolean)
      const distinct = new Set(tiers.map(t => t.img)).size
      m6 = `${distinct} distinct frames of 6; frame pixel misses ${miss.length} ${miss.join(' | ')}`
      ok(distinct === 6 && !miss.length, 'M6 ' + m6)
    } else ok(false, 'M6 ' + m6)
    // M10: a mouse over a hand card and Selesai changes nothing
    const hov = await page.evaluate(() => [...document.querySelectorAll('#gc-root .gc-hand .gk, #gc-root .gc-end')].slice(0, 3).map(e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, sel: e.classList.contains('gc-end') ? '.gc-end' : '.gc-hand .gk' } }))
    const moved = []
    // the same element, read twice while the table rests (CI 2026-12-15: the hand was re-dealt between the two reads,
    // so two different cards were compared); a re-dealt hand retries, up to 3 times
    for (const h of hov) {
      const look = () => page.evaluate((x, y) => { const e = document.elementFromPoint(x, y)?.closest('.gk, .gc-end'); if (!e || GymCard.busy()) return null; const cs = getComputedStyle(e); return { id: (e.dataset.inst || e.className) + '#' + [...e.parentNode.children].indexOf(e), v: cs.transform + '|' + cs.boxShadow } }, h.x, h.y)
      for (let k = 0; k < 3; k++) {
        await page.mouse.move(2, 2); await sleep(250); const a = await look()
        await page.mouse.move(h.x, h.y); await sleep(350); const b = await look()
        if (!a || !b || a.id !== b.id) { await sleep(600); continue }
        if (a.v !== b.v) moved.push(h.sel + ' ' + a.v.slice(0, 40) + ' -> ' + b.v.slice(0, 40))
        break
      }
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
  // 87e, the top layer, opened by real taps: the jagoan gets 2 stars (seam), a tap on it opens the attack picker, a
  // tap on an attack opens the question
  // M19: tapping the rival's arena card opens it large (on a phone on its side the arena card is ~78 px wide and its
  // text cannot be read); the copy is 1.6x wider (or 60 % of the screen width where the arena card is already large),
  // fits the screen, and Tutup closes it
  const m19 = await (async () => {
    // PRD-92: a card turning sideways or back (420 ms) has a wider box mid-turn; measure it once the turn has ended
    await page.waitForFunction(() => { const g = document.querySelector('#gc-root .gc-slot.op .gk'); return !g || !g.getAnimations().some(a => a.playState === 'running' && a.effect && a.effect.getKeyframes().some(k => k.rotate)) }, { timeout: 3000 }).catch(() => {})
    const small =await page.evaluate(() => { const k = document.querySelector('#gc-root .gc-slot.op .gk'); return k ? k.getBoundingClientRect().width : 0 })
    if (!small) return 'no rival card'
    await tap(page, '#gc-root .gc-slot.op .gk'); await sleep(500)
    const big = await page.evaluate(() => { const k = document.querySelector('#gc-root .gc-over .gk'), c = document.querySelector('#gc-root .gc-over [data-act="close"]'); if (!k) return null; const r = k.getBoundingClientRect(), b = c && c.getBoundingClientRect(); return { w: r.width, top: r.top, bottom: r.bottom, left: r.left, right: r.right, vw: innerWidth, vh: innerHeight, close: !!b && b.bottom <= innerHeight + 1 && b.height >= 48 } })
    if (!big) return 'no large copy (rival card ' + small.toFixed(0) + ' px)'
    if (process.env.QA_SHOTS) await page.screenshot({ path: path.join(process.env.QA_SHOTS, size + '-peek.png') })
    await tap(page, '#gc-root .gc-over [data-act="close"]'); await sleep(300)
    const gone = await page.evaluate(() => !document.querySelector('#gc-root .gc-over'))
    const r = big.w / small, fits = big.top >= -1 && big.bottom <= big.vh + 1 && big.left >= -1 && big.right <= big.vw + 1
    return big.w >= Math.min(1.6 * small, .6 * big.vw) - 1 && fits && big.close && gone ? true : 'ratio ' + r.toFixed(2) + ' fits ' + fits + ' Tutup ' + big.close + ' closed ' + gone
  })()
  ok(m19 === true, `M19 ${size}: tapping the rival's card opens it large and Tutup closes it: ${m19 === true ? 'yes' : m19}`)
  await page.evaluate(() => { const s = GymCard.state(), A = s.players[s.active].active; if (A) A.star = Math.max(A.star, 2) })
  await tap(page, '#gc-root .gc-slot.me .gk'); await sleep(600)
  const atk = await page.$('#gc-root .gc-atkbtn:not([disabled])')
  let o8 = [], o5 = [], o9 = []
  if (atk) {
    o8.push(...(await page.evaluate(OVC, ['.gc-atkbtn .gc-an2', '.gc-atkbtn .gc-need', '.gc-atkbtn b'])).filter(x => x.k < 4.5).map(x => x.q + ' "' + x.t + '" ' + x.k))
    o5.push(...await page.evaluate(LIGHT, ['.gc-atkpick .gc-btn.ghost']))
    o9.push(await pressOf(page, '.gc-atkbtn:not([disabled])'))
    await tap(page, '#gc-root .gc-atkbtn:not([disabled])')
    await page.waitForSelector('#gc-root .gc-q .gc-choice', { timeout: 8000 }).catch(() => {})
    await sleep(400)
    if (await page.$('#gc-root .gc-q .gc-choice')) {
      if (process.env.QA_SHOTS) await page.screenshot({ path: path.join(process.env.QA_SHOTS, size + '-quiz.png') })
      o8.push(...(await page.evaluate(OVC, ['.gc-q .gc-qt', '.gc-q .gc-ql', '.gc-q .gc-choice', '.gc-timer .gc-tl'])).filter(x => x.k < 4.5).map(x => x.q + ' "' + x.t + '" ' + x.k))
      o5.push(...await page.evaluate(LIGHT, ['.gc-q', '.gc-timer']))
      o9.push(await pressOf(page, '.gc-q .gc-choice'))
    } else o9.push('no question opened')
  } else o9.push('no attack picker (star seam)')
  ok(!o5.length, `M5o ${size}: question panel, Batal and timer trough not white/light: ${o5.join(', ') || 'none'}`)
  ok(!o8.length, `M8o ${size}: overlay texts >= 4.5:1: ${o8.length} ${o8.slice(0, 4).join(', ')}`)
  ok(!o9.filter(Boolean).length, `M9o ${size}: attack button and answer choice press down with their lip: ${o9.filter(Boolean).join('; ') || 'both'}`)
  if (first) {
    // M8t: every Tebak Tipe choice reads >= 4.5:1 in its type colour, built the way the overlay builds it
    const m8t = await page.evaluate(() => {
      const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }, lum = c => { const m = c.match(/[\d.]+/g).map(Number); return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]) }
      const host = document.createElement('div'); host.className = 'gc-over'; host.style.visibility = 'hidden'; document.getElementById('gc-root').appendChild(host)
      const bad = Object.keys(GCCards.TYPE_COLOR).map(t => {
        host.innerHTML = GymCard._typeChoice ? GymCard._typeChoice(t) : '<button class="gc-choice type" style="background:' + GCCards.TYPE_COLOR[t] + '">' + t + '</button>'
        const cs = getComputedStyle(host.firstChild), a = lum(cs.color), b = lum(cs.backgroundColor), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05)
        return k < 4.5 ? t + ' ' + k.toFixed(2) : null
      }).filter(Boolean)
      host.remove(); return bad
    })
    ok(!m8t.length, `M8t Tebak Tipe labels >= 4.5:1 on all ${'type'} colours: ${m8t.join(', ') || 'all'}`)
    // M5n (87f): the Lawan Teman name screen: parchment panels, no white field, faces in metal rings with no light ring
    const nm = await open(size, false)
    await tap(nm.page, '#gm-mode [data-gm="card"]'); await sleep(500)
    await tap(nm.page, '#gc-root [data-act="pvp"]'); await nm.page.waitForSelector('#gc-nm-0', { timeout: 10000 }).catch(() => {}); await sleep(500)
    if (process.env.QA_SHOTS) await nm.page.screenshot({ path: path.join(process.env.QA_SHOTS, size + '-0-names.png') })
    const m5n = await nm.page.evaluate(LIGHT, ['.gc-pl', '.gc-nm', '.gc-av'])
    if (await nm.page.evaluate(() => getComputedStyle(document.querySelector('#gc-root .gc-screen[data-scr="names"]')).backgroundImage.indexOf('url(') < 0)) m5n.push('screen has no backdrop (flat sky)')
    const rings = await nm.page.evaluate(() => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }; return [...document.querySelectorAll('#gc-root .gc-av')].filter(a => (getComputedStyle(a).boxShadow.match(/rgba?\([^)]*\)/g) || []).some(c => { const m = c.match(/[\d.]+/g).map(Number); return (m.length < 4 || m[3] > .5) && .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]) > .6 })).length })
    const nmt = (await nm.page.evaluate(OVC, ['.gc-pl-h', '.gc-bar h2'])).filter(x => x.k < 4.5).map(x => x.q + ' ' + x.k)
    ok(!m5n.length && !rings && !nmt.length, `M5n names screen: light surfaces ${m5n.join(', ') || 'none'}; faces with a light ring ${rings}; labels under 4.5 ${nmt.join(', ') || 'none'}`)
    await nm.page.close()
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
