#!/usr/bin/env node
// qa-prd61-page-mute — PRD-61 stage 2: a game page that makes sound shows a sound button on EVERY screen.
// Pages: PAGES below (each: its own sound button, and how muted is read from it).
//   P1 on every screen of the page (each .scr made active in turn) at 390x844 and 844x390 a sound button is on
//      screen: the page's own or the floating copy; >= 48 px, on top, inside the viewport, covering no other control.
//   P2 a tap on the floating copy flips the page's own sound state (its own button's aria-pressed changes) and the
//      copy shows the same state; a second tap flips it back.
//   P3 while the page's own button is on screen the copy is hidden (never two).
// Usage: QA_BASE=http://127.0.0.1:8089 node tools/qa-prd61-page-mute.mjs
import puppeteer from 'puppeteer'

const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const PAGES = [
  { page: 'garasi-tempur', own: '#btn-sound,#p-sound', native: '#btn-sound' },
  { page: 'mojo-swoptops', own: '#btn-sound,#btn-sound2', native: '#btn-sound' },
  // several switches (narration, effects, music): the copy drives one master switch exposed by the page
  { page: 'stinky-dirty', own: '#btn-voice', api: '__sdSound' },
  { page: 'ejaan-inggris', own: '#btn-music,#btn-sound', api: '__ejSound' },
]
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok', m) } else { fail++; console.log('  ✗', m) } }

