/* =========================================================
   museum-features.js — the rooms added for the full navigable
   museum: Almost Archive, Submit an Almost, Audio Guide modal,
   Empty Room, Notification popover, Settings, Help and the
   Visitor Card. Behaviour only — content stays data-driven
   where the existing architecture already provides it
   (exhibits.js / storage.js). Every action here is routed
   through interactions.js's existing hesitation + action
   router, via MoA.features.handle().
   ========================================================= */
window.MoA = window.MoA || {};

(function (MoA) {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = function (t) { return MoA.exhibits ? MoA.exhibits.esc(t) : String(t); };

  function openShell(modal) {
    if (!modal) return;
    modal.hidden = false;
    requestAnimationFrame(function () { modal.classList.add('is-open'); });
    const close = modal.querySelector('.exhibit-modal__close');
    if (close) close.focus();
  }
  function closeShell(modal) {
    if (!modal || modal.hidden) return;
    modal.classList.remove('is-open');
    setTimeout(function () { modal.hidden = true; }, reduced ? 0 : 450);
  }

  /* ---------- The Almost Archive ---------- */
  let archiveModal, archiveCats, archiveDetail, archiveDetailTitle;
  const ARCHIVE_MESSAGES = [
    'This archive is almost complete.',
    'Cataloguing continues, slowly.',
    'Nothing here is missing. Some of it is simply absent.'
  ];
  function openArchive() { openShell(archiveModal); archiveCats.hidden = false; archiveDetail.hidden = true; }
  function closeArchive() { closeShell(archiveModal); }
  function openArchiveCategory(name) {
    archiveDetailTitle.textContent = name;
    archiveCats.hidden = true;
    archiveDetail.hidden = false;
    archiveDetail.querySelector('.modal-message').textContent = ARCHIVE_MESSAGES[Math.floor(Math.random() * ARCHIVE_MESSAGES.length)];
  }
  function archiveBack() { archiveDetail.hidden = true; archiveCats.hidden = false; }

  /* ---------- Submit an Almost ---------- */
  let submitModal, submitForm, submitSeq;
  const SUBMIT_STEPS = ['Preserving your almost...', 'Consulting the curator...'];
  function openSubmit() { openShell(submitModal); submitSeq.innerHTML = ''; submitForm.hidden = false; }
  function closeSubmit() { closeShell(submitModal); }
  function runSubmitSequence(text, category, name) {
    submitForm.hidden = true;
    submitSeq.innerHTML = '';
    let i = 0;
    function line(txt, cls) {
      const p = document.createElement('p');
      p.className = 'search-sequence__line' + (cls ? ' ' + cls : '');
      p.textContent = txt;
      submitSeq.appendChild(p);
      requestAnimationFrame(function () { p.classList.add('is-visible'); });
    }
    function step() {
      if (i < SUBMIT_STEPS.length) { line(SUBMIT_STEPS[i]); i++; setTimeout(step, 700); return; }
      line('Your almost has been preserved.', 'search-sequence__line--result');
      setTimeout(function () {
        line('Whether it deserved to be is another question.');
        addSubmissionExhibit(text, category, name);
        submitForm.reset();
      }, 900);
    }
    step();
  }
  let submissionCount = 0;
  function addSubmissionExhibit(text, category, name) {
    submissionCount++;
    const id = 'submitted-' + Date.now() + '-' + submissionCount;
    const stored = MoA.storage.get('submittedAlmosts');
    const record = { id: id, text: text, category: category, name: name || 'Anonymous' };
    stored.push(record);
    MoA.storage.set('submittedAlmosts', stored);
    const ex = {
      id: id, title: text.length > 46 ? text.slice(0, 46) + '…' : text, year: String(new Date().getFullYear()),
      medium: 'Visitor submission', duration: 'Unknown', outcome: 'Preserved, questionably',
      category: category, description: text, interaction: 'submitted', submittedNote: text
    };
    if (MoA.exhibits && MoA.exhibits.addSubmission) {
      MoA.exhibits.addSubmission(ex);
      const grid = document.getElementById('exhibit-grid');
      if (grid) grid.insertAdjacentHTML('beforeend', MoA.exhibits.cardHTML(ex));
    }
  }

  /* ---------- Audio Guide (dedicated modal) ---------- */
  let audioModal, audioStatus, audioPlayBtn;
  function openAudio() { openShell(audioModal); audioStatus.textContent = ''; }
  function closeAudio() { closeShell(audioModal); }
  function playAudioTrack() {
    audioStatus.textContent = 'Playing audio guide...';
    setTimeout(function () { audioStatus.textContent = 'Thank you for listening.'; }, 3600);
  }

  /* ---------- Empty Room ---------- */
  let emptyRoomModal, emptyGate, emptyInterior, emptySpace, emptyMessage, emptyTimers = [];
  const EMPTY_MESSAGES = ['Object temporarily unavailable.', 'The curator will be with you shortly.', 'This space is intentionally unoccupied.'];
  function openEmptyRoom() { openShell(emptyRoomModal); emptyGate.hidden = false; emptyInterior.hidden = true; }
  function closeEmptyRoom() {
    closeShell(emptyRoomModal);
    emptyTimers.forEach(clearTimeout); emptyTimers = [];
  }
  function enterEmptyRoom() {
    emptyGate.hidden = true;
    emptyInterior.hidden = false;
    emptyMessage.textContent = '';
    if (reduced) { emptyMessage.textContent = 'Thank you for supporting nothing.'; return; }
    let count = 0;
    function cycle() {
      count++;
      emptySpace.classList.toggle('is-shifting');
      if (count <= 3) {
        emptyMessage.textContent = EMPTY_MESSAGES[(count - 1) % EMPTY_MESSAGES.length];
        emptyTimers.push(setTimeout(cycle, 2600));
      } else {
        emptyMessage.textContent = 'Thank you for supporting nothing.';
      }
    }
    emptyTimers.push(setTimeout(cycle, 1400));
  }

  /* ---------- Notification popover ---------- */
  let notifPop, notifText, notifTimer;
  function openNotification() {
    notifPop.hidden = false;
    notifText.textContent = 'You have a notification.';
    clearTimeout(notifTimer);
    notifTimer = setTimeout(function () { notifText.textContent = 'There is no notification.'; }, 1400);
    document.addEventListener('click', notifOutside, true);
  }
  function closeNotification() { notifPop.hidden = true; document.removeEventListener('click', notifOutside, true); }
  function notifOutside(e) {
    if (notifPop.hidden) return;
    if (e.target.closest('#notification-pop') || e.target.closest('[data-action="open-notification"]')) return;
    closeNotification();
  }

  /* ---------- Settings ---------- */
  let settingsModal, settingsMessage, resetConfirm;
  const SETTING_CYCLES = {
    lighting: ['Cinematic', 'Dim'], sound: ['Off', 'On'], animation: ['Full', 'Reduced'],
    cursor: ['Dust', 'Normal'], motion: ['Full', 'Reduced']
  };
  function openSettings() { openShell(settingsModal); resetConfirm.hidden = true; }
  function closeSettings() { closeShell(settingsModal); }
  function toggleSetting(btn) {
    const key = btn.dataset.setting;
    const options = SETTING_CYCLES[key];
    if (!options) return;
    const next = options[(options.indexOf(btn.textContent.trim()) + 1) % options.length];
    settingsMessage.textContent = 'Adjusting the museum atmosphere...';
    setTimeout(function () {
      btn.textContent = next;
      settingsMessage.textContent = '';
      if (key === 'sound') {
        const prefs = MoA.storage.get('preferences');
        prefs.sound = next === 'On';
        MoA.storage.set('preferences', prefs);
      }
    }, 380);
  }
  function openResetConfirm() { resetConfirm.hidden = false; }
  function cancelReset() { resetConfirm.hidden = true; }
  function confirmReset() {
    resetConfirm.hidden = true;
    settingsMessage.textContent = 'Nothing has been reset.';
  }

  /* ---------- Help ---------- */
  let helpModal;
  function openHelp() { openShell(helpModal); }
  function closeHelp() { closeShell(helpModal); }

  /* ---------- Visitor card ---------- */
  let visitorCardModal, visitorCardFacts;
  function openVisitorCard() {
    const name = MoA.storage.get('visitorName') || '';
    const visitor = MoA.storage.get('visitor');
    const ticket = MoA.storage.get('ticket');
    visitorCardFacts.innerHTML =
      '<div><dt>Visitor</dt><dd>' + esc(name || 'Anonymous') + '</dd></div>' +
      '<div><dt>Visits recorded</dt><dd>' + esc(visitor.visits || 1) + '</dd></div>' +
      '<div><dt>Ticket status</dt><dd>' + (ticket ? 'Almost Valid' : 'Not yet issued') + '</dd></div>';
    openShell(visitorCardModal);
  }
  function closeVisitorCard() { closeShell(visitorCardModal); }
  function refreshVisitorTag() {
    const tag = document.getElementById('status-visitor');
    if (!tag) return;
    const name = MoA.storage.get('visitorName');
    tag.textContent = 'VISITOR: ' + (name ? esc(name).toUpperCase() : 'ANONYMOUS');
  }

  /* ---------- Status bar admiration count ---------- */
  function refreshAdmirationCount() {
    const el = document.getElementById('status-admirations');
    if (!el) return;
    el.textContent = MoA.storage.get('admirationCount');
  }

  /* ---------- Action router (called from interactions.js's default case) ---------- */
  function handle(action, el) {
    switch (action) {
      case 'open-archive': openArchive(); return true;
      case 'close-archive': closeArchive(); return true;
      case 'archive-category': openArchiveCategory(el.dataset.cat); return true;
      case 'archive-back': archiveBack(); return true;

      case 'open-submit': openSubmit(); return true;
      case 'close-submit': closeSubmit(); return true;

      case 'open-audio': openAudio(); return true;
      case 'close-audio': closeAudio(); return true;
      case 'play-audio-track': playAudioTrack(); return true;

      case 'open-empty-room': openEmptyRoom(); return true;
      case 'close-empty-room': closeEmptyRoom(); return true;
      case 'enter-empty-room': enterEmptyRoom(); return true;

      case 'open-notification': openNotification(); return true;

      case 'open-settings': openSettings(); return true;
      case 'close-settings': closeSettings(); return true;
      case 'settings-toggle': toggleSetting(el); return true;
      case 'reset-museum': openResetConfirm(); return true;
      case 'reset-yes': confirmReset(); return true;
      case 'reset-cancel': cancelReset(); return true;

      case 'open-help': openHelp(); return true;
      case 'close-help': closeHelp(); return true;

      case 'open-visitor-card': openVisitorCard(); return true;
      case 'close-visitor-card': closeVisitorCard(); return true;

      default: return false;
    }
  }

  function init() {
    archiveModal = document.getElementById('archive-modal');
    archiveCats = document.getElementById('archive-categories');
    archiveDetail = document.getElementById('archive-detail');
    archiveDetailTitle = document.getElementById('archive-detail-title');

    submitModal = document.getElementById('submit-modal');
    submitForm = document.getElementById('submit-form');
    submitSeq = document.getElementById('submit-sequence');

    audioModal = document.getElementById('audio-modal');
    audioStatus = document.getElementById('audio-modal-status');
    audioPlayBtn = document.getElementById('audio-play-btn');

    emptyRoomModal = document.getElementById('empty-room-modal');
    emptyGate = document.getElementById('empty-room-gate');
    emptyInterior = document.getElementById('empty-room-interior');
    emptySpace = document.getElementById('empty-room-space');
    emptyMessage = document.getElementById('empty-room-message');

    notifPop = document.getElementById('notification-pop');
    notifText = document.getElementById('notification-pop-text');

    settingsModal = document.getElementById('settings-modal');
    settingsMessage = document.getElementById('settings-message');
    resetConfirm = document.getElementById('reset-confirm');

    helpModal = document.getElementById('help-modal');

    visitorCardModal = document.getElementById('visitor-card-modal');
    visitorCardFacts = document.getElementById('visitor-card-facts');

    submitForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const text = document.getElementById('submit-text').value.trim();
      if (!text) return;
      const category = document.getElementById('submit-category').value;
      const name = document.getElementById('submit-name').value.trim();
      runSubmitSequence(text, category, name);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!archiveModal.hidden) closeArchive();
      if (!submitModal.hidden) closeSubmit();
      if (!audioModal.hidden) closeAudio();
      if (!emptyRoomModal.hidden) closeEmptyRoom();
      if (!notifPop.hidden) closeNotification();
      if (!settingsModal.hidden) closeSettings();
      if (!helpModal.hidden) closeHelp();
      if (!visitorCardModal.hidden) closeVisitorCard();
    });

    refreshAdmirationCount();
    refreshVisitorTag();
  }

  MoA.features = { init: init, handle: handle, refreshAdmirationCount: refreshAdmirationCount, refreshVisitorTag: refreshVisitorTag };
})(window.MoA);
