#!/usr/bin/env node
// PRD-63 63C in a real browser: the grade-1 questions (syllable, sentence, feeling, shape, money, measurement)
// reach the Kereta question card with every picture loaded and the card inside the screen.
// v66.0i: and drawn with material (inset picture well, clay shapes, struck coins, lone picture >= 80 px, eased choices).
// Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd63c-kelas1.mjs [shots dir]
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const SHOTS = process.argv[2] || ''
const WANT = ['suku-kata', 'kalimat', 'emosi', 'shape', 'uang', 'ukur']
const fam = k => WANT.find(w => String(k || '').startsWith(w)) || null
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] })
try {
  for (const [w, h] of [[390, 844], [1000, 657]]) {
    const c = await b.createBrowserContext(), p = await c.newPage(), errs = []
    p.on('pageerror', e => errs.push(String(e.message).slice(0, 140)))
    await p.setViewport({ width: w, height: h })
    await p.goto(BASE + '/games/kereta-maze.html', { waitUntil: 'load' })
    await p.waitForFunction(() => window.KeretaQuiz && window.SoalEngine, { timeout: 15000 })
    const seen = {}, bad = []
    // 1500 draws, not 400: CI run 19f4b990 drew 400 cards at 1000x657 without one "kalimat" (rare family); the loop stops as soon as all are seen
    for (let i = 0; i < 1500 && Object.keys(seen).length < WANT.length; i++) {
      const place = ['sinyal', 'loket', 'muat'][i % 3]
      const kind = await p.evaluate(pl => { document.querySelectorAll('.kq-overlay').forEach(e => e.remove()); window.KeretaQuiz.ask(pl, document.body, () => {}); const q = window.KeretaQuiz.current(); return q && q.kind }, place)
      const f = fam(kind); if (!f || seen[f]) continue
      await p.waitForFunction(() => [...document.querySelectorAll('.kq-overlay img')].every(i => i.complete), { timeout: 6000 }).catch(() => {})
      const m = await p.evaluate(() => { const o = document.querySelector('.kq-card'), r = o.getBoundingClientRect(), imgs = [...o.querySelectorAll('img')]
        return { imgs: imgs.length, svg: o.querySelectorAll('svg').length, broken: imgs.filter(i => !i.naturalWidth).map(i => i.getAttribute('src').slice(-40)), top: Math.round(r.top), bottom: Math.round(r.bottom), right: Math.round(r.right), vh: innerHeight, vw: innerWidth,
          choices: o.querySelectorAll('.kq-choice').length, small: [...o.querySelectorAll('.kq-choice')].filter(e => e.getBoundingClientRect().height < 47.5).length, emoji: /\p{Extended_Pictographic}/u.test(o.innerText), text: o.querySelector('.kq-prompt').textContent.slice(0, 50) } })
      seen[f] = m
      // v66.0i material: the picture sits in an inset well, a shape is lit clay (gradient fill), a coin is struck metal,
      // a lone picture is at least 80 px, and every choice animates its press and its right/wrong state
      const look = await p.evaluate(() => { const o = document.querySelector('.kq-card'), pic = o.querySelector('.kq-pic'), sh = o.querySelector('.kq-shape .kq-body > *'),
        coin = o.querySelector('.kq-coins'), lone = o.querySelector('.kq-pic > .kq-s:only-child'), chs = [...o.querySelectorAll('.kq-choice')]
        return { well: !pic || /inset/.test(getComputedStyle(pic).boxShadow), clay: !sh || /url\(/.test(getComputedStyle(sh).fill), metal: !coin || coin.querySelectorAll('radialGradient').length > 0,
          lone: !lone || lone.getBoundingClientRect().width >= 80, eased: chs.every(c => /transform/.test(getComputedStyle(c).transitionProperty) && parseFloat(getComputedStyle(c).transitionDuration) > 0),
          layer: chs.every(c => getComputedStyle(c, '::before').content !== 'none') } })
      const flat = Object.keys(look).filter(k => !look[k]); if (flat.length) bad.push(f + ' flat: ' + flat.join(','))
      if (m.broken.length || m.imgs + m.svg === 0 || m.top < 0 || m.bottom > m.vh + 1 || m.right > m.vw + 1 || m.choices < 2 || m.small || m.emoji) bad.push(f + ' ' + JSON.stringify(m).slice(0, 200))
      if (SHOTS) await p.screenshot({ path: `${SHOTS}/k1-${f}-${w}x${h}.png` })
      // answer it right: the card must close
      await p.evaluate(() => { const q = window.KeretaQuiz.current(); [...document.querySelectorAll('.kq-choice')].find(e => q.choices[+e.dataset.i] === q.answer).click() })
      await p.waitForFunction(() => !document.querySelector('.kq-overlay'), { timeout: 4000 }).catch(() => bad.push(f + ' card did not close after the right answer'))
    }
    const missing = WANT.filter(k => !seen[k])
    ok(missing.length === 0 && bad.length === 0 && errs.length === 0, `C ${w}x${h}: families shown ${Object.keys(seen).join(', ')}; missing ${missing.join(', ') || 'none'}; pictures ${Object.entries(seen).map(([k, v]) => k + ' ' + (v.imgs + v.svg)).join(', ')}; defects ${bad.length} ${bad[0] || ''}; page errors ${errs.length} ${errs[0] || ''}`)
    await c.close()
  }
} catch (e) { fail++; console.log('  ✗ gate crashed: ' + String(e.stack || e).slice(0, 300)) }
await b.close()
console.log(`qa-prd63c-kelas1: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
