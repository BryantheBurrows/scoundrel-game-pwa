(function () {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const progressRules = window.ScoundrelProgress;
  const defaults = { sound: true, speech: true, motion: false, music: false, largeText: false, highContrast: false, colorblind: false, gamepad: false, analytics: false };
  let settings = { ...defaults };
  settings.language = 'en';
  settings.volume = 65;
  settings.graphics = 'full';
  settings.difficulty = 'normal';
  let progress = progressRules.empty();
  try {
    const savedSettings = JSON.parse(localStorage.getItem('scoundrel-settings'));
    if (savedSettings && typeof savedSettings === 'object') {
      for (const key of Object.keys(defaults)) if (typeof savedSettings[key] === 'boolean') settings[key] = savedSettings[key];
      if (['en', 'es'].includes(savedSettings.language)) settings.language = savedSettings.language;
      if (Number.isFinite(savedSettings.volume)) settings.volume = Math.max(0, Math.min(100, savedSettings.volume));
      if (['full', 'low'].includes(savedSettings.graphics)) settings.graphics = savedSettings.graphics;
      if (['normal', 'challenging'].includes(savedSettings.difficulty)) settings.difficulty = savedSettings.difficulty;
    }
  } catch {}
  try { progress = progressRules.normalize(JSON.parse(localStorage.getItem('scoundrel-progress'))); } catch {}

  function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
  function applySettings() {
    window.BattleSound.setEnabled(settings.sound);
    window.BattleSound.setVolume(settings.volume / 100);
    window.BattleSound.setMusicEnabled(settings.music);
    document.documentElement.classList.toggle('reduce-motion', settings.motion);
    document.documentElement.classList.toggle('large-text', settings.largeText);
    document.documentElement.classList.toggle('high-contrast', settings.highContrast);
    document.documentElement.classList.toggle('colorblind', settings.colorblind);
    document.documentElement.classList.toggle('low-effects', settings.graphics === 'low');
    for (const key of Object.keys(defaults)) byId(`setting-${key}`).checked = settings[key];
    byId('setting-language').value = settings.language;
    byId('setting-volume').value = settings.volume;
    byId('volume-value').textContent = `${settings.volume}%`;
    byId('setting-graphics').value = settings.graphics;
    byId('setting-difficulty').value = settings.difficulty;
    window.ScoundrelLocale.setLanguage(settings.language);
    for (const id of ['sound-toggle', 'battle-sound-toggle']) {
      const button = byId(id);
      button.setAttribute('aria-pressed', String(settings.sound));
      button.querySelector('span').textContent = settings.sound ? 'On' : 'Off';
    }
    if (!settings.speech) window.BattleSound.stopBoast();
    save('scoundrel-settings', settings);
    document.dispatchEvent(new Event('scoundrel-settings-changed'));
  }

  function renderProgress() {
    const achievements = [
      ['first-fight', 'First encounter', 'Enter your first battle.'],
      ['first-victory', 'Monster slayer', 'Win a battle.'],
      ['first-descent', 'A story to tell', 'Complete an adventure.'],
      ['dungeon-cleared', 'Dungeon cleared', 'Survive the dungeon.'],
      ['deep-descent', 'Into the depths', 'Reach room five.'],
      ['veteran', 'Dungeon veteran', 'Clear the dungeon three times.'],
      ['challenger', 'Relentless', 'Clear the dungeon on challenging difficulty.']
    ];
    const list = byId('achievement-list');
    const title = progress.achievements.includes('challenger') ? 'Relentless' : progress.achievements.includes('veteran') ? 'Dungeon Veteran' : progress.achievements.includes('dungeon-cleared') ? 'Dungeon Survivor' : progress.achievements.includes('first-victory') ? 'Monster Slayer' : 'Adventurer';
    byId('progress-rank').textContent = `Title: ${title} · Dungeon clears: ${progress.victories}`;
    list.replaceChildren();
    for (const [id, name, description] of achievements) {
      const item = document.createElement('li');
      const title = document.createElement('strong');
      const detail = document.createElement('span');
      title.textContent = `${progress.achievements.includes(id) ? '✓' : '○'} ${name}`;
      detail.textContent = description;
      item.append(title, detail);
      list.append(item);
    }
    const scores = byId('scores-list');
    scores.replaceChildren();
    if (!progress.scores.length) {
      const item = document.createElement('li');
      item.textContent = 'No completed adventures yet.';
      scores.append(item);
    }
    for (const entry of progress.scores) {
      const item = document.createElement('li');
      const title = document.createElement('strong');
      const detail = document.createElement('span');
      title.textContent = `${entry.score} points`;
      detail.textContent = `${entry.status === 'won' ? 'Dungeon cleared' : 'Adventure ended'} · ${entry.date.slice(0, 10)}`;
      if (entry.difficulty === 'challenging') detail.textContent += ' · Challenging';
      item.append(title, detail);
      scores.append(item);
    }
    const usage = window.ScoundrelAnalytics.read();
    byId('usage-summary').textContent = `Sessions: ${usage.sessions} · Adventures: ${usage.adventures} · Battles: ${usage.battles} · Wins: ${usage.wins} · Losses: ${usage.losses}`;
  }

  for (const key of Object.keys(defaults)) byId(`setting-${key}`).addEventListener('change', (event) => {
    settings[key] = event.target.checked;
    applySettings();
    if (key === 'music' || key === 'sound') window.BattleSound.startMusic();
  });
  byId('setting-language').addEventListener('change', (event) => { settings.language = event.target.value; applySettings(); });
  byId('setting-volume').addEventListener('input', (event) => { settings.volume = Number(event.target.value); applySettings(); });
  for (const key of ['graphics', 'difficulty']) byId(`setting-${key}`).addEventListener('change', (event) => { settings[key] = event.target.value; applySettings(); });
  document.addEventListener('pointerdown', () => window.BattleSound.startMusic());
  document.addEventListener('keydown', () => window.BattleSound.startMusic());
  byId('settings-open').addEventListener('click', () => byId('settings-dialog').showModal());
  byId('progress-open').addEventListener('click', () => { renderProgress(); byId('progress-dialog').showModal(); });
  byId('usage-clear').addEventListener('click', () => { window.ScoundrelAnalytics.clear(); renderProgress(); });
  document.querySelectorAll('[data-close-dialog]').forEach((button) => button.addEventListener('click', () => byId(button.dataset.closeDialog).close()));
  const welcome = byId('welcome-dialog');
  let tutorialActive = false;
  function tutorialMessage(message) { byId('tutorial-message').textContent = message; }
  function startTutorial() {
    tutorialActive = true;
    byId('tutorial-guide').hidden = false;
    tutorialMessage('Select a monster card in the room.');
  }
  function finishWelcome() { save('scoundrel-welcomed', true); welcome.close(); }
  byId('welcome-start').addEventListener('click', finishWelcome);
  byId('tutorial-start').addEventListener('click', () => { finishWelcome(); document.querySelector('[data-mode="solo"]').click(); startTutorial(); });
  byId('tutorial-dismiss').addEventListener('click', () => { tutorialActive = false; byId('tutorial-guide').hidden = true; });
  byId('tutorial-restart').addEventListener('click', () => {
    if (!window.ScoundrelTutorialAvailable()) { byId('checkpoint-message').textContent = 'Start the guide in a room with a monster.'; return; }
    byId('settings-dialog').close();
    document.querySelector('[data-mode="solo"]').click();
    startTutorial();
  });
  byId('welcome-rules').addEventListener('click', () => { finishWelcome(); byId('rules-dialog').showModal(); });
  welcome.addEventListener('cancel', () => save('scoundrel-welcomed', true));
  applySettings();
  if (settings.analytics) window.ScoundrelAnalytics.track('sessions');
  try { if (!localStorage.getItem('scoundrel-welcomed') && !localStorage.getItem('scoundrel-solo-game')) welcome.showModal(); } catch { welcome.showModal(); }

  window.ScoundrelExperience = {
    setSound(value) { settings.sound = value; applySettings(); if (value) window.BattleSound.startMusic(); },
    speechEnabled() { return settings.speech; },
    difficulty() { return settings.difficulty; },
    gamepadEnabled() { return settings.gamepad; },
    recordStart() { if (settings.analytics) window.ScoundrelAnalytics.track('adventures'); },
    guideSelection(monsterSelected, weaponSelected) {
      if (tutorialActive) tutorialMessage(!monsterSelected ? 'Select a monster card in the room.' : !weaponSelected ? 'Select a weapon card, or choose an equipped weapon if available.' : 'Press Fight to reveal both cards.');
    },
    guideFight() { if (tutorialActive) tutorialMessage('Watch the battle, then continue your adventure.'); },
    guideContinue() { if (tutorialActive) tutorialMessage('Good. Use potions to recover health and clear the dungeon.'); },
    recordFight(outcome) { if (settings.analytics) window.ScoundrelAnalytics.track('battles'); progressRules.recordFight(progress, outcome); save('scoundrel-progress', progress); },
    recordGame(game) {
      progressRules.recordExploration(progress, game);
      if (settings.analytics && game.runId && ['won', 'lost'].includes(game.status) && !progress.completed.includes(game.runId)) window.ScoundrelAnalytics.track(game.status === 'won' ? 'wins' : 'losses');
      progressRules.recordGame(progress, game);
      save('scoundrel-progress', progress);
    }
  };
})();