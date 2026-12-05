/* PRD-60 section 25 (owner 2026-12-05: "bukan gambar static tetap gitu, tapi relevan dengan soal atau kalimat, akurat
 * presisi", "colourful, seru, full animated"). The picture beside a question is BUILT FROM ITS SENTENCE:
 *   EnglishArt.plan(en, pics)  -> actors, in sentence order: pictured words (a number word in front repeats the picture
 *                                 that many times), a clock set to the time said, weather, time of day, a calendar leaf,
 *                                 a face for a feeling, a person, a colour, a wave for a greeting
 *   EnglishArt.html(actors, o) -> markup; every actor moves (CSS in english.css), still under reduced motion
 * Nothing here prints an English word, so a picture never spells the answer. A sentence with no actor gets none
 * (the page then shows its topic badge): no picture is better than a wrong one.
 */
;(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory()
  else root.EnglishArt = factory()
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict'
  var NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 }
  var WEATHER = { sunny: 'sun', hot: 'sun', dry: 'sun', clear: 'sun', sticky: 'sun', humid: 'sun', sun: 'sun', warm: 'mild', pleasant: 'mild', cool: 'mild',
    cloudy: 'cloud', cloud: 'cloud', clouds: 'cloud', rainy: 'rain', wet: 'rain', rain: 'rain', stormy: 'storm', storm: 'storm', windy: 'wind', wind: 'wind',
    cold: 'snow', chilly: 'snow', freezing: 'snow', snowy: 'snow', snow: 'snow', foggy: 'fog', misty: 'fog' }
  var SKY = { morning: 'morning', afternoon: 'noon', day: 'noon', evening: 'evening', night: 'night', tonight: 'night' }
  var DAY = { monday: 'Senin', tuesday: 'Selasa', wednesday: 'Rabu', thursday: 'Kamis', friday: 'Jumat', saturday: 'Sabtu', sunday: 'Minggu',
    today: 'Hari ini', tomorrow: 'Besok', yesterday: 'Kemarin' }
  var FACE = { happy: 'smile', glad: 'smile', fine: 'smile', well: 'smile', great: 'grin', excited: 'grin', proud: 'grin', cheerful: 'grin', funny: 'grin',
    sad: 'sad', lonely: 'sad', sorry: 'sad', upset: 'sad', angry: 'angry', tired: 'sleepy', sleepy: 'sleepy', bored: 'flat', calm: 'flat', quiet: 'flat',
    scared: 'o', surprised: 'o', afraid: 'o', nervous: 'wavy', worried: 'wavy', shy: 'wavy', confused: 'wavy', hungry: 'hungry', thirsty: 'hungry',
    sick: 'sick', ill: 'sick' }
  var PEOPLE = { sister: 'saudara perempuan', brother: 'saudara laki-laki', cousin: 'sepupu', friend: 'teman', friends: 'teman-teman', aunt: 'bibi', uncle: 'paman',
    son: 'anak laki-laki', daughter: 'anak perempuan', husband: 'suami', wife: 'istri', neighbor: 'tetangga', classmate: 'teman sekelas', nephew: 'keponakan',
    niece: 'keponakan', mother: 'ibu', father: 'ayah', child: 'anak', children: 'anak-anak', parents: 'orang tua', baby: 'bayi', family: 'keluarga', mom: 'Ibu', dad: 'Ayah',
    'sister-in-law': 'ipar', 'brother-in-law': 'ipar', 'mother-in-law': 'ibu mertua', 'father-in-law': 'ayah mertua', driver: 'sopir', nurse: 'perawat',
    officer: 'petugas', landlord: 'pemilik rumah', principal: 'kepala sekolah', cashier: 'kasir', pharmacist: 'apoteker', receptionist: 'resepsionis' }
  var COLOUR = { red: '#e5484d', blue: '#3b7de9', green: '#30a46c', yellow: '#f5c400', orange: '#f76b15', purple: '#8e4ec6', pink: '#e93d82', brown: '#8d5a3b',
    black: '#27272a', white: '#ffffff', grey: '#8b8d98', gray: '#8b8d98' }
  /* a word with a picture under another word, and the fruit that shares its name with a colour */
  var ALIAS = { home: 'house', houses: 'house' }
  var ORANGE = 'assets/db/lib/food/orange.webp', FRUIT_AFTER = { an: 1, the: 1, some: 1, any: 1, or: 1, and: 1, of: 1, this: 1, that: 1, one: 1, eat: 1, eats: 1, like: 1, likes: 1, want: 1, wants: 1 }
  var WAVE = { hello: 1, hi: 1, goodbye: 1, bye: 1, welcome: 1 }

  function words (en) { return String(en).toLowerCase().replace(/[^a-z' -]/g, ' ').split(/\s+/).filter(Boolean) }

  /* the time a sentence says, as [hour, minute], or null */
  function clockOf (w) {
    for (var i = 0; i < w.length; i++) {
      if (NUM[w[i]] && w[i + 1] === "o'clock") return [NUM[w[i]], 0, i, i + 1]
      if (w[i] === 'half' && w[i + 1] === 'past' && NUM[w[i + 2]]) return [NUM[w[i + 2]], 30, i, i + 2]
      if (w[i] === 'quarter' && w[i + 1] === 'past' && NUM[w[i + 2]]) return [NUM[w[i + 2]], 15, i, i + 2]
      if (w[i] === 'quarter' && w[i + 1] === 'to' && NUM[w[i + 2]]) return [(NUM[w[i + 2]] + 10) % 12 + 1, 45, i, i + 2]
    }
    return null
  }

  function plan (en, pics) {
    pics = pics || {}
    var w = words(en), out = [], seen = {}, clock = clockOf(w)
    function add (a) { var k = a.t + ':' + (a.v || a.src); if (!seen[k] && out.length < 3) { seen[k] = 1; out.push(a) } }
    for (var i = 0; i < w.length; i++) {
      var x = w[i]
      if (clock && i >= clock[2] && i <= clock[3]) { if (i === clock[2]) add({ t: 'clock', v: clock[0] + ':' + clock[1], h: clock[0], m: clock[1] }); continue }
      var hit = pics[x] || pics[ALIAS[x]]
      // "six oranges": the six oranges themselves show the number, a second picture of a 6 would only confuse
      if (hit && NUM[x] && ((pics[w[i + 1]] && !NUM[w[i + 1]]) || (pics[w[i + 2]] && !NUM[w[i + 2]]))) continue
      if (hit) {
        var n = NUM[w[i - 1]] || NUM[w[i - 2]] || 1   // "six oranges", "seven brown chairs"
        var fruit = x === 'oranges' || (x === 'orange' && FRUIT_AFTER[w[i - 1]])   // "an orange" is the fruit, "is orange" the colour
        add({ t: 'pic', src: fruit ? ORANGE : hit[0], n: n > 10 ? 1 : n })
      } else if (WEATHER[x]) add({ t: 'weather', v: WEATHER[x] })
      else if (SKY[x]) add({ t: 'sky', v: SKY[x] })
      else if (DAY[x]) add({ t: 'day', v: DAY[x] })
      else if (FACE[x]) add({ t: 'face', v: FACE[x] })
      else if (PEOPLE[x]) add({ t: 'person', v: PEOPLE[x], many: /s$|children|parents|family/.test(x) })
      else if (COLOUR[x]) add({ t: 'colour', v: COLOUR[x] })
      else if (WAVE[x]) add({ t: 'wave', v: 'wave' })
    }
    return out
  }

  var INK = '#2b1d14'
  function svg (cls, body) { return '<svg class="en-act ' + cls + '" viewBox="0 0 100 100" aria-hidden="true">' + body + '</svg>' }
  function sun (cx, cy, r) {
    var rays = ''
    for (var k = 0; k < 8; k++) rays += '<rect x="' + (cx - 2.5) + '" y="' + (cy - r - 15) + '" width="5" height="10" rx="2.5" fill="#f5a524" transform="rotate(' + k * 45 + ' ' + cx + ' ' + cy + ')"/>'
    return '<g class="ea-spin" style="transform-origin:' + cx + 'px ' + cy + 'px">' + rays + '</g><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#ffc53d" stroke="' + INK + '" stroke-width="2.5"/>'
  }
  function cloud (x, y, s, fill, cls) {
    return '<g class="' + (cls || 'ea-drift') + '" transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M10 30a12 12 0 0 1 4-23 16 16 0 0 1 30-2 13 13 0 0 1 8 25z" fill="' + fill + '" stroke="' + INK + '" stroke-width="' + 2.5 / s + '" stroke-linejoin="round"/></g>'
  }
  var draw = {
    weather: function (a) {
      var v = a.v, b = ''
      if (v === 'sun') b = sun(50, 50, 20)
      else if (v === 'mild') b = sun(38, 40, 16) + cloud(34, 46, 1, '#ffffff')
      else if (v === 'cloud') b = cloud(8, 20, 1, '#e8eef6') + cloud(30, 44, 1.1, '#ffffff', 'ea-drift2')
      else if (v === 'rain' || v === 'storm') {
        b = cloud(18, 14, 1.15, v === 'storm' ? '#9aa6b8' : '#cfd9e6', 'ea-still')
        for (var k = 0; k < 5; k++) b += '<rect class="ea-drop" style="animation-delay:' + (-k * 0.17).toFixed(2) + 's" x="' + (26 + k * 12) + '" y="56" width="4" height="12" rx="2" fill="#3b7de9"/>'
        if (v === 'storm') b += '<path class="ea-flash" d="M54 52 42 72h9l-5 18 17-24h-9l6-14z" fill="#ffc53d" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>'
      } else if (v === 'wind') {
        for (var j = 0; j < 3; j++) b += '<path class="ea-gust" style="animation-delay:' + (-j * 0.3).toFixed(1) + 's" d="M10 ' + (32 + j * 20) + 'h' + (46 + j * 8) + 'a9 9 0 1 0-9-9" fill="none" stroke="#5aa9e6" stroke-width="5" stroke-linecap="round"/>'
      } else if (v === 'snow') {
        b = cloud(18, 12, 1.15, '#e8eef6', 'ea-still')
        for (var s = 0; s < 5; s++) b += '<circle class="ea-flake" style="animation-delay:' + (-s * 0.35).toFixed(2) + 's" cx="' + (27 + s * 12) + '" cy="60" r="4" fill="#ffffff" stroke="#5aa9e6" stroke-width="2"/>'
      } else {
        for (var f = 0; f < 4; f++) b += '<rect class="ea-fog" style="animation-delay:' + (-f * 0.4).toFixed(1) + 's" x="' + (12 + (f % 2) * 10) + '" y="' + (24 + f * 15) + '" width="' + (66 - (f % 2) * 14) + '" height="8" rx="4" fill="#b9c2cf"/>'
      }
      return svg('ea-weather', b)
    },
    sky: function (a) {
      var v = a.v, top = { morning: '#bfe3ff', noon: '#8fd0ff', evening: '#ffb37a', night: '#1d2a55' }[v]
      var b = '<rect x="6" y="8" width="88" height="84" rx="14" fill="' + top + '" stroke="' + INK + '" stroke-width="2.5"/>'
      if (v === 'night') {
        b += '<path d="M62 24a20 20 0 1 0 14 34 16 16 0 0 1-14-34z" fill="#ffe9a8" stroke="' + INK + '" stroke-width="2"/>'
        for (var k = 0; k < 4; k++) b += '<circle class="ea-twinkle" style="animation-delay:' + (-k * 0.5).toFixed(1) + 's" cx="' + [24, 38, 20, 46][k] + '" cy="' + [26, 40, 52, 22][k] + '" r="2.6" fill="#ffffff"/>'
      } else {
        b += '<g class="' + (v === 'morning' ? 'ea-rise' : v === 'evening' ? 'ea-set' : 'ea-bob') + '">' + sun(50, v === 'noon' ? 36 : 62, 13) + '</g>'
      }
      b += '<path d="M6 70q22-10 44 0t44 0v8a14 14 0 0 1-14 14H20A14 14 0 0 1 6 78z" fill="' + (v === 'night' ? '#274a3a' : '#7bc86c') + '" stroke="' + INK + '" stroke-width="2.5"/>'
      return svg('ea-sky', b)
    },
    clock: function (a) {
      var hd = (a.h % 12) * 30 + a.m * 0.5, md = a.m * 6, t = ''
      for (var k = 0; k < 12; k++) t += '<rect x="48.5" y="13" width="3" height="' + (k % 3 ? 5 : 9) + '" rx="1.5" fill="' + INK + '" transform="rotate(' + k * 30 + ' 50 50)"/>'
      return svg('ea-clock', '<circle cx="50" cy="50" r="42" fill="#fffaf0" stroke="' + INK + '" stroke-width="4"/>' + t +
        '<g class="ea-hand" style="--to:' + hd + 'deg"><rect x="47.5" y="27" width="5" height="25" rx="2.5" fill="' + INK + '"/></g>' +
        '<g class="ea-hand ea-min" style="--to:' + md + 'deg"><rect x="48.3" y="15" width="3.4" height="37" rx="1.7" fill="#e5484d"/></g><circle cx="50" cy="50" r="4" fill="' + INK + '"/>')
    },
    day: function (a) {
      return '<span class="en-act ea-leaf"><span class="ea-leaf-top"></span><span class="ea-leaf-txt">' + a.v + '</span></span>'
    },
    face: function (a) {
      var v = a.v, mouth = { smile: 'M34 62q16 14 32 0', grin: 'M32 60q18 22 36 0z', sad: 'M34 70q16-13 32 0', angry: 'M36 68q14-8 28 0', sleepy: 'M42 66a8 6 0 1 0 16 0a8 6 0 1 0-16 0',
        flat: 'M36 66h28', o: 'M43 68a7 9 0 1 0 14 0a7 9 0 1 0-14 0', wavy: 'M33 66q6-7 11 0t11 0t11 0', hungry: 'M34 62q16 12 32 0', sick: 'M34 68q8-6 16 0t16 0' }[v]
      var fill = v === 'angry' ? '#ff8f7a' : v === 'sick' ? '#bfe3a1' : v === 'sad' ? '#a8d0ff' : '#ffd24a'
      var b = '<circle cx="50" cy="50" r="40" fill="' + fill + '" stroke="' + INK + '" stroke-width="3.5"/>'
      if (v === 'sleepy') b += '<path d="M28 44q7 6 14 0M58 44q7 6 14 0" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/><text class="ea-zz" x="72" y="26" font-size="16" font-weight="900" fill="' + INK + '">z</text>'
      else b += '<g class="ea-blink"><ellipse cx="35" cy="43" rx="' + (v === 'o' ? 7 : 5) + '" ry="' + (v === 'o' ? 9 : 7) + '" fill="' + INK + '"/><ellipse cx="65" cy="43" rx="' + (v === 'o' ? 7 : 5) + '" ry="' + (v === 'o' ? 9 : 7) + '" fill="' + INK + '"/></g>'
      if (v === 'angry') b += '<path d="M25 30l16 7M75 30l-16 7" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>'
      if (v === 'sad') b += '<path class="ea-tear" d="M70 52q5 9 0 12q-5-3 0-12z" fill="#3b7de9"/>'
      if (v === 'hungry') b += '<path class="ea-bob" d="M46 70q4 12 8 0z" fill="#3b7de9"/>'
      b += '<path d="' + mouth + '" fill="' + (/z$|a8 6|a7 9/.test(mouth) ? '#7a2424' : 'none') + '" stroke="' + INK + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
      return svg('ea-face', b)
    },
    person: function (a) {
      function one (x, s, shirt) { return '<g transform="translate(' + x + ' ' + (100 - 92 * s) + ') scale(' + s + ')"><path d="M22 92V66a18 18 0 0 1 36 0v26z" fill="' + shirt + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/><circle cx="40" cy="30" r="19" fill="#f2c9a0" stroke="' + INK + '" stroke-width="3"/><circle cx="33" cy="29" r="2.6" fill="' + INK + '"/><circle cx="47" cy="29" r="2.6" fill="' + INK + '"/><path d="M33 37q7 6 14 0" fill="none" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/></g>' }
      var b = a.many ? one(2, 0.78, '#3b7de9') + one(40, 0.92, '#e93d82') : one(10, 1, '#30a46c')
      return '<span class="en-act ea-person">' + svg('ea-bob', b).replace('class="en-act ', 'class="') + '<span class="ea-cap">' + a.v + '</span></span>'
    },
    colour: function (a) {
      return svg('ea-colour', '<path class="ea-blob" d="M50 10c22 0 38 14 38 34 0 12-8 14-8 24 0 14-12 22-30 22S14 80 14 62c0-9 6-12 4-22C16 22 30 10 50 10z" fill="' + a.v + '" stroke="' + INK + '" stroke-width="3.5"/><ellipse cx="38" cy="32" rx="9" ry="5" fill="#ffffff" opacity=".55"/>')
    },
    wave: function () {
      return svg('ea-wave', '<g class="ea-waving"><path d="M34 88c-10-10-14-22-12-34l6-30a5 5 0 0 1 10 2l-2 20 6-32a5 5 0 0 1 10 1l-3 30 8-30a5 5 0 0 1 10 2l-6 30 9-22a5 5 0 0 1 9 4L68 62c-3 14-10 22-18 26z" fill="#f2c9a0" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/></g>')
    }
  }

  function html (actors, o) {
    o = o || {}
    return actors.map(function (a, i) {
      var inner
      if (a.t === 'pic') {
        var img = '<img class="ea-img" src="' + (o.base || '') + a.src + (o.q || '') + '" alt="" width="96" height="96" decoding="async">'
        inner = a.n > 1 ? '<span class="en-act ea-many" data-n="' + a.n + '">' + new Array(a.n + 1).join(img) + '</span>' : '<span class="en-act ea-one">' + img + '</span>'
      } else inner = draw[a.t](a)
      return '<span class="ea-slot" style="--i:' + i + '">' + inner + '</span>'
    }).join('')
  }

  return { plan: plan, html: html, clockOf: clockOf, words: words }
})
