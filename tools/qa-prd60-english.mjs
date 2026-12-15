// PRD-60B gate: English Adventure played with real taps. Three modes, three help levels, three screen sizes.
// Run: QA_BASE=http://127.0.0.1:<port> node tools/qa-prd60-english.mjs
import puppeteer from 'puppeteer'
const BASE = process.env.QA_BASE || 'http://127.0.0.1:8089'
const URL = BASE + '/games/english-adventure.html'
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok ' + m) } else { fail++; console.log('  ✗ ' + m) } }
const b = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] })

// The lesson draw follows the calendar day (english-engine dayNumber), so an unpinned run met different words each day:
// 2026-12-11 drew the plural "erasers" and fewer drawable sentences, and CI went red on unchanged code. Every page runs on
// a fixed day (time still flows); 60D picks the day that draws a plural word on purpose.
const DAY = Date.parse(process.env.QA_DAY || '2026-12-10T10:00:00+07:00'), PLURAL_DAY = Date.parse('2026-12-11T10:00:00+07:00')
async function open (w, h, day = DAY) {
  const ctx = await b.createBrowserContext(), p = await ctx.newPage(), errs = []
  await p.evaluateOnNewDocument(t => { const R = Date, off = t - R.now(); class D extends R { constructor (...a) { if (a.length) super(...a); else super(R.now() + off) } static now () { return R.now() + off } } window.Date = D }, day)
  p.on('pageerror', e => errs.push(String(e).slice(0, 120)))
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 120)) })
  await p.setViewport({ width: w, height: h, isMobile: true, hasTouch: true })
  await p.goto(URL, { waitUntil: 'load' }); await p.waitForFunction(() => window.__english, { timeout: 15000 })
  return { p, errs, ctx }
}
// what the reader can see and tap right now
const look = p => p.evaluate(() => {
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 }
  const btn = [...document.querySelectorAll('main button, main input, header button')].filter(vis)
  return { sw: document.documentElement.scrollWidth, small: btn.filter(e => e.getBoundingClientRect().height < 44).map(e => (e.id || e.textContent).slice(0, 20)),
    emoji: /\p{Extended_Pictographic}/u.test(document.body.innerText), screen: [...document.querySelectorAll('main > section')].filter(s => !s.hidden).map(s => s.id).join(',') }
})
// PRD-69A: who learns and the help level are chosen in the settings sheet (gear in the top bar), then the sheet is shut
const setIn = async (p, ...sels) => { await p.click('#en-set'); await sleep(320); for (const s of sels) await p.click(s); await p.click('#en-set-done'); await sleep(120) }
const pick = (p, mode, diff) => setIn(p, `[data-mode="${mode}"]`, `[data-diff="${diff}"]`)
const cur = p => p.evaluate(() => { const L = window.__english.lesson(); if (!L) return null; const q = L.list[L.i], ex = q.ex
  return { i: L.i, n: L.list.length, kind: L.q.kind, answer: ex.answer, options: ex.options || null, tiles: ex.letters || ex.tiles || null, sid: q.row.sid, en: q.row.en, id: q.row.id, kw: q.row.kw, help: L.helpLeft } })
// answer the question on screen with taps; right = false gives a wrong answer
async function reply (p, right) {
  const c = await cur(p)
  if (c.kind === 'cloze' || c.kind === 'reply' || c.kind === 'choose') {
    const want = right ? c.options.indexOf(c.answer) : c.options.findIndex(o => o !== c.answer)
    await p.click(`[data-opt="${want}"]:not([disabled])`)
  } else if (c.kind === 'typed') {
    await p.type('#en-type', right ? c.answer : 'zzqx'); await p.click('#en-check')
  } else if (c.kind === 'compose') {   // PRD-66A: the pre-placed word is on the line already, the R5 word is typed
    const ex = await p.evaluate(() => { const L = window.__english.lesson(), e = L.list[L.i].ex; return { fixed: e.fixed, typeAt: e.typeAt } })
    const need = c.answer.filter((w, i) => i >= ex.fixed && i !== ex.typeAt)
    const order = right ? need : need.slice().reverse()
    if (!right && order.join('|') === need.join('|') && order.length > 1) [order[0], order[1]] = [order[1], order[0]]
    if (ex.typeAt >= 0) await p.type('#en-rk-type', c.answer[ex.typeAt])
    for (const t of order) await p.evaluate(t => { const e = [...document.querySelectorAll('#en-bank [data-tile]')].find(e => !e.disabled && e.textContent === t); e.click() }, t)
    await p.click('#en-check')
  } else {
    const need = c.kind === 'spell' ? c.answer.split('') : c.answer.slice()
    const order = right ? need : need.slice().reverse()
    if (!right && order.join('|') === need.join('|')) order.pop()
    for (const t of order) await p.evaluate(t => { const e = [...document.querySelectorAll('#en-bank [data-tile]')].find(e => !e.disabled && e.textContent === t); e.click() }, t)
    await p.click('#en-check')
  }
  await sleep(60)
  return c
}
const fb = p => p.evaluate(() => { const f = document.getElementById('en-fb'), n = document.getElementById('en-next'), r = n.getBoundingClientRect()
  return { cls: f.hidden ? '' : f.className, text: f.hidden ? '' : f.innerText, next: !n.hidden, nextOn: r.top >= 0 && r.bottom <= innerHeight } })

