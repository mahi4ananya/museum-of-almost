/* =========================================================
   interactions.js — the useless behaviours.
   Everything a visitor can click, and what (almost) happens.
   Exhibit CONTENT lives in data/exhibits.json / exhibits.js;
   this file only owns BEHAVIOUR.

   Sections:
   1. Buttons that reconsider (hesitation) + action router
   2. Atmosphere: dust + cursor glitter
   3. The occasional "But why?"
   4. The loading bar's small slips
   5. The central cube (Exhibit 0000)
   6. Exhibit detail modal + per-exhibit demos
   7. Admire system
   8. Rating
   9. Search
   10. Museum ticket
   11. Audio guide
   12. Micro-interactions (room counter, back-button slip)
   ========================================================= */
window.MoA = window.MoA || {};

(function (MoA) {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = function (t) { return MoA.exhibits ? MoA.exhibits.esc(t) : String(t); };

  /* ---------- 1. Every button hesitates before acting ---------- */
  function runAction(el) {
    const action = el.dataset.action;
    switch (action) {
      case 'enter': MoA.map.enter(); break;
      case 'leave': MoA.map.leave(); break;
      case 'menu': MoA.map.toggleMenu(); break;
      case 'goto': MoA.map.goTo(el.dataset.target); break;

      case 'cube-click': cubeClick(); break;

      case 'view-exhibit': openExhibitModal(el.dataset.id); break;
      case 'close-modal': closeExhibitModal(); break;
      case 'rate': rateCurrentExhibit(Number(el.dataset.value)); break;

      case 'admire': admireExhibit(el.dataset.id || currentExhibitId); break;

      case 'open-search': openSearch(); break;
      case 'close-search': closeSearch(); break;

      case 'ticket-open': toggleTicketForm(); break;

      case 'audio-guide': playAudioGuide(); break;

      case 'wing': MoA.map.visitWing(el.dataset.wing); break;
      case 'exit-museum': MoA.map.openExitModal(); break;
      case 'exit-yes': MoA.map.runExitDeparture(); break;
      case 'exit-cancel': MoA.map.closeExitModal(); break;

      case 'clean-museum': MoA.map.openCleanModal(); break;
      case 'clean-cancel': MoA.map.closeCleanModal(); break;

      case 'download-ticket': downloadTicket(); break;

      default:
        if (MoA.features && MoA.features.handle(action, el)) return;
        break;
    }
  }

  function triggerHesitation(el) {
    if (el.classList.contains('is-reconsidering')) return; // it is already thinking
    const delay = Number(el.dataset.hesitate) || 0;
    if (delay <= 0) { runAction(el); return; }
    el.classList.add('is-reconsidering');
    el.setAttribute('aria-busy', 'true');
    setTimeout(function () {
      el.classList.remove('is-reconsidering');
      el.removeAttribute('aria-busy');
      runAction(el);
    }, delay);
  }

  function bindHesitation() {
    document.addEventListener('click', function (e) {
      const el = e.target.closest('[data-action]');
      if (!el) return;
      e.preventDefault();
      triggerHesitation(el);
    });
    // role="button" elements that aren't native <button>/<a> (the glass cube)
    // don't get an automatic Enter/Space activation from the browser.
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const el = e.target.closest('[data-action][role="button"]');
      if (!el) return;
      e.preventDefault();
      triggerHesitation(el);
    });
  }

  /* ---------- 2. Atmosphere: dust motes + glitter cursor trail ---------- */
  function startAtmosphere() {
    if (reduced) return;
    const canvas = document.getElementById('atmosphere');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dust = [];
    const sparks = [];
    let w = 0, h = 0, lastX = -99, lastY = -99;

    function makeDust(anywhere) {
      return { x: Math.random() * w, y: anywhere ? Math.random() * h : h + 10, r: 0.4 + Math.random() * 1.3,
               vx: (Math.random() - 0.5) * 0.12, vy: -(0.04 + Math.random() * 0.14),
               phase: Math.random() * 6.28, a: 0.15 + Math.random() * 0.45 };
    }
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.round(Math.min(90, (w * h) / 20000));
      while (dust.length < target) dust.push(makeDust(true));
      dust.length = Math.min(dust.length, target);
    }

    window.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      if (Math.hypot(e.clientX - lastX, e.clientY - lastY) < 7) return;
      lastX = e.clientX; lastY = e.clientY;
      for (let i = 0; i < 2 && sparks.length < 120; i++) {
        sparks.push({ x: e.clientX + (Math.random() - 0.5) * 6, y: e.clientY + (Math.random() - 0.5) * 6,
                      vx: (Math.random() - 0.5) * 0.5, vy: Math.random() * 0.4, life: 0, max: 50 + Math.random() * 40,
                      r: 0.8 + Math.random() * 1.4, warm: Math.random() > 0.35 });
      }
    }, { passive: true });

    function frame(t) {
      requestAnimationFrame(frame);
      if (document.hidden) return;
      ctx.clearRect(0, 0, w, h);
      dust.forEach(function (p, i) {
        p.y += p.vy; p.x += p.vx + Math.sin(t * 0.0004 + p.phase) * 0.05;
        if (p.y < -10) dust[i] = makeDust(false);
        ctx.fillStyle = 'rgba(232,205,143,' + (p.a * (0.6 + 0.4 * Math.sin(t * 0.001 + p.phase))).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      });
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life++; s.vy += 0.012; s.x += s.vx; s.y += s.vy;
        if (s.life > s.max) { sparks.splice(i, 1); continue; }
        ctx.fillStyle = (s.warm ? 'rgba(232,205,143,' : 'rgba(242,232,213,') + (1 - s.life / s.max).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
      }
    }
    window.addEventListener('resize', resize);
    resize();
    requestAnimationFrame(frame);
  }

  /* ---------- 3. "But why?" — rare on purpose (max 3 per visit) ---------- */
  function startWhispers() {
    const el = document.getElementById('whisper');
    if (!el) return;
    let shown = 0;
    function schedule() {
      if (shown >= 3) return;
      const wait = shown === 0 ? 25000 + Math.random() * 20000 : 50000 + Math.random() * 70000;
      setTimeout(function () {
        if (!document.hidden) {
          el.style.left = (15 + Math.random() * 70) + '%';
          el.style.top = (20 + Math.random() * 55) + '%';
          el.classList.add('is-visible');
          setTimeout(function () { el.classList.remove('is-visible'); }, 4200);
          shown++;
        }
        schedule();
      }, wait);
    }
    schedule();
  }

  /* ---------- 4. The loading bar occasionally slips back, then recovers ---------- */
  function startBarSlips() {
    if (reduced) return;
    const bar = document.querySelector('.hall .loadbar');
    if (!bar) return;
    setInterval(function () {
      if (document.hidden || document.body.classList.contains('is-landing')) return;
      bar.classList.add('is-slipping');
      setTimeout(function () { bar.classList.remove('is-slipping'); }, 1600);
    }, 15000);
  }

  /* ---------- 5. The central cube (Exhibit 0000) ---------- */
  let cubeClicks = 0;
  let cubeTimer = null;
  function cubeClick() {
    const msgEl = document.getElementById('cube-message');
    if (!msgEl) return;
    cubeClicks++;
    clearTimeout(cubeTimer);
    if (cubeClicks === 1) msgEl.textContent = 'Almost there.';
    else if (cubeClicks === 2) msgEl.textContent = 'Still almost there.';
    else msgEl.textContent = '';
    msgEl.classList.remove('is-visible');
    requestAnimationFrame(function () { msgEl.classList.add('is-visible'); });
    if (cubeClicks >= 3) cubeClicks = 0;
    cubeTimer = setTimeout(function () { msgEl.classList.remove('is-visible'); }, 3400);
  }

  /* ---------- 6. Exhibit detail modal + per-exhibit demos ---------- */
  let modal, modalRefs, currentExhibitId = null, starButtons;

  function collectModalRefs() {
    modalRefs = {
      no: document.getElementById('modal-no'),
      title: document.getElementById('modal-title'),
      medium: document.getElementById('modal-medium'),
      category: document.getElementById('modal-category'),
      desc: document.getElementById('modal-desc'),
      duration: document.getElementById('modal-duration'),
      outcome: document.getElementById('modal-outcome'),
      glyphHost: document.getElementById('modal-glyph')
    };
  }

  function setModalMessage(text) {
    const el = document.getElementById('modal-message');
    if (el) el.textContent = text || '';
  }
  function setDemo(html) {
    const el = document.getElementById('modal-demo');
    if (el) el.innerHTML = html;
  }

  function openExhibitModal(id) {
    const ex = MoA.exhibits.getById(id);
    if (!ex || !modal) return;
    currentExhibitId = id;
    MoA.exhibits.renderModal(ex, modalRefs);
    document.getElementById('modal-admire').dataset.id = id;
    setModalMessage('');
    resetStars();
    setDemo('');
    const handler = DEMO_HANDLERS[ex.interaction];
    if (handler) handler();
    modal.hidden = false;
    requestAnimationFrame(function () { modal.classList.add('is-open'); });
    modal.querySelector('.exhibit-modal__close').focus();
  }

  function closeExhibitModal() {
    if (!modal || modal.hidden) return;
    modal.classList.remove('is-open');
    setTimeout(function () { modal.hidden = true; }, reduced ? 0 : 450);
    const opener = document.querySelector('[data-action="view-exhibit"][data-id="' + currentExhibitId + '"]');
    if (opener) opener.focus({ preventScroll: true });
    currentExhibitId = null;
  }

  // --- per-exhibit demo behaviours, keyed by the "interaction" field in the data ---
  const DEMO_HANDLERS = {
    typing: function () {
      setDemo('<div class="demo-bubble" aria-hidden="true"><span class="demo-dot"></span><span class="demo-dot"></span><span class="demo-dot"></span></div>');
      setTimeout(function () { if (currentExhibitId === '0001') setModalMessage('The message was almost here.'); }, 2600);
      setTimeout(function () { if (currentExhibitId === '0001') setModalMessage('It decided otherwise.'); }, 5200);
    },
    elevator: function () {
      setDemo('<button type="button" class="demo-elevator" id="demo-elevator-btn" aria-label="Elevator call button, already pressed">▲</button>');
      let presses = 0;
      document.getElementById('demo-elevator-btn').addEventListener('click', function (e) {
        e.stopPropagation();
        const btn = e.currentTarget;
        btn.classList.add('is-pressing');
        setTimeout(function () { btn.classList.remove('is-pressing'); }, 260);
        presses++;
        setModalMessage(presses === 1 ? 'It was already pressed.' : 'So why did you press it?');
      });
    },
    square: function () {
      setDemo('<svg class="demo-square" viewBox="0 0 120 120" aria-hidden="true"><polygon points="26,30 90,25 95,92 22,88" fill="none" stroke="currentColor" stroke-width="3"/></svg>');
      document.querySelector('.demo-square').addEventListener('click', function (e) {
        e.stopPropagation();
        setModalMessage('Almost.');
      });
    },
    socks: function () {
      setDemo(
        '<div class="demo-socks">' +
          '<div class="demo-pedestal"><span class="demo-sock demo-sock--a" aria-hidden="true"></span><span class="demo-sock demo-sock--b" aria-hidden="true"></span></div>' +
        '</div>'
      );
      document.querySelector('.demo-socks').addEventListener('click', function (e) {
        e.stopPropagation();
        setModalMessage('Match confirmed.');
        setTimeout(function () { if (currentExhibitId === '0004') setModalMessage('Correction.'); }, 1200);
        setTimeout(function () { if (currentExhibitId === '0004') setModalMessage('Almost.'); }, 2400);
      });
    },
    password: function () {
      setDemo(
        '<div class="demo-password">' +
          '<p class="demo-password__text is-blurred" id="demo-password-text">Xq7#mB4k</p>' +
          '<button type="button" class="btn-plain btn-plain--ghost" id="demo-reveal-btn">Reveal</button>' +
        '</div>'
      );
      document.getElementById('demo-reveal-btn').addEventListener('click', function (e) {
        e.stopPropagation();
        const text = document.getElementById('demo-password-text');
        text.classList.remove('is-blurred');
        setModalMessage('');
        setTimeout(function () {
          if (currentExhibitId !== '0005') return;
          setModalMessage('Unfortunately, we have forgotten it too.');
          setTimeout(function () { if (currentExhibitId === '0005') text.classList.add('is-blurred'); }, 900);
        }, 1100);
      });
    },
    notification: function () {
      setDemo(
        '<div class="demo-notification">' +
          '<button type="button" class="demo-bell" id="demo-bell-btn" aria-label="Open notification">🔔<span class="demo-bell__badge">1</span></button>' +
          '<div class="demo-notification__panel" id="demo-notification-panel" hidden>' +
            '<p class="demo-notification__title">Museum of Almost</p>' +
            '<p id="demo-notification-text">You have a notification.</p>' +
          '</div>' +
        '</div>'
      );
      document.getElementById('demo-bell-btn').addEventListener('click', function (e) {
        e.stopPropagation();
        const panel = document.getElementById('demo-notification-panel');
        const text = document.getElementById('demo-notification-text');
        panel.hidden = false;
        text.textContent = 'You have a notification.';
        setTimeout(function () { if (currentExhibitId === '0006') text.textContent = 'There is no notification.'; }, 1400);
        const notif = MoA.storage.get('notification'); notif.seen = true; MoA.storage.set('notification', notif);
      });
    },
    door: function () {
      let level = 0;
      const MAX = 5;
      function render() {
        // Each door is nested inside the last, so it visibly shrinks.
        let inner = '';
        for (let i = level; i >= 1; i--) inner = '<div class="demo-door demo-door--' + i + '">' + inner + '</div>';
        inner = '<div class="demo-door demo-door--0" id="demo-door-outer">' + inner + '</div>' +
          '<button type="button" class="btn-plain" id="demo-door-btn">' + (level >= MAX ? 'Close' : 'Open') + '</button>';
        setDemo(inner);
        document.getElementById('demo-door-btn').addEventListener('click', function (e) {
          e.stopPropagation();
          if (level < MAX) {
            level++;
            if (level === MAX) setModalMessage('You have almost reached somewhere.');
            else setModalMessage('');
            render();
          } else {
            level = 0;
            setModalMessage('');
            render();
          }
        });
      }
      render();
    },
    loading: function () {
      setDemo('<p class="demo-note">This exhibit lives permanently in the Main Hall.</p>');
    },
    afternoon: function () {
      setDemo('<p class="demo-note">Also available through the Audio Guide.</p>');
    },
    submitted: function () {
      const ex = MoA.exhibits.getById(currentExhibitId);
      const note = ex && ex.submittedNote ? ex.submittedNote : '';
      setDemo('<p class="demo-note">"' + esc(note) + '"</p>');
      setTimeout(function () { if (currentExhibitId) setModalMessage('Whether it deserved to be preserved is another question.'); }, 1400);
    }
  };

  /* ---------- 7. Admire system ---------- */
  function admireExhibit(id) {
    if (!id) return;
    const counts = MoA.storage.admire(id);
    document.body.classList.add('is-admiring');
    setTimeout(function () { document.body.classList.remove('is-admiring'); }, 320);
    playChime();
    let msg = 'Your appreciation has been carefully ignored.';
    if (counts.forExhibit >= 20) msg = 'This is becoming unnecessary.';
    else if (counts.forExhibit >= 10) msg = 'You have admired this exhibit ' + counts.forExhibit + ' times.';
    else if (counts.forExhibit >= 5) msg = 'The curator has noticed your dedication.';
    if (modal && !modal.hidden && currentExhibitId === id) setModalMessage(msg);
    else flashToast(msg);
    if (MoA.features) MoA.features.refreshAdmirationCount();
  }

  function playChime() {
    try {
      const prefs = MoA.storage.get('preferences');
      if (!prefs.sound) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.7);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + 0.7);
    } catch (err) { /* sound is optional; silence is on-brand */ }
  }

  let toastEl = null, toastTimer = null;
  function flashToast(text) {
    if (!toastEl) {
      toastEl = document.createElement('p');
      toastEl.className = 'toast';
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = text;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-visible'); }, 2600);
  }

  /* ---------- 8. Rating ---------- */
  function resetStars() {
    if (!starButtons) starButtons = document.querySelectorAll('#modal-stars .star');
    starButtons.forEach(function (s) { s.classList.remove('is-filled'); });
    document.getElementById('modal-rating-note').hidden = true;
  }
  function rateCurrentExhibit(value) {
    if (!currentExhibitId || !value) return;
    MoA.storage.rate(currentExhibitId, value);
    starButtons.forEach(function (s) { s.classList.toggle('is-filled', Number(s.dataset.value) <= value); });
    const note = document.getElementById('modal-rating-note');
    setModalMessage('Thank you.');
    setTimeout(function () {
      if (currentExhibitId) { note.hidden = false; setModalMessage(''); }
    }, 1000);
  }

  /* ---------- 9. Search ---------- */
  let searchOverlay, searchInput, searchSeq;
  function openSearch() {
    searchOverlay.hidden = false;
    requestAnimationFrame(function () { searchOverlay.classList.add('is-open'); });
    searchInput.value = '';
    searchSeq.innerHTML = '';
    setTimeout(function () { searchInput.focus(); }, 80);
  }
  function closeSearch() {
    searchOverlay.classList.remove('is-open');
    setTimeout(function () { searchOverlay.hidden = true; }, reduced ? 0 : 450);
  }
  const SEARCH_STEPS = ['Searching archives...', 'Checking forgotten memories...', 'Consulting the curator...', 'RESULT FOUND'];
  function runSearchSequence() {
    let i = 0;
    searchSeq.innerHTML = '';
    function step() {
      const line = document.createElement('p');
      line.className = 'search-sequence__line';
      line.textContent = SEARCH_STEPS[i];
      searchSeq.appendChild(line);
      requestAnimationFrame(function () { line.classList.add('is-visible'); });
      i++;
      if (i < SEARCH_STEPS.length) {
        setTimeout(step, 750);
      } else {
        setTimeout(function () {
          const success = document.createElement('p');
          success.className = 'search-sequence__line search-sequence__line--result';
          success.textContent = 'Your search was successful.';
          searchSeq.appendChild(success);
          requestAnimationFrame(function () { success.classList.add('is-visible'); });
          setTimeout(function () {
            const forgot = document.createElement('p');
            forgot.className = 'search-sequence__line';
            forgot.textContent = 'Unfortunately, we have forgotten what you searched for.';
            searchSeq.appendChild(forgot);
            requestAnimationFrame(function () { forgot.classList.add('is-visible'); });
            searchInput.value = '';
          }, 1100);
        }, 850);
      }
    }
    step();
  }

  /* ---------- 10. Museum ticket ---------- */
  let ticketForm, ticketResult;
  function toggleTicketForm() {
    ticketForm.hidden = !ticketForm.hidden;
    if (!ticketForm.hidden) document.getElementById('ticket-name').focus();
  }
  function generateTicket(name, type) {
    const safeName = name && name.trim() ? name.trim() : 'Anonymous Visitor';
    MoA.storage.set('visitorName', safeName);
    const date = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    const ticket = { name: safeName, type: type, date: date };
    MoA.storage.set('ticket', ticket);
    ticketResult.innerHTML =
      '<p class="ticket__brand">Museum of Almost</p>' +
      '<dl class="ticket__facts">' +
        '<div><dt>Visitor</dt><dd>' + esc(safeName) + '</dd></div>' +
        '<div><dt>Type</dt><dd>' + esc(type) + '</dd></div>' +
        '<div><dt>Exhibition</dt><dd>Almost Everything</dd></div>' +
        '<div><dt>Date</dt><dd>' + esc(date) + '</dd></div>' +
        '<div><dt>Status</dt><dd class="ticket__status">Almost Valid</dd></div>' +
      '</dl>' +
      '<p class="ticket__note">This ticket would have been useful somewhere else.</p>' +
      '<button type="button" class="btn-plain btn-plain--ghost" data-action="download-ticket" data-hesitate="180">Download Ticket</button>' +
      '<div id="ticket-download-sequence" class="search-sequence" aria-live="polite"></div>';
    ticketResult.hidden = false;
    ticketForm.hidden = true;
    if (MoA.features) MoA.features.refreshVisitorTag();
  }

  const DOWNLOAD_STEPS = ['Preparing archival document...', 'Preserving visitor history...', 'Finalizing...'];
  function downloadTicket() {
    const seq = document.getElementById('ticket-download-sequence');
    if (!seq) return;
    seq.innerHTML = '';
    let i = 0;
    function step() {
      const line = document.createElement('p');
      line.className = 'search-sequence__line';
      line.textContent = i < DOWNLOAD_STEPS.length ? DOWNLOAD_STEPS[i] : '99%';
      seq.appendChild(line);
      requestAnimationFrame(function () { line.classList.add('is-visible'); });
      i++;
      if (i <= DOWNLOAD_STEPS.length) {
        setTimeout(step, 700);
      } else {
        setTimeout(function () {
          const done = document.createElement('p');
          done.className = 'search-sequence__line search-sequence__line--result';
          done.textContent = 'Your ticket almost downloaded.';
          seq.appendChild(done);
          requestAnimationFrame(function () { done.classList.add('is-visible'); });
        }, 700);
      }
    }
    step();
  }

  /* ---------- 11. Audio guide ---------- */
  function playAudioGuide() {
    const status = document.getElementById('audio-guide-status');
    if (!status) return;
    status.textContent = 'Playing audio guide...';
    status.classList.add('is-visible');
    setTimeout(function () { status.textContent = 'Thank you for listening.'; }, 3600);
    setTimeout(function () { status.classList.remove('is-visible'); }, 6400);
  }

  /* ---------- 12. Micro-interactions: room counter, back-button slip ---------- */
  function startRoomCounter() {
    const el = document.getElementById('footer-small');
    if (!el || reduced) return;
    const original = el.textContent;
    setInterval(function () {
      if (document.hidden || !document.body.classList.contains('is-museum')) return;
      el.textContent = 'You are currently in Room 0.999.';
      setTimeout(function () { el.textContent = original; }, 3200);
    }, 38000 + Math.random() * 20000);
  }

  function init() {
    modal = document.getElementById('exhibit-modal');
    collectModalRefs();
    searchOverlay = document.getElementById('search-overlay');
    searchInput = document.getElementById('search-input');
    searchSeq = document.getElementById('search-sequence');
    ticketForm = document.getElementById('ticket-form');
    ticketResult = document.getElementById('ticket-result');

    bindHesitation();
    startAtmosphere();
    startWhispers();
    startBarSlips();
    startRoomCounter();

    document.getElementById('search-form').addEventListener('submit', function (e) {
      e.preventDefault();
      runSearchSequence();
    });
    document.getElementById('ticket-form').addEventListener('submit', function (e) {
      e.preventDefault();
      generateTicket(document.getElementById('ticket-name').value, document.getElementById('ticket-type').value);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (modal && !modal.hidden) closeExhibitModal();
      if (searchOverlay && !searchOverlay.hidden) closeSearch();
    });
    document.addEventListener("DOMContentLoaded", () => {
  // 1. The Almost Postcard: Prevent sending & show dramatic tooltip
  const sendBtn = document.querySelector("#almost-postcard .send-btn");
  if (sendBtn) {
    sendBtn.disabled = true;
    sendBtn.title = "You were going to send this, weren't you?";
    sendBtn.addEventListener("click", (e) => {
      e.preventDefault();
      alert("The universe gently stops your finger. It wasn't time.");
    });
  }

  // 2. The 99% Discount: Expire 0.1 seconds before typing
  const couponInput = document.querySelector("#discount-code-input");
  const expiryNotice = document.querySelector("#coupon-expiry-notice");
  
  if (couponInput) {
    couponInput.addEventListener("focus", () => {
      setTimeout(() => {
        couponInput.value = "";
        couponInput.disabled = true;
        if (expiryNotice) {
          expiryNotice.textContent = "Expired 0.1s ago. Better luck next lifetime.";
          expiryNotice.style.color = "crimson";
        }
      }, 100);
    });
  }
});
  }

  MoA.fx = { init: init };
})(window.MoA);
// --- Hall of Regrets Features ---

