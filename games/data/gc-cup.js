/* ==========================================================================
 * gc-cup.js: Turnamen 4 anak for Duel Kartu (PRD-81c, v66.5)
 *
 * A pure, immutable bracket: every function returns a NEW cup and never changes the one it was given. The duel
 * itself is Lawan Teman (two players, one screen); this file only decides who meets whom and who is champion.
 *
 *   var c = GCCup.create([{ name, av }, x4])     // semi 1: player 0 vs 1, semi 2: player 2 vs 3, then the final
 *   GCCup.next(c)            -> index of the next match to play (0, 1, 2), or -1 when there is a champion
 *   GCCup.start(c, i)        -> cup with c.playing = i (only the next match may start)
 *   GCCup.record(c, i, seat) -> seat 0 = the match's first player won, 1 = the second; null = a draw: the same
 *                               match is played again (a cup needs a winner)
 *   GCCup.pair(c, i)         -> [playerA, playerB] of match i (null where a final slot is still open)
 *   GCCup.valid(x)           -> true for a well-formed cup (a save from an older or broken build is dropped)
 * ========================================================================== */
;(function (W) {
  'use strict'
  var N = 4

  function copy (c) {
    return { v: 1, players: c.players.map(function (p) { return { name: p.name, av: p.av } }),
      m: c.m.map(function (x) { return { a: x.a, b: x.b, w: x.w } }), playing: c.playing, champ: c.champ }
  }

  function create (players) {
    if (!Array.isArray(players) || players.length !== N) return null
    return { v: 1, players: players.map(function (p, i) { return { name: String((p && p.name) || 'Pemain ' + (i + 1)), av: String((p && p.av) || '') } }),
      m: [{ a: 0, b: 1, w: null }, { a: 2, b: 3, w: null }, { a: null, b: null, w: null }], playing: null, champ: null }
  }

  function next (c) {
    if (!c || c.champ != null) return -1
    for (var i = 0; i < c.m.length; i++) if (c.m[i].w == null && c.m[i].a != null && c.m[i].b != null) return i
    return -1
  }

  function start (c, i) {
    if (next(c) !== i) return c
    var n = copy(c); n.playing = i; return n
  }

  function record (c, i, seat) {
    if (!c || c.playing !== i || !c.m[i] || c.m[i].w != null) return c
    var n = copy(c); n.playing = null
    if (seat !== 0 && seat !== 1) return n            // a draw: the match stays open and is played again
    var x = n.m[i]; x.w = seat === 0 ? x.a : x.b
    if (i === 0) n.m[2].a = x.w
    if (i === 1) n.m[2].b = x.w
    if (i === 2) n.champ = x.w
    return n
  }

  function pair (c, i) {
    var x = c && c.m[i]; if (!x) return [null, null]
    return [x.a == null ? null : c.players[x.a], x.b == null ? null : c.players[x.b]]
  }

  function isIdx (v) { return v === null || (typeof v === 'number' && v >= 0 && v < N && v % 1 === 0) }
  function valid (x) {
    if (!x || x.v !== 1 || !Array.isArray(x.players) || x.players.length !== N || !Array.isArray(x.m) || x.m.length !== 3) return false
    if (!x.players.every(function (p) { return p && typeof p.name === 'string' && typeof p.av === 'string' })) return false
    if (!x.m.every(function (m) { return m && isIdx(m.a) && isIdx(m.b) && isIdx(m.w) && (m.w === null || m.w === m.a || m.w === m.b) })) return false
    if (x.m[0].a !== 0 || x.m[0].b !== 1 || x.m[1].a !== 2 || x.m[1].b !== 3) return false
    if (x.m[2].a !== x.m[0].w || x.m[2].b !== x.m[1].w) return false
    if (!(x.playing === null || (x.playing >= 0 && x.playing <= 2 && x.playing === next(x)))) return false
    return x.champ === (x.m[2].w === undefined ? null : x.m[2].w)
  }

  W.GCCup = { N: N, create: create, next: next, start: start, record: record, pair: pair, valid: valid }
})(typeof window !== 'undefined' ? window : globalThis)
