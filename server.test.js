'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createServer } = require('./server.js');

test('invited players can play and resume a persisted private match', async (context) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'scoundrel-'));
  const dataFile = path.join(directory, 'matches.json');
  let server = createServer({ dataFile });
  context.after(() => { server.close(); fs.rmSync(directory, { recursive: true, force: true }); });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  let base = `http://127.0.0.1:${server.address().port}`;
  const send = async (route, data, credentials) => {
    const response = await fetch(base + route, { method: data ? 'POST' : 'GET', headers: { ...(data ? { 'Content-Type': 'application/json' } : {}), ...(credentials ? { 'X-Match-Id': credentials.id, Authorization: `Bearer ${credentials.token}` } : {}) }, ...(data ? { body: JSON.stringify(data) } : {}) });
    return { status: response.status, body: await response.json() };
  };
  const host = (await send('/api/matches', { mode: 'cursed', side: 'monster' })).body;
  assert.equal((await send('/api/state', null, { id: host.id, token: 'wrong' })).status, 400);
  const guest = (await send('/api/join', { invite: host.invite })).body;
  assert.equal((await send('/api/join', { invite: host.invite })).status, 400);
  assert.equal((await send('/api/action', { type: 'build', card: 0, curse: 'weaken' }, host)).status, 200);
  const before = await send('/api/state', null, guest);
  assert.equal(before.body.state.phase, 'explore');
  assert.equal(JSON.stringify(before.body).includes('weaken'), false);
  await new Promise((resolve) => server.close(resolve));
  server = createServer({ dataFile });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  const after = await send('/api/action', { type: 'explore', card: 1, boost: false, retreat: false }, guest);
  assert.equal(after.body.state.result.curse, 'weaken');
  assert.equal(after.body.state.phase, 'result');
  assert.equal((await fetch(base + '/effects.bundle.js')).status, 200);
  assert.equal((await fetch(base + '/multiplayer.js')).status, 200);
  assert.equal((await fetch(base + '/demo-opponent.js')).status, 200);
  assert.equal((await fetch(base + '/locale.js')).status, 200);
  for (const script of ['analytics.js', 'controller.js', 'replay.js', 'replay-ui.js']) {
    assert.equal((await fetch(`${base}/${script}`)).status, 200);
  }
  assert.equal((await fetch(base + '/service-worker.js')).status, 200);
  const manifest = await fetch(base + '/manifest.webmanifest');
  assert.match(manifest.headers.get('content-type'), /application\/manifest\+json/);
  assert.equal((await manifest.json()).display, 'standalone');
  const icon = await fetch(base + '/assets/icon-192.png');
  assert.equal(icon.status, 200);
  assert.equal(icon.headers.get('content-type'), 'image/png');
  for (const image of ['01_Crossbow.jpg', '02_Sword.jpg', '03_Axe.jpg', '04_Mace.jpg', '05_Goblin.jpg', '06_Skeleton.jpg', '07_Orc.jpg', '08_Demon.jpg', '09_Poison_Potion.jpg']) {
    assert.equal((await fetch(`${base}/assets/${image}`)).status, 200);
  }
  assert.equal((await fetch(base + '/server.js')).status, 404);
});