// 1. The Whisper Wall: Regrets fade after 3 seconds
const regretInput = document.querySelector("#regret-input");
const whisperWallContainer = document.querySelector("#whisper-wall-container");

if (regretInput && whisperWallContainer) {
  regretInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter" && regretInput.value.trim() !== "") {
      const whisper = document.createElement("div");
      whisper.className = "whisper-message";
      whisper.textContent = regretInput.value;
      whisperWallContainer.appendChild(whisper);
      
      regretInput.value = "";

      // Fade away after 3 seconds
      setTimeout(() => {
        whisper.style.transition = "opacity 1s ease";
        whisper.style.opacity = "0";
        setTimeout(() => whisper.remove(), 1000);
      }, 3000);
    }
  });
}

// 2. The Sympathy Button: Sends an invisible sigh
const sympathyBtn = document.querySelector("#sympathy-btn");
const sympathyFeedback = document.querySelector("#sympathy-feedback");

if (sympathyBtn) {
  sympathyBtn.addEventListener("click", () => {
    sympathyBtn.textContent = "Sigh sent...";
    sympathyBtn.disabled = true;
    if (sympathyFeedback) {
      sympathyFeedback.textContent = "A tiny, unrecorded sigh drifted into the ether.";
    }
    setTimeout(() => {
      sympathyBtn.textContent = "I Felt That";
      sympathyBtn.disabled = false;
    }, 4000);
  });
}

