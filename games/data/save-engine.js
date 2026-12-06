/**
 * Shared progress-save engine for Dunia Emosi standalone games.
 *
 * Hotfix #115 (2026-05-01): standalone games (g6/g14/g15/g16/g19/g20/g21/g22)
 * previously each had hardcoded `localStorage.setItem('dunia-0-progress', ...)`
 * blocks that wrote to slot 0 regardless of which avatar was active. Main app
 * (game.js) reads via avatar-keyed `pkey()` (`dunia-avatar-{slug}-progress`)
 * after Hotfix #103. Result: stars saved by standalone games invisible on
 * world map for non-default avatars.
 *
 * This module exposes:
 *   - `window.saveLevelProgress(gameId, level, stars)` — single source of
 *     truth. Routes write to current active avatar's bucket. Falls back to
 *     `dunia-0-progress` if avatar can't be resolved (boot or no slot picked).
 *     Returns true only when the progress write succeeds; false permits retry.
 *   - `window.activeAvatarBadgeKey(badgeId)` — returns avatar-keyed badge
 *     key, e.g. `dunia-avatar-lion-g13c_badges`. Used by g13c gym ladder.
 *   - `window.lockGameAvatarSession()` — opt in before loading a standalone
 *     game's state. Keeps saves, rewards and question history with that child
 *     when another tab changes the active avatar. A new document selects anew.
 *
 * Usage from any standalone game:
 *
 *   // On level win:
 *   if (typeof saveLevelProgress === 'function') {
 *     saveLevelProgress('g6', S.level, stars)
 *   }
 *
 *   // For g13c badges:
 *   const k = activeAvatarBadgeKey('g13c_badges')
 *   const badges = JSON.parse(localStorage.getItem(k) || '{}')
 *   badges[trainerId] = true
 *   localStorage.setItem(k, JSON.stringify(badges))
 *
 * Both helpers are safe to call before main app boot — they fall back to
 * legacy slot-0 / global keys when slot/avatar isn't yet resolvable.
 */
