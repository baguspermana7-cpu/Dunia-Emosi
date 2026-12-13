#!/usr/bin/env node
// PRD-66A page gate: the "Rangkai" exercise (build the English sentence from the Indonesian one) on English Adventure,
// played with real taps. Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd66a-compose-page.mjs
//   C1 per tier 1..5 at 390x844: the Indonesian prompt shows, the English answer sentence is nowhere in the page text
//      before checking, every tile is >= 48 px tall (R5: a typed box, no autocorrect, font >= 16 px)
//   C2 solved right by taps (and typing on R5) -> graded right; solved with two words swapped -> graded wrong, the
//      wrong words carry a cross, and the right sentence is shown
//   C3 R1: the first word is on the line and cannot be removed; distractors left in the tray do not block "Periksa"
//   C4 no horizontal scroll at 390x844, 844x390, 1280x800; 0 page errors; 0 failed requests
//   C5 normal lessons (sd, levels 1 and 8) finish through real taps with compose exercises inside them
// Uses the test seam ?ex=compose&tier=N of games/english/english-page.js. Screenshots: tools/qa-out/prd66a-*.png
import puppeteer from 'puppeteer'
import fs from 'node:fs'
import path from 'node:path'
const BASE = (process.env.QA_BASE || 'http://127.0.0.1:8089').replace(/\/$/, '')
const PAGE = BASE + '/games/english-adventure.html'
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const OUT = path.join(ROOT, 'tools', 'qa-out'); fs.mkdirSync(OUT, { recursive: true })
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ok ' : '  ✗ ') + m) }
const errs = [], failed = []
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-audio-output'] })

async function open (q, w, h) {
  const ctx = await b.createBrowserContext(), p = await ctx.newPage()
  // the lesson seed is the calendar day (english-page.js start(): today * 100 + runs), so which rows a lesson draws, and
  // whether one of them fits a compose sentence, changes every day. Pin the page clock so the gate is the same every day
  // (2026-12-13: C5 went red on CI and locally with no English change). QA_DAY=YYYY-MM-DD checks another day.
  const day = (process.env.QA_DAY || '2026-12-12').split('-').map(Number)
  await p.evaluateOnNewDocument((y, m, d) => {
    const Real = Date, off = new Real(y, m - 1, d, 12).getTime() - Real.now()
    class Fixed extends Real { constructor (...a) { super(...(a.length ? a : [Real.now() + off])) } static now () { return Real.now() + off } }
    globalThis.Date = Fixed
  }, day[0], day[1], day[2])
  p.on('pageerror', e => errs.push(String(e).slice(0, 140)))
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 140)) })
  p.on('requestfailed', r => { if (!/\.(mp3|m4a|ogg|wav)(\?|$)/.test(r.url()) || !/ERR_ABORTED/.test((r.failure() || {}).errorText || '')) failed.push(r.url().slice(-80) + ' ' + ((r.failure() || {}).errorText || '')) })
  p.on('response', r => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url().slice(-80)) })
  await p.setViewport({ width: w, height: h, isMobile: w < 1000, hasTouch: true })
  await p.goto(PAGE + q, { waitUntil: 'load' }); await p.waitForFunction(() => window.__english, { timeout: 15000 })
  return { p, ctx }
}
const waitCompose = p => p.waitForFunction(() => { const L = window.__english.lesson(); return L && L.q && L.q.kind === 'compose' && !L.q.done }, { timeout: 20000 })
const cur = p => p.evaluate(() => { const L = window.__english.lesson(), q = L.list[L.i], ex = q.ex
  return { i: L.i, n: L.list.length, kind: L.q.kind, done: L.q.done, en: q.row.en, id: q.row.id, answer: ex.answer, options: ex.options || null, letters: ex.letters || null,
    tiles: ex.tiles || null, tier: ex.tier, fixed: ex.fixed, typeAt: ex.typeAt, distractors: ex.distractors || [], promptId: ex.prompt && ex.prompt.id } })
