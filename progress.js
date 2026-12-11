(function (root) {
  'use strict';

  function empty() { return { achievements: [], scores: [], completed: [], victories: 0 }; }

  function normalize(value) {
    if (!value || typeof value !== 'object') return empty();
    const scores = Array.isArray(value.scores) ? value.scores.filter((item) => item && Number.isFinite(item.score) && ['won', 'lost'].includes(item.status) && typeof item.date === 'string').slice(0, 10) : [];
    return {
      achievements: Array.isArray(value.achievements) ? value.achievements.filter((item) => typeof item === 'string') : [],
      scores,
      completed: Array.isArray(value.completed) ? value.completed.filter((item) => typeof item === 'string').slice(-100) : [],
      victories: Number.isSafeInteger(value.victories) && value.victories >= 0 ? value.victories : scores.filter((entry) => entry.status === 'won').length
    };
  }

  function unlock(progress, achievement) {
    if (!progress.achievements.includes(achievement)) progress.achievements.push(achievement);
  }

  function recordFight(progress, outcome) {
    unlock(progress, 'first-fight');
    if (outcome === 'victory') unlock(progress, 'first-victory');
    return progress;
  }

  function recordExploration(progress, game) {
    if (game.turn >= 5) unlock(progress, 'deep-descent');
    return progress;
  }

  function recordGame(progress, game, date = new Date().toISOString()) {
    if (!game.runId || !['won', 'lost'].includes(game.status) || !Number.isFinite(game.score) || progress.completed.includes(game.runId)) return progress;
    progress.completed.push(game.runId);
    progress.completed = progress.completed.slice(-100);
    unlock(progress, 'first-descent');
    if (game.status === 'won') {
      progress.victories += 1;
      unlock(progress, 'dungeon-cleared');
      if (progress.victories >= 3) unlock(progress, 'veteran');
      if (game.difficulty === 'challenging') unlock(progress, 'challenger');
    }
    progress.scores.push({ score: game.score, status: game.status, date, difficulty: game.difficulty === 'challenging' ? 'challenging' : 'normal' });
    progress.scores.sort((first, second) => second.score - first.score);
    progress.scores = progress.scores.slice(0, 10);
    return progress;
  }

  const api = { empty, normalize, recordFight, recordExploration, recordGame };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ScoundrelProgress = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);