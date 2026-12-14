#!/usr/bin/env node
// PRD-70A in a real browser: the adult track in Kosakata ("Dewasa"). Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd70-adult.mjs
//   A1 the size test is offered once the word bank has loaded; it asks the meaning (PRD-70A2: 4 Indonesian options and
//      "Belum tahu"). Real taps (the right meaning on levels 1-3, "Belum tahu" after) stop it after level 5 (40 taps)
//      with "Perkiraan: 2.000 kata" and start at Kata umum 4; no made-up word and no "kata buatan" text anywhere
//   A2 "Mulai sesi hari ini" plays 20 new words from level 4 on, none seen before, and the session ends
//   A3 after it: 20 words are in the review schedule, the map says "Sesi hari ini selesai", and both survive a reload
//   A5 (owner 2026-12-14) every test word has a listen button with a clip; after a tap the right meaning turns green
//      (.right) and a wrong pick red (.wrong), the result line says Benar / Belum tepat, then the next word follows
//   A4 0 page errors, 0 speechSynthesis calls, 0 sideways scroll, every visible button of the panel and the test >= 48 px
// at 390x844 and 844x390
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--mute-audio'] })

async function answer (p) {   // the right answer to the step on screen, with taps
  const s = await p.evaluate(() => window.__kosakata.step())
  if (s.t === 'meet') { await p.click('#kv-go'); return }
  if (s.t === 'match') { for (const pr of s.pairs) for (const side of ['en', 'id']) await p.click(`.kv-pair[data-side="${side}"][data-w="${pr.w}"]`); await p.click('#kv-go'); return }
  if (s.opts) await p.evaluate(v => [...document.querySelectorAll('.kv-opt')].find(e => e.dataset.opt === v).click(), s.answer)
  else if (s.t === 'typed') await p.type('#kv-type', s.en)
  else if (s.t === 'spell') { const used = new Set(); for (const ch of s.en) { const i = s.letters.findIndex((c, k) => c === ch && !used.has(k)); used.add(i); await p.click(`.kv-tile[data-tile="${i}"]`) } }
  await p.click('#kv-go'); await sleep(60); await p.click('#kv-go')   // Periksa, then Lanjut
}
const small = p => p.evaluate(() => [...document.querySelectorAll('.kv-adult button, #kv-answer button')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 48).map(e => e.textContent.trim().slice(0, 20)))

