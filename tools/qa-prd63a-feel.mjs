#!/usr/bin/env node
// PRD-63 wave 63A: play feel that was left behind. Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd63a-feel.mjs
//   A1 G8: the letter tile tapped wrongly shakes (animation wrongShakeAnim); with motion reduced it does not move
//   A2 G18: every museum quiz answer, right or wrong, sends one 'answer' event (game g18)
//   A3 screen change: 90 ms after showScreen the new screen is still fading in; with motion reduced it is fully there
//   A4 the question picture of G3, G7 and G8 breathes: its transform differs between two frames 600 ms apart;
//      with motion reduced it is the same
import puppeteer from 'puppeteer'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] })

async function open (reduce) {
  const c = await b.createBrowserContext(), p = await c.newPage(), errs = []
  p.on('pageerror', e => errs.push(String(e.message).slice(0, 120)))
  await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }])
  await p.goto(BASE + '/index.html?nocine=1', { waitUntil: 'load', timeout: 60000 })
  await p.waitForFunction(() => typeof window.startGameWithLevel === 'function', { timeout: 30000 })
  await sleep(700)
  return { c, p, errs }
}
const start = (p, game, level) => p.evaluate((game, level) => {
  state.players = [{ name: 'Ana', animal: '🦁', ageTier: 'tumbuh', stars: 0 }, { name: 'Bima', animal: '🐯', ageTier: 'tumbuh', stars: 0 }]
  state.mode = 'solo'; state.currentPlayer = 0; state.currentGame = game; startGameWithLevel(level)
}, game, level)
// the transform matrix of the first element the selector finds, as text
const pose = (p, sel) => p.evaluate(sel => { const e = document.querySelector(sel); return e ? getComputedStyle(e).transform : 'MISSING' }, sel)

try {
  for (const reduce of [false, true]) {
    const tag = reduce ? 'motion reduced' : 'motion on'
    const { c, p, errs } = await open(reduce)

    // A3
    // read from the running animation itself, not from sampled frames (a slow frame would miss a 350 ms fade)
    const fade = await p.evaluate(async () => {
      showScreen('screen-welcome'); await new Promise(r => setTimeout(r, 600))
      showScreen('screen-game8')
      const el = document.getElementById('screen-game8')
      const a = el.getAnimations().find(x => x.effect.getKeyframes().some(k => k.opacity === '0'))
      const ms = a ? +a.effect.getComputedTiming().duration : 0
      // wait for the animation itself: under load a headless page draws few frames and 700 ms of wall time is not enough
      if (a) await Promise.race([a.finished.catch(() => {}), new Promise(r => setTimeout(r, 5000))])
      return { name: a ? a.animationName : 'none', ms, end: +getComputedStyle(el).opacity }
    })
    ok(fade.end === 1 && (reduce ? fade.ms < 1 : fade.ms >= 150 && fade.ms <= 400), `A3 ${tag}: the new screen fades in from opacity 0 with animation ${fade.name} over ${fade.ms} ms; at rest ${fade.end}`)

    // A1
    await start(p, 8, 'easy'); await p.waitForSelector('#g8-letters .g8-letter-btn', { timeout: 8000 }); await sleep(500)
    const wrongId = await p.evaluate(() => { const want = g8State.currentWord[g8State.userInput.length]; const e = [...document.querySelectorAll('#g8-letters .g8-letter-btn:not(.used)')].find(x => x.textContent !== want); return e ? e.id : null })
    let shake = null
    if (wrongId) {
      await p.evaluate(id => document.getElementById(id).click(), wrongId)
      await sleep(80)
      shake = await p.evaluate(id => { const e = document.getElementById(id), s = getComputedStyle(e); return { name: s.animationName, cls: e.classList.contains('wrong-shake'), moved: s.transform } }, wrongId)
    }
    ok(shake && shake.cls && shake.name === 'wrongShakeAnim' && (reduce ? (shake.moved === 'none' || shake.moved === 'matrix(1, 0, 0, 1, 0, 0)') : true),
      `A1 ${tag}: G8 wrong tile ${wrongId || 'NOT FOUND'}: class wrong-shake ${shake && shake.cls}, animation ${shake && shake.name}, transform 80 ms in ${shake && shake.moved}`)

    // A4
    const breath = {}
    // a listen round shows a button instead of the picture: go on to a picture round
    const picture = async (sel, next) => { for (let k = 0; k < 8 && !(await p.$(sel)); k++) { await p.evaluate(next); await sleep(500) } await sleep(300); const a = await pose(p, sel); await sleep(600); return [a, await pose(p, sel)] }
    breath.g8 = await picture('#g8-hint-img > span', () => { g8State.answered = false; nextG8Round() })
    await start(p, 7, 'easy'); await sleep(900)
    breath.g7 = await picture('#g7-display > img', () => nextG7Round())
    await start(p, 3, 'easy'); await sleep(900)
    await p.evaluate(() => { document.getElementById('g3-animal').style.display = '' }); await sleep(900)
    breath.g3 = [await pose(p, '#g3-animal'), (await sleep(600), await pose(p, '#g3-animal'))]
    const moving = Object.entries(breath).filter(([, v]) => v[0] !== 'MISSING' && v[0] !== v[1]).map(([k]) => k)
    ok(reduce ? moving.length === 0 : moving.length === 3, `A4 ${tag}: question picture moving between two frames 600 ms apart in ${moving.join(', ') || 'none'} (${Object.entries(breath).map(([k, v]) => k + ' ' + (v[0] === 'MISSING' ? 'MISSING' : v[0] === v[1] ? 'still' : 'moves')).join(', ')})`)

    // A2
    if (!reduce) {
      await p.evaluate(() => { window.__ans = []; DuniaBus.on('answer', e => window.__ans.push({ game: e.game, ok: e.ok, item: e.item })) })
      await p.evaluate(() => { state.currentGame = 18; showScreen('screen-game18'); initGame18(); g18StartQuiz() })
      await p.waitForSelector('#g18-q-options .g18-quiz-option', { timeout: 8000 }); await sleep(300)
      const want = []
      for (const right of [true, false]) {
        const picked = await p.evaluate(right => {
          const q = G18_QUIZ_SESSION[g18State.quizIdx], bs = [...document.querySelectorAll('#g18-q-options .g18-quiz-option')]
          const btn = bs.find(x => (parseInt(x.dataset.ansIdx) === q.correct) === right); btn.click(); return { q: q.q }
        }, right)
        want.push({ game: 'g18', ok: right, item: picked.q.slice(0, 60) })
        await sleep(250)
        await p.evaluate(() => g18NextQuestion()); await sleep(350)
      }
      await sleep(600)
      const got = await p.evaluate(() => window.__ans.filter(a => a.game === 'g18'))
      ok(JSON.stringify(got) === JSON.stringify(want), `A2 G18 quiz: 2 answers (one right, one wrong) sent ${got.length} events: ${got.map(a => (a.ok ? 'right' : 'wrong') + ' "' + a.item.slice(0, 28) + '"').join(', ')}`)
    }
    ok(errs.length === 0, `${tag}: page errors ${errs.length} ${errs[0] || ''}`)
    await c.close()
  }
} catch (e) { fail++; console.log('  ✗ gate crashed: ' + String(e).slice(0, 300)) }
await b.close()
console.log(`qa-prd63a-feel: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