try {
  // L1: the start page at three sizes
  for (const [w, h] of [[390, 844], [844, 390], [800, 1280]]) {
    const { p, errs } = await open(w, h)
    const v = await look(p)
    const s = await p.evaluate(() => ({ modes: document.querySelectorAll('[data-mode]').length, diffs: document.querySelectorAll('[data-diff]').length, go: document.getElementById('en-go').textContent, st: window.__english.state() }))
    ok(v.screen === 'scr-mode' && s.modes === 3 && s.diffs === 3 && /level 1, Salam/.test(s.go) && v.sw <= w && !v.small.length && !v.emoji && errs.length === 0,
      `L1 ${w}x${h}: start page with ${s.modes} modes, ${s.diffs} help levels, "${s.go}", page width ${v.sw}, targets under 44 px: ${v.small.join('|') || 'none'}, emoji ${v.emoji}, errors ${errs.length} ${errs[0] || ''}`)
    await p.click('#en-map'); await sleep(100)
    const m = await p.evaluate(() => ({ n: document.querySelectorAll('.en-lv').length, open: document.querySelectorAll('.en-lv:not([disabled])').length }))
    const v2 = await look(p)
    ok(m.n === 30 && m.open === 1 && v2.sw <= w && !v2.small.length, `L1 ${w}x${h}: level map has ${m.n} levels, ${m.open} open on a new save, page width ${v2.sw}, small targets ${v2.small.length}`)
    await p.close()
  }

  // L2: a whole level answered right in each mode: every exercise kind is solvable by taps, 3 stars, level 2 opens, it survives a reload
  const kinds = {}
  for (const [mode, diff, w, h] of [['kecil', 'mudah', 390, 844], ['sd', 'sedang', 844, 390], ['dewasa', 'sulit', 390, 844], ['sd', 'sulit', 800, 1280]]) {
    const { p, errs } = await open(w, h)
    await pick(p, mode, diff); await p.click('#en-go'); await p.waitForFunction(() => window.__english.lesson(), { timeout: 20000 })
    const first = await cur(p)
    let bad = '', n = 0, wide = 0, small = [], hiddenNext = 0
    for (let k = 0; k < 14; k++) {
      const c = await reply(p, true), f = await fb(p), v = await look(p)
      kinds[c.kind] = (kinds[c.kind] || 0) + 1; n++
      if (!/ ok$/.test(f.cls) || !f.text.includes(c.en.slice(0, 12)) || !f.text.includes(c.id.slice(0, 10))) bad = bad || `q${c.i} ${c.kind} "${c.en}" -> ${f.cls} "${f.text.slice(0, 60)}"`
      if (c.kind === 'order' || c.kind === 'spell') {   // the answer the child built stays on screen beside the verdict
        const kept = await p.evaluate(() => [...document.querySelectorAll('#en-line button, #en-line .en-slot')].filter(e => getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().height > 0).length)
        if (kept !== c.answer.length) bad = bad || `q${c.i} ${c.kind}: ${kept} of ${c.answer.length} built tiles still visible after the answer`
      }
      if (v.sw > w) wide++
      if (v.small.length) small = v.small
      if (!f.next || !f.nextOn) hiddenNext++
      await p.click('#en-next'); await sleep(60)
      if ((await look(p)).screen !== 'scr-lesson') break
    }
    const d = await p.evaluate(m => { const st = window.__english.state(); return { screen: [...document.querySelectorAll('main > section')].filter(s => !s.hidden)[0].id, stars: document.getElementById('en-stars').getAttribute('aria-label'), saved: (st.levels[m + ':1'] || {}).stars, items: Object.keys(st.items).length, nextBtn: !document.getElementById('en-done-next').hidden } }, mode)
    const size = { mudah: 8, sedang: 10, sulit: 12 }[diff]
    // L2b (PRD-63 B6): the first finished level puts one badge in the child's collection book and the result says so
    await p.waitForFunction(() => window.RewardBook && window.RewardBook.list().some(e => e.src === 'english'), { timeout: 5000 }).catch(() => {})   // the book module is loaded on the first event
    const rb = await p.evaluate(() => ({ book: (window.RewardBook ? window.RewardBook.list() : []).filter(e => e.src === 'english').map(e => e.id + '|' + e.title), say: document.getElementById('en-done-say').textContent }))
    ok(rb.book.length === 1 && /^english_/.test(rb.book[0]) && /Lencana baru/.test(rb.say), `L2b ${mode}/${diff} ${w}x${h}: English badges in the book ${rb.book.length} (${rb.book[0] || 'none'}); result text "${rb.say.slice(-60)}"`)
    ok(!bad && n === first.n && n === size && d.screen === 'scr-done' && d.stars === '3 dari 3 bintang' && d.saved === 3 && d.items === n && d.nextBtn && !wide && !small.length && !hiddenNext && errs.length === 0,
      `L2 ${mode}/${diff} ${w}x${h}: ${n} of ${size} questions answered right by taps${bad ? ' (FIRST BAD: ' + bad + ')' : ''}, result "${d.stars}", saved stars ${d.saved}, ${d.items} sentences scheduled, "next level" offered ${d.nextBtn}; too wide ${wide}, small targets ${small.join('|') || 'none'}, "Lanjut" off screen ${hiddenNext}, errors ${errs.length} ${errs[0] || ''}`)
    await p.reload({ waitUntil: 'load' }); await p.waitForFunction(() => window.__english, { timeout: 15000 })
    const r = await p.evaluate(() => ({ go: document.getElementById('en-go').textContent, mode: document.querySelector('[data-mode][aria-pressed="true"]').dataset.mode, diff: document.querySelector('[data-diff][aria-pressed="true"]').dataset.diff }))
    ok(/level 2,/.test(r.go) && r.mode === mode && r.diff === diff, `L2 ${mode}/${diff}: after a reload the page offers "${r.go}", mode ${r.mode}, help level ${r.diff}`)
    await p.close()
  }
  ok(['cloze', 'typed', 'spell', 'order', 'reply'].every(k => kinds[k] > 0), `L2 every exercise kind was played: ${JSON.stringify(kinds)}`)

  // L3: wrong answers. A grown-up sees the right sentence at once; a small child gets one more try with the wrong choice taken away
  {
    const { p, errs } = await open(390, 844)
    await pick(p, 'sd', 'sedang'); await p.click('#en-go'); await p.waitForFunction(() => window.__english.lesson(), { timeout: 20000 })
    const c = await reply(p, false), f = await fb(p)
    const it = await p.evaluate(sid => window.__english.state().items[sid], c.sid)
    ok(/ no$/.test(f.cls) && f.text.includes(c.en.slice(0, 12)) && f.next && it && it.box === 1 && it.wrong === 1, `L3 sd wrong answer (${c.kind}): panel "${f.text.slice(0, 50).replace(/\n/g, ' / ')}", shows the right sentence, saved box ${it && it.box}, wrong ${it && it.wrong}`)
    await p.click('#en-next'); await sleep(60)
    for (let k = 0; k < 14 && (await look(p)).screen === 'scr-lesson'; k++) { await reply(p, true); await p.click('#en-next'); await sleep(60) }
    const d = await p.evaluate(() => ({ stars: document.getElementById('en-stars').getAttribute('aria-label'), say: document.getElementById('en-done-say').textContent }))
    ok(d.stars === '2 dari 3 bintang' && /Benar 9 dari 10/.test(d.say) && errs.length === 0, `L3 one wrong of ten: "${d.stars}", "${d.say}", errors ${errs.length}`)
    await p.close()
  }
  {
    const { p, errs } = await open(390, 844)
    await pick(p, 'kecil', 'mudah'); await p.click('#en-go'); await p.waitForFunction(() => window.__english.lesson(), { timeout: 20000 })
    for (let k = 0; k < 8; k++) { const c = await cur(p); if (c.kind === 'cloze' || c.kind === 'reply' || c.kind === 'choose') break; await reply(p, true); await p.click('#en-next'); await sleep(60) }
    const c = await reply(p, false), f1 = await fb(p)
    const off = await p.evaluate(() => document.querySelectorAll('[data-opt][disabled]').length)
    await reply(p, true); const f2 = await fb(p)
    const it = await p.evaluate(sid => window.__english.state().items[sid], c.sid)
    ok(/ no$/.test(f1.cls) && !f1.next && off === 1 && / ok$/.test(f2.cls) && f2.next && it.box === 1 && it.right === 1 && it.wrong === 0, `L3 small child: first wrong tap says "${f1.text.replace(/\n/g, ' / ')}" and removes ${off} choice, no "Lanjut" yet (${!f1.next}); the second tap is right (${f2.cls.split(' ').pop()}), saved as helped: box ${it.box}, due tomorrow`)
    ok(errs.length === 0, `L3: page errors ${errs.length} ${errs[0] || ''}`)
    await p.close()
  }

  // 60D: a small child is asked "which word is this picture" only for a key word that has a picture file
  {
    const { p, errs } = await open(390, 844, PLURAL_DAY)
    // level 4 (food) is the first level whose key words mostly have a picture; a placement of 3 opens it
    await pick(p, 'kecil', 'mudah'); await p.evaluate(() => { const st = window.__english.state(); st.placed = Object.assign({}, st.placed, { kecil: 3 }); document.getElementById('en-go').dataset.level = 4 }); await p.click('#en-go'); await p.waitForFunction(() => window.__english.lesson(), { timeout: 20000 })
    const kinds = await p.evaluate(() => window.__english.lesson().list.map(q => ({ t: q.ex.type, pic: !!(window.EnglishPics || {})[q.row.kw] })))
    const nPics = await p.evaluate(() => Object.keys(window.EnglishPics || {}).length)
    let seen = null
    for (let k = 0; k < 12 && !seen; k++) { const c = await cur(p); if (c.kind === 'choose') { seen = c; break } if (c.i >= c.n - 1) break; await reply(p, true); await p.click('#en-next'); await sleep(80) }
    await sleep(500)
    const img = seen ? await p.evaluate(() => { const i = document.querySelector('#en-prompt img'); if (!i) return null; const r = i.getBoundingClientRect(); return { ok: i.complete && i.naturalWidth > 0, alt: i.getAttribute('alt'), src: i.getAttribute('src').split('?')[0], w: Math.round(r.width), h: Math.round(r.height), inView: r.bottom <= innerHeight && r.top >= 0, text: document.getElementById('en-prompt').textContent, opts: [...document.querySelectorAll('[data-opt]')].map(e => Math.round(e.getBoundingClientRect().bottom)) } }) : null
    ok(nPics >= 116 && kinds.some(k => k.t === 'choose') && kinds.every(k => k.t !== 'choose' || k.pic), `60D pictures for ${nPics} key words; lesson types ${kinds.map(k => k.t).join(',')}; a choose question without a picture: ${kinds.filter(k => k.t === 'choose' && !k.pic).length}`)
    ok(seen && img && img.ok && img.alt === '' && /\.webp$/.test(img.src) && img.w >= 120 && img.inView && !new RegExp('\\b' + seen.answer + '\\b', 'i').test(img.text) && img.opts.every(b => b <= 844), `60D choose "${seen && seen.answer}": picture ${img ? img.src + ' loaded ' + img.ok + ', ' + img.w + 'x' + img.h + ', alt "' + img.alt + '", in view ' + img.inView + ', prompt text "' + img.text.trim().slice(0, 40) + '", lowest choice at ' + Math.max(...img.opts) : 'missing'}`)
    if (seen) { await reply(p, false); const f1 = await fb(p); await reply(p, true); const f2 = await fb(p); ok(/ no$/.test(f1.cls) && / ok$/.test(f2.cls) && f2.text.includes(seen.en) && errs.length === 0, `60D choose answers: wrong "${f1.cls.split(' ').pop()}", right "${f2.cls.split(' ').pop()}", the sentence is shown after (${f2.text.includes(seen.en)}); errors ${errs.length} ${errs[0] || ''}`) } else ok(false, '60D choose answers: no choose question met')
    await p.close()
  }

  // 60D-P (2026-12-11): the three pictures of a plural word fill a tall panel (each >= 120 px, the old row of 83 px
  // thumbnails left most of it empty) and stay inside a short landscape panel (they spilled over the text at 844x390)
  for (const [w, h] of [[390, 844], [844, 390], [740, 360]]) {
    const { p, errs } = await open(w, h, PLURAL_DAY)
    await pick(p, 'kecil', 'mudah'); await p.evaluate(() => { const st = window.__english.state(); st.placed = Object.assign({}, st.placed, { kecil: 3 }); document.getElementById('en-go').dataset.level = 4 }); await p.click('#en-go'); await p.waitForFunction(() => window.__english.lesson(), { timeout: 20000 })
    let seen = null
    for (let k = 0; k < 12 && !seen; k++) { const c = await cur(p); if (c.kind === 'choose') { seen = c; break } if (c.i >= c.n - 1) break; await reply(p, true); await p.click('#en-next'); await sleep(80) }
    await sleep(500)
    const r = await p.evaluate(() => {
      const art = document.querySelector('#en-prompt .en-art'), tr = document.getElementById('en-tr'), pics = [...document.querySelectorAll('#en-prompt .en-pics-n .en-pic')]
      if (!art || !pics.length) return null
      const a = art.getBoundingClientRect(), t = tr && tr.getBoundingClientRect()
      const box = pics.map(i => i.getBoundingClientRect())
      return { n: pics.length, min: Math.round(Math.min(...box.map(b => b.width))), inside: box.every(b => b.left >= a.left - .5 && b.right <= a.right + .5 && b.top >= a.top - .5 && b.bottom <= a.bottom + .5),
        overText: !!t && box.some(b => b.right > t.left + .5 && b.left < t.right - .5 && b.bottom > t.top + .5 && b.top < t.bottom - .5) }
    })
    const want = h >= 560 ? 120 : 56
    ok(seen && r && r.n === 3 && r.min >= want && r.inside && !r.overText && errs.length === 0, `60D-P ${w}x${h} plural "${seen && seen.answer}": ${r ? r.n + ' pictures, smallest ' + r.min + ' px (want >= ' + want + '), inside the picture panel ' + r.inside + ', over the text ' + r.overText : 'no plural picture'}; errors ${errs.length}`)
    await p.close()
  }

  // 60D stage 2a: a plural key word ("apples") shows its picture three times, a singular one once
  {
    const { p, errs } = await open(390, 844)
    const m = await p.evaluate(() => { const P = window.EnglishPics || {}; const pl = Object.keys(P).filter(k => P[k][2] === 3); return { n: Object.keys(P).length, pl: pl.length, apples: P.apples || null, apple: P.apple || null, verbs: ['drinks', 'eats', 'needs', 'helps'].filter(k => P[k]) } })
    await pick(p, 'kecil', 'mudah'); await p.evaluate(() => { const st = window.__english.state(); st.placed = Object.assign({}, st.placed, { kecil: 15 }); document.getElementById('en-go').dataset.level = 16 }); await p.click('#en-go'); await p.waitForFunction(() => window.__english.lesson(), { timeout: 20000 })
    let seen = null, shot = null
    for (let lesson = 0; lesson < 10 && !shot; lesson++) {
      for (let k = 0; k < 12; k++) { const c = await cur(p); const three = await p.evaluate(a => ((window.EnglishPics || {})[a] || [])[2] === 3, c.answer)
        if (c.kind === 'choose' && three) { await sleep(500); seen = c; shot = await p.evaluate(() => { const im = [...document.querySelectorAll('#en-prompt img')]; return { n: im.length, ok: im.every(i => i.complete && i.naturalWidth > 0), w: im.map(i => Math.round(i.getBoundingClientRect().width)), right: Math.max(...im.map(i => i.getBoundingClientRect().right)), tr: document.getElementById('en-tr').textContent } }); break }
        await reply(p, true); await p.click('#en-next'); await sleep(60); if (c.i >= c.n - 1) break }
      if (!shot) { await p.waitForSelector('#en-done-again', { visible: true, timeout: 8000 }); await p.click('#en-done-again'); await sleep(300) }
    }
    ok(m.n >= 150 && m.pl >= 40 && m.apples && m.apple && m.apples[0] === m.apple[0] && m.verbs.length === 0, `60D plurals: ${m.n} key words with a picture, ${m.pl} of them plural; "apples" uses the picture of "apple" (${!!(m.apples && m.apple && m.apples[0] === m.apple[0])}); verbs given a plural picture: ${m.verbs.join(',') || 'none'}`)
    ok(seen && shot && shot.n === 3 && shot.ok && shot.w.every(w => w >= 72) && shot.right <= 390 && /^banyak /.test(shot.tr) && errs.length === 0, `60D plural question "${seen && seen.answer}": ${shot ? shot.n + ' pictures, loaded ' + shot.ok + ', widths ' + shot.w.join('/') + ', right edge ' + Math.round(shot.right) + ', help "' + shot.tr + '"' : 'not met in 10 lessons'}; errors ${errs.length} ${errs[0] || ''}`)
    await p.close()
  }

  // 60D stage 2b: new pictures (Fluent Emoji, MIT) and words that share a G27 picture; every listed file answers 200
  {
    const { p, errs } = await open(390, 844)
    const m = await p.evaluate(async () => { const P = window.EnglishPics || {}, keys = Object.keys(P), paths = [...new Set(keys.map(k => P[k][0]))]
      const bad = []; for (const u of paths) { const r = await fetch('../' + u, { method: 'HEAD' }).catch(() => null); if (!r || r.status !== 200) bad.push(u) }
      return { n: keys.length, files: paths.length, bad, own: keys.filter(k => /^assets\/english\/pics\//.test(P[k][0]) && !P[k][2]).length, happy: P.happy || null, tv: P.tv || null, tele: P.television || null, teeth: P.teeth || null, out: ['foggy', 'station', 'tram', 'phone', 'nurse', 'birthday', 'stop', 'windy', 'hot', 'park'].filter(k => P[k] && (k !== 'tram' || /^assets\/english\/pics\//.test(P[k][0])))   /* tram: the Fluent picture read as a train; the owner-sheet tram (assets/db/vehicles/052, pantograph) is fine */ } })
    // own >= 28 (was 43): 13 words now use the same Fluent artwork through the Spelling Adventure copy (PRD-66C S1, 2026-12-06), and 7 more words gained a picture
    ok(m.n >= 240 && m.own >= 28 && m.bad.length === 0 && m.happy && /assets\/english\/pics\/happy\.webp$/.test(m.happy[0]) && m.tv && /television\.webp$/.test(m.tv[0]) && m.teeth && m.teeth[2] === 3 && m.out.length === 0 && errs.length === 0,
      `60D new pictures: ${m.n} key words, ${m.own} with a new picture, ${m.files} files of which ${m.bad.length} do not answer 200 ${m.bad[0] || ''}; "tv" shares the television picture (${m.tv && m.tv[0]}); "teeth" drawn ${m.teeth && m.teeth[2]} times; rejected words present: ${m.out.join(',') || 'none'}; errors ${errs.length}`)
    await p.close()
  }

  // 60E placement test: 12 questions, two per level (3, 6, 9, 12, 15, 18); the first level not fully right ends it
  {
    const { p, errs } = await open(390, 844)
    const btn = async mode => { await setIn(p, `[data-mode="${mode}"]`); return p.evaluate(() => { const e = document.getElementById('en-place'); return e && !e.hidden && e.getClientRects().length ? Math.round(e.getBoundingClientRect().height) : 0 }) }
    const hK = await btn('kecil'), hS = await btn('sd'), hD = await btn('dewasa')
    ok(hK === 0 && hS >= 48 && hD >= 48, `P1 placement button: small child ${hK ? 'shown' : 'hidden'}, school child ${hS} px, adult ${hD} px`)
    const run = async wrongFrom => { // answers right until question number wrongFrom (1-based), then wrong
      await p.click('#en-place'); await p.waitForFunction(() => window.__english.lesson() && window.__english.lesson().placement, { timeout: 20000 })
      const items0 = await p.evaluate(() => Object.keys(window.__english.state().items).length)
      let asked = 0, levels = [], help = false, kinds = new Set()
      for (let k = 0; k < 14; k++) {
        const c = await cur(p); if (!c) break
        const lv = await p.evaluate(() => { const L = window.__english.lesson(); return L.list[L.i].row.level }); levels.push(lv); kinds.add(c.kind)
        help = help || await p.evaluate(() => !document.getElementById('en-help').hidden)
        asked++; await reply(p, asked < wrongFrom); await sleep(60)
        await p.click('#en-next'); await sleep(120)
        if (await p.evaluate(() => !document.getElementById('scr-done').hidden)) break
      }
      const d = await p.evaluate(() => { const st = window.__english.state(), n = document.getElementById('en-done-next'); return { h: document.getElementById('en-done-h').textContent, say: document.getElementById('en-done-say').textContent, placed: (st.placed || {}).dewasa || 0, go: n.hidden ? '' : n.textContent, lvl: +n.dataset.level, again: !document.getElementById('en-done-again').hidden, stars: !document.getElementById('en-stars').hidden, items: Object.keys(st.items).length } })
      return { asked, levels, help, kinds: [...kinds], items0, d }
    }
    const a = await run(7)   // six right (levels 3, 6, 9), the seventh wrong
    ok(a.asked === 8 && a.levels.join() === '3,3,6,6,9,9,12,12' && !a.help && a.kinds.join() === 'cloze' && a.d.placed === 9 && a.d.lvl === 10 && /level 10/i.test(a.d.say + a.d.go) && !a.d.again && !a.d.stars && a.d.items === a.items0,
      `P2 six right then wrong: ${a.asked} questions at levels ${a.levels.join(',')}, kinds ${a.kinds.join(',')}, help offered ${a.help}; result "${a.d.h}" / "${a.d.say}" / button "${a.d.go}"; saved placement ${a.d.placed}; repeat-box entries ${a.items0} -> ${a.d.items}`)
    await p.click('#en-done-next'); await p.waitForFunction(() => { const L = window.__english.lesson(); return L && !L.placement && L.level === 10 }, { timeout: 20000 }).catch(() => {})
    const lv = await p.evaluate(() => { const L = window.__english.lesson(); return L ? L.level : 0 })
    await p.click('#en-back'); await sleep(200)
    const b = await run(1)   // the first answer wrong: stops after level 3, and an earlier placement is not lowered
    ok(lv === 10 && b.asked === 2 && b.d.placed === 9 && b.d.lvl === 10 && /sebelumnya/.test(b.d.say) && !/dari awal/.test(b.d.say) && errs.length === 0, `P3 the result button starts level ${lv}; a second test with the first answer wrong stops after ${b.asked} questions and keeps placement ${b.d.placed}; "${b.d.say}"; errors ${errs.length} ${errs[0] || ''}`)
    await p.close()
  }

  // 60C stage 1: the key word is spoken after an answer; one sound button on every screen
  for (const [w, h] of [[390, 844], [844, 390]]) {
    const { p, errs } = await open(w, h)
    const spy = () => p.evaluate(() => { window.__plays = []; const o = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__plays.push(this.src.split('/').pop().split('?')[0]); return Promise.resolve() } })
    await spy()
    const btn = () => p.evaluate(() => { const e = document.getElementById('en-snd'); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { w: Math.round(r.width), h: Math.round(r.height), in: r.left >= 0 && r.right <= innerWidth && r.top >= 0, top: !!t && e.contains(t), on: e.getAttribute('aria-pressed'), label: e.getAttribute('aria-label') } })
    const seen = {}
    seen.mode = await btn(); await p.click('#en-map'); await sleep(150); seen.path = await btn(); await p.click('#en-back'); await sleep(150)
    await pick(p, 'kecil', 'mudah')
    await p.evaluate(() => { const st = window.__english.state(); st.placed = Object.assign({}, st.placed, { kecil: 3 }); document.getElementById('en-go').dataset.level = 4 })   // level 4: food words
    await p.click('#en-go'); await p.waitForFunction(() => window.__english.lesson(), { timeout: 20000 }); await sleep(200)
    seen.lesson = await btn()
    // A2: answer until a row whose key word has a clip
    let heard = null
    for (let k = 0; k < 8 && !heard; k++) {
      const c = await cur(p); if (!c) break
      // owner 2026-12-14: after an answer the whole sentence plays by itself when it has a checked clip (PRD-75), else the word
      const word = await p.evaluate(async () => {
        const L = window.__english.lesson(), r = L.list[L.i].row
        const k = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(r.en)))).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 12)
        const keys = window.EnglishSentenceAudio || '', has = Array.from({ length: keys.length / 12 }, (_, i) => keys.substr(i * 12, 12)).includes(k)
        return { kw: r.kw.toLowerCase(), clip: (window.EnglishAudio || {})[r.kw.toLowerCase()] || '', auto: has ? k + '.webm' : '' }
      })
      await p.evaluate(() => { window.__plays = [] }); await reply(p, true); await sleep(250)
      const st = await p.evaluate(() => { const e = document.getElementById('en-hear'); const v = !!e && e.getClientRects().length > 0; return { v, h: v ? Math.round(e.getBoundingClientRect().height) : 0, plays: window.__plays.slice() } })
      if (word.clip) { await p.evaluate(() => { window.__plays = [] }); if (st.v) await p.click('#en-hear'); await sleep(150); heard = { word, st, tap: await p.evaluate(() => window.__plays.slice()), status: await p.evaluate(u => fetch('../' + u, { method: 'HEAD' }).then(r => r.status, () => 0), word.clip) } }
      else if (st.v || st.plays.length) heard = { word, st, tap: [], status: -1 }   // a button for a word with no clip is a failure
      if (!heard) { await p.click('#en-next'); await sleep(150) }
    }
    const file = heard ? heard.word.clip.split('/').pop() : '', autoFile = heard ? heard.word.auto || file : ''
    ok(heard && heard.status === 200 && heard.st.v && heard.st.h >= 48 && heard.st.plays.join() === autoFile && heard.tap.join() === file,
      `A2 ${w}x${h} after an answer with key word "${heard && heard.word.kw}": clip ${heard && heard.status}, listen button ${heard && heard.st.v ? heard.st.h + ' px' : 'missing'}, played by itself [${heard ? heard.st.plays.join() : ''}], on a tap [${heard ? heard.tap.join() : ''}]`)
    // A3: sound off = nothing plays by itself; the listen button stays, because a tap on it is a direct request and
    // still plays that clip (PRD-71 K2, owner 2026-12-06 "bisa di trigger atau mute"); the choice survives a reload
    await p.click('#en-snd'); await sleep(120); const off = await btn()
    if (await p.evaluate(() => !document.getElementById('en-next').hidden)) { await p.click('#en-next'); await sleep(200) }
    let quiet = null
    for (let k = 0; k < 8 && !quiet; k++) {
      const c = await cur(p); if (!c) break
      const has = await p.evaluate(() => { const L = window.__english.lesson(); return !!(window.EnglishAudio || {})[L.list[L.i].row.kw.toLowerCase()] })
      await p.evaluate(() => { window.__plays = [] }); await reply(p, true); await sleep(250)
      if (has) quiet = await p.evaluate(() => { const e = document.getElementById('en-hear'); return { v: !!e && e.getClientRects().length > 0, plays: window.__plays.length } })
      else { await p.click('#en-next'); await sleep(150) }
    }
    await p.reload({ waitUntil: 'load' }); await p.waitForFunction(() => window.__english, { timeout: 15000 }); const after = await btn()
    await p.click('#en-snd'); await sleep(120); const back = await btn()
    ok(off && off.on === 'false' && quiet && quiet.v && quiet.plays === 0 && after && after.on === 'false' && back && back.on === 'true', `A3 ${w}x${h} sound off: button state ${off && off.on} ("${off && off.label}"), listen button ${quiet && quiet.v ? 'SHOWN' : 'hidden'}, clips played ${quiet ? quiet.plays : '?'}; after a reload ${after && after.on}; tapped again ${back && back.on}`)
    const bad = Object.entries(seen).filter(([k, v]) => !v || v.w < 48 || v.h < 48 || !v.in || !v.top).map(([k, v]) => k + ' ' + JSON.stringify(v))
    ok(bad.length === 0 && seen.mode.on === 'true' && errs.length === 0, `A1 ${w}x${h} sound button on the home, map and lesson screens: ${Object.entries(seen).map(([k, v]) => k + ' ' + (v ? v.w + 'x' + v.h : 'MISSING')).join(', ')}; ${bad.length} bad ${bad[0] || ''}; errors ${errs.length} ${errs[0] || ''}`)
    await p.close()
  }
  {
    const { p } = await open(390, 844)
    const m = await p.evaluate(async () => { const A = window.EnglishAudio || {}, keys = Object.keys(A), bad = []; for (const k of keys) { const r = await fetch('../' + A[k], { method: 'HEAD' }).catch(() => null); if (!r || r.status !== 200) bad.push(k) } return { n: keys.length, bad } })
    ok(m.n >= 700 && m.bad.length === 0, `A4 spoken key words: ${m.n} clips listed, ${m.bad.length} do not answer 200 ${m.bad.slice(0, 3).join(',')}`)
    await p.close()
  }

  // PRD-60 section 24 (owner 2026-12-05: a letter question nobody can answer; plain screen). Every question kind met
  // in two lessons per size is measured before it is answered.
  console.log('== section 24: the meaning is always there, one box per letter, a picture, a listen button')
  for (const [w, h, mode, diff] of [[390, 844, 'sd', 'sedang'], [844, 390, 'sd', 'sulit'], [1000, 657, 'dewasa', 'sulit']]) {
    const { p, errs } = await open(w, h)
    const seen = {}, bad = []
    let spell = null, wrong = null, listen = null, scenes = 0
    const reaches = [], fills = []
    for (let run = 0; run < 3 && !(spell && wrong && listen && seen.cloze + seen.order + seen.typed > 0); run++) {
      if (run) { await p.goto(URL, { waitUntil: 'load' }); await p.waitForFunction(() => window.__english, { timeout: 15000 }) }
      await pick(p, mode, diff); await p.click('#en-go'); await p.waitForFunction(() => window.__english.lesson() && !document.getElementById('scr-lesson').hidden, { timeout: 15000 })
      for (let k = 0; k < 14; k++) {
        if (await p.evaluate(() => document.getElementById('scr-lesson').hidden)) break
        const c = await cur(p); if (!c) break
        // over a real network a badge shown for the first time needs a moment: the law is "loaded within 2.5 s"
        await p.waitForFunction(() => { const i = [...document.querySelectorAll('#en-prompt img')]; return (i.length > 0 || document.querySelector('#en-prompt .en-act')) && i.every(x => x.complete && x.naturalWidth > 0) }, { timeout: 2500 }).catch(() => {})
        const m = await p.evaluate(() => {
          const box = e => { if (!e) return null; const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), bottom: Math.round(r.bottom), on: r.width > 0 && r.height > 0 } }
          const tr = document.getElementById('en-tr'), L = window.__english.lesson(), row = L.list[L.i].row
          const first = document.querySelector('#en-answer [data-opt], #en-answer [data-tile], #en-type'), img = [...document.querySelectorAll('#en-prompt img')], scene = document.querySelector('#en-prompt .en-scene')
          const want = window.EnglishArt ? EnglishArt.plan(row.en, window.EnglishPics || {}).map(a => a.t).join(' ') : null
          return { tr: !!tr && !tr.hidden && tr.textContent.trim() === row.id, slots: document.querySelectorAll('#en-line .en-slot').length, img: img.length + document.querySelectorAll('#en-prompt .en-act').length,
            // section 26: how far down the lesson reaches, and how much of its panel the picture takes
            reach: Math.max(...[...document.querySelectorAll('#scr-lesson > *')].filter(e => !e.hidden && e.offsetParent).map(e => e.getBoundingClientRect().bottom)) / innerHeight, scroll: document.documentElement.scrollHeight - innerHeight,
            pic: (() => { const a = document.querySelector('#en-prompt .en-art'), x = a && a.querySelector('.en-act, .en-pic, .en-topic'); if (!x) return null; const all = [...a.querySelectorAll('.ea-slot')].reduce((s, e) => s + e.offsetWidth, 0); return Math.max(x.offsetWidth / a.offsetWidth, all / a.offsetWidth, x.offsetHeight / a.offsetHeight) })(),   // layout sizes: the entrance animation scales the box
            want, got: scene ? scene.dataset.actors : '', moving: scene ? scene.getAnimations({ subtree: true }).filter(a => a.effect.getComputedTiming().iterations === Infinity).length : 0, reduce: matchMedia('(prefers-reduced-motion: reduce)').matches, imgOk: img.every(i => i.complete && i.naturalWidth > 0),
            hasPic: !!(window.EnglishPics || {})[row.kw], hasClip: !!(window.EnglishAudio || {})[String(row.kw).toLowerCase()], listen: box(document.getElementById('en-listen')), first: box(first), vh: innerHeight,
            tile: box(document.querySelector('#en-bank.en-letters [data-tile]')), small: [...document.querySelectorAll('#scr-lesson button, #scr-lesson input')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 48 || r.width < 48) }).map(e => (e.id || e.className).slice(0, 24)) }
        })
        seen[c.kind] = (seen[c.kind] || 0) + 1
        const at = `${c.kind} "${c.en}"`
        if (c.kind !== 'reply' && c.kind !== 'choose' && !m.tr) bad.push('no meaning: ' + at)
        if (c.kind !== 'compose' && (!m.img || !m.imgOk)) bad.push('no picture or badge: ' + at)   // PRD-66A: compose shows the Indonesian sentence instead of a picture
        // section 25: the picture is the one built from this sentence, and it moves
        if (m.want === null) bad.push('scene builder missing')
        else if (m.want && (c.kind === 'choose' || c.kind === 'compose')) { /* no scene: a word picture, or (compose) none at all */ }
        else if (m.want && m.got !== m.want) bad.push('scene "' + m.got + '" is not the plan "' + m.want + '": ' + at)
        else if (m.want && c.kind !== 'choose') { scenes++; if (m.moving < 1) bad.push('scene does not move: ' + at) }
        if (h >= 560 && (m.reach < 0.93 || m.scroll > 1)) bad.push('lesson ends at ' + Math.round(m.reach * 100) + ' % of the screen (scroll ' + m.scroll + ' px): ' + at)
        if (h >= 560 && m.pic !== null) { fills.push(m.pic); if (m.pic < 0.38) bad.push('picture takes ' + Math.round(m.pic * 100) + ' % of its panel: ' + at) }
        reaches.push(m.reach)
        if (!m.first || m.first.bottom > m.vh) bad.push('first answer below the fold (' + (m.first && m.first.bottom) + ' > ' + m.vh + '): ' + at)
        if (m.small.length) bad.push('small target ' + m.small[0] + ': ' + at)
        if (c.kind === 'spell') {
          if (m.slots !== c.answer.length) bad.push(m.slots + ' boxes for ' + c.answer.length + ' letters: ' + at)
          if (w >= 900 && m.tile && m.tile.w < 64) bad.push('letter tile ' + m.tile.w + ' px on a tablet')
          if (m.hasPic && m.img < 1) bad.push('word has a picture, none shown: ' + at)
          if (m.hasClip && !listen) {   // S4: the listen button plays the word before the answer
            await p.evaluate(() => { window.__plays = []; const o = HTMLMediaElement.prototype.play; if (!o.__spy) { const f = function () { window.__plays.push(this.src.split('/').pop().split('?')[0]); return Promise.resolve() }; f.__spy = 1; HTMLMediaElement.prototype.play = f } })
            if (m.listen && m.listen.on) { await p.click('#en-listen'); await sleep(120) }
            listen = { box: m.listen, plays: await p.evaluate(() => window.__plays.slice()), kw: c.answer }
          }
          if (!spell) {   // S2: tap the letters of the answer in order: the boxes read the word
            const letters = c.answer.split(''), used = new Set()
            for (const ch of letters) { const idx = c.tiles.findIndex((t, n) => t === ch && !used.has(n)); used.add(idx); await p.click(`#en-bank [data-tile="${idx}"]`) }
            const read = await p.evaluate(() => [...document.querySelectorAll('#en-line .en-slot')].map(e => e.textContent).join(''))
            spell = { want: c.answer, read }
            await p.click('#en-check'); await sleep(250)
          } else if (!wrong) {   // S5: a wrong word: the boxes end on the right word, no loose letters
            const order = c.tiles.map((t, n) => n).reverse().slice(0, c.answer.length)
            for (const n of order) await p.click(`#en-bank [data-tile="${n}"]`)
            const typed = await p.evaluate(() => [...document.querySelectorAll('#en-line .en-slot')].map(e => e.textContent).join(''))
            await p.click('#en-check'); await sleep(250)
            if (typed !== c.answer) wrong = await p.evaluate(want => ({ want, read: [...document.querySelectorAll('#en-line .en-slot')].map(e => e.textContent).join(''), bank: !document.getElementById('en-bank').hidden, fix: document.querySelectorAll('#en-line .en-slot.fix').length }), c.answer)
          } else { await reply(p, true); await sleep(200) }
        } else { await reply(p, true); await sleep(200) }
        if (await p.evaluate(() => { const n = document.getElementById('en-next'); return !n.hidden })) { await p.click('#en-next'); await sleep(150) } else { await reply(p, true).catch(() => {}); await sleep(200); await p.click('#en-next').catch(() => {}); await sleep(150) }
      }
    }
    ok(bad.length === 0 && errs.length === 0 && scenes >= 8, `S1/S3/U1/R2/W1 ${w}x${h} ${mode} ${diff}: kinds met ${Object.entries(seen).map(([k, v]) => k + ' ' + v).join(', ')}; ${scenes} moving scenes built from the sentence; lesson reaches ${Math.round(Math.min(...reaches) * 100)} % of the screen at least${fills.length ? ', picture at least ' + Math.round(Math.min(...fills) * 100) + ' % of its panel' : ''}; ${bad.length} defects ${bad.slice(0, 2).join(' | ')}; errors ${errs.length} ${errs[0] || ''}`)
    ok(!!spell && spell.read === spell.want, `S2 ${w}x${h} boxes: ${spell ? '"' + spell.read + '" for "' + spell.want + '"' : 'no letter question met'}`)
    ok(!!wrong && wrong.read === wrong.want && !wrong.bank && wrong.fix === wrong.want.length, `S5 ${w}x${h} after a wrong word: ${wrong ? 'boxes read "' + wrong.read + '" (answer "' + wrong.want + '"), letter bank ' + (wrong.bank ? 'STILL SHOWN' : 'gone') : 'no second letter question met'}`)
    ok(!!listen && listen.box && listen.box.on && listen.box.h >= 48 && listen.plays.length === 1, `S4 ${w}x${h} listen before answering: ${listen ? 'button ' + (listen.box && listen.box.on ? listen.box.w + 'x' + listen.box.h : 'MISSING') + ', played [' + listen.plays.join() + '] for "' + listen.kw + '"' : 'no letter question with a clip met'}`)
    await p.close()
  }

  // L4: help. The meaning is always shown (section 24); for a word to spell, "Bantuan" gives its first letter; three per lesson
  {
    const { p, errs } = await open(390, 844)
    await pick(p, 'sd', 'sedang'); await p.click('#en-go'); await p.waitForFunction(() => window.__english.lesson(), { timeout: 20000 })
    // compose (PRD-66A) takes a share of each lesson, so a spell question may first come in a replay of the level
    for (let k = 0; k < 40; k++) {
      if ((await look(p)).screen === 'scr-done') { await p.click('#en-done-again'); await p.waitForFunction(() => !document.getElementById('scr-lesson').hidden, { timeout: 20000 }) }
      const c = await cur(p); if (c.kind === 'spell') break; await reply(p, true); await p.click('#en-next'); await sleep(60)
    }
    const c = await cur(p)
    const before = await p.evaluate(() => ({ first: !!document.getElementById('en-first'), on: !document.getElementById('en-help').hidden, b: document.getElementById('en-help').textContent }))
    await p.click('#en-help'); await sleep(50)
    const after = await p.evaluate(() => ({ text: (document.getElementById('en-first') || {}).textContent || '', b: document.getElementById('en-help').hidden }))
    await reply(p, true); const it = await p.evaluate(sid => window.__english.state().items[sid], c.sid)
    await p.click('#en-next'); await sleep(60)
    const left = await p.evaluate(() => document.getElementById('en-help').textContent)
    ok(c.kind === 'spell' && !before.first && before.on && before.b === 'Bantuan (3)' && after.text === 'Huruf pertama: ' + c.answer.charAt(0) && after.b && it.box === 1 && left === 'Bantuan (2)' && errs.length === 0,
      `L4 help on a ${c.kind} question at medium: first letter shown before ${before.first}, button "${before.b}"; after a tap it shows "${after.text}" (answer "${c.answer}"); the answer counts as helped (box ${it.box}); next question says "${left}"`)
    await p.close()
  }

  // L5: the back button leaves a lesson to the start page; a locked level cannot be opened
  {
    const { p, errs } = await open(390, 844)
    await pick(p, 'dewasa', 'mudah'); await p.click('#en-go'); await p.waitForFunction(() => window.__english.lesson(), { timeout: 20000 })
    await p.click('#en-back'); await sleep(80)
    const s1 = (await look(p)).screen
    await p.click('#en-map'); await sleep(80)
    await p.evaluate(() => document.querySelector('.en-lv[data-level="5"]').click()); await sleep(300)
    const s2 = (await look(p)).screen
    ok(s1 === 'scr-mode' && s2 === 'scr-path' && errs.length === 0, `L5 back from a lesson shows ${s1}; a tap on locked level 5 stays on ${s2}; errors ${errs.length}`)
    await p.close()
  }
  // L7: a small child always sees the translation; choosing who learns also sets that learner's usual help level
  {
    const { p, errs } = await open(844, 390)
    await setIn(p, '[data-diff="sulit"]', '[data-mode="kecil"]')
    const d1 = await p.evaluate(() => document.querySelector('[data-diff][aria-pressed="true"]').dataset.diff)
    await setIn(p, '[data-mode="dewasa"]')
    const d2 = await p.evaluate(() => document.querySelector('[data-diff][aria-pressed="true"]').dataset.diff)
    await pick(p, 'kecil', 'sedang'); await p.click('#en-go'); await p.waitForFunction(() => window.__english.lesson(), { timeout: 20000 })
    let hidden = 0, n = 0, below = 0
    for (let k = 0; k < 10; k++) {
      const c = await cur(p), t = await p.evaluate(() => { const e = document.getElementById('en-tr'), b = document.getElementById('en-check'), o = document.querySelector('.en-opt'), last = b.hidden ? o : b; return { tr: !e.hidden && e.getBoundingClientRect().height > 0 ? e.textContent : '', bottom: last ? Math.round(last.getBoundingClientRect().top) : 0 } })
      n++
      // a "choose" question with a picture of the keyword shows no English sentence, only the picture: its help line is
      // the keyword's meaning (english-page.js: pic ? pic[1] : q.row.id), so that is the translation it must show
      const want = await p.evaluate(c => { const pic = c.kind === 'choose' && (window.EnglishPics || {})[c.kw]; return pic ? pic[1] : c.id }, c)
      if (t.tr !== want) hidden++
      if (t.bottom > 390 - 44) below++
      await reply(p, true); await p.click('#en-next'); await sleep(60)
      if ((await look(p)).screen !== 'scr-lesson') break
    }
    ok(d1 === 'mudah' && d2 === 'sedang' && n === 10 && hidden === 0 && below === 0 && errs.length === 0, `L7 choosing "Anak kecil" sets help level ${d1}, "Dewasa" sets ${d2}; small child at medium, 844x390: translation missing on ${hidden} of ${n} questions; the first control to tap starts below the screen on ${below}; errors ${errs.length}`)
    await p.close()
  }
  // L6: the two games lead here, and the back button leads back to the game
  for (const [game, sel] of [['ejaan-inggris', '#btn-sentences'], ['stinky-dirty', '#btn-english']]) {
    const ctx = await b.createBrowserContext(), p = await ctx.newPage(), errs = []
    p.on('pageerror', e => errs.push(String(e).slice(0, 120)))
    await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true })
    await p.goto(BASE + '/games/' + game + '.html?nocine=1', { waitUntil: 'load', timeout: 60000 }); await p.waitForSelector(sel, { timeout: 15000 }); await sleep(1500)
    const v = await p.evaluate(sel => { const e = document.querySelector(sel), r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { h: Math.round(r.height), on: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, top: !!t && e.contains(t), text: e.textContent.trim() } }, sel)
    await Promise.all([p.waitForNavigation({ waitUntil: 'load' }), p.click(sel)]); await p.waitForFunction(() => window.__english, { timeout: 15000 })
    const there = await p.evaluate(() => location.pathname.split('/').pop())
    // wait for the destination itself: a bare waitForNavigation also resolves on any other navigation of the page
    const navs = []; p.on('framenavigated', f => { if (f === p.mainFrame()) navs.push(f.url().split('/').pop().split('?')[0]) })
    await p.click('#en-back')
    await p.waitForFunction(g => location.pathname.split('/').pop() === g, { timeout: 8000 }, game + '.html').catch(() => {})
    const back = await p.evaluate(() => location.pathname.split('/').pop()).catch(() => 'unreadable') + (navs.length > 1 ? ' (navigations: ' + navs.join(' > ') + ')' : '')
    ok(v.h >= 48 && v.on && v.top && there === 'english-adventure.html' && back.split(' ')[0] === game + '.html' && errs.length === 0, `L6 ${game}: button "${v.text}" is ${v.h} px, on screen ${v.on}, not covered ${v.top}; a tap opens ${there}; the back button returns to ${back}; errors ${errs.length} ${errs[0] || ''}`)
    await p.close()
  }
  // S6: a long word to spell ("thirty-eight", 12 boxes, 14 tiles with the decoys) fits the screen: no page scroll with the
  // question shown or with the boxes filled, boxes >= 44 px tall, tiles >= 48 px (>= 64 wide on a tablet, as in S1), the
  // right letters graded right (seam ?ex=spell&w=). The scroll after the answer is reported, not asserted: the feedback
  // panel is the same height for any word, and the page scrolls "Lanjut" into view.
  for (const [w, h] of [[1000, 657], [390, 844]]) {
    const { p, errs, ctx } = await open(w, h)
    await p.goto(URL + '?ex=spell&w=thirty-eight', { waitUntil: 'load' })
    await p.waitForFunction(() => { const L = window.__english && window.__english.lesson(); return L && L.q.kind === 'spell' }, { timeout: 20000 })
    await sleep(300)
    const m = () => p.evaluate(() => { const r = e => e.getBoundingClientRect(), slots = [...document.querySelectorAll('#en-line .en-slot')], tiles = [...document.querySelectorAll('#en-bank [data-tile]')].filter(e => !e.disabled)
      return { sy: document.documentElement.scrollHeight - innerHeight, sx: document.documentElement.scrollWidth - innerWidth, n: slots.length, slotH: Math.min(...slots.map(e => r(e).height)), slotW: Math.min(...slots.map(e => r(e).width)),
        rows: new Set(slots.map(e => Math.round(r(e).top))).size, tileH: tiles.length ? Math.min(...tiles.map(e => r(e).height)) : 99, tileW: tiles.length ? Math.min(...tiles.map(e => r(e).width)) : 99, tiles: tiles.length } })
    const a = await m(), c = await cur(p)
    for (const t of c.answer.split('')) await p.evaluate(t => { const e = [...document.querySelectorAll('#en-bank [data-tile]')].find(e => !e.disabled && e.textContent === t); e.click() }, t)
    await sleep(100)
    const z = await m()
    await p.click('#en-check'); await sleep(80)
    const f = await fb(p), y = await m()
    ok(c.answer === 'thirty-eight' && a.n === 12 && a.sy <= 1 && a.sx <= 0 && z.sy <= 1 && a.slotH >= 44 && a.slotW >= 44 && a.tileH >= 48 && a.tileW >= (w >= 900 ? 64 : 48) && / ok$/.test(f.cls) && errs.length === 0,
      `S6 ${w}x${h} spell "${c.answer}": ${a.n} boxes in ${a.rows} row(s), smallest box ${Math.round(a.slotW)}x${Math.round(a.slotH)}, ${a.tiles} tiles smallest ${Math.round(a.tileW)}x${Math.round(a.tileH)}; page scroll ${a.sy} px before, ${z.sy} px filled, ${y.sy} px after the answer (sideways ${a.sx}); verdict "${f.cls}"; errors ${errs.length} ${errs[0] || ''}`)
    await ctx.close()   // with its service worker: a context left open keeps precaching and slows the pages after it
  }
} catch (e) { fail++; console.log('  ✗ gate crashed: ' + String(e && e.stack || e).slice(0, 400)) }
await b.close()
console.log(`qa-prd60-english: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
