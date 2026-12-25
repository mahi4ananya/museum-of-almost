/* =========================================================
   museum-map.js — the floor plan.
   1. Rooms: knows the sections, moves the visitor between the
      entrance and the museum, and runs the menu overlay.
   2. Wings: the pointless East/West/Almost Archive/Private
      Collection navigation inside the "Museum Map" room.
   3. Exit Museum: the signature "almost left" interaction.
      This is separate from the header's real leave() above —
      that one still genuinely returns to the entrance.
   ========================================================= */
window.MoA = window.MoA || {};

(function (MoA) {
  'use strict';

  // The rooms of the museum. Later features can add rooms here.
  const ROOMS = [
    { id: 'hall',    label: 'The Main Hall' },
    { id: 'archive', label: 'The Archive' },
    { id: 'map',     label: 'Museum Map' },
    { id: 'about',   label: 'About the Museum' },
    { id: 'visitor', label: 'Visitor Register' }
  ];

  const WINGS = {
    east:    { label: 'East Wing' },
    west:    { label: 'West Wing' },
    almost:  { label: 'Almost Archive' },
    private: { label: 'Private Collection' }
  };

  let landing, museum, menu, menuToggle, enterButton;
  let inMuseum = false;

  function prefersReducedMotion() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function setMode(mode) {
    document.body.classList.toggle('is-landing', mode === 'landing');
    document.body.classList.toggle('is-museum', mode === 'museum');
  }
  function roomExists(id) { return ROOMS.some(function (r) { return r.id === id; }); }

  /* ----- Entrance <-> museum ----- */
  function showMuseum(roomId) {
    landing.hidden = true;
    landing.classList.remove('is-leaving');
    museum.hidden = false;
    setMode('museum');
    inMuseum = true;
    window.scrollTo(0, 0);
    if (!prefersReducedMotion()) {
      museum.classList.add('is-arriving');
      setTimeout(function () { museum.classList.remove('is-arriving'); }, 2000);
    }
    if (roomId && roomId !== 'hall') goTo(roomId, true);
    else document.getElementById('hall').focus({ preventScroll: true });
  }

  function enter(roomId) {
    if (inMuseum) return;
    if (prefersReducedMotion() || roomId) { showMuseum(roomId); return; }
    landing.classList.add('is-leaving');          // slow fade to black...
    setTimeout(function () { showMuseum(); }, 1500); // ...then the room appears
  }

  // The real, working "leave" — used by the header's back arrow only.
  function leave() {
    if (!inMuseum) return;
    closeMenu(true);
    const finish = function () {
      museum.hidden = true;
      museum.classList.remove('is-leaving');
      landing.hidden = false;
      setMode('landing');
      inMuseum = false;
      window.scrollTo(0, 0);
      history.replaceState(null, '', location.pathname + location.search);
      enterButton.focus({ preventScroll: true });
    };
    if (prefersReducedMotion()) { finish(); return; }
    museum.classList.add('is-leaving');
    setTimeout(finish, 900);
  }

  /* ----- Moving between rooms ----- */
  function goTo(id, instant) {
    if (!roomExists(id)) return;
    closeMenu(true);
    const room = document.getElementById(id);
    room.scrollIntoView({ behavior: (instant || prefersReducedMotion()) ? 'auto' : 'smooth', block: 'start' });
    room.focus({ preventScroll: true });
    history.replaceState(null, '', '#' + id);
  }

  /* ----- Menu overlay ----- */
  function openMenu() {
    if (!menu) return;
    menu.hidden = false;
    requestAnimationFrame(function () { menu.classList.add('is-open'); });
    menuToggle.setAttribute('aria-expanded', 'true');
    menuToggle.setAttribute('aria-label', 'Close the museum menu');
    menu.querySelector('a').focus();
  }
  function closeMenu(silent) {
    if (!menu || menu.hidden) return;
    menu.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open the museum menu');
    setTimeout(function () { if (!menu.classList.contains('is-open')) menu.hidden = true; }, prefersReducedMotion() ? 0 : 700);
    if (!silent) menuToggle.focus();
  }
  function toggleMenu() { if (!menu) return; if (menu.hidden || !menu.classList.contains('is-open')) openMenu(); else closeMenu(); }

  /* ----- Mark the current room in every navigation ----- */
  function watchRooms() {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        document.querySelectorAll('[data-target]').forEach(function (link) {
          if (link.dataset.target === entry.target.id) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ROOMS.forEach(function (r) { observer.observe(document.getElementById(r.id)); });
  }

  /* ----- 2. Wings: every wing eventually admits you are exactly where you started ----- */
  let wingMessageEl = null;
  const WING_MESSAGES = [
    'You are here.',
    'This wing leads back to the Main Hall, eventually.',
    'The floor plan agrees with you. That is unusual.',
    'Nothing changed, but you did walk somewhere.'
  ];
  function visitWing(key) {
    const wing = WINGS[key];
    if (!wing || !wingMessageEl) return;
    document.querySelectorAll('.wing').forEach(function (w) { w.classList.remove('is-current'); });
    const btn = document.querySelector('.wing[data-wing="' + key + '"]');
    if (btn) btn.classList.add('is-current');
    const msg = WING_MESSAGES[Math.floor(Math.random() * WING_MESSAGES.length)];
    wingMessageEl.textContent = wing.label + '. ' + msg;
  }

  /* ----- 3. Exit Museum: the signature interaction. Never actually leaves. ----- */
  let exitModal, exitConfirm, exitProgress, exitFill, exitPercent, exitMessage, exitLabel;
  const EXIT_STEPS = [0, 20, 50, 80, 99];
  function openExitModal() {
    exitModal.hidden = false;
    exitConfirm.hidden = false;
    exitProgress.hidden = true;
    exitMessage.hidden = true;
    document.getElementById('exit-title').hidden = false;
    requestAnimationFrame(function () { exitModal.classList.add('is-open'); });
  }
  function closeExitModal() {
    exitModal.classList.remove('is-open');
    setTimeout(function () { exitModal.hidden = true; }, prefersReducedMotion() ? 0 : 500);
  }
  function runExitDeparture() {
    exitConfirm.hidden = true;
    document.getElementById('exit-title').hidden = true;
    exitProgress.hidden = false;
    exitLabel.textContent = 'Preparing your departure...';
    let i = 0;
    function step() {
      exitFill.style.width = EXIT_STEPS[i] + '%';
      exitPercent.textContent = EXIT_STEPS[i] + '%';
      i++;
      if (i < EXIT_STEPS.length) {
        setTimeout(step, 650);
      } else {
        setTimeout(function () {
          exitProgress.hidden = true;
          exitMessage.hidden = false;
          exitMessage.textContent = 'You almost left.';
          setTimeout(closeExitModal, 2200);
        }, 900);
      }
    }
    step();
  }

  /* ----- Clean Museum: the same shape of joke, no confirmation needed ----- */
  let cleanModal, cleanFill, cleanPercent, cleanLabel, cleanMessage;
  const CLEAN_STEPS = [
    { p: 15, label: 'Removing dust...' },
    { p: 45, label: 'Polishing glass...' },
    { p: 80, label: 'Almost finished...' },
    { p: 99, label: 'Almost finished...' }
  ];
  function openCleanModal() {
    cleanModal.hidden = false;
    cleanMessage.hidden = true;
    cleanFill.style.width = '0%';
    cleanPercent.textContent = '0%';
    cleanLabel.textContent = 'Cleaning...';
    requestAnimationFrame(function () { cleanModal.classList.add('is-open'); });
    let i = 0;
    function step() {
      const s = CLEAN_STEPS[i];
      cleanFill.style.width = s.p + '%';
      cleanPercent.textContent = s.p + '%';
      cleanLabel.textContent = s.label;
      i++;
      if (i < CLEAN_STEPS.length) {
        setTimeout(step, 700);
      } else {
        setTimeout(function () {
          cleanLabel.textContent = 'Restoring the dust...';
          cleanMessage.hidden = false;
          cleanMessage.textContent = 'The dust has been carefully restored.';
          setTimeout(function () {
            cleanModal.classList.remove('is-open');
            setTimeout(function () { cleanModal.hidden = true; }, prefersReducedMotion() ? 0 : 500);
          }, 2000);
        }, 800);
      }
    }
    step();
  }
  function closeCleanModal() {
    cleanModal.classList.remove('is-open');
    setTimeout(function () { cleanModal.hidden = true; }, prefersReducedMotion() ? 0 : 500);
  }

  function init() {
    landing = document.getElementById('landing');
    museum = document.getElementById('museum');
    menu = document.getElementById('menu');
    menuToggle = document.getElementById('menu-toggle');
    enterButton = document.getElementById('enter-button');
    wingMessageEl = document.getElementById('map-message');

    exitModal = document.getElementById('exit-modal');
    exitConfirm = document.getElementById('exit-confirm');
    exitProgress = document.getElementById('exit-progress');
    exitFill = document.getElementById('exit-progress-fill');
    exitPercent = document.getElementById('exit-progress-percent');
    exitMessage = document.getElementById('exit-message');
    exitLabel = document.getElementById('exit-progress-label');

    cleanModal = document.getElementById('clean-modal');
    cleanFill = document.getElementById('clean-progress-fill');
    cleanPercent = document.getElementById('clean-progress-percent');
    cleanLabel = document.getElementById('clean-label');
    cleanMessage = document.getElementById('clean-message');

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      closeMenu();
      if (!exitModal.hidden) closeExitModal();
      if (!cleanModal.hidden) closeCleanModal();
    });
    watchRooms();

    // Deep link such as index.html#archive skips the entrance
    const hash = location.hash.replace('#', '');
    if (roomExists(hash)) enter(hash);
  }

  MoA.map = {
    rooms: ROOMS, init: init, enter: enter, leave: leave, goTo: goTo, toggleMenu: toggleMenu, closeMenu: closeMenu,
    visitWing: visitWing,
    openExitModal: openExitModal, closeExitModal: closeExitModal, runExitDeparture: runExitDeparture,
    openCleanModal: openCleanModal, closeCleanModal: closeCleanModal
  };
})(window.MoA);