(function () {
  'use strict';

  const SLUG_MAP = {
    '🦁': 'lion', '🐰': 'rabbit', '🐘': 'elephant', '🦊': 'fox',
    '🐸': 'frog', '🐯': 'tiger', '🐼': 'panda', '🐨': 'koala',
  };

  let sessionLocked = false;
  let sessionAvatar = null;

  function _activeAvatarSlug() {
    if (sessionLocked) return sessionAvatar;
    try {
      const aSlot = JSON.parse(localStorage.getItem('dunia-active-slot') || '[0,1]');
      const slot = (Array.isArray(aSlot) ? parseInt(aSlot[0]) : 0) || 0;
      const slots = JSON.parse(localStorage.getItem('dunia-players') || '[]');
      const animal = slots && slots[slot] && slots[slot].animal;
      return animal ? (SLUG_MAP[animal] || String(animal)) : null;
    } catch (_) {
      return null;
    }
  }

  function lockGameAvatarSession() {
    if (!sessionLocked) {
      sessionAvatar = _activeAvatarSlug();
      sessionLocked = true;
    }
    return sessionAvatar;
  }

  function _progressKey() {
    const av = _activeAvatarSlug();
    return av ? `dunia-avatar-${av}-progress` : 'dunia-0-progress';
  }

  function activeAvatarBadgeKey(suffix) {
    const av = _activeAvatarSlug();
    if (!av) return suffix;  // fallback to legacy global key
    return `dunia-avatar-${av}-${suffix}`;
  }

  function _record(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function saveLevelProgress(gameId, level, stars) {
    if (typeof gameId !== 'string' || !/^g\d+[a-z]?$/.test(gameId) ||
        typeof level !== 'number' || !Number.isFinite(level) ||
        typeof stars !== 'number' || !Number.isFinite(stars)) return false;
    const key = _progressKey();
    let stored = false;
    try {
      const prog = JSON.parse(localStorage.getItem(key) || '{}');
      if (!_record(prog)) throw new TypeError('Invalid saved progress record');
      if (Object.prototype.hasOwnProperty.call(prog, gameId) && !_record(prog[gameId])) {
        throw new TypeError('Invalid saved game record');
      }
      if (!Object.prototype.hasOwnProperty.call(prog, gameId)) prog[gameId] = { completed: [], stars: {} };
      const g = prog[gameId];
      if (g.completed !== undefined && !Array.isArray(g.completed)) throw new TypeError('Invalid completed-level list');
      if (g.stars !== undefined && !_record(g.stars)) throw new TypeError('Invalid level-star record');
      if (g.completed === undefined) g.completed = [];
      if (g.stars === undefined) g.stars = {};
      if (!g.completed.includes(level)) g.completed.push(level);
      if ((g.stars[level] || 0) < stars) g.stars[level] = stars;
      localStorage.setItem(key, JSON.stringify(prog));
      stored = true;
    } catch (e) {
      console.warn('[save-engine] saveLevelProgress fail:', e);
    }
    // Also surface result via sessionStorage so main app pageshow handler
    // can mirror to setLevelComplete (covers the "first migration" path).
    try {
      sessionStorage.setItem(`${gameId}Result`, JSON.stringify({ stars, level }));
    } catch (_) {}
    try { DuniaLevel.end(gameId, level, stars > 0, stars) } catch (_) {}   // PRD-49: a saved level closes as a win
    return stored;
  }

  /* ── per-child collectibles ────────────────────────────────────────────────
     Level progress has been avatar-scoped for a long time, and gym-pokemon
     scopes its badges through activeAvatarBadgeKey(). Several games never got
     the same treatment and still keep per-child things — a museum passport, a
     "master" badge, best stars, a daily streak — under ONE global key, so a
     second child opens the app already holding the first child's collection
     and can never earn it themselves.

     These two helpers make the scoped form the easy one to write. The read
     performs a ONE-TIME migration: if the avatar key is absent but the legacy
     global key exists, that data belonged to whoever was actually playing, so
     it moves to the ACTIVE avatar and the legacy key is removed. Leaving the
     legacy key in place would hand the same collection to the next child too,
     which is the bug being fixed. With no avatar chosen, both helpers use the
     legacy key unchanged and nothing migrates. */
  /* Most legacy keys already begin with "dunia-", and prefixing them again
     gives "dunia-avatar-lion-dunia-g18-master". Strip the duplicate here
     rather than in activeAvatarBadgeKey(), whose existing caller passes a
     bare suffix ("g13c_badges") and whose key must not change. */
  function _scopedKey(suffix) {
    // No avatar chosen: return the key EXACTLY as given. Stripping the prefix
    // here would turn "dunia-g18-master" into "g18-master" and orphan the data
    // of every install that has not picked an avatar.
    if (!_activeAvatarSlug()) return suffix;
    return activeAvatarBadgeKey(String(suffix).replace(/^dunia-/, ''));
  }

  function avatarScopedGet(suffix, fallback) {
    try {
      const key = _scopedKey(suffix);
      const own = localStorage.getItem(key);
      if (own !== null) return own;
      if (key === suffix || !_activeAvatarSlug()) return fallback === undefined ? null : fallback;
      const legacy = localStorage.getItem(suffix);
      if (legacy === null) return fallback === undefined ? null : fallback;
      localStorage.setItem(key, legacy);
      localStorage.removeItem(suffix);
      return legacy;
    } catch (_) {
      return fallback === undefined ? null : fallback;
    }
  }

  function avatarScopedSet(suffix, value) {
    try { localStorage.setItem(_scopedKey(suffix), String(value)); return true }
    catch (_) { return false }
  }

  function avatarScopedRemove(suffix) {
    try {
      localStorage.removeItem(_scopedKey(suffix));
      return true;
    } catch (_) { return false }
  }

  // Child profile (docs/prd/PRD-19a): what the name screen stored for the child who is playing, readable on every
  // page that loads this file. The slot is found by the avatar this page plays as, so a page that locked its child
  // keeps that child's band after a sibling picks another slot.
  const AGE_BANDS = { cilik: '5-6', tumbuh: '7-8', pintar: '9-10' };
  function _playingSlot() {
    try {
      const av = _activeAvatarSlug();
      if (!av) return null;
      const slots = JSON.parse(localStorage.getItem('dunia-players') || '[]');
      const aSlot = JSON.parse(localStorage.getItem('dunia-active-slot') || '[0,1]');
      const idx = (Array.isArray(aSlot) ? parseInt(aSlot[0]) : 0) || 0;
      const slugOf = s => s && s.animal ? (SLUG_MAP[s.animal] || String(s.animal)) : null;
      if (slugOf(slots[idx]) === av) return slots[idx];
      return slots.find(s => slugOf(s) === av) || null;
    } catch (_) { return null }
  }
  const DuniaProfile = {
    // a child with no band on record plays as 7-8 everywhere game.js reads it (state.players[i].ageTier || 'tumbuh')
    ageTier() { const s = _playingSlot(); return (s && AGE_BANDS[s.ageTier]) ? s.ageTier : 'tumbuh' },
    age() { return AGE_BANDS[DuniaProfile.ageTier()] }
  };

  // The parent's "Getar" setting (index settings, 'dunia-emosi-vibrate' = 'off') applies to every game: 15 calls in 7
  // game pages buzzed through it until 2026-11-14 (docs/prd/PRD-32). One guard here instead of one check per call site,
  // so a future call cannot forget it.
  DuniaProfile.vibrateOn = function () { try { return localStorage.getItem('dunia-emosi-vibrate') !== 'off' } catch (_) { return true } };
  // The parent's "Suara" setting ('dunia-emosi-sound' = 'off'), same shape. Games read it through DuniaSpeak.soundOn()
  // (games/data/speak.js), which defers here; it was read directly in 17 files until v64.54 (audit A-13).
  DuniaProfile.soundOn = function () { try { return localStorage.getItem('dunia-emosi-sound') !== 'off' } catch (_) { return true } };
  try {
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (nav && typeof nav.vibrate === 'function' && !nav.vibrate.__duniaGuard) {
      const raw = nav.vibrate.bind(nav);
      const guarded = function (pattern) { return DuniaProfile.vibrateOn() ? raw(pattern) : false };
      guarded.__duniaGuard = true;
      nav.vibrate = guarded;
    }
  } catch (_) {}

  // Settings per child (docs/prd/PRD-18): every game reads the global keys ('dunia-emosi-sound' ...); each child keeps
  // its own copy under 'dunia-settings' and it is put into the global keys when that child plays. Never read through
  // avatarScopedGet on the global key names: that would move them into one child's scope.
  const SETTING_KEYS = ['dunia-emosi-sound', 'dunia-emosi-vibrate', 'dunia-emosi-mathadv'];
  DuniaProfile.saveSettings = function () {
    try {
      if (!_activeAvatarSlug()) return false;
      const o = {};
      SETTING_KEYS.forEach(k => { const v = localStorage.getItem(k); if (v !== null) o[k] = v });
      return avatarScopedSet('dunia-settings', JSON.stringify(o));
    } catch (_) { return false }
  };
  // one time: every child already on this device starts from the settings in force now, so the update changes nothing
  // anyone hears; a child added later starts from the defaults (sound on, vibration on, maths normal)
  function _migrateSettings() {
    if (localStorage.getItem('dunia-settings-v1')) return;
    const o = {};
    SETTING_KEYS.forEach(k => { const v = localStorage.getItem(k); if (v !== null) o[k] = v });
    const slots = JSON.parse(localStorage.getItem('dunia-players') || '[]');
    slots.forEach(sl => {
      const slug = sl && sl.animal ? (SLUG_MAP[sl.animal] || String(sl.animal)) : null;
      if (slug && localStorage.getItem('dunia-avatar-' + slug + '-settings') === null) localStorage.setItem('dunia-avatar-' + slug + '-settings', JSON.stringify(o));
    });
    localStorage.setItem('dunia-settings-v1', '1');
  }
  DuniaProfile.applySettings = function () {
    try {
      if (!_activeAvatarSlug()) return 'no-child';
      _migrateSettings();
      const raw = localStorage.getItem(_scopedKey('dunia-settings'));
      const o = raw === null ? {} : (JSON.parse(raw) || {});
      SETTING_KEYS.forEach(k => { if (k in o) localStorage.setItem(k, String(o[k])); else localStorage.removeItem(k) });
      if (raw === null) DuniaProfile.saveSettings();
      return raw === null ? 'defaults' : 'applied';
    } catch (_) { return 'error' }
  };
  try { DuniaProfile.applySettings() } catch (_) {}

  // PRD-08c: every game that asks a question reports the answer, without paying for it on its first screen.
  // DuniaAnswer({domain, skill, item, ok, tries, ms}) emits DuniaBus 'answer' (the learning log and the mastery score
  // listen); on a page that has not loaded them, the three files load on the first answer (same folder and ?v= token
  // as this script), and the answers given meanwhile are sent in order once they are there.
  const _ansQ = [];
  let _ansLoading = false;
  const _myScript = (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) || '';
  // DuniaEmit(type, payload): put an event on DuniaBus, loading the bus + learning log + mastery first when the page
  // does not have them (PRD-49: also level:start, level:end, reward). Events wait in order until the bus is there.
  function DuniaEmit(type, payload) {
    try {
      // while the loader is still bringing modules in, queue: an event sent before the last one arrives would reach
      // nobody (PRD-16C: level:end passed the feeling card by) and overtake the queued level:start
      if (window.DuniaBus && window.LearningLog && !_ansLoading) return window.DuniaBus.emit(type, payload);
      _ansQ.push([type, payload]);
      if (_ansLoading || !_myScript) return null;
      _ansLoading = true;
      const base = _myScript.replace(/[^/]*$/, ''), q = _myScript.indexOf('?') >= 0 ? _myScript.slice(_myScript.indexOf('?')) : '';
      const files = ['dunia-bus.js', 'learning-log.js', 'item-stats.js', 'mastery.js', 'reward-book.js', 'session-rhythm.js', 'feeling-checkin.js'].filter(f => ![...document.scripts].some(s => (s.getAttribute('src') || '').split('?')[0].split('/').pop() === f));
      (function next() {
        const f = files.shift();
        if (!f) { _ansLoading = false; if (window.RewardBook) window.RewardBook.attach(); /* PRD-22: a book loaded before the bus */ if (window.DuniaRhythm) window.DuniaRhythm.attach(); /* PRD-21 */ if (window.DuniaFeeling && window.DuniaFeeling.attach) window.DuniaFeeling.attach(); /* PRD-16C */ if (window.DuniaBus) _ansQ.splice(0).forEach(x => { try { window.DuniaBus.emit(x[0], x[1]) } catch (_) {} }); return }
        const el = document.createElement('script'); el.src = base + f + q; el.onload = el.onerror = next; document.head.appendChild(el);
      })();
    } catch (_) {}
    return null;
  }

  function DuniaAnswer(payload) { return DuniaEmit('answer', payload) }

  // PRD-49 DuniaLevel: one level:start and one level:end per level. start() opens the level; end() closes it once
  // (a second end, or an end with nothing open, says nothing). saveLevelProgress closes an open level as a win.
  let _openLevel = null;
  const DuniaLevel = {
    start(game, level) {
      _openLevel = { game: String(game), level: +level || 1, t: Date.now() };
      DuniaEmit('level:start', { game: _openLevel.game, level: _openLevel.level });
    },
    end(game, level, win, stars) {
      if (!_openLevel || _openLevel.game !== String(game)) return false;
      const o = _openLevel; _openLevel = null;
      DuniaEmit('level:end', { game: o.game, level: +level || o.level, win: !!win, stars: Math.max(0, +stars || 0), ms: Date.now() - o.t });
      return true;
    },
    open() { return _openLevel ? { game: _openLevel.game, level: _openLevel.level } : null }
  };

  // DuniaLoad('boss-round.js', cb): a data/ module loaded only when it is needed (same folder and ?v= token as this
  // script); cb runs once it ran or failed to load (offline: the caller goes on without it). Used by PRD-40 bosses.
  function DuniaLoad(file, cb) {
    try {
      if (!_myScript) { if (cb) cb(); return }
      const base = _myScript.replace(/[^/]*$/, ''), q = _myScript.indexOf('?') >= 0 ? _myScript.slice(_myScript.indexOf('?')) : '';
      const el = document.createElement('script'); el.src = base + file + q;
      el.onload = el.onerror = function () { if (cb) cb() }; document.head.appendChild(el);
    } catch (_) { if (cb) cb() }
  }

  // A question that is only text ({q, ans, wrong} banks of the arcade games): its domain and skill read from the words,
  // in the learning log's names (learning-log.js SKILL / DOMAIN), so a parent never sees "Lainnya".
  const _OPS = { '+': 'tambah', '-': 'kurang', '\u2212': 'kurang', '\u00d7': 'kali', 'x': 'kali', '*': 'kali', '\u00f7': 'bagi', ':': 'bagi', '/': 'bagi' };
  function answerKind(text) {
    const t = String(text || '');
    const m = t.match(/\d\s*([+\-\u2212\u00d7x*\u00f7:/])\s*\d/);
    if (m) return { domain: 'matematika', skill: _OPS[m[1]] || 'tambah' };
    if (/huruf awal|huruf depan|mana huruf/i.test(t)) return { domain: 'bahasa', skill: 'awal' };
    if (/suku kata|lawan kata|sama arti|kata/i.test(t)) return { domain: 'bahasa', skill: 'bahasa' };
    if (/pola|lanjutkan|berikutnya/i.test(t)) return { domain: 'logika', skill: 'pattern' };
    if (/bentuk|segi|lingkaran|kotak/i.test(t)) return { domain: 'bentuk', skill: 'shape' };
    if (/berapa|total|jumlah|hitung|sisa/i.test(t)) return { domain: 'matematika', skill: 'count' };
    if (/sedih|senang|marah|takut|perasaan|merasa/i.test(t)) return { domain: 'emosi', skill: 'emosi' };
    return { domain: 'umum', skill: 'umum' };
  }
  function DuniaAnswerQ(text, ok, ms, tries) {
    const k = answerKind(text);
    return DuniaAnswer({ domain: k.domain, skill: k.skill, item: String(text || '').slice(0, 80), ok: !!ok, tries: tries || 1, ms: ms == null ? null : ms });
  }

  // PRD-21: a rest screen the parent's time limit put up stays up on every page until the parent gate opens it
  try { if (typeof window !== 'undefined' && localStorage.getItem('dunia-rest') && !window.DuniaRhythm) DuniaLoad('session-rhythm.js') } catch (_) {}

  if (typeof window !== 'undefined') {
    window.DuniaProfile = DuniaProfile;
    window.DuniaAnswerQ = DuniaAnswerQ;
    window.DuniaAnswerKind = answerKind;
    window.DuniaAnswer = DuniaAnswer;
    window.DuniaEmit = DuniaEmit;
    window.DuniaLevel = DuniaLevel;
    window.DuniaLoad = DuniaLoad;
    window.saveLevelProgress = saveLevelProgress;
    window.activeAvatarBadgeKey = activeAvatarBadgeKey;
    window.avatarScopedGet = avatarScopedGet;
    window.avatarScopedSet = avatarScopedSet;
    window.avatarScopedRemove = avatarScopedRemove;
    window._activeAvatarSlug = _activeAvatarSlug;
    window.lockGameAvatarSession = lockGameAvatarSession;
  }
})();
