/* PRD-59 8.21: a search box for the long lists (steps, packing). It reads the text that is on screen, so it works in
   either language and together with the other filters. Nothing is saved: a reload shows the whole list again. */
(function () {
  'use strict'
  function $(id) { return document.getElementById(id) }
  var box = $('u-find'), host = $('phases') || $('groups')
  if (!box || !host) return
  var ITEM = '.u-steps > li, .u-kps > li', clear = $('u-find-x'), out = $('u-find-n').firstElementChild, due = 0
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') }
  // a step is found by its head (title, office, place, cost): a result must show the word that found it
  function textOf(li) {
    var w = document.createTreeWalker(li.querySelector('.u-step-head') || li, NodeFilter.SHOW_TEXT), s = '', n
    while ((n = w.nextNode())) s += n.nodeValue + ' '
    return norm(s)
  }
  function apply() {
    due = 0
    var words = norm(box.value).split(/\s+/).filter(Boolean), n = 0
    host.querySelectorAll(ITEM).forEach(function (li) {
      // the item being worked on stays, or a status tap would take the focus away with it
      var t = words.length ? textOf(li) : '', hit = words.every(function (x) { return t.indexOf(x) >= 0 }) || li.contains(document.activeElement)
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
