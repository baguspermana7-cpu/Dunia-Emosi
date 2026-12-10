/* PRD-59B §3 the Abu Dhabi driving theory page. Bank: uae-sim-bank.js (UAESim). Engines: uae-quiz.js (UAEQuiz),
   uae-flow.js (UAEFlow, licence steps). Signs: uae-signs.js. Saving: key 'dunia-uae-sim-v1', PRD-59B §4.3. */
(function () {
  'use strict'
  var B = window.UAESim, Q = window.UAEQuiz, F = window.UAEFlow, KEY = UAEStore.KEYS.sim
  var saved = Q.migrate(UAEStore.read(KEY, {}))
  saved.process = saved.process || { steps: {} }
  var $ = function (id) { return document.getElementById(id) }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }
  var STAGE = { baru: 'Baru', belajar: 'Belajar', dikuasai: 'Dikuasai' }, STATUS = { todo: 'Belum', doing: 'Sedang', done: 'Selesai' }
  var byId = {}; B.questions.forEach(function (q) { byId[q.id] = q })
  function persist() { UAEStore.write(KEY, saved) }
  // English only when the quiz is set to it, or when the whole site is in English (PRD-59 L23)
  function en() { return !!(run && run.enOnly) || saved.lang === 'en' || !!(window.UAEI18N && window.UAEI18N.lang === 'en') }
  function show(v) { ['v-home', 'v-quiz', 'v-result', 'v-process', 'v-signs'].forEach(function (x) { $(x).hidden = x !== v }); window.scrollTo(0, 0) }
  function topicTitle(id) { var t = B.topics.filter(function (x) { return x.id === id })[0]; return t ? t.title : id }
  function bi(o) { return en() ? esc(o.en) : esc(o.id) + '<span class="u-en" lang="en">' + esc(o.en) + '</span>' }
  function rp(n) { return 'Rp ' + Math.round(n).toLocaleString('id-ID') }

  // ---------- home ----------
  function renderHome() {
    $('q-timer').hidden = true
    $('lang-iden').setAttribute('aria-pressed', String(!en())); $('lang-en').setAttribute('aria-pressed', String(en()))
    var f = B.format
    // PRD-65F F8: what the cited source states is shown as checked; what it does not state is labelled an estimate
    $('exam-desc').textContent = f.count + ' soal, lulus bila benar ' + f.pass + ' atau lebih. Waktu ' + f.minutes + ' menit' + (f.minutesVerified ? '.' : ' (perkiraan).')
    $('exam-src').innerHTML = f.verified ? 'Format dari <a class="u-srcl" href="' + esc(f.source) + '" target="_blank" rel="noopener">' + esc(f.sourceName || 'sumber ini') + '</a>, dicek ' + esc(f.asOf) + ': ' + f.count + ' soal, lulus ' + f.pass + '. ' + esc(f.note || '') : 'Perkiraan format: ' + esc(f.note || '')
    var pz = saved.paused
    $('btn-resume').hidden = !pz
    if (pz) $('btn-resume').textContent = 'Lanjutkan ujian (' + pz.picks.filter(function (x) { return x != null }).length + ' dari ' + pz.ids.length + ' terjawab)'
    var r = Q.readiness(B, saved), h = saved.history
    $('ready-pct').textContent = Math.round(r.pct * 100) + '%'
    $('ready-bar').style.setProperty('--p', r.pct)
    var fresh = !h.length && !Object.keys(saved.q || {}).length
    $('ready-text').textContent = r.ready ? 'Siap ujian: 3 ujian terakhir lulus dan semua topik di atas 60 persen.' : fresh ? 'Mulai dari latihan per topik, lalu ujian simulasi.' : 'Perlu latihan: ' + r.weakestTitle + '.'
    // PRD-69B: the one next action, in the readiness card
    var go = $('ready-go')
    if (r.ready) { go.dataset.act = 'exam'; go.textContent = 'Mulai ujian simulasi' }
    else { go.dataset.act = 'topic'; go.dataset.topic = fresh ? B.topics[0].id : r.weakest; go.textContent = fresh ? 'Mulai latihan' : 'Latih topik terlemah' }
    $('topics').innerHTML = B.topics.map(function (t) {
      var s = Q.topicState(B, saved, t.id)
      return '<button type="button" class="u-btn u-topic" data-act="topic" data-topic="' + t.id + '"><span class="u-topic-main"><span>' + esc(t.title) + '</span><span class="u-tag u-stage-' + s.stage + '">' + STAGE[s.stage] + '</span></span>' +
        '<span class="u-muted u-small">dikuasai ' + s.mastered + ' dari ' + s.n + (s.pct == null ? '' : ', ' + Math.round(s.pct * 100) + '% benar') + '</span><span class="u-progress"><i style="--p:' + (s.n ? s.mastered / s.n : 0) + '"></i></span></button>'
    }).join('')
    var wrong = Q.wrongList(B, saved)
    $('btn-wrong').disabled = !wrong.length
    $('btn-wrong').textContent = 'Ulang soal yang salah (' + wrong.length + ')'
    var pp = F.progress(B.process.steps, saved.process)
    $('proc-stat').textContent = pp.done + ' dari ' + pp.n + ' langkah selesai'
    renderJourney(r)
    var hh = h.slice(-8).reverse()
    $('hist').innerHTML = hh.length ? '<table class="u-hist"><thead><tr><th>Tanggal</th><th>Nilai</th><th>Hasil</th></tr></thead><tbody>' + hh.map(function (x) {
      return '<tr><td>' + esc(x.date) + '</td><td>' + x.score + ' / ' + x.total + '</td><td>' + (x.pass ? 'Lulus' : 'Belum lulus') + '</td></tr>'
    }).join('') + '</tbody></table>' : '<p class="u-muted">Belum ada ujian simulasi.</p>'
    show('v-home')
  }

  // PRD-59B §9 the whole journey on one screen: stages, steps with status, exam categories with their level
  function renderJourney(r) {
    var P = B.process, steps = P.steps, num = {}, byStep = {}
    steps.forEach(function (s, i) { num[s.id] = i + 1; byStep[s.id] = s })
    var pp = F.progress(steps, saved.process), nx = F.next(steps, saved.process)
    $('journey-sum').textContent = pp.done + ' dari ' + pp.n + ' langkah selesai, kesiapan ujian teori ' + Math.round(r.pct * 100) + ' persen.' + (nx ? ' Berikutnya: langkah ' + num[nx] + ', ' + byStep[nx].title + '.' : '')
    $('journey').innerHTML = (P.stages || []).map(function (g, gi) {
      var done = g.steps.filter(function (id) { return F.state(saved.process, id).status === 'done' }).length
      return '<li class="u-jstage" data-done="' + (done === g.steps.length) + '"><div class="u-jstage-head"><span class="u-jstage-n">Tahap ' + (gi + 1) + '</span><h3>' + esc(g.title) + '</h3><span class="u-muted u-small">' + done + ' dari ' + g.steps.length + ' selesai</span></div>' +
        '<span class="u-progress"><i style="--p:' + (done / g.steps.length) + '"></i></span><ol class="u-jsteps">' + g.steps.map(function (id) {
          var s = byStep[id], st = F.state(saved.process, id).status, wait = st !== 'done' && F.blockedBy(steps, saved.process, id).length
          var k = st === 'done' ? 'done' : st === 'doing' ? 'doing' : wait ? 'wait' : 'todo', lab = { done: 'Selesai', doing: 'Sedang', wait: 'Menunggu', todo: 'Belum' }[k]
          var cats = id === 'theory' ? '<ul class="u-jcats" aria-label="Kategori ujian teori">' + B.topics.map(function (t) {
            var ts = Q.topicState(B, saved, t.id)
            return '<li><button type="button" class="u-jcat" data-act="topic" data-topic="' + t.id + '"><span>' + esc(t.title) + '</span><span class="u-tag u-stage-' + ts.stage + '">' + STAGE[ts.stage] + '</span><span class="u-progress"><i style="--p:' + (ts.n ? ts.mastered / ts.n : 0) + '"></i></span></button></li>'
          }).join('') + '</ul>' : ''
          return '<li class="u-jstep' + (id === nx ? ' is-next' : '') + '" data-k="' + k + '"><button type="button" class="u-jstep-btn" data-act="pgo" data-id="' + id + '"><span class="u-jdot" aria-hidden="true">' + (k === 'done' ? '<svg class="u-icon" viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>' : num[id]) + '</span><span class="u-jstep-t">' + esc(s.title) + '</span><span class="u-tag u-jk-' + k + '">' + lab + '</span></button>' + cats + '</li>'
        }).join('') + '</ol></li>'
    }).join('')
  }

  // ---------- quiz ----------
  var run = null, tick = null
  // o (PRD-65F): mode 'real' (no marks until the end) or 'learn', enOnly, and a saved exam's picks/flags/i/used
  function start(kind, items, o) {
    o = o || {}
    run = { kind: kind, qs: items, i: o.i || 0, picks: o.picks || [], flags: o.flags || [], mode: kind === 'exam' ? o.mode || 'learn' : 'learn', enOnly: !!o.enOnly, t0: Date.now() - (o.used || 0) * 1000, limit: kind === 'exam' ? B.format.minutes * 60 : 0, warned: false }
    clearInterval(tick)
    // F3: an exam takes the whole screen: the module tab bar steps aside, one action bar stays
    document.body.classList.toggle('u-exam-on', kind === 'exam')
    $('q-timer').hidden = !run.limit; $('q-tbar').hidden = !run.limit; $('q-warn').hidden = true; $('q-timer').dataset.warn = 'false'
    $('q-tools').hidden = kind !== 'exam'
    if (run.limit) { timer(); tick = setInterval(timer, 500) }
    show('v-quiz'); renderQ()
  }
  function endRun() {
    clearInterval(tick); run = null
    document.body.classList.remove('u-exam-on'); $('q-timer').hidden = true; $('q-tbar').hidden = true; $('q-warn').hidden = true
    ;['d-map', 'd-quit', 'd-submit'].forEach(function (id) { if ($(id).open) $(id).close() })
  }
  function mmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') }
  // F7: each family member (the active Dunia player slot) has its own record of which exam last drew a question
  function slot() { try { return String((JSON.parse(localStorage.getItem('dunia-active-slot') || '[0,1]') || [0])[0] | 0) } catch (e) { return '0' } }
  function startExam(mode, enOnly) {
    var d = saved.draws = saved.draws || {}, h = d[slot()] = d[slot()] || { n: 0, q: {} }
    var items = Q.exam(B, B.format, null, h.q)
    h.n++; items.forEach(function (x) { h.q[x.q.id] = h.n })
    saved.paused = null; persist()
    start('exam', items, { mode: mode, enOnly: enOnly })
  }
  function openDlg(id) { var d = $(id); if (!d.open) d.showModal() }
  function openExamChooser() {
    var m = saved.examMode === 'real' ? 'real' : 'learn'
    document.querySelector('#d-exam input[value="' + m + '"]').checked = true
    $('exam-en').checked = !!saved.examEnOnly
    openDlg('d-exam')
  }
  function saveRun() {
    return { mode: run.mode, enOnly: run.enOnly, ids: run.qs.map(function (x) { return x.q.id }), orders: run.qs.map(function (x) { return x.order }), picks: run.picks.slice(), flags: run.flags.slice(), i: run.i, used: Math.round((Date.now() - run.t0) / 1000) }
  }
  function resume() {
    var z = saved.paused; if (!z) return
    var items = z.ids.map(function (id, k) { return byId[id] && { q: byId[id], order: z.orders[k] } })
    saved.paused = null; persist()
    if (items.some(function (x) { return !x })) { renderHome(); return }   // the bank changed under a saved exam: drop it
    start('exam', items, z)
  }
  function renderMap() {
    var n = run.qs.length, done = 0, fl = 0
    $('map-grid').innerHTML = run.qs.map(function (_, k) {
      var a = run.picks[k] != null, f = !!run.flags[k], c = k === run.i
      if (a) done++; if (f) fl++
      var lab = 'Soal ' + (k + 1) + ', ' + (a ? 'terjawab' : 'belum dijawab') + (f ? ', ditandai' : '') + (c ? ', sedang dibuka' : '')
      return '<button type="button" class="u-map-cell" data-act="jump" data-i="' + k + '" data-ans="' + a + '" data-flag="' + f + '"' + (c ? ' aria-current="step"' : '') + ' aria-label="' + lab + '">' + (k + 1) +
        (a ? '<svg class="u-icon u-ic-ans" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>' : '') + (f ? '<svg class="u-icon u-ic-flag" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4M6 4h11l-2 4 2 4H6"/></svg>' : '') + '</button>'
    }).join('')
    $('map-sum').textContent = 'Terjawab ' + done + ' dari ' + n + ', ditandai ' + fl + '.'
  }
  function askSubmit() {
    var empty = run.qs.filter(function (_, i) { return run.picks[i] == null }).length, fl = run.flags.filter(Boolean).length
    $('submit-msg').textContent = empty + ' belum dijawab, ' + fl + ' ditandai.'
    openDlg('d-submit')
  }
  function practice(list) { var r = Q.rng(Date.now() & 0xffffffff); return list.map(function (q) { return { q: q, order: shuffle(q.opts.map(function (_, i) { return i }), r) } }).sort(function () { return r() - 0.5 }) }
  function shuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t } return a }
  function timer() {
    var left = run.limit - Math.floor((Date.now() - run.t0) / 1000)
    if (left <= 0) { finish({ timeUp: true }); return }
    $('q-timer').textContent = 'Sisa ' + mmss(left)
    $('q-tbar').style.setProperty('--p', left / run.limit)
    var warn = left <= 300
    $('q-timer').dataset.warn = String(warn); $('q-tbar').dataset.warn = String(warn)
    if (warn && !run.warned) { run.warned = true; $('q-warn').textContent = 'Waktu tinggal 5 menit atau kurang. Periksa soal yang ditandai, lalu kumpulkan.'; $('q-warn').hidden = false }
  }
  function renderQ() {
    // PRD-65F F1: "Seperti ujian asli" shows the pick only; right/wrong and the reasons wait for the result
    var item = run.qs[run.i], q = item.q, picked = run.picks[run.i], answered = picked != null && run.mode !== 'real'
    // PRD-65F: in the exam the answered count lives in the question map; the row holds Tandai + Peta instead
    $('q-count').textContent = 'Soal ' + (run.i + 1) + ' dari ' + run.qs.length
    $('q-topic').textContent = topicTitle(q.topic)
    $('q-text').innerHTML = en() ? esc(q.q.en) : esc(q.q.id) + '<span class="u-q-en" lang="en">' + esc(q.q.en) + '</span>'
    $('q-sign').innerHTML = q.sign ? UAESigns.show(q.sign, 'Rambu pada soal ini') : ''
    $('q-opts').innerHTML = item.order.map(function (oi, k) {
      var cls = 'u-opt', mark = ''
      // PRD-65 §4: right/wrong is an icon and a word too, never colour only
      if (answered) {
        if (oi === q.a) { cls += ' is-right'; mark = '<svg class="u-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg><span class="u-vh">' + (en() ? 'Correct' : 'Benar') + '</span>' }
        else if (oi === picked) { cls += ' is-wrong'; mark = '<svg class="u-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg><span class="u-vh">' + (en() ? 'Wrong' : 'Salah') + '</span>' }
      }
      return '<button type="button" role="radio" class="' + cls + '" data-act="pick" data-oi="' + oi + '" aria-checked="' + (picked === oi) + '"' + (answered ? ' aria-disabled="true"' : '') + '><span class="u-k">' + 'ABCD'[k] + '</span><span>' + bi(q.opts[oi]) + '</span>' + mark + '</button>'
    }).join('')
    var ex = $('q-explain')
    if (answered) {
      ex.hidden = false
      // PRD-65E: the reason for the option picked, and when it is wrong the reason for the right one, then the
      // general explanation and its basis
      var right = picked === q.a
      ex.innerHTML = whyLine(q, picked, 'pick', true) + (right ? '' : whyLine(q, q.a, 'right', true)) + '<p>' + bi(q.ex) + '</p>' + basisLine(q)
    } else ex.hidden = true
    $('q-prev').disabled = run.i === 0
    $('q-next').textContent = run.i === run.qs.length - 1 ? (run.kind === 'exam' ? 'Kumpulkan' : 'Selesai') : 'Berikutnya'
    $('q-next').disabled = run.kind !== 'exam' && picked == null
    $('q-flag').setAttribute('aria-pressed', String(!!run.flags[run.i]))
    $('q-quit').textContent = 'Keluar'
  }
  // PRD-65E: one line per option shown after an answer: icon + word (not colour only), the option and its own reason
  var ICON_OK = '<svg class="u-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>', ICON_NO = '<svg class="u-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  function whyText(q, oi, l) { var r = q.why && q.why[oi]; return esc(q.opts[oi][l]) + (r ? ' \u2014 ' + esc(r[l]) : '') }
  function whyLine(q, oi, role, both) {
    var ok = oi === q.a, E = en()
    var lab = role === 'pick' ? (ok ? (E ? 'Correct. Your pick:' : 'Benar. Pilihan Anda:') : (E ? 'Wrong. Your pick:' : 'Salah. Pilihan Anda:')) : (E ? 'Correct answer:' : 'Jawaban benar:')
    return '<p class="u-why" data-why="' + role + '" data-ok="' + ok + '">' + (ok ? ICON_OK : ICON_NO) + '<span><b>' + lab + '</b> <span class="u-why-t">' + whyText(q, oi, E ? 'en' : 'id') + '</span>' +
      (both && !E ? '<span class="u-en" lang="en">' + whyText(q, oi, 'en') + '</span>' : '') + '</span></p>'
  }
  // the rule names are written in Indonesian in the bank; English mode gets them in English
  function ruleText(r) {
    if (!en()) return r
    return r.replace(/^Aturan pelaksana UU (\S+) \(berlaku (\d+) Januari (\d+)\)$/, 'Implementing rules of Law $1 (in force from $2 January $3)')
      .replace(/^UU Federal (\S+) Pasal (\d+) dan (\d+)$/, 'Federal Law $1, Articles $2 and $3')
      .replace(/^UU Federal (\S+) Pasal (\d+)$/, 'Federal Law $1, Article $2')
  }
  function basisLine(q) {
    return '<p class="u-muted u-small" data-why="basis">' + (q.rule ? esc(ruleText(q.rule)) + '. ' : '') + (en() ? 'Basis: ' : 'Dasar: ') + '<a href="' + esc(q.src) + '" target="_blank" rel="noopener">' + (en() ? 'source' : 'sumber') + '</a>, ' + (en() ? 'checked ' : 'dicek ') + esc(q.asOf) + '.</p>'
  }
  function pick(oi) {
    // PRD-65 §4: an answer locks, in the exam too, and is recorded once, here
    if (run.mode === 'real') { run.picks[run.i] = oi; renderQ(); $('q-next').focus({ preventScroll: true }); return }
    if (run.picks[run.i] != null) return
    run.picks[run.i] = oi
    var q = run.qs[run.i].q
    saved = Q.record(saved, q.id, oi === q.a); persist()
    renderQ()
    $('q-next').focus({ preventScroll: true })
    // the sticky top bar and the answer bar + tab bar cover the screen edges: keep the explanation clear of them
    var ex = $('q-explain'), nav = document.querySelector('.u-qnav').getBoundingClientRect()
    // PRD-65F: whole pixels plus 8 px of air, so the block never ends exactly on the bar's edge (sub-pixel rounding)
    ex.style.scrollMarginTop = Math.ceil(document.querySelector('.u-top').getBoundingClientRect().bottom) + 8 + 'px'
    ex.style.scrollMarginBottom = Math.ceil(Math.max(0, innerHeight - Math.min(innerHeight, nav.top))) + 8 + 'px'
    ex.scrollIntoView({ block: 'nearest' })
  }
  function finish(o) {
    o = o || {}
    clearInterval(tick); $('q-timer').hidden = true
    // F1: in "Seperti ujian asli" each answered question is recorded once, here
    if (run.mode === 'real') run.qs.forEach(function (x, i) { if (run.picks[i] != null) saved = Q.record(saved, x.q.id, run.picks[i] === x.q.a) })
    var g = Q.grade(run, B.format), secs = Math.min(Math.round((Date.now() - run.t0) / 1000), run.limit || Infinity)
    saved.paused = null; persist()
    if (run.kind === 'exam') {
      // answers were recorded at tap time (pick); a question left empty is not practice and stays out of the wrong list
      saved.history = (saved.history || []).concat([{ date: F.today ? F.today() : new Date().toISOString().slice(0, 10), score: g.score, total: g.total, pass: g.pass, secs: secs, byTopic: g.byTopic }])
      persist()
    }
    $('r-score').textContent = g.score + ' / ' + g.total
    $('r-verdict').textContent = run.kind === 'exam' ? (g.pass ? 'Lulus simulasi.' : 'Belum lulus. Batas lulus ' + B.format.pass + ' dari ' + B.format.count + '.') : (g.pass ? 'Bagus, topik ini sudah kuat.' : 'Ulangi topik ini sekali lagi.')
    // F6: banner with icon + word, pass mark and time, a bar per topic, the weakest topic as the next step
    var ex = run.kind === 'exam', need = Math.ceil(B.format.pass * g.total / B.format.count)
    $('r-banner').hidden = !ex; $('r-banner').dataset.pass = String(g.pass); $('r-verdict').hidden = ex   // the banner + pass-mark line say it for an exam
    $('r-banner').innerHTML = (g.pass ? ICON_OK : ICON_NO) + '<span>' + (g.pass ? 'Lulus' : 'Belum lulus') + '</span>'
    $('r-meta').textContent = ex ? 'Batas lulus ' + need + ' dari ' + g.total + '. Waktu ' + mmss(secs) + ' dari ' + B.format.minutes + ' menit.' : ''
    $('r-note').hidden = !o.timeUp; $('r-note').textContent = o.timeUp ? 'Waktu habis: ujian dikumpulkan otomatis. Soal yang belum dijawab dihitung salah.' : ''
    $('r-topics').innerHTML = Object.keys(g.byTopic).map(function (t) { var x = g.byTopic[t]; return '<tr><td>' + esc(topicTitle(t)) + '</td><td><span class="u-trow"><span class="u-progress" aria-hidden="true"><i style="--p:' + (x[1] ? x[0] / x[1] : 0) + '"></i></span><span>' + x[0] + ' / ' + x[1] + '</span></span></td></tr>' }).join('')
    var weak = Object.keys(g.byTopic).sort(function (a, b) { var x = g.byTopic[a], y = g.byTopic[b]; return x[0] / x[1] - y[0] / y[1] || y[1] - x[1] })[0]
    $('r-weak').dataset.topic = weak || ''; $('r-weak').textContent = 'Latih topik terlemah: ' + topicTitle(weak)
    // PRD-65 §4: every question of the run, wrong and unanswered first; the filter shows the wrong ones or all
    var nWrong = g.total - g.score, order = run.qs.map(function (_, i) { return i })
    order = order.filter(function (i) { return run.picks[i] !== run.qs[i].q.a }).concat(order.filter(function (i) { return run.picks[i] === run.qs[i].q.a }))
    $('r-list').innerHTML = order.map(function (i) {
      var q = run.qs[i].q, p = run.picks[i], ok = p === q.a
      // PRD-65E: the user's pick with its reason, the right option (with its reason when the pick was not it), the
      // general explanation and the basis
      var E = en(), L = E ? 'en' : 'id'
      return '<div class="u-panel u-stack" data-ok="' + ok + '"><p><b>' + esc(E ? q.q.en : q.q.id) + '</b></p>' + (q.sign ? UAESigns.show(q.sign) : '') +
        (p == null ? '<p class="u-wait">' + (E ? 'Not answered' : 'Tidak dijawab') + '</p>' : '<p class="u-why ' + (ok ? 'u-right-ans' : 'u-wait') + '" data-why="pick" data-ok="' + ok + '">' + (ok ? ICON_OK : ICON_NO) + '<span><b>' + (E ? (ok ? 'Correct. ' : 'Wrong. ') + 'Your answer:' : (ok ? 'Benar. ' : 'Salah. ') + 'Jawaban Anda:') + '</b> <span class="u-why-t">' + whyText(q, p, L) + '</span></span></p>') +
        '<p class="u-why u-right-ans" data-why="right" data-ok="true">' + ICON_OK + '<span><b>' + (E ? 'Correct answer:' : 'Jawaban benar:') + '</b> <span class="u-why-t">' + (ok ? esc(q.opts[q.a][L]) : whyText(q, q.a, L)) + '</span></span></p><p class="u-muted">' + esc(E ? q.ex.en : q.ex.id) + '</p>' + basisLine(q) + '</div>'
    }).join('')
    $('r-f-wrong').disabled = !nWrong
    rfilter(nWrong ? 'wrong' : 'all')
    $('r-redo').disabled = !Q.wrongList(B, saved).length
    endRun()
    show('v-result')
  }
  function rfilter(v) {
    $('r-list').dataset.f = v
    $('r-f-wrong').setAttribute('aria-pressed', String(v === 'wrong')); $('r-f-all').setAttribute('aria-pressed', String(v === 'all'))
  }

  // ---------- licence steps (workflow engine, same as the document checklist) ----------
  function renderProcess(focus) {
    var P = B.process, steps = P.steps, fx = Number(UAEStore.read(UAEStore.KEYS.docs, {}).fx) > 0 ? Number(UAEStore.read(UAEStore.KEYS.docs, {}).fx) : (window.UAEDocs && UAEDocs.fx.aedToIdr) || 4400
    var num = {}; steps.forEach(function (s, i) { num[s.id] = i + 1 })
    $('p-intro').textContent = P.intro
    var m = F.money(steps, saved.process, fx), pp = F.progress(steps, saved.process)
    var nx = F.next(steps, saved.process), nxs = steps.filter(function (s) { return s.id === nx })[0]
    $('p-sum').innerHTML = '<b>' + pp.done + ' dari ' + pp.n + ' langkah selesai.</b> Biaya sendiri sekitar ' + esc(rp(m.min)) + ' sampai ' + esc(rp(m.max)) + ' (kurs AED ' + fx.toLocaleString('id-ID') + ').' +
      (nxs ? '<br>Langkah berikutnya: <a href="#ps-' + nx + '">' + num[nx] + '. ' + esc(nxs.title) + '</a>' : '<br>Semua langkah selesai.')
    $('p-list').innerHTML = steps.map(function (s) {
      var st = F.state(saved.process, s.id), wait = F.blockedBy(steps, saved.process, s.id), c = s.cost || {}
      var btn = function (v) { return '<button type="button" class="u-chip" data-act="pstatus" data-id="' + s.id + '" data-v="' + v + '" aria-pressed="' + (st.status === v) + '">' + STATUS[v] + '</button>' }
      return '<li class="u-step open' + (s.id === nx ? ' is-next' : '') + '" id="ps-' + s.id + '" data-status="' + st.status + '"><div class="u-step-head u-static"><span class="u-num">' + num[s.id] + '</span><span><span class="u-step-title">' + esc(s.title) + '</span><br><span class="u-step-sub">' + esc(s.issuer || '') + '</span>' +
        (wait.length && st.status !== 'done' ? '<br><span class="u-wait">Tunggu langkah ' + wait.map(function (w) { return num[w] }).join(', ') + ' dulu</span>' : '') +
        '<span class="u-step-cost"><span class="u-money">' + (c.max ? (c.cur === 'AED' ? 'AED ' : 'Rp ') + c.min.toLocaleString('id-ID') + (c.min !== c.max ? ' sampai ' + c.max.toLocaleString('id-ID') : '') + (c.cur === 'AED' ? ' (sekitar ' + rp(c.min * fx) + (c.min !== c.max ? ' sampai ' + rp(c.max * fx) : '') + ')' : '') : 'Termasuk paket / gratis') + '</span>' + (c.est ? ' <span class="u-tag u-tag-est">perkiraan</span>' : '') + '</span></span></div>' +
        '<div class="u-step-body"><p>' + esc(s.why || '') + '</p>' + (s.bring && s.bring.length ? '<p class="u-small"><b>Bawa:</b> ' + s.bring.map(function (b) { return esc(b.text) }).join('; ') + '</p>' : '') +
        (s.notes ? '<p class="u-small u-muted">' + esc(s.notes) + '</p>' : '') +
        '<p class="u-small">' + (s.sources || []).map(function (u, i) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener">sumber ' + (i + 1) + '</a>' }).join(', ') + (c.note ? ' <span class="u-muted">' + esc(c.note) + '</span>' : '') + '</p>' +
        '<div class="u-status u-sec-sm" role="group" aria-label="Status langkah ' + num[s.id] + '">' + btn('todo') + btn('doing') + btn('done') + '</div></div></li>'
    }).join('')
    $('p-notes').innerHTML = (P.notes || []).map(function (n) { return '<li>' + esc(n) + '</li>' }).join('')
    show('v-process')
    if (focus && $('ps-' + focus)) $('ps-' + focus).scrollIntoView({ block: 'start' })
  }
  // PRD-59B §8: real UAE artwork grouped like the sign manual, English name (as in the exam) + Indonesian, credit per file
  function renderSigns() {
    var R = window.UAESignsReal, C = window.UAESignCredits || {}, html = '', nav = []
    if (R) {
      Object.keys(R.groups).forEach(function (g) {
        var items = R.list.filter(function (x) { return x.group === g && C[x.code] })
        if (!items.length) return
        nav.push('<a class="u-chip" href="#sg-' + g + '">' + esc(R.groups[g]) + ' (' + items.length + ')</a>')
        html += '<h2 class="u-sec u-sg-h" id="sg-' + g + '">' + esc(R.groups[g]) + ' <span class="u-muted u-small">(' + items.length + ')</span></h2><div class="u-sign-grid">' + items.map(function (x) {
          var c = C[x.code]
          return '<figure>' + UAESigns.img(x.code, x.en) + '<figcaption><span lang="en">' + esc(x.en) + '</span><span class="u-muted u-id-only" data-noi18n>' + esc(x.id) + '</span>' +
            '<br><a class="u-credit" href="' + esc(c.page) + '" target="_blank" rel="noopener">' + esc(x.code.replace(/_/g, ' ')) + ', ' + esc(c.licence) + (/^cc by/i.test(c.licence) && c.artist ? ', ' + esc(c.artist) : '') + '</a></figcaption></figure>'
        }).join('') + '</div>'
      })
    }
    // a drawn stand-in is shown only when a question needs it (no free UAE file exists for it); the rest are not shown
    var used = {}; B.questions.forEach(function (q) { if (q.sign) used[q.sign] = 1 })
    var drawn = UAESigns.keys.filter(function (k) { return !UAESigns.realCode(k) && used[k] })
    if (drawn.length) html += '<h2 class="u-sec">Gambar ulang (belum ada berkas asli)</h2><div class="u-sign-grid">' + drawn.map(function (k) { return '<figure>' + UAESigns.svg(k) + '<figcaption><span lang="en">' + esc(UAESigns.label(k)) + '</span><span class="u-muted u-id-only" data-noi18n>' + esc(UAESigns.labelId(k)) + '</span></figcaption></figure>' }).join('') + '</div>'
    // a long gallery (125 signs): one row of links to each group, like the sections of the sign manual
    $('s-grid').innerHTML = (nav.length ? '<nav class="u-row u-sg-nav" aria-label="Kelompok rambu">' + nav.join('') + '</nav>' : '') + html
    show('v-signs')
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return
    var a = b.dataset.act
    if (a === 'topic') start('topic', practice(B.questions.filter(function (q) { return q.topic === b.dataset.topic })))
    else if (a === 'exam') openExamChooser()
    else if (a === 'exam-go') {
      var md = document.querySelector('#d-exam input[name="exam-mode"]:checked')
      saved.examMode = md ? md.value : 'learn'; saved.examEnOnly = $('exam-en').checked; persist()
      $('d-exam').close(); startExam(saved.examMode, saved.examEnOnly)
    }
    else if (a === 'dlg-close') { var dl = b.closest('dialog'); if (dl) dl.close() }
    else if (a === 'resume') resume()
    else if (a === 'flag') { run.flags[run.i] = !run.flags[run.i]; renderQ() }
    else if (a === 'map') { renderMap(); openDlg('d-map') }
    else if (a === 'jump') { $('d-map').close(); run.i = Number(b.dataset.i); renderQ(); window.scrollTo(0, 0) }
    else if (a === 'submit-ask') { $('d-map').close(); askSubmit() }
    else if (a === 'submit-yes') { $('d-submit').close(); finish() }
    else if (a === 'quit-save') { saved.paused = saveRun(); persist(); endRun(); renderHome() }
    else if (a === 'quit-drop') { saved.paused = null; persist(); endRun(); renderHome() }
    else if (a === 'weak') { var wt = b.dataset.topic; if (wt) start('topic', practice(B.questions.filter(function (q) { return q.topic === wt }))) }
    else if (a === 'wrong') start('wrong', practice(Q.wrongList(B, saved)))
    else if (a === 'pick') pick(Number(b.dataset.oi))
    else if (a === 'next') {
      // F2: the next question starts at its top
      if (run.i < run.qs.length - 1) { run.i++; renderQ(); window.scrollTo(0, 0); return }
      // F4: an exam asks before it is handed in, with the number left empty (in-page dialog, no native confirm)
      if (run.kind === 'exam') { askSubmit(); return }
      finish()
    }
    else if (a === 'prev') { if (run.i > 0) { run.i--; renderQ(); window.scrollTo(0, 0) } }
    else if (a === 'quit') {
      // F3: leaving an exam asks in a dialog: go on, save and leave (resume later), or leave without counting it
      if (run && run.kind === 'exam') { $('quit-msg').textContent = run.picks.filter(function (x) { return x != null }).length + ' dari ' + run.qs.length + ' terjawab, sisa ' + mmss(run.limit - (Date.now() - run.t0) / 1000) + '.'; openDlg('d-quit'); return }
      endRun(); renderHome()
    }
    else if (a === 'rfilter') rfilter(b.dataset.v)
    else if (a === 'home') { endRun(); renderHome() }
    else if (a === 'process') renderProcess()
    else if (a === 'pgo') renderProcess(b.dataset.id)
    else if (a === 'signs') renderSigns()
    else if (a === 'pstatus') { var y = window.scrollY; saved.process = F.apply(saved.process, b.dataset.id, { status: b.dataset.v }); persist(); renderProcess(); window.scrollTo(0, y); var again = document.querySelector('[data-act="pstatus"][data-id="' + b.dataset.id + '"][data-v="' + b.dataset.v + '"]'); if (again) again.focus({ preventScroll: true }) }
    else if (a === 'lang') { saved.lang = b.dataset.v; persist(); if (run) renderQ(); else renderHome() }
    else if (a === 'backup') UAEStore.backup(KEY, 'latihan-sim')
    else if (a === 'restore') $('file-restore').click()
  })
  $('file-restore').addEventListener('change', function () {
    UAEStore.restore(KEY, 'latihan-sim', this.files[0]).then(function (d) { saved = Q.migrate(d); saved.process = saved.process || { steps: {} }; renderHome() }, function (m) { $('hist').insertAdjacentHTML('afterbegin', '<p class="u-note">' + esc(m) + '</p>') })
    this.value = ''
  })
  renderHome()
  // the question on screen follows the site language at once
  document.addEventListener('uae-lang', function () { if (run) renderQ() })
  // PRD-59 §6: the tracker links here as #ps-<id>
  var hm = /^#ps-([\w-]+)$/.exec(location.hash)
  if (hm && B.process.steps.some(function (s) { return s.id === hm[1] })) renderProcess(hm[1])
  UAEStore.sync(KEY, function () { saved = Q.migrate(UAEStore.read(KEY, {})); saved.process = saved.process || { steps: {} } }, function () {
    if (run) return   // an exam in progress keeps its screen; the reloaded record is used by its next answer
    if (!$('v-process').hidden) renderProcess(); else if (!$('v-home').hidden) renderHome()
  })
  window.__uaeSim = { state: function () { return saved }, run: function () { return run } }
})()
