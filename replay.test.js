'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rules = require('./game.js');
const replay = require('./replay.js');

test('recorded inputs reproduce the same game state', () => {
  const game = rules.newGame(() => 0.5);
  const record = replay.create(game);
  const potion = game.room.find((card) => card.suit === 'hearts');
  rules.playCard(game, potion.id);
  replay.append(record, { type: 'take', card: potion.id });
  const monster = game.room.find(rules.isMonster);
  const weapon = game.room.find((card) => card.suit === 'diamonds');
  rules.fight(game, monster.id, weapon.id);
  replay.append(record, { type: 'fight', monster: monster.id, weapon: weapon.id });
  if (rules.nextAdventure(game)) replay.append(record, { type: 'next' });
  assert.deepEqual(replay.play(JSON.parse(JSON.stringify(record))), game);
  assert.equal(replay.play(record, 1).room.length, record.initial.room.length - 1);
});

test('replays reject malformed or impossible inputs', () => {
  const record = replay.create(rules.newGame(() => 0.5));
  replay.append(record, { type: 'take', card: 'not-a-card' });
  assert.throws(() => replay.play(record), /not available/);
  assert.throws(() => replay.play({ ...record, version: 999 }), /Invalid replay/);
  assert.throws(() => replay.play(record, 2), /Invalid replay/);
});