/* PRD-59 8.19: one link carries all the notes to another phone. The notes sit after "#", which a browser never sends
   to a server; the app itself sends nothing. Send = build the link and hand it to the share sheet, the clipboard or a
   text box. Receive = show what arrived and write only after the reader says so. */
(function () {
  'use strict'
  var S = window.UAEStore
  if (!S || !document.getElementById('bw-send')) return
  var K = S.KEYS, TOOL = 'relokasi-semua', WHOLE = ['docs', 'family', 'familyMeta', 'koper'], MAX = 400000
  function $(id) { return document.getElementById(id) }
  function plain(o) { return !!o && typeof o === 'object' && !Array.isArray(o) }

  function b64(bytes) {
    var s = ''
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i])
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  }
  function unb64(text) {
    var s = atob(text.replace(/-/g, '+').replace(/_/g, '/')), out = new Uint8Array(s.length)
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i)
    return out
  }
  function pipe(bytes, stream) {
    return new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer().then(function (b) { return new Uint8Array(b) })
  }

  // quiz practice history stays on its own phone: only the licence steps travel
  function pack() {
    var d = { tool: TOOL, version: 1, saved: new Date().toISOString(), keys: {} }
    WHOLE.forEach(function (n) { d.keys[n] = S.read(K[n], {}) })
    var proc = S.read(K.sim, {}).process
    if (plain(proc)) d.keys.simProcess = proc
    return d
  }
  function encode(d) {
    var raw = new TextEncoder().encode(JSON.stringify(d))
    if (typeof window.CompressionStream !== 'function') return Promise.resolve('j.' + b64(raw))
    return pipe(raw, new window.CompressionStream('deflate-raw')).then(function (z) { return 'z.' + b64(z) }, function () { return 'j.' + b64(raw) })
  }
  function decode(text) {
    return new Promise(function (ok, no) {
      if (text.length > MAX) return no()
      var kind = text.slice(0, 2), bytes = unb64(text.slice(2))
      if (kind === 'j.') return ok(bytes)
      if (kind === 'z.' && typeof window.DecompressionStream === 'function') return pipe(bytes, new window.DecompressionStream('deflate-raw')).then(ok, no)
      no()
    }).then(function (bytes) {
      var d = JSON.parse(new TextDecoder().decode(bytes))
      if (!plain(d) || d.tool !== TOOL || !plain(d.keys)) throw new Error('not a notes link')
      return d
    })
  }
  // join = true: merge with what this phone holds (PRD-59 8.20); false: replace it
  function apply(d, join) {
    var ok = true
    WHOLE.forEach(function (n) { if (plain(d.keys[n])) ok = S.write(K[n], join ? S.merge(S.read(K[n], {}), d.keys[n]) : d.keys[n]) && ok })
    if (plain(d.keys.simProcess)) {
      var sim = S.read(K.sim, {})
      ok = S.write(K.sim, Object.assign({}, sim, { process: join ? S.merge(sim.process, d.keys.simProcess) : d.keys.simProcess })) && ok
    }
    return ok
  }

  function say(m) { $('bw-msg').firstElementChild.textContent = m }
  function send() {
    var box = $('bw-text')
    box.hidden = true
    encode(pack()).then(function (code) {
      var text = 'Catatan Relocation to UAE. Buka tautan ini di HP lain:\n' + location.origin + location.pathname + '#bawa=' + code
      function byHand() { box.value = text; box.hidden = false; box.focus(); box.select(); say('Salin teks di bawah ini.') }
      function copy() {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { say('Tautan disalin. Tempel di WhatsApp atau pesan lain.') }, byHand)
        else byHand()
      }
      if (navigator.share) navigator.share({ text: text }).then(function () { say('Tautan dikirim.') }, function (e) { if (!e || e.name !== 'AbortError') copy() })
      else copy()
    })
  }
  $('bw-send').addEventListener('click', send)

  // receive
  var m = /^#bawa=(.+)$/.exec(location.hash)
  if (!m) return
  var panel = $('bw-in'), got = null
  function clearHash() { try { history.replaceState(null, '', location.pathname + location.search) } catch (e) { location.hash = '' } }
  function show(bad) {
    $('bw-in-ok').hidden = bad; $('bw-in-bad').hidden = !bad; $('bw-yes').hidden = bad; $('bw-merge').hidden = bad
    panel.hidden = false
    panel.scrollIntoView({ block: 'start' })
    ;(bad ? $('bw-no') : $('bw-merge')).focus({ preventScroll: true })
  }
  function take(join) {
    if (!got) return
    if (!apply(got, join)) return show(true)
    clearHash(); location.reload()
  }
  decode(m[1]).then(function (d) { got = d; $('bw-in-date').textContent = String(d.saved || '').slice(0, 10); show(false) }, function () { show(true) })
  $('bw-no').addEventListener('click', function () { clearHash(); panel.hidden = true })
  $('bw-merge').addEventListener('click', function () { take(true) })
  $('bw-yes').addEventListener('click', function () { take(false) })
})()
