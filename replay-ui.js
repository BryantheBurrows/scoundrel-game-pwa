(function () {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const replay = window.ScoundrelReplay;
  let record = null;
  let step = 0;
  let state = null;

  function display() {
    try {
      state = replay.play(record, step);
      byId('replay-status').textContent = `Step ${step} of ${record.actions.length}${record.truncated ? ' (recording limit reached)' : ''}`;
      byId('replay-state').textContent = `Room ${state.turn} · Health ${state.health} · Deck ${state.deck.length} · ${state.status === 'playing' ? 'In progress' : `Score ${state.score}`}`;
      byId('replay-room').textContent = `${state.log[0] || 'Adventure begins.'} Room: ${state.room.map((card) => card.suit === 'hearts' ? 'Potion' : card.suit === 'diamonds' ? 'Weapon' : 'Monster').join(', ') || 'empty'}.`;
      byId('replay-previous').disabled = step === 0;
      byId('replay-next').disabled = step === record.actions.length;
      byId('replay-highlight').disabled = false;
    } catch (error) {
      state = null;
      byId('replay-status').textContent = 'This replay is invalid or unavailable.';
      byId('replay-state').textContent = '';
      byId('replay-room').textContent = '';
      byId('replay-previous').disabled = true;
      byId('replay-next').disabled = true;
      byId('replay-highlight').disabled = true;
    }
  }

  function loadSource() {
    try {
      record = byId('replay-source').value === 'last' ? JSON.parse(localStorage.getItem('scoundrel-last-replay')) : window.ScoundrelReplaySource();
    } catch { record = null; }
    step = 0;
    display();
  }
  byId('replay-open').addEventListener('click', () => { byId('replay-source').value = 'current'; loadSource(); byId('replay-dialog').showModal(); });
  byId('replay-source').addEventListener('change', loadSource);
  byId('replay-previous').addEventListener('click', () => { step -= 1; display(); });
  byId('replay-next').addEventListener('click', () => { step += 1; display(); });
  byId('replay-export').addEventListener('click', () => {
    if (!record || !replay.valid(record)) { byId('replay-status').textContent = 'No replay available to export.'; return; }
    const data = byId('replay-data');
    data.value = JSON.stringify(record);
    data.focus();
    data.select();
    byId('replay-status').textContent = 'Replay data ready to copy.';
  });
  byId('replay-import').addEventListener('click', () => {
    try {
      const text = byId('replay-data').value;
      if (text.length > 200000) throw new Error('Replay too large.');
      const imported = JSON.parse(text);
      replay.play(imported);
      record = imported;
      step = 0;
      display();
    } catch { byId('replay-status').textContent = 'Could not load this replay.'; }
  });
  byId('replay-highlight').addEventListener('click', async () => {
    if (!state) return;
    const text = `Scoundrel: room ${state.turn}, ${state.health} health${state.status === 'playing' ? '' : `, score ${state.score}`}. ${state.log[0] || ''}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Scoundrel highlight', text });
      else if (navigator.clipboard) await navigator.clipboard.writeText(text);
      else throw new Error('Clipboard unavailable');
      byId('replay-status').textContent = 'Highlight shared or copied.';
    } catch {
      byId('replay-data').value = text;
      byId('replay-data').closest('details').open = true;
      byId('replay-data').focus();
      byId('replay-data').select();
      byId('replay-status').textContent = 'Highlight ready to copy.';
    }
  });
})();