try {
  for (const [w, h] of [[390, 844], [844, 390]]) {
    const ctx = await b.createBrowserContext(), p = await ctx.newPage(), errs = [], tag = `${w}x${h}`
    p.on('pageerror', e => errs.push(String(e.message).slice(0, 140)))
    await p.evaluateOnNewDocument(() => { window.__speak = 0; try { const S = window.speechSynthesis; if (S) S.speak = () => { window.__speak++ } } catch (e) {} })
    await p.setViewport({ width: w, height: h, isMobile: true, hasTouch: true })
    await p.goto(BASE + '/games/english-kosakata.html', { waitUntil: 'load' })
    await p.click('[data-mode="dewasa"]')
    await p.waitForSelector('#kv-place', { timeout: 30000 })
    const s0 = await small(p)

    // A1: the size test with real taps
    await p.click('#kv-place'); await p.waitForSelector('[data-place]')
    let n = 0, tooSmall = new Set(s0), shape = null, fake = 0, mute = [], marks = [], wrongDone = false
    for (;;) {
      if (!(await p.$('#kv-done[hidden]'))) break
      const it = await p.evaluate(() => { const w = document.querySelector('.kv-en').textContent, b = window.EnglishBank.lookup(w); return { w, level: b ? b.level : 0, answer: b ? b.id : null, opts: [...document.querySelectorAll('[data-place]')].map(e => e.dataset.place), text: document.getElementById('kv-lesson').innerText } })
      if (!it.answer) fake++
      if (n === 0) { (await small(p)).forEach(x => tooSmall.add(x)); shape = it }
      const say = await p.evaluate(() => { const b = document.querySelector('#kv-stage .kv-say'); return !!(b && window.EnglishAudio[b.dataset.say.toLowerCase()]) })
      if (!say) mute.push(it.w)
      // one wrong pick on level 4 (scores 0 there like "Belum tahu", so the estimate law below is unchanged)
      const wrong = !wrongDone && it.level === 4 ? it.opts.find(o => o && o !== it.answer) : null
      if (wrong) wrongDone = true
      const pick = wrong || (it.level <= 3 ? it.answer : '')
      await p.evaluate(v => [...document.querySelectorAll('[data-place]')].find(e => e.dataset.place === v).click(), pick); n++
      const m = await p.evaluate((ans, pk) => { const by = v => [...document.querySelectorAll('[data-place]')].find(e => e.dataset.place === v), fb = document.getElementById('kv-fb')
        return { right: !!(by(ans) && by(ans).classList.contains('right')), wrong: pk ? !!(by(pk) && by(pk).classList.contains('wrong')) : null, fb: fb && !fb.hidden ? fb.innerText : '' } }, it.answer, pick && pick !== it.answer ? pick : '')
      marks.push({ w: it.w, kind: pick === it.answer ? 'right' : pick ? 'wrong' : 'skip', ...m })
      await p.waitForFunction(prev => !document.getElementById('kv-done').hidden || ((document.querySelector('.kv-en') || {}).textContent !== prev), { timeout: 5000 }, it.w)
      if (n > 60) break
    }
    await p.waitForSelector('#kv-done:not([hidden])')
    const r = await p.evaluate(() => ({ h: document.getElementById('kv-done-h').textContent, next: document.getElementById('kv-next').textContent, place: window.__kosakata.adult().place, sx: document.documentElement.scrollWidth - innerWidth }))
    const body = await p.evaluate(() => document.body.innerText)
    ok(shape && shape.opts.length === 5 && shape.opts.filter(o => o).length === 4 && shape.opts.includes(shape.answer) && /Apa artinya\?/.test(shape.text) && /Belum tahu/.test(shape.text),
      `A1 ${tag}: the first item "${shape && shape.w}" asks "Apa artinya?" with ${shape && shape.opts.filter(o => o).length} meanings (${shape && shape.opts.filter(o => o).join(' / ')}) + "Belum tahu"`)
    ok(n === 40 && !fake && !/kata buatan/i.test(body + (shape ? shape.text : '')) && r.place && r.place.known === 2000 && r.place.start === 4 && /2\.000 kata/.test(r.h),
      `A1 ${tag}: ${n} taps (want 40, stopped after level 5), made-up words ${fake}; "${r.h}", start Kata umum ${r.place && r.place.start}`)

    const badMark = marks.filter(x => !x.right || (x.kind === 'wrong' && !x.wrong) || !(x.kind === 'right' ? /Benar/ : x.kind === 'wrong' ? /Belum tepat/ : /./).test(x.fb))
    ok(!mute.length && !badMark.length && marks.some(x => x.kind === 'wrong'),
      `A5 ${tag}: ${n - mute.length}/${n} test words have a listen button with a clip${mute.length ? ' (none: ' + mute.slice(0, 5).join(' ') + ')' : ''}; ${marks.length - badMark.length}/${marks.length} answers marked (right meaning green, wrong pick red, result line)${badMark.length ? ' first bad ' + JSON.stringify(badMark[0]) : ''}; a wrong pick tried ${marks.some(x => x.kind === 'wrong')}`)

    // A2: today's session
    await p.click('#kv-next'); await p.waitForFunction(() => window.__kosakata.adult().les && window.__kosakata.adult().les.daily)
    const first = await p.evaluate(() => window.__kosakata.step())
    const met = new Set()
    for (let g = 0; g < 200; g++) {
      const s = await p.evaluate(() => window.__kosakata.state())
      if (s.screen !== 'kv-lesson') break
      const st = await p.evaluate(() => window.__kosakata.step()); if (st.t === 'meet') met.add(st.en)
      await answer(p)
    }
    const words = [...met], lv = await p.evaluate(ws => ws.map(w => (window.EnglishBank.lookup(w) || {}).level || 0), words)
    const done = await p.evaluate(() => ({ screen: window.__kosakata.state().screen, h: document.getElementById('kv-done-h').textContent }))
    ok(done.screen === 'kv-done' && /Sesi hari ini selesai/.test(done.h) && words.length === 20 && lv.every(l => l >= 4), `A2 ${tag}: session met ${words.length} new words (first "${first.en}"), levels ${Math.min(...lv)}-${Math.max(...lv)}; "${done.h}"`)

    // A3: schedule, panel state, reload
    await p.click('#kv-tomap'); await sleep(300)
    const after = async () => p.evaluate(ws => ({ seen: ws.filter(w => { const s = JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => /english-kosakata-v1/.test(k)) || 'null') || 'null'); return s && s.core.words[w] && s.core.words[w].seen }).length,
      btn: (document.getElementById('kv-daily') || {}).textContent || '', dis: (document.getElementById('kv-daily') || {}).disabled, place: window.__kosakata.adult().place }), words)
    const a1 = await after()
    await p.reload({ waitUntil: 'load' }); await p.waitForSelector('#kv-daily', { timeout: 30000 })
    const a2 = await after()
    ok(a1.seen === 20 && /selesai/.test(a1.btn) && a1.dis && a2.seen === 20 && a2.dis && a2.place && a2.place.known === 2000, `A3 ${tag}: ${a1.seen} words scheduled, button "${a1.btn}" disabled ${a1.dis}; after reload ${a2.seen} scheduled, disabled ${a2.dis}, estimate ${a2.place && a2.place.known}`)

    const sp = await p.evaluate(() => window.__speak), sx = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    ok(!errs.length && sp === 0 && sx <= 0 && r.sx <= 0 && !tooSmall.size, `A4 ${tag}: page errors ${errs.length} ${errs[0] || ''}, speechSynthesis ${sp}, sideways scroll ${Math.max(sx, r.sx)}, buttons under 48 px: ${[...tooSmall].join(', ') || 'none'}`)
    await ctx.close()
  }
} finally { await b.close() }
console.log(`qa-prd70-adult: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
