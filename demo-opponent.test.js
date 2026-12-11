'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const demo = require('./demo-opponent.js');

test('duel opponent locks a hidden choice and continues rounds', () => {
  const match = demo.create('duel', 'weapon', () => 0.5);
  const before = demo.view(match);
  assert.equal(before.opponentSubmitted, true);
  assert.equal(before.result, null);
  assert.equal(JSON.stringify(before).includes('cards'), false);
  const result = demo.act(match, { type: 'choose', card: 0, boost: true }, () => 0.5);
  assert.equal(result.phase, 'result');
  assert.equal(result.result.winner, 'you');
  const next = demo.act(match, { type: 'ready' }, () => 0.5);
  assert.equal(next.round, 2);
  assert.equal(next.phase, 'choose');
  assert.equal(next.opponentSubmitted, true);
});

test('cursed room opponent builds and explores after sides swap', () => {
  const match = demo.create('cursed', 'weapon', () => 0.5);
  assert.equal(demo.view(match).phase, 'explore');
  assert.equal(demo.view(match).result, null);
  const first = demo.act(match, { type: 'explore', card: 0, boost: false, retreat: false }, () => 0.5);
  assert.equal(first.phase, 'result');
  const second = demo.act(match, { type: 'ready' }, () => 0.5);
  assert.equal(second.side, 'monster');
  assert.equal(second.phase, 'build');
  const final = demo.act(match, { type: 'build', card: 0, curse: 'thorns' }, () => 0.5);
  assert.equal(final.phase, 'finished');
  assert.equal(final.result.explorer, 'opponent');
});

test('cursed room works when the player starts on the monster side', () => {
  const match = demo.create('cursed', 'monster', () => 0.5);
  assert.equal(demo.view(match).phase, 'build');
  const first = demo.act(match, { type: 'build', card: 1, curse: 'dread' }, () => 0.5);
  assert.equal(first.phase, 'result');
  assert.equal(first.result.explorer, 'opponent');
  const next = demo.act(match, { type: 'ready' }, () => 0.5);
  assert.equal(next.side, 'weapon');
  assert.equal(next.phase, 'explore');
  const final = demo.act(match, { type: 'explore', retreat: true }, () => 0.5);
  assert.equal(final.phase, 'finished');
  assert.equal(final.result.points, 1);
});

test('saved demo matches validate across phases and reject damaged data', () => {
  for (const mode of ['duel', 'cursed']) {
    for (const side of ['weapon', 'monster']) {
      const match = demo.create(mode, side, () => 0.5);
      assert.equal(demo.valid(match, mode), true);
      const action = mode === 'duel' ? { type: 'choose', card: 0, boost: false } : side === 'monster' ? { type: 'build', card: 0, curse: 'dread' } : { type: 'explore', retreat: true };
      demo.act(match, action, () => 0.5);
      assert.equal(demo.valid(match, mode), true);
      demo.act(match, { type: 'ready' }, () => 0.5);
      assert.equal(demo.valid(match, mode), true);
      const damaged = JSON.parse(JSON.stringify(match));
      damaged.cards.weapon = null;
      assert.equal(demo.valid(damaged, mode), false);
      assert.equal(demo.valid(match, mode === 'duel' ? 'cursed' : 'duel'), false);
    }
  }
  assert.equal(demo.valid(null, 'duel'), false);
  assert.equal(demo.valid({}, 'duel'), false);
});