(function () {
  'use strict';

  const gameRules = window.Scoundrel;
  const byId = (id) => document.getElementById(id);
  const symbols = { clubs: '♣', spades: '♠', diamonds: '♦', hearts: '♥' };
  const names = { clubs: 'Monster', spades: 'Monster', diamonds: 'Weapon', hearts: 'Potion' };
  const ranks = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
  const newSoloGame = () => { window.ScoundrelExperience.recordStart(); return gameRules.newGame(Math.random, window.ScoundrelExperience.difficulty()); };
  let game;
  try {
    const saved = JSON.parse(localStorage.getItem('scoundrel-solo-game'));
    game = gameRules.isValidGame(saved) ? saved : newSoloGame();
  } catch { game = newSoloGame(); }
  let selected = null;
  let selectedWeapon = null;
  let roomTitleState = '';

  function animateRoomTitle() {
    const title = byId('room-title');
    title.classList.remove('room-title-enter');
    void title.offsetWidth;
    title.classList.add('room-title-enter');
  }

  function cardImage(card, seed = game.runId) {
    const images = card.suit === 'hearts' ? ['09_Poison_Potion.jpg'] : card.suit === 'diamonds'
      ? ['01_Crossbow.jpg', '02_Sword.jpg', '03_Axe.jpg', '04_Mace.jpg']
      : ['05_Goblin.jpg', '06_Skeleton.jpg', '07_Orc.jpg', '08_Demon.jpg'];
    const identity = `${seed}:${card.id || `${card.suit}-${card.value}`}`;
    let hash = 2166136261;
    for (const character of identity) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
    return `assets/${images[(hash >>> 0) % images.length]}`;
  }
  window.ScoundrelCardImage = cardImage;

  function rank(card) { return ranks[card.value] || card.value; }
  function cardName(card) { return `${rank(card)}${symbols[card.suit]}`; }
  function padded(number) { return String(number).padStart(2, '0'); }

  function render({ deal = false } = {}) {
    if (!game.runId) game.runId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    if (!window.ScoundrelReplay.valid(game.recording)) game.recording = window.ScoundrelReplay.create(game);
    if (game.status !== 'playing') {
      try { localStorage.setItem('scoundrel-last-replay', JSON.stringify(game.recording)); } catch {}
    }
    window.ScoundrelExperience.recordGame(game);
    try { localStorage.setItem('scoundrel-solo-game', JSON.stringify(game)); } catch {}
    byId('health').textContent = game.health;
    byId('health-fill').style.width = `${game.health * 5}%`;
    document.querySelector('.health-meter').setAttribute('aria-valuenow', game.health);
    byId('health-caption').textContent = game.health > 12 ? "You're in good health." : game.health > 6 ? 'Tread carefully, adventurer.' : 'Your journey hangs in the balance.';
    byId('deck-count').innerHTML = `${game.deck.length} <small>cards</small>`;
    byId('room-count').textContent = padded(game.turn);
    byId('room-number').textContent = `ROOM ${padded(game.turn)}`;
    byId('stamp-number').textContent = padded(game.turn);
    byId('potion-state').textContent = game.potionUsed ? 'Yes' : 'No';
    byId('weapon-slot').innerHTML = game.weapon ? `<span class="weapon-icon armed">♦</span><span><strong>${cardName(game.weapon)} weapon</strong><small>Base protection: ${game.weapon.value}</small></span>` : '<span class="weapon-icon">⚔</span><span><strong>Empty handed</strong><small>No weapon equipped</small></span>';
    byId('weapon-caption').textContent = game.weapon ? 'Ready for the next encounter.' : 'A good blade makes all the difference.';
    const finalRoom = game.deck.length === 0;
    byId('room-title').textContent = game.status === 'won' ? 'Dungeon cleared' : game.status === 'lost' ? 'The descent ends' : 'Enter the room';
    const nextTitleState = `${game.runId}:${game.turn}:${game.status}`;
    if (roomTitleState !== nextTitleState) { roomTitleState = nextTitleState; animateRoomTitle(); }
    byId('room-description').textContent = game.status === 'won' ? 'You made it through the dungeon.' : game.status === 'lost' ? 'Your adventure has come to an end.' : 'Choose your encounters wisely.';
    byId('encounter-count').textContent = finalRoom ? `${game.room.length} CARD${game.room.length === 1 ? '' : 'S'} REMAINING` : `${Math.min(game.actions, 3)} / 3 ENCOUNTERS`;
    byId('room-instruction').textContent = game.status === 'won' ? 'DUNGEON CLEARED' : game.status === 'lost' ? 'ADVENTURE OVER' : gameRules.canAdvance(game) ? 'ROOM COMPLETE' : finalRoom ? 'THE FINAL ROOM' : 'CHOOSE YOUR ENCOUNTERS';
    byId('room-note').innerHTML = game.status !== 'playing' ? `Final score: ${game.score}.` : finalRoom ? 'The end is in sight.<br><small>Face every remaining card to clear the dungeon.</small>' : gameRules.canAdvance(game) && !game.room.length ? 'The room is cleared.<br><small>Continue to the next room.</small>' : 'Face three cards, then venture onward.<br><small>One card will carry into the next room.</small>';
    byId('advance').disabled = !gameRules.canAdvance(game);
    byId('cards').classList.toggle('dealing', deal);
    byId('cards').innerHTML = game.room.map((card, index) => {
      const type = names[card.suit];
      const disabled = game.status !== 'playing' || gameRules.canAdvance(game);
      const active = selected === card.id || selectedWeapon === card.id;
      return `<button class="playing-card ${card.suit} ${active ? 'selected' : ''}" data-card="${card.id}" ${disabled ? 'disabled' : ''} aria-pressed="${active}" aria-label="${type}, card ${index + 1}${active ? ', selected' : ''}" style="--card-index:${index}"><span class="card-art"><img src="${cardImage(card)}" alt="" loading="lazy" decoding="async"></span><span class="card-corner"><span>${symbols[card.suit]}</span></span><span class="card-type">${type}</span><span class="card-bottom"><span>${symbols[card.suit]}</span></span></button>`;
    }).join('');
    byId('log').replaceChildren(...game.log.slice(0, 3).map((entry, index) => {
      const item = document.createElement('li');
      const marker = document.createElement('span');
      marker.textContent = index === 0 ? '✦' : '·';
      item.append(marker, document.createTextNode(entry));
      return item;
    }));
    renderAction();
  }

  function renderAction() {
    const content = byId('action-content');
    if (game.status !== 'playing') {
      byId('action-title').innerHTML = game.status === 'won' ? 'Dungeon cleared<span>.</span>' : 'The journey ends<span>.</span>';
      content.innerHTML = `<div class="action-copy"><strong>${game.status === 'won' ? 'You made it out alive.' : 'You fought bravely.'}</strong><p>Final score: <b>${game.score}</b>. ${game.status === 'won' ? 'Your remaining health is your score.' : 'The monsters left in the dungeon count against you.'}</p></div><button class="primary-button" data-action="restart">Play again <span>↻</span></button>`;
      return;
    }
    byId('action-title').innerHTML = 'Make your choice<span>.</span>';
    const card = game.room.find((item) => item.id === selected);
    if (gameRules.canAdvance(game)) {
      content.innerHTML = `<div class="action-copy"><strong>The way forward is open.</strong><p>${game.room.length ? 'The remaining card will join you in the next room.' : 'The room is cleared.'}</p></div><button class="primary-button" data-action="advance">Enter next room <span>→</span></button>`;
    } else if (!card) {
      content.innerHTML = `<div class="action-copy"><strong>What will you face?</strong><p>Select a card above to see your options.</p></div><button class="secondary-button" data-action="escape" ${gameRules.canEscape(game) ? '' : 'disabled'}>Avoid this room <span>↗</span></button>`;
    } else if (gameRules.isMonster(card)) {
      const roomWeapons = game.room.filter((item) => item.suit === 'diamonds');
      const equippedAllowed = gameRules.canUseWeapon(game, card);
      const chosen = roomWeapons.find((item) => item.id === selectedWeapon) || (equippedAllowed && game.weapon.id === selectedWeapon ? game.weapon : null);
      const canFight = Boolean(chosen || selectedWeapon === 'barehanded');
      const prompt = chosen ? 'Weapon selected. The higher card wins.' : selectedWeapon === 'barehanded' ? 'No weapon is available. You will fight barehanded.' : roomWeapons.length ? 'Choose a weapon card in the room or use your equipped weapon.' : equippedAllowed ? 'Choose your equipped weapon.' : 'No usable weapon remains. Choose barehanded combat.';
      content.innerHTML = `<div class="action-copy"><strong>Face the monster.</strong><p>${prompt}</p></div><div class="action-buttons">${equippedAllowed ? `<button class="secondary-button ${selectedWeapon === game.weapon.id ? 'choice-selected' : ''}" data-action="equipped" aria-pressed="${selectedWeapon === game.weapon.id}">Equipped ${cardName(game.weapon)}</button>` : ''}${!roomWeapons.length && !equippedAllowed ? `<button class="secondary-button ${selectedWeapon === 'barehanded' ? 'choice-selected' : ''}" data-action="barehanded" aria-pressed="${selectedWeapon === 'barehanded'}">Barehanded</button>` : ''}<button class="primary-button" data-action="fight" ${canFight ? '' : 'disabled'}>Fight <span>⚔</span></button></div>`;
    } else if (card.suit === 'diamonds') {
      content.innerHTML = game.room.some(gameRules.isMonster)
        ? '<div class="action-copy"><strong>Choose your opponent first.</strong><p>Select a monster, then choose a weapon for the fight.</p></div>'
        : `<div class="action-copy"><strong>A weapon worth carrying.</strong><p>Equip this weapon for the path ahead.</p></div><button class="primary-button" data-action="take">Equip weapon <span>→</span></button>`;
    } else {
      content.innerHTML = `<div class="action-copy"><strong>${game.potionUsed ? 'One potion per room.' : 'A little restoration.'}</strong><p>${game.potionUsed ? 'This potion will be discarded without healing.' : 'Restore health, up to a maximum of 20.'}</p></div><button class="primary-button" data-action="take">${game.potionUsed ? 'Discard potion' : 'Use potion'} <span>→</span></button>`;
    }
  }

  byId('cards').addEventListener('click', (event) => {
    const button = event.target.closest('[data-card]');
    if (!button) return;
    const card = game.room.find((item) => item.id === button.dataset.card);
    const monster = game.room.find((item) => item.id === selected && gameRules.isMonster(item));
    if (monster && card.suit === 'diamonds') {
      selectedWeapon = selectedWeapon === card.id ? null : card.id;
    } else {
      selected = selected === card.id ? null : card.id;
      selectedWeapon = null;
    }
    render();
    window.ScoundrelExperience.guideSelection(Boolean(game.room.find((item) => item.id === selected && gameRules.isMonster(item))), Boolean(selectedWeapon));
    byId('cards').querySelector(`[data-card="${button.dataset.card}"]`).focus();
  });
  function handleAction(action) {
    if (action === 'equipped' || action === 'barehanded') {
      selectedWeapon = action === 'equipped' ? game.weapon.id : 'barehanded';
      render();
      window.ScoundrelExperience.guideSelection(true, true);
      byId('action-content').querySelector('[data-action="fight"]').focus({ preventScroll: true });
      return;
    }
    if (action === 'fight' && selected && selectedWeapon) {
      const result = gameRules.fight(game, selected, selectedWeapon === 'barehanded' ? null : selectedWeapon);
      if (result) {
        window.ScoundrelReplay.append(game.recording, { type: 'fight', monster: selected, weapon: selectedWeapon === 'barehanded' ? null : selectedWeapon });
        selected = null;
        selectedWeapon = null;
        window.ScoundrelExperience.recordFight(result.outcome);
        window.ScoundrelExperience.recordGame(game);
        window.ScoundrelExperience.guideFight();
        try { localStorage.setItem('scoundrel-solo-game', JSON.stringify(game)); } catch {}
        showBattle(result);
      }
      return;
    }
    if (action === 'restart') { game = newSoloGame(); selected = null; selectedWeapon = null; }
    else if (action === 'advance') { if (gameRules.advance(game)) window.ScoundrelReplay.append(game.recording, { type: 'advance' }); selected = null; selectedWeapon = null; }
    else if (action === 'escape') { if (gameRules.escape(game)) window.ScoundrelReplay.append(game.recording, { type: 'escape' }); selected = null; selectedWeapon = null; }
    else if (selected && action === 'take') {
      if (gameRules.playCard(game, selected)) window.ScoundrelReplay.append(game.recording, { type: 'take', card: selected });
      selected = null;
      selectedWeapon = null;
    }
    render();
    const nextFocus = game.status !== 'playing' ? byId('action-content').querySelector('button') :
      gameRules.canAdvance(game) ? byId('advance') : byId('cards').querySelector('button:not(:disabled)');
    if (nextFocus) nextFocus.focus({ preventScroll: true });
  }
  byId('action-content').addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (button && !button.disabled) handleAction(button.dataset.action);
  });
  byId('advance').addEventListener('click', () => handleAction('advance'));

  const battle = byId('battle-dialog');
  const battleContinue = byId('battle-continue');
  const soundToggles = [byId('sound-toggle'), byId('battle-sound-toggle')];
  soundToggles.forEach((toggle) => toggle.addEventListener('click', () => {
    const enabled = !window.BattleSound.isEnabled();
    window.ScoundrelExperience.setSound(enabled);
  }));
  let battleFinished = false;
  let battleOptions = {};
  function showBattle(result, options = {}) {
    battleOptions = options;
    battleFinished = false;
    battle.classList.remove('battle-finished', 'battle-victory', 'battle-defeat', 'battle-draw', 'battle-dissolving', 'battle-weapon-dissolving');
    byId('battle-title').innerHTML = 'The fight<span>.</span>';
    byId('battle-monster-image').src = cardImage(result.monster, options.artSeed);
    byId('battle-monster-name').textContent = options.monsterName || gameRules.label(result.monster);
    byId('battle-weapon-image').hidden = !result.weapon;
    byId('battle-barehanded').hidden = Boolean(result.weapon);
    if (result.weapon) byId('battle-weapon-image').src = cardImage(result.weapon, options.artSeed);
    byId('battle-weapon-name').textContent = options.weaponName || (result.weapon ? gameRules.label(result.weapon) : 'Barehanded');
    battle.querySelector('.battle-weapon .battle-label').textContent = options.demo ? 'WEAPON' : 'YOUR WEAPON';
    battle.querySelector('.battle-monster .battle-label').textContent = options.demo ? 'MONSTER' : 'YOUR FOE';
    byId('battle-status').textContent = 'The shadows gather...';
    byId('battle-result').textContent = '';
    battleContinue.innerHTML = options.demo ? 'View result <span aria-hidden="true">→</span>' : game.status === 'playing' && !game.deck.length ? 'Continue <span aria-hidden="true">→</span>' : 'Next adventure <span aria-hidden="true">→</span>';
    battleContinue.hidden = true;
    battle.showModal();
    window.BattleSound.play(result.outcome);
    window.setTimeout(() => {
      byId('battle-status').textContent = 'Steel meets the monster...';
    }, 1500);
    if (result.outcome === 'victory') {
      window.setTimeout(() => {
        battle.classList.add('battle-dissolving');
        byId('battle-status').textContent = 'The monster fades into shadow...';
        if (window.ScoundrelExperience.speechEnabled()) window.BattleSound.boast('victory');
      }, 3300);
    } else if (result.outcome === 'defeat') {
      window.setTimeout(() => {
        battle.classList.add('battle-weapon-dissolving');
        byId('battle-status').textContent = options.demo ? 'The monster cackles as the weapon crumbles...' : 'The monster cackles as your defenses crumble...';
        if (window.ScoundrelExperience.speechEnabled()) window.BattleSound.boast('defeat');
      }, 3300);
    }
    window.setTimeout(() => {
      battleFinished = true;
      battle.classList.add('battle-finished', `battle-${result.outcome}`);
      if (result.outcome === 'victory') byId('battle-title').innerHTML = 'The monster falls<span>.</span>';
      if (result.outcome === 'defeat') byId('battle-title').innerHTML = 'The monster prevails<span>.</span>';
      byId('battle-status').textContent = options.demo ? { victory: 'Weapon wins', defeat: 'Monster wins', draw: 'Draw' }[result.outcome] : { victory: 'Victory', defeat: 'Defeat', draw: 'Draw' }[result.outcome];
      byId('battle-result').textContent = options.demo ? options.resultText : `${result.damage} damage taken. ${game.status === 'won' ? `Dungeon cleared. Final score: ${game.score}.` : result.survived ? `${game.health} health remains.` : `The dungeon claims you. Final score: ${game.score}.`}`;
      battleContinue.hidden = false;
      if (!options.demo) render();
      battleContinue.focus();
    }, result.outcome === 'draw' ? 3500 : 4600);
  }
  window.ScoundrelBattle = { show: showBattle };
  battle.addEventListener('cancel', (event) => { if (!battleFinished) event.preventDefault(); });
  battle.addEventListener('close', () => {
    window.BattleSound.stopBoast();
    const options = battleOptions;
    battleOptions = {};
    if (options.onClose) { options.onClose(); return; }
    const nextFocus = game.status !== 'playing' ? byId('action-content').querySelector('button') :
      gameRules.canAdvance(game) ? byId('advance') : byId('cards').querySelector('button:not(:disabled)');
    if (nextFocus) nextFocus.focus({ preventScroll: true });
  });
  battleContinue.addEventListener('click', () => {
    if (battleOptions.demo) { battle.close(); return; }
    if (game.status === 'playing') { if (gameRules.nextAdventure(game)) window.ScoundrelReplay.append(game.recording, { type: 'next' }); }
    else game = newSoloGame();
    selected = null;
    selectedWeapon = null;
    battle.close();
    render({ deal: true });
    window.ScoundrelExperience.guideContinue();
  });
  window.ScoundrelTutorialAvailable = () => game.status === 'playing' && !gameRules.canAdvance(game) && game.room.some(gameRules.isMonster);
  window.ScoundrelReplaySource = () => game.recording;
  byId('new-game').addEventListener('click', () => {
    if (game.status !== 'playing' || window.confirm('Start a new game? Your current adventure will be lost.')) handleAction('restart');
  });
  byId('save-checkpoint').addEventListener('click', () => {
    try {
      localStorage.setItem('scoundrel-solo-checkpoint', JSON.stringify(game));
      byId('checkpoint-message').textContent = 'Checkpoint saved on this device.';
    } catch { byId('checkpoint-message').textContent = 'Unable to save on this device.'; }
  });
  byId('load-checkpoint').addEventListener('click', () => {
    try {
      const saved = JSON.parse(localStorage.getItem('scoundrel-solo-checkpoint'));
      if (!gameRules.isValidGame(saved)) { byId('checkpoint-message').textContent = 'No valid checkpoint found.'; return; }
      if (!window.confirm('Replace your current solo adventure with the saved checkpoint?')) return;
      game = saved;
      selected = null;
      selectedWeapon = null;
      render();
      byId('checkpoint-message').textContent = 'Checkpoint loaded.';
    } catch { byId('checkpoint-message').textContent = 'Unable to load the checkpoint.'; }
  });
  const dialog = byId('rules-dialog');
  byId('rules-open').addEventListener('click', () => dialog.showModal());
  byId('rules-close').addEventListener('click', () => dialog.close());
  byId('rules-done').addEventListener('click', () => dialog.close());
  byId('welcome-dialog').addEventListener('close', animateRoomTitle);
  render();
})();