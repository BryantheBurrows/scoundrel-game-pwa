(function (root) {
  'use strict';

  const SUITS = ['clubs', 'spades', 'diamonds', 'hearts'];

  function createDeck() {
    return SUITS.flatMap((suit) => {
      const maximum = suit === 'clubs' || suit === 'spades' ? 14 : 10;
      return Array.from({ length: maximum - 1 }, (_, index) => {
        const value = index + 2;
        return { id: `${suit}-${value}`, suit, value };
      });
    });
  }

  function shuffle(cards, random = Math.random) {
    const shuffled = [...cards];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const other = Math.floor(random() * (index + 1));
      [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
    }
    return shuffled;
  }

  function newGame(random = Math.random, difficulty = 'normal') {
    difficulty = difficulty === 'challenging' ? 'challenging' : 'normal';
    const game = {
      deck: shuffle(createDeck(), random),
      room: [],
      health: difficulty === 'challenging' ? 15 : 20,
      difficulty,
      weapon: null,
      weaponKills: [],
      weaponHistory: [],
      seenCards: [],
      recycledCards: 0,
      potionUsed: false,
      escapedLastRoom: false,
      actions: 0,
      status: 'playing',
      score: null,
      turn: 1,
      log: ['A new descent begins. Choose a card to enter the room.']
    };
    fillRoom(game);
    return game;
  }

  function isValidGame(game) {
    const validCard = (card) => {
      if (!card || typeof card.id !== 'string' || !SUITS.includes(card.suit) ||
          !Number.isInteger(card.value) || card.value < 2 || card.value > (isMonster(card) ? 14 : 10)) return false;
      const category = isMonster(card) ? 'monster' : card.suit === 'diamonds' ? 'weapon' : 'potion';
      return card.id === `${card.suit}-${card.value}` || new RegExp(`^recycled-${category}-[1-9][0-9]*$`).test(card.id);
    };
    return Boolean(game && Array.isArray(game.deck) && game.deck.every(validCard) &&
      Array.isArray(game.room) && game.room.every(validCard) &&
      (game.weapon === null || (validCard(game.weapon) && game.weapon.suit === 'diamonds')) &&
      Array.isArray(game.weaponKills) && game.weaponKills.every(validCard) &&
      Array.isArray(game.weaponHistory) && game.weaponHistory.every(Number.isInteger) &&
      Array.isArray(game.seenCards) && game.seenCards.every(validCard) &&
      Number.isInteger(game.recycledCards) && game.recycledCards >= 0 &&
      Number.isInteger(game.health) && game.health >= 0 && game.health <= 20 &&
      (game.difficulty === undefined || ['normal', 'challenging'].includes(game.difficulty)) &&
      Number.isInteger(game.actions) && game.actions >= 0 && Number.isInteger(game.turn) && game.turn > 0 &&
      typeof game.potionUsed === 'boolean' && typeof game.escapedLastRoom === 'boolean' &&
      ['playing', 'won', 'lost'].includes(game.status) &&
      (game.score === null || Number.isFinite(game.score)) &&
      Array.isArray(game.log) && game.log.every((entry) => typeof entry === 'string'));
  }

  function fillRoom(game, eligibleCards = game.deck.length, avoidedCards = []) {
    const categories = [
      { name: 'weapon', matches: (card) => card.suit === 'diamonds', fallback: { suit: 'diamonds', value: 2 } },
      { name: 'monster', matches: isMonster, fallback: { suit: 'clubs', value: 2 } },
      { name: 'potion', matches: (card) => card.suit === 'hearts', fallback: { suit: 'hearts', value: 2 } }
    ];
    for (const category of categories) {
      if (game.room.some(category.matches)) continue;
      const index = game.deck.findIndex((card, cardIndex) => cardIndex < eligibleCards && category.matches(card));
      if (index !== -1) {
        game.room.push(game.deck.splice(index, 1)[0]);
        eligibleCards -= 1;
      } else {
        const history = game.seenCards || [];
        const previous = [...history, ...avoidedCards].reverse().find(category.matches) ||
          (category.name === 'weapon' && game.weapon) ||
          (category.name === 'weapon' && game.weaponHistory && game.weaponHistory.length &&
            { suit: 'diamonds', value: game.weaponHistory[game.weaponHistory.length - 1] }) || category.fallback;
        game.recycledCards = (game.recycledCards || 0) + 1;
        game.room.push({ id: `recycled-${category.name}-${game.recycledCards}`, suit: previous.suit, value: previous.value });
      }
    }
    while (game.room.length < 4 && game.deck.length) game.room.push(game.deck.shift());
    while (game.room.length < 4) {
      const previous = game.room[0];
      const category = isMonster(previous) ? 'monster' : previous.suit === 'diamonds' ? 'weapon' : 'potion';
      game.recycledCards = (game.recycledCards || 0) + 1;
      game.room.push({ id: `recycled-${category}-${game.recycledCards}`, suit: previous.suit, value: previous.value });
    }
    game.seenCards = [...(game.seenCards || []), ...game.room];
    game.actions = 0;
    game.potionUsed = false;
  }

  function isMonster(card) {
    return card.suit === 'clubs' || card.suit === 'spades';
  }

  function canUseWeapon(game, card) {
    return Boolean(game.weapon && isMonster(card));
  }

  function label(card) {
    const rank = { 11: 'Jack', 12: 'Queen', 13: 'King', 14: 'Ace' }[card.value] || card.value;
    return `${rank} of ${card.suit}`;
  }

  function finishIfNeeded(game) {
    if (game.health <= 0) {
      game.health = 0;
      game.status = 'lost';
      game.score = -[...game.deck, ...game.room].filter(isMonster)
        .reduce((total, card) => total + card.value, 0);
    } else if (!game.deck.length && !game.room.length) {
      game.status = 'won';
      game.score = game.health;
    }
  }

  function playCard(game, cardId, combat = 'barehanded', options = {}) {
    if (game.status !== 'playing' || (game.actions >= 3 && game.deck.length && !options.followUp)) return false;
    const index = game.room.findIndex((card) => card.id === cardId);
    if (index < 0) return false;
    const card = game.room[index];
    if (isMonster(card) && combat === 'weapon' && !canUseWeapon(game, card)) return false;
    if (combat !== 'weapon' && combat !== 'barehanded') return false;

    let message;
    if (isMonster(card)) {
      const baseDamage = combat === 'weapon' ? card.value - game.weapon.value : card.value;
      const damage = Math.max(0, baseDamage);
      game.health -= damage;
      if (combat === 'weapon') game.weaponKills.push(card);
      message = damage ? `${label(card)} won; lost ${damage} health.` : baseDamage === 0 ?
        `Drew with ${label(card)}; no damage.` : `Defeated ${label(card)} with your weapon; no damage.`;
    } else if (card.suit === 'diamonds') {
      game.weapon = card;
      game.weaponKills = [];
      if (!game.weaponHistory) game.weaponHistory = [];
      game.weaponHistory.push(card.value);
      message = `Equipped ${label(card)}.`;
    } else if (game.potionUsed) {
      message = `Discarded ${label(card)}; only one potion can be used per room.`;
    } else {
      const healed = Math.min(card.value, 20 - game.health);
      game.health += healed;
      game.potionUsed = true;
      message = `Used ${label(card)}; restored ${healed} health.`;
    }

    game.room.splice(index, 1);
    game.actions += 1;
    game.log.unshift(message);
    finishIfNeeded(game);
    return true;
  }

  function canAdvance(game) {
    return game.status === 'playing' && game.deck.length > 0 && game.actions >= 3;
  }

  function fight(game, monsterId, weaponId) {
    if (game.status !== 'playing' || canAdvance(game)) return null;
    const monster = game.room.find((card) => card.id === monsterId && isMonster(card));
    const roomWeapon = game.room.find((card) => card.id === weaponId && card.suit === 'diamonds');
    const equipped = game.weapon && game.weapon.id === weaponId ? game.weapon : null;
    if (!monster || (weaponId && !roomWeapon && !equipped) || (equipped && !canUseWeapon(game, monster))) return null;

    if (roomWeapon) playCard(game, roomWeapon.id);
    const weapon = roomWeapon || equipped;
    const difference = (weapon ? weapon.value : 0) - monster.value;
    const damage = Math.max(0, -difference);
    playCard(game, monster.id, weapon ? 'weapon' : 'barehanded', { followUp: Boolean(roomWeapon) });
    return { monster, weapon, damage, outcome: difference > 0 ? 'victory' : difference < 0 ? 'defeat' : 'draw', survived: game.health > 0 };
  }

  function advance(game) {
    if (!canAdvance(game)) return false;
    game.escapedLastRoom = false;
    game.turn += 1;
    fillRoom(game);
    game.log.unshift(`Entered room ${game.turn}.`);
    return true;
  }

  function nextAdventure(game) {
    if (game.status !== 'playing' || !game.deck.length) return false;
    const eligibleCards = game.deck.length;
    const remainingCards = game.room;
    game.deck.push(...remainingCards);
    game.room = [];
    game.escapedLastRoom = false;
    game.turn += 1;
    fillRoom(game, eligibleCards, remainingCards);
    game.log.unshift(`Entered room ${game.turn}.`);
    return true;
  }

  function canEscape(game) {
    return game.status === 'playing' && game.actions === 0 && !game.escapedLastRoom && game.deck.length > 0;
  }

  function escape(game) {
    if (!canEscape(game)) return false;
    const eligibleCards = game.deck.length;
    const avoidedCards = game.room;
    game.deck.push(...game.room);
    game.room = [];
    game.escapedLastRoom = true;
    game.turn += 1;
    fillRoom(game, eligibleCards, avoidedCards);
    game.log.unshift(`Avoided the room and descended to room ${game.turn}.`);
    return true;
  }

  const api = { createDeck, shuffle, newGame, isValidGame, isMonster, canUseWeapon, playCard, fight, canAdvance, advance, nextAdventure, canEscape, escape, label };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Scoundrel = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);