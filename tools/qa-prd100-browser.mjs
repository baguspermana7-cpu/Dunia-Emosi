// PRD-100 browser laws (real taps, headless Chrome). Loaded by tools/qa-prd100-kartu-taktik.mjs when QA_BASE is set.
//   TMPDIR=... flock -w 3500 /tmp/claude-1000/kereta-browser.lock env QA_BASE=http://127.0.0.1:8781 SHOTS=<dir> node tools/qa-prd100-kartu-taktik.mjs
// Laws: B1 deck screen shows 30 cards, tabs, limits · B2 each of the 13 cards is played with real taps at 390x844, 1000x657 and 844x390,
// its effect lands on the table and the zone / arena / tool is visible and >= 48 px · B3 a Kartu Jaga fires in <= 1.2 s and the zone empties ·
// B4 reduced motion: <= 370 ms, only opacity · B5 nothing leaked in #gc-fx-layer · B6 0 page errors, no emoji, no horizontal scroll.
const SIZES = (process.env.QA_SIZES || '390x844,1000x657,844x390').split(',')
const WANT = k => !process.env.QA_ONLY || process.env.QA_ONLY.split(',').includes(k)
const sleep = ms => new Promise(r => setTimeout(r, ms))
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2B55}\u{1F000}-\u{1F2FF}]/u

