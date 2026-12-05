/**
 * RoundKinds: a second, silent round kind for the "listen" slot of Huruf Hutan (G3) and Susun Kata (G8), PRD-58 A4.
 * Speech is off app-wide (duniaCanListen() is false), so the listen slot never played and a session was one kind only.
 *   G8 'missing': the word stands complete except one letter; the tray offers that letter plus 3 others; one tap finishes.
 *   G3 'last' (easy only): the normal picture round, but the blank is the LAST letter of the word.
 * Pure helpers (kindFor, g8Missing, g3Last) take a rnd() in [0,1) so a test can seed them. Nothing here speaks.
 * Loads after game.js (hub part); safe to load twice.
 */
(function () {
  'use strict'
  var W = window
  if (W.RoundKinds) return
  var AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  var ROUNDS = { easy: 6, medium: 10, hard: 12 }   // DIFF[level].rounds in game.js

  function shuffle (arr, rnd) {
    var a = arr.slice()
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t }
    return a
  }
  function distractors (answer, n, rnd) {
    return shuffle(AZ.split('').filter(function (c) { return c !== answer }), rnd).slice(0, n)
  }

  // Which kind is round `roundIndex` (G3: round inside the set; G8: the running round). Old behaviour kept: with
  // canListen the third slot is 'listen'; without it the third slot becomes a silent kind.
  function kindFor (game, roundIndex, level, canListen, maxRound) {
    var i = roundIndex | 0
    if (game === 'g8') return i % 3 === 2 ? (canListen ? 'listen' : 'missing') : 'normal'
    if (game === 'g3') {
      var n = maxRound || ROUNDS[level] || 6, r = i % n
      if (r / n >= 0.6) return 'normal'   // the number rounds at the end of the set
      if (r % 3 === 2) return canListen ? 'listen' : (level === 'easy' ? 'last' : 'normal')
      if (r % 3 === 1 && level !== 'easy') return 'pair'
    }
    return 'normal'
  }

  // G8: every letter placed except one A-Z position (a hyphen is never the gap).
  function g8Missing (word, rnd) {
    var spots = []
    for (var i = 0; i < word.length; i++) if (AZ.indexOf(word[i]) >= 0) spots.push(i)
    var pos = spots[Math.floor(rnd() * spots.length)], answer = word[pos]
    var filled = word.split('').map(function (c, k) { return k === pos ? null : c })
    return { filled: filled, tray: shuffle([answer].concat(distractors(answer, 3, rnd)), rnd), answer: answer, pos: pos }
  }

  // G3 easy: blank the last letter; the tray is the answer plus numChoices-1 other letters.
  function g3Last (word, rnd, numChoices) {
    var pos = word.length - 1, answer = word[pos]
    var filled = word.split('').map(function (c, k) { return k === pos ? null : c })
    return { filled: filled, tray: shuffle([answer].concat(distractors(answer, (numChoices || 3) - 1, rnd)), rnd), answer: answer, pos: pos }
  }

  // G8 round setup, called before the slots are drawn. It pre-fills what g8TapLetter already understands: userInput
  // holds the letters before the gap (the next tap lands on the gap), `tail` the letters after it (appended with the
  // tap, which then completes the word through the normal path). Any other kind just clears the fields.
  function g8Apply (st) {
    st.tail = null; st.gap = -1; st.missingTray = null
    // the eraser has nothing to erase on a 'missing' round, and the bubble names the task of this round
    try {
      var miss = st.kind === 'missing', bk = document.querySelector('#screen-game8 .g8-backspace-btn'), mg = document.getElementById('g8-mg')
      if (bk) bk.style.visibility = miss ? 'hidden' : ''
      if (mg) { if (!mg.dataset.base) mg.dataset.base = mg.innerHTML; if (miss) mg.textContent = 'Satu huruf hilang! Ketuk huruf yang tepat.'; else mg.innerHTML = mg.dataset.base }
    } catch (e) { /* a test without a page: the round state below is what matters */ }
    if (st.kind !== 'missing') return
    var m = g8Missing(st.currentWord, Math.random)
    st.gap = m.pos; st.userInput = st.currentWord.slice(0, m.pos).split(''); st.tail = st.currentWord.slice(m.pos + 1).split('')
    st.missingTray = m.tray
  }

  W.RoundKinds = { kindFor: kindFor, g8Missing: g8Missing, g3Last: g3Last, g8Apply: g8Apply }
})()
