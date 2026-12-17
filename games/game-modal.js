/**
 * Unified game result modal for standalone game pages
 * Usage: GameModal.show({ title, stars, msg, emoji, onNext, onAgain, onBack, onExtra })
 *   onNext  → "Level Berikutnya ➡️" (optional, primary button)
 *   onAgain → "Main Lagi 🔄"
 *   onBack  → "Kembali 🏠"
 *   onExtra → { label, action } custom button
 */
const GameModal = (() => {
  let overlay;

  function init() {
    if (document.getElementById('gm-overlay')) return;

    const css = document.createElement('style');
    css.textContent = `
      #gm-overlay{position:fixed;inset:0;z-index:9000;display:none;align-items:center;justify-content:center;background:rgba(15,10,30,0.78);backdrop-filter:blur(14px)}
      #gm-overlay.show{display:flex}
      #gm-card{background:linear-gradient(160deg,#f8f0ff,#ede2f6);border:2px solid rgba(180,160,220,0.45);border-radius:28px;padding:32px 24px;text-align:center;width:min(340px,92vw);box-shadow:0 16px 48px rgba(100,60,160,0.18);animation:gmSlideIn .4s cubic-bezier(.34,1.56,.64,1)}
      @keyframes gmSlideIn{from{opacity:0;transform:scale(0.88) translateY(24px)}to{opacity:1;transform:scale(1) translateY(0)}}
      #gm-emoji{font-size:56px;margin-bottom:4px}
      #gm-title{font-size:26px;font-weight:900;color:#3b2066;margin-bottom:8px;font-family:'Fredoka One',sans-serif}
      #gm-stars{font-size:34px;letter-spacing:4px;margin-bottom:8px}
      #gm-msg{color:#6b5080;font-size:14px;margin-bottom:20px;line-height:1.5}
      #gm-btns{display:flex;flex-direction:column;gap:8px}
      .gm-btn{display:block;width:100%;padding:14px;border:none;border-radius:18px;font-size:16px;font-weight:900;cursor:pointer;font-family:'Fredoka One',sans-serif;-webkit-tap-highlight-color:transparent;transition:transform .1s}
      .gm-btn:active{transform:scale(0.93)}
      .gm-btn-primary{background:linear-gradient(160deg,#a78bfa,#8b5cf6);color:#fff;box-shadow:0 4px 0 #6d28d9}
      .gm-btn-green{background:linear-gradient(160deg,#4ade80,#22c55e);color:#fff;box-shadow:0 4px 0 #15803d}
      .gm-btn-secondary{background:rgba(139,92,246,0.06);color:#6b5080;border:1.5px solid rgba(139,92,246,0.22)}
      @keyframes gmConf{0%{transform:translateY(0) translateX(0) rotate(0);opacity:1}100%{transform:translateY(100vh) translateX(var(--dx,0)) rotate(var(--rot,720deg));opacity:0}}
    `;
    document.head.appendChild(css);

    overlay = document.createElement('div');
    overlay.id = 'gm-overlay';
    overlay.innerHTML = '<div id="gm-card"><div id="gm-emoji"></div><div id="gm-title"></div><div id="gm-stars"></div><div id="gm-msg"></div><div id="gm-btns"></div></div>';
    document.body.appendChild(overlay);
  }

  // UISprites polish (guarded — falls back to emoji when the pack/engine is absent)
  function _ui(pack,name,emoji,px){ try{ if(window.UISprites&&UISprites.imgHTML){ var h=UISprites.imgHTML(pack,name,{style:'width:'+(px||'1em')+';height:'+(px||'1em')+';object-fit:contain;vertical-align:middle;display:inline-block',emoji:emoji}); if(h) return h; } }catch(e){} return null; }
  function _emojiSprite(e,px){ if(!window.UISprites) return null; var bn=UISprites.badgeName&&UISprites.badgeName(e); if(bn) return _ui('badge',bn,e,px); var cn=UISprites.confName&&UISprites.confName(e); if(cn) return _ui('conf',cn,e,px); if(e==='⭐'||e==='🌟'||e==='✨') return _ui('eco','star',e,px); return null; }
  function _starsHtml(f,em){ var fs=_ui('eco','star','⭐','1em'), es=_ui('eco','star-empty','☆','1em'); if(!fs||!es) return null; var o=''; var i; for(i=0;i<f;i++)o+=fs; for(i=0;i<em;i++)o+=es; return o; }

  function show({ emoji = '🏆', title = '', stars = 0, msg = '', onNext, onAgain, onBack, onExtra, onAchievements }) {
    init();
    // Coerce contradictory caller inputs: 0-star can never be "Sempurna"/"Hebat"/"Bagus"
    // or show a "Level Berikutnya" button. Standardize fail-state messaging.
    const normalizedStars = Math.max(0, Math.min(5, stars|0));
    let finalEmoji = emoji, finalTitle = title, finalMsg = msg, allowNext = !!onNext;
    // ONE list of boasting phrases for every branch. The 0-star branch used to
    // carry a shorter list of its own, so a caller saying "Tidak ada kesalahan!
    // 100% benar semua!" kept that message under a "Gagal! Coba Lagi" title —
    // the exact contradiction Task #44 was opened for, still reachable at the
    // worst possible score. Caught by tools/qa-modal-truth.mjs.
    const BRAG = /sempurna|hebat|luar biasa|keren|tidak ada kesalahan|100%|benar semua|all correct|perfect/i;
    if (normalizedStars === 0) {
      finalEmoji = '😞';
      finalTitle = 'Gagal! Coba Lagi';
      if (BRAG.test(finalMsg) || !finalMsg) {
        finalMsg = 'Belum ada jawaban benar. Jangan menyerah, ayo coba lagi!';
      }
      allowNext = false; // no level advance on fail
    } else if (normalizedStars <= 2) {
      // Guard: low stars but caller passed success-tone title OR message — downgrade both.
      // Fixes Task #44 P0: "Selesai!" + 1★ + "Sempurna! Tidak ada kesalahan!" contradiction.
      if (BRAG.test(finalTitle)) finalTitle = 'Coba Lagi';
      if (BRAG.test(finalMsg)) {
        finalMsg = normalizedStars === 1 ? 'Kamu hampir dapat bintang lebih banyak — coba lagi!' : 'Sudah bagus, tapi masih bisa lebih baik!'
      }
    } else if (normalizedStars === 3 && /sempurna|luar biasa/i.test(finalTitle)) {
      finalTitle = 'Bagus!'
    }

    { var _es=_emojiSprite(finalEmoji,'56px'); if(_es) document.getElementById('gm-emoji').innerHTML=_es; else document.getElementById('gm-emoji').textContent = finalEmoji; }
    document.getElementById('gm-title').textContent = finalTitle;
    { var _f=Math.min(normalizedStars,5), _e=Math.max(0,5-normalizedStars); var _sh=_starsHtml(_f,_e); if(_sh) document.getElementById('gm-stars').innerHTML=_sh; else document.getElementById('gm-stars').textContent = '⭐'.repeat(_f) + '☆'.repeat(_e); }
    document.getElementById('gm-msg').textContent = finalMsg;

    const btns = document.getElementById('gm-btns');
    btns.innerHTML = '';

    // Level Berikutnya — green, top priority. Requires stars >= 3 (passing grade) AND caller approval.
    if (allowNext && normalizedStars >= 3) {
      const b = document.createElement('button');
      b.className = 'gm-btn gm-btn-green';
      b.textContent = 'Level Berikutnya ➡️';
      b.onclick = () => { hide(); onNext(); };
      btns.appendChild(b);
    }

    if (onAgain) {
      const b = document.createElement('button');
      b.className = 'gm-btn gm-btn-primary';
      b.textContent = 'Main Lagi 🔄';
      b.onclick = () => { hide(); onAgain(); };
      btns.appendChild(b);
    }
    if (onExtra) {
      const b = document.createElement('button');
      b.className = 'gm-btn gm-btn-secondary';
      b.textContent = onExtra.label;
      b.onclick = () => { hide(); onExtra.action(); };
      btns.appendChild(b);
    }
    // v54.47: dedicated slot for opening the TrainShared Achievement Wall.
    // Provided as its own callback (not onExtra) so train games can keep their
    // existing onExtra usage (e.g. G14 "Ganti Kereta") and still surface the
    // 🏆 wall right after a level finishes. Backwards-compatible — older
    // callers that don't pass onAchievements get the same modal as before.
    if (onAchievements) {
      const b = document.createElement('button');
      b.className = 'gm-btn gm-btn-secondary';
      b.textContent = '🏆 Pencapaian';
      b.onclick = () => { hide(); onAchievements(); };
      btns.appendChild(b);
    }
    if (onBack) {
      const b = document.createElement('button');
      b.className = 'gm-btn gm-btn-secondary';
      b.textContent = 'Kembali 🏠';
      b.onclick = () => { hide(); onBack(); };
      btns.appendChild(b);
    }

    overlay.classList.add('show');

    // Graded celebration effects based on star count
    const stars_fx = normalizedStars;
    if (stars_fx >= 5) {
      _gmConfetti(60, ['#FCD34D','#FBBF24','#FFD700','#F43F5E','#8B5CF6','#14B8A6','#38BDF8','#A3E635'], 0.4, 25)
      setTimeout(() => _gmConfetti(40, ['#FCD34D','#FBBF24','#FFD700','#FDE68A'], 0.5, 30), 300)
    } else if (stars_fx >= 4) {
      _gmConfetti(30, ['#F43F5E','#FCD34D','#14B8A6','#38BDF8','#8B5CF6','#A3E635'], 0.2, 35)
    } else if (stars_fx >= 3) {
      _gmConfetti(12, ['#94A3B8','#CBD5E1','#A3E635','#38BDF8'], 0, 45)
    }
    // 0-2 stars: no celebration — just show modal
  }

  function _gmConfetti(count, colors, starChance, delay) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const p = document.createElement('div')
        p.style.cssText = 'position:fixed;top:-20px;z-index:9999;pointer-events:none;animation:gmConf ' + (1.8+Math.random()*1.4) + 's ease-out forwards;'
        const size = 7 + Math.random() * 12
        const dx = (Math.random() - 0.5) * 260 + 'px'
        const rot = Math.random() * 1080 + 'deg'
        if (Math.random() < starChance) {
          const _ss=_ui('eco','star','⭐',size+'px')
          if(_ss){ p.innerHTML=_ss } else { p.textContent = ['⭐','🌟','✨'][Math.floor(Math.random()*3)] }
          p.style.cssText += `left:${Math.random()*100}vw;font-size:${size}px;--dx:${dx};--rot:${rot};`
        } else {
          p.style.cssText += `left:${Math.random()*100}vw;width:${size}px;height:${size*1.4}px;background:${colors[Math.floor(Math.random()*colors.length)]};border-radius:${Math.random()>0.5?'50%':'3px'};--dx:${dx};--rot:${rot};`
        }
        document.body.appendChild(p)
        setTimeout(() => p.remove(), 3500)
      }, i * delay)
    }
  }

  function hide() {
    if (overlay) overlay.classList.remove('show');
  }

  return { show, hide };
})();

