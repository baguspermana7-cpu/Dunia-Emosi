#!/usr/bin/env node
// PRD-69A (owner 2026-12-06: "Perbagus lagi tampilannya UIUX masih belum seperti apps kelas dunia"): the English pages
// read like a learning app. Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd69-english-ui.mjs
//   H1 home 390x844: the continue card and the 3 tiles sit fully inside the first screen; "who learns" and "help
//      level" are not in the home scroll (no visible [data-mode]/[data-diff] while the sheet is shut).
//   H2 settings sheet: the gear in the top bar opens it (a modal dialog), Escape shuts it, the "Selesai" button shuts it,
//      the chosen help level is named on the chip under the card and survives a reload.
//   P1 lesson: a progressbar in the top bar, aria-valuenow = question number, aria-valuemax = question count; it
//      moves on to 2 after "Lanjut".
//   P2 "Periksa" is in a sticky/fixed bar, inside the viewport and not covered, at 390x844, 844x390, 1280x800;
//      it is visibly different when disabled (background differs from the enabled one).
//   P3 after "Periksa" the feedback panel shows a text verdict and an icon (not colour alone): wrong = class "no",
//      right = class "ok"; it slides in 200-300 ms with transform; under reduced motion it has no transform animation.
//   P4 compose card (tier 1 and 5, 390x844 and 1280x800): no empty band > 120 px inside the question card; the
//      Indonesian sentence is in a speech bubble beside the teacher picture; word tiles >= 56 px tall.
//   K1 Kosakata map at 390x844 and 1280x800: no dotted connector box intersects a node, its stars or the "Mulai" label.
//   B1 one button system on both pages: primary / secondary / tertiary probe buttons compute the same on both pages,
//      the three differ, and the result-screen buttons use them; no new !important in the English CSS (baseline 5).
//   V1 colour (owner 2026-12-06, palette games/dunia-palette.css): on home, settings sheet, a lesson verdict, the
//      Kosakata map and a Kosakata lesson, 0 computed colours with hue 250-300 deg and saturation > 35 %; every text
//      is >= 4.5:1 on its background (3:1 when large). Lesson pictures (.en-art/.kv-art) are content and skipped.
//   R  the R1-R4 probe of tools/qa-responsive-matrix.mjs on the states that gate cannot open (settings sheet, compose
//      R1 and R5, a verdict, a long word to spell) at its 9 viewports: 0 failing viewports.
import puppeteer from 'puppeteer'
import fs from 'node:fs'
import path from 'node:path'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const PAGE = BASE + '/games/english-adventure.html'
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const errs = []
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-audio-output'] })

async function open (url, w, h, reduce) {
  const ctx = await b.createBrowserContext(), p = await ctx.newPage()
  p.on('pageerror', e => errs.push(String(e).slice(0, 140)))
  await p.setViewport({ width: w, height: h, isMobile: w < 1000, hasTouch: true })
  if (reduce) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await p.goto(url, { waitUntil: 'load' })
  return { p, ctx }
}
const lessonUrl = tier => PAGE + '?ex=compose&tier=' + tier
const waitCompose = p => p.waitForFunction(() => { const L = window.__english && window.__english.lesson(); return L && L.q && L.q.kind === 'compose' && !L.q.done }, { timeout: 20000 })
const cur = p => p.evaluate(() => { const L = window.__english.lesson(), ex = L.list[L.i].ex; return { i: L.i, n: L.list.length, answer: ex.answer, fixed: ex.fixed, typeAt: ex.typeAt } })
async function solve (p, right) {
  const c = await cur(p)
  let words = c.answer.map((w, i) => i < c.fixed || i === c.typeAt ? null : w).filter(w => w !== null)
  if (!right) { const i = words.findIndex((w, k) => words.slice(k + 1).some(v => v !== w)), j = words.findIndex((w, k) => k > i && w !== words[i]); words = words.slice(); [words[i], words[j]] = [words[j], words[i]] }
  if (c.typeAt >= 0) await p.type('#en-rk-type', c.answer[c.typeAt])
  for (const w of words) await p.evaluate(w => { const e = [...document.querySelectorAll('#en-bank [data-tile]')].find(e => !e.disabled && e.textContent === w); if (e) e.click() }, w)
  await sleep(60)
}
const inView = (p, sel) => p.evaluate(sel => {
  const e = document.querySelector(sel); if (!e) return null
  const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
  let pos = '', a = e; while (a && a !== document.body) { const s = getComputedStyle(a).position; if (s === 'sticky' || s === 'fixed') { pos = s; break } a = a.parentElement }
  return { top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), vh: innerHeight, in: r.height > 0 && r.top >= 0 && r.bottom <= innerHeight + 0.5, hit: !!t && e.contains(t), pos }
}, sel)