// tap the first enabled bank tile that reads `word`
async function tapTile (p, word) {
  const k = await p.evaluate(w => { const e = [...document.querySelectorAll('#en-bank [data-tile]')].find(e => !e.disabled && e.textContent === w); return e ? e.dataset.tile : null }, word)
  if (k == null) return false
  await p.click(`#en-bank [data-tile="${k}"]`); return true
}
const sx = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
// the words the child places by taps, in answer order (not the pre-placed one, not the typed one)
const tapWords = c => c.answer.map((w, i) => i < c.fixed || i === c.typeAt ? null : w).filter(w => w !== null)
async function solveCompose (p, c, right) {
  let words = tapWords(c)
  if (!right) {   // swap two different words
    const i = words.findIndex((w, k) => words.slice(k + 1).some(v => v !== w)), j = words.findIndex((w, k) => k > i && w !== words[i])
    words = words.slice(); [words[i], words[j]] = [words[j], words[i]]
  }
  if (c.typeAt >= 0) await p.type('#en-rk-type', c.answer[c.typeAt])
  let tapped = 0
  for (const w of words) { if (await tapTile(p, w)) tapped++ }
  return tapped === words.length
}
const state = p => p.evaluate(() => {
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' }
  const ck = document.getElementById('en-check'), bank = [...document.querySelectorAll('#en-bank [data-tile]')]
  return { check: !ck.hidden && !ck.disabled, built: window.__english.lesson().q.built.length, bankOn: bank.filter(e => !e.disabled).length,
    fixed: [...document.querySelectorAll('#en-line .en-fixed')].map(e => e.textContent), lineBtns: document.querySelectorAll('#en-line [data-back]').length,
    small: [...document.querySelectorAll('#en-bank [data-tile], #en-line > *')].filter(vis).filter(e => e.getBoundingClientRect().height < 48).map(e => e.textContent || e.id) }
})
const fb = p => p.evaluate(() => { const f = document.getElementById('en-fb'), en = f.querySelector('.en-en')
  return { cls: f.hidden ? '' : f.className, en: en ? en.textContent.replace(/\s+/g, ' ').trim() : '', good: document.querySelectorAll('#en-line .en-rk-out.good').length,
    bad: [...document.querySelectorAll('#en-line .en-rk-out.bad')].filter(e => e.querySelector('svg') && /wavy|underline/.test(getComputedStyle(e).textDecorationLine + getComputedStyle(e).textDecorationStyle)).length,
    means: f.querySelectorAll('[data-mean]').length, next: !document.getElementById('en-next').hidden } })

