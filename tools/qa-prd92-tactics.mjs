// Gate: PRD-92 Kartu Taktik in the real page (owner 2026-12-18: "kartu yg membuat lawan tidak bisa serang ... dan saat
// tidak bisa serang kartu jadi landscape/horizontal sebagai indikasi"; "kartu non pokemon ... bervariasi dan balance").
//   QA_BASE=http://127.0.0.1:8089 node tools/qa-prd92-tactics.mjs
// Laws (each red on v66.0k: no tactic decks, no conditions, no sideways card)
//   T1 every size: a jagoan that cannot attack (Disegel) lies sideways (rotate 90deg) and its drawn box stays inside the
//      box it had standing (it fits its place); a jagoan that can attack stands upright; badges uncut
//   T2 the sealed jagoan cannot attack: tapping it says why ("disegel") and nothing is sent
//   T3 deck screen every size: 17 tactic cards, every button >= 48 px, no cut text, no sideways scroll, no emoji
//   T4 deck rules in the UI: + stops at 2 copies, at 10 cards and at the point limit; Simpan only when the deck is legal;
//      a saved deck is chosen on the team screen ("Dekku") and the duel deals exactly those cards
//   T5 sleep: the turn opens with a wake question; the right answer wakes the jagoan and it stands up
//   T6 Segel Rantai played: chains and coins fly, the payer loses the card's LP, the other jagoan lies sideways
//   T7 reduced motion: the sealed card still lies sideways (it is information, not decoration); the chains may fly gently
//      (PRD-105, v66.29: reduced motion is gentler, not absent; before, no chains at all)
//   T8 Jurus Pamungkas, every size: hidden while it is not open; at LP <= 10 with the rival 15+ ahead it is a button in
//      the attack pick (>= 48 px, no cut text); 3 questions in a deep red panel with 3 pips; 3 right = 10 off the rival's
//      LP (one wrong = 6); afterwards it is gone for the rest of the duel. T9 the computer uses it under the same rule.
import puppeteer from 'puppeteer'