try {
  /* H1 */
  {
    const { p, ctx } = await open(PAGE, 390, 844); await p.waitForFunction(() => window.__english, { timeout: 15000 }); await sleep(300)
    const h = await p.evaluate(() => {
      const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' }
      const box = e => { const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, in: r.top >= 0 && r.bottom <= innerHeight } }
      const tiles = [...document.querySelectorAll('.en-tile-go')].filter(vis).map(box), cta = box(document.getElementById('en-go'))
      return { cta, tiles, sy: scrollY, settingsShown: [...document.querySelectorAll('[data-mode], [data-diff]')].filter(vis).length }
    })
    ok(h.cta.in && h.tiles.length === 3 && h.tiles.every(t => t.in) && h.settingsShown === 0,
      `H1 home 390x844: card ${Math.round(h.cta.top)}-${Math.round(h.cta.bottom)} in view ${h.cta.in}; ${h.tiles.length} tiles, lowest bottom ${Math.round(Math.max(...h.tiles.map(t => t.bottom)))} of 844; learner/help buttons visible on the home: ${h.settingsShown}`)
    /* H2 */
    const gear = await p.$('header #en-set')
    let H2 = { gear: !!gear }
    if (gear) {
      await p.click('#en-set'); await sleep(350)
      H2.open1 = await p.evaluate(() => { const d = document.getElementById('en-settings'); return !!d && d.open && d.matches(':modal') && [...d.querySelectorAll('[data-mode], [data-diff]')].filter(e => e.getBoundingClientRect().height >= 44).length })
      await p.keyboard.press('Escape'); await sleep(350)
      H2.esc = await p.evaluate(() => !document.getElementById('en-settings').open)
      await p.click('#en-set'); await sleep(350)
      await p.click('#en-settings [data-diff="sulit"]'); await sleep(80)
      await p.click('#en-set-done'); await sleep(350)
      H2.done = await p.evaluate(() => !document.getElementById('en-settings').open)
      H2.chip = await p.evaluate(() => { const c = document.getElementById('en-who'), r = c && c.getBoundingClientRect(); return c ? { t: c.textContent.trim(), h: Math.round(r.height), below: r.top >= document.getElementById('en-go').getBoundingClientRect().bottom } : null })
      await p.reload({ waitUntil: 'load' }); await p.waitForFunction(() => window.__english, { timeout: 15000 })
      H2.after = await p.evaluate(() => ({ chip: (document.getElementById('en-who') || {}).textContent || '', diff: (document.querySelector('[data-diff][aria-pressed="true"]') || {}).dataset?.diff, saved: window.__english.state().diff }))
      await p.click('#en-who'); await sleep(350)
      H2.chipOpens = await p.evaluate(() => document.getElementById('en-settings').open)
    }
    ok(H2.gear && H2.open1 >= 6 && H2.esc && H2.done && H2.chip && /Sulit/.test(H2.chip.t) && H2.chip.h >= 44 && H2.chip.below && /Sulit/.test(H2.after.chip) && H2.after.diff === 'sulit' && H2.after.saved === 'sulit' && H2.chipOpens,
      `H2 settings sheet: gear ${H2.gear}, opens as a modal with ${H2.open1} choices, Escape shuts ${H2.esc}, "Selesai" shuts ${H2.done}; chip "${H2.chip && H2.chip.t}" ${H2.chip && H2.chip.h} px under the card ${H2.chip && H2.chip.below}; after a reload chip "${H2.after && H2.after.chip}", pressed ${H2.after && H2.after.diff}, saved ${H2.after && H2.after.saved}; the chip opens the sheet ${H2.chipOpens}`)
    await ctx.close()
  }

  /* P1, P3 (motion), P2 at 390x844 */
  {
    const { p, ctx } = await open(lessonUrl(1), 390, 844); await waitCompose(p); await sleep(300)
    const pb = () => p.evaluate(() => { const e = document.querySelector('header [role="progressbar"]'); return e && e.getClientRects().length ? { now: +e.getAttribute('aria-valuenow'), max: +e.getAttribute('aria-valuemax'), label: e.getAttribute('aria-label') || '', segs: e.children.length, text: document.querySelector('header').innerText } : null })
    const c = await cur(p), a = await pb()
    const dis = await p.evaluate(() => { const e = document.getElementById('en-check'); return { d: e.disabled, bg: getComputedStyle(e).backgroundColor } })
    await solve(p, false)
    const en = await p.evaluate(() => { const e = document.getElementById('en-check'); return { d: e.disabled, bg: getComputedStyle(e).backgroundColor } })
    ok(dis.d && !en.d && dis.bg !== en.bg, `P2 Periksa disabled ${dis.d} (${dis.bg}) then enabled ${!en.d} (${en.bg}): the two states differ ${dis.bg !== en.bg}`)
    await p.click('#en-check')
    const mo = await p.evaluate(() => { const f = document.getElementById('en-fb'); return f.getAnimations({ subtree: false }).concat((f.closest('.en-foot') || f).getAnimations({ subtree: false })).map(a => ({ d: a.effect.getComputedTiming().duration, kf: JSON.stringify(a.effect.getKeyframes ? a.effect.getKeyframes() : []) })) })
    await sleep(350)
    const f1 = await p.evaluate(() => { const f = document.getElementById('en-fb'), r = f.getBoundingClientRect(), b = f.querySelector('b'); return { shown: !f.hidden && r.height > 0, cls: f.className, label: b ? b.textContent.trim() : '', icon: !!f.querySelector('svg'), bottom: Math.round(r.bottom), vh: innerHeight } })
    const nx = await inView(p, '#en-next')
    const slide = mo.find(m => m.d >= 200 && m.d <= 300 && /transform|translate/.test(m.kf))
    ok(f1.shown && / no$/.test(f1.cls) && f1.label && f1.icon && nx && nx.in && nx.hit && nx.pos, `P3 wrong answer: panel "${f1.cls}" label "${f1.label}", icon ${f1.icon}, inside the screen ${f1.bottom <= f1.vh}; "Lanjut" in view ${nx && nx.in}, not covered ${nx && nx.hit}, in a ${nx && nx.pos || 'NOT sticky/fixed'} bar`)
    ok(!!slide, `P3 the panel slides in: animations ${mo.map(m => Math.round(m.d) + ' ms').join(', ') || 'none'}; one 200-300 ms with transform ${!!slide}`)
    await p.click('#en-next'); await waitCompose(p); await sleep(150)
    const b2 = await pb()
    ok(a && a.now === 1 && a.max === c.n && b2 && b2.now === 2 && /1/.test(a.label) && !/\b1 \/ \d/.test(a.text), `P1 progress bar in the top bar: ${a ? 'now ' + a.now + ' of ' + a.max + ' (lesson ' + c.n + '), ' + a.segs + ' segments, label "' + a.label + '"' : 'MISSING'}; after "Lanjut" now ${b2 && b2.now}; "1 / n" text gone ${a ? !/\b1 \/ \d/.test(a.text) : false}`)
    await solve(p, true); await p.click('#en-check'); await sleep(350)
    const f2 = await p.evaluate(() => { const f = document.getElementById('en-fb'), b = f.querySelector('b'); return { cls: f.className, label: b ? b.textContent.trim() : '', icon: !!f.querySelector('svg') } })
    ok(/ ok$/.test(f2.cls) && f2.label && f2.icon, `P3 right answer: panel "${f2.cls}" label "${f2.label}", icon ${f2.icon}`)
    await ctx.close()
  }
  {
    const { p, ctx } = await open(lessonUrl(1), 390, 844, true); await waitCompose(p); await sleep(200)
    await solve(p, true); await p.click('#en-check')
    const mo = await p.evaluate(() => { const f = document.getElementById('en-fb'); return f.getAnimations().concat((f.closest('.en-foot') || f).getAnimations({ subtree: false })).filter(a => /transform|translate/.test(JSON.stringify(a.effect.getKeyframes()))).length })
    ok(mo === 0, `P3 reduced motion: ${mo} transform animations on the feedback panel`)
    await ctx.close()
  }

  /* P2 at three sizes, P4 */
  for (const [w, h] of [[390, 844], [844, 390], [1280, 800]]) {
    for (const tier of [1, 5]) {
      if (tier === 5 && w === 844) continue
      const { p, ctx } = await open(lessonUrl(tier), w, h); await waitCompose(p); await sleep(400)
      const ck = await inView(p, '#en-check')
      if (tier === 1) ok(ck && ck.in && ck.hit && ck.pos, `P2 ${w}x${h} Periksa: ${ck ? ck.top + '-' + ck.bottom + ' of ' + ck.vh + ', in view ' + ck.in + ', not covered ' + ck.hit + ', bar ' + (ck.pos || 'NOT sticky/fixed') : 'missing'}`)
      if (w === 844) { await ctx.close(); continue }
      const card = await p.evaluate(() => {
        const c = document.getElementById('en-prompt'), r = c.getBoundingClientRect(), s = getComputedStyle(c)
        const top = r.top + parseFloat(s.paddingTop) + parseFloat(s.borderTopWidth), bot = r.bottom - parseFloat(s.paddingBottom) - parseFloat(s.borderBottomWidth)
        const iv = [...c.querySelectorAll('*')].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map(e => e.getBoundingClientRect()).filter(q => q.height > 0).map(q => [Math.max(top, q.top), Math.min(bot, q.bottom)]).filter(([a, b]) => b > a).sort((a, b) => a[0] - b[0])
        let gap = 0, y = top; for (const [a, b] of iv) { gap = Math.max(gap, a - y); y = Math.max(y, b) } gap = Math.max(gap, bot - y)
        const bub = c.querySelector('.en-bubble'), pic = c.querySelector('.en-teacher img, img.en-teacher'), id = c.querySelector('.en-rk-id')
        const br = bub && bub.getBoundingClientRect(), pr = pic && pic.getBoundingClientRect()
        const tiles = [...document.querySelectorAll('#en-bank [data-tile]')].filter(e => !e.disabled).map(e => e.getBoundingClientRect().height)
        return { h: Math.round(r.height), gap: Math.round(gap), bubble: !!bub && !!id && bub.contains(id), pic: !!pic && pic.complete && pic.naturalWidth > 0, beside: !!(br && pr) && pr.right <= br.left + 2 && pr.bottom > br.top && pr.top < br.bottom, tileMin: Math.round(Math.min(...tiles)), slots: document.querySelectorAll('#en-line .en-uslot').length }
      })
      ok(card.gap <= 120 && card.bubble && card.pic && card.beside && card.tileMin >= 56 && card.slots >= 1, `P4 ${w}x${h} tier ${tier}: card ${card.h} px with its widest empty band ${card.gap} px; sentence in a bubble ${card.bubble}, teacher picture loaded ${card.pic}, beside it ${card.beside}; smallest tile ${card.tileMin} px; ${card.slots} underline slots`)
      // the pressed state of a tile: an :active rule that moves it down
      if (tier === 1 && w === 390) {
        const pressed = await p.evaluate(() => [...document.styleSheets].some(s => { try { return [...s.cssRules].some(r => r.selectorText && /en-tile[^,]*:active/.test(r.selectorText) && /translate/.test(r.cssText)) } catch (e) { return false } }))
        ok(pressed, `P4 word tiles have a pressed (:active) state that moves them: ${pressed}`)
      }
      await ctx.close()
    }
  }

  /* K1 */
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    const { p, ctx } = await open(BASE + '/games/english-kosakata.html', w, h)
    await p.waitForFunction(() => document.querySelectorAll('.kv-node').length > 10, { timeout: 15000 }); await sleep(400)
    const k = await p.evaluate(() => {
      const R = e => e.getBoundingClientRect(), hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1
      const links = [...document.querySelectorAll('.kv-link')].map(R), solid = [...document.querySelectorAll('.kv-node-stars, .kv-bubble, .kv-node')].map(e => ({ r: R(e), c: e.className }))
      const bad = []; links.forEach((l, i) => solid.forEach(s => { if (hit(l, s.r)) bad.push(i + ':' + s.c.split(' ')[0]) }))
      return { links: links.length, solid: solid.length, bad }
    })
    ok(k.links > 10 && k.bad.length === 0, `K1 ${w}x${h} Kosakata: ${k.links} connectors against ${k.solid} nodes/stars/labels, ${k.bad.length} overlaps ${k.bad.slice(0, 4).join(' ')}`)
    await ctx.close()
  }

  /* B1 */
  {
    const probe = async url => {
      const { p, ctx } = await open(url, 390, 844); await sleep(600)
      const r = await p.evaluate(() => {
        const out = {}
        for (const [k, cls] of [['pri', 'u-btn u-btn-primary'], ['sec', 'u-btn en-btn-sec'], ['ter', 'u-btn en-btn-ter']]) {
          const e = document.createElement('button'); e.className = cls; e.textContent = 'Uji'; document.querySelector('main').appendChild(e)
          const s = getComputedStyle(e); out[k] = [s.backgroundColor, s.color, s.borderTopWidth, s.borderTopColor, s.borderRadius, s.minHeight, s.fontSize, s.fontWeight, s.textTransform].join('|'); e.remove()
        }
        out.uses = ['en-done-again', 'en-done-map', 'kv-again', 'kv-tomap'].map(id => document.getElementById(id)).filter(Boolean).map(e => e.classList.contains('en-btn-sec')).concat(['en-help'].map(id => document.getElementById(id)).filter(Boolean).map(e => e.classList.contains('en-btn-ter')))
        return out
      })
      await ctx.close(); return r
    }
    const A = await probe(PAGE), K = await probe(BASE + '/games/english-kosakata.html')
    const same = ['pri', 'sec', 'ter'].every(k => A[k] === K[k]), differ = new Set([A.pri, A.sec, A.ter]).size === 3
    const css = ['games/english/english.css', 'games/english/kosakata.css'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n')
    const imp = (css.match(/!important/g) || []).length
    ok(same && differ && A.uses.length === 3 && A.uses.every(Boolean) && K.uses.length === 2 && K.uses.every(Boolean) && imp <= 5,
      `B1 button system: primary/secondary/tertiary equal on both pages ${same}, three distinct ${differ}; result/help buttons use it ${A.uses.join(',')} | ${K.uses.join(',')}; !important in the English CSS ${imp} (baseline 5)`)
  }
  /* V1 colour + contrast (owner 2026-12-06: calm palette "Kebun Pagi", no violet): home, settings sheet, lesson with a
     verdict, Kosakata map and a Kosakata lesson. Every computed colour of every visible element is read. */
  const COLOURS = () => {
    const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && +s.opacity > 0 }
    const parse = c => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 } }
    const hsl = ({ r, g, b }) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; if (mx === mn) return { h: 0, s: 0, l }; const d = mx - mn, s = d / (1 - Math.abs(2 * l - 1)); let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return { h: (h * 60 + 360) % 360, s, l } }
    const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
    const over = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 })
    const bgOf = e => { const st = []; for (let x = e; x; x = x.parentElement) { const c = parse(getComputedStyle(x).backgroundColor); if (c && c.a > 0) { st.push(c); if (c.a >= 1) break } } let c = { r: 255, g: 255, b: 255, a: 1 }; for (let i = st.length - 1; i >= 0; i--) c = over(st[i], c); return c }
    const violet = [], low = []
    for (const e of document.querySelectorAll('body *')) {
      if (!vis(e) || e.closest('.en-art, .kv-art, .kv-unit-pic, .en-scene')) continue   // drawn pictures of the lesson content (a "purple" word may be purple)
      const s = getComputedStyle(e)
      const cols = [s.color, s.backgroundColor, s.borderTopColor, s.borderBottomColor, s.borderLeftColor, s.fill, s.stroke, s.outlineColor, ...(s.boxShadow.match(/rgba?\([^)]+\)/g) || []), ...(s.backgroundImage.match(/rgba?\([^)]+\)/g) || [])]
      for (const c of cols) { const p = parse(c); if (!p || p.a === 0) continue; const q = hsl(p); if (q.h >= 250 && q.h <= 300 && q.s > 0.35) { violet.push((e.id || e.tagName.toLowerCase() + '.' + String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className).split(' ')[0]) + ' ' + c); break } }
      const text = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
      if (text && !e.disabled && !e.closest('[disabled]')) {
        const fg = parse(s.color); if (!fg) continue
        const bg = bgOf(e), L1 = lum(over(fg, bg)), L2 = lum(bg), ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05)
        const fs = parseFloat(s.fontSize), big = fs >= 24 || (fs >= 18.66 && +s.fontWeight >= 700)
        if (ratio < (big ? 3 : 4.5)) low.push((e.id || e.tagName.toLowerCase()) + ' "' + e.textContent.trim().slice(0, 18) + '" ' + ratio.toFixed(2))
      }
    }
    return { violet: [...new Set(violet)], low: [...new Set(low)] }
  }
  for (const [name, url, act] of [['home', PAGE, null], ['settings sheet', PAGE, async p => { await p.click('#en-set'); await sleep(400) }],
    ['lesson verdict', lessonUrl(1), async p => { await waitCompose(p); await solve(p, false); await p.click('#en-check'); await sleep(400) }],
    ['Kosakata map', BASE + '/games/english-kosakata.html', async p => { await p.waitForFunction(() => document.querySelectorAll('.kv-node').length > 10) }],
    ['Kosakata lesson', BASE + '/games/english-kosakata.html', async p => { await p.waitForFunction(() => document.querySelectorAll('.kv-node').length > 10); await p.click('.kv-node[data-level="1"]'); await p.waitForSelector('#kv-sheet:not([hidden])'); await sleep(300); await p.click('#kv-start'); await sleep(700) }]]) {
    const { p, ctx } = await open(url, 390, 844); await sleep(700)
    if (act) await act(p)
    const r = await p.evaluate(COLOURS)
    ok(r.violet.length === 0 && r.low.length === 0, `V1 ${name} 390x844: violet colours (hue 250-300, saturation > 35 %) ${r.violet.length} ${r.violet.slice(0, 4).join(' | ')}; text under 4.5:1 (3:1 large) ${r.low.length} ${r.low.slice(0, 4).join(' | ')}`)
    await ctx.close()
  }

  /* R1-R4 of tools/qa-responsive-matrix.mjs on the states that gate cannot reach (lessons through the test seams, the
     settings sheet, a verdict), at its 9 viewports */
  const PROBE = () => {
    const W = innerWidth, out = { side: 0, clip: [], off: [], ratio: [], tap: [] }
    out.side = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - W
    const vis = el => { const s = getComputedStyle(el); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !el.closest('[hidden],[aria-hidden="true"],.sr-only,.visually-hidden,.u-vh') }
    const inScroller = el => { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) if (/auto|scroll/.test(getComputedStyle(e).overflowX)) return true; return false }
    const name = el => (el.id ? '#' + el.id : el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/)[0] : '')) + ' "' + (el.textContent || '').trim().slice(0, 20) + '"'
    for (const el of document.querySelectorAll('body *')) {
      if (!vis(el)) continue
      const s = getComputedStyle(el), r = el.getBoundingClientRect()
      if (s.position !== 'fixed' && (r.left < -1 || r.right > W + 1) && !inScroller(el)) out.off.push(name(el) + ' x ' + Math.round(r.left) + '..' + Math.round(r.right))
      const hasText = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())
      if (hasText && /hidden|clip/.test(s.overflowX + s.overflow) && s.textOverflow !== 'ellipsis' && el.scrollWidth > el.clientWidth + 1) out.clip.push(name(el))
      if (hasText && /hidden|clip/.test(s.overflowY + s.overflow) && el.scrollHeight > el.clientHeight + 2 && !/auto|scroll/.test(s.overflowY) && s.webkitLineClamp === 'none') out.clip.push(name(el) + ' (height)')
      if (el.tagName === 'IMG' && el.naturalWidth && !/contain|cover|scale-down/.test(s.objectFit)) { const a = el.naturalWidth / el.naturalHeight, b = r.width / r.height; if (Math.abs(a - b) / a > 0.03) out.ratio.push(name(el)) }
      if (el.matches('button, a[href], [role="button"], input[type=checkbox], input[type=radio], select') && (r.width < 44 || r.height < 44) && !(r.width >= 24 && r.height >= 24)) out.tap.push(name(el) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height))
    }
    return out
  }
  const VIEWS = [[320, 568], [360, 640], [390, 844], [412, 915], [844, 390], [768, 1024], [1024, 768], [1280, 800], [1920, 1080]]
  const STATES = [['settings', PAGE, async p => { await p.waitForFunction(() => window.__english); await p.click('#en-set'); await sleep(400) }],
    ['compose R1', lessonUrl(1), async p => { await waitCompose(p); await sleep(300) }],
    ['compose R5', lessonUrl(5), async p => { await waitCompose(p); await sleep(300) }],
    ['verdict', lessonUrl(1), async p => { await waitCompose(p); await solve(p, false); await p.click('#en-check'); await sleep(400) }],
    ['spell', PAGE + '?ex=spell&w=thirty-eight', async p => { await p.waitForFunction(() => { const L = window.__english && window.__english.lesson(); return L && L.q.kind === 'spell' }, { timeout: 20000 }); await sleep(300) }]]
  for (const [name, url, act] of STATES) {
    const bad = []
    for (const [w, h] of VIEWS) {
      const { p, ctx } = await open(url, w, h); await act(p)
      const r = await p.evaluate(PROBE); await ctx.close()
      const n = (r.side > 1 ? 1 : 0) + r.clip.length + r.off.length + r.ratio.length + r.tap.length
      if (n) bad.push(`${w}x${h} side ${r.side} ${[...r.clip, ...r.off, ...r.ratio, ...r.tap].slice(0, 3).join(' | ')}`)
    }
    ok(bad.length === 0, `R ${name} at ${VIEWS.length} viewports: sideways scroll, clipped/off-screen, distorted pictures, small targets: ${bad.length} viewport(s) failing ${bad.slice(0, 3).join(' || ')}`)
  }
} catch (e) { fail++; console.log('  ✗ gate crashed: ' + String(e && e.stack || e).slice(0, 400)) }
ok(errs.length === 0, `page errors: ${errs.length} ${errs[0] || ''}`)
await b.close()
console.log(`qa-prd69-english-ui: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