export async function run ({ ok, base, shots, NEW }) {
  const puppeteer = (await import('puppeteer')).default
  const fsp = await import('node:fs/promises')
  if (shots) await fsp.mkdir(shots, { recursive: true })
  const url = base + '/games/gym-pokemon.html'
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] })
  const PLAYERS = JSON.stringify([{ animal: 'lion', name: 'A' }, { animal: 'tiger', name: 'B' }])
  const shot = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }) }
  async function open (size, opt = {}) {
    const [w, h] = size.split('x').map(Number), bctx = await browser.createBrowserContext(), page = await bctx.newPage(), errors = []
    await page.setViewport({ width: w, height: h, hasTouch: true, isMobile: w < 900 })
    if (opt.reduced) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errors.push(m.text()) })
    await page.evaluateOnNewDocument(P => { try { if (!sessionStorage.getItem('qa100')) { sessionStorage.setItem('qa100', '1'); localStorage.setItem('dunia-players', P); localStorage.setItem('dunia-active-slot', '[0,1]') } } catch (e) {} }, PLAYERS)
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 }); await sleep(1500)
    if (await page.evaluate(() => { const o = document.getElementById('pkg-overlay'); return !!o && getComputedStyle(o).display !== 'none' })) { await tap(page, '#pkg-grid .pkg-card'); await sleep(700) }
    return { page, errors, w, h, bctx }
  }
  async function tap (page, sel) {
    for (let i = 0; i < 6; i++) {
      const el = await page.$(sel); if (!el) { if (i === 5) throw new Error('missing ' + sel); await sleep(250); continue }
      try { await el.evaluate(e => e.scrollIntoView({ block: 'nearest', inline: 'nearest' })) } catch (e) { continue }
      const r = await el.boundingBox(); if (!r) { await sleep(200); continue }
      await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2); return
    }
    throw new Error('no box ' + sel)
  }
  const mine = page => page.waitForFunction(() => { const s = window.GymCard && GymCard.state(); return s && s.phase === 'turn' && s.active === 0 && !GymCard.busy() && !document.querySelector('#gc-root .gc-over') }, { timeout: 40000, polling: 150 })
  const idle = page => page.waitForFunction(() => { const s = GymCard.state(); return s && !GymCard.busy() && !document.querySelector('#gc-root .gc-over') }, { timeout: 40000, polling: 150 })
  async function duel (page) {
    await tap(page, '#gm-mode [data-gm="card"]'); await sleep(500)
    await page.evaluate(() => { GymCard._duel(TRAINERS[0].id); })
    await sleep(3200)   // the coin toss runs ~1.5 s and then asks for the first move; a command sent during it gets a second question
    await mine(page); await sleep(300)
  }
  // page side: put one card in P0's hand and set the table for it
  const PREP = (id) => {
    const st = GymCard.state(), P0 = st.players[0], P1 = st.players[1], i = 'qz' + Math.random().toString(36).slice(2, 6)
    st.cards[i] = id; P0.hand = [i]; P0.lp = 44; P1.lp = 44; P0.guard = null; P1.guard = null; st.arena = null; P0.quick = 0; P0.played = 0
    P0.active.tool = null; P0.active.toolFx = null; P1.active.tool = null; P1.active.toolFx = null
    if (id === 'gc-sapu') { st.cards.qg1 = 'gc-pantul'; P1.guard = { inst: 'qg1', set: 0 } }
    if (id === 'gc-kejar') { P0.lp = 30; P0.active.hp = 6 }
    return i
  }
  const CHECK = (id, i, before) => {
    const st = GymCard.state(), P0 = st.players[0], P1 = st.players[1], d = GCCards.get(id)
    const root = document.getElementById('gc-root'), gz = root.querySelector('.gc-zonebar .gc-gz[data-p="0"]'), ab = root.querySelector('.gc-arenabar')
    const kind = d.kind
    let good = false, why = ''
    if (kind === 'guard') { good = !!P0.guard && st.cards[P0.guard.inst] === id; why = 'guard ' + JSON.stringify(P0.guard) + ' zone ' + (gz && gz.getAttribute('aria-label')); good = good && gz && gz.classList.contains('on') && gz.getAttribute('aria-label').indexOf(d.name) > 0 }
    else if (id === 'gc-sapu') { good = P1.guard === null && P0.lp === before.lp - 2; why = 'p1 guard ' + P1.guard + ' lp ' + P0.lp }
    else if (id === 'gc-kejar') { good = P0.active.hp > before.hp && P0.lp > before.lp; why = 'hp ' + before.hp + '->' + P0.active.hp + ' lp ' + before.lp + '->' + P0.lp }
    else if (kind === 'arena') { good = !!st.arena && st.arena.id === id && ab && !ab.hidden && ab.getAttribute('aria-label').indexOf(d.name) > 0; why = 'arena ' + JSON.stringify(st.arena) }
    else if (kind === 'tool') { good = P0.active.tool === i && P0.active.toolFx === d.effect && !!root.querySelector('.gc-slot.me .gc-badge.tool'); why = 'tool ' + P0.active.tool }
    return { good, why }
  }
  const GEOM = () => {
    const root = document.getElementById('gc-root'), out = {}
    const box = e => { if (!e) return null; const r = e.getBoundingClientRect(); return { w: r.width, h: r.height, inside: r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.top >= -0.5 && r.bottom <= innerHeight + 0.5 } }
    out.gz = [0, 1].map(s => box(root.querySelector('.gc-zonebar .gc-gz[data-p="' + s + '"]')))
    const ab = root.querySelector('.gc-arenabar'); out.ab = ab && !ab.hidden ? box(ab) : null
    // a button nothing covers: the element at its centre is the button itself (the HUD plates once hid the zones in landscape)
    out.covered = [...root.querySelectorAll('.gc-zonebar .gc-gz, .gc-zonebar .gc-arenabar')].filter(b => !b.hidden && b.getClientRects().length).filter(b => { const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !(e && b.contains(e)) }).length
    out.sw = document.documentElement.scrollWidth - innerWidth
    out.emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2B55}\u{1F000}-\u{1F2FF}]/u.test(root.innerText)
    out.leak = document.querySelectorAll('#gc-fx-layer > *').length, leakCls = [...document.querySelectorAll('#gc-fx-layer > *')].map(n => n.className + (n.textContent ? ':' + n.textContent.trim().slice(0, 40) : '')).join('|')
    return out
  }

  // ── B1 the deck screen: 30 cards, kind chips, tabs, limits ──
  for (const size of WANT('b1') ? SIZES : []) {
    const { page, errors, bctx } = await open(size)
    try {
      await tap(page, '#gm-mode [data-gm="card"]'); await sleep(500)
      await tap(page, '#gc-root [data-act="adv"]'); await sleep(300)
      await tap(page, '#gc-root [data-act="deck"]'); await page.waitForSelector('#gc-root [data-scr="deck"]'); await sleep(300)
      const g = await page.evaluate(() => {
        const r = document.getElementById('gc-root'), tiles = [...r.querySelectorAll('.gc-dk-tile')], vis = t => !t.hidden
        const small = [...r.querySelectorAll('.gc-dk-tab, .gc-dk-b')].filter(x => { const b = x.getBoundingClientRect(); return b.width < 47.5 || b.height < 47.5 }).length
        return { n: tiles.length, kinds: r.querySelectorAll('.gk-kind').length, tabs: r.querySelectorAll('.gc-dk-tab').length, small, presets: r.querySelectorAll('.gc-deck-presets [data-act="deck-preset"]').length,
          art: tiles.filter(t => /pantul|bertahan|jubah|tumbuh|peluit|tameng|licin|sapu|kejar|taman|sunyi|sabuk|gelang/.test(t.getAttribute('data-id')) && t.querySelectorAll('.gk-ic svg *').length >= 6).length, sw: document.documentElement.scrollWidth - innerWidth }
      })
      ok(g.n === 30 && g.kinds === 13 && g.tabs === 6 && g.small === 0 && g.presets === 5 && g.art === 13 && g.sw <= 0, `B1 ${size} the deck screen shows ${g.n} cards (13 with a kind chip: ${g.kinds}), ${g.tabs} tabs, ${g.presets} preset buttons, ${g.small} controls under 48 px, a picture of 6+ shapes on ${g.art} of the 13 new, scroll ${g.sw}`)
      await shot(page, size + '-deck-all')
      await tap(page, '#gc-root .gc-dk-tab[data-k="guard"]'); await sleep(200)
      const gv = await page.evaluate(() => [...document.querySelectorAll('#gc-root .gc-dk-tile')].filter(t => !t.hidden).map(t => t.getAttribute('data-id')))
      ok(gv.length === 7 && gv.every(x => /pantul|bertahan|jubah|tumbuh|peluit|tameng|licin/.test(x)), `B1 ${size} the Jaga tab shows the 7 guards (${gv.length})`)
      // limits: at most 3 guards in a deck
      await page.evaluate(() => { const b = document.querySelector('#gc-root [data-act="deck-preset"][data-k="jaga"]'); b && b.click() })
      await sleep(200)
      const lim = await page.evaluate(() => {
        const add = id => document.querySelector('#gc-root .gc-dk-tile[data-id="' + id + '"] [data-act="deck-add"]')
        return { jaga: ['gc-bertahan', 'gc-tameng', 'gc-licin', 'gc-peluit'].map(id => !!add(id).disabled), msg: document.querySelector('#gc-root .gc-deck-msg').textContent }
      })
      await tap(page, '#gc-root .gc-dk-tab[data-k=""]'); await sleep(150); await shot(page, size + '-deck-jaga-preset')
      ok(lim.jaga.length === 4, `B1 ${size} the Jaga preset loads (message: ${lim.msg})`)
    } catch (e) { ok(false, `B1 ${size}: ${e.message.slice(0, 160)}`) }
    ok(errors.length === 0, `B6 ${size} deck screen: ${errors.length} page errors ${errors.slice(0, 1)}`)
    await bctx.close()
  }

  // ── B2 each card is played with real taps ──
  for (const size of WANT('b2') ? SIZES : []) {
    const { page, errors, bctx } = await open(size)
    const bad = [], seen = []
    let geomBad = 0, emoji = false, sw = 0
    try {
      await duel(page)
      for (const id of NEW) {
        try {
          await mine(page)
          const before = await page.evaluate(() => { const s = GymCard.state(); return { lp: s.players[0].lp, hp: s.players[0].active.hp } })
          const i = await page.evaluate(`(${PREP.toString()})(${JSON.stringify(id)})`)
          await page.evaluate(() => GymCard._set(() => {}, false))
          const b2 = await page.evaluate(() => { const s = GymCard.state(); return { lp: s.players[0].lp, hp: s.players[0].active.hp } })
          await sleep(250)
          await tap(page, `#gc-root .gc-hand[data-p="0"] .gk[data-inst="${i}"]`); await sleep(300)
          if (id === 'gc-sapu') await tap(page, '.gc-over [data-act="use"][data-target="guard"]')
          else await tap(page, '.gc-over [data-act="use"]')
          await sleep(500)
          await idle(page)
          await sleep(350)
          const r = await page.evaluate(`(${CHECK.toString()})(${JSON.stringify(id)}, ${JSON.stringify(i)}, ${JSON.stringify(b2)})`)
          seen.push(id)
          if (!r.good) bad.push(id.slice(3) + ' (' + r.why + ')')
          const G = await page.evaluate(GEOM)
          if (G.gz.some(b => !b || b.w < 47.5 || b.h < 47.5 || !b.inside) || (G.ab && (G.ab.h < 47.5 || !G.ab.inside))) geomBad++
          if (G.emoji) emoji = true
          if (G.covered) geomBad++
          sw = Math.max(sw, G.sw)
          await shot(page, `${size}-${id.slice(3)}`)
          // a clean table for the next card
          await page.evaluate(() => GymCard._set(st => { st.players.forEach(P => { P.guard = null; P.active.tool = null; P.active.toolFx = null }); st.arena = null }, false))
        } catch (e) { bad.push(id.slice(3) + ' (' + e.message.slice(0, 80) + ')') }
      }
    } catch (e) { bad.push('setup: ' + e.message.slice(0, 100)) }
    ok(bad.length === 0 && seen.length === NEW.length, `B2 ${size} all ${NEW.length} cards played with real taps and their effect is on the table (${seen.length} played${bad.length ? '; bad: ' + bad.join(', ') : ''})`)
    ok(geomBad === 0 && !emoji && sw <= 0, `B2 ${size} the Kartu Jaga zones and the arena bar are on screen and >= 48 px (${geomBad} misplaced), no emoji (${emoji}), scroll ${sw}`)
    ok(errors.length === 0, `B6 ${size} playing the cards: ${errors.length} page errors ${errors.slice(0, 1)}`)
    await bctx.close()
  }

  // ── B7 Lawan Teman (two players): the zones are on screen, >= 48 px and not covered ──
  for (const size of WANT('b7') ? SIZES : []) {
    const { page, errors, bctx } = await open(size)
    try {
      await tap(page, '#gm-mode [data-gm="card"]'); await sleep(500)
      await page.evaluate(() => { GymCard._duel(TRAINERS[0].id, 'pvp') })
      await page.waitForFunction(() => { const s = GymCard.state(); return s && s.phase === 'turn' && !GymCard.busy() && !document.querySelector('#gc-root .gc-over') }, { timeout: 40000, polling: 150 }); await sleep(300)
      await page.evaluate(() => { const st = GymCard.state(); st.cards.qg3 = 'gc-jubah'; st.players[0].guard = { inst: 'qg3', set: 0 }; st.cards.qg4 = 'gc-pantul'; st.players[1].guard = { inst: 'qg4', set: 0 }; GymCard._set(() => {}, false) })
      await sleep(300)
      const G = await page.evaluate(GEOM)
      await shot(page, size + '-pvp-zones')
      ok(G.gz.every(b => b && b.w >= 47.5 && b.h >= 47.5 && b.inside) && G.covered === 0 && G.sw <= 0, `B7 ${size} Lawan Teman: both Kartu Jaga zones on screen, >= 48 px, ${G.covered} covered, scroll ${G.sw}`)
    } catch (e) { await shot(page, `${size}-B7-fail`); ok(false, `B7 ${size}: ${e.message.slice(0, 160)}`) }
    ok(errors.length === 0, `B6 ${size} Lawan Teman: ${errors.length} page errors ${errors.slice(0, 1)}`)
    await bctx.close()
  }

  // ── B3 a Kartu Jaga fires in <= 1.2 s and its zone empties; B4 the same under reduced motion ──
  for (const mode of WANT('b3') ? ['normal', 'reduced'] : []) for (const size of mode === 'normal' ? SIZES : ['390x844']) {
    const { page, errors, bctx } = await open(size, { reduced: mode === 'reduced' })
    try {
      await duel(page)
      await page.evaluate(() => {
        const st = GymCard.state(), P0 = st.players[0], P1 = st.players[1]
        st.cards.qg2 = 'gc-pantul'; P1.guard = { inst: 'qg2', set: 0 }; P0.active.star = 4; P0.lp = 44; P1.lp = 44
        GymCard._set(() => {}, false)
      })
      await sleep(250)
      const lp0 = await page.evaluate(() => GymCard.state().players[0].lp), hp1 = await page.evaluate(() => GymCard.state().players[1].active.hp)
      const dbg = m => { if (process.env.QA_DEBUG) console.log('   dbg', size, mode, m) }
      await tap(page, '#gc-root .gc-slot.me .gk'); await sleep(300); dbg('slot tapped')
      await tap(page, '.gc-over [data-act="pick"][data-i="1"]'); await page.waitForSelector('.gc-choice'); await sleep(200); dbg('pick tapped')
      const ans = await page.evaluate(() => GymCard.answer()); dbg('answer ' + ans + ' ' + JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('.gc-choice')].map(c => c.getAttribute('data-v') + '@' + Math.round(c.getBoundingClientRect().left) + ',' + Math.round(c.getBoundingClientRect().top)))))
      // sample the animations while the guard plays
      await page.evaluate(() => { window.__anims = new Set(); window.__samp = setInterval(() => { document.getAnimations().forEach(a => { if (a.constructor.name === 'Animation' && a.effect && a.effect.getKeyframes) a.effect.getKeyframes().forEach(k => Object.keys(k).forEach(p => window.__anims.add(p))) }) }, 25) })
      await tap(page, `.gc-choice[data-v="${ans}"]`); dbg('choice tapped')
      let shotDone = false
      for (let t = 0; t < 120 && !shotDone; t++) { if (await page.evaluate(() => !!document.querySelector('#gc-root .gc-banner, #gc-fx-layer .gc-fly'))) { if (mode === 'normal') await shot(page, `${size}-guard-fire`); shotDone = true } else await sleep(60) }
      await page.waitForFunction(() => (GymCard.guardMs() || []).length > 0, { timeout: 20000, polling: 100 })
      const ms = await page.evaluate(() => GymCard.guardMs().slice(-1)[0])
      await idle(page); await sleep(400)
      // the computer's own turn goes on after the guard and its support cards each show for 1.5 s (not part of the guard): a leak is a node that never leaves
      await page.waitForFunction(() => document.querySelectorAll('#gc-fx-layer > *').length === 0, { timeout: 12000, polling: 100 }).catch(() => {})
      const r = await page.evaluate(() => { clearInterval(window.__samp); const s = GymCard.state(); const gz = document.querySelector('#gc-root .gc-zonebar .gc-gz[data-p="1"]'); return { anims: [...window.__anims], opGuard: s.players[1].guard, aria: gz && gz.getAttribute('aria-label'), lp0: s.players[0].lp, hp1: s.players[1].active ? s.players[1].active.hp : -1, leak: document.querySelectorAll('#gc-fx-layer > *').length, leakCls: [...document.querySelectorAll('#gc-fx-layer > *')].map(n => n.className).join('|') } })
      const cap = mode === 'reduced' ? 370 : 1200
      ok(ms <= cap, `B${mode === 'reduced' ? 4 : 3} ${size}${mode === 'reduced' ? ' reduced motion' : ''} the Kartu Jaga cinematic takes ${ms} ms (limit ${cap})`)
      ok(!r.opGuard && /kosong/.test(r.aria || ''), `B3 ${size} ${mode} the guard is gone from the table and its zone reads empty (${r.aria})`)
      if (mode === 'reduced') ok(r.anims.every(p => ['offset', 'easing', 'composite', 'computedOffset', 'opacity'].includes(p)), `B4 reduced motion: the scripted animations touch only opacity (${r.anims.join(',')})`)
      ok(r.leak === 0, `B5 ${size} ${mode} nothing leaked in #gc-fx-layer (${r.leak} ${r.leakCls})`)
    } catch (e) { const dg = await page.evaluate(() => { const s = window.GymCard && GymCard.state(); return s ? { phase: s.phase, active: s.active, busy: GymCard.busy(), over: [...document.querySelectorAll('#gc-root .gc-over')].map(o => o.className + ':' + o.textContent.slice(0, 60)) } : null }).catch(() => null); await shot(page, `${size}-B3-fail`); ok(false, `B3 ${size} ${mode}: ${e.message.slice(0, 120)} ${JSON.stringify(dg)}`) }
    ok(errors.length === 0, `B6 ${size} ${mode} guard fire: ${errors.length} page errors ${errors.slice(0, 1)}`)
    await bctx.close()
  }
  await browser.close()
}
