/* DuniaMotion (PRD-105): one motion policy for every game, two levels and never "off".
   Owner rule: reduced motion is gentler, not absent. A device that asks for reduced motion (Android "Remove animations",
   many tablets' power saving) gets the GENTLE version of every effect: the projectile still flies and lands, nothing
   shakes the screen, zooms the camera, flashes hard or letterboxes, distances are halved, particles are cut to 30 %.

     DuniaMotion.level()   'full' | 'gentle'
     DuniaMotion.gentle()  true when level() is 'gentle'
     DuniaMotion.k()       { dist, parts, dur, flash, shake, zoom } for the current level
     DuniaMotion.source()  'app-full' | 'app-gentle' | 'device-reduce' | 'device-normal'
     DuniaMotion.choice()  'auto' | 'full' | 'gentle'      DuniaMotion.set('auto' | 'full' | 'gentle')
     DuniaMotion.on(fn)    called after any change (the device setting, another tab, set())

   The parent's choice lives in localStorage 'du-motion' and wins over the device. The older key du-reduced-motion=1
   still means gentle. ES5, no library, safe to load twice. */
(function () {
  'use strict'
  var W = typeof window !== 'undefined' ? window : this
  if (W.DuniaMotion) return
  var KEY = 'du-motion', fns = []
  var mq = W.matchMedia ? W.matchMedia('(prefers-reduced-motion: reduce)') : null
  var K = {
    full: { dist: 1, parts: 1, dur: 1, flash: 1, shake: true, zoom: true },
    gentle: { dist: 0.5, parts: 0.3, dur: 1.25, flash: 0.35, shake: false, zoom: false }
  }
  function read (k) { try { return W.localStorage ? W.localStorage.getItem(k) : null } catch (e) { return null } }
  function choice () { var c = read(KEY); return c === 'full' || c === 'gentle' ? c : 'auto' }
  function deviceReduce () { return !!(mq && mq.matches) || read('du-reduced-motion') === '1' }
  function source () { var c = choice(); return c === 'full' ? 'app-full' : c === 'gentle' ? 'app-gentle' : deviceReduce() ? 'device-reduce' : 'device-normal' }
  function compute () { var s = source(); return s === 'app-gentle' || s === 'device-reduce' ? 'gentle' : 'full' }
  // the level is read per particle and per frame by the effect modules: keep it, and work it out again only when the
  // device setting, another tab or set() changes it (reading storage + matchMedia on every call cost ~10 % fps, v66.29)
  var cur = compute()
  function level () { return cur }
  function fire () { cur = compute(); for (var i = 0; i < fns.length; i++) { try { fns[i](cur) } catch (e) {} } }
  if (mq) { if (mq.addEventListener) mq.addEventListener('change', fire); else if (mq.addListener) mq.addListener(fire) }
  if (W.addEventListener) W.addEventListener('storage', function (e) { if (!e || e.key === KEY || e.key === 'du-reduced-motion') fire() })
  W.DuniaMotion = {
    level: level,
    gentle: function () { return cur === 'gentle' },
    k: function () { return K[cur] },
    source: source,
    deviceReduce: function () { return !!(mq && mq.matches) },
    choice: choice,
    set: function (c) { try { if (c === 'full' || c === 'gentle') W.localStorage.setItem(KEY, c); else W.localStorage.removeItem(KEY) } catch (e) {} fire() },
    on: function (fn) { if (typeof fn === 'function') fns.push(fn) },
    // the parents' setting row in the main settings sheet (index.html .set-seg [data-motion], #set-motion-note): one device
    // setting, not per child. 'auto' = the tablet decides (its "remove animations" / power saving gives gentle)
    paintSettings: function () {
      if (!W.document) return
      var c = choice(), bs = W.document.querySelectorAll('.set-seg [data-motion]'), note = W.document.getElementById('set-motion-note')
      for (var i = 0; i < bs.length; i++) bs[i].setAttribute('aria-checked', String(bs[i].getAttribute('data-motion') === c))
      if (note) note.textContent = c === 'full' ? 'Semua efek serangan penuh' : c === 'gentle' ? 'Efek tetap ada, lebih tenang' : (deviceReduce() ? 'Tablet ini minta gerak dikurangi: efek lembut' : 'Tablet ini: efek penuh')
    },
    choose: function (c) { W.DuniaMotion.set(c); W.DuniaMotion.paintSettings() },
    version: 1
  }
})()
