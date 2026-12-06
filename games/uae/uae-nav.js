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
  // PRD-67 §3 header scene: a generic Abu Dhabi skyline (towers of varied height, palms, low sun, dunes, a road), no
  // logos, no recognisable building, no text. viewBox 1600x260 is cut by the box (slice): a phone shows the middle
  // x 500-1100, a wide screen all of it, a phone on its side the bottom (road, dunes, tower feet). Per page: where the
  // sun stands and one accent (SIM: a real sign on a post; Koper: a suitcase; Visa: a family; Dilarang: a crossed circle).
  function scene(m) {
    var SUN = { home: [960, 62], docs: [640, 58], family: [930, 56], koper: [1040, 60], ban: [640, 58], sim: [760, 62] }[m]
    // x, width, height, colour 0-2, top: 0 flat, 1 stepped, 2 slanted, 3 rounded, 4 spire
    var T = [[40, 70, 96, 1, 0], [130, 54, 128, 0, 2], [200, 80, 84, 2, 1], [300, 60, 150, 0, 4], [380, 90, 110, 1, 3],
      [490, 58, 132, 2, 0], [560, 74, 168, 0, 1], [646, 50, 104, 1, 2], [708, 66, 186, 0, 4], [786, 84, 122, 2, 3],
      [882, 56, 154, 1, 0], [950, 70, 98, 0, 2], [1032, 62, 176, 2, 1], [1106, 80, 116, 0, 3], [1200, 56, 140, 1, 4],
      [1268, 76, 92, 2, 0], [1356, 60, 134, 0, 2], [1430, 88, 106, 1, 1], [1530, 60, 124, 2, 0]]
    var FILL = ['#3f86b0', '#5f9fc6', '#c4723c'], BASE = 206
    function tower(t) {
      // towers under the sun stay below its disk, so the sun is never hidden
      var hgt = (t[0] < SUN[0] + 60 && t[0] + t[1] > SUN[0] - 60) ? Math.min(t[2], BASE - SUN[1] - 64) : t[2]
      t = [t[0], t[1], hgt, t[3], hgt < t[2] ? 0 : t[4]]
      var x = t[0], w = t[1], y = BASE - t[2], f = FILL[t[3]], top = ''
      if (t[4] === 1) top = '<rect x="' + (x + w * 0.18) + '" y="' + (y - 16) + '" width="' + (w * 0.64) + '" height="17" fill="' + f + '"/>'
      if (t[4] === 2) top = '<path d="M' + x + ' ' + (y + 1) + 'L' + (x + w) + ' ' + (y - 22) + 'V' + (y + 1) + 'Z" fill="' + f + '"/>'
      if (t[4] === 3) top = '<path d="M' + x + ' ' + (y + 1) + 'A' + (w / 2) + ' ' + (w / 3) + ' 0 0 1 ' + (x + w) + ' ' + (y + 1) + 'Z" fill="' + f + '"/>'
      if (t[4] === 4) top = '<path d="M' + (x + w / 2 - 3) + ' ' + (y + 1) + 'L' + (x + w / 2) + ' ' + (y - 34) + 'L' + (x + w / 2 + 3) + ' ' + (y + 1) + 'Z" fill="' + f + '"/>'
      return top + '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + t[2] + '" fill="' + f + '"/>' +
        '<rect x="' + (x + 6) + '" y="' + (y + 8) + '" width="' + (w - 12) + '" height="' + (t[2] - 14) + '" fill="url(#usc-win)"/>'
    }
    function palm(x, s) {
      var fr = [-150, -112, -68, -30, 8].map(function (a) {
        return '<path d="M0 0q34-20 66 4q-34-8-66-4z" fill="#2f8f4a" transform="rotate(' + a + ')"/>'
      }).join('')
      return '<g transform="translate(' + x + ' 214) scale(' + s + ')"><path d="M-3 0q-4-40 6-78h5q-8 38-3 78z" fill="#8a5a2b"/>' +
        '<g transform="translate(5 -78)">' + fr + '<path d="M0 0q-30-18-62 2q32-6 62-2z" fill="#3c9e56"/></g></g>'
    }
    var acc = {
      sim: '<rect x="1004" y="150" width="7" height="72" fill="#6f7a84"/><image href="uae/signs/302.webp" x="972" y="96" width="70" height="70"/>',
      koper: '<g transform="translate(720 150) scale(1.25)"><path d="M22 0h26v-12h-26z" fill="none" stroke="#0b5f6e" stroke-width="5"/>' +
        '<rect width="70" height="50" rx="8" fill="#0c8599"/><rect x="14" width="7" height="50" fill="#0b5f6e"/><rect x="49" width="7" height="50" fill="#0b5f6e"/>' +
        '<circle cx="14" cy="54" r="5" fill="#3b3330"/><circle cx="56" cy="54" r="5" fill="#3b3330"/></g>',
      family: '<g fill="#862e9c" transform="translate(740 160)"><circle cx="12" cy="0" r="10"/><path d="M0 14h24l3 44H-3z"/>' +
        '<circle cx="44" cy="2" r="9"/><path d="M33 16h22l5 42H28z"/><circle cx="72" cy="22" r="7"/><path d="M64 33h16l2 25H62z"/>' +
        '<circle cx="94" cy="28" r="6"/><path d="M87 38h14l2 20H85z"/></g>',
      ban: '<rect x="1004" y="150" width="7" height="72" fill="#6f7a84"/><circle cx="1007" cy="124" r="30" fill="#fff" stroke="#d52b2b" stroke-width="9"/>' +
        '<path d="M986 103l42 42" stroke="#d52b2b" stroke-width="9"/>'
    }[m] || ''
    var svg = '<svg class="u-scene-art" viewBox="0 0 1600 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">' +
      '<defs><linearGradient id="usc-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc3e0"/><stop offset=".62" stop-color="#bfe0e6"/><stop offset="1" stop-color="#ffd29a"/></linearGradient>' +
      '<pattern id="usc-win" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="7" height="5" fill="#fff" fill-opacity=".34"/></pattern></defs>' +
      '<rect width="1600" height="260" fill="url(#usc-sky)"/>' +
      '<circle cx="' + SUN[0] + '" cy="' + SUN[1] + '" r="74" fill="#ffc46b" fill-opacity=".45"/><circle cx="' + SUN[0] + '" cy="' + SUN[1] + '" r="48" fill="#ff8a3d"/>' +
      '<path d="M0 206h1600" stroke="#9fbccb" stroke-width="2"/>' + T.map(tower).join('') +
      '<path d="M0 200q200-30 420 6t460-4q240-34 420 2t300 4V230H0z" fill="#f0b35e"/>' +
      '<path d="M0 214q260-18 560 2t620-6q240-10 420 4V232H0z" fill="#e2973f"/>' +
      '<rect y="212" width="1600" height="12" fill="#4a9f4e"/>' +
      [180, 470, 540, 860, 1130, 1420].map(function (x, i) { return palm(x, i % 2 ? 0.86 : 1) }).join('') + acc +
      '<rect y="224" width="1600" height="36" fill="#5d5550"/><path d="M0 242h1600" stroke="#ffd34d" stroke-width="4" stroke-dasharray="34 26"/></svg>'
    var box = document.createElement('div')
    box.className = 'u-scene u-noprint'
    box.innerHTML = svg
    var main = document.querySelector('main')
    if (main) main.parentNode.insertBefore(box, main)
  }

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

  // PRD-67: each tool has its own colour (uae.css [data-mod]) and the page opens on a generic Abu Dhabi skyline
  var MODS = ['home', 'docs', 'family', 'koper', 'ban', 'sim']
  var mod = MODS[Math.max(0, TOOLS.map(function (t) { return t[0] }).indexOf(here))]
  document.body.setAttribute('data-mod', mod)
  scene(mod)

  var nav = document.createElement('nav')
  nav.className = 'u-tabs u-noprint'; nav.setAttribute('aria-label', 'Alat relokasi')
  nav.innerHTML = TOOLS.map(function (t, i) {
    return '<a href="' + t[0] + '" data-mod="' + MODS[i] + '"' + (t[0] === here ? ' aria-current="page"' : '') + '>' + ICO(t[2]) + '<span>' + t[1] + '</span></a>'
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