try {
  // C1 + C2 + C3: one page per tier at 390x844
  for (let tier = 1; tier <= 5; tier++) {
    const { p } = await open('?ex=compose&tier=' + tier, 390, 844)
    try {
    await waitCompose(p)
    const c = await cur(p)
    const d = await p.evaluate(() => { const t = document.getElementById('en-tr'), i = document.getElementById('en-rk-type')
      return { text: document.body.innerText.replace(/\s+/g, ' ').toLowerCase(), prompt: t ? t.textContent : '', fs: t ? parseFloat(getComputedStyle(t).fontSize) : 0, kind: document.getElementById('en-kind').textContent,
        inp: i ? { ac: i.getAttribute('autocapitalize'), acr: i.getAttribute('autocorrect'), sp: i.getAttribute('spellcheck'), fs: parseFloat(getComputedStyle(i).fontSize), h: i.getBoundingClientRect().height } : null,
        imgs: [...document.querySelectorAll('#en-prompt img, #en-prompt svg')].filter(e => !e.closest('.en-teacher') && !e.closest('#en-listen')).length   /* PRD-69A: the teacher who says the sentence is the same for every sentence, so it gives no word away; PRD-75: the speaker icon of the sound hint is the same on every question too */ } })
    const sentence = c.answer.join(' ').toLowerCase(), s0 = await state(p)
    await p.screenshot({ path: path.join(OUT, `prd66a-tier${tier}-390x844.png`) })
    const inpOk = tier === 5 ? !!d.inp && d.inp.ac === 'none' && d.inp.acr === 'off' && d.inp.sp === 'false' && d.inp.fs >= 16 && d.inp.h >= 48 : !d.inp
    ok(c.tier === tier && d.prompt === c.promptId && d.prompt === c.id && d.fs >= 22 && d.fs <= 26 && d.kind === 'Susun dalam bahasa Inggris' && !d.text.includes(sentence) && !d.text.includes(c.en.toLowerCase()) && !s0.small.length && inpOk && !d.imgs && !s0.check,
      `C1 tier ${tier}: prompt "${d.prompt}" at ${d.fs}px, label "${d.kind}", answer "${c.answer.join(' ')}" in page text ${d.text.includes(sentence)}, tiles under 48px: ${s0.small.join('|') || 'none'}, typed box ${JSON.stringify(d.inp)}, pictures ${d.imgs}, Periksa on at start ${s0.check}`)
    // C3 on R1: tapping the pre-placed word changes nothing
    if (tier === 1) {
      await p.click('#en-line .en-fixed'); await sleep(50)
      const s1 = await state(p)
      ok(c.fixed === 1 && s1.fixed.length === 1 && s1.fixed[0] === c.answer[0] && s1.built === 0 && !(await p.$('#en-line .en-fixed[data-back]')),
        `C3 R1: "${s1.fixed[0]}" is on the line before any tap and stays after tapping it (${s1.fixed.length} fixed, ${s1.built} placed)`)
    }
    // C2 right
    const placed = await solveCompose(p, c, true); await sleep(40)
    const s2 = await state(p)
    if (c.distractors.length) {   // C3: distractors still in the tray, Periksa on, a further tap does not overfill the line
      const k = await p.evaluate(() => { const e = [...document.querySelectorAll('#en-bank [data-tile]')].find(e => !e.disabled); return e ? e.dataset.tile : null })
      if (k != null) await p.click(`#en-bank [data-tile="${k}"]`)
      const s3 = await state(p)
      ok(s2.check && s2.bankOn === c.distractors.length && s3.built === s2.built && s3.check, `C3 tier ${tier}: ${s2.bankOn} distractor(s) left in the tray (${c.distractors.join('|')}), Periksa on ${s2.check}; one more tap keeps ${s3.built} placed`)
    }
    await p.click('#en-check'); await sleep(80)
    const f1 = await fb(p)
    ok(placed && s2.check && / ok$/.test(f1.cls) && f1.good === c.answer.length && f1.bad === 0 && f1.next, `C2 tier ${tier} right: tiles placed ${placed}, verdict "${f1.cls}", ${f1.good}/${c.answer.length} words marked right, Lanjut shown ${f1.next}`)
    ok(await sx(p) <= 0, `C4 tier ${tier} 390x844 after the answer: horizontal overflow ${await sx(p)} px`)
    // C2 wrong on the next exercise of the same tier
    await p.click('#en-next'); await waitCompose(p)
    const c2 = await cur(p)
    const placed2 = await solveCompose(p, c2, false); await sleep(40)
    await p.click('#en-check'); await sleep(80)
    const f2 = await fb(p)
    let mean = 'no word with a known meaning'
    if (f2.means) { await p.click('#en-fb [data-mean]'); await sleep(40); mean = await p.$eval('#en-rk-mean', e => e.textContent) }
    ok(c2.i === 1 && placed2 && / no$/.test(f2.cls) && f2.bad >= 2 && f2.en === c2.en && (!f2.means || / = /.test(mean)),
      `C2 tier ${tier} wrong (two words swapped): verdict "${f2.cls}", ${f2.bad} words with a cross and an underline, right sentence shown "${f2.en}", meaning tap: "${mean}"`)
    } catch (e) { ok(false, `C1-C3 tier ${tier} at 390x844: ${String(e.message || e).slice(0, 160)}`) }
    await p.close()
  }

  // C4: three sizes, a tier with distractors and the typed tier, before and after the answer
  for (const [w, h] of [[390, 844], [844, 390], [1280, 800]]) {
    for (const tier of [3, 5]) {
      const { p } = await open('?ex=compose&tier=' + tier, w, h)
      try {
      await waitCompose(p)
      const c = await cur(p), a = await sx(p), s0 = await state(p)
      await solveCompose(p, c, false); await p.click('#en-check'); await sleep(80)
      const z = await sx(p)
      if (w !== 390) await p.screenshot({ path: path.join(OUT, `prd66a-tier${tier}-${w}x${h}.png`) })
      ok(a <= 0 && z <= 0 && !s0.small.length, `C4 tier ${tier} ${w}x${h}: horizontal overflow ${a} px before, ${z} px after the answer; tiles under 48px ${s0.small.length}`)
      } catch (e) { ok(false, `C4 tier ${tier} ${w}x${h}: ${String(e.message || e).slice(0, 160)}`) }
      await p.close()
    }
  }

  // C5: real lessons, every exercise answered right by taps, until the result screen
  async function answerRight (p) {
    const c = await cur(p)
    if (c.kind === 'cloze' || c.kind === 'reply' || c.kind === 'choose') await p.click(`[data-opt="${c.options.indexOf(c.answer)}"]:not([disabled])`)
    else if (c.kind === 'typed') { await p.type('#en-type', c.answer); await p.click('#en-check') } else if (c.kind === 'compose') { await solveCompose(p, c, true); await p.click('#en-check') } else {
      for (const t of (c.kind === 'spell' ? c.answer.split('') : c.answer)) await tapTile(p, t)
      await p.click('#en-check')
    }
    await sleep(50)
    return c
  }
  for (const level of [1, 8]) {
    const { p } = await open('', 390, 844)
    try {
    await p.click('#en-set'); await sleep(320); await p.click('[data-mode="sd"]'); await p.click('[data-diff="sedang"]'); await p.click('#en-set-done'); await sleep(120)   // PRD-69A: choices live in the settings sheet
    let res = null
    for (let run = 0; run < 3 && !(res && res.compose); run++) {
      if (run === 0) {
        if (level > 1) await p.evaluate(l => { const st = window.__english.state(); st.placed = Object.assign({}, st.placed, { sd: l - 1 }); document.getElementById('en-go').dataset.level = l }, level)
        await p.click('#en-go')
      } else await p.click('#en-done-again')
      await p.waitForFunction(() => window.__english.lesson() && !document.getElementById('scr-lesson').hidden, { timeout: 20000 })
      const kinds = {}; let bad = '', n = 0
      for (let k = 0; k < 20; k++) {
        const c = await answerRight(p), f = await fb(p)
        kinds[c.kind] = (kinds[c.kind] || 0) + 1; n++
        if (!/ ok$/.test(f.cls)) bad = bad || `q${c.i} ${c.kind} "${c.en}" -> "${f.cls}"`
        await p.click('#en-next'); await sleep(60)
        if (!(await p.$eval('#scr-done', e => e.hidden))) break
      }
      const d = await p.evaluate(() => ({ done: !document.getElementById('scr-done').hidden, h: document.getElementById('en-done-h').textContent, say: document.getElementById('en-done-say').textContent }))
      res = { compose: kinds.compose || 0, kinds, bad, n, d, run }
    }
    ok(res.d.done && !res.bad && res.compose >= 1 && new RegExp('Benar ' + res.n + ' dari ' + res.n).test(res.d.say),
      `C5 sd level ${level} (run ${res.run + 1}): ${res.n} questions, kinds ${JSON.stringify(res.kinds)}, wrong verdicts: ${res.bad || 'none'}, result "${res.d.h}" / "${res.d.say}"`)
    } catch (e) { ok(false, `C5 sd level ${level}: ${String(e.message || e).slice(0, 160)}`) }
    await p.close()
  }
  ok(errs.length === 0, `C4 page errors: ${errs.length} ${errs.slice(0, 3).join(' | ')}`)
  ok(failed.length === 0, `C4 failed requests: ${failed.length} ${failed.slice(0, 3).join(' | ')}`)
} catch (e) {
  ok(false, 'gate crashed: ' + String(e && e.stack || e).slice(0, 300))
} finally {
  await b.close()
}
console.log(`qa-prd66a-compose-page: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
