;(function (root) {
  'use strict'

  // PRD-103 phase 1: the Tantangan card of Bengkel Balok. One bar above the paper (never over the building) with the
  // target picture, one short sentence, the big number, and the buttons Periksa, Lewati and Petunjuk. The rules live in
  // bengkel-tantangan.js (pure); this file only shows a card, asks that module whether the paper answers it, and keeps
  // the child's progress. Nothing here is a timer, a score or a "wrong" screen: a miss says how far off, and hints
  // arrive after 2, 3 and 4 attempts (a Periksa tap, or 20 s without a change on a paper that has blocks).
  // host (given by bengkel-balok.js): T, state(), notice(), say(), tone(), reduced(), kick(), fx(kind,x,y,w,h),
  //   chip(text, cells), award(id), emit(type, payload), today(), load(), save(text), toolLit(id, on)
  const SCALE = [0, 2, 4, 5, 7, 9, 11]

  function create(host) {
    const T = host.T, $ = id => document.getElementById(id)
    let bar = null, pic = null, canvas = null, ctx = null   // the bar is built on the first card, so a page that never opens Tantangan carries none of it
    let progress = T.restore(host.load()), card = null, baseline = [], phase = 'closed', attempts = 0, hint = 0, hintsUsed = 0
    let started = 0, stable = 0, idle = 0, idleMs = 20000, lastJoin = null, ghost = null, counting = null, outcome = null, lit = 0, countTimer = 0, lastLevelUp = false, served = 0

    const toolsOf = n => card.family === 'gabung' ? (n === 1 ? ['wajah'] : n === 2 ? ['menara'] : []) : (n === 1 ? ['stamp'] : [])
    function lightTools(n) { for (const id of ['stamp', 'wajah', 'menara']) host.toolLit(id, n ? toolsOf(n).includes(id) : false) }
    const paint = () => T.paint(ctx, card, canvas.width, canvas.height, lit)
    const save = () => host.save(JSON.stringify(progress))
    const setText = (id, text) => { const e = $(id); if (e.textContent !== text) e.textContent = text }

    function mount() {
      if (bar) return
      bar = document.createElement('section'); bar.id = 'tantang-kartu'; bar.className = 'tk'; bar.setAttribute('aria-label', 'Kartu tantangan'); bar.hidden = true
      bar.innerHTML = '<button id="tk-pic" class="tk-pic" type="button" aria-label="Gambar target, ketuk untuk menghitung"><canvas width="336" height="208" aria-hidden="true"></canvas></button>' +
        '<div class="tk-text"><p id="tk-say"></p><p id="tk-hint"></p></div><strong id="tk-num"></strong>' +
        '<div class="tk-btns"><button id="tk-check" type="button"></button><button id="tk-skip" type="button"></button><button id="tk-help" type="button"></button></div>'
      document.querySelector('main').insertBefore(bar, document.querySelector('main').firstChild)
      pic = $('tk-pic'); canvas = pic.querySelector('canvas'); ctx = canvas.getContext('2d')
      pic.onclick = count; $('tk-check').onclick = check; $('tk-skip').onclick = skip; $('tk-help').onclick = () => showHint(Math.min(3, hint + 1))
    }
    function stopCount() { clearInterval(countTimer); countTimer = 0; counting = null; lit = 0; if (card) paint() }
    function count() {
      if (!card || phase === 'closed') return
      clearInterval(countTimer)
      const n = card.prompt.numerals, step = n > 20 ? 90 : 160, t = performance.now()
      counting = { n, t }; lit = 0
      let k = 0
      countTimer = setInterval(() => {
        lit = ++k; paint(); host.tone(262 * Math.pow(2, (Math.floor((k - 1) / 7) * 12 + SCALE[(k - 1) % 7]) / 12 % 3)); host.kick(400)
        if (k >= n) { clearInterval(countTimer); countTimer = 0; setTimeout(() => { if (counting && counting.t === t) { counting = null; lit = 0; paint() } }, 700) }
      }, step)
      host.say(n + '')
    }

    function reset() { clearTimeout(stable); clearTimeout(idle); stopCount(); ghost = null; lightTools(0); pic.classList.remove('big') }
    function render() {
      if (!bar) return
      bar.hidden = phase === 'closed'
      if (phase === 'closed') { $('tantang').setAttribute('aria-pressed', 'false'); return }
      $('tantang').setAttribute('aria-pressed', 'true')
      const done = phase === 'done'
      setText('tk-say', done ? T.UI.done : card.prompt.words)
      setText('tk-num', String(card.prompt.numerals))
      setText('tk-hint', done ? (lastLevelUp ? T.UI.lvlUp : '') : hint ? card.hints[hint - 1] : '')
      setText('tk-check', done ? T.UI.again : T.UI.check); setText('tk-skip', done ? T.UI.stop : T.UI.skip); setText('tk-help', T.UI.help)
      $('tk-help').hidden = done
      pic.classList.toggle('big', hint >= 2 && !done)
      paint()
    }

    function open(next) {
      mount(); reset(); card = next; baseline = T.baselineOf(host.state()); phase = 'open'; attempts = 0; hint = 0; hintsUsed = 0; started = performance.now(); lastJoin = null; outcome = null; lastLevelUp = false
      bar.classList.remove('in'); void bar.offsetWidth; bar.classList.add('in')
      render(); host.say(card.prompt.words); armIdle()
    }
    // the next card; never the one on the bar now (a seeded draw: the same child count and serve count give the same card)
    function nextCard(avoid) {
      let c = null
      for (let i = 0; i < 8 && (!c || c.key === avoid); i++) c = T.pick(progress, host.today(), T.rng(progress.n * 7919 + (served++) * 104729 + 17))
      return c
    }
    function start(key) { const c = key ? T.cardFromKey(key) : nextCard(); if (c) open(c); return !!c }
    function close() { reset(); phase = 'closed'; card = null; render() }

    function armIdle() {
      clearTimeout(idle)
      if (phase !== 'open' || !host.state().stamps.length) return
      idle = setTimeout(() => { if (phase !== 'open') return; attempts++; moreHints(); armIdle() }, idleMs)
    }
    function moreHints() { const want = Math.min(3, Math.max(0, attempts - 1)); while (hint < want) showHint(hint + 1) }
    function showHint(n) {
      if (phase !== 'open' || n <= hint || n > 3) return
      hint = n; hintsUsed = n
      lightTools(n)
      if (n >= 2) count()
      if (n >= 3) ghost = T.nextCell(host.state(), card, baseline)
      render(); host.say(card.hints[n - 1])
    }

    function verdict() { return T.check(host.state(), card, baseline, lastJoin) }
    function evaluate(manual) {
      if (phase !== 'open') return
      const v = verdict()
      if (v.ok) return finish(v)
      if (manual) { host.notice(v.say); host.say(v.say) }
    }
    function finish(v) {
      clearTimeout(stable); clearTimeout(idle)
      const kind = T.outcomeOf({ skipped: false, hintsUsed })
      outcome = kind; phase = 'done'
      const rec = T.record(progress, card, kind, host.today())
      progress = rec.progress; save(); lastLevelUp = rec.change > 0
      host.emit('answer', T.event(card, kind, Math.max(1, attempts), hintsUsed, Math.round(performance.now() - started)))
      const g = card.goal
      host.chip(card.family === 'hitung' ? g.n + ' balok' : card.family === 'susun' ? g.p + ' x ' + g.q + ' = ' + card.prompt.numerals : g.a + ' + ' + g.b + ' = ' + card.prompt.numerals, v.cells)
      if (!host.reduced()) {
        const xs = v.cells.map(c => c[0]), ys = v.cells.map(c => c[1])
        if (xs.length) host.fx('sparkle', Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs) + 1, Math.max(...ys) - Math.min(...ys) + 1)
      }
      ;[523, 659, 784].forEach((f, i) => setTimeout(() => host.tone(f), 60 + i * 80))
      host.notice('Tantangan selesai!'); host.say('Tantangan selesai')
      host.award('tantangan_pertama')
      if (rec.first) host.award('tantang_' + card.family)
      if (rec.change > 0) host.award('tantang_' + card.family + '_' + rec.to)
      lightTools(0); ghost = null; stopCount(); render(); host.kick(1600)
    }

    // the paper changed: judge it once the hands stop for 600 ms, so passing through the number does not finish the card
    function changed() {
      if (phase !== 'open') return
      clearTimeout(stable); stable = setTimeout(() => evaluate(false), 600)
      if (hint >= 3) ghost = T.nextCell(host.state(), card, baseline)
      armIdle()
    }
    function joined(j) { if (phase !== 'open') return; lastJoin = { parts: j.parts, cells: j.cells.map(c => [c.x, c.y]) }; evaluate(false) }

    function check() {
      if (phase === 'done') return start()
      if (phase !== 'open') return
      attempts++; evaluate(true)
      if (phase === 'open') moreHints()
    }
    function skip() {
      if (phase === 'done') return close()
      if (phase !== 'open') return
      const rec = T.record(progress, card, 'lewat', host.today()); progress = rec.progress; save()
      host.emit('answer', T.event(card, 'lewat', Math.max(1, attempts), hintsUsed, Math.round(performance.now() - started)))
      host.notice(T.UI.skipped); host.say(T.UI.skipped)
      open(nextCard(card.key))
    }
    // the Main menu entry: first press opens a card, a later press moves on to another without a result
    function press() { if (phase === 'open') open(nextCard(card.key)); else start() }

    function draw(c, camera) {
      if (!ghost || phase !== 'open') return
      const z = camera.zoom, x = camera.x + ghost.x * z, y = camera.y + ghost.y * z
      c.save(); c.fillStyle = 'rgba(242, 193, 78, .22)'; c.fillRect(x, y, z, z)
      c.strokeStyle = '#b8861b'; c.lineWidth = 3; c.setLineDash([7, 5]); c.strokeRect(x + 2, y + 2, z - 4, z - 4); c.restore()
    }

    return {
      start, press, close, changed, joined, draw,
      text: () => phase === 'open' ? card.prompt.words : '',
      progress: () => JSON.parse(JSON.stringify(progress)),
      idle: ms => { idleMs = Math.max(100, ms | 0); armIdle() },
      state: () => ({ open: phase !== 'closed', key: card ? card.key : '', phase, hint, attempts, counting: !!counting, ghost: ghost && { ...ghost }, outcome, level: card ? card.level : 0, family: card ? card.family : '' })
    }
  }
  root.BengkelTantanganUI = { create }
})(globalThis)
