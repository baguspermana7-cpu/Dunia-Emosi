/* PRD-59 section 8.26: one bottom bar with the six relocation tools, and on the long lists a thin bar with the
   count and a "Berikutnya" button that leads to the first unfinished item. One module for every relocation page. */
(function () {
  'use strict'
  var ICO = function (d) { return '<svg aria-hidden="true" class="u-icon" viewBox="0 0 24 24">' + d + '</svg>' }
  var TOOLS = [
    ['relokasi-uae.html', 'Beranda', '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'],
    ['pindah-abudhabi.html', 'Dokumen', '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 13l2 2 4-4"/>'],
    ['visa-keluarga-uae.html', 'Visa', '<circle cx="8" cy="7" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2.5 20c.6-4 2.8-6 5.5-6s4.9 2 5.5 6M13.5 20c.4-3 1.8-4.5 3.5-4.5s3.1 1.5 3.5 4.5"/>'],
    ['koper-uae.html', 'Koper', '<rect x="5" y="7" width="14" height="13" rx="2"/><path d="M9 7V4h6v3M9 11v5M15 11v5"/>'],
    ['larangan-uae.html', 'Dilarang', '<circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/>'],
    ['ujian-sim-abudhabi.html', 'Tes SIM', '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 14.5V21M9.6 11.2L3.5 9.5M14.4 11.2l6.1-1.7"/>']
  ]
  // the page's own count, and what "not finished yet" means on it
  var LISTS = {
    'koper-uae.html': { count: 'kp-done', todo: '.u-kp input[type=checkbox]:not(:checked)', row: '.u-kp' },
    'pindah-abudhabi.html': { count: 'sum-done', todo: '.u-step:not([data-status="done"])', row: '.u-step' },
    'visa-keluarga-uae.html': { count: 'sum-done', todo: '.u-step:not([data-status="done"])', row: '.u-step' }
  }
  var here = location.pathname.split('/').pop()
  // the standalone copy (OUT_COUNTRY_RE) serves the landing page as index.html: a tool page knows the landing page
  // from its own back link, and any page that is not one of the four tools is the landing page itself
  var onTool = TOOLS.slice(1).some(function (t) { return t[0] === here }), back = document.querySelector('.u-top a[href]')
  TOOLS[0][0] = onTool ? (back ? back.getAttribute('href') : TOOLS[0][0]) : (here || './')
  if (!onTool) here = TOOLS[0][0]

  var nav = document.createElement('nav')
  nav.className = 'u-tabs u-noprint'; nav.setAttribute('aria-label', 'Alat relokasi')
  nav.innerHTML = TOOLS.map(function (t) {
    return '<a href="' + t[0] + '"' + (t[0] === here ? ' aria-current="page"' : '') + '>' + ICO(t[2]) + '<span>' + t[1] + '</span></a>'
  }).join('')
  document.body.appendChild(nav)
  document.body.classList.add('u-has-tabs')

  var L = LISTS[here], countEl = L && document.getElementById(L.count)
  if (!countEl) return
  var bar = document.createElement('div')
  bar.className = 'u-gobar u-noprint'; bar.hidden = true
  bar.innerHTML = '<span class="u-gobar-t"><b id="u-next-n"></b></span><button type="button" class="u-btn u-btn-primary" id="u-next-go">Berikutnya</button>'
  document.body.insertBefore(bar, nav)
  var num = bar.querySelector('#u-next-n'), go = bar.querySelector('#u-next-go')
  function shown(e) { return e.getClientRects().length > 0 }
  function sync() { num.textContent = countEl.textContent.trim(); go.disabled = !document.querySelector(L.todo) }
  new MutationObserver(sync).observe(countEl, { childList: true, characterData: true, subtree: true })
  sync()
  // the bar appears when the page's own count is no longer on screen
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { bar.hidden = en[0].isIntersecting; sync() }).observe(countEl)

  function reveal(row) {
    row.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    row.classList.add('u-next-mark'); setTimeout(function () { row.classList.remove('u-next-mark') }, 2000)
    var f = row.querySelector('input, button'); if (f) f.focus({ preventScroll: true })
  }
  go.addEventListener('click', function () {
    var all = [].slice.call(document.querySelectorAll(L.todo)), first = all.filter(shown)[0]
    if (first) return reveal(first.closest(L.row) || first)
    // every unfinished item sits in a folded group: open the first folded group, then look again
    var head = document.querySelector('.u-kg-shut .u-kg-head, .u-phase-shut [aria-expanded="false"]')
    if (!head) return
    head.click()
    setTimeout(function () { var e = [].slice.call(document.querySelectorAll(L.todo)).filter(shown)[0]; if (e) reveal(e.closest(L.row) || e) }, 60)
  })
})()
