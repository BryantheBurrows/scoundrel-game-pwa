'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rules = require('./multiplayer.js');

test('duel hides cards and locks choices until both players submit', () => {
  const match = rules.createMatch('duel', 'weapon');
  rules.joinMatch(match, () => 0.5);
  rules.act(match, 'host', { type: 'choose', card: 0, boost: true });
  const opponentView = rules.view(match, 'guest');
  assert.equal(opponentView.opponentSubmitted, true);
  assert.equal(JSON.stringify(opponentView).includes('cards'), false);
  assert.equal(opponentView.result, null);
  assert.throws(() => rules.act(match, 'host', { type: 'choose', card: 1, boost: false }));
  rules.act(match, 'guest', { type: 'choose', card: 1, boost: false });
  assert.equal(match.result.winner, 'host');
  assert.equal(match.scores.host, 1);
  rules.act(match, 'host', { type: 'ready' });
  assert.equal(match.phase, 'result');
  rules.act(match, 'guest', { type: 'ready' }, () => 0.5);
  assert.equal(match.round, 2);
  assert.throws(() => rules.act(match, 'host', { type: 'choose', card: 0, boost: true }));
});

test('duel ends at three points and draws award no points', () => {
  const match = rules.createMatch('duel', 'monster');
  rules.joinMatch(match, () => 0.5);
  rules.act(match, 'host', { type: 'choose', card: 0, boost: false });
  rules.act(match, 'guest', { type: 'choose', card: 0, boost: false });
  assert.equal(match.result.winner, null);
  match.scores.host = 2;
  rules.act(match, 'host', { type: 'ready' });
  rules.act(match, 'guest', { type: 'ready' }, () => 0.5);
  rules.act(match, 'host', { type: 'choose', card: 0, boost: true });
  rules.act(match, 'guest', { type: 'choose', card: 0, boost: false });
  assert.equal(match.phase, 'finished');
  assert.equal(rules.view(match, 'host').result.winner, 'you');
});

test('cursed rooms keep the curse secret, score, and swap sides', () => {
  const match = rules.createMatch('cursed', 'monster');
  rules.joinMatch(match, () => 0.5);
  assert.throws(() => rules.act(match, 'guest', { type: 'build', card: 0, curse: 'thorns' }));
  rules.act(match, 'host', { type: 'build', card: 0, curse: 'weaken' });
  assert.equal(JSON.stringify(rules.view(match, 'guest')).includes('weaken'), false);
  rules.act(match, 'guest', { type: 'explore', card: 0, boost: true, retreat: false });
  assert.equal(match.result.outcome, 'draw');
  assert.equal(match.scores.guest, 1);
  rules.act(match, 'host', { type: 'ready' });
  rules.act(match, 'guest', { type: 'ready' }, () => 0.5);
  assert.equal(match.sides.host, 'weapon');
  rules.act(match, 'guest', { type: 'build', card: 1, curse: 'thorns' });
  rules.act(match, 'host', { type: 'explore', retreat: true });
  assert.equal(match.phase, 'finished');
  assert.equal(match.scores.host, 1);
  assert.equal(match.result.retreat, true);
});

test('invalid actions cannot spend an ability or reveal a room', () => {
  const match = rules.createMatch('duel', 'weapon');
  rules.joinMatch(match);
  assert.throws(() => rules.act(match, 'host', { type: 'choose', card: 3, boost: true }));
  assert.equal(match.boosts.host, true);
  assert.equal(match.phase, 'choose');
  assert.throws(() => rules.joinMatch(match));
});

test('curses modify battle totals or victory points', () => {
  for (const [curse, expectedOutcome, expectedPoints] of [
    ['weaken', 'defeat', 0],
    ['dread', 'draw', 1],
    ['thorns', 'victory', 2]
  ]) {
    const match = rules.createMatch('cursed', 'monster');
    rules.joinMatch(match);
    match.cards.monster = [5, 5, 5];
    match.cards.weapon = [6, 6, 6];
    rules.act(match, 'host', { type: 'build', card: 0, curse });
    rules.act(match, 'guest', { type: 'explore', card: 0, boost: false, retreat: false });
    assert.equal(match.result.outcome, expectedOutcome);
    assert.equal(match.result.points, expectedPoints);
    assert.equal(match.scores.guest, expectedPoints);
  }
});