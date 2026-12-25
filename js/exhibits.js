/* =========================================================
   exhibits.js — loads exhibit data and renders the collection.
   Data comes from data/exhibits.json (the single source of
   truth for exhibit CONTENT). Browsers block fetch() on
   file:// pages, so a built-in copy is used as a fallback —
   keep it in sync with the JSON file whenever content changes.
   Exhibit BEHAVIOUR (what happens when you click one) lives in
   interactions.js and is looked up by each exhibit's
   "interaction" key, never hard-coded here.
   ========================================================= */
window.MoA = window.MoA || {};

(function (MoA) {
  'use strict';

  const CENTREPIECE_ID = '0000'; // shown inside the glass cube, not in the grid

  /*FALLBACK_START — mirrors the primary numbered exhibits in data/exhibits.json */
  const FALLBACK_EXHIBITS = [
    {"id": "0000", "title": "The Loading Bar Stuck at 99%", "year": "2024", "medium": "Digital sculpture in light", "duration": "Indefinite", "outcome": "99%", "category": "Almost Finished", "description": "A loading bar that has never reached the end, and has been very calm about it.", "interaction": "loading"},
    {"id": "0001", "title": "The Unsent Typing Bubble", "year": "2026", "medium": "Digital Interaction", "duration": "3 minutes", "outcome": "None", "category": "Almost Sent", "description": "Three dots that almost became a message.", "interaction": "typing", "image": "assets/images/unsent-message-exhibit.png"},
    {"id": "0002", "title": "The Elevator Button That Was Already Pressed", "year": "2025", "medium": "Found object, backlit plastic", "duration": "1 minute 40 seconds", "outcome": "The elevator arrived anyway", "category": "Almost Necessary", "description": "It glows faintly, for reasons it declines to share.", "interaction": "elevator", "image": "assets/images/elevator-button-exhibit.png", "imageAlt": "A glowing antique elevator button inside a dark museum display."},
    {"id":"0003","title":"The Almost-Square","year":"2026","medium":"Geometry, unfinished","duration":"Ongoing","outcome":"Approximately a square","category":"Almost Perfect","description":"A shape that keeps trying to become a square and remains, with great dignity, slightly wrong.","interaction":"square","image":"assets/images/exhibit-0003.png","imageAlt":"The Almost-Square displayed in a glowing glass museum case."},
    {"id":"0004","title":"The Sock That Nearly Matched","year":"2023","medium":"Textile on marble","duration":"One laundry cycle","outcome":"Worn anyway","category":"Almost Alike","description":"Navy blue. Almost the same navy blue.","interaction":"socks","image":"assets/images/exhibit-0004.png","imageAlt":"The Sock That Nearly Matched displayed in a glowing glass museum case."},
    {"id":"0005","title":"The Forgotten Password","year":"2026","medium":"Blurred text on glass","duration":"Since Tuesday","outcome":"Reset link requested","category":"Almost Remembered","description":"Eight characters, one capital letter, one symbol. Displayed blurred, as memory intended.","interaction":"password","image":"assets/images/exhibit-0005.png","imageAlt":"The Forgotten Password displayed in a glowing glass museum case."},
    {"id":"0006","title":"The Notification From Nowhere","year":"2026","medium":"Haptic installation","duration":"One vibration","outcome":"Nothing to report","category":"Almost Important","description":"It vibrated once. Opening it revealed nothing, which was thorough.","interaction":"notification","image":"assets/images/exhibit-0006.png","imageAlt":"The Notification From Nowhere displayed in a glowing glass museum case."},
    {"id": "0007", "title": "The Door That Leads to Another Door", "year": "2025", "medium": "Architectural illusion", "duration": "Forever, in smaller sizes", "outcome": "Another door", "category": "Almost There", "description": "Each door is slightly smaller than the last. The museum has stopped counting.", "interaction": "door", "image": "assets/images/exhibit-0007.png", "imageAlt": "The Door That Leads to Another Door displayed in a glass museum case."},
    {"id": "0008", "title": "The Almost Productive Afternoon", "year": "2026", "medium": "Audio installation, four hours condensed", "duration": "4 hours, functionally 11 minutes", "outcome": "One email drafted, not sent", "category": "Almost Finished", "description": "A recording of an afternoon that had every intention of being productive. It did not explain itself.", "interaction": "afternoon", "image": "assets/images/exhibit-0008.png", "imageAlt": "The Almost Productive Afternoon displayed as a desk installation in a glass museum case."},
    {"id": "0009", "title": "The Rose That Almost Arrived", "year": "2026", "medium": "Botanical delivery, interrupted", "duration": "Until the vase is dusted", "outcome": "Address incomplete", "category": "Almost Received", "description": "A single rose preserved at the exact moment the delivery address became suddenly uncertain.", "interactive": true, "image": "assets/images/exhibit-0009.png", "imageAlt": "The Rose That Almost Arrived displayed in a glass museum case."},
    {"id": "0010", "title": "The Unopened Invitation", "year": "2025", "medium": "Gold leaf on sealed paper", "duration": "One social season", "outcome": "Maybe next time", "category": "Almost Attended", "description": "An invitation to an evening that would have changed everything, had anyone opened it before Thursday.", "interactive": true, "image": "assets/images/exhibit-0010.png", "imageAlt": "The Unopened Invitation displayed in a glass museum case."},
    {"id": "0011", "title": "The Applause That Started Too Late", "year": "2026", "medium": "Acoustic installation, delayed clapping", "duration": "Seven seconds", "outcome": "Polite confusion", "category": "Almost Celebrated", "description": "A room that remembers to applaud only after the important moment has quietly left.", "interactive": true, "image": "assets/images/exhibit-0011.png", "imageAlt": "The Applause That Started Too Late displayed in a glowing glass museum case."},
    {"id": "0012", "title": "The Perfect Reply, Three Hours Later", "year": "2024", "medium": "Text message on smoked glass", "duration": "One missed window", "outcome": "Seen at 2:14 AM", "category": "Almost Said", "description": "A flawless response, preserved in its natural habitat: the notes app, long after it could help.", "interactive": true, "image": "assets/images/exhibit-0012.png", "imageAlt": "The Perfect Reply, Three Hours Later displayed as a delayed message in a glowing glass museum case."},
    {"id": "0013", "title": "The Subscriber Empty Room", "year": "2026", "medium": "Atmospheric installation", "duration": "Six months, renewable", "outcome": "Room remains empty", "category": "Almost Exclusive", "description": "A private room reserved for subscribers who have paid faithfully but never quite entered.", "interactive": true, "image": "assets/images/exhibit-0013.png", "imageAlt": "The Subscriber Empty Room displayed as an atmospheric empty gallery in a glowing glass museum case."},
    {"id": "0014", "title": "The Photograph Before the Moment", "year": "2025", "medium": "Silver gelatin, anticipatory exposure", "duration": "1/125 of a second", "outcome": "Nothing to remember", "category": "Almost Remembered", "description": "A photograph taken one instant before anything worth photographing happened.", "interactive": true, "image": "assets/images/exhibit-0014.png", "imageAlt": "The Photograph Before the Moment displayed as a photograph in a glowing glass museum case."}
  ];
  /*FALLBACK_END*/

  // Small line drawings for each exhibit, keyed by exhibit id (viewBox 0 0 120 120)
  const GLYPHS = {
    '0001': { name: 'bubble', alt: 'A speech bubble with three glowing dots',
      svg: '<path d="M22 24h76a8 8 0 0 1 8 8v40a8 8 0 0 1-8 8H60L38 100V80H22a8 8 0 0 1-8-8V32a8 8 0 0 1 8-8z" fill="none" stroke="currentColor" stroke-width="2"/><g fill="currentColor"><circle class="dot" cx="42" cy="52" r="5"/><circle class="dot" cx="60" cy="52" r="5"/><circle class="dot" cx="78" cy="52" r="5"/></g>' },
    '0002': { name: 'elevator', alt: 'A round elevator button, faintly glowing',
      svg: '<circle cx="60" cy="60" r="38" fill="none" stroke="currentColor" stroke-width="2"/><circle class="glow" cx="60" cy="60" r="26" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.5"/><path d="M50 66l10-14 10 14z" fill="currentColor"/>' },
    '0003': { name: 'square', alt: 'A square that is slightly wrong',
      svg: '<polygon points="26,30 90,25 95,92 22,88" fill="none" stroke="currentColor" stroke-width="2"/>' },
    '0004': { name: 'sock', alt: 'A single sock',
      svg: '<path d="M46 16h30v44c0 8 12 12 22 22 9 9 4 24-11 24-16 0-32-8-42-20-8-9 1-52 1-70z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M46 30h30" stroke="currentColor" stroke-width="2"/>' },
    '0005': { name: 'password', alt: 'A blurred, unreadable password',
      svg: '<text x="60" y="70" text-anchor="middle" font-family="Georgia, serif" font-size="30" letter-spacing="3" fill="currentColor" style="filter:blur(3.2px)">Xq7#mB4k</text>' },
    '0006': { name: 'notification', alt: 'A notification bell',
      svg: '<path d="M60 22c-14 0-22 10-22 24v14l-8 12h60l-8-12V46c0-14-8-24-22-24z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M52 84a8 8 0 0 0 16 0" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="84" cy="30" r="6" fill="currentColor"/>' },
    '0007': { name: 'door', alt: 'A door containing a smaller door, containing a smaller door',
      svg: '<g fill="none" stroke="currentColor" stroke-width="2"><rect x="30" y="14" width="60" height="92"/><rect x="42" y="42" width="36" height="64"/><rect x="51" y="62" width="18" height="44"/><rect x="57" y="77" width="6" height="29"/></g>' },
    '0009': { name: 'rose', alt: 'A rose on a long stem',
      svg: '<path d="M60 48v58M60 78c-14-10-22-4-26 4M60 68c12-12 20-9 25-3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M60 48c-14-3-20-18-8-25 1-12 18-15 25-4 12 1 15 18 4 24-3 8-14 10-21 5z" fill="none" stroke="currentColor" stroke-width="2"/>' },
    '0010': { name: 'invitation', alt: 'A sealed invitation envelope',
      svg: '<rect x="18" y="30" width="84" height="60" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="m20 34 40 30 40-30M20 86l28-24M100 86 72 62" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="60" cy="60" r="7" fill="currentColor" fill-opacity=".18" stroke="currentColor"/>' },
    '0011': { name: 'applause', alt: 'Two hands almost clapping',
      svg: '<path d="M28 72 52 48c5-5 12 2 7 7L45 69l25-25c5-5 12 2 7 7L55 73l21-18c5-4 11 3 6 8L63 82c-8 8-21 9-31 2zM92 72 68 48c-5-5-12 2-7 7l14 14-25-25c-5-5-12 2-7 7l17 18-21-18c-5-4-11 3-6 8l19 19c8 8 21 9 31 2z" fill="none" stroke="currentColor" stroke-width="2"/>' },
    '0012': { name: 'reply', alt: 'A delayed message reply',
      svg: '<path d="M22 28h76a8 8 0 0 1 8 8v44a8 8 0 0 1-8 8H22a8 8 0 0 1-8-8V36a8 8 0 0 1 8-8z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M28 42h48M28 56h62M28 70h34" stroke="currentColor" stroke-width="2"/><path d="m82 78 12 12M94 78 82 90" stroke="currentColor" stroke-width="2"/>' },
    '0013': { name: 'room', alt: 'An empty room with a doorway',
      svg: '<path d="M18 96h84M28 96V40l32-18 32 18v56M42 96V58h36v38" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="68" cy="78" r="2" fill="currentColor"/>' },
    '0014': { name: 'camera', alt: 'A camera pointed at an empty moment',
      svg: '<path d="M24 40h20l7-10h18l7 10h20v54H24z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="60" cy="67" r="17" fill="none" stroke="currentColor" stroke-width="2"/><path d="M90 50h4" stroke="currentColor" stroke-width="3"/>' }
  };
  const DEFAULT_GLYPH = { name: 'frame', alt: 'An empty frame',
    svg: '<rect x="26" y="20" width="68" height="80" fill="none" stroke="currentColor" stroke-width="2"/>' };

  // The loaded collection, cached here so other modules (interactions.js) can
  // look an exhibit up by id without re-fetching or duplicating the data.
  let cache = null;

  // Escape text before putting it into HTML
  function esc(text) {
    return String(text).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function load() {
    if (cache) return Promise.resolve(cache);
    return fetch('data/exhibits.json')
      .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); })
      .then(function (list) {
        if (!Array.isArray(list) || !list.length) throw new Error('Empty or malformed exhibit data');
        cache = list;
        return list;
      })
      .catch(function () {
        cache = FALLBACK_EXHIBITS;
        return FALLBACK_EXHIBITS;
      });
  }

  function getById(id) {
    const list = cache || FALLBACK_EXHIBITS;
    return list.find(function (ex) { return ex.id === id; }) || null;
  }

  function glyphFor(id) { return GLYPHS[id] || DEFAULT_GLYPH; }

  function cardHTML(ex) {
    const glyph = glyphFor(ex.id);
    const visual = ex.image
      ? '<img class="exhibit-artwork" src="' + esc(ex.image) + '" alt="' + esc(ex.imageAlt || ex.title) + '" loading="lazy">'
      : '<svg class="glyph glyph--' + glyph.name + '" viewBox="0 0 120 120" role="img" aria-label="' + esc(glyph.alt) + '">' + glyph.svg + '</svg>';
    return '<li class="exhibit">' +
      '<article class="exhibit__article" data-exhibit-id="' + esc(ex.id) + '">' +
        '<button type="button" class="case" data-action="view-exhibit" data-id="' + esc(ex.id) + '" data-hesitate="260" aria-haspopup="dialog" aria-label="View exhibit ' + esc(ex.id) + ', ' + esc(ex.title) + '">' +
          '<span class="case__category">' + esc(ex.category || 'Almost') + '</span>' +
          visual +
        '</button>' +
        '<div class="plaque">' +
          '<p class="plaque__no">Exhibit No. ' + esc(ex.id) + '</p>' +
          '<h3 class="plaque__title">' + esc(ex.title) + '</h3>' +
          '<p class="plaque__medium">' + esc(ex.medium) + ' · ' + esc(ex.year) + '</p>' +
          '<div class="exhibit__buttons">' +
            '<button type="button" class="btn-plain" data-action="admire" data-id="' + esc(ex.id) + '" data-hesitate="200">♡ Admire</button>' +
            '<button type="button" class="btn-plain btn-plain--ghost" data-action="view-exhibit" data-id="' + esc(ex.id) + '" data-hesitate="260">View Exhibit</button>' +
          '</div>' +
        '</div>' +
      '</article>' +
    '</li>';
  }

  function render(list, container) {
    if (!container) return;
    if (!Array.isArray(list) || !list.length) {
      container.innerHTML = '<li class="exhibit-grid__empty">The collection could not be reached. Please try again shortly — or admire the loading bar instead.</li>';
      return;
    }
    container.innerHTML = list
      .filter(function (ex) { return ex.id !== CENTREPIECE_ID; })
      .map(cardHTML)
      .join('');
  }

  // Fills a museum-plaque-style modal with one exhibit's content.
  // interactions.js owns the modal element itself and what happens inside it;
  // this only ever supplies the JSON-sourced facts.
  function renderModal(ex, refs) {
    if (!ex || !refs) return;
    const glyph = glyphFor(ex.id);
    if (refs.no) refs.no.textContent = 'Exhibit No. ' + ex.id;
    if (refs.title) refs.title.textContent = ex.title;
    if (refs.medium) refs.medium.textContent = ex.medium + ' · ' + ex.year;
    if (refs.category) refs.category.textContent = ex.category || 'Almost';
    if (refs.desc) refs.desc.textContent = ex.description;
    if (refs.duration) refs.duration.textContent = ex.duration;
    if (refs.outcome) refs.outcome.textContent = ex.outcome;
    if (refs.glyphHost) {
      refs.glyphHost.innerHTML = ex.image
        ? '<img class="exhibit-artwork exhibit-artwork--modal" src="' + esc(ex.image) + '" alt="' + esc(ex.imageAlt || ex.title) + '">' 
        : '<svg class="glyph glyph--' + glyph.name + ' glyph--modal" viewBox="0 0 120 120" role="img" aria-label="' + esc(glyph.alt) + '">' + glyph.svg + '</svg>';
    }
  }

  // Adds a visitor-submitted exhibit to the live collection (in memory only)
  // so it can be opened, admired and rated exactly like any curated piece.
  function addSubmission(ex) {
    if (!cache) cache = FALLBACK_EXHIBITS.slice();
    cache.push(ex);
    return ex;
  }

  MoA.exhibits = { load: load, render: render, getById: getById, glyphFor: glyphFor, renderModal: renderModal, esc: esc, cardHTML: cardHTML, addSubmission: addSubmission };
})(window.MoA);
