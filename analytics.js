(function (root) {
  'use strict';

  const keys = ['sessions', 'adventures', 'battles', 'wins', 'losses'];
  function create(storage) {
    function read() {
      let saved;
      try { saved = JSON.parse(storage.getItem('scoundrel-usage')); } catch {}
      return Object.fromEntries(keys.map((key) => [key, saved && Number.isSafeInteger(saved[key]) && saved[key] >= 0 ? saved[key] : 0]));
    }
    function track(key) {
      if (!keys.includes(key)) return;
      const counts = read();
      counts[key] = Math.min(Number.MAX_SAFE_INTEGER, counts[key] + 1);
      try { storage.setItem('scoundrel-usage', JSON.stringify(counts)); } catch {}
    }
    function clear() { try { storage.removeItem('scoundrel-usage'); } catch {} }
    return { read, track, clear };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { create };
  else root.ScoundrelAnalytics = create({
    getItem: (key) => root.localStorage.getItem(key),
    setItem: (key, value) => root.localStorage.setItem(key, value),
    removeItem: (key) => root.localStorage.removeItem(key)
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);