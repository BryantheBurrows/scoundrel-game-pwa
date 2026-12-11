(function (root) {
  'use strict';

  const rules = typeof module !== 'undefined' && module.exports ? require('./multiplayer.js') : root.ScoundrelMatches;
  const curses = ['weaken', 'thorns', 'dread'];

  function opponentTurn(match, random) {
    const side = match.sides.guest;
    if (match.mode === 'duel' && match.phase === 'choose' && !match.choices.guest) {
      rules.act(match, 'guest', { type: 'choose', card: Math.floor(random() * 3), boost: match.boosts.guest && random() < 0.35 }, random);
    } else if (match.mode === 'cursed' && match.phase === 'build' && side === 'monster') {
      rules.act(match, 'guest', { type: 'build', card: Math.floor(random() * 3), curse: curses[Math.floor(random() * curses.length)] }, random);
    } else if (match.mode === 'cursed' && match.phase === 'explore' && side === 'weapon') {
      const retreat = random() < 0.2;
      rules.act(match, 'guest', { type: 'explore', retreat, card: Math.floor(random() * 3), boost: !retreat && match.boosts.guest && random() < 0.5 }, random);
    }
  }

  function create(mode, side, random = Math.random) {
    const match = rules.createMatch(mode, side, random);
    rules.joinMatch(match, random);
    opponentTurn(match, random);
    return match;
  }

  function act(match, action, random = Math.random) {
    if (match.phase === 'result' && action.type === 'ready') rules.act(match, 'guest', { type: 'ready' }, random);
    rules.act(match, 'host', action, random);
    opponentTurn(match, random);
    return rules.view(match, 'host');
  }

  function valid(match, mode) {
    if (!match || match.mode !== mode || !['duel', 'cursed'].includes(mode)) return false;
    const phases = mode === 'duel' ? ['choose', 'result', 'finished'] : ['build', 'explore', 'result', 'finished'];
    const players = ['host', 'guest'];
    if (!phases.includes(match.phase) || !Number.isInteger(match.round) || match.round < 1 ||
        !match.sides || !match.scores || !match.boosts || !match.cards || !match.choices || !match.ready ||
        !['weapon', 'monster'].includes(match.sides.host) || match.sides.guest !== (match.sides.host === 'weapon' ? 'monster' : 'weapon')) return false;
    if (!players.every((player) => Number.isInteger(match.scores[player]) && match.scores[player] >= 0 && typeof match.boosts[player] === 'boolean' &&
        (match.ready[player] === undefined || typeof match.ready[player] === 'boolean'))) return false;
    if (!['weapon', 'monster'].every((side) => Array.isArray(match.cards[side]) && match.cards[side].length === 3 &&
        match.cards[side].every((card) => Number.isInteger(card) && card >= 2 && card <= 10))) return false;
    const validChoice = (choice) => choice && Number.isInteger(choice.card) && choice.card >= 0 && choice.card < 3 &&
      (mode === 'duel' ? typeof choice.boost === 'boolean' : curses.includes(choice.curse));
    if (players.some((player) => match.choices[player] !== undefined && !validChoice(match.choices[player]))) return false;
    if (mode === 'duel' && (!validChoice(match.choices.guest) || (match.phase !== 'choose' && !validChoice(match.choices.host)))) return false;
    if (mode === 'cursed' && match.phase !== 'build' && !validChoice(match.choices[match.sides.host === 'monster' ? 'host' : 'guest'])) return false;
    if (['result', 'finished'].includes(match.phase)) {
      const result = match.result;
      if (!result || typeof result !== 'object') return false;
      if (mode === 'duel' && ![null, 'host', 'guest'].includes(result.winner)) return false;
      if (mode === 'cursed' && (typeof result.retreat !== 'boolean' || !players.includes(result.explorer) || !curses.includes(result.curse) || !Number.isInteger(result.points))) return false;
      if (!result.retreat && !['weapon', 'monster', 'weaponTotal', 'monsterTotal'].every((key) => Number.isFinite(result[key]))) return false;
    } else if (match.result !== null) return false;
    return true;
  }

  const api = { create, act, valid, view: (match) => rules.view(match, 'host') };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ScoundrelDemo = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);