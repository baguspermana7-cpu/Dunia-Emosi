#!/usr/bin/env node
// qa-prd61-film-mute — PRD-61 (owner 2026-11-28: where a voice speaks there is always a visible mute / unmute button).
// The film games carry recorded voice-over and had no sound switch at all.
//   M1 static: every games/film/<slug>/index.html loads ../film-mute.js as its FIRST script; the shared film manifest
//      (offline install) lists it.
//   M2 film-play.html shows #snd (>= 48 px, on screen, on top, clear of #back) at 390x844 and 844x390 while the game
//      loads, while it plays and after the idle dim.
//   M3 a tap writes the one sound setting, the button says so (aria-pressed), and inside the game every Web Audio
//      route to the speakers has gain 0 and a playing <audio> is muted; a second tap brings both back.
//   M4 the setting survives a reload: a muted game starts muted.
//   M5 a film page opened on its own (not framed) shows its own button and it works.
// Usage: QA_BASE=http://127.0.0.1:8089 node tools/qa-prd61-film-mute.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const KEY = 'dunia-emosi-sound'
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok', m) } else { fail++; console.log('  ✗', m) } }

// M1
const slugs = fs.readdirSync(path.join(ROOT, 'games/film')).filter(d => fs.existsSync(path.join(ROOT, 'games/film', d, 'index.html')))
const notFirst = slugs.filter(s => {
  const m = /<script\b[^>]*>/i.exec(fs.readFileSync(path.join(ROOT, 'games/film', s, 'index.html'), 'utf8'))
  return !m || !/src="\.\.\/film-mute\.js(\?[^"]*)?"/.test(m[0]) || /\b(defer|async)\b/.test(m[0])
})
ok(slugs.length >= 17 && notFirst.length === 0, `M1: ${slugs.length} film pages, film-mute.js is the first script (not deferred) in all but ${notFirst.length} ${notFirst.slice(0, 4).join(', ')}`)
ok(/"film-mute\.js"/.test(fs.readFileSync(path.join(ROOT, 'games/film/shared-manifest.json'), 'utf8')), 'M1: the shared film manifest (offline install) lists film-mute.js')

