/* PRD-59 section 8.27: the page "Dilarang Dibawa". It draws UAEBan (uae-ban-data.js) as four levels, filters by level,
   answers a search with no result, and checks a cash amount against the two reporting limits. Nothing is saved. */
(function () {
  'use strict'
  var B = window.UAEBan
  function $(id) { return document.getElementById(id) }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  var INFO = '<svg aria-hidden="true" class="u-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>'
  var MARK = {
    larang: '<circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/>',
    izin: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h4"/>',
    batas: '<path d="M4 16a8 8 0 0116 0"/><path d="M12 16l4-5"/>',
    pesawat: '<path d="M3 13l18-7-6 15-3-6z"/>'
  }
  var byId = {}; B.rows.forEach(function (r) { byId[r.id] = r })
  var level = 'all'

  function rowHtml(r, lv) {
    return '<li class="u-kp u-kp-no u-bn-' + r.level + '" data-lv="' + r.level + '">' +
      '<span class="u-kp-mark" aria-hidden="true"><svg class="u-icon" viewBox="0 0 24 24">' + MARK[r.level] + '</svg></span>' +
      '<div class="u-kp-t"><span>' + esc(r.text) + '</span><span class="u-kp-meta"><span class="u-tag">' + esc(lv.name) + '</span> <span class="u-bn-rule">' + esc(r.rule) + '</span></span></div>' +
      '<button type="button" class="u-tip" data-tip="' + r.id + '" aria-label="Penjelasan: ' + esc(r.text) + '">' + INFO + '</button></li>'
  }
  function render() {
    $('bn-levels').innerHTML = [{ id: 'all', name: 'Semua' }].concat(B.levels).map(function (l) {
      var n = l.id === 'all' ? B.rows.length : B.rows.filter(function (r) { return r.level === l.id }).length
      return '<button type="button" class="u-chip" data-lv-f="' + l.id + '" aria-pressed="' + (level === l.id) + '">' + esc(l.name) + ' <span class="u-chip-n">' + n + '</span></button>'
    }).join('')
    $('groups').innerHTML = B.levels.map(function (l) {
      if (level !== 'all' && level !== l.id) return ''
      var list = B.rows.filter(function (r) { return r.level === l.id })
      return '<section class="u-phase u-sec" id="bn-' + l.id + '"><span class="u-phase-head"><h2>' + esc(l.name) + '</h2><span class="u-muted">' + list.length + '</span></span>' +
        '<p class="u-muted">' + esc(l.note) + '</p><ul class="u-kps">' + list.map(function (r) { return rowHtml(r, l) }).join('') + '</ul></section>'
    }).join('')
  }
  function showTip(r, from) {
    var box = $('u-tipbox')
    $('u-tipbox-h').textContent = r.text
    $('u-tipbox-p').textContent = r.why
    $('u-tipbox-g').textContent = B.grades[r.grade] + ', dicek ' + B.checked
    $('u-tipbox-s').innerHTML = r.src.map(function (u, i) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener">sumber ' + (i + 1) + '</a>' }).join(', ')
    if (box.showPopover) { try { box.showPopover() } catch (e) {} } else box.classList.add('show')
    box._from = from; $('u-tipbox-x').focus({ preventScroll: true })
  }
  // a search with no row must not look like "allowed": show whom to ask
  var noneT
  function checkNone() {
    clearTimeout(noneT)
    noneT = setTimeout(function () {
      var any = [].some.call(document.querySelectorAll('#groups .u-kps > li'), function (e) { return e.getClientRects().length > 0 })
      $('bn-none').hidden = any || !$('u-find').value.trim()
    }, 320)
  }
  // cash: digits only, so "60.000" and "60,000" both read as 60000; no exchange rate is guessed
  function num(id) { var v = $(id).value.replace(/\D/g, ''); return v === '' ? null : parseInt(v, 10) }
  function cash() {
    var a = num('cash-adult'), k = num('cash-kid'), i = num('cash-idr')
    $('cash-uae').textContent = a === null && k === null ? '' : (a || 0) + (k || 0) > B.limits.aedAdult ? 'Wajib lapor di Afseh sebelum terbang.' : 'Tidak perlu lapor di UAE.'
    $('cash-uae').dataset.s = (a || 0) + (k || 0) > B.limits.aedAdult ? 'warn' : 'ok'
    $('cash-id').textContent = i === null ? '' : i >= B.limits.idrReport ? 'Wajib lapor Bea Cukai. Uang kertas rupiah juga perlu izin Bank Indonesia.' : 'Tidak perlu lapor di Indonesia.'
    $('cash-id').dataset.s = i !== null && i >= B.limits.idrReport ? 'warn' : 'ok'
  }
  document.addEventListener('input', function (e) {
    if (e.target.id === 'u-find') checkNone()
    else if (/^cash-/.test(e.target.id)) cash()
  })
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return
    if (b.dataset.tip) showTip(byId[b.dataset.tip], b)
    else if (b.dataset.lvF) { level = b.dataset.lvF; render(); $('u-find').dispatchEvent(new Event('input', { bubbles: true })); var n = document.querySelector('[data-lv-f="' + level + '"]'); if (n) n.focus({ preventScroll: true }) }
    else if (b.id === 'u-find-x') checkNone()
    else if (b.id === 'u-tipbox-x') { var bx = $('u-tipbox'); if (bx.hidePopover) bx.hidePopover(); else bx.classList.remove('show'); if (bx._from) bx._from.focus({ preventScroll: true }) }
  })
  $('btn-print').addEventListener('click', function () { window.print() })
  $('conf').innerHTML = B.conflicts.map(function (t) { return '<li>' + esc(t) + '</li>' }).join('')
  $('checked').textContent = B.checked
  render()
})()