const BASE = process.env.QA_BASE || 'http://127.0.0.1:8089'
const SIZES = [[390, 844], [320, 568], [844, 390], [800, 1280], [1280, 800]]
const sleep = ms => new Promise(r => setTimeout(r, ms))
let pass = 0, fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('  ok ' + m) } else { fail++; console.log('  ✗ ' + m) } }
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u
const SHOTS = process.env.QA_SHOTS || ''
// T8: the attack pick and the three questions of Jurus Pamungkas on my turn
async function finale (p, w, h, answers) {
  const tag = w + 'x' + h
  await p.evaluate(() => GymCard._set(st => { const M = st.players[0].active, A = st.players[1].active
    for (const T of [M, A]) { T.status.cond = null; T.status.condT = 0; T.status.ail = null; T.status.stun = 0; T.status.resist = 0; T.status.shield = 0 }
    M.star = 0; st.players[0].finUsed = false; st.players[0].lp = GCEngine.RULES.FIN_LP + 5; st.players[1].lp = 40; A.hp = A.maxHp = 40 })); await sleep(400)
  await p.evaluate(() => document.querySelector('#gc-root .gc-slot.me .gk').click()); await sleep(400)
  const shut = await p.evaluate(() => { const o = document.querySelector('#gc-root .gc-over'); const fin = !!document.querySelector('#gc-root .gc-fin'); if (o) o.remove(); return fin })
  await p.evaluate(() => GymCard._set(st => { st.players[0].lp = GCEngine.RULES.FIN_LP; st.players[1].lp = 40 })); await sleep(400)
  const coach = await p.evaluate(() => document.querySelector('#gc-root .gc-coach').textContent)
  await p.evaluate(() => document.querySelector('#gc-root .gc-slot.me .gk').click()); await sleep(500)
  const pick = await p.evaluate(() => { const b = document.querySelector('#gc-root .gc-fin'); if (!b) return null; const r = b.getBoundingClientRect(), cut = [...b.querySelectorAll('span, b')].filter(e => e.scrollWidth > e.clientWidth + 1).length
    return { w: r.width, h: r.height, in: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, cut, bg: getComputedStyle(b).backgroundImage, text: b.innerText } })
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/fin-pick-${tag}.png` })
  if (!pick) return { shut, coach, pick }
  await p.evaluate(() => document.querySelector('#gc-root .gc-fin').click())
  const panels = []
  for (let i = 0; i < 3; i++) {
    await p.waitForFunction(n => { const s = GymCard.state(); return s.phase === 'finale' && s.pending.n === n && !GymCard.busy() && document.querySelector('#gc-root .gc-finq .gc-choice:not(.right):not(.wrong)') }, { timeout: 15000 }, i)
    panels.push(await p.evaluate(() => { const q = document.querySelector('#gc-root .gc-finq'), r = q.getBoundingClientRect()
      const small = [...q.querySelectorAll('.gc-choice')].filter(b => { const x = b.getBoundingClientRect(); return x.width < 47.5 || x.height < 47.5 }).length
      const cut = [...q.querySelectorAll('.gc-ql, .gc-qt')].filter(e => e.scrollWidth > e.clientWidth + 1).length
      return { label: q.querySelector('.gc-ql').textContent, pips: q.querySelectorAll('.gc-fin-pips i').length, done: q.querySelectorAll('.gc-fin-pips i.ok, .gc-fin-pips i.no').length, small, cut, in: r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1, bg: getComputedStyle(q).backgroundImage } }))
    if (SHOTS && i === 1) await p.screenshot({ path: `${SHOTS}/fin-q-${tag}.png` })
    await p.evaluate(right => { const a = GymCard.answer(), cs = [...document.querySelectorAll('#gc-root .gc-finq .gc-choice')]; (right ? cs.find(x => x.dataset.v === a) : cs.find(x => x.dataset.v !== a)).click() }, answers[i])
  }
  await p.waitForFunction(() => { const s = GymCard.state(); return s.phase !== 'finale' && s.active === 1 }, { timeout: 20000 })
  // the rival's LP right after the hit, from the event (its own turn may heal it straight after)
  const after = await p.evaluate(() => { const s = GymCard.state(), e = s.log.filter(x => x.t === 'attack' && x.finale && x.p === 0).pop() || {}; return { lp1: e.lp, used: s.players[0].finUsed, why: GCEngine.finaleWhy(Object.assign({}, s, { active: 0, phase: 'turn' })) } })
  return { shut, coach, pick, panels, after }
}

const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--mute-audio'] })
async function openGame (w, h, reduce) {
  const p = await browser.newPage(); await p.setViewport({ width: w, height: h, hasTouch: true, isMobile: w < 900 })
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.errs = errs
  if (reduce) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem('dunia-active-slot', '0') } catch (e) {} })
  await p.goto(BASE + '/games/gym-pokemon.html', { waitUntil: 'networkidle2', timeout: 60000 }); await sleep(600)
  await p.evaluate(() => { const o = document.getElementById('pkg-overlay'); if (o && getComputedStyle(o).display !== 'none') document.querySelector('#pkg-grid .pkg-card').click() }); await sleep(300)
  await p.evaluate(() => { GymCard.open({}); window.GymLegend = null })
  return p
}
async function myTurn (p) {
  await p.evaluate(() => GymCard._duel('sabrina')); await sleep(800)
  await p.waitForFunction(() => { const s = GymCard.state(); return s && s.active === 0 && s.phase === 'turn' && !GymCard.busy() }, { timeout: 40000 })
}
const has = (p, fn) => p.evaluate(fn).catch(() => null)

try {
  for (const [w, h] of SIZES) {
    const p = await openGame(w, h)
    // T3 deck screen
    const hasDeck = await has(p, () => { document.querySelector('#gc-root [data-act="adv"]').click(); return !!document.querySelector('#gc-root [data-act="deck"]') })
    if (!hasDeck) { ok(false, `T3 ${w}x${h} the team screen has no tactic deck (Atur dek)`); await p.close(); continue }
    await p.evaluate(() => document.querySelector('#gc-root [data-act="deck"]').click()); await sleep(500)
    const d = await p.evaluate(() => { const r = document.getElementById('gc-root'), bad = []
      r.querySelectorAll('button').forEach(b => { const q = b.getBoundingClientRect(); if (q.width && (q.width < 47.5 || q.height < 47.5)) bad.push('small ' + b.className + ' ' + Math.round(q.width) + 'x' + Math.round(q.height)) })
      r.querySelectorAll('.gc-bar h2, .gc-btn, .gc-tsel b, .gc-tsel small, .gk-n, .gc-deck-msg, .gc-deck-pts, .gc-deck-n').forEach(e => { if (e.offsetWidth && e.scrollWidth > e.clientWidth + 1) bad.push('cut ' + e.className + ' "' + e.textContent.slice(0, 18) + '"') })
      const sc = r.querySelector('.gc-screen'); if (sc.scrollWidth > sc.clientWidth + 1) bad.push('sideways ' + sc.scrollWidth)
      return { tiles: r.querySelectorAll('.gc-dk-tile').length, bad, text: r.innerText } })
    // v66.27 PRD-100: 13 tactic cards joined the 17 on the deck screen
    ok(d.tiles === 17 + 13 && !d.bad.length && !(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u).test(d.text), `T3 ${w}x${h} deck screen: ${d.tiles} cards, problems ${JSON.stringify(d.bad.slice(0, 4))}, emoji ${(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u).test(d.text)}`)
    // T1 + T2 sealed card
    await p.evaluate(() => document.querySelector('#gc-root [data-act="deck-back"]').click()); await sleep(300)
    await myTurn(p)
    await p.evaluate(() => GymCard._set(st => { const A = st.players[1].active, M = st.players[0].active; A.status.cond = 'seal'; A.status.condT = 1; A.status.ail = 'poison'; A.status.ailT = 3; M.status.cond = null; M.status.ail = null })); await sleep(700)
    // measured once the turn-over animation has ended
    await p.waitForFunction(() => { const g = document.querySelector('#gc-root .gc-slot.op .gk'); return g && !g.getAnimations().some(a => a.playState === 'running' && a.effect && a.effect.getKeyframes().some(k => k.rotate)) }, { timeout: 3000 }).catch(() => {})
    const t1 = await p.evaluate(() => {
      const box = s => { const g = document.querySelector('#gc-root .gc-slot.' + s + ' .gk'), r = g.getBoundingClientRect(); return { rot: getComputedStyle(g).rotate, w: r.width, h: r.height, ow: g.offsetWidth, oh: g.offsetHeight, in: r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1 } }
      const cut = [...document.querySelectorAll('#gc-root .gc-badge')].filter(b => b.scrollWidth > b.clientWidth + 1).length
      return { op: box('op'), me: box('me'), cut, held: document.querySelector('#gc-root .gc-slot.op').classList.contains('held') } })
    const fits = t1.op.w <= t1.op.ow + 1 && t1.op.h <= t1.op.oh + 1
    ok(t1.held && t1.op.rot === '90deg' && fits && t1.op.in && (t1.me.rot === 'none' || t1.me.rot === '0deg') && t1.cut === 0,
      `T1 ${w}x${h} sealed jagoan sideways (${t1.op.rot}), drawn ${Math.round(t1.op.w)}x${Math.round(t1.op.h)} inside its standing box ${t1.op.ow}x${t1.op.oh} and on screen ${t1.op.in}; mine upright (${t1.me.rot}); cut badges ${t1.cut}`)
    if (w === 390) {
      await p.evaluate(() => GymCard._set(st => { const M = st.players[0].active; M.status.cond = 'seal'; M.status.condT = 1; M.star = 4 })); await sleep(500)
      const before = await p.evaluate(() => GymCard.state().phase)
      await p.evaluate(() => document.querySelector('#gc-root .gc-slot.me .gk').click()); await sleep(500)
      const t2 = await p.evaluate(() => ({ coach: document.querySelector('#gc-root .gc-coach').textContent, phase: GymCard.state().phase, overlay: !!document.querySelector('#gc-root .gc-over'), canAtk: document.querySelector('#gc-root .gc-slot.me .gk').classList.contains('can-atk') }))
      ok(/disegel/i.test(t2.coach) && t2.phase === before && !t2.overlay && !t2.canAtk, `T2 tapping my sealed jagoan: "${t2.coach}", phase stays ${t2.phase}, no question opened, not marked as attack (${t2.canAtk})`)
    }
    // T8 Jurus Pamungkas (one wrong answer at every size but the first: 6 instead of 10)
    const ans = w === 390 ? [true, true, true] : [true, false, true], want = w === 390 ? 10 : 6
    const f = await finale(p, w, h, ans)
    const pv = f.panels || []
    ok(!f.shut && /Pamungkas/.test(f.coach) && f.pick && f.pick.w >= 47.5 && f.pick.h >= 47.5 && f.pick.in && f.pick.cut === 0 && /184, 48, 30/.test(f.pick.bg) && !EMOJI.test(f.pick.text),
      `T8 ${w}x${h} hidden before it opens (${f.shut ? 'shown' : 'hidden'}); coach "${(f.coach || '').slice(0, 40)}"; button ${f.pick ? Math.round(f.pick.w) + 'x' + Math.round(f.pick.h) + ' on screen ' + f.pick.in + ' cut ' + f.pick.cut + ' red ' + /184, 48, 30/.test(f.pick.bg) : 'missing'}`)
    if (f.pick) ok(pv.length === 3 && pv.every((q, i) => q.pips === 3 && q.done === i && q.small === 0 && q.cut === 0 && q.in && /184, 48, 30/.test(q.bg)) && pv[2].label.indexOf('3 dari 3') > 0 && 40 - f.after.lp1 === want && f.after.used && f.after.why === 'finUsed',
      `T8 ${w}x${h} questions ${pv.map(q => q.done + '/' + q.pips + (q.small || q.cut || !q.in ? ' bad' : '')).join(' ')}, "${pv[2] && pv[2].label}"; rival LP 40 -> ${f.after && f.after.lp1} (want -${want}); then spent (${f.after && f.after.why})`)
    ok(p.errs.length === 0, `${w}x${h} no page errors (${p.errs.slice(0, 2)})`)
    await p.close()
  }
  // T4 deck rules + the duel deals the saved deck
  {
    const p = await openGame(390, 844)
    const hasDeck = await has(p, () => { document.querySelector('#gc-root [data-act="adv"]').click(); return !!document.querySelector('#gc-root [data-act="deck"]') })
    if (!hasDeck) ok(false, 'T4 no deck builder')
    else {
      await p.evaluate(() => document.querySelector('#gc-root [data-act="deck"]').click()); await sleep(400)
      const r = await p.evaluate(() => {
        const q = (a, id) => document.querySelector(`#gc-root [data-act="${a}"][data-id="${id}"]`)
        const tap = (a, id) => q(a, id).click()
        // empty the deck
        for (let i = 0; i < 30; i++) { const b = [...document.querySelectorAll('#gc-root [data-act="deck-sub"]')].find(x => !x.disabled); if (!b) break; b.click() }
        const empty = { save: document.querySelector('#gc-root [data-act="deck-save"]').disabled, label: document.querySelector('#gc-root [data-act="deck-save"]').textContent }
        tap('deck-add', 'gc-cari'); tap('deck-add', 'gc-cari'); const copies = q('deck-add', 'gc-cari').disabled
        // expensive cards up to the budget: 2 + 6 + 6 + 6 = 20 points, then even a 1-point card is refused
        ;['gc-ramuan', 'gc-ramuan', 'gc-perisai', 'gc-perisai', 'gc-racun', 'gc-racun'].forEach(id => tap('deck-add', id))
        const pts = document.querySelector('#gc-root .gc-deck-pts').textContent
        const blocked = q('deck-add', 'gc-tebak').disabled
        // take the two poisons out again and fill to 10 with 1-point cards
        tap('deck-sub', 'gc-racun'); tap('deck-sub', 'gc-racun')
        ;['gc-tebak', 'gc-tukar', 'gc-bangkit', 'gc-panggil'].forEach(id => tap('deck-add', id))
        const full = { n: document.querySelector('#gc-root .gc-deck-n').textContent, anyAdd: [...document.querySelectorAll('#gc-root [data-act="deck-add"]')].some(b => !b.disabled), save: document.querySelector('#gc-root [data-act="deck-save"]').disabled }
        return { empty, copies, pts, blocked, full }
      })
      const ptsN = +r.pts.split(' ')[0]
      ok(r.empty.save && /Pilih 10 lagi/.test(r.empty.label) && r.copies && ptsN <= 20 && r.blocked && /^10 /.test(r.full.n) && !r.full.anyAdd && !r.full.save,
        `T4 deck rules: empty -> "${r.empty.label}" (Simpan off ${r.empty.save}); + stops at 2 copies ${r.copies}; points ${r.pts}, a 1-point card refused at the limit ${r.blocked}; 10 cards -> every + off ${!r.full.anyAdd}, Simpan on ${!r.full.save}`)
      const want = await p.evaluate(() => { const ids = []; document.querySelectorAll('#gc-root .gc-dk-tile').forEach(t => { for (let i = 0; i < +t.querySelector('.gc-dk-n').textContent; i++) ids.push(t.dataset.id) }); return ids.sort() })
      await p.evaluate(() => document.querySelector('#gc-root [data-act="deck-save"]').click()); await sleep(400)
      const chip = await p.evaluate(() => { const on = document.querySelector('#gc-root .gc-tsel.on'); return on ? on.dataset.k : null })
      await myTurn(p)
      const dealt = await p.evaluate(() => { const s = GymCard.state(), P = s.players[0]; return P.hand.concat(P.deck, P.discard).map(x => s.cards[x]).filter(id => id.indexOf('m:') !== 0).sort() })
      ok(chip === 'mine' && dealt.join() === want.join(), `T4 saved deck chosen on the team screen (${chip}); the duel deals exactly it (${dealt.length} cards, same ${dealt.join() === want.join()})`)
    }
    await p.close()
  }
  // T5 + T6 real play
  {
    const p = await openGame(390, 844)
    const okDeck = await has(p, () => !!(window.GCCards && GCCards.PRESET))
    if (!okDeck) ok(false, 'T5/T6 no tactic cards in the engine')
    else {
      await myTurn(p)
      await p.evaluate(() => { window.__fx = { chain: 0, coin: 0 }; new MutationObserver(m => m.forEach(x => x.addedNodes.forEach(n => { if (n.classList) { if (n.classList.contains('gc-chain')) __fx.chain++; if (n.classList.contains('coin')) __fx.coin++ } }))).observe(document.body, { childList: true, subtree: true }) })
      const lp0 = await p.evaluate(() => GymCard._set(st => { const P = st.players[0]; st.cards.cz1 = 'gc-segel'; P.hand.push('cz1'); P.played = 0; const A = st.players[1].active; A.status.cond = null; A.status.resist = 0; A.status.stun = 0 }) && GymCard.state().players[0].lp)
      await p.evaluate(() => GymCard.send({ type: 'playSup', card: 'cz1' })); await sleep(600)
      const t6 = await p.evaluate(() => ({ fx: window.__fx, lp: GymCard.state().players[0].lp, cond: GymCard.state().players[1].active.status.cond, held: document.querySelector('#gc-root .gc-slot.op').classList.contains('held') }))
      const price = await p.evaluate(() => GCCards.get('gc-segel').value)
      ok(t6.fx.chain >= 2 && t6.fx.coin >= 1 && lp0 - t6.lp === price && t6.cond === 'seal' && t6.held, `T6 Segel: chains ${t6.fx.chain}, coins ${t6.fx.coin}, LP ${lp0} -> ${t6.lp} (price ${price}), the other jagoan ${t6.cond} and sideways ${t6.held}`)
      await p.evaluate(() => GymCard._set(st => { const A = st.players[0].active; A.status.cond = 'sleep'; A.status.condT = 1; st.phase = 'wake' }, true)); await sleep(700)
      const q = await p.evaluate(() => ({ dlg: !!document.querySelector('#gc-root .gc-wake'), held: document.querySelector('#gc-root .gc-slot.me').classList.contains('held') }))
      await p.evaluate(() => { const a = GymCard.answer(); [...document.querySelectorAll('#gc-root .gc-wake .gc-choice')].find(x => x.dataset.v === a).click() }); await sleep(2000)
      const t5 = await p.evaluate(() => ({ phase: GymCard.state().phase, cond: GymCard.state().players[0].active.status.cond, held: document.querySelector('#gc-root .gc-slot.me').classList.contains('held') }))
      ok(q.dlg && q.held && t5.phase === 'turn' && !t5.cond && !t5.held, `T5 asleep: wake question open ${q.dlg}, card sideways ${q.held}; right answer -> awake (${t5.cond || 'no condition'}), upright ${!t5.held}, turn goes on (${t5.phase})`)
      // T9 the computer: its LP 15, mine 30, my turn ends -> it uses Jurus Pamungkas and three answers follow
      await p.waitForFunction(() => { const s = GymCard.state(); return s.active === 0 && s.phase === 'turn' && !GymCard.busy() }, { timeout: 20000 })
      await p.evaluate(() => GymCard._set(st => { const A = st.players[1].active, M = st.players[0].active
        for (const T of [M, A]) { T.status.cond = null; T.status.condT = 0; T.status.ail = null; T.status.stun = 0; T.status.resist = 0; T.status.shield = 0 }
        st.players[1].lp = GCEngine.RULES.FIN_LP; st.players[0].lp = 40; st.players[1].finUsed = false; M.hp = M.maxHp = 40; A.star = 0 }))
      const n0 = await p.evaluate(() => GymCard.state().log.length)
      await p.evaluate(() => GymCard.send({ type: 'endTurn' }))
      await p.waitForFunction(() => { const s = GymCard.state(); return (s.active === 0 && !GymCard.busy()) || s.phase === 'over' }, { timeout: 60000 })
      const t9 = await p.evaluate(n => { const s = GymCard.state(), L = s.log.slice(-60); return { used: s.players[1].finUsed, qs: L.filter(e => e.t === 'finQ' && e.p === 1).length, hit: (L.filter(e => e.t === 'attack' && e.finale)[0] || {}).raw } }, n0)
      ok(t9.used && t9.qs === 3 && typeof t9.hit === 'number', `T9 the computer at LP 10 against 40 uses it: spent ${t9.used}, ${t9.qs} answers, hit ${t9.hit}`)
    }
    ok(p.errs.length === 0, `play: no page errors (${p.errs.slice(0, 2)})`)
    await p.close()
  }
  // T7 reduced motion
  {
    const p = await openGame(390, 844, true)
    const okDeck = await has(p, () => !!(window.GCCards && GCCards.PRESET))
    if (!okDeck) ok(false, 'T7 no tactic cards in the engine')
    else {
      await myTurn(p)
      await p.evaluate(() => { window.__fx = { chain: 0 }; new MutationObserver(m => m.forEach(x => x.addedNodes.forEach(n => { if (n.classList && n.classList.contains('gc-chain')) __fx.chain++ }))).observe(document.body, { childList: true, subtree: true }) })
      await p.evaluate(() => GymCard._set(st => { const P = st.players[0]; st.cards.cz1 = 'gc-segel'; P.hand.push('cz1'); P.played = 0; const A = st.players[1].active; A.status.cond = null; A.status.resist = 0 }))
      await p.evaluate(() => GymCard.send({ type: 'playSup', card: 'cz1' })); await sleep(400)
      const t7 = await p.evaluate(() => ({ chain: __fx.chain, rot: getComputedStyle(document.querySelector('#gc-root .gc-slot.op .gk')).rotate }))
      ok(t7.rot === '90deg', `T7 reduced motion: sealed card still sideways (${t7.rot}); gentle chains ${t7.chain}`)
    }
    await p.close()
  }
} catch (e) { fail++; console.log('  ✗ gate crashed: ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)) }
await browser.close()
console.log(`qa-prd92-tactics: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
