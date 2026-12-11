'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const rules = require('./game.js');

const card = (suit, value) => ({ suit, value, id: `${suit}-${value}` });
const state = (room, deck = []) => ({
  room, deck, health: 20, weapon: null, weaponKills: [], potionUsed: false,
  escapedLastRoom: false, actions: 0, status: 'playing', score: null, turn: 1, log: []
});

test('the dungeon contains exactly the 44 permitted cards', () => {
  const deck = rules.createDeck();
  assert.equal(deck.length, 44);
  assert.equal(new Set(deck.map((item) => item.id)).size, 44);
  for (const suit of ['clubs', 'spades', 'diamonds', 'hearts']) {
    const values = deck.filter((item) => item.suit === suit).map((item) => item.value);
    assert.deepEqual(values, Array.from({ length: suit === 'clubs' || suit === 'spades' ? 13 : 9 }, (_, index) => index + 2));
  }
});

test('saved games can be validated before resuming', () => {
  const game = rules.newGame(() => 0.5);
  assert.equal(rules.isValidGame(JSON.parse(JSON.stringify(game))), true);
  assert.equal(rules.isValidGame(null), false);
  assert.equal(rules.isValidGame({ ...game, deck: 'invalid' }), false);
  assert.equal(rules.isValidGame({ ...game, health: -1 }), false);
  assert.equal(rules.isValidGame({ ...game, room: [{ id: 'bad', suit: 'hearts', value: 99 }] }), false);
  assert.equal(rules.isValidGame({ ...game, room: [{ id: 'bad" autofocus', suit: 'hearts', value: 2 }] }), false);
  assert.equal(rules.isValidGame({ ...game, room: [{ id: 'recycled-weapon-1', suit: 'hearts', value: 2 }] }), false);
  assert.equal(rules.isValidGame({ ...game, room: [{ id: 'recycled-potion-1', suit: 'hearts', value: 2 }] }), true);
});

test('challenging adventures start with less health without changing the default', () => {
  assert.equal(rules.newGame(() => 0.5).health, 20);
  const game = rules.newGame(() => 0.5, 'challenging');
  assert.equal(game.health, 15);
  assert.equal(game.difficulty, 'challenging');
  assert.equal(rules.isValidGame(game), true);
});

test('weapons reduce damage against any monster', () => {
  const game = state([card('diamonds', 8), card('clubs', 10), card('spades', 10), card('clubs', 9)], [card('hearts', 2)]);
  rules.playCard(game, 'diamonds-8');
  rules.playCard(game, 'clubs-10', 'weapon');
  assert.equal(game.health, 18);
  assert.equal(rules.canUseWeapon(game, game.room[0]), true);
  assert.equal(rules.playCard(game, 'spades-10', 'weapon'), true);
  assert.equal(game.health, 16);
  assert.equal(rules.canAdvance(game), true);
  assert.equal(rules.playCard(game, 'clubs-9'), false);
  rules.advance(game);
  assert.deepEqual(game.room.map((item) => item.id).sort(), ['clubs-9', 'hearts-2', 'recycled-monster-2', 'recycled-weapon-1']);
  assert.equal(game.room.find((item) => item.suit === 'diamonds').value, 8);
});

test('each dealt room contains a weapon, monster and potion', () => {
  for (let seed = 0; seed < 10; seed += 1) {
    const game = rules.newGame(() => seed / 10);
    assert.ok(game.room.some((item) => item.suit === 'diamonds'));
    assert.ok(game.room.some(rules.isMonster));
    assert.ok(game.room.some((item) => item.suit === 'hearts'));
  }
  const game = state([card('clubs', 2)], [card('hearts', 3), card('spades', 4)]);
  game.weaponHistory = [7];
  game.actions = 3;
  assert.equal(rules.advance(game), true);
  assert.equal(game.room.length, 4);
  assert.deepEqual(game.room.find((item) => item.suit === 'diamonds'), { id: 'recycled-weapon-1', suit: 'diamonds', value: 7 });
  assert.ok(game.room.some(rules.isMonster));
  assert.ok(game.room.some((item) => item.suit === 'hearts'));
});

test('exhausted categories are recycled into the final room', () => {
  const game = state([card('diamonds', 8)], [card('diamonds', 4)]);
  game.seenCards = [card('clubs', 9), card('hearts', 5)];
  game.actions = 3;
  assert.equal(rules.advance(game), true);
  assert.equal(game.room.length, 4);
  assert.ok(game.room.some((item) => item.suit === 'clubs' && item.value === 9));
  assert.ok(game.room.some((item) => item.suit === 'hearts' && item.value === 5));
  assert.equal(new Set(game.room.map((item) => item.id)).size, 4);
  assert.equal(game.deck.length, 0);
});

test('only one potion heals per room and health is capped at 20', () => {
  const game = state([card('hearts', 5), card('hearts', 8), card('clubs', 2)]);
  game.health = 10;
  rules.playCard(game, 'hearts-5');
  rules.playCard(game, 'hearts-8');
  assert.equal(game.health, 15);
  rules.playCard(game, 'clubs-2');
  assert.equal(game.status, 'won');
  assert.equal(game.score, 13);
  const capped = state([card('hearts', 8)]);
  capped.health = 18;
  rules.playCard(capped, 'hearts-8');
  assert.equal(capped.health, 20);
});

test('a loss scores the monsters remaining in the room and deck', () => {
  const game = state([card('clubs', 14), card('spades', 5)], [card('clubs', 3), card('hearts', 2)]);
  game.health = 5;
  rules.playCard(game, 'clubs-14');
  assert.equal(game.health, 0);
  assert.equal(game.status, 'lost');
  assert.equal(game.score, -8);
});

