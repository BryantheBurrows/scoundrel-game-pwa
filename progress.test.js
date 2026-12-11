'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const progress = require('./progress.js');

test('fights unlock achievements only once', () => {
  const profile = progress.empty();
  progress.recordFight(profile, 'defeat');
  progress.recordFight(profile, 'victory');
  progress.recordFight(profile, 'victory');
  assert.deepEqual(profile.achievements, ['first-fight', 'first-victory']);
});

test('finished games are recorded once and sorted by score', () => {
  const profile = progress.empty();
  progress.recordGame(profile, { runId: 'one', status: 'lost', score: -5 }, '2026-01-01');
  progress.recordGame(profile, { runId: 'two', status: 'won', score: 12 }, '2026-01-02');
  progress.recordGame(profile, { runId: 'two', status: 'won', score: 12 }, '2026-01-02');
  assert.deepEqual(profile.scores.map((entry) => entry.score), [12, -5]);
  assert.deepEqual(profile.achievements, ['first-descent', 'dungeon-cleared']);
});

test('only the ten highest completed scores are kept', () => {
  const profile = progress.empty();
  for (let score = 0; score < 12; score += 1) {
    progress.recordGame(profile, { runId: `game-${score}`, status: 'won', score }, '2026-01-01');
  }
  progress.recordGame(profile, { runId: 'unfinished', status: 'playing', score: 100 }, '2026-01-01');
  assert.deepEqual(profile.scores.map((entry) => entry.score), [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
});

test('milestones grant titles without counting duplicate wins', () => {
  const profile = progress.empty();
  progress.recordExploration(profile, { turn: 5 });
  for (let index = 0; index < 3; index += 1) progress.recordGame(profile, { runId: `win-${index}`, status: 'won', score: 10, difficulty: 'challenging' });
  progress.recordGame(profile, { runId: 'win-2', status: 'won', score: 10 });
  assert.equal(profile.victories, 3);
  assert.ok(['deep-descent', 'veteran', 'challenger'].every((item) => profile.achievements.includes(item)));
});

test('malformed stored progress is safely normalized', () => {
  assert.deepEqual(progress.normalize(null), progress.empty());
  assert.deepEqual(progress.normalize({ achievements: [null, 'first-fight'], scores: [null], completed: [9] }), { achievements: ['first-fight'], scores: [], completed: [], victories: 0 });
});