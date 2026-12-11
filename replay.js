(function (root) {
  'use strict';

  const rules = typeof module !== 'undefined' && module.exports ? require('./game.js') : root.Scoundrel;
  const limit = 500;
  const copy = (value) => JSON.parse(JSON.stringify(value));

  function create(game) {
    const initial = copy(game);
    delete initial.recording;
    return { version: 1, initial, actions: [], truncated: false };
  }

  function valid(record) {
    return Boolean(record && record.version === 1 && rules.isValidGame(record.initial) &&
      !record.initial.recording && Array.isArray(record.actions) && record.actions.length <= limit &&
      typeof record.truncated === 'boolean');
  }

  function append(record, action) {
    if (record.actions.length >= limit) { record.truncated = true; return; }
    record.actions.push(copy(action));
  }

  function play(record, count = record && record.actions && record.actions.length) {
    if (!valid(record) || !Number.isInteger(count) || count < 0 || count > record.actions.length) throw new Error('Invalid replay.');
    const game = copy(record.initial);
    for (const action of record.actions.slice(0, count)) {
      if (!action || typeof action !== 'object') throw new Error('Invalid replay action.');
      let success = false;
      if (action.type === 'take' && typeof action.card === 'string') success = rules.playCard(game, action.card);
      else if (action.type === 'fight' && typeof action.monster === 'string' && (action.weapon === null || typeof action.weapon === 'string')) success = Boolean(rules.fight(game, action.monster, action.weapon));
      else if (action.type === 'advance') success = rules.advance(game);
      else if (action.type === 'next') success = rules.nextAdventure(game);
      else if (action.type === 'escape') success = rules.escape(game);
      if (!success) throw new Error('Replay action is not available.');
    }
    return game;
  }

  const api = { create, valid, append, play };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ScoundrelReplay = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);