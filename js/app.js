/* =========================================================
   app.js — starts the museum. Runs after all other scripts.
   ========================================================= */
(function (MoA) {
  'use strict';

  // The visitor register: one line, updated on every visit
  function renderVisitor(info) {
    const line = document.getElementById('visitor-line');
    if (!line) return;
    if (info.visits <= 1 || !info.previousVisit) {
      line.textContent = 'First visit recorded. Nothing has been accomplished yet.';
      return;
    }
    const last = new Date(info.previousVisit).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    line.textContent = 'Visit number ' + info.visits + '. Since your last visit on ' + last + ', nothing has changed.';
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderVisitor(MoA.storage.recordVisit());
    MoA.exhibits.load().then(function (list) {
      MoA.exhibits.render(list, document.getElementById('exhibit-grid'));
    });
    MoA.fx.init();
    MoA.map.init();
    if (MoA.features) MoA.features.init();
  });
})(window.MoA);
