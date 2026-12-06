/* DuniaVoice (PRD-71A): the one player for spoken English clips. Owner 2026-12-06: "Pastikan suara itu bisa di
 * trigger atau mute" and "Nggak usah TTS indo. Yg butuh tts itu english aja".
 *
 *   DuniaVoice.play(url, {force})  play one pre-made clip. Muted = nothing plays, unless force (a tap on that clip's
 *                                  own play button is a direct request, K2). Returns true when a clip was started.
 *   DuniaVoice.stop()              stop the clip that is playing.
 *   DuniaVoice.muted() / setMuted(b)        K1, saved per family member, shared by every game.
 *   DuniaVoice.autoplay(dflt) / setAutoplay(b)   K3; dflt is the page's default when the member never chose.
 *   DuniaVoice.rate() / setRate(0.8|1)      K5, playbackRate with the pitch kept.
 *   DuniaVoice.isSet()             true once the member's voice settings were saved (pages migrate old switches).
 *
 * K4: one clip at a time; leaving the page or hiding the tab stops it. K6: a clip the browser refuses (no gesture
 * yet, missing file) is silence, never an error. No speechSynthesis here, ever (S1): every clip is made ahead of time.
 */
(function (W) {
  if (!W || W.DuniaVoice) return
  var KEY = 'dunia-voice', player = null

  function read () {
    try {
      var raw = W.avatarScopedGet ? W.avatarScopedGet(KEY, '') : W.localStorage.getItem(KEY)
      var s = raw ? JSON.parse(raw) : null
      return s && typeof s === 'object' ? s : null
    } catch (e) { return null }
  }
  function write (patch) {
    var s = read() || {}
    for (var k in patch) s[k] = patch[k]
    try { var t = JSON.stringify(s); if (W.avatarScopedSet) W.avatarScopedSet(KEY, t); else W.localStorage.setItem(KEY, t) } catch (e) { /* storage blocked: the choice lasts this visit */ }
    return s
  }
  function appSoundOn () {
    try { return W.DuniaSpeak ? W.DuniaSpeak.soundOn() : true } catch (e) { return true }
  }

  function muted () { var s = read(); return s && typeof s.muted === 'boolean' ? s.muted : !appSoundOn() }
  function setMuted (b) { write({ muted: !!b }); if (b) stop() }
  function autoplay (dflt) { var s = read(); return s && typeof s.autoplay === 'boolean' ? s.autoplay : dflt !== false }
  function setAutoplay (b) { write({ autoplay: !!b }) }
  function rate () { var s = read(); return s && s.rate === 0.8 ? 0.8 : 1 }
  function setRate (r) { write({ rate: r === 0.8 ? 0.8 : 1 }); if (player) player.playbackRate = rate() }
  function isSet () { var s = read(); return !!(s && typeof s.muted === 'boolean') }

  function stop () {
    if (!player) return
    try { player.pause() } catch (e) {}
    player = null
  }
  function play (url, opts) {
    var o = opts || {}
    if (!url || (muted() && !o.force)) return false
    stop()
    try {
      var a = new W.Audio(url)
      a.playbackRate = rate()
      a.preservesPitch = true
      player = a
      var pr = a.play()
      if (pr && pr.catch) pr.catch(function () { if (player === a) player = null })
      return true
    } catch (e) { player = null; return false }
  }

  if (W.addEventListener) {
    W.addEventListener('pagehide', stop)
    if (W.document) W.document.addEventListener('visibilitychange', function () { if (W.document.hidden) stop() })
  }

  W.DuniaVoice = { play: play, stop: stop, muted: muted, setMuted: setMuted, autoplay: autoplay, setAutoplay: setAutoplay, rate: rate, setRate: setRate, isSet: isSet }
})(typeof window !== 'undefined' ? window : this)