const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] })
try {
  for (const cfg of PAGES) for (const [w, h] of [[390, 844], [844, 390]]) {
    const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 100)))
    await p.setViewport({ width: w, height: h, isMobile: true, hasTouch: true })
    await p.goto(`${BASE}/games/${cfg.page}.html`, { waitUntil: 'load', timeout: 60000 }); await sleep(1200)
    const res = await p.evaluate(async cfg => {
      const wait = ms => new Promise(r => setTimeout(r, ms))
      const on = e => { if (!e || !e.getClientRects().length) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e)
        if (r.width < 20 || r.height < 20 || s.visibility === 'hidden' || +s.opacity < 0.1 || r.bottom <= 0 || r.right <= 0 || r.top >= innerHeight || r.left >= innerWidth) return false
        const t = document.elementFromPoint(Math.min(innerWidth - 1, r.left + r.width / 2), Math.min(innerHeight - 1, r.top + r.height / 2)); return !!t && (e.contains(t) || t.contains(e)) }
      const scrs = [...document.querySelectorAll('.scr')], rows = [], home = scrs.find(s => s.classList.contains('active'))
      let flipScreen = null
      for (const s of scrs) {
        scrs.forEach(x => x.classList.toggle('active', x === s)); await wait(700)
        const own = [...document.querySelectorAll(cfg.own)].filter(on), fl = document.getElementById('dunia-page-mute'), flOn = on(fl)
        const c = own[0] || (flOn ? fl : null), row = { scr: s.id, own: own.length, float: flOn, good: false, why: 'no sound button' }
        if (c) {
          const r = c.getBoundingClientRect()
          const hit = [...document.querySelectorAll('button,a[href],[role="button"],input,select')].find(e => e !== c && !c.contains(e) && !e.contains(c) && on(e) && (() => { const q = e.getBoundingClientRect(); return q.right > r.left && q.left < r.right && q.bottom > r.top && q.top < r.bottom })())
          row.size = Math.round(r.width) + 'x' + Math.round(r.height)
          row.why = r.width < 48 || r.height < 48 ? 'under 48 px' : r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight ? 'off screen' : hit ? 'covers ' + (hit.id || hit.className) : own.length && flOn ? 'two buttons' : ''
          row.good = !row.why
          if (flOn && !own.length && !flipScreen) flipScreen = s
        }
        rows.push(row)
      }
      // P2 on a screen that only has the copy
      let flip = null
      if (flipScreen) {
        scrs.forEach(x => x.classList.toggle('active', x === flipScreen)); await wait(700)
        const nat = cfg.api ? { getAttribute: () => String(!window[cfg.api].muted()) + '|' + (localStorage.getItem('dunia-emosi-sound') || 'unset') } : document.querySelector(cfg.native), fl = document.getElementById('dunia-page-mute'), a0 = nat.getAttribute('aria-pressed')
        fl.click(); await wait(350); const a1 = nat.getAttribute('aria-pressed'), f1 = fl.getAttribute('aria-pressed'), i1 = /stroke="#c0392b"/.test(fl.innerHTML), box = fl.querySelector('svg').getBoundingClientRect().width
        fl.click(); await wait(350); const a2 = nat.getAttribute('aria-pressed'), f2 = fl.getAttribute('aria-pressed')
        flip = { scr: flipScreen.id, a0, a1, f1, a2, f2, i1, i2: /stroke="#c0392b"/.test(fl.innerHTML), box }
      }
      scrs.forEach(x => x.classList.toggle('active', x === home))
      try { localStorage.removeItem('dunia-emosi-sound') } catch (e) {}
      return { rows, flip }
    }, cfg)
    const bad = res.rows.filter(r => !r.good)
    ok(res.rows.length >= 3 && bad.length === 0, `P1/P3 ${cfg.page} ${w}x${h}: ${res.rows.length} screens, a sound button on each (own on ${res.rows.filter(r => r.own).length}, floating copy on ${res.rows.filter(r => r.float && !r.own).length}); failing ${bad.length} ${bad.slice(0, 4).map(r => r.scr + ': ' + r.why).join(' | ')}`)
    const f = res.flip
    const same = cfg.api ? f && f.a1 === 'false|off' && f.f1 === 'true' && f.a2 === 'true|on' && f.f2 === 'false' : f && f.f1 === f.a1 && f.a2 === f.a0 && f.f2 === f.a2
    ok(!!f && f.a1 !== f.a0 && same && f.i1 === true && f.i2 === false && f.box >= 24, `P2 ${cfg.page} ${w}x${h}: ${f ? `on ${f.scr} ${cfg.api ? 'sound on|setting' : 'own button pressed'} ${f.a0} -> ${f.a1} -> ${f.a2}, copy shows ${f.f1} -> ${f.f2}, crossed icon ${f.i1} -> ${f.i2}, icon ${Math.round(f.box)} px` : 'no screen with the floating copy'}`)
    ok(errs.length === 0, `${cfg.page} ${w}x${h}: page errors ${errs.length} ${errs[0] || ''}`)
    await p.close()
  }
  // P4 selamatkan-kereta: no .scr screens and many sound paths (audio tags, TrainBGM, Web Audio). The page loads the
  // film mute engine (one gain per audio context + its media elements) and the floating button. Menu and play, both
  // sizes: the button is on screen, >= 48 px, on top, over no control and not over the HUD; a tap silences every
  // gain and every playing media element and writes the setting; a second tap restores them.
  for (const [w, h] of [[390, 844], [844, 390]]) {
    const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 100)))
    await p.setViewport({ width: w, height: h, isMobile: true, hasTouch: true })
    await p.goto(`${BASE}/games/selamatkan-kereta.html`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep(2500)
    await p.evaluate(() => localStorage.removeItem('dunia-emosi-sound'))
    const look = () => p.evaluate(() => {
      const e = document.getElementById('dunia-page-mute'); if (!e || e.hidden) return null
      const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      const hit = [...document.querySelectorAll('button,a[href],[role="button"],input,select,#hud-top,#danger-wrap,#g16-streak')].find(x => x !== e && x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden' && getComputedStyle(x).display !== 'none' && (() => { const q = x.getBoundingClientRect(), c = document.elementFromPoint(Math.min(innerWidth - 1, q.left + q.width / 2), Math.min(innerHeight - 1, q.top + q.height / 2)); if (!c || !(x.contains(c) || c.contains(x))) return false /* behind another layer */; return q.width > 10 && q.height > 10 && q.right > r.left && q.left < r.right && q.bottom > r.top && q.top < r.bottom })())
      return { w: Math.round(r.width), h: Math.round(r.height), top: !!t && e.contains(t), in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, covers: hit ? (hit.id || hit.className) : '', two: !!document.getElementById('dunia-film-mute') }
    })
    const fine = v => !!v && v.w >= 48 && v.h >= 48 && v.top && v.in && !v.covers && !v.two
    const menu = await look()
    ok(fine(menu), `P4 selamatkan-kereta ${w}x${h} menu: ${menu ? `${menu.w}x${menu.h} on top ${menu.top}, inside ${menu.in}, over "${menu.covers}", second button ${menu.two}` : 'no button'}`)
    await p.evaluate(() => { const s = document.getElementById('btn-start'); if (s) s.click() }); await sleep(4000)
    const play = await look()
    ok(fine(play), `P4 selamatkan-kereta ${w}x${h} playing: ${play ? `${play.w}x${play.h} on top ${play.top}, inside ${play.in}, over "${play.covers}"` : 'no button'}`)
    const st = () => p.evaluate(() => ({ s: window.DuniaFilmMute.state(), live: [...document.querySelectorAll('audio')].filter(a => !a.paused).map(a => a.muted), key: localStorage.getItem('dunia-emosi-sound') }))
    const s0 = await st(); await p.evaluate(() => document.getElementById('dunia-page-mute').click()); await sleep(400)
    const s1 = await st(); await p.evaluate(() => document.getElementById('dunia-page-mute').click()); await sleep(400)
    const s2 = await st()
    ok(s0.s.gains.length + s0.live.length >= 1 && s0.s.gains.every(g => g === 1) && s0.live.every(m => m === false) && s1.key === 'off' && s1.s.gains.every(g => g === 0) && s1.live.every(m => m === true) && s2.key === 'on' && s2.s.gains.every(g => g === 1) && s2.live.every(m => m === false),
      `P4 selamatkan-kereta ${w}x${h}: gains [${s0.s.gains}] -> [${s1.s.gains}] -> [${s2.s.gains}], playing audio muted [${s0.live}] -> [${s1.live}] -> [${s2.live}], setting ${s0.key} -> ${s1.key} -> ${s2.key}`)
    ok(errs.length === 0, `selamatkan-kereta ${w}x${h}: page errors ${errs.length} ${errs[0] || ''}`)
    await p.evaluate(() => localStorage.removeItem('dunia-emosi-sound')); await p.close()
  }
} finally { await b.close() }
console.log(`qa-prd61-page-mute: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