/**
 * Unified scoring engine for all games.
 * Usage: GameScoring.calc({ correct, total, wrong, lives, maxLives, time, maxTime, bonus })
 * Returns 1-5 stars. Perfect play (100% correct, no mistakes) = always 5 stars.
 *
 * Rules:
 *   accuracy = correct / total
 *   100% accuracy → 5★
 *   ≥85% accuracy → 4★
 *   ≥65% accuracy → 3★
 *   ≥40% accuracy → 2★
 *   <40% accuracy → 1★
 *
 * Modifiers (optional):
 *   - lives lost: each life lost reduces max possible by 0.5
 *   - time bonus: finishing under 50% time adds +0.5
 *   - wrong answers: >3 wrong caps max at 4★, >6 wrong caps at 3★
 */
const GameScoring = {
  calc({ correct = 0, total = 1, wrong = 0, lives, maxLives, time, maxTime, bonus = 0 }) {
    if (total <= 0) return 3
    // Zero-correct = FAIL. Always 0 stars regardless of bonus/time.
    if (correct <= 0) return 0
    const accuracy = correct / total

    // Base stars from accuracy
    let stars
    if (accuracy >= 1.0) stars = 5
    else if (accuracy >= 0.85) stars = 4
    else if (accuracy >= 0.65) stars = 3
    else if (accuracy >= 0.40) stars = 2
    else stars = 1

    // Wrong answer penalty: many wrong answers cap the max
    if (wrong > 6 && stars > 3) stars = 3
    else if (wrong > 3 && stars > 4) stars = 4

    // Lives modifier
    if (typeof lives === 'number' && typeof maxLives === 'number' && maxLives > 0) {
      const livesLost = maxLives - lives
      if (livesLost >= 2 && stars > 3) stars = Math.max(3, stars - 1)
    }

    // Time bonus
    if (typeof time === 'number' && typeof maxTime === 'number' && maxTime > 0) {
      if (time < maxTime * 0.5 && stars < 5) stars = Math.min(5, stars + 1)
    }

    // Custom bonus — allow 0 minimum so non-accuracy games can return fail
    stars = Math.min(5, Math.max(0, stars + bonus))

    return stars
  }
};