test('the higher monster wins and deals the difference in damage', () => {
  const game = state([card('clubs', 10), card('diamonds', 6), card('hearts', 2)], [card('spades', 3)]);
  const result = rules.fight(game, 'clubs-10', 'diamonds-6');
  assert.equal(result.outcome, 'defeat');
  assert.equal(result.damage, 4);
  assert.equal(game.health, 16);
  assert.equal(game.weapon.id, 'diamonds-6');
  assert.equal(game.actions, 2);
  assert.equal(game.room.length, 1);
  assert.equal(rules.fight(game, 'clubs-10', 'diamonds-6'), null);
});

test('a fight can end the game and can finish a room with no carried card', () => {
  const game = state([card('clubs', 14), card('diamonds', 2)], [card('spades', 3)]);
  game.health = 10;
  game.actions = 2;
  const result = rules.fight(game, 'clubs-14', 'diamonds-2');
  assert.equal(result.survived, false);
  assert.equal(game.status, 'lost');
  assert.equal(game.score, -3);
  const survivor = state([card('clubs', 2), card('diamonds', 10)], [card('spades', 3)]);
  survivor.actions = 2;
  assert.equal(rules.fight(survivor, 'clubs-2', 'diamonds-10').outcome, 'victory');
  assert.equal(survivor.health, 20);
  assert.equal(rules.canAdvance(survivor), true);
  assert.equal(rules.advance(survivor), true);
});

test('equal cards draw and invalid weapon choices do not change state', () => {
  const game = state([card('clubs', 10), card('diamonds', 10)]);
  assert.equal(rules.fight(game, 'clubs-10', 'diamonds-9'), null);
  assert.equal(game.health, 20);
  assert.equal(game.room.length, 2);
  const result = rules.fight(game, 'clubs-10', 'diamonds-10');
  assert.equal(result.outcome, 'draw');
  assert.equal(result.damage, 0);
  assert.equal(game.health, 20);
  assert.equal(game.status, 'won');
});

test('next adventure deals a new room without losing unplayed cards or player progress', () => {
  const remaining = [card('hearts', 8), card('clubs', 9)];
  const game = state(remaining, [card('diamonds', 5), card('spades', 4), card('hearts', 6), card('clubs', 3)]);
  game.health = 12;
  game.weapon = card('diamonds', 7);
  game.potionUsed = true;
  game.actions = 2;
  assert.equal(rules.nextAdventure(game), true);
  assert.equal(game.turn, 2);
  assert.equal(game.health, 12);
  assert.equal(game.weapon.value, 7);
  assert.equal(game.actions, 0);
  assert.equal(game.potionUsed, false);
  assert.equal(game.room.length, 4);
  assert.ok(game.room.some((item) => item.suit === 'diamonds'));
  assert.ok(game.room.some(rules.isMonster));
  assert.ok(game.room.some((item) => item.suit === 'hearts'));
  assert.deepEqual(game.deck.slice(-2).map((item) => item.id), ['hearts-8', 'clubs-9']);
  game.status = 'lost';
  assert.equal(rules.nextAdventure(game), false);
});

test('continuing after a final-room fight preserves the remaining cards', () => {
  const game = state([card('clubs', 2), card('diamonds', 10), card('hearts', 5)]);
  assert.equal(rules.fight(game, 'clubs-2', 'diamonds-10').outcome, 'victory');
  assert.equal(rules.nextAdventure(game), false);
  assert.deepEqual(game.room.map((item) => item.id), ['hearts-5']);
  assert.equal(game.turn, 1);
  assert.equal(rules.playCard(game, 'hearts-5'), true);
  assert.equal(game.status, 'won');
});

test('avoiding a room moves its cards to the bottom and cannot be repeated', () => {
  const game = rules.newGame(() => 0.5);
  const room = game.room.map((item) => item.id);
  assert.equal(rules.escape(game), true);
  assert.deepEqual(game.deck.slice(-4).map((item) => item.id), room);
  assert.equal(rules.canEscape(game), false);
});

test('avoiding a room does not pull its weapon back from the bottom', () => {
  const room = [card('diamonds', 6), card('clubs', 2), card('spades', 3), card('hearts', 4)];
  const game = state(room, [card('hearts', 2), card('hearts', 3), card('hearts', 5), card('hearts', 6)]);
  const avoided = room.map((item) => item.id);
  assert.equal(rules.escape(game), true);
  assert.deepEqual(game.deck.slice(-4).map((item) => item.id), avoided);
  assert.equal(game.room.find((item) => item.suit === 'diamonds').value, 6);
  assert.ok(game.room.some(rules.isMonster));
  assert.ok(game.room.some((item) => item.suit === 'hearts'));
});

test('every room in a complete descent has all three categories', () => {
  for (let seed = 0; seed < 10; seed += 1) {
    const game = rules.newGame(() => seed / 10);
    let rooms = 0;
    while (game.status === 'playing') {
      assert.equal(game.room.length, 4);
      assert.ok(game.room.some((item) => item.suit === 'diamonds'));
      assert.ok(game.room.some(rules.isMonster));
      assert.ok(game.room.some((item) => item.suit === 'hearts'));
      assert.ok(++rooms < 50);
      while (game.status === 'playing' && !rules.canAdvance(game)) {
        game.health = 20;
        assert.equal(rules.playCard(game, game.room[0].id), true);
      }
      if (rules.canAdvance(game)) rules.advance(game);
    }
    assert.equal(game.status, 'won');
  }
});