const launch = () => puppeteer.launch({ headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] })
// A film game shares the renderer thread with its wrapper page. On the CI runner (software GL) a game can hold that
// thread for minutes, and then EVERY call into the page hangs, not only calls into the frame (v65.08 and the first
// hardening both died on "Runtime.callFunctionOn timed out"). So each game gets its own browser and 150 s:
//   locally     a game that does not answer FAILS the gate;
//   on CI       it is reported as not measured, and the gate needs at least one game measured in full.
const CI = !!process.env.CI, LIMIT = 150000
let busy = 0, measured = 0
const notMeasured = []
const ok0 = ok
async function inOwnBrowser (name, body) {
  const b = await launch(), res = []; busy = 0
  const run = body(b, (c, m) => res.push([c, m]))
  const done = await Promise.race([run.then(() => true, e => { res.push([false, `${name}: ${String(e).slice(0, 120)}`]); return false }), sleep(LIMIT).then(() => null)])
  try { b.process().kill('SIGKILL') } catch (e) { /* already gone */ }
  if (CI && (done === null || busy)) { notMeasured.push(name); console.log(`  -- ${name}: the page did not answer on this runner (${done === null ? 'over ' + LIMIT / 1000 + ' s' : busy + ' calls unanswered'}), not measured`); return }
  if (done === null) res.push([false, `${name}: no answer within ${LIMIT / 1000} s`])
  res.forEach(r => ok0(r[0], r[1])); if (done) measured++
}
{
  // A game frame busy on the CI runner (software GL) can leave an evaluate pending until puppeteer's 180 s protocol
  // timeout kills the whole gate. Each call into a frame gets 8 s and 4 tries; a call that never answers returns `dflt`.
  const soon = async (fn, dflt, tries = 4) => {
    for (let i = 0; i < tries; i++) {
      const r = await Promise.race([fn().then(v => ({ v }), () => null), sleep(8000).then(() => null)])
      if (r) return r.v
      await sleep(1500)
    }
    busy++
    return dflt
  }
  const button = p => p.evaluate(() => {
    const e = document.getElementById('snd') || document.getElementById('dunia-film-mute'); if (!e) return null
    const r = e.getBoundingClientRect(), s = getComputedStyle(e), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    const bk = document.getElementById('back'), br = bk ? bk.getBoundingClientRect() : null
    return { w: Math.round(r.width), h: Math.round(r.height), on: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight,
      top: !!t && e.contains(t), op: +s.opacity, shown: s.display !== 'none' && s.visibility !== 'hidden',
      clear: !br || r.left >= br.right || r.right <= br.left || r.top >= br.bottom || r.bottom <= br.top,
      pressed: e.getAttribute('aria-pressed'), label: e.getAttribute('aria-label') || '' }
  })
  const good = v => !!v && v.w >= 48 && v.h >= 48 && v.on && v.top && v.shown && v.op >= 0.6 && v.clear
  const show = v => v ? `${v.w}x${v.h} on-screen ${v.on} on-top ${v.top} opacity ${v.op} clear-of-back ${v.clear}` : 'no button'
  // a sound made inside the game window, the way a game makes it
  const probe = fr => soon(() => fr.evaluate(() => {
    const C = window.AudioContext || window.webkitAudioContext, ctx = window.__qaCtx || (window.__qaCtx = new C())
    if (!window.__qaOsc) { const o = ctx.createOscillator(), g = ctx.createGain(); g.gain.value = 0.0001; o.connect(g); g.connect(ctx.destination); o.start(); window.__qaOsc = o }
    if (!window.__qaAudio) { const a = new Audio(); a.loop = true; a.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA='; window.__qaAudio = a; try { const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}) } catch (e) { /* no data to play: the element is tracked all the same */ } }
    const st = window.DuniaFilmMute ? window.DuniaFilmMute.state() : null
    return { has: !!window.DuniaFilmMute, master: ctx.__duniaGain ? ctx.__duniaGain.gain.value : null, audioMuted: window.__qaAudio.muted, gains: st ? st.gains : [], media: st ? st.media : [] }
  }), { has: false, gains: [], media: [] })
  const quiet = s => s.has && s.master === 0 && s.audioMuted === true && s.gains.every(g => g === 0) && s.media.every(m => m === true)
  const loud = s => s.has && s.master === 1 && s.audioMuted === false && s.gains.every(g => g === 1)

  // PRD-61 stage 2: FILM_ALL=1 runs every film game (not in CI: 17 browsers), FILM_SHOTS=<dir> keeps a picture of each.
  // M6: the sound button does not lie over a control of the game (a DOM element that takes a tap, read in the game frame).
  const fs = await import('node:fs'), ALL = !!process.env.FILM_ALL, SHOTS = process.env.FILM_SHOTS || ''
  const three = [['thomas-track-repair', 390, 844], ['thomas-lift-load-haul', 844, 390], ['batwheels-breakdown', 390, 844]]
  const every = fs.readdirSync(new URL('../games/film/', import.meta.url)).filter(d => fs.existsSync(new URL('../games/film/' + d + '/index.html', import.meta.url))).sort().map((d, i) => [d, i % 2 ? 844 : 390, i % 2 ? 390 : 844])
  const under = async (p, fr) => {
    const box = await p.evaluate(() => { const r = document.getElementById('snd').getBoundingClientRect(), f = [...document.querySelectorAll('iframe')].map(e => e.getBoundingClientRect())[0]; return f ? { x: r.left - f.left, y: r.top - f.top, w: r.width, h: r.height } : null })
    if (!box) return { hit: [], canvas: false }
    return soon(() => fr.evaluate(b => {
      const hit = new Set(); let canvas = false
      for (const [dx, dy] of [[0.5, 0.5], [0.15, 0.15], [0.85, 0.15], [0.15, 0.85], [0.85, 0.85]]) for (const e of document.elementsFromPoint(b.x + b.w * dx, b.y + b.h * dy)) {
        if (e.id === 'dunia-film-mute' || e === document.body || e === document.documentElement) continue
        if (e.tagName === 'CANVAS') { canvas = true; continue }
        const s = getComputedStyle(e)
        if (s.visibility === 'hidden' || s.pointerEvents === 'none' || +s.opacity === 0) continue
        if (/^(BUTTON|A|INPUT|SELECT)$/.test(e.tagName) || e.onclick || e.getAttribute('role') === 'button' || s.cursor === 'pointer') hit.add((e.id || e.className || e.tagName).toString().slice(0, 30))
      }
      return { hit: [...hit], canvas }
    }, box), { hit: ['no answer'], canvas: false })
  }
  // FILM_ONLY=<slug> runs one game (to look again at one that did not answer in a sweep)
  const ONLY = process.env.FILM_ONLY ? every.filter(x => x[0] === process.env.FILM_ONLY) : null
  // thomas-jigsaw ships sounds/empty.mp3, a placeholder its own loader cannot decode: the game's error, not the mute's
  const KNOWN = { 'thomas-jigsaw': /Unable to decode audio data/ }
  for (const [slug, w, h] of (ONLY || (ALL ? every : three))) await inOwnBrowser(slug, async (b, ok) => {
    const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 100)))
    await p.setViewport({ width: w, height: h, isMobile: true, hasTouch: true })
    await p.evaluateOnNewDocument(k => { try { if (!sessionStorage.getItem('qa-kept')) { localStorage.removeItem(k); sessionStorage.setItem('qa-kept', '1') } } catch (e) {} }, KEY)
    await p.goto(`${BASE}/games/film-play.html?g=${slug}`, { waitUntil: 'domcontentloaded', timeout: 60000 })
    const loading = await button(p)
    ok(good(loading), `M2 ${slug} ${w}x${h} while loading: ${show(loading)}`)
    // a film with a picker waits for a choice: skip it
    await sleep(800); await p.evaluate(() => { const s = document.getElementById('pskip'), k = document.getElementById('pick'); if (s && k && getComputedStyle(k).display !== 'none') s.click() })
    let fr = null
    for (let i = 0; i < 80 && !fr; i++) { await sleep(250); const f = p.frames().find(f => f !== p.mainFrame() && f.url().includes('/games/film/' + slug + '/')); if (f && await soon(() => f.evaluate(() => document.readyState !== 'loading'), false, 1)) fr = f }
    ok(!!fr, `M2 ${slug}: game frame loaded`)
    if (!fr) { busy++; return }
    await sleep(1500)
    const playing = await button(p)
    ok(good(playing) && playing.pressed === 'false', `M2 ${slug} while playing: ${show(playing)}, pressed ${playing && playing.pressed}`)
    await p.evaluate(() => document.body.classList.add('dim')); await sleep(400)
    const u = await under(p, fr)
    ok(u.hit.length === 0, `M6 ${slug} ${w}x${h}: game controls under the sound button: ${u.hit.join(', ') || 'none'}${u.canvas ? ' (a canvas lies under it: read on the picture, not by this check)' : ''}`)
    // M7: on a phone on its side the game fills the height and its own buttons sit in the top corners (Rail Muddle's
    // "i" lay half under the word "Beranda"), so the way back is the icon alone there; upright it keeps its word
    const bk = await p.evaluate(() => { const e = document.getElementById('back'), r = e.getBoundingClientRect(), sp = e.querySelector('span'); return { w: Math.round(r.width), h: Math.round(r.height), word: !!sp && sp.getClientRects().length > 0, label: e.getAttribute('aria-label') || '' } })
    ok(h < 480 ? bk.w <= 56 && bk.h >= 48 && !bk.word && bk.label.length > 5 : bk.h >= 48 && bk.word, `M7 ${slug} ${w}x${h}: the way back is ${bk.w}x${bk.h}, its word ${bk.word ? 'shown' : 'hidden'}, label "${bk.label}"`)
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/${slug}.png` }).catch(() => {})
    const dim = await button(p)
    ok(good(dim), `M2 ${slug} after the idle dim: ${show(dim)}`)
    const s0 = await probe(fr)
    ok(loud(s0), `M3 ${slug} sound on: master gain ${s0.master}, test audio muted ${s0.audioMuted}, game gains [${s0.gains}]`)
    await p.tap('#snd'); await sleep(300)
    const off = await button(p), s1 = await probe(fr), k1 = await p.evaluate(k => localStorage.getItem(k), KEY)
    ok(k1 === 'off' && off.pressed === 'true' && /menyalakan/.test(off.label) && quiet(s1), `M3 ${slug} after a tap: setting "${k1}", pressed ${off.pressed}, master gain ${s1.master}, test audio muted ${s1.audioMuted}, game gains [${s1.gains}], media muted [${s1.media}]`)
    await p.reload({ waitUntil: 'domcontentloaded' }); await sleep(800)
    await p.evaluate(() => { const s = document.getElementById('pskip'), k = document.getElementById('pick'); if (s && k && getComputedStyle(k).display !== 'none') s.click() })
    let fr2 = null
    for (let i = 0; i < 80 && !fr2; i++) { await sleep(250); const f = p.frames().find(f => f !== p.mainFrame() && f.url().includes('/games/film/' + slug + '/')); if (f && await soon(() => f.evaluate(() => document.readyState !== 'loading' && !!window.DuniaFilmMute), false, 1)) fr2 = f }
    await sleep(1200)
    const re = await button(p), s2 = fr2 ? await probe(fr2) : { has: false, gains: [], media: [] }
    ok(re && re.pressed === 'true' && quiet(s2), `M4 ${slug} after a reload: pressed ${re && re.pressed}, master gain ${s2.master}, test audio muted ${s2.audioMuted}, game gains [${s2.gains}]`)
    await p.tap('#snd'); await sleep(300)
    const on = await button(p), s3 = fr2 ? await probe(fr2) : { has: false, gains: [] }, k3 = await p.evaluate(k => localStorage.getItem(k), KEY)
    ok(k3 === 'on' && on.pressed === 'false' && loud(s3), `M3 ${slug} second tap: setting "${k3}", pressed ${on.pressed}, master gain ${s3.master}, test audio muted ${s3.audioMuted}, game gains [${s3.gains}]`)
    const real = errs.filter(e => !(KNOWN[slug] && KNOWN[slug].test(e)))
    ok(real.length === 0, `${slug}: page errors ${real.length} ${real[0] || ''}${errs.length > real.length ? ' (' + (errs.length - real.length) + ' known: the game\'s own empty.mp3)' : ''}`)
  })

  // M5: the film page on its own
  await inOwnBrowser('film page on its own', async (b, ok) => {
    const p = await b.newPage(); await p.setViewport({ width: 844, height: 390, isMobile: true, hasTouch: true })
    await p.goto(`${BASE}/games/film/thomas-track-repair/index.html`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(1500)
    await p.evaluate(k => localStorage.removeItem(k), KEY)
    const v = await button(p)
    ok(good(v), `M5 film page on its own: ${show(v)}`)
    if (v) {
      await p.tap('#dunia-film-mute'); await sleep(200)
      const s = await probe(p.mainFrame()), v2 = await button(p)
      ok(v2.pressed === 'true' && quiet(s), `M5 its tap mutes: pressed ${v2.pressed}, master gain ${s.master}, test audio muted ${s.audioMuted}`)
      await p.evaluate(k => localStorage.removeItem(k), KEY)
    }
  })
  ok(measured >= (CI ? 1 : ONLY ? ONLY.length + 1 : ALL ? every.length + 1 : 4), `M2-M6 measured in full on ${measured} of ${(ALL ? every.length : 3) + 1} pages${notMeasured.length ? ' (not measured: ' + notMeasured.join(', ') + ')' : ''}`)
}
console.log(`qa-prd61-film-mute: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