/**
 * Shared Pause Menu for standalone games.
 * Usage: GamePause.init({ onResume, onRetry, onHome, bgmEl })
 *   Call GamePause.show() to open, GamePause.hide() to close.
 *   Provides: volume sliders (master, BGM, SFX), retry, home buttons.
 */
const GamePause = (() => {
  let overlay, _cfg = {}, lastTap = null
  // PRD-91 (2026-12-16): the pause menu grows out of the point that was tapped (DuniaKit.openFrom) and shrinks back
  // into it; its sliders lean with the drag speed. It was a navy glass sheet with neon buttons and emoji that
  // appeared in one frame; now a warm card in the app's palette, words and drawn icons only.
  const KIT_V = (() => { try { return (/[?&]v=([^&]+)/.exec(document.currentScript.src) || [])[1] || '' } catch (_) { return '' } })()
  const KIT_BASE = (() => { try { const s = document.currentScript && document.currentScript.src; return s ? s.replace(/game-modal\.js.*$/, '') : '' } catch (_) { return '' } })()
  function loadKit() {
    if (window.DuniaKit || document.getElementById('dk-kit-js') || !KIT_BASE) return
    const v = KIT_V
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = KIT_BASE + 'data/dunia-kit.css' + (v ? '?v=' + v : ''); document.head.appendChild(l)
    const sc = document.createElement('script'); sc.id = 'dk-kit-js'; sc.src = KIT_BASE + 'dunia-kit.js' + (v ? '?v=' + v : ''); sc.defer = true; document.head.appendChild(sc)
  }
  addEventListener('pointerdown', e => { lastTap = [e.clientX, e.clientY] }, true)
  const ICON = {
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.5" width="4" height="15" rx="1.6"/><rect x="14" y="4.5" width="4" height="15" rx="1.6"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z"/></svg>',
    retry: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5a7 7 0 1 1-6.6 4.7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M3.5 4.5 5.4 9.9l5.3-1.8z"/></svg>',
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2 2.8 11h2.7v9h5v-5.5h3V20h5v-9h2.7z"/></svg>',
    vol: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a4.5 4.5 0 0 1 0 7M18.6 6a8 8 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    note: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17.5V5.5l10-2v12" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="6.5" cy="17.5" r="2.8"/><circle cx="16.5" cy="15.5" r="2.8"/></svg>'
  }

  function init(cfg) {
    _cfg = cfg || {}
    loadKit()
    if (document.getElementById('gp-overlay')) {
      overlay = document.getElementById('gp-overlay')
      return
    }
    const css = document.createElement('style')
    css.textContent = `
      #gp-overlay{position:fixed;inset:0;z-index:8000;display:none;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;background:rgba(36,24,10,.5)}
      #gp-overlay.show{display:flex}
      #gp-overlay .gp-card{display:flex;flex-direction:column;align-items:center;gap:14px;width:min(92vw,360px);padding:22px 20px 20px;box-sizing:border-box;border-radius:24px;
        background:radial-gradient(120% 70% at 30% 0%,#FFFDF5,#FBEFD3 70%);box-shadow:inset 0 0 0 2px #E2C98E,inset 0 -6px 0 rgba(168,128,60,.18),0 18px 40px rgba(30,18,6,.45);color:#3A2A12;font-family:'Fredoka One','Nunito',sans-serif}
      #gp-overlay .gp-badge{display:grid;place-items:center;width:56px;height:56px;border-radius:50%;background:#E8B84A;color:#3A2A12;box-shadow:inset 0 -4px 0 rgba(0,0,0,.15)}
      #gp-overlay .gp-badge svg{width:28px;height:28px;fill:currentColor}
      .gp-title{font-size:28px;font-weight:900;color:#3A2A12;margin:-4px 0 2px}
      .gp-vol-row{display:flex;align-items:center;gap:10px;width:100%;color:#5A4422;font-size:15px;font-weight:800}
      .gp-vol-row svg{flex:none;width:24px;height:24px;fill:currentColor}
      .gp-vol-row span{flex:0 0 92px}
      .gp-vol-row input{flex:1;min-width:0;min-height:48px;accent-color:#3E9A52}
      .gp-btns{display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%;margin-top:4px}
      .gp-btn{display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:10px 16px;border-radius:16px;font-size:17px;font-weight:900;cursor:pointer;font-family:inherit;border:0;
        transition:transform 140ms cubic-bezier(.22,1,.36,1),box-shadow 140ms cubic-bezier(.22,1,.36,1);box-shadow:inset 0 -5px 0 rgba(0,0,0,.18)}
      .gp-btn svg{width:22px;height:22px;fill:currentColor}
      .gp-btn:active{transform:translateY(3px);box-shadow:inset 0 -2px 0 rgba(0,0,0,.18)}
      .gp-btn:focus-visible{outline:3px solid #B07A1E;outline-offset:3px}
      .gp-btn-resume{grid-column:1 / -1;background:#3E9A52;color:#fff;min-height:58px;font-size:20px}
      .gp-btn-retry{background:#E8B84A;color:#3A2A12}
      .gp-btn-home{background:#EADFC8;color:#3A2A12}
    `
    document.head.appendChild(css)
    overlay = document.createElement('div')
    overlay.id = 'gp-overlay'
    overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true'); overlay.setAttribute('aria-label', 'Jeda')
    overlay.innerHTML = `<div class="gp-card">
      <span class="gp-badge">${ICON.pause}</span>
      <div class="gp-title">Jeda</div>
      <label class="gp-vol-row">${ICON.vol}<span>Semua suara</span><input type="range" id="gp-vol-master" min="0" max="100" value="80" oninput="GamePause._vol()"></label>
      <label class="gp-vol-row">${ICON.note}<span>Musik</span><input type="range" id="gp-vol-bgm" min="0" max="100" value="50" oninput="GamePause._vol()"></label>
      <div class="gp-btns">
        <button type="button" class="gp-btn gp-btn-resume" onclick="GamePause.hide()">${ICON.play}Lanjut</button>
        <button type="button" class="gp-btn gp-btn-retry" onclick="GamePause._retry()">${ICON.retry}Ulang</button>
        <button type="button" class="gp-btn gp-btn-home" onclick="GamePause._home()">${ICON.home}Keluar</button>
      </div></div>
    `
    document.body.appendChild(overlay)
  }

  function show() {
    if (!overlay) init(_cfg)
    overlay.classList.add('show')
    const card = overlay.querySelector('.gp-card'), at = lastTap || [innerWidth - 40, 40]
    if (window.DuniaKit) DuniaKit.openFrom(card, at[0], at[1])
    try { overlay.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' }) } catch (_) {}
    const r = overlay.querySelector('.gp-btn-resume'); if (r) r.focus({ preventScroll: true })
    if (_cfg.onPause) _cfg.onPause()
    if (_cfg.bgmEl) try { _cfg.bgmEl.pause() } catch(_) {}
  }

  function hide() {
    const done = () => {
      if (overlay) overlay.classList.remove('show')
      if (_cfg.onResume) _cfg.onResume()
      if (_cfg.bgmEl) try { _cfg.bgmEl.play().catch(()=>{}) } catch(_) {}
    }
    if (overlay && overlay.classList.contains('show') && window.DuniaKit && !DuniaKit.reduced()) {
      try { overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'cubic-bezier(.55,0,.75,.3)', fill: 'forwards' }).finished.then(a => a.cancel && a.cancel(), () => {}) } catch (_) {}
      DuniaKit.closeTo(overlay.querySelector('.gp-card')).then(() => { done(); try { overlay.getAnimations().forEach(a => a.cancel()); overlay.querySelector('.gp-card').getAnimations().forEach(a => a.cancel()) } catch (_) {} })
    } else done()
  }

  function _vol() {
    const master = (document.getElementById('gp-vol-master')?.value || 80) / 100
    const bgm = (document.getElementById('gp-vol-bgm')?.value || 50) / 100
    if (_cfg.bgmEl) _cfg.bgmEl.volume = bgm * master
  }

  function _retry() {
    hide()
    if (_cfg.onRetry) _cfg.onRetry()
    else location.reload()
  }

  function _home() {
    hide()
    if (_cfg.bgmEl) try { _cfg.bgmEl.pause() } catch(_) {}
    if (_cfg.onHome) _cfg.onHome()
    // history.back() was the default, and in an installed PWA there is nothing
    // to pop: the child landed on about:blank -- a blank screen with no way
    // back. Every game page fixed this in its own onHome; the shared default
    // stayed broken, so any page that forgets to pass one inherits the dead end.
    else location.href = '../index.html'
  }

  return { init, show, hide, _vol, _retry, _home }
})();

// `const GameModal` is a LEXICAL binding, not a window property, so feature
// detection has to be `typeof GameModal !== 'undefined'` -- a `window.GameModal`
// check reads false even when this file is loaded and correctly disables nothing
// but the modal itself. Publish it so both spellings work.
if (typeof window !== 'undefined') window.GameModal = GameModal;
