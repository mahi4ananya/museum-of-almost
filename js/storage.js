/* =========================================================
   storage.js — a tiny, safe wrapper around localStorage.
   Everything the museum remembers lives under one prefix.
   If storage is blocked (private mode), the museum still works;
   it just forgets, which is on-brand. Corrupted data never
   breaks the page — a bad value quietly falls back to default.
   ========================================================= */
window.MoA = window.MoA || {};

(function (MoA) {
  'use strict';

  const PREFIX = 'museumOfAlmost.';

  // Default value for every key the museum may store
  const DEFAULTS = {
    admirationCount: 0,                                    // total admirations, across all exhibits
    admirationByExhibit: {},                                // { "0001": 3, "0004": 1, ... }
    ratingsByExhibit: {},                                    // { "0001": 5, ... } — never used for anything
    submittedAlmosts: [],                                    // visitor submissions (future feature)
    preferences: { sound: false },                           // sound is muted by default
    notification: { seen: false },                            // the Notification From Nowhere — badge never clears
    visitorName: '',                                          // for the museum ticket
    ticket: null,                                             // last generated ticket, if any
    visitor: { visits: 0, firstVisit: null, lastVisit: null }
  };

  function clone(value) { return JSON.parse(JSON.stringify(value)); }

  function get(key) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      if (raw === null) return clone(DEFAULTS[key]);
      const parsed = JSON.parse(raw);
      // Guard against corrupted/shape-mismatched data rather than trusting it blindly
      if (parsed === null || parsed === undefined) return clone(DEFAULTS[key]);
      return parsed;
    } catch (err) {
      return clone(DEFAULTS[key]);
    }
  }

  function set(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch (err) {
      return false; // storage unavailable (private mode, quota, etc.) — the museum carries on in memory
    }
  }

  // Counts one visit per browser session, so refreshing does not inflate the register.
  function recordVisit() {
    const visitor = get('visitor');
    const previousVisit = visitor.lastVisit;
    let alreadyCounted = false;
    try { alreadyCounted = sessionStorage.getItem(PREFIX + 'counted') === '1'; } catch (err) { /* ignore */ }

    if (!alreadyCounted) {
      const now = new Date().toISOString();
      visitor.visits += 1;
      visitor.firstVisit = visitor.firstVisit || now;
      visitor.lastVisit = now;
      set('visitor', visitor);
      try { sessionStorage.setItem(PREFIX + 'counted', '1'); } catch (err) { /* ignore */ }
    }
    return { visits: visitor.visits, firstVisit: visitor.firstVisit, previousVisit: previousVisit };
  }

  // Increments admiration for one exhibit (and the running total) and returns the new counts.
  function admire(exhibitId) {
    const total = get('admirationCount') + 1;
    const byExhibit = get('admirationByExhibit');
    byExhibit[exhibitId] = (byExhibit[exhibitId] || 0) + 1;
    set('admirationCount', total);
    set('admirationByExhibit', byExhibit);
    return { total: total, forExhibit: byExhibit[exhibitId] };
  }

  function rate(exhibitId, stars) {
    const ratings = get('ratingsByExhibit');
    ratings[exhibitId] = Math.max(1, Math.min(5, Number(stars) || 0));
    set('ratingsByExhibit', ratings);
    return ratings[exhibitId];
  }

  MoA.storage = { get: get, set: set, recordVisit: recordVisit, admire: admire, rate: rate };
})(window.MoA);
