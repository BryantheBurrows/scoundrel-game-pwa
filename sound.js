(function (root) {
  'use strict';

  let context = null;
  let output = null;
  let enabled = true;
  let volume = 0.65;
  let musicEnabled = false;
  let musicOutput = null;
  let musicTimer = null;

  function tone(frequency, start, duration, volume, type = 'sine', endFrequency = frequency, destination = output) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.06, duration / 4));
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(envelope);
    envelope.connect(destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  function noise(start, duration, volume, frequency, endFrequency) {
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(frequency, start);
    filter.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
    filter.Q.value = 1.5;
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.05, duration / 4));
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(output);
    source.start(start);
    source.stop(start + duration + 0.02);
  }

  function prepareAudio() {
    const AudioContext = root.AudioContext || root.webkitAudioContext;
    if (!AudioContext) return false;
    if (!context) {
      context = new AudioContext();
      output = context.createGain();
      output.gain.value = volume;
      output.connect(context.destination);
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
    return true;
  }

  function play(outcome) {
    if (!enabled) return false;
    try {
      if (!prepareAudio()) return false;
      const start = context.currentTime + 0.03;
      [55, 58.27, 77.78].forEach((frequency) => tone(frequency, start, 1.7, 0.09, 'sawtooth'));
      [110, 116.54, 155.56].forEach((frequency, index) => tone(frequency, start + 0.25 + index * 0.28, 1.05, 0.035, 'triangle'));
      [1.55, 2.15, 2.72].forEach((offset, index) => {
        const hit = start + offset;
        [430, 680, 1030, 1570].forEach((frequency) => tone(frequency + index * 25, hit, 0.35, 0.035, 'triangle', frequency * 0.9));
        noise(hit, 0.16, 0.08, 2300, 900);
      });
      tone(125, start + 1.85, 1.35, 0.09, 'sawtooth', 65);
      noise(start + 1.85, 1.35, 0.13, 420, 160);
      if (outcome === 'defeat') {
        [0, 0.23, 0.46, 0.72].forEach((offset, index) => {
          const cackle = start + 3.3 + offset;
          tone(145 - index * 12, cackle, 0.2, 0.07, 'sawtooth', 85 - index * 6);
          noise(cackle, 0.18, 0.07, 650, 310);
        });
      }
      return true;
    } catch (error) {
      return false;
    }
  }

  function setEnabled(value) {
    enabled = Boolean(value);
    if (context && output) output.gain.setTargetAtTime(enabled ? volume : 0, context.currentTime, 0.02);
    if (!enabled) { stopBoast(); stopMusic(); }
  }

  function setVolume(value) {
    if (!Number.isFinite(value)) return;
    volume = Math.max(0, Math.min(1, value));
    if (context && output) output.gain.setTargetAtTime(enabled ? volume : 0, context.currentTime, 0.02);
  }

  function stopMusic() {
    if (musicTimer !== null) root.clearTimeout(musicTimer);
    musicTimer = null;
    if (musicOutput && context) musicOutput.gain.setTargetAtTime(0, context.currentTime, 0.08);
    musicOutput = null;
  }

  function setMusicEnabled(value) {
    musicEnabled = Boolean(value);
    if (!musicEnabled) stopMusic();
  }

  function startMusic() {
    if (!enabled || !musicEnabled || musicTimer !== null) return false;
    try {
      if (!prepareAudio()) return false;
      musicOutput = context.createGain();
      musicOutput.gain.value = 0.18;
      musicOutput.connect(output);
      const schedule = () => {
        const start = context.currentTime + 0.03;
        [65.41, 77.78, 98].forEach((frequency, index) => tone(frequency, start + index * 0.32, 4.5, 0.08, 'sine', frequency, musicOutput));
        musicTimer = root.setTimeout(schedule, 4000);
      };
      schedule();
      return true;
    } catch (error) { stopMusic(); return false; }
  }

  function boast(outcome) {
    if (!enabled || !['victory', 'defeat'].includes(outcome) || !root.speechSynthesis || !root.SpeechSynthesisUtterance) return false;
    try {
      const line = outcome === 'victory' ? 'My blade claims another soul.' : 'Your strength belongs to me.';
      const utterance = new root.SpeechSynthesisUtterance(line);
      utterance.pitch = 0.5;
      utterance.rate = 0.8;
      utterance.volume = volume;
      root.speechSynthesis.speak(utterance);
      return true;
    } catch (error) {
      return false;
    }
  }

  function stopBoast() {
    try {
      if (root.speechSynthesis) root.speechSynthesis.cancel();
    } catch (error) {}
  }

  const api = { play, boast, stopBoast, setEnabled, setVolume, setMusicEnabled, startMusic, isEnabled: () => enabled };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BattleSound = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);