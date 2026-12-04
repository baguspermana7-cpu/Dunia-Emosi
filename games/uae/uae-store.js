/* PRD-59 L3: saving for the two "Relocation to UAE" tools. One localStorage key per tool (device-wide, not per
   child: these are the parent's own records). Backup = a JSON file the parent downloads; restore reads it back and
   only accepts a file made for the same tool. */
(function (root) {
  'use strict'
  var VERSION = 1
  // PRD-59 8.15: saved data can be damaged (a wrong backup file, an older version, an edited value). Every reader
  // gets the same repaired shape here, so no page has to guard each field.
  function plain(o) { return !!o && typeof o === 'object' && !Array.isArray(o) }
  function clean(key, v) {
    if (key === 'dunia-uae-sim-v1') {
      v.history = (Array.isArray(v.history) ? v.history : []).filter(function (r) { return plain(r) && isFinite(r.score) && r.score !== null && Number(r.total) > 0 })
      if ('q' in v && !plain(v.q)) v.q = {}
      if ('wrong' in v && !Array.isArray(v.wrong)) delete v.wrong
      if ('process' in v && !plain(v.process)) delete v.process
    } else if (key === 'dunia-uae-family-meta-v1') {
      if ('kids' in v) v.kids = (Array.isArray(v.kids) ? v.kids : []).map(function (k) { return typeof k === 'string' ? { name: k } : k }).filter(function (k) { return plain(k) && typeof k.name === 'string' && k.name.trim() }).slice(0, 6).map(function (k) { return Object.assign({}, k, { name: k.name.slice(0, 40) }) })
    }
    return v
  }
  function read(key, fallback) {
    try { var raw = localStorage.getItem(key); if (!raw) return fallback; var v = JSON.parse(raw); return plain(v) ? clean(key, v) : fallback } catch (e) { return fallback }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true } catch (e) { return false }
  }
  // extraKeys: other saved keys that belong to the same tool (the family page: its list of children)
  function pack(key, tool, extraKeys) {
    var data = { tool: tool, version: VERSION, saved: new Date().toISOString(), data: read(key, {}) }
    if (extraKeys && extraKeys.length) { data.extra = {}; extraKeys.forEach(function (k) { data.extra[k] = read(k, {}) }) }
    return data
  }
  function backup(key, tool, extraKeys) {
    var data = pack(key, tool, extraKeys)
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    var a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = tool + '-cadangan-' + new Date().toISOString().slice(0, 10) + '.json'
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(function () { URL.revokeObjectURL(a.href) }, 2000)
    return data
  }
  // resolves to the restored data, or rejects with a message a parent can read
  // legacy(d): optional test that lets an older backup with another tool name through
  function restore(key, tool, file, legacy) {
    return new Promise(function (ok, no) {
      if (!file) return no('Tidak ada berkas yang dipilih.')
      var r = new FileReader()
      r.onerror = function () { no('Berkas tidak bisa dibaca.') }
      r.onload = function () {
        var d
        try { d = JSON.parse(String(r.result)) } catch (e) { return no('Berkas ini bukan cadangan yang benar.') }
        if (!plain(d) || !plain(d.data) || (d.tool !== tool && !(legacy && legacy(d)))) return no('Berkas ini cadangan untuk alat lain.')
        var known = Object.keys(api.KEYS).map(function (k) { return api.KEYS[k] })
        if (plain(d.extra)) Object.keys(d.extra).forEach(function (k) { if (k !== key && known.indexOf(k) >= 0 && plain(d.extra[k])) write(k, d.extra[k]) })
        write(key, d.data); ok(d.data, d)
      }
      r.readAsText(file)
    })
  }
  // PRD-59 8.20: two phones, one family. Merging never loses a tick: the further status wins, checked things add up,
  // and where both phones hold a value this phone's stays. a = this phone, b = the other one.
  var RANK = { todo: 0, doing: 1, done: 2 }
  function rank(s) { return RANK[s.status] || 0 }
  function early(a, b) { return a && b ? (a < b ? a : b) : (a || b || '') }
  function bag(x) {
    var o = {}
    if (Array.isArray(x)) x.forEach(function (k) { o[k] = true })
    else if (plain(x)) Object.keys(x).forEach(function (k) { if (x[k]) o[k] = x[k] })
    return o
  }
  function bothNotes(a, b) {
    a = String(a || ''); b = String(b || '')
    if (!b || a.indexOf(b) >= 0) return a
    if (!a || b.indexOf(a) >= 0) return b
    return a + '\n' + b
  }
  function mergeStep(a, b) {
    a = plain(a) ? a : {}; b = plain(b) ? b : {}
    var hi = rank(b) > rank(a) ? b : a, out = Object.assign({}, b, a)
    out.status = ['todo', 'doing', 'done'][rank(hi)]
    out.bring = Object.assign(bag(b.bring), bag(a.bring))
    out.started = early(a.started, b.started)
    out.date = out.status === 'done' ? (hi.date || a.date || b.date || '') : ''
    out.note = bothNotes(a.note, b.note)
    out.actual = String(a.actual || b.actual || '')
    return out
  }
  function merge(a, b) {
    a = plain(a) ? a : {}; b = plain(b) ? b : {}
    var out = Object.assign({}, b, a)
    if (plain(a.steps) || plain(b.steps)) {
      var sa = plain(a.steps) ? a.steps : {}, sb = plain(b.steps) ? b.steps : {}
      out.steps = {}
      Object.keys(Object.assign({}, sb, sa)).forEach(function (id) { out.steps[id] = mergeStep(sa[id], sb[id]) })
    }
    if (plain(a.got) || plain(b.got)) out.got = Object.assign(bag(b.got), bag(a.got))
    if (plain(a.gotp) || plain(b.gotp)) out.gotp = Object.assign(bag(b.gotp), bag(a.gotp))   // PRD-59 8.25: ticks per traveller
    if (Array.isArray(b.kids) && !(Array.isArray(a.kids) && a.kids.length)) out.kids = b.kids
    return out
  }
  var api = { read: read, write: write, pack: pack, backup: backup, restore: restore, merge: merge, KEYS: { docs: 'dunia-uae-docs-v1', sim: 'dunia-uae-sim-v1', family: 'dunia-uae-family-v1', familyMeta: 'dunia-uae-family-meta-v1', koper: 'dunia-uae-koper-v1' } }
  root.UAEStore = api
  if (typeof module !== 'undefined' && module.exports) module.exports = api
  // PRD-59 8.8: folded explanations are part of the printed page
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('beforeprint', function () { var l = document.querySelectorAll('details.u-more:not([open])'); for (var i = 0; i < l.length; i++) { l[i].open = true; l[i].setAttribute('data-print-open', '') } })
    window.addEventListener('afterprint', function () { var l = document.querySelectorAll('details.u-more[data-print-open]'); for (var i = 0; i < l.length; i++) { l[i].open = false; l[i].removeAttribute('data-print-open') } })
  }
})(typeof window !== 'undefined' ? window : globalThis)