// 3. The Void Chat: 24-hour delivery delay message simulation
const voidChatForm = document.querySelector("#void-chat-form");
const voidChatLog = document.querySelector("#void-chat-log");

if (voidChatForm) {
  voidChatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const msgInput = document.querySelector("#void-msg-input");
    if (msgInput && msgInput.value.trim() !== "") {
      const p = document.createElement("p");
      p.style.fontStyle = "italic";
      p.textContent = `"${msgInput.value}" — Sent. Expected delivery: Tomorrow at this exact time (Irrelevant).`;
      voidChatLog.appendChild(p);
      msgInput.value = "";
    }
  });
}
// --- Archives of Abandoned Projects Features ---

// 1. The Unfinished Novel: Click book to show trailing sentence
document.querySelectorAll(".unfinished-book").forEach((book) => {
  book.addEventListener("click", () => {
    const sentenceEl = book.querySelector(".book-sentence");
    if (sentenceEl) {
      sentenceEl.textContent = "And then, for reasons nobody could quite explain, they decided to stop writing...";
      sentenceEl.style.fontStyle = "italic";
    }
  });
});

// 2. The Half-Painted Canvas: Color prompt interaction
const canvasPrompt = document.querySelector("#canvas-color-prompt");
if (canvasPrompt) {
  canvasPrompt.addEventListener("click", () => {
    const userColor = prompt("What color were you going to use next?");
    if (userColor) {
      canvasPrompt.textContent = `You thought about using ${userColor}, but the brush dried up.`;
    }
  });
}

