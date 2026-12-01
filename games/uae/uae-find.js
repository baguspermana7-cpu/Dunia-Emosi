/* PRD-59 8.21: a search box for the long lists (steps, packing). It reads the text that is on screen, so it works in
   either language and together with the other filters. Nothing is saved: a reload shows the whole list again. */
(function () {
  'use strict'
  function $(id) { return document.getElementById(id) }
  var box = $('u-find'), host = $('phases') || $('groups')
  if (!box || !host) return
  var ITEM = '.u-steps > li, .u-kps > li', clear = $('u-find-x'), out = $('u-find-n').firstElementChild, due = 0
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') }
  // a result must show the word that found it: the head is on screen; a word found only inside a folded step is
  // shown in a line under the head (PRD-59 8.23)
  // inside = the folded part of a step: its buttons (status, print) are controls, not content
  function nodes(root, inside) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), out = [], n
    while ((n = w.nextNode())) if (!n.parentNode.closest(inside ? 'button, select, textarea' : '.u-find-in')) out.push(n.nodeValue)
    return out
  }
  function cut(text, at) {
    var t = text.replace(/\s+/g, ' ').trim(), from = Math.max(0, at - 40), to = Math.min(t.length, at + 60)
    if (from) from = t.indexOf(' ', from) + 1
    if (to < t.length) to = Math.max(t.lastIndexOf(' ', to), at + 1)
    return (from ? '… ' : '') + t.slice(from, to) + (to < t.length ? ' …' : '')
  }
  // '' = not found, ' ' = found in the head, other text = the place inside the step
  function find(li, words) {
    var head = li.querySelector('.u-step-head'), body = li.querySelector('.u-step-body')
    var h = norm(nodes(head || li).join(' ')), rest = words.filter(function (x) { return h.indexOf(x) < 0 })
    if (!rest.length) return ' '
    if (!body) return ''
    var parts = nodes(body, true), note = body.querySelector('textarea')
    if (note && note.value) parts.push(note.value)
    var all = norm(parts.join(' ')), show = ''
    if (!rest.every(function (x) { return all.indexOf(x) >= 0 })) return ''
    parts.some(function (t) { var at = norm(t).indexOf(rest[0]); if (at >= 0) show = cut(t, at); return at >= 0 })
    return show
  }
  function line(li, text) {
    var p = li.querySelector('.u-find-in')
    if (text.length < 2) { if (p) p.remove(); return }
    if (!p) {
      p = document.createElement('p'); p.className = 'u-find-in u-small'
      p.innerHTML = '<span class="u-muted">Di dalam langkah:</span> <span></span>'
      li.insertBefore(p, li.querySelector('.u-step-body'))
    }
    if (p.lastElementChild.textContent !== text) p.lastElementChild.textContent = text
  }
  function apply() {
    due = 0
    var words = norm(box.value).split(/\s+/).filter(Boolean), n = 0
    host.querySelectorAll(ITEM).forEach(function (li) {
      // the item being worked on stays, or a status tap would take the focus away with it
      var got = words.length ? find(li, words) : ' ', hit = !!got || li.contains(document.activeElement)
      line(li, words.length ? got : '')
      li.classList.toggle('u-find-off', !hit)
      if (hit) n++
    })
    host.querySelectorAll('.u-phase').forEach(function (g) { g.classList.toggle('u-find-off', !!words.length && !g.querySelector('.u-steps > li:not(.u-find-off), .u-kps > li:not(.u-find-off)')) })
    document.body.classList.toggle('u-finding', !!words.length)
    // a folded packing group is shown while searching, so its head must say so
    host.querySelectorAll('.u-kg-head').forEach(function (h) { var body = h.nextElementSibling; h.setAttribute('aria-expanded', String(!!words.length || !(body && body.hidden))) })
    clear.hidden = !words.length
    var say = !words.length ? '' : n ? n + ' cocok' : 'Tidak ada yang cocok. Coba kata lain.'
    if (out.dataset.say !== say) { out.dataset.say = say; out.textContent = say }
  }
  function soon() { if (!due) due = requestAnimationFrame(apply) }
  function wipe() { if (!box.value) return; box.value = ''; apply() }
  box.addEventListener('input', soon)
  box.addEventListener('keydown', function (e) { if (e.key === 'Escape') wipe() })
  clear.addEventListener('click', function () { wipe(); box.focus({ preventScroll: true }) })
  // a map entry or a "go to this step" button leads somewhere, so the search must not hide the place it leads to
  document.addEventListener('click', function (e) {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return
    if (e.target.closest('.u-pmap a, [data-act="goto"], a[href*="#step-"]')) wipe()
  }, true)
  window.addEventListener('hashchange', wipe)
  // the list is drawn again after every tick and translated after that
  new MutationObserver(soon).observe(host, { childList: true, subtree: true, characterData: true })
})()
