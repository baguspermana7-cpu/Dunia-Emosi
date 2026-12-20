/* PRD-98 shared train body measure.
 *
 * A train sprite's texture height includes the chimney, pantograph, crane and empty margin, so
 * scaling "tex.height -> N px" gives a body anywhere from 44 % to 100 % of N. TrainFit.body(tex)
 * measures the BODY (visible box minus the narrow top: first row from the top that is at least
 * 50 % of the widest row) from the sprite's own alpha, once per texture.
 *
 *   TrainFit.body(tex) -> { bodyH, visH, visW }   (texture px)  or null when pixels are unreadable
 */
(function () {
  'use strict'
  if (window.TrainFit) return
  var cache = new WeakMap()

  function measure(tex) {
    var src = tex && tex.source && tex.source.resource, fr = tex && tex.frame
    if (!src || !fr) return null
    var res = tex.source.resolution || 1
    var sw = Math.round(fr.width * res), sh = Math.round(fr.height * res)
    if (sw < 2 || sh < 2) return null
    var c = document.createElement('canvas'); c.width = sw; c.height = sh
    var g = c.getContext('2d', { willReadFrequently: true })
    g.drawImage(src, Math.round(fr.x * res), Math.round(fr.y * res), sw, sh, 0, 0, sw, sh)
    var d = g.getImageData(0, 0, sw, sh).data
    var rowW = new Array(sh), y0 = -1, y1 = -1, minX = sw, maxX = -1, wmax = 0
    for (var y = 0; y < sh; y++) {
      var a = -1, b = -1, row = y * sw * 4
      for (var x = 0; x < sw; x++) if (d[row + x * 4 + 3] > 24) { if (a < 0) a = x; b = x }
      rowW[y] = a < 0 ? 0 : b - a + 1
      if (a >= 0) { if (y0 < 0) y0 = y; y1 = y; if (a < minX) minX = a; if (b > maxX) maxX = b; if (rowW[y] > wmax) wmax = rowW[y] }
    }
    if (y0 < 0) return null
    var yt = y0; while (yt < y1 && rowW[yt] < 0.5 * wmax) yt++
    return { bodyH: (y1 - yt + 1) / res, visH: (y1 - y0 + 1) / res, visW: (maxX - minX + 1) / res }
  }

  function body(tex) {
    if (!tex) return null
    if (cache.has(tex)) return cache.get(tex)
    var m = null
    try { m = measure(tex) } catch (_) { m = null }   // tainted canvas (file://) or a 0-size texture
    cache.set(tex, m)
    return m
  }

  window.TrainFit = { body: body }
})()
