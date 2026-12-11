'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function createSound(withAudio = true) {
  const starts = [];
  const targets = [];
  const timers = new Map();
  class Parameter {
    setValueAtTime() {}
    exponentialRampToValueAtTime() {}
    setTargetAtTime(value) { targets.push(value); }
  }
  class AudioNode {
    constructor() { this.gain = new Parameter(); this.frequency = new Parameter(); this.Q = { value: 0 }; }
    connect() {}
    start(time) { starts.push(time); }
    stop() {}
  }
  class AudioContext {
    constructor() { this.currentTime = 0; this.sampleRate = 8000; this.state = 'running'; this.destination = {}; }
    createGain() { return new AudioNode(); }
    createOscillator() { return new AudioNode(); }
    createBiquadFilter() { return new AudioNode(); }
    createBufferSource() { return new AudioNode(); }
    createBuffer(channels, length) { return { getChannelData: () => new Float32Array(length) }; }
  }
  const environment = withAudio ? { AudioContext, setTimeout: (callback) => { timers.set(1, callback); return 1; }, clearTimeout: (id) => timers.delete(id) } : {};
  vm.runInNewContext(fs.readFileSync(require.resolve('./sound.js'), 'utf8'), environment);
  return { sound: environment.BattleSound, starts, targets, timers };
}

test('battle audio schedules a buildup before the effects', () => {
  const { sound, starts } = createSound();
  assert.equal(sound.play(), true);
  assert.ok(starts.some((time) => time < 1));
  assert.ok(starts.some((time) => time > 1.5 && time < 3));
});

test('only defeat schedules the monster cackle', () => {
  const defeat = createSound();
  const victory = createSound();
  defeat.sound.play('defeat');
  victory.sound.play('victory');
  assert.ok(defeat.starts.some((time) => time > 3.3));
  assert.ok(victory.starts.every((time) => time < 3.3));
  defeat.sound.setEnabled(false);
  const count = defeat.starts.length;
  assert.equal(defeat.sound.play('defeat'), false);
  assert.equal(defeat.starts.length, count);
});

test('muting silences current audio and prevents future playback', () => {
  const { sound, starts, targets } = createSound();
  sound.play();
  const count = starts.length;
  sound.setEnabled(false);
  assert.equal(sound.isEnabled(), false);
  assert.equal(targets.at(-1), 0);
  assert.equal(sound.play(), false);
  assert.equal(starts.length, count);
  sound.setEnabled(true);
  assert.equal(targets.at(-1), 0.65);
  assert.equal(sound.play(), true);
});

test('volume is clamped and preserved when sound is muted', () => {
  const { sound, targets } = createSound();
  sound.play();
  sound.setVolume(0.3);
  assert.equal(targets.at(-1), 0.3);
  sound.setEnabled(false);
  sound.setVolume(2);
  assert.equal(targets.at(-1), 0);
  sound.setEnabled(true);
  assert.equal(targets.at(-1), 1);
  sound.setVolume(-1);
  assert.equal(targets.at(-1), 0);
  sound.setVolume(NaN);
  assert.equal(targets.at(-1), 0);
});

test('ambient music starts after interaction and stops when disabled or muted', () => {
  const { sound, starts, timers } = createSound();
  assert.equal(sound.startMusic(), false);
  sound.setMusicEnabled(true);
  assert.equal(starts.length, 0);
  assert.equal(sound.startMusic(), true);
  assert.equal(timers.size, 1);
  assert.equal(sound.startMusic(), false);
  sound.setMusicEnabled(false);
  assert.equal(timers.size, 0);
  sound.setMusicEnabled(true);
  assert.equal(sound.startMusic(), true);
  sound.setEnabled(false);
  assert.equal(timers.size, 0);
  assert.equal(sound.startMusic(), false);
});

test('missing browser audio support does not interrupt the game', () => {
  const { sound } = createSound(false);
  assert.equal(sound.play(), false);
  assert.equal(sound.boast('victory'), false);
});

test('winner boasts respect mute and draws stay silent', () => {
  const spoken = [];
  let cancelled = 0;
  class Utterance { constructor(text) { this.text = text; } }
  const environment = { SpeechSynthesisUtterance: Utterance, speechSynthesis: { speak: (utterance) => spoken.push(utterance.text), cancel: () => { cancelled += 1; } } };
  vm.runInNewContext(fs.readFileSync(require.resolve('./sound.js'), 'utf8'), environment);
  const { BattleSound: sound } = environment;
  assert.equal(sound.boast('victory'), true);
  assert.equal(sound.boast('defeat'), true);
  assert.deepEqual(spoken, ['My blade claims another soul.', 'Your strength belongs to me.']);
  assert.equal(sound.boast('draw'), false);
  sound.setEnabled(false);
  assert.equal(cancelled, 1);
  assert.equal(sound.boast('victory'), false);
  assert.equal(spoken.length, 2);
});

test('speech cancellation failures do not interrupt gameplay or muting', () => {
  for (const speechSynthesis of [{}, { cancel: () => { throw new Error('Unavailable'); } }]) {
    const environment = { speechSynthesis };
    vm.runInNewContext(fs.readFileSync(require.resolve('./sound.js'), 'utf8'), environment);
    assert.doesNotThrow(() => environment.BattleSound.stopBoast());
    assert.doesNotThrow(() => environment.BattleSound.setEnabled(false));
    assert.equal(environment.BattleSound.isEnabled(), false);
  }
});