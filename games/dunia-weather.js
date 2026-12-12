/* games/dunia-weather.js: window.DuniaWeather, one shared ambient-background effect (2026-12-12)
 *
 * Owner: the game backgrounds get life: pixel lava that flows, sea waves, snow that really settles on the picture,
 * wind with speed lines. Looks copied from two reference clips (pixel lava fall in layers; "snow without new art").
 *
 *   var fx = DuniaWeather.mount(hostEl, { mode, bgUrl, intensity, seed, band, z, fall, timeScale })
 *   fx.set('snow')   change mode      fx.state()  { mode, frames, running, snow, avgMs, reduced, w, h }     fx.destroy()
 *   DuniaWeather.pick({ type, seed })  -> 'lava' | 'waves' | 'snow' | 'wind' | 'rain'   (see pick below)
 *   DuniaWeather.stats()               { frames, avgMs } over all instances (tests)
 *
 * mode    'lava' | 'waves' | 'snow' | 'wind' | 'rain' | 'none'
 * bgUrl   the host's background picture: snow reads it to find the top-facing pixels (tree crowns, ground, rocks) and
 *         turns them white a few at a time, freezes water to pale ice and grades the scene a little colder.
 *         Without it (or when it cannot be read) a snow bank grows along the bottom instead.
 * band    height share (0..0.5) of the lava pool / sea at the bottom of the host; 0 = particles only (for game
 *         canvases that already draw their own ground). Default .2 lava, .22 waves.
 * z       css z-index of the canvas. Default -1: above the host's own background, BELOW everything in it (the host
 *         gets position:relative + isolation:isolate if it needs them). Use a positive number to sit over a game canvas.
 * fixed  true: a position:fixed canvas over the whole viewport (host is only where it is parented, use document.body); for
 *         the full-screen Pixi games. Give it a z a little above the game canvas and below the HUD.
 * after   an element inside host: the canvas is inserted right after it instead of first (stacking by DOM order, use with z 0)
 * timeScale  speeds up the snow settling (tests).
 *
 * One canvas per host, pointer-events none, drawn at 1/4..1/6 resolution and scaled up pixelated. At most 24 draws per
 * second. rAF runs only while the tab is visible AND the host is on screen (IntersectionObserver); a detached host
 * destroys itself. Reduced motion: one still, faint picture and no loop. Zero libraries, zero network (the picture is
 * the page's own).
 */
;(function (W) {
  'use strict'
  if (W.DuniaWeather) return
  var D = W.document
  var CALM = ['waves', 'snow', 'wind']
  var TYPE_MODE = { fire: 'lava', api: 'lava', water: 'waves', air: 'waves', ice: 'snow', es: 'snow', flying: 'wind', dragon: 'wind', terbang: 'wind', naga: 'wind' }
  var FRAME_MS = 1000 / 24
  var totalFrames = 0, totalMs = 0

  // ---------- small helpers ----------
  function hashStr (s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h = ((h ^ s.charCodeAt(i)) * 16777619) >>> 0 } return h >>> 0 }
  function rng (seed) { var s = (seed | 0) || 123456789; return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296 } }
  function C (r, g, b, a) { return (((a === undefined ? 255 : a) << 24) | (b << 16) | (g << 8) | r) >>> 0 }
  function H (hex, a) { var n = parseInt(hex.slice(1), 16); return C((n >> 16) & 255, (n >> 8) & 255, n & 255, a) }
  function clamp (v, a, b) { return v < a ? a : v > b ? b : v }
  function ih (a, b) {   // cheap integer mix, no rng calls in loops (0..255)
    var h = (a * 374761393 + b * 668265263) | 0
    h = (h ^ (h >>> 13)) * 1274126177 | 0
    return ((h ^ (h >>> 16)) >>> 0) & 255
  }
  var SIN = new Float32Array(1024); for (var si = 0; si < 1024; si++) SIN[si] = Math.sin(si / 1024 * 6.283185307)
  function sn (a) { return SIN[((a * 162.9746) | 0) & 1023] }   // sin(a) from a table; the hot loops run it per pixel
  function vnoise (x, y, sd) {   // smooth value noise 0..1
    var xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
    var a = ih(xi, yi + sd) / 255, b = ih(xi + 1, yi + sd) / 255, c = ih(xi, yi + 1 + sd) / 255, d = ih(xi + 1, yi + 1 + sd) / 255
    return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy
  }
  function put (S, x, y, c) { if (x >= 0 && x < S.w && y >= 0 && y < S.h) S.b[y * S.w + x] = c }
  function rect (S, x, y, w, h, c) {
    var x0 = Math.max(0, x), x1 = Math.min(S.w, x + w), y0 = Math.max(0, y), y1 = Math.min(S.h, y + h)
    for (var j = y0; j < y1; j++) for (var i = x0; i < x1; i++) S.b[j * S.w + i] = c
  }

  /* pick(context): the weather a scene keeps. context = { type, seed, mode }.
   * fire -> lava, water -> waves, ice -> snow, flying / dragon -> wind; any other type: seeded among the calm modes.
   * Same context, same answer, always (no Math.random). */
  function pick (ctx) {
    ctx = ctx || {}
    if (ctx.mode && /^(lava|waves|snow|wind|rain|none)$/.test(ctx.mode)) return ctx.mode
    var t = String(ctx.type || '').toLowerCase()
    if (TYPE_MODE[t]) return TYPE_MODE[t]
    return CALM[hashStr('dw:' + (ctx.seed === undefined ? '' : ctx.seed) + ':' + t) % CALM.length]
  }

  // ---------- LAVA ----------
  var LV = {
    fall: [H('#EE6410'), H('#FF8A1A'), H('#FFAE2C'), H('#FFD257')], hi: H('#FFF0B8'), edge: H('#D1481A'),
    pool: [H('#FFB93F'), H('#FF9C20'), H('#F2791A'), H('#DD5518'), H('#B83518')],
    foam: H('#FFD76A'), foamHi: H('#FFF3C2'), crust: H('#47231A'), crustTop: H('#6B3A26'),
    ember: [H('#FFE08A'), H('#FFA722'), H('#FF6B1A')]
  }
  function lavaInit (S) {
    S.noPool = S.band <= 0.01; S.poolTop = S.noPool ? S.h : S.h - Math.max(8, Math.round(S.h * S.band)); S.falls = []
    if (S.fall !== false && S.w >= 60 && !S.noPool) {
      var fw = Math.max(8, Math.round(S.w * 0.15)), xs = S.intensity < 0.6 ? [S.rnd() < 0.5 ? Math.round(S.w * 0.12) : Math.round(S.w * 0.88)] : [Math.round(S.w * 0.1), Math.round(S.w * 0.9)]
      for (var k = 0; k < xs.length; k++) {
        var f = { cx: xs[k], hw: fw >> 1, fw: fw, sp: [], ln: [], st: [], sk: [], ph: S.rnd() * 6 }
        for (var i = 0; i < fw; i++) {
          var s = ih((i / 3) | 0, k + 7 + (S.seed & 255))
          f.sp.push(26 + (s % 20)); f.ln.push(10 + ((s >> 3) % 14)); f.st.push(1 + (s % 2)); f.sk.push(s % 3 === 0 ? 1 : 0)
        }
        S.falls.push(f)
      }
    }
    S.crust = []; for (var c = 0; c < 4; c++) S.crust.push({ x: S.rnd() * S.w, d: 4 + c * Math.max(2, (S.h - S.poolTop) / 6), v: 5 + S.rnd() * 5, ph: S.rnd() * 6 })
    S.em = []; var n = Math.round(16 * S.intensity); for (var e = 0; e < n; e++) S.em.push({ x: 0, y: 0, vx: 0, vy: 0, life: -S.rnd() * 2 })
  }
  function lavaDraw (S, t, dt) {
    var w = S.w, h = S.h, pt = S.poolTop, i, x, y, k, f, A = [120, 80, 46, 22]
    // light on the rock: three hard steps beside each fall and above the pool (hard pixel look, no soft glow)
    var gs = Math.max(2, Math.round(w * 0.03)), fl = 0.82 + 0.18 * Math.sin(t * 6)
    for (i = 0; i < S.falls.length; i++) {
      f = S.falls[i]
      for (k = 0; k < 4; k++) {
        var c = C(255, 128, 32, Math.round(A[k] * fl))
        rect(S, f.cx - f.hw - (k + 1) * gs, 0, gs, pt, c); rect(S, f.cx + f.hw + k * gs, 0, gs, pt, c)
      }
    }
    var gp = Math.max(2, Math.round(h * 0.035))
    if (!S.noPool) for (k = 0; k < 4; k++) rect(S, 0, pt - (k + 1) * gp, w, gp, C(255, 128, 32, Math.round(A[k] * 0.8 * fl)))
    // the falls: vertical stripes in four tones scrolling down at their own speeds, bright streaks, wavy edges
    for (i = 0; i < S.falls.length; i++) {
      f = S.falls[i]; var left0 = f.cx - f.hw
      for (y = 0; y < pt + 3; y++) {
        var xl = left0 + Math.round(1.3 * Math.sin(y * 0.23 + t * 2.3 + f.ph)), xr = left0 + f.fw + Math.round(1.3 * Math.sin(y * 0.19 - t * 2.1 + f.ph))
        for (x = xl; x < xr; x++) {
          var ci = clamp(x - left0, 0, f.fw - 1), col, rim = (x === xl + 1)
          if (x === xl || x === xr - 1) col = LV.edge
          else {
            var ph = y - t * f.sp[ci], ln = f.ln[ci], sub = ph - Math.floor(ph / ln) * ln, tone = f.st[ci]
            if (sub < ln * 0.4) tone = Math.min(3, tone + 1)
            if (ci % 3 === 0) tone = Math.max(0, tone - 1)   // a darker seam between the stripes
            col = LV.fall[tone]
            if (rim) col = LV.fall[Math.min(3, tone + 1)]
            if (f.sk[ci]) { var q = ph * 1.6; q = q - Math.floor(q / 31) * 31; if (q < 6) col = LV.hi }
          }
          put(S, x, y, col)
        }
      }
    }
    // the pool: five tones under a wavy top, moving dashes, a foam hump where the fall lands
    var bh = Math.max(3, Math.round((h - pt) / 5)), fi = S.fi
    for (x = 0; x < (S.noPool ? 0 : w); x++) {
      var top = pt + Math.round(1.5 * Math.sin(x * 0.19 + t * 1.3) + 1.2 * Math.sin(x * 0.07 - t * 0.9)), lift = 0
      for (i = 0; i < S.falls.length; i++) { var dx = Math.abs(x - S.falls[i].cx), r = S.falls[i].hw + 4; if (dx < r) lift = Math.max(lift, Math.round((r - dx) / r * 3 * (1 + 0.3 * Math.sin(t * 6 + x)))) }
      top -= lift
      if (top < 0) top = 0
      for (y = top; y < h; y++) {
        var d = y - top + Math.round(2 * sn(x * 0.11 + t * 0.7 + y * 0.2)), tn = d < 0 ? 0 : d >= bh * 4 ? 4 : (d / bh) | 0, cc = LV.pool[tn]
        if (y === top && lift > 0) cc = LV.foam
        else if (((y * 5 + 3) % 11) === 0 && (((x + ((t * 14 * ((y & 1) ? 1 : -1)) | 0)) % 19 + 19) % 19) < 6) cc = LV.pool[Math.max(0, tn - 1)]
        S.b[y * w + x] = cc
      }
      if (lift > 0 && ih(x, fi >> 1) < 40) put(S, x, top - 1 - (ih(x, 3) & 1), LV.foamHi)
    }
    // dark crust chunks drifting
    for (i = 0; i < (S.noPool ? 0 : S.crust.length); i++) {
      var ch = S.crust[i]; ch.x = (ch.x + ch.v * dt) % (w + 12)
      var cy = pt + Math.round(ch.d + Math.sin(t * 1.5 + ch.ph)), cx = Math.round(ch.x) - 6
      rect(S, cx, cy, 5, 2, LV.crust); rect(S, cx + 1, cy - 1, 3, 1, LV.crustTop)
    }
    // embers
    for (i = 0; i < S.em.length; i++) {
      var m = S.em[i]; m.life -= dt
      if (m.life <= -0.5) {
        var fr = S.falls.length && S.rnd() < 0.6 ? S.falls[(S.rnd() * S.falls.length) | 0] : null
        m.x = fr ? fr.cx + (S.rnd() - 0.5) * fr.fw * 1.4 : S.rnd() * w; m.y = pt - 1; m.vx = (S.rnd() - 0.5) * 18; m.vy = -(14 + S.rnd() * 36); m.life = 1.2 + S.rnd() * 1.6
      }
      if (m.life > 0) {
        m.x += m.vx * dt; m.y += m.vy * dt
        var ec = m.life > 1.6 ? LV.ember[0] : m.life > 0.7 ? LV.ember[1] : LV.ember[2]
        if (m.life < 0.3) ec = (ec & 0x00FFFFFF) | ((Math.round(m.life / 0.3 * 255) << 24) >>> 0)
        rect(S, Math.round(m.x), Math.round(m.y), m.life > 0.9 ? 2 : 1, m.life > 1.6 ? 2 : 1, ec >>> 0)
      }
    }
  }

  // ---------- WAVES ----------
  var WV = { tone: [H('#5BC8EE'), H('#3FB0E3'), H('#2C97D4'), H('#2380C0'), H('#1B68A6')], crest: [H('#BDEBFA'), H('#8FD9F4'), H('#6BC6EC'), H('#52B2E0'), H('#3C9AD0')], foam: H('#F4FCFF'), foam2: H('#BFEAF7'), sp: H('#FFFFFF') }
  function wavesInit (S) {
    S.wTop = S.h - Math.round(S.h * S.band); S.sp = []
    var n = Math.round((S.band > 0 ? 8 : 4) * S.intensity); for (var i = 0; i < n; i++) S.sp.push({ x: 0, y: 0, life: -S.rnd() * 1.5, max: 0.7 })
  }
  function wavesDraw (S, t, dt) {
    var w = S.w, h = S.h, N = 5, yk = [], x, k, y
    if (S.band > 0) {
      var ly = (h - S.wTop) / N
      for (x = 0; x < w; x++) {
        for (k = 0; k < N; k++) {
          var yy = S.wTop + Math.round(k * ly * 0.92 + (1.2 + 0.35 * k) * sn(x * (0.085 + 0.02 * k) + t * (k & 1 ? -1 : 1) * (0.9 + 0.25 * k) + k * 1.7))
          yk[k] = k ? Math.max(yy, yk[k - 1] + 1) : yy
        }
        for (k = 0; k < N; k++) {
          var ye = k < N - 1 ? yk[k + 1] : h, ys = yk[k]
          for (y = ys < 0 ? 0 : ys; y < ye && y < h; y++) S.b[y * w + x] = WV.tone[k]
          var dash = (((x + ((t * 9 * (k & 1 ? -1 : 1)) | 0)) % 11) + 11) % 11
          put(S, x, ys, k === 0 ? WV.foam : (dash < 6 ? WV.crest[k] : WV.tone[k]))
          if (k === 0 && ((x * 3 + ((t * 8) | 0)) % 7) < 4) put(S, x, ys + 1, WV.foam2)
        }
      }
    }
    // sparkles: a pixel plus, twinkling on the water (or anywhere when there is no sea band)
    var top = S.band > 0 ? S.wTop : Math.round(h * 0.5)
    for (k = 0; k < S.sp.length; k++) {
      var s = S.sp[k]; s.life -= dt
      if (s.life <= -0.3) { s.x = Math.round(2 + S.rnd() * (w - 4)); s.y = Math.round(top + 2 + S.rnd() * Math.max(2, h - top - 4)); s.life = s.max }
      if (s.life > 0) {
        var ph = s.life / s.max
        put(S, s.x, s.y, WV.sp)
        if (ph < 0.75 && ph > 0.25) { put(S, s.x - 1, s.y, WV.foam2); put(S, s.x + 1, s.y, WV.foam2); put(S, s.x, s.y - 1, WV.foam2); put(S, s.x, s.y + 1, WV.foam2) }
      }
    }
  }

  // ---------- SNOW ----------
  var SNOW = H('#F4F8FF'), SNOW2 = H('#D4E2F6'), ICE = H('#D8EEF7', 185)   // ice keeps the picture showing through
  function flakesInit (S) {
    var n = Math.round(S.w * S.h / 480 * S.intensity); S.fl = []
    for (var i = 0; i < n; i++) { var near = S.rnd() < 0.3; S.fl.push({ x: S.rnd() * S.w, y: S.rnd() * S.h, vy: near ? 22 + S.rnd() * 14 : 9 + S.rnd() * 8, sw: 1 + S.rnd() * 3, ph: S.rnd() * 6.3, z: near ? 2 : 1 }) }
  }
  function snowInit (S) {
    flakesInit(S); S.cover = 0; S.layer = new Uint32Array(S.w * S.h); S.order = null; S.rev = 0; S.tintA = -1; S.life = 0; S.revN = 0
    if (S.reduced) S.life = 22
    if (S.bgUrl) loadMask(S)
    else {   // no picture to read: a bank grows along the bottom
      S.bank = true
    }
  }
  function loadMask (S) {
    var im = new W.Image(), token = S.token
    try { im.crossOrigin = 'anonymous' } catch (e) {}
    im.onload = function () {
      if (S.dead || S.token !== token) return
      try {
        var cv = D.createElement('canvas'); cv.width = S.w; cv.height = S.h
        var cx = cv.getContext('2d'), iw = im.naturalWidth || im.width, ih2 = im.naturalHeight || im.height
        var sc = Math.max(S.w / iw, S.h / ih2), dw = iw * sc, dh = ih2 * sc
        cx.drawImage(im, (S.w - dw) / 2, (S.h - dh) / 2, dw, dh)
        buildMask(S, cx.getImageData(0, 0, S.w, S.h).data)
      } catch (e) { S.bank = true }
      if (S.stillRedraw) S.stillRedraw()
    }
    im.onerror = function () { S.bank = true }
    im.src = S.bgUrl
  }
  function buildMask (S, d) {
    var w = S.w, h = S.h, n = w * h, L = new Float32Array(n), th = new Uint16Array(n), kind = new Uint8Array(n), i, x, y, rnd = S.rnd
    for (i = 0; i < n; i++) L[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255
    var counts = new Int32Array(257)
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      i = y * w + x
      var r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], l = L[i]
      var up = y > 1 ? (L[i - w] + L[i - 2 * w]) / 2 : l, e = l - up, t
      if (y > 2) { var up2 = (L[i - 2 * w] + L[i - 3 * w]) / 2, e2 = L[i - w] - up2; if (e2 > e && e2 > 0.08) e = e2 * 0.85 }   // a cap two pixels thick, not a one-pixel line
      var water = b > r + 20 && b > g * 0.85 && l > 0.25 && y > h * 0.3
      if (water) { t = 0.3 + 0.35 * rnd(); kind[i] = 1 }
      else if (e > 0.09) t = 0.03 + 0.4 * (1 - Math.min(1, e * 2.5)) + 0.1 * rnd()
      else if (l < 0.1 || y < h * 0.2) t = 1
      else t = 0.5 + 0.42 * (0.78 * vnoise(x / 8, y / 8, S.seed & 63) + 0.22 * rnd()) + (l < 0.25 ? 0.1 : 0)
      th[i] = Math.min(256, Math.floor(t * 256))
      counts[th[i]]++
    }
    var start = new Int32Array(258); for (i = 0; i < 257; i++) start[i + 1] = start[i] + counts[i]
    var order = new Int32Array(start[256]), fill = start.slice(0, 257)
    for (i = 0; i < n; i++) if (th[i] < 256) order[fill[th[i]]++] = i
    S.order = order; S.th = th; S.kind = kind; S.bank = false
  }
  function snowDraw (S, t, dt) {
    var w = S.w, h = S.h, i, x, y
    S.life += dt * S.timeScale
    var c = Math.min(0.74, S.life / 80), tintA = Math.round(34 * Math.min(1, c * 1.2))   // cold grade: light steel blue, at most 13 % alpha
    if (S.order) {
      var want = 0, lim = Math.floor(c * 256); want = 0
      // number of candidates with th < lim: binary-free, walk the pointer forward
      var rev = S.rev, th = S.th, ord = S.order
      while (rev < ord.length && th[ord[rev]] < lim) rev++
      if (tintA !== S.tintA) {
        S.layer.fill(tintA > 0 ? C(150, 192, 240, tintA) : 0)
        for (i = 0; i < rev; i++) S.layer[ord[i]] = paintSnow(S, ord[i])
        S.tintA = tintA
      } else for (i = S.rev; i < rev; i++) S.layer[ord[i]] = paintSnow(S, ord[i])
      S.rev = rev; S.cover = rev / (w * h)
    } else if (S.bank) {
      var hh = Math.round(c * h * 0.13)
      S.layer.fill(0)
      for (x = 0; x < w; x++) { var top = h - hh + Math.round(1.2 * Math.sin(x * 0.13)); for (y = Math.max(top, 0); y < h; y++) S.layer[y * w + x] = y === top ? SNOW : (y === top + 1 ? SNOW2 : SNOW) }
      S.cover = hh / h
    }
    S.b.set(S.layer)
    var wind = 3
    for (i = 0; i < S.fl.length; i++) {
      var f = S.fl[i]; f.y += f.vy * dt
      if (f.y > h) { f.y = -2; f.x = S.rnd() * w }
      var fx = Math.round(f.x + Math.sin(t * 0.9 + f.ph) * f.sw + t * wind)
      fx = ((fx % w) + w) % w
      var fy = Math.round(f.y)
      if (f.z === 2) { rect(S, fx, fy, 2, 2, SNOW) } else put(S, fx, fy, H('#FFFFFF', 190))
    }
  }
  function paintSnow (S, i) { var v = ih(i % S.w, (i / S.w) | 0); return S.kind[i] ? ICE : (v < 36 ? SNOW2 : SNOW) }

  // ---------- RAIN ----------
  function rainInit (S) {
    var n = Math.round(S.w * S.h / 320 * S.intensity); S.dr = []; S.sp = []
    for (var i = 0; i < n; i++) S.dr.push({ x: S.rnd() * (S.w + 20) - 10, y: S.rnd() * S.h, v: 130 + S.rnd() * 80, len: 4 + ((S.rnd() * 4) | 0) })
  }
  function rainDraw (S, t, dt) {
    var h = S.h, i, c1 = H('#D6E9FF', 200), c2 = H('#FFFFFF', 150)
    for (i = 0; i < S.dr.length; i++) {
      var d = S.dr[i]; d.y += d.v * dt; d.x -= d.v * 0.3 * dt
      if (d.y > h) {
        if (S.sp.length < 24 && S.rnd() < 0.5) S.sp.push({ x: d.x, y: h - 1 - ((S.rnd() * h * 0.2) | 0), life: 0.28 })
        d.y = -d.len; d.x = S.rnd() * (S.w + 20) - 10
      }
      for (var k = 0; k < d.len; k++) put(S, Math.round(d.x + k * 0.3), Math.round(d.y - k), k === 0 ? c2 : c1)
    }
    for (i = S.sp.length - 1; i >= 0; i--) {
      var s = S.sp[i]; s.life -= dt
      if (s.life <= 0) { S.sp.splice(i, 1); continue }
      var xx = Math.round(s.x), yy = Math.round(s.y), cc = H('#EAF4FF', Math.round(s.life / 0.28 * 220))
      put(S, xx - 2, yy, cc); put(S, xx + 2, yy, cc); put(S, xx - 1, yy - 1, cc); put(S, xx + 1, yy - 1, cc)
    }
  }

  // ---------- WIND ----------
  var LEAF = [H('#8CC63F'), H('#F2A33A'), H('#D9692B'), H('#6DB33F')]
  function windInit (S) {
    S.dir = S.rnd() < 0.5 ? 1 : -1; S.ln = []; S.lf = []; S.du = []
    var n = Math.round(S.h / 12 * S.intensity), i
    for (i = 0; i < n; i++) S.ln.push({ x: S.rnd() * S.w, y: Math.floor(S.rnd() * S.h), len: 8 + ((S.rnd() * 20) | 0), v: 150 + S.rnd() * 190, a: 0.5 + S.rnd() * 0.5 })
    var m = Math.round(8 * S.intensity); for (i = 0; i < m; i++) S.lf.push({ x: S.rnd() * S.w, y: S.rnd() * S.h, v: 28 + S.rnd() * 40, ph: S.rnd() * 6.3, amp: 3 + S.rnd() * 6, c: LEAF[(S.rnd() * 4) | 0], fall: 4 + S.rnd() * 6 })
    var q = Math.round(24 * S.intensity); for (i = 0; i < q; i++) S.du.push({ x: S.rnd() * S.w, y: Math.floor(S.rnd() * S.h), v: 80 + S.rnd() * 120 })
  }
  function windDraw (S, t, dt) {
    var w = S.w, h = S.h, i, k, dir = S.dir
    for (i = 0; i < S.du.length; i++) { var u = S.du[i]; u.x += dir * u.v * dt; if (u.x > w + 2) u.x = -2; if (u.x < -2) u.x = w + 2; put(S, Math.round(u.x), u.y, H('#E8D9B0', 130)) }
    for (i = 0; i < S.ln.length; i++) {
      var l = S.ln[i]; l.x += dir * l.v * dt
      if (dir > 0 ? l.x - l.len > w : l.x + l.len < 0) { l.x = dir > 0 ? -2 : w + 2; l.y = Math.floor(S.rnd() * h) }
      for (k = 0; k < l.len; k++) {
        var a = Math.round((70 + (k / l.len) * 185) * l.a), px2 = Math.round(l.x - dir * (l.len - 1 - k))
        put(S, px2, l.y, C(255, 255, 255, a))
      }
    }
    for (i = 0; i < S.lf.length; i++) {
      var f = S.lf[i]; f.x += dir * f.v * dt; f.y += f.fall * dt
      if (f.x > w + 4) f.x = -4; if (f.x < -4) f.x = w + 4; if (f.y > h + 3) f.y = -3
      var fx = Math.round(f.x), fy = Math.round(f.y + Math.sin(t * 2 + f.ph) * f.amp)
      put(S, fx, fy, f.c); put(S, fx + 1, fy, f.c); put(S, fx + 1 * dir, fy + 1, f.c)
    }
  }

  var MODE = {
    lava: { init: lavaInit, draw: lavaDraw, band: 0.2 }, waves: { init: wavesInit, draw: wavesDraw, band: 0.22 },
    snow: { init: snowInit, draw: snowDraw, band: 0 }, wind: { init: windInit, draw: windDraw, band: 0 }, rain: { init: rainInit, draw: rainDraw, band: 0 }
  }

  // ---------- the mount ----------
  function mount (host, o) {
    o = o || {}
    var reduced = false
    try { reduced = !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches) } catch (e) {}
    var cv = D.createElement('canvas')
    cv.setAttribute('data-dunia-weather', 'none'); cv.setAttribute('aria-hidden', 'true')
    var z = o.z === undefined ? -1 : o.z
    cv.style.cssText = 'position:' + (o.fixed ? 'fixed' : 'absolute') + ';left:0;top:0;width:100%;height:100%;display:block;pointer-events:none;image-rendering:pixelated;image-rendering:crisp-edges;image-rendering:pixelated;z-index:' + z + (reduced ? ';opacity:.5' : '')
    // the host keeps position / isolation while ANY weather canvas is mounted on it (a re-mount destroys the old one after the new one starts)
    try {
      if (!o.fixed) {
        if (!host.__dwRef) {
          host.__dwRef = 0; host.__dwUndo = []
          if (W.getComputedStyle(host).position === 'static') { host.__dwUndo.push(['position', host.style.position]); host.style.position = 'relative' }
          if (z < 0) { host.__dwUndo.push(['isolation', host.style.isolation]); host.style.isolation = 'isolate' }
        }
        host.__dwRef++
      }
    } catch (e) {}
    if (o.after && o.after.parentNode === host) host.insertBefore(cv, o.after.nextSibling); else host.insertBefore(cv, host.firstChild)
    var ctx = cv.getContext('2d')
    var S = { w: 0, h: 0, px: 4, b: null, img: null, rnd: rng(hashStr('dw' + (o.seed === undefined ? 1 : o.seed))), seed: hashStr(o.seed === undefined ? 1 : o.seed), intensity: clamp(o.intensity === undefined ? 1 : +o.intensity, 0.2, 1.6),
      bgUrl: o.bgUrl || '', timeScale: o.timeScale || 1, fall: o.fall, reduced: reduced, fi: 0, dead: false, token: 0 }
    var mode = 'none', raf = 0, inView = true, last = 0, t = 0, frames = 0, stills = 0, ms = 0, io = null, ro = null, rz = 0, destroyed = false

    function size () {
      var r = o.fixed ? { width: W.innerWidth, height: W.innerHeight } : host.getBoundingClientRect(), cw = Math.max(1, r.width), ch = Math.max(1, r.height)
      S.px = Math.max(4, Math.ceil(Math.max(cw, ch) / 240))
      S.w = Math.max(16, Math.round(cw / S.px)); S.h = Math.max(16, Math.round(ch / S.px))
      cv.width = S.w; cv.height = S.h
      S.img = ctx.createImageData(S.w, S.h); S.b = new Uint32Array(S.img.data.buffer)
    }
    function build () {
      S.token++; S.rnd = rng(hashStr('dw' + (o.seed === undefined ? 1 : o.seed) + mode)); S.t0 = 0
      var M = MODE[mode]; if (!M) return
      S.band = clamp(o.band === undefined ? M.band : +o.band, 0, 0.5)
      S.stillRedraw = reduced ? function () { if (!destroyed) draw(0, true) } : null
      M.init(S)
    }
    function draw (dt, still) {
      var M = MODE[mode]
      if (!M || !S.b) { if (S.b) { ctx.clearRect(0, 0, S.w, S.h) } return }
      var a = W.performance.now()
      S.b.fill(0); S.fi++
      M.draw(S, still ? 2.4 : t, dt)
      ctx.putImageData(S.img, 0, 0)
      var d = W.performance.now() - a
      if (still) stills++; else { frames++; ms += d; totalFrames++; totalMs += d }
    }
    function attached () { return cv.isConnected !== undefined ? cv.isConnected : D.documentElement.contains(cv) }
    function tick (now) {
      raf = 0
      if (destroyed) return
      if (!attached()) { api.destroy(); return }
      if (D.hidden || !inView) return
      raf = W.requestAnimationFrame(tick)
      if (now - last < FRAME_MS - 2) return
      var dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 24
      last = now; t += dt
      draw(dt, false)
    }
    function sync () {
      var want = !destroyed && mode !== 'none' && !reduced && !D.hidden && inView
      if (want && !raf) { last = 0; raf = W.requestAnimationFrame(tick) }
      else if (!want && raf) { W.cancelAnimationFrame(raf); raf = 0 }
    }
    function onVis () { sync() }
    function relayout () {
      if (destroyed) return
      size(); build()
      if (reduced || mode === 'none') draw(0, true)
      sync()
    }
    function set (m) {
      m = MODE[m] ? m : 'none'
      mode = m; cv.setAttribute('data-dunia-weather', m); t = 0
      if (!S.b) size()
      ctx.clearRect(0, 0, S.w, S.h)
      build()
      if (reduced) draw(0, true)
      sync()
    }
    var api = {
      canvas: cv, set: set,
      state: function () { return { mode: mode, frames: frames, stills: stills, running: !!raf, snow: S.cover || 0, avgMs: frames ? ms / frames : 0, reduced: reduced, w: S.w, h: S.h } },
      destroy: function () {
        if (destroyed) return
        destroyed = true; S.dead = true
        if (raf) { W.cancelAnimationFrame(raf); raf = 0 }
        D.removeEventListener('visibilitychange', onVis)
        if (io) io.disconnect(); if (ro) ro.disconnect(); else W.removeEventListener('resize', onResize)
        W.clearTimeout(rz)
        if (cv.parentNode) cv.parentNode.removeChild(cv)
        if (!o.fixed && host.__dwRef && --host.__dwRef === 0) { for (var i = 0; i < host.__dwUndo.length; i++) host.style[host.__dwUndo[i][0]] = host.__dwUndo[i][1]; host.__dwUndo = [] }
      }
    }
    function onResize () { W.clearTimeout(rz); rz = W.setTimeout(relayout, 150) }
    D.addEventListener('visibilitychange', onVis)
    if (W.IntersectionObserver) { io = new W.IntersectionObserver(function (es) { if (!attached()) { api.destroy(); return } inView = es[es.length - 1].isIntersecting; sync() }); io.observe(cv) }
    if (W.ResizeObserver && !o.fixed) { ro = new W.ResizeObserver(function () { var r = o.fixed ? { width: W.innerWidth, height: W.innerHeight } : host.getBoundingClientRect(); if (Math.abs(Math.round(r.width / S.px) - S.w) > 1 || Math.abs(Math.round(r.height / S.px) - S.h) > 1) onResize() }); ro.observe(host) }
    else W.addEventListener('resize', onResize)
    size()
    set(o.mode || 'none')
    return api
  }

  W.DuniaWeather = { mount: mount, pick: pick, MODES: ['none', 'lava', 'waves', 'snow', 'wind', 'rain'], stats: function () { return { frames: totalFrames, avgMs: totalFrames ? totalMs / totalFrames : 0 } } }
})(window)