// 3. The 404 Gallery: Faint outline appears on prolonged hover/stare
document.querySelectorAll(".not-found-frame").forEach((frame) => {
  let hoverTimer;
  frame.addEventListener("mouseenter", () => {
    hoverTimer = setTimeout(() => {
      frame.classList.add("reveal-outline");
      const outlineText = frame.querySelector(".outline-hint");
      if (outlineText) outlineText.style.opacity = "1";
    }, 2000); // Stare for 2 seconds
  });

  frame.addEventListener("mouseleave", () => {
    clearTimeout(hoverTimer);
    frame.classList.remove("reveal-outline");
    const outlineText = frame.querySelector(".outline-hint");
    if (outlineText) outlineText.style.opacity = "0";
  });
});
// --- Almost Achievements System ---

// Helper function to unlock an achievement
function unlockAchievement(id, title) {
  let achievements = JSON.parse(localStorage.getItem("museum_achievements") || "{}");
  if (!achievements[id]) {
    achievements[id] = true;
    localStorage.setItem("museum_achievements", JSON.stringify(achievements));
    showAchievementPopup(title);
  }
}

function showAchievementPopup(title) {
  const popup = document.createElement("div");
  popup.className = "achievement-popup";
  popup.innerHTML = `<strong>Achievement Unlocked:</strong><br>${title}`;
  document.body.appendChild(popup);
  
  setTimeout(() => {
    popup.style.opacity = "1";
  }, 100);

  setTimeout(() => {
    popup.style.opacity = "0";
    setTimeout(() => popup.remove(), 1000);
  }, 4000);
}

// 1. "The Procrastinator's Medal": Triggered if user tries to close/leave immediately
window.addEventListener("beforeunload", () => {
  unlockAchievement("procrastinators-medal", "The Procrastinator's Medal");
});

// 2. "The Ghost Subscriber": Simulated check on load
document.addEventListener("DOMContentLoaded", () => {
  setTimeout(() => {
    unlockAchievement("ghost-subscriber", "The Ghost Subscriber");
  }, 2000);
});

// 3. "The Almost Influencer": Triggered if user presses PrintScreen or tries to copy/screenshot
window.addEventListener("keydown", (e) => {
  if (e.key === "PrintScreen" || (e.ctrlKey && e.key === "p")) {
    unlockAchievement("almost-influencer", "The Almost Influencer");
  }
});
// --- Almost Navigation Features ---

// 1. The Loading Screen: Progress bar reaches 99%, resets, then welcomes
window.addEventListener("DOMContentLoaded", () => {
  // Check if loader element exists, or create it if required dynamically
  const loader = document.querySelector("#almost-loader");
  const progressBar = document.querySelector("#almost-progress-bar");
  const loaderText = document.querySelector("#almost-loader-text");

  if (loader && progressBar && loaderText) {
    let width = 0;
    const interval = setInterval(() => {
      if (width < 99) {
        width++;
        progressBar.style.width = width + "%";
        loaderText.textContent = `Loading museum assets... ${width}%`;
      } else {
        clearInterval(interval);
        setTimeout(() => {
          width = 0;
          progressBar.style.width = "0%";
          loaderText.textContent = "Just kidding. Welcome.";
          setTimeout(() => {
            loader.style.opacity = "0";
            setTimeout(() => loader.remove(), 1000);
          }, 1200);
        }, 500);
      }
    }, 30);
  }
});

// 2. The Back Button: Intercept history to display the tragic comedy note
window.addEventListener("popstate", (e) => {
  e.preventDefault();
  history.pushState(null, "", window.location.href);
  showAlmostBackNote();
});

document.querySelectorAll(".almost-back-trigger").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    showAlmostBackNote();
  });
});

function showAlmostBackNote() {
  let note = document.querySelector("#almost-back-note");
  if (!note) {
    note = document.createElement("div");
    note.id = "almost-back-note";
    note.className = "almost-back-banner";
    note.textContent = "You can't go back. You can only go almost back.";
    document.body.appendChild(note);
  }
  note.style.opacity = "1";
  setTimeout(() => {
    note.style.opacity = "0";
  }, 4000);
}
// --- Physical Merch Features ---

// 1. The Empty Box: Clicking the box reveals the hidden note inside
const emptyBox = document.querySelector("#empty-box-element");
if (emptyBox) {
  emptyBox.addEventListener("click", () => {
    const cardMsg = emptyBox.querySelector(".box-card-message");
    if (cardMsg) {
      cardMsg.style.opacity = "1";
      cardMsg.textContent = "This box contained your potential. It evaporated during shipping.";
    }
  });
}

// 2. The 99% Pin: Interactive behavior for the unclosed circle pin
const pinElement = document.querySelector("#ninety-nine-pin");
if (pinElement) {
  pinElement.addEventListener("click", () => {
    const notice = pinElement.querySelector(".pin-notice");
    if (notice) {
      notice.textContent = "You tried to close the loop. The gap remains.";
      notice.style.opacity = "1";
    }
  });
}
// --- Weather of What If Features ---

// 1. Fog of Forgetfulness: Triggered when user inputs forgotten text
const forgetInput = document.querySelector("#forget-input");
if (forgetInput) {
  forgetInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      const val = forgetInput.value.trim().toLowerCase();
      if (val.includes("i forgot") || val.includes("what was i going to say")) {
        triggerWeatherEffect("fog");
        forgetInput.value = "";
      }
    }
  });
}

// 2. Light Drizzle of Disappointment: Triggered by rapid pressing of the "Admire" button
let admireClicks = 0;
const weatherAdmireBtn = document.querySelector("#admire-btn");
if (weatherAdmireBtn) {
  weatherAdmireBtn.addEventListener("click", () => {
    admireClicks++;
    if (admireClicks >= 3) {
      triggerWeatherEffect("drizzle");
      admireClicks = 0;
    }
  });
}

// 3. Eclipse of Ennui: Checks local time automatically
function checkEclipseTime() {
  const currentHour = new Date().getHours();
  if (currentHour === 3) {
    triggerWeatherEffect("eclipse");
  }
}
setInterval(checkEclipseTime, 60000); // Re-check every minute
checkEclipseTime(); // Initial check on load

// Global Weather Overlay Controller
function triggerWeatherEffect(type) {
  let overlay = document.querySelector("#weather-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "weather-overlay";
    document.body.appendChild(overlay);
  }
  overlay.className = `weather-${type}`;
  
  // Clear effect after a duration
  setTimeout(() => {
    overlay.className = "";
  }, 8000);
}
// --- Compliment Generator (Polite Insults) ---
const politeInsults = [
  "You have the courage of a person who almost sent a text.",
  "Your taste in exhibits is exceeded only by your taste in wasting time.",
  "You are the 99% — not in the economic sense, but in the 'almost finished' sense.",
  "Somewhere, a version of you is proud. Not this one, though."
];

// Ensure an admire display container exists or create one dynamically
const admireBtn = document.querySelector("#admire-btn");
let admireDisplay = document.querySelector("#admire-display-message");

if (admireBtn && !admireDisplay) {
  admireDisplay = document.createElement("div");
  admireDisplay.id = "admire-display-message";
  admireDisplay.className = "admire-message-box";
  admireBtn.parentNode.insertBefore(admireDisplay, admireBtn.nextSibling);
}

if (admireBtn && admireDisplay) {
  admireBtn.addEventListener("click", () => {
    const randomIndex = Math.floor(Math.random() * politeInsults.length);
    admireDisplay.style.opacity = "0";
    setTimeout(() => {
      admireDisplay.textContent = `"${politeInsults[randomIndex]}"`;
      admireDisplay.style.opacity = "1";
    }, 150);
  });
}
// --- Exhibit Popularity Contest Features ---
document.addEventListener("DOMContentLoaded", () => {
  // 1. Views Counter: Briefly shows 1 on load/refresh, then drops to 0 with message
  const viewCounters = document.querySelectorAll(".exhibit-view-counter");
  viewCounters.forEach((counter) => {
    counter.textContent = "1 views";
    setTimeout(() => {
      counter.textContent = "0 views. We miscounted. You were never here.";
      counter.style.fontStyle = "italic";
    }, 1000);
  });

  // 2. Trending Section: Only ever displays that nothing is trending
  const trendingContainer = document.querySelector("#trending-section");
  if (trendingContainer) {
    trendingContainer.innerHTML = "<p><em>Nothing is trending. It never was.</em></p>";
  }

  // 3. Most Admired Leaderboard: Top spot reserved for Exhibit 0000, others tied at zero
  const leaderboardContainer = document.querySelector("#most-admired-leaderboard");
  if (leaderboardContainer) {
    leaderboardContainer.innerHTML = `
      <ul class="leaderboard-list">
        <li><strong>Exhibit 0000:</strong> The Thing You Meant to Submit but Didn't — 0 Admires</li>
        <li><strong>Almost Everything Else</strong> — 0 Admires</li>
        <li><strong>Nothing In Particular</strong> — 0 Admires</li>
      </ul>
    `;
  }
});
// --- Almost Rewards Loyalty Program Features ---
document.addEventListener("DOMContentLoaded", () => {
  // Tier 2: Silver Almost - Progress bar fills to 99% and freezes
  const silverBar = document.querySelector("#silver-progress-bar");
  if (silverBar) {
    setTimeout(() => {
      silverBar.style.width = "99%";
    }, 500);
  }

  // Tier 3: Gold Almost - View unsent draft email confirmation
  const draftsBtn = document.querySelector("#view-drafts-btn");
  const draftContainer = document.querySelector("#draft-email-container");
  
  if (draftsBtn && draftContainer) {
    draftsBtn.addEventListener("click", () => {
      draftContainer.style.opacity = "1";
      draftContainer.innerHTML = `
        <div class="draft-email-box">
          <p><strong>To:</strong> Valued Almost-Customer</p>
          <p><strong>Subject:</strong> Your Free Empty Room Subscription (Unsent)</p>
          <hr style="border-color: rgba(255,255,255,0.1); margin: 0.5rem 0;">
          <p><em>"Dear Valued Almost-Customer, your subscription is ready to process..."</em></p>
        </div>
      `;
    });
  }
});
// --- Almost Gift Feature ---
const almostGifts = [
  { title: "A Coupon for 0% Off", text: "Valid on nothing. Expires never. Redeemable nowhere." },
  { title: "A Birthday Reminder", text: "For a birthday that already passed. 'You almost remembered.'" },
  { title: "A Thank-You Card", text: "Thank you for the thing you almost did for me. It meant almost a lot." },
  { title: "A Virtual Hug", text: "A pair of arms reach toward the screen, and stop 2 inches short.", isHug: true }
];

const sendGiftBtn = document.querySelector("#send-almost-gift-btn");
const giftResultContainer = document.querySelector("#almost-gift-result");

if (sendGiftBtn && giftResultContainer) {
  sendGiftBtn.addEventListener("click", () => {
    const randomGift = almostGifts[Math.floor(Math.random() * almostGifts.length)];
    
    giftResultContainer.style.opacity = "0";
    setTimeout(() => {
      if (randomGift.isHug) {
        giftResultContainer.innerHTML = `
          <div class="virtual-hug-box">
            <p><strong>${randomGift.title}</strong></p>
            <div class="virtual-arms">
              <div class="arm left-arm"></div>
              <div class="arm right-arm"></div>
            </div>
            <p><em>"${randomGift.text}"</em></p>
          </div>
        `;
      } else {
        giftResultContainer.innerHTML = `
          <div class="gift-card-box">
            <h4>${randomGift.title}</h4>
            <p><em>"${randomGift.text}"</em></p>
          </div>
        `;
      }
      giftResultContainer.style.opacity = "1";
    }, 200);
  });
}
// --- Almost Notifications Feature ---
const almostNotificationsData = [
  { hour: 3, text: "Did you almost remember something? Don't worry. It's gone now." },
  { hour: 12, text: "Your lunch break is almost over. You almost relaxed. Almost." },
  { hour: 18, text: "You almost finished your work today. Here's a museum exhibit about that." },
  { random: true, text: "Someone almost thought about you. Not anyone you know. Just someone." }
];

