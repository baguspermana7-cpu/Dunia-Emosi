/* PRD-59D the packing list page. Data: uae-koper-data.js (UAEKoper). Saving: UAEStore.KEYS.koper = { v: 1, got: {id: 1},
   loc: 'all'|'kabin'|... }. Children count and names come from the family page (KEYS.familyMeta). */
(function () {
  'use strict'
  var K = window.UAEKoper, KEY = UAEStore.KEYS.koper
  var $ = function (id) { return document.getElementById(id) }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }
  var INFO = '<svg aria-hidden="true" class="u-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>'
  var saved = UAEStore.read(KEY, {}); if (!saved || typeof saved !== 'object') saved = {}
  saved = { v: 1, got: Object.assign({}, saved.got), loc: saved.loc || 'all', shut: Object.assign({}, saved.shut), todo: !!saved.todo }
  var meta = UAEStore.read(UAEStore.KEYS.familyMeta, {}), kids = Array.isArray(meta.kids) && meta.kids.length ? meta.kids : [{ name: 'Anak 1' }, { name: 'Anak 2' }]
  var all = []; K.groups.forEach(function (g) { g.items.forEach(function (it) { all.push(it) }) })
  var byId = {}; all.forEach(function (it) { byId[it.id] = it })
  var WHO = { ibu: 'Ibu', anak: 'Tiap anak', semua: 'Semua orang' }
  var packable = function (it) { return it.loc !== 'jangan' }
  function persist() { if (!UAEStore.write(KEY, saved)) toast('Tidak bisa menyimpan di perangkat ini') }
  var toastT
  function toast(m) { var t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show') }, 2400) }

  var TICK = '<svg class="u-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
  var CHEV = '<svg class="u-icon u-kg-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'
  function itemHtml(it) {
    var got = !!saved.got[it.id], no = it.loc === 'jangan'
    var who = it.who === 'anak' ? WHO.anak + ' (' + kids.length + ')' : WHO[it.who]
    return '<li class="u-kp' + (no ? ' u-kp-no' : '') + '" data-loc="' + it.loc + '">' +
      (no ? '<span class="u-kp-mark" aria-hidden="true"><svg class="u-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/></svg></span>'
        : '<input type="checkbox" id="kp-' + it.id + '" data-id="' + it.id + '"' + (got ? ' checked' : '') + '>') +
      '<label for="kp-' + it.id + '" class="u-kp-t"><span>' + esc(it.text) + '</span>' +
        '<span class="u-kp-meta"><span class="u-tag u-kp-loc-' + it.loc + '">' + esc(K.locs[it.loc]) + '</span> <span class="u-muted">' + esc(who) + ', ' + esc(it.qty) + '</span></span></label>' +
      '<button type="button" class="u-tip" data-tip="' + it.id + '" aria-label="Penjelasan: ' + esc(it.text) + '">' + INFO + '</button></li>'
  }
  function render() {
    // PRD-59 8.13: a group map with counts, groups that fold, and "not packed yet" to hide what is ticked
    var shown = function (it) { return (saved.loc === 'all' || it.loc === saved.loc) && !(saved.todo && saved.got[it.id]) }
    saved.shut = saved.shut || {}
    var short = function (t) { return t.split(' (')[0].split(':')[0] }
    $('kg-nav').innerHTML = K.groups.map(function (g, i) {
      var pk = g.items.filter(packable), done = pk.filter(function (it) { return saved.got[it.id] }).length
      return '<li><a href="#kg-' + g.id + '" data-kg-go="' + g.id + '"><span class="u-pmap-n">' + (pk.length && done === pk.length ? TICK : i + 1) + '</span><span class="u-pmap-t">' + esc(short(g.title)) + '</span><span class="u-muted u-small">' + done + ' dari ' + pk.length + '</span><span class="u-progress"><i style="--p:' + (pk.length ? done / pk.length : 0) + '"></i></span></a></li>'
    }).join('')
    $('groups').innerHTML = K.groups.map(function (g) {
      var list = g.items.filter(shown); if (!list.length) return ''
      var pk = g.items.filter(packable), done = pk.filter(function (it) { return saved.got[it.id] }).length, shut = !!saved.shut[g.id]
      return '<section class="u-phase u-kg' + (shut ? ' u-kg-shut' : '') + '" id="kg-' + g.id + '"><button type="button" class="u-kg-head" data-kg="' + g.id + '" aria-expanded="' + !shut + '"><span class="u-phase-head"><h2>' + esc(g.title) + '</h2><span class="u-muted">' + done + ' dari ' + pk.length + ' siap</span></span>' + CHEV + '</button>' +
        '<div class="u-kg-body"' + (shut ? ' hidden' : '') + '>' +
        '<ul class="u-kps">' + list.map(itemHtml).join('') + '</ul>' + (g.intro ? '<details class="u-more u-sec-sm"><summary>Catatan</summary><p class="u-muted">' + esc(g.intro) + '</p></details>' : '') + '</div></section>'
    }).join('') || '<p class="u-muted u-sec">Semua barang di saringan ini sudah siap.</p>'
    var tb = $('kp-todo'); if (tb) tb.setAttribute('aria-pressed', String(!!saved.todo))
    var pk = all.filter(packable), d = pk.filter(function (it) { return saved.got[it.id] }).length
    $('kp-done').textContent = d + ' dari ' + pk.length
    $('kp-bar').style.setProperty('--p', pk.length ? d / pk.length : 0)
    $('kp-kids').textContent = kids.map(function (k) { return k.name || k }).join(', ')
    document.querySelectorAll('[data-loc-f]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.locF === saved.loc)) })
    window.__uaeKoper = { done: d, n: pk.length, items: all.length, no: all.length - pk.length, kids: kids.length, loc: saved.loc }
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
    box._from = from; $('u-tipbox-x').focus({ preventScroll: true })
  }
  document.addEventListener('change', function (e) {
    var id = e.target.dataset && e.target.dataset.id; if (!id || !byId[id]) return
    if (e.target.checked) saved.got[id] = 1; else delete saved.got[id]
    // PRD-59 8.26 C: a tick answers (what, how far, undo), and a group folds once when its last item is ticked
    var grp = K.groups.filter(function (g) { return g.items.indexOf(byId[id]) >= 0 })[0]
    if (e.target.checked && grp && grp.items.filter(packable).every(function (it) { return saved.got[it.id] })) saved.shut[grp.id] = true
    persist(); render(); var el = $('kp-' + id); if (el) el.focus({ preventScroll: true })
    if (e.target.checked) answer(id); else hideAnswer()
  })
  document.addEventListener('click', function (e) {
    // a map entry always leads to its group: unfold it, and drop a filter that hides it
    var go = e.target.closest('[data-kg-go]')
    if (go) { var gid = go.dataset.kgGo, chg = false; if (saved.shut[gid]) { saved.shut[gid] = false; chg = true } if (!$('kg-' + gid) && (saved.loc !== 'all' || saved.todo)) { saved.loc = 'all'; saved.todo = false; chg = true } if (chg) { persist(); render() } if (!$('kg-' + gid)) e.preventDefault() }
    var b = e.target.closest('button'); if (!b) return
    if (b.dataset.tip) showTip(byId[b.dataset.tip], b)
    else if (b.dataset.locF) { saved.loc = b.dataset.locF; persist(); render() }
    else if (b.dataset.kg) { saved.shut[b.dataset.kg] = !saved.shut[b.dataset.kg]; persist(); render(); var hb = document.querySelector('[data-kg="' + b.dataset.kg + '"]'); if (hb) hb.focus({ preventScroll: true }) }
    else if (b.id === 'kp-todo') { saved.todo = !saved.todo; persist(); render() }
    else if (b.id === 'u-tipbox-x') { var bx = $('u-tipbox'); if (bx.hidePopover) bx.hidePopover(); else bx.classList.remove('show'); if (bx._from) bx._from.focus({ preventScroll: true }) }
    else if (b.id === 'kp-undo-b') { if (answerId) { delete saved.got[answerId]; var ug = K.groups.filter(function (g) { return g.items.indexOf(byId[answerId]) >= 0 })[0]; if (ug) saved.shut[ug.id] = false; persist(); render(); var ue = $('kp-' + answerId); if (ue) ue.focus({ preventScroll: true }) } hideAnswer() }
    else if (b.id === 'kp-reset') { saved.got = {}; persist(); render(); toast('Centang dikosongkan') }
  })
  $('btn-print').addEventListener('click', function () { window.print() })
  $('conf').innerHTML = K.conflicts.map(function (t) { return '<li>' + esc(t) + '</li>' }).join('')
  $('checked').textContent = K.checked
  render()
})()
