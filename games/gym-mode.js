/* ============================================================================
 * gym-mode.js — the Gym mode chooser (PRD-81 section 3): "Pertarungan Pokémon" (the existing
 * battle, untouched) or "Duel Kartu" (games/gym-card.js). Shown every time the Gym page opens;
 * the last choice is remembered per child (avatarScopedSet 'gym-mode') and highlighted.
 * Choosing Pertarungan Pokémon just removes this layer: the old gym ladder is underneath.
 * ES5, no build step, no emoji.
 * ==========================================================================*/
(function () {
  'use strict'
  var W = window
  function get (k, d) { try { return W.avatarScopedGet ? W.avatarScopedGet(k, d) : d } catch (e) { return d } }
  function set (k, v) { try { if (W.avatarScopedSet) W.avatarScopedSet(k, v) } catch (e) {} }
  function sprite (slug) {
    try { return (typeof pokeSpriteAlt2 === 'function' && pokeSpriteAlt2(slug)) || (typeof pokeSpriteSVG === 'function' && pokeSpriteSVG(slug)) || '' } catch (e) { return '' }
  }
  function esc (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';' }) }
  function team () { try { return (typeof getCurrentPackage === 'function' ? getCurrentPackage() : PLAYER_PACKAGES[0]).team || [] } catch (e) { return [] } }
  function counts () {
    var all = 0, poke = 0, card = 0
    try { all = TRAINERS.length } catch (e) {}
    try { poke = Object.keys(JSON.parse(localStorage.getItem(typeof _g13cBadgeKey === 'function' ? _g13cBadgeKey() : 'g13c_badges') || '{}')).length } catch (e) {}
    try { card = Object.keys((JSON.parse(get('dunia-gymcard-v1', '{}') || '{}').badges) || {}).length } catch (e) {}
    return { all: all, poke: poke, card: card }
  }
  function show () {
    if (document.getElementById('gm-mode')) return
    var last = get('gym-mode', ''), t = team(), n = counts()
    var played = false
    try { played = !!(JSON.parse(get('dunia-gymcard-v1', '{}') || '{}').played) } catch (e) {}
    var three = t.slice(0, 3)
    var el = document.createElement('div')
    el.id = 'gm-mode'
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Pilih mode Gym')
    el.innerHTML =
      '<div class="gm-top"><button type="button" class="gm-back" data-gm="back" aria-label="Kembali">Kembali</button><h1>Gym</h1></div>' +
      '<div class="gm-list">' +
        '<button type="button" class="gm-card gm-poke" data-gm="poke" aria-pressed="' + (last === 'poke') + '">' +
          '<span class="gm-art" aria-hidden="true">' + three.map(function (p, i) { return '<img alt="" src="' + esc(sprite(p.slug)) + '" style="left:' + (i * 30) + 'px;top:' + (i === 1 ? 0 : 34) + 'px">' }).join('') + '</span>' +
          '<span><span class="gm-name">Pertarungan Pokémon</span><span class="gm-sub">Pilih jurus, jawab soal</span>' +
          '<span class="gm-prog">Lencana ' + n.poke + ' / ' + n.all + '</span></span></button>' +
        '<button type="button" class="gm-card gm-duel" data-gm="card" aria-pressed="' + (last === 'card') + '">' +
          (played ? '' : '<span class="gm-new">BARU</span>') +
          '<span class="gm-art" aria-hidden="true">' + three.map(function (p) { return '<span class="gm-fan"><img alt="" src="' + esc(sprite(p.slug)) + '"></span>' }).join('') + '</span>' +
          '<span><span class="gm-name">Duel Kartu</span><span class="gm-sub">Pasang kartu, atur siasat</span>' +
          '<span class="gm-prog">Lencana kartu ' + n.card + ' / ' + n.all + '</span></span></button>' +
      '</div>'
    document.body.appendChild(el)
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-gm]'); if (!b) return
      var k = b.getAttribute('data-gm')
      if (k === 'back') { if (typeof goBack === 'function') goBack(); else history.back(); return }
      set('gym-mode', k)
      el.remove()
      if (k === 'card' && W.GymCard) W.GymCard.open({ onExit: show })
      // first visit, Pertarungan Pokemon: the team picker that used to open on page load opens now
      var firstPoke = false; try { firstPoke = k === 'poke' && !localStorage.getItem('g13c_lastPackage') } catch (e) {}
      if (firstPoke && typeof openPackageSelector === 'function') openPackageSelector()
    })
  }
  W.GymMode = { show: show }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show()
})()
