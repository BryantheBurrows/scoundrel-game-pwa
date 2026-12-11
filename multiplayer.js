(function (root) {
'use strict';

const sides = ['weapon', 'monster'];
const players = ['host', 'guest'];
const curses = ['weaken', 'thorns', 'dread'];

function other(player) { return player === 'host' ? 'guest' : 'host'; }
function opposite(side) { return side === 'weapon' ? 'monster' : 'weapon'; }

function deal(random) {
  return Array.from({ length: 3 }, () => 2 + Math.floor(random() * 9));
}

function startRound(match, random) {
  match.cards = { weapon: deal(random), monster: deal(random) };
  match.choices = {};
  match.ready = {};
  match.result = null;
  match.phase = match.mode === 'duel' ? 'choose' : 'build';
}

function createMatch(mode, hostSide, random = Math.random) {
  if (!['duel', 'cursed'].includes(mode) || !sides.includes(hostSide)) throw new Error('Invalid match settings.');
  const match = { mode, sides: { host: hostSide, guest: opposite(hostSide) }, scores: { host: 0, guest: 0 }, boosts: { host: true, guest: true }, round: 1, phase: 'waiting', cards: null, choices: {}, ready: {}, result: null };
  return match;
}

function joinMatch(match, random = Math.random) {
  if (match.phase !== 'waiting') throw new Error('This match is already full.');
  startRound(match, random);
}

function cardIndex(value) {
  if (!Number.isInteger(value) || value < 0 || value > 2) throw new Error('Choose a card.');
  return value;
}

function useBoost(match, player, boost) {
  if (typeof boost !== 'boolean') throw new Error('Invalid ability.');
  if (boost && !match.boosts[player]) throw new Error('Your ability has already been used.');
  if (boost) match.boosts[player] = false;
  return boost;
}

function resolveDuel(match) {
  const weaponPlayer = players.find((player) => match.sides[player] === 'weapon');
  const monsterPlayer = other(weaponPlayer);
  const weaponChoice = match.choices[weaponPlayer];
  const monsterChoice = match.choices[monsterPlayer];
  const weapon = match.cards.weapon[weaponChoice.card];
  const monster = match.cards.monster[monsterChoice.card];
  const weaponTotal = weapon + (weaponChoice.boost ? 2 : 0);
  const monsterTotal = monster + (monsterChoice.boost ? 2 : 0);
  const winner = weaponTotal === monsterTotal ? null : weaponTotal > monsterTotal ? weaponPlayer : monsterPlayer;
  if (winner) match.scores[winner] += 1;
  match.result = { weapon, monster, weaponBoost: weaponChoice.boost, monsterBoost: monsterChoice.boost, weaponTotal, monsterTotal, winner };
  match.phase = match.scores.host >= 3 || match.scores.guest >= 3 ? 'finished' : 'result';
}

function resolveCursed(match, explorer, choice) {
  const keeper = other(explorer);
  const room = match.choices[keeper];
  if (choice.retreat) {
    match.scores[explorer] += 1;
    match.result = { retreat: true, points: 1, explorer, curse: room.curse };
  } else {
    const weapon = match.cards.weapon[choice.card];
    const monster = match.cards.monster[room.card];
    const weaponTotal = weapon + (choice.boost ? 2 : 0) - (room.curse === 'weaken' ? 2 : 0);
    const monsterTotal = monster + (room.curse === 'dread' ? 1 : 0);
    const outcome = weaponTotal > monsterTotal ? 'victory' : weaponTotal < monsterTotal ? 'defeat' : 'draw';
    const points = outcome === 'victory' ? (room.curse === 'thorns' ? 2 : 3) : outcome === 'draw' ? 1 : 0;
    match.scores[explorer] += points;
    match.result = { retreat: false, explorer, curse: room.curse, weapon, monster, weaponBoost: choice.boost, weaponTotal, monsterTotal, outcome, points };
  }
  match.phase = match.round === 2 ? 'finished' : 'result';
}

function act(match, player, action, random = Math.random) {
  if (!players.includes(player) || !action || typeof action !== 'object') throw new Error('Invalid action.');
  const side = match.sides[player];
  if (match.phase === 'result' && action.type === 'ready') {
    if (match.ready[player]) throw new Error('Already ready.');
    match.ready[player] = true;
    if (match.ready.host && match.ready.guest) {
      match.round += 1;
      if (match.mode === 'cursed') {
        match.sides.host = opposite(match.sides.host);
        match.sides.guest = opposite(match.sides.guest);
      }
      startRound(match, random);
    }
    return;
  }
  if (match.mode === 'duel' && match.phase === 'choose' && action.type === 'choose') {
    if (match.choices[player]) throw new Error('Your choice is already locked.');
    const card = cardIndex(action.card);
    const boost = useBoost(match, player, action.boost);
    match.choices[player] = { card, boost };
    if (match.choices.host && match.choices.guest) resolveDuel(match);
    return;
  }
  if (match.mode === 'cursed' && match.phase === 'build' && side === 'monster' && action.type === 'build') {
    const card = cardIndex(action.card);
    if (!curses.includes(action.curse)) throw new Error('Choose a curse.');
    match.choices[player] = { card, curse: action.curse };
    match.phase = 'explore';
    return;
  }
  if (match.mode === 'cursed' && match.phase === 'explore' && side === 'weapon' && action.type === 'explore') {
    if (typeof action.retreat !== 'boolean') throw new Error('Choose whether to fight or retreat.');
    if (action.retreat) resolveCursed(match, player, { retreat: true });
    else {
      const card = cardIndex(action.card);
      const boost = useBoost(match, player, action.boost);
      resolveCursed(match, player, { retreat: false, card, boost });
    }
    return;
  }
  throw new Error('That action is not available.');
}

function view(match, player) {
  if (!players.includes(player)) throw new Error('Invalid player.');
  const opponent = other(player);
  return {
    mode: match.mode, side: match.sides[player], round: match.round, phase: match.phase,
    scores: { you: match.scores[player], opponent: match.scores[opponent] },
    boostAvailable: match.boosts[player], submitted: Boolean(match.choices[player]),
    opponentSubmitted: Boolean(match.choices[opponent]), ready: Boolean(match.ready[player]),
    opponentReady: Boolean(match.ready[opponent]),
    result: match.result && { ...match.result, winner: match.result.winner ? (match.result.winner === player ? 'you' : 'opponent') : null, explorer: match.result.explorer ? (match.result.explorer === player ? 'you' : 'opponent') : undefined }
  };
}

const api = { createMatch, joinMatch, act, view };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.ScoundrelMatches = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);