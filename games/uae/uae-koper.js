/* PRD-59D the packing list page. Data: uae-koper-data.js (UAEKoper). Saving: UAEStore.KEYS.koper = { v: 1, got: {id: 1},
   loc: 'all'|'kabin'|... }. Children count and names come from the family page (KEYS.familyMeta). */
(function () {
  'use strict'
  var K = window.UAEKoper, KEY = UAEStore.KEYS.koper
  var $ = function (id) { return document.getElementById(id) }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }
  var INFO = '<svg aria-hidden="true" class="u-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>'
  var saved = {}
  function shape(saved) { return { v: 1, got: Object.assign({}, saved.got), gotp: saved.gotp && typeof saved.gotp === 'object' ? Object.assign({}, saved.gotp) : null, who: saved.who || 'keluarga', loc: saved.loc || 'all', shut: Object.assign({}, saved.shut), todo: !!saved.todo, dates: Object.assign({}, saved.dates), kg: Object.assign({}, saved.kg), titip: Object.assign({}, saved.titip), titipGot: Object.assign({}, saved.titipGot) } }
  var meta = UAEStore.read(UAEStore.KEYS.familyMeta, {}), kids = Array.isArray(meta.kids) && meta.kids.length ? meta.kids : [{ name: 'Anak 1' }, { name: 'Anak 2' }]
  var all = []; K.groups.forEach(function (g) { g.items.forEach(function (it) { all.push(it) }) })
  var byId = {}; all.forEach(function (it) { byId[it.id] = it })
  var WHO = { ibu: 'Ibu', anak: 'Tiap anak', semua: 'Semua orang', suami: 'Suami', dewasa: 'Suami dan istri' }
  var packable = function (it) { return it.loc !== 'jangan' }
  // PRD-59 8.25: one suitcase per traveller. The husband flies first, so his ticks are his own; the family view
  // (wife and children, the old list) ticks an item for all of them at once. Saved: gotp['<person>:<item>'] = 1.
  // saved.got[item] stays as "every traveller of the family trip has it": the landing page and the tracker read it.
  var PEOPLE = [{ id: 'suami', name: 'Suami' }, { id: 'istri', name: 'Istri' }].concat(kids.map(function (k, i) { return { id: 'anak' + (i + 1), name: k.name || k } }))
  var FAM = PEOPLE.filter(function (x) { return x.id !== 'suami' })
  function applies(it, pid) {
    if (it.who === 'semua') return true
    if (it.who === 'suami') return pid === 'suami'
    if (it.who === 'dewasa') return pid === 'suami' || pid === 'istri'   // 8.28 K13: the husband packs his own clothes, cards, adapter
    if (it.who === 'ibu') return pid === 'istri'
    if (pid.indexOf('anak') !== 0) return false
    var kid = kids[+pid.slice(4) - 1]
    return !(it.school && kid && kid.stage === 'pre')   // K16
  }
  function owners(it) { return FAM.filter(function (x) { return applies(it, x.id) }) }
  // PRD-79: also called by UAEStore.sync when another tab or the Back button brought a newer record
  function load() {
    saved = shape(UAEStore.read(KEY, {}) || {})
    if (!saved.gotp) { saved.gotp = {}; all.forEach(function (it) { if (saved.got[it.id]) owners(it).forEach(function (x) { saved.gotp[x.id + ':' + it.id] = 1 }) }) }   // ticks of the old version
    if (saved.who !== 'keluarga' && !PEOPLE.some(function (x) { return x.id === saved.who })) saved.who = 'keluarga'
  }
  load()
  function has(it, pid) { return !!saved.gotp[pid + ':' + it.id] }
  function hasAll(it) { var o = owners(it); return o.length > 0 && o.every(function (x) { return has(it, x.id) }) }
  function got(it) { return saved.who === 'keluarga' ? hasAll(it) : has(it, saved.who) }
  function part(it) { return saved.who === 'keluarga' && !hasAll(it) && owners(it).some(function (x) { return has(it, x.id) }) }
  function setGot(it, on) {
    (saved.who === 'keluarga' ? owners(it) : [{ id: saved.who }]).forEach(function (x) { if (on) saved.gotp[x.id + ':' + it.id] = 1; else delete saved.gotp[x.id + ':' + it.id] })
    if (hasAll(it)) saved.got[it.id] = 1; else delete saved.got[it.id]
  }
  // 8.28 K14: an item the husband hands over to the second trip leaves his suitcase; the wife ticks it in its own panel
  function handed(it) { return !!saved.titip[it.id] }
  function mine(it) { return saved.who === 'keluarga' ? owners(it).length > 0 : applies(it, saved.who) && !(saved.who === 'suami' && handed(it)) }
  // the count of one suitcase, whichever view is open (the chooser shows all of them)
  function tally(pid) {
    var pk = all.filter(function (it) { return it.loc !== 'jangan' && (pid === 'keluarga' ? owners(it).length > 0 : applies(it, pid) && !(pid === 'suami' && handed(it))) })
    return pk.filter(function (it) { return pid === 'keluarga' ? hasAll(it) : has(it, pid) }).length + '/' + pk.length
  }
  // two trips: the husband first, then wife and children together. The date is optional.
  function trip() { return saved.who === 'suami' ? 'suami' : 'keluarga' }
  function daysTo(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); if (!m) return null; var n = new Date(); return Math.round((new Date(+m[1], +m[2] - 1, +m[3]) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5) }
  function persist() { if (!UAEStore.write(KEY, saved)) toast('Tidak bisa menyimpan di perangkat ini') }
  var toastT
  function toast(m) { var t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show') }, 2400) }

  var TICK = '<svg class="u-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
  var CHEV = '<svg class="u-icon u-kg-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'
  function itemHtml(it) {
    var no = it.loc === 'jangan'
    var who = it.who === 'anak' ? WHO.anak + ' (' + kids.length + ')' : WHO[it.who]
    return '<li class="u-kp' + (no ? ' u-kp-no' : '') + '" data-loc="' + it.loc + '">' +
      (no ? '<span class="u-kp-mark" aria-hidden="true"><svg class="u-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/></svg></span>'
        : '<input type="checkbox" id="kp-' + it.id + '" data-id="' + it.id + '"' + (got(it) ? ' checked' : '') + (part(it) ? ' data-part="1"' : '') + '>') +
      '<label for="kp-' + it.id + '" class="u-kp-t"><span>' + esc(it.text) + '</span>' +
        '<span class="u-kp-meta"><span class="u-tag u-kp-loc-' + it.loc + '">' + esc(K.locs[it.loc]) + '</span> <span class="u-muted">' + esc(who) + ', ' + esc(it.qty) + '</span></span></label>' +
      '<button type="button" class="u-tip" data-tip="' + it.id + '" aria-label="Penjelasan: ' + esc(it.text) + '">' + INFO + '</button></li>'
  }
  function render() {
    // PRD-59 8.13: a group map with counts, groups that fold, and "not packed yet" to hide what is ticked
    var shown = function (it) { return mine(it) && (saved.loc === 'all' || it.loc === saved.loc) && !(saved.todo && got(it)) }
    var packable = function (it) { return it.loc !== 'jangan' && mine(it) }
    saved.shut = saved.shut || {}
    var short = function (t) { return t.split(' (')[0].split(':')[0] }
    var h1 = $('kp-h1'); if (h1) h1.textContent = saved.who === 'keluarga' ? 'Isi koper istri dan anak' : saved.who === 'suami' ? 'Isi koper suami' : saved.who === 'istri' ? 'Isi koper istri' : 'Isi koper anak'
    $('kg-nav').innerHTML = K.groups.map(function (g, i) {
      var pk = g.items.filter(packable), done = pk.filter(got).length
      if (!g.items.some(mine)) return ''   // a traveller's map lists only the groups that hold something for them
      return '<li><a href="#kg-' + g.id + '" data-kg-go="' + g.id + '"><span class="u-pmap-n">' + (pk.length && done === pk.length ? TICK : i + 1) + '</span><span class="u-pmap-t">' + esc(short(g.title)) + '</span><span class="u-muted u-small">' + done + ' dari ' + pk.length + '</span><span class="u-progress"><i style="--p:' + (pk.length ? done / pk.length : 0) + '"></i></span></a></li>'
    }).join('')
    $('groups').innerHTML = K.groups.map(function (g) {
      var list = g.items.filter(shown); if (!list.length) return ''
      var pk = g.items.filter(packable), done = pk.filter(got).length, shut = !!saved.shut[g.id]
      return '<section class="u-phase u-kg' + (shut ? ' u-kg-shut' : '') + '" id="kg-' + g.id + '"><button type="button" class="u-kg-head" data-kg="' + g.id + '" aria-expanded="' + !shut + '"><span class="u-phase-head"><h2>' + esc(saved.who === 'suami' ? g.title.replace(', dipegang ibu', '') : g.title) + '</h2><span class="u-muted">' + done + ' dari ' + pk.length + ' siap</span></span>' + CHEV + '</button>' +
        '<div class="u-kg-body"' + (shut ? ' hidden' : '') + '>' +
        '<ul class="u-kps">' + list.map(itemHtml).join('') + '</ul>' + (g.intro ? '<details class="u-more u-sec-sm"><summary>Catatan</summary><p class="u-muted">' + esc(g.intro) + '</p></details>' : '') + '</div></section>'
    }).join('') || '<p class="u-muted u-sec">Semua barang di saringan ini sudah siap.</p>'
    var tb = $('kp-todo'); if (tb) tb.setAttribute('aria-pressed', String(!!saved.todo))
    var pk = all.filter(packable), d = pk.filter(got).length
    // PRD-80 T8: one huge numeral, the total small beside it; the whole text still reads "N dari M"
    $('kp-done').innerHTML = '<span class="rl-n">' + d + '</span> <small class="rl-of">dari ' + pk.length + '</small>'
    $('kp-bar').style.setProperty('--p', pk.length ? d / pk.length : 0)
    document.querySelectorAll('#groups [data-part]').forEach(function (e) { e.indeterminate = true })
    var wb = $('kp-who')
    if (wb) wb.innerHTML = [{ id: 'keluarga', name: 'Istri dan anak' }].concat(PEOPLE).map(function (x) {
      return '<button type="button" class="u-chip" data-who="' + x.id + '" aria-pressed="' + (saved.who === x.id) + '">' + esc(x.name) + ' <span class="u-chip-n">' + tally(x.id) + '</span></button>'
    }).join('')
    var tp = $('kp-titip'), tl = all.filter(handed), carrier = saved.who === 'istri' || saved.who === 'keluarga'
    if (tp) {
      tp.hidden = !tl.length || !(carrier || saved.who === 'suami')
      $('kp-titip-n').textContent = carrier ? tl.filter(function (it) { return saved.titipGot[it.id] }).length + ' dari ' + tl.length : String(tl.length)
      $('kp-titip-l').innerHTML = tl.map(function (it) {
        return carrier ? '<li class="u-kp"><input type="checkbox" id="kt-' + it.id + '" data-tid="' + it.id + '"' + (saved.titipGot[it.id] ? ' checked' : '') + '><label for="kt-' + it.id + '" class="u-kp-t"><span>' + esc(it.text) + '</span></label></li>'
          : '<li class="u-kt-row"><span>' + esc(it.text) + '</span><button type="button" class="u-chip" data-untitip="' + it.id + '">Batal titip</button></li>'
      }).join('')
    }
    var ki = $('kp-kg'), one = saved.who !== 'keluarga'
    if (ki) {
      $('kp-kg-row').hidden = !one   // an allowance belongs to one ticket, so only a single traveller has the field
      if (ki.value !== (one && saved.kg[saved.who] || '')) ki.value = one && saved.kg[saved.who] || ''
      $('kp-kg-t').innerHTML = one && saved.kg[saved.who] ? '<b>' + esc(saved.kg[saved.who]) + '</b> <span>kg</span>' : ''
    }
    var dl = $('kp-date-l'), di = $('kp-date')
    if (di) {
      dl.textContent = trip() === 'suami' ? 'Tanggal berangkat suami' : 'Tanggal berangkat istri dan anak'
      if (di.value !== (saved.dates[trip()] || '')) di.value = saved.dates[trip()] || ''
      var n = daysTo(saved.dates[trip()])
      $('kp-date-t').innerHTML = n === null ? '<span>Atur tanggal</span>' : n < 0 ? '<span>Sudah berangkat</span>' : n === 0 ? '<span>Hari ini</span>' : '<b>' + n + '</b> <span>hari lagi</span>'
    }
    $('kp-kids').textContent = kids.map(function (k) { return k.name || k }).join(', ')
    document.querySelectorAll('[data-loc-f]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.locF === saved.loc)) })
    var seen = all.filter(mine).length   // rows of the chosen traveller, not the whole data
    window.__uaeKoper = { done: d, n: pk.length, items: seen, no: seen - pk.length, who: saved.who, kids: kids.length, loc: saved.loc }
  }
  var answerT, answerId
  function hideAnswer() { clearTimeout(answerT); var u = $('kp-undo'); if (u) u.hidden = true }
  function answer(id) {
    var u = $('kp-undo'); if (!u) return
    answerId = id; $('kp-undo-t').textContent = byId[id].text; $('kp-undo-n').textContent = $('kp-done').textContent
    u.hidden = false; clearTimeout(answerT); answerT = setTimeout(hideAnswer, 5000)
  }
  function showTip(it, from) {
    var box = $('u-tipbox')
    $('u-tipbox-h').textContent = it.text
    $('u-tipbox-p').textContent = it.tip
    $('u-tipbox-g').textContent = K.grades[it.grade] + ', dicek ' + K.checked
    $('u-tipbox-s').innerHTML = it.src.map(function (u, i) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener">sumber ' + (i + 1) + '</a>' }).join(', ')
    if (box.showPopover) { try { box.showPopover() } catch (e) {} } else box.classList.add('show')
    var hb = $('kp-titip-b'); if (hb) { hb.hidden = !(saved.who === 'suami' && it.loc !== 'jangan'); hb.dataset.titip = it.id }
    box._from = from; $('u-tipbox-x').focus({ preventScroll: true })
  }
  function shutTip() { var bx = $('u-tipbox'); if (bx.hidePopover) { try { bx.hidePopover() } catch (e) {} } else bx.classList.remove('show') }
  document.addEventListener('change', function (e) {
    if (e.target.id === 'kp-kg') { var kv = e.target.value.replace(/\D/g, '').slice(0, 3); if (kv && saved.who !== 'keluarga') saved.kg[saved.who] = kv; else delete saved.kg[saved.who]; persist(); render(); return }
    if (e.target.id === 'kp-date') { if (daysTo(e.target.value) === null) delete saved.dates[trip()]; else saved.dates[trip()] = e.target.value; persist(); render(); return }
    var tid = e.target.dataset && e.target.dataset.tid
    if (tid && byId[tid]) { if (e.target.checked) saved.titipGot[tid] = 1; else delete saved.titipGot[tid]; persist(); render(); var te = $('kt-' + tid); if (te) te.focus({ preventScroll: true }); return }
    var id = e.target.dataset && e.target.dataset.id; if (!id || !byId[id]) return
    setGot(byId[id], e.target.checked)
    // PRD-59 8.26 C: a tick answers (what, how far, undo), and a group folds once when its last item is ticked
    var grp = K.groups.filter(function (g) { return g.items.indexOf(byId[id]) >= 0 })[0]
    if (e.target.checked && grp && grp.items.filter(function (it) { return it.loc !== 'jangan' && mine(it) }).every(got)) saved.shut[grp.id] = true
    persist(); render(); var el = $('kp-' + id); if (el) el.focus({ preventScroll: true })
    if (e.target.checked) answer(id); else hideAnswer()
  })
  document.addEventListener('click', function (e) {
    // a map entry always leads to its group: unfold it, and drop a filter that hides it
    var go = e.target.closest('[data-kg-go]')
    if (go) { var gid = go.dataset.kgGo, chg = false; if (saved.shut[gid]) { saved.shut[gid] = false; chg = true } if (!$('kg-' + gid) && (saved.loc !== 'all' || saved.todo)) { saved.loc = 'all'; saved.todo = false; chg = true } if (chg) { persist(); render() } if (!$('kg-' + gid)) e.preventDefault() }
    var b = e.target.closest('button'); if (!b) return
    if (b.dataset.tip) showTip(byId[b.dataset.tip], b)
    else if (b.id === 'kp-titip-b') { var hid = b.dataset.titip; if (byId[hid]) { saved.titip[hid] = 1; delete saved.gotp['suami:' + hid]; shutTip(); persist(); render(); toast('Dititipkan ke keberangkatan kedua') } }
    else if (b.dataset.untitip) { delete saved.titip[b.dataset.untitip]; delete saved.titipGot[b.dataset.untitip]; persist(); render() }
    else if (b.dataset.locF) { saved.loc = b.dataset.locF; persist(); render() }
    else if (b.dataset.kg) { saved.shut[b.dataset.kg] = !saved.shut[b.dataset.kg]; persist(); render(); var hb = document.querySelector('[data-kg="' + b.dataset.kg + '"]'); if (hb) hb.focus({ preventScroll: true }) }
    else if (b.id === 'kp-date-b') { var wr = $('kp-when'); wr.hidden = !wr.hidden; b.setAttribute('aria-expanded', String(!wr.hidden)); if (!wr.hidden) $('kp-date').focus({ preventScroll: true }) }
    else if (b.id === 'kp-todo') { saved.todo = !saved.todo; persist(); render() }
    else if (b.id === 'u-tipbox-x') { var bx = $('u-tipbox'); if (bx.hidePopover) bx.hidePopover(); else bx.classList.remove('show'); if (bx._from) bx._from.focus({ preventScroll: true }) }
    else if (b.id === 'kp-undo-b') { if (answerId) { setGot(byId[answerId], false); var ug = K.groups.filter(function (g) { return g.items.indexOf(byId[answerId]) >= 0 })[0]; if (ug) saved.shut[ug.id] = false; persist(); render(); var ue = $('kp-' + answerId); if (ue) ue.focus({ preventScroll: true }) } hideAnswer() }
    else if (b.id === 'kp-reset') { all.filter(mine).forEach(function (it) { setGot(it, false) }); persist(); render(); toast('Centang dikosongkan') }
    else if (b.dataset.who) { saved.who = b.dataset.who; hideAnswer(); persist(); render(); var wn = document.querySelector('[data-who="' + saved.who + '"]'); if (wn) wn.focus({ preventScroll: true }) }
  })
  $('btn-print').addEventListener('click', function () { window.print() })
  var buy = $('kp-buy'); if (buy) buy.innerHTML = all.filter(function (it) { return it.loc === 'jangan' && /[Bb]eli/.test(it.tip) }).map(function (it) { return '<li>' + esc(it.text) + '</li>' }).join('')
  $('conf').innerHTML = K.conflicts.map(function (t) { return '<li>' + esc(t) + '</li>' }).join('')
  $('checked').textContent = K.checked
  render()
  UAEStore.sync(KEY, load, render)
})()
