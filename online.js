(function () {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const titles = { duel: 'Dungeon Duel', cursed: 'Cursed Rooms' };
  const curseNames = { weaken: 'Wither', thorns: 'Thorns', dread: 'Dread' };
  const summaries = {
    duel: 'First to three victories. Choose a hidden card and time your one-use ability.',
    cursed: 'Build a cursed room, then swap sides. The highest explorer score wins.'
  };
  const table = byId('online-table');
  const content = byId('online-content');
  const message = byId('online-message');
  const demo = window.ScoundrelDemo;
  let mode = 'solo';
  let state = null;
  let selectedCard = null;
  let selectedCurse = 'weaken';
  let boost = false;
  let chosenSide = 'weapon';
  let titleState = '';
  let matches = {};
  try {
    const saved = JSON.parse(localStorage.getItem('scoundrel-demo-matches') || '{}');
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) matches = saved;
  } catch { matches = {}; }

  function saveMatches() {
    try { localStorage.setItem('scoundrel-demo-matches', JSON.stringify(matches)); } catch {}
  }

  function resetChoice() { selectedCard = null; selectedCurse = 'weaken'; boost = false; }
  function showMessage(text) { message.textContent = text; }

  function setMode(next) {
    if (mode !== next) titleState = '';
    mode = next;
    const invalidMatch = matches[mode] && !demo.valid(matches[mode], mode);
    if (invalidMatch) { delete matches[mode]; saveMatches(); }
    state = matches[mode] ? demo.view(matches[mode]) : null;
    if (state && (typeof matches[mode].artSeed !== 'string' || !matches[mode].artSeed)) {
      matches[mode].artSeed = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      saveMatches();
    }
    resetChoice();
    showMessage(invalidMatch ? 'The saved match could not be restored. Start a new match.' : '');
    byId('solo-view').hidden = mode !== 'solo';
    byId('online-view').hidden = mode === 'solo';
    byId('rules-open').hidden = mode !== 'solo';
    byId('new-game').hidden = mode !== 'solo';
    document.querySelector('.skip-link').href = mode === 'solo' ? '#solo-view' : '#online-view';
    document.querySelectorAll('[data-mode]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
    if (mode !== 'solo') render();
  }

  function cardMarkup(side) {
    const symbol = side === 'monster' ? '♠' : '♦';
    return `<p class="online-card-caption">CHOOSE A HIDDEN ${side.toUpperCase()}</p><div class="online-cards">${[0, 1, 2].map((index) => `<button type="button" class="playing-card ${side === 'monster' ? 'spades' : 'diamonds'} ${selectedCard === index ? 'selected' : ''}" data-online-card="${index}" aria-pressed="${selectedCard === index}" aria-label="${side} card ${index + 1}"><span class="card-art"><img src="${window.ScoundrelCardImage({ suit: side === 'monster' ? 'spades' : 'diamonds', id: `${mode}-${side}-${index}` }, matches[mode].artSeed)}" alt="" loading="lazy" decoding="async"></span><span class="card-corner"><span>${symbol}</span></span><span class="card-type">${side}</span></button>`).join('')}</div>`;
  }

  function revealMarkup(result) {
    if (result.retreat) return '<div class="online-reveal"><div class="online-reveal-card"><small>THE EXPLORER</small><strong>Retreated</strong></div></div>';
    return `<div class="online-reveal"><div class="online-reveal-card"><small>WEAPON${result.weaponBoost ? ' + POTION' : ''}</small><strong>${result.weaponTotal}</strong><small>Card ${result.weapon}</small></div><span class="online-emblem">vs</span><div class="online-reveal-card"><small>MONSTER${result.monsterBoost ? ' + FURY' : ''}</small><strong>${result.monsterTotal}</strong><small>Card ${result.monster}</small></div></div>`;
  }

  function setup() {
    table.innerHTML = '';
    byId('online-score').hidden = true;
    content.innerHTML = `<h2>Face the Warden.</h2><p>Choose your side against the fictional opponent.</p><div class="online-options" role="radiogroup" aria-label="Your side"><label><input type="radio" name="online-side" value="weapon" ${chosenSide === 'weapon' ? 'checked' : ''}> Weapon</label><label><input type="radio" name="online-side" value="monster" ${chosenSide === 'monster' ? 'checked' : ''}> Monster</label></div><div class="online-actions"><button class="primary-button" type="button" data-online-action="create">Start match <span aria-hidden="true">→</span></button></div><p class="online-rule">${mode === 'duel' ? 'Choose a hidden card. The higher total wins; equal totals draw. Potion or Fury adds 2 once per match.' : 'The monster chooses a hidden card and curse. The explorer can fight for 3 points, draw for 1, or retreat for 1. After both rooms, the higher score wins.'}</p>`;
  }

  function render() {
    if (mode === 'solo') return;
    const title = byId('online-title');
    title.textContent = titles[mode];
    const nextTitleState = `${mode}:${matches[mode] ? matches[mode].artSeed : 'setup'}:${state ? state.round : 0}`;
    if (titleState !== nextTitleState) {
      titleState = nextTitleState;
      title.classList.remove('room-title-enter');
      void title.offsetWidth;
      title.classList.add('room-title-enter');
    }
    byId('online-subtitle').textContent = state ? `Round ${state.round} · You are ${state.side === 'weapon' ? 'the weapon' : 'the monster'}.` : summaries[mode];
    byId('online-leave').hidden = !matches[mode];
    if (!state) { setup(); return; }
    const score = byId('online-score');
    score.hidden = false;
    score.innerHTML = `<span>YOU <strong>${state.scores.you}</strong></span><span>WARDEN <strong>${state.scores.opponent}</strong></span><span class="online-round">${mode === 'duel' ? 'FIRST TO 3' : `ROOM ${state.round} / 2`}</span>`;
    table.innerHTML = '';
    if (state.phase === 'result' || state.phase === 'finished') {
      const result = state.result;
      table.innerHTML = revealMarkup(result);
      let description;
      if (mode === 'duel') description = result.winner ? `${result.winner === 'you' ? 'You win' : 'The Warden wins'} the round.` : 'The round is a draw.';
      else description = `${result.explorer === 'you' ? 'You earned' : 'The Warden earned'} ${result.points} ${result.points === 1 ? 'point' : 'points'}. Curse: ${curseNames[result.curse]}.`;
      const heading = state.phase === 'finished' ? state.scores.you === state.scores.opponent ? 'Match drawn.' : state.scores.you > state.scores.opponent ? 'You won the match.' : 'The Warden won the match.' : 'Round complete.';
      content.innerHTML = `<h2>${heading}</h2><p>${description}</p><div class="online-actions"><button class="primary-button" type="button" data-online-action="${state.phase === 'result' ? 'ready' : 'restart'}">${state.phase === 'result' ? mode === 'cursed' ? 'Swap sides' : 'Next round' : 'Play again'} <span aria-hidden="true">→</span></button></div>`;
      return;
    }
    if (mode === 'duel') {
      table.innerHTML = cardMarkup(state.side);
      content.innerHTML = `<h2>Choose your card.</h2><p>The Warden has locked a hidden choice.</p>${state.boostAvailable ? `<label class="online-boost"><input type="checkbox" id="online-boost" ${boost ? 'checked' : ''}> Use ${state.side === 'weapon' ? 'Potion' : 'Fury'} (+2, once per match)</label>` : '<p>Your ability has been used.</p>'}<div class="online-actions"><button class="primary-button" type="button" data-online-action="choose" ${selectedCard === null ? 'disabled' : ''}>Reveal cards <span aria-hidden="true">→</span></button></div>`;
      return;
    }
    if (state.phase === 'build') {
      table.innerHTML = cardMarkup('monster');
      content.innerHTML = `<h2>Set the trap.</h2><p>Choose a monster and a secret curse.</p><div class="online-options" role="radiogroup" aria-label="Curse"><label><input type="radio" name="curse" value="weaken" ${selectedCurse === 'weaken' ? 'checked' : ''}> Wither: weapon −2</label><label><input type="radio" name="curse" value="thorns" ${selectedCurse === 'thorns' ? 'checked' : ''}> Thorns: victory −1 point</label><label><input type="radio" name="curse" value="dread" ${selectedCurse === 'dread' ? 'checked' : ''}> Dread: monster +1</label></div><div class="online-actions"><button class="primary-button" type="button" data-online-action="build" ${selectedCard === null ? 'disabled' : ''}>Seal room <span aria-hidden="true">→</span></button></div>`;
      return;
    }
    if (state.phase === 'explore') {
      table.innerHTML = cardMarkup('weapon');
      content.innerHTML = `<h2>Enter the cursed room.</h2><p>The curse is hidden. Fight for up to 3 points or retreat for 1.</p>${state.boostAvailable ? `<label class="online-boost"><input type="checkbox" id="online-boost" ${boost ? 'checked' : ''}> Use potion (+2)</label>` : ''}<div class="online-actions"><button class="primary-button" type="button" data-online-action="fight" ${selectedCard === null ? 'disabled' : ''}>Fight <span aria-hidden="true">⚔</span></button><button class="secondary-button" type="button" data-online-action="retreat">Retreat <span aria-hidden="true">→</span></button></div>`;
    }
  }

  function perform(action) {
    showMessage('');
    try {
      state = demo.act(matches[mode], action);
      saveMatches();
      resetChoice();
      const result = state.result;
      if (result && !result.retreat && ['choose', 'build', 'explore'].includes(action.type)) {
        const outcome = result.weaponTotal > result.monsterTotal ? 'victory' : result.weaponTotal < result.monsterTotal ? 'defeat' : 'draw';
        const playerOutcome = outcome === 'draw' ? 'draw' : (outcome === 'victory') === (state.side === 'weapon') ? 'victory' : 'defeat';
        window.ScoundrelExperience.recordFight(playerOutcome);
        const boast = { victory: '“My blade claims another soul.”', defeat: '“Your strength belongs to me.”', draw: 'Neither side yields.' }[outcome];
        const curse = result.curse ? ` Curse: ${curseNames[result.curse]}.` : '';
        const selectedId = `${mode}-${state.side}-${action.card}`;
        window.ScoundrelBattle.show({ weapon: { suit: 'diamonds', value: result.weapon, id: state.side === 'weapon' ? selectedId : undefined }, monster: { suit: 'spades', value: result.monster, id: state.side === 'monster' ? selectedId : undefined }, outcome }, {
          demo: true,
          artSeed: matches[mode].artSeed,
          weaponName: `${result.weapon} of diamonds · total ${result.weaponTotal}`,
          monsterName: `${result.monster} of spades · total ${result.monsterTotal}`,
          resultText: `${boast}${curse}`,
          onClose: () => {
            render();
            const next = content.querySelector('[data-online-action]');
            if (next) next.focus({ preventScroll: true });
          }
        });
      } else render();
    } catch (error) { showMessage(error.message); }
  }

  document.querySelectorAll('[data-mode]').forEach((button) => button.addEventListener('click', () => setMode(button.dataset.mode)));
  byId('online-leave').addEventListener('click', () => { delete matches[mode]; saveMatches(); setMode(mode); });
  table.addEventListener('click', (event) => {
    const button = event.target.closest('[data-online-card]');
    if (!button) return;
    selectedCard = Number(button.dataset.onlineCard);
    render();
    table.querySelector(`[data-online-card="${selectedCard}"]`).focus();
  });
  content.addEventListener('change', (event) => {
    if (event.target.name === 'online-side') chosenSide = event.target.value;
    if (event.target.name === 'curse') selectedCurse = event.target.value;
    if (event.target.id === 'online-boost') boost = event.target.checked;
  });
  content.addEventListener('click', (event) => {
    const button = event.target.closest('[data-online-action]');
    if (!button) return;
    const action = button.dataset.onlineAction;
    if (action === 'create') {
      try {
        matches[mode] = demo.create(mode, chosenSide);
        saveMatches();
        setMode(mode);
      } catch (error) { showMessage(error.message); }
      return;
    }
    if (action === 'restart') { delete matches[mode]; saveMatches(); setMode(mode); }
    if (action === 'ready') perform({ type: 'ready' });
    if (action === 'choose') perform({ type: 'choose', card: selectedCard, boost });
    if (action === 'build') perform({ type: 'build', card: selectedCard, curse: selectedCurse });
    if (action === 'fight') perform({ type: 'explore', card: selectedCard, boost, retreat: false });
    if (action === 'retreat') perform({ type: 'explore', retreat: true });
  });

  const requestedMode = new URLSearchParams(location.search).get('mode');
  if (['duel', 'cursed'].includes(requestedMode)) setMode(requestedMode);
})();