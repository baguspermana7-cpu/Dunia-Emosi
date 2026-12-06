// PRD-71A gate: spoken English goes through one player (DuniaVoice) that can be muted per family member and still
// plays a clip the child taps. Owner 2026-12-06: "Pastikan suara itu bisa di trigger atau mute".
// S1 no speechSynthesis.speak call on the English pages
// S4 muted: answering lesson questions plays 0 clips; a tap on "Dengar" still plays exactly 1
// S5 mute survives a reload, is per family member, and is shared by English Adventure and Kosakata
// S6 one clip at a time; a hidden tab stops the clip
// S7 0 audio requests answered 404
// Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd71-voice.mjs
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok ' + m) } else { fail++; console.log('  ✗ ' + m) } }
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] })
const SPY = () => {
  window.__plays = []; window.__els = []; window.__speak = 0
  const P = HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play = function () { window.__plays.push(String(this.src).split('?')[0].split('/').pop()); window.__els.push(this); return P.call(this) }
  try { const S = window.speechSynthesis; if (S) { const sp = S.speak.bind(S); S.speak = u => { window.__speak++; return sp(u) } } } catch (e) {}
}
const PLAYERS = JSON.stringify([{ animal: 'qa-satu', name: 'Satu' }, { animal: 'qa-dua', name: 'Dua' }])
async function open (path, slot) {
  const ctx = await b.createBrowserContext(), p = await ctx.newPage(), errs = [], miss = []
  p.on('pageerror', e => errs.push(String(e).slice(0, 140)))
  p.on('response', r => { if (/\/audio\//.test(r.url()) && r.status() === 404) miss.push(r.url().split('/').pop()) })
  await p.evaluateOnNewDocument(SPY)
  await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
  await p.goto(BASE + path, { waitUntil: 'load' })
  await p.evaluate((pl, s) => { localStorage.setItem('dunia-players', pl); localStorage.setItem('dunia-active-slot', JSON.stringify([s, 1])) }, PLAYERS, slot)
  await p.reload({ waitUntil: 'load' }); await sleep(600)
  return { p, ctx, errs, miss }
}
const plays = p => p.evaluate(() => window.__plays.length)
const pressed = (p, id) => p.evaluate(id => document.getElementById(id).getAttribute('aria-pressed'), id)
// answer the question on screen correctly with real taps (same moves as qa-prd60-english)
async function reply (p) {
  const c = await p.evaluate(() => { const L = window.__english.lesson(), q = L.list[L.i], ex = q.ex; return { kind: L.q.kind, answer: ex.answer, options: ex.options || null, fixed: ex.fixed, typeAt: ex.typeAt } })
  if (c.options) await p.click(`[data-opt="${c.options.indexOf(c.answer)}"]:not([disabled])`)
  else if (c.kind === 'typed') { await p.type('#en-type', c.answer); await p.click('#en-check') }
  else {
    const need = c.kind === 'compose' ? c.answer.filter((w, i) => i >= c.fixed && i !== c.typeAt) : (c.kind === 'spell' ? c.answer.split('') : c.answer.slice())
    if (c.kind === 'compose' && c.typeAt >= 0) await p.type('#en-rk-type', c.answer[c.typeAt])
    for (const t of need) await p.evaluate(t => { const e = [...document.querySelectorAll('#en-bank [data-tile]')].find(e => !e.disabled && e.textContent === t); e.click() }, t)
    await p.click('#en-check')
  }
  await sleep(150)
}

try {
  // S4 + S1 + S7: muted lesson on English Adventure
  {
    const { p, ctx, errs, miss } = await open('/games/english-adventure.html', 0)
    const hasVoice = await p.evaluate(() => !!window.DuniaVoice)
    ok(hasVoice, 'S0 DuniaVoice is loaded on English Adventure')
    if ((await pressed(p, 'en-snd')) === 'true') await p.click('#en-snd')
    ok((await pressed(p, 'en-snd')) === 'false', 'S4 the top-bar switch shows muted (aria-pressed false)')
    await p.click('#en-set'); await sleep(320); await p.click('[data-mode="sd"]'); await p.click('[data-diff="sedang"]'); await p.click('#en-set-done'); await sleep(150)
    await p.click('#en-go'); await p.waitForFunction(() => window.__english.lesson(), { timeout: 20000 })
    let heard = false, asked = 0
    for (let i = 0; i < 10; i++) {
      if (!(await p.evaluate(() => { const L = window.__english.lesson(); return L && L.i < L.list.length }))) break
      await reply(p); asked++
      const before = await plays(p)
      if (!heard && await p.$('#en-hear')) {
        ok(before === 0, `S4 muted: ${asked} answered questions played ${before} clips (want 0)`)
        await p.click('#en-hear'); await sleep(300)
        ok((await plays(p)) === before + 1, `S4 muted: one tap on "Dengar" played ${(await plays(p)) - before} clip (want 1)`)
        heard = true
      }
      if (await p.$('#en-next:not([hidden])')) { await p.click('#en-next'); await sleep(200) } else break
    }
    ok(heard, `S4 a "Dengar" button was offered while muted (${asked} questions)`)
    ok((await p.evaluate(() => window.__speak)) === 0, 'S1 0 speechSynthesis.speak calls on English Adventure')
    ok(!miss.length, `S7 0 audio 404s on English Adventure${miss.length ? ': ' + miss.slice(0, 3).join(' ') : ''}`)
    ok(!errs.length, `page errors on English Adventure: ${errs.length}${errs.length ? ' ' + errs[0] : ''}`)

    // S5: survives reload; per member; shared with Kosakata
    await p.reload({ waitUntil: 'load' }); await sleep(500)
    ok((await pressed(p, 'en-snd')) === 'false', 'S5 mute survives a reload')
    await p.goto(BASE + '/games/english-kosakata.html', { waitUntil: 'load' }); await sleep(600)
    ok((await pressed(p, 'kv-snd')) === 'false', 'S5 Kosakata shows the same member as muted')
    await p.evaluate(() => localStorage.setItem('dunia-active-slot', JSON.stringify([1, 1])))
    await p.goto(BASE + '/games/english-adventure.html', { waitUntil: 'load' }); await sleep(500)
    ok((await pressed(p, 'en-snd')) === 'true', 'S5 the other family member is not muted')
    ok((await p.evaluate(() => window.__speak)) === 0, 'S1 0 speechSynthesis.speak calls on Kosakata')

    // S6: one clip at a time, hidden tab stops it
    const s6 = await p.evaluate(async () => {
      const V = window.DuniaVoice; if (!V) return { err: 'no DuniaVoice' }
      const a = Object.keys(window.EnglishAudio || {}).slice(0, 2).map(k => '../' + window.EnglishAudio[k])
      V.play(a[0]); await new Promise(r => setTimeout(r, 200)); const first = window.__els[window.__els.length - 1]
      V.play(a[1]); await new Promise(r => setTimeout(r, 200)); const second = window.__els[window.__els.length - 1]
      const firstPaused = first.paused
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
      document.dispatchEvent(new Event('visibilitychange'))
      return { firstPaused, secondPaused: second.paused, distinct: first !== second }
    })
    ok(s6.distinct && s6.firstPaused, `S6 a second clip stops the first (${JSON.stringify(s6)})`)
    ok(s6.secondPaused === true, 'S6 hiding the tab stops the playing clip')
    ok(!miss.length, `S7 0 audio 404s after Kosakata and the S6 clips${miss.length ? ': ' + miss.slice(0, 3).join(' ') : ''}`)
    await ctx.close()
  }
  // Kosakata alone: muted member, a lesson plays nothing by itself, a speaker tap plays one
  {
    const { p, ctx, errs, miss } = await open('/games/english-kosakata.html', 0)
    if ((await pressed(p, 'kv-snd')) === 'true') await p.click('#kv-snd')
    ok((await pressed(p, 'kv-snd')) === 'false', 'S4 Kosakata switch shows muted')
    await p.evaluate(() => window.__kosakata.start(1)); await sleep(900)
    const n0 = await plays(p)
    const say = await p.$('[data-say]')
    ok(!!say, 'S4 Kosakata lesson shows a speaker button while muted')
    if (say) { await say.click(); await sleep(300) }
    ok(!!say && (await plays(p)) === n0 + 1, `S4 Kosakata: a speaker tap while muted plays ${(await plays(p)) - n0} clip (want 1)`)
    ok(n0 === 0, `S4 Kosakata muted: ${n0} clips played by themselves (want 0)`)
    ok(!miss.length, `S7 0 audio 404s on Kosakata${miss.length ? ': ' + miss.slice(0, 3).join(' ') : ''}`)
    ok(!errs.length, `page errors on Kosakata: ${errs.length}${errs.length ? ' ' + errs[0] : ''}`)
    await ctx.close()
  }
} finally { await b.close() }
console.log(`qa-prd71-voice: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