function triggerAlmostNotification(customText) {
  const text = customText || almostNotificationsData[Math.floor(Math.random() * almostNotificationsData.length)].text;
  
  let container = document.querySelector("#notification-toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "notification-toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = "almost-notification-toast";
  toast.innerHTML = `<strong>Almost Notification:</strong><br><em>"${text}"</em>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "1";
  }, 100);

  setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 1000);
  }, 5000);
}

document.addEventListener("DOMContentLoaded", () => {
  // Optional button trigger if you want users to manually summon a notification
  const testNotifBtn = document.querySelector("#test-notification-btn");
  if (testNotifBtn) {
    testNotifBtn.addEventListener("click", () => {
      triggerAlmostNotification();
    });
  }

  // Check current local hour to see if a specific notification matches
  const currentHour = new Date().getHours();
  const matched = almostNotificationsData.find(n => n.hour === currentHour);
  if (matched) {
    setTimeout(() => triggerAlmostNotification(matched.text), 4000);
  } else {
    // Or occasionally fire a random one on visit
    if (Math.random() < 0.5) {
      setTimeout(() => triggerAlmostNotification(), 5000);
    }
  }
});
// --- Almost Search Bar Feature ---
const searchInput = document.querySelector("#almost-search-input");
const searchBtn = document.querySelector("#almost-search-btn");
const searchResults = document.querySelector("#almost-search-results");

if (searchInput && searchResults) {
  const performAlmostSearch = () => {
    const query = searchInput.value.trim();
    if (query === "") return;

    searchResults.style.opacity = "0";
    setTimeout(() => {
      searchResults.innerHTML = `
        <div class="search-evaporated-box">
          <p><strong>No results found.</strong> But we almost had one. It was here a second ago. It looked promising.</p>
          <p class="search-suggestion"><em>Did you mean to search for something else? Because this isn't it.</em></p>
        </div>
      `;
      searchResults.style.opacity = "1";
    }, 200);
  };

  searchInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      performAlmostSearch();
    }
  });

  if (searchBtn) {
    searchBtn.addEventListener("click", (e) => {
      e.preventDefault();
      performAlmostSearch();
    });
  }
}
// --- Almost Multiplayer Mode Features ---
document.addEventListener("DOMContentLoaded", () => {
  // 1. Send Invite: Sent successfully, but never received
  const inviteBtn = document.querySelector("#send-multiplayer-invite");
  const inviteStatus = document.querySelector("#invite-status-msg");

  if (inviteBtn && inviteStatus) {
    inviteBtn.addEventListener("click", () => {
      inviteStatus.style.opacity = "0";
      setTimeout(() => {
        inviteStatus.textContent = "Invite sent. It is floating through the ether. It will never be received.";
        inviteStatus.style.opacity = "1";
      }, 200);
    });
  }

  // 2. Frozen Spectator Cursor simulation
  const museumFloor = document.querySelector("#museum-floor-container");
  if (museumFloor) {
    const phantomCursor = document.createElement("div");
    phantomCursor.className = "frozen-spectator-cursor";
    phantomCursor.innerHTML = `<span>Guest_404</span>`;
    museumFloor.appendChild(phantomCursor);
  }

  // 3. Collaborative Exhibit: Second user object remains "Pending Approval" forever
  const collabInput = document.querySelector("#collab-object-input");
  const collabBtn = document.querySelector("#collab-submit-btn");
  const collabLog = document.querySelector("#collab-status-log");

  if (collabInput && collabBtn && collabLog) {
    collabBtn.addEventListener("click", (e) => {
      e.preventDefault();
      const val = collabInput.value.trim();
      if (val !== "") {
        collabLog.innerHTML = `
          <div class="collab-item-pending">
            <span>"${val}"</span> — <span class="pending-tag">Pending Approval (Forever)</span>
          </div>
        `;
        collabInput.value = "";
      }
    });
  }

  // 4. Chat Box: User is typing... followed by nothing
  const typingIndicator = document.querySelector("#multiplayer-typing-indicator");
  if (typingIndicator) {
    typingIndicator.textContent = "Another user is typing...";
    // It stays like this forever, never outputting a message.
  }
});
// --- Almost Feedback Form Features ---
document.addEventListener("DOMContentLoaded", () => {
  // 1. Slider: Maxes out at 99 instead of 100
  const ratingSlider = document.querySelector("#almost-rating-slider");
  const sliderValueDisplay = document.querySelector("#almost-rating-value");

  if (ratingSlider) {
    ratingSlider.max = 99;
    ratingSlider.addEventListener("input", () => {
      if (sliderValueDisplay) {
        sliderValueDisplay.textContent = ratingSlider.value;
      }
    });
  }

  // 2. Text Box: Character limit of 99, always cutting off the last character
  const feedbackInput = document.querySelector("#almost-feedback-textarea");
  const charCounter = document.querySelector("#almost-char-counter");

  if (feedbackInput) {
    feedbackInput.maxLength = 99;
    feedbackInput.addEventListener("input", () => {
      let val = feedbackInput.value;
      if (val.length >= 99) {
        // Artificially slice off the final character to enforce the cutoff
        feedbackInput.value = val.slice(0, 98);
      }
      if (charCounter) {
        charCounter.textContent = `${feedbackInput.value.length}/99 (Last character denied)`;
      }
    });
  }

  // 3. Form Submission Handler
  const feedbackForm = document.querySelector("#almost-feedback-form-element");
  const feedbackResponse = document.querySelector("#almost-feedback-response");

  if (feedbackForm && feedbackResponse) {
    feedbackForm.addEventListener("submit", (e) => {
      e.preventDefault();
      feedbackResponse.style.opacity = "0";
      setTimeout(() => {
        feedbackResponse.textContent = "Thank you for your feedback. We will almost read it.";
        feedbackResponse.style.opacity = "1";
      }, 200);
    });
  }
});
// --- Final Features Integration ---

// 1. Docent Chatbot (Margaret)
const margaretTrigger = document.querySelector("#margaret-chat-toggle");
const margaretWindow = document.querySelector("#margaret-chat-window");
const margaretMessages = document.querySelector("#margaret-messages");
const margaretInput = document.querySelector("#margaret-input");

const margaretReplies = [
  "Ah, yes. It was this close. We had a ceremony planned. The sculptor didn't show. We had the ceremony anyway. It was beautiful. You weren't there.",
  "It's still almost there. Check back in 2027. Or don't. It won't help.",
  "You just asked. But I'll almost answer it."
];

if (margaretTrigger && margaretWindow) {
  margaretTrigger.addEventListener("click", () => {
    margaretWindow.style.display = margaretWindow.style.display === "flex" ? "none" : "flex";
  });
}

if (margaretInput && margaretMessages) {
  margaretInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      const userText = margaretInput.value.trim();
      if (!userText) return;

      margaretMessages.innerHTML += `<div class="user-msg">You: ${userText}</div>`;
      margaretInput.value = "";

      // Show typing indicator
      const typingId = "margaret-typing-" + Date.now();
      margaretMessages.innerHTML += `<div id="${typingId}" class="margaret-msg"><em>Margaret is typing...</em></div>`;
      margaretMessages.scrollTop = margaretMessages.scrollHeight;

      setTimeout(() => {
        const typingEl = document.getElementById(typingId);
        if (typingEl) {
          if (Math.random() < 0.3) {
            typingEl.innerHTML = "<em>Margaret has stepped away. She almost had something profound to say. She lost it.</em>";
          } else {
            const randomReply = margaretReplies[Math.floor(Math.random() * margaretReplies.length)];
            typingEl.innerHTML = `Margaret: "${randomReply}"`;
          }
          margaretMessages.scrollTop = margaretMessages.scrollHeight;
        }
      }, 3000);
    }
  });
}

// 2. Almost Audio Guide Player
const audioPlayBtn = document.querySelector("#audio-guide-play-btn");
const audioStatus = document.querySelector("#audio-guide-status");
if (audioPlayBtn && audioStatus) {
  audioPlayBtn.addEventListener("click", () => {
    audioStatus.textContent = "Playing... [4:47:00 remaining. Narrator is currently sighing.]";
    setTimeout(() => {
      audioStatus.textContent = "Audio guide progress: 99%. Final 3 minutes: Breathing detected.";
    }, 5000);
  });
}

// 3. Almost Gift Shop Checkout simulation
document.querySelectorAll(".buy-almost-item-btn").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    const resultBox = e.target.closest(".gift-item-card").querySelector(".purchase-result");
    if (resultBox) {
      resultBox.style.opacity = "0";
      setTimeout(() => {
        resultBox.textContent = "Transaction Almost Complete. Your card was almost charged. Your item was almost shipped. Thank you for almost shopping with us.";
        resultBox.style.opacity = "1";
      }, 150);
    }
  });
});

// 4. Almost Membership Tiers feedback
document.querySelectorAll(".membership-tier-card").forEach((card) => {
  const btn = card.querySelector(".subscribe-almost-btn");
  const msg = card.querySelector(".membership-response");
  if (btn && msg) {
    btn.addEventListener("click", () => {
      msg.style.opacity = "0";
      setTimeout(() => {
        msg.textContent = "Thank you for supporting nothing. Your support has been carefully ignored.";
        msg.style.opacity = "1";
      }, 150);
    });
  }
});

// 5. Almost Calendar RSVP
document.querySelectorAll(".calendar-rsvp-btn").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    const notice = e.target.closest(".calendar-event-card").querySelector(".rsvp-notice");
    if (notice) {
      notice.style.opacity = "0";
      setTimeout(() => {
        notice.textContent = "Your RSVP has been almost received. We will almost follow up.";
        notice.style.opacity = "1";
      }, 150);
    }
  });
});
// --- Chatbot Behavioral Logic ---
const chatToggle = document.querySelector("#margaret-chat-toggle");
const chatWindow = document.querySelector("#margaret-chat-window");
const chatInput = document.querySelector("#margaret-input");
const chatMessages = document.querySelector("#margaret-messages");

const docentReplies = [
  "Ah, yes. It was this close. We had a ceremony planned. The sculptor didn't show. We had the ceremony anyway. It was beautiful. You weren't there.",
  "It's still almost there. Check back in 2027. Or don't. It won't help.",
  "You just asked. But I'll almost answer it.",
  "That reminds me of an exhibit we used to have. Or almost had. It's difficult to separate memory from anticipation."
];

if (chatToggle && chatWindow) {
  // Toggle chat window visibility on click
  chatToggle.addEventListener("click", () => {
    chatWindow.style.display = chatWindow.style.display === "flex" ? "none" : "flex";
  });
}

if (chatInput && chatMessages) {
  chatInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      const userText = chatInput.value.trim();
      if (!userText) return;

      // 1. Display user message
      chatMessages.innerHTML += `<div class="user-msg">You: ${userText}</div>`;
      chatInput.value = "";
      chatMessages.scrollTop = chatMessages.scrollHeight;

      // 2. Create a temporary typing indicator ID
      const typingId = "docent-typing-" + Date.now();
      chatMessages.innerHTML += `<div id="${typingId}" class="margaret-msg"><em>Margaret is typing...</em></div>`;
      chatMessages.scrollTop = chatMessages.scrollHeight;

      // 3. Simulate delay before replying or abandoning the thought
      setTimeout(() => {
        const typingEl = document.getElementById(typingId);
        if (typingEl) {
          // 30% chance she gets distracted and loses her thought completely
          if (Math.random() < 0.3) {
            typingEl.innerHTML = "<em>Margaret has stepped away. She almost had something profound to say. She lost it.</em>";
          } else {
            const randomReply = docentReplies[Math.floor(Math.random() * docentReplies.length)];
            typingEl.innerHTML = `Margaret: "${randomReply}"`;
          }
          chatMessages.scrollTop = chatMessages.scrollHeight;
        }
      }, 2500);
    }
  });
}
// --- Chatbot Behavioral Logic (Safe DOM Loading) ---
document.addEventListener("DOMContentLoaded", () => {
  const chatToggle = document.querySelector("#margaret-chat-toggle");
  const chatWindow = document.querySelector("#margaret-chat-window");
  const chatInput = document.querySelector("#margaret-input");
  const chatMessages = document.querySelector("#margaret-messages");

  const docentReplies = [
    "Ah, yes. It was this close. We had a ceremony planned. The sculptor didn't show. We had the ceremony anyway. It was beautiful. You weren't there.",
    "It's still almost there. Check back in 2027. Or don't. It won't help.",
    "You just asked. But I'll almost answer it.",
    "That reminds me of an exhibit we used to have. Or almost had. It's difficult to separate memory from anticipation."
  ];

  if (chatToggle && chatWindow) {
    chatToggle.addEventListener("click", () => {
      // Toggle display properly
      const currentDisplay = window.getComputedStyle(chatWindow).display;
      chatWindow.style.display = (currentDisplay === "none" || chatWindow.style.display === "none") ? "flex" : "none";
    });
  } else {
    console.warn("Margaret chat toggle or window elements were not found in the HTML.");
  }

  if (chatInput && chatMessages) {
    chatInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        const userText = chatInput.value.trim();
        if (!userText) return;

        chatMessages.innerHTML += `<div class="user-msg">You: ${userText}</div>`;
        chatInput.value = "";
        chatMessages.scrollTop = chatMessages.scrollHeight;

        const typingId = "docent-typing-" + Date.now();
        chatMessages.innerHTML += `<div id="${typingId}" class="margaret-msg"><em>Margaret is typing...</em></div>`;
        chatMessages.scrollTop = chatMessages.scrollHeight;

        setTimeout(() => {
          const typingEl = document.getElementById(typingId);
          if (typingEl) {
            if (Math.random() < 0.3) {
              typingEl.innerHTML = "<em>Margaret has stepped away. She almost had something profound to say. She lost it.</em>";
            } else {
              const randomReply = docentReplies[Math.floor(Math.random() * docentReplies.length)];
              typingEl.innerHTML = `Margaret: "${randomReply}"`;
            }
            chatMessages.scrollTop = chatMessages.scrollHeight;
          }
        }, 2500);
      }
    });
  }
});
window.addEventListener("load", () => {
  const bar = document.createElement("div");
  bar.id = "top-loading-bar";
  document.body.prepend(bar);
  setTimeout(() => { bar.style.width = "99%"; }, 100);
});
const ghost = document.createElement("div");
ghost.className = "ghost-cursor";
document.body.appendChild(ghost);

document.addEventListener("mousemove", (e) => {
  setTimeout(() => {
    ghost.style.left = `${e.clientX + 15}px`;
    ghost.style.top = `${e.clientY + 15}px`;
  }, 120); // The ghost cursor lags behind by 120ms
});
document.querySelectorAll("button, a").forEach(el => {
  let timer;
  el.addEventListener("mouseenter", () => {
    timer = setTimeout(() => {
      let tip = document.createElement("div");
      tip.className = "almost-tooltip";
      tip.textContent = "This won't change anything.";
      tip.style.position = "absolute";
      tip.style.background = "#151515";
      tip.style.border = "1px solid var(--gold-dim, #c5a880)";
      tip.style.padding = "4px 8px";
      tip.style.fontSize = "0.75rem";
      tip.style.zIndex = "10005";
      document.body.appendChild(tip);
      
      const rect = el.getBoundingClientRect();
      tip.style.top = `${rect.bottom + window.scrollY + 5}px`;
      tip.style.left = `${rect.left + window.scrollX}px`;

      el.addEventListener("mouseleave", () => tip.remove(), { once: true });
    }, 1000);
  });
  el.addEventListener("mouseleave", () => clearTimeout(timer));
});
const originalTitle = document.title;
const guiltTrips = [
  "Come back. We're almost lonely.",
  "You almost stayed away.",
  "Nothing has changed since you left.",
  "Are you working? Or almost working?"
];

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    const randomTrip = guiltTrips[Math.floor(Math.random() * guiltTrips.length)];
    document.title = randomTrip;
  } else {
    document.title = originalTitle;
  }